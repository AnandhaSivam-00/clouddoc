import { Request, Response } from "express"
import { AuthenticationError, BadRequestError, InternalServerError, NotFoundError } from "../utils/errors"
import { Types } from "mongoose"
import { SharedPolicyFile } from "../models/policy.model"
import { PolicyType } from "../models/types"
import { successResponse } from "../utils"
import crypto from "node:crypto"
import { logger } from "../config/logger.config"
import validator from "validator"
import { sendPolicyShareEmail } from "../services/email.service"

export const sharePolicyToUsers = async (req: Request<{ fileId: string }, unknown, { emails: string[], fileName: string, expiresAt: string, fileType: string, orgId: string }>, res: Response) => {

    const { fileId } = req.params
    const { emails, fileName, expiresAt, fileType, orgId } = req.body

    if (!fileId) {
        throw new BadRequestError(req.originalUrl, "", "File id is missing in params")
    }
    if (!emails || emails.length == 0) {
        throw new BadRequestError(req.originalUrl, "", "Emails are required")
    }
    if (!fileName) {
        throw new BadRequestError(req.originalUrl, "", "File Name is missing in body")
    }
    if (fileId && !Types.ObjectId.isValid(fileId)) {
        throw new BadRequestError(req.originalUrl, "", "File Id is not a valid format")
    }
    if (!expiresAt || !fileType) {
        throw new BadRequestError(req.originalUrl, "", "Required fields are missing")
    }
    const normalizedEmails = emails.map(e => e.trim().toLowerCase())

    const uniqueEmails = new Set<string>()

    for (const email of normalizedEmails) {
        if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
            throw new BadRequestError(req.originalUrl, "", "Invalid Email Ids")
        }
        if (uniqueEmails.has(email)) {
            throw new BadRequestError(req.originalUrl, "", "Duplicate Emails found")
        }
        else uniqueEmails.add(email)
    }
    logger.debug(req.user)

    if (!req.user?.userId) {
        throw new AuthenticationError(req.originalUrl, "", "UnAuthorized User")
    }

    const userId = req.user?.userId
    const name = req.user?.name

    const expiryDate = new Date(expiresAt)
    if (Number.isNaN(expiryDate.getTime()) || expiryDate <= new Date()) {
        throw new BadRequestError(req.originalUrl, "", "Invalid expiry date")
    }

    try {
        const existing = await SharedPolicyFile.find({
            fileId,
            email: { $in: [...uniqueEmails] }
        }).select("email")

        if (existing.length > 0) {
            throw new BadRequestError(
                req.originalUrl,
                "",
                `Already shared with: ${existing.map(e => e.email).join(", ")}`
            )
        }
        const fileID = new Types.ObjectId(fileId)
        const orgID = new Types.ObjectId(orgId)

        if (!process.env.BREVO_EMAIL || !process.env.WEB_APPLICATION_NAME) {
            throw new BadRequestError(req.originalUrl, "", "Env is not loaded")
        }

        const payloads: PolicyType[] = [...uniqueEmails].map(email => {
            const token = crypto.randomBytes(3).toString("hex").toLocaleUpperCase()
            return {
                email,
                fileId: fileID,
                fileName,
                status: "shared",
                expiresAt: new Date(expiresAt),
                fileType,
                token,
                orgId: orgID,
                sharedBy: name,
                createdBy: userId,
                updatedBy: userId
            }
        })

        const sharedWiths = await SharedPolicyFile.insertMany(payloads)

        for (const payload of payloads) {
            const randomBytes = crypto.randomBytes(10).toString("base64url")
            const link = `${process.env.FRONTEND_BASE_URL}/file/policy/shared/${fileId}/${randomBytes}`

            await sendPolicyShareEmail(payload.email, payload.token, link, payload.expiresAt);
        }

        return successResponse(201, sharedWiths, "Shared successfully", res);
    }
    catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }


}

export const verifyToken = async (req: Request<{ fileId: string }, unknown, { token: string }>, res: Response) => {
    const { fileId } = req.params
    const { token } = req.body

    if (!fileId || !token) {
        throw new BadRequestError(req.originalUrl, "", "Required field is missing")
    }
    try {
        const sharedPolicyDetails = await SharedPolicyFile.findOne({ fileId, token })
        if (!sharedPolicyDetails) {
            throw new NotFoundError(req.originalUrl, "Invalid Token")
        }

        return successResponse(200, sharedPolicyDetails, "Verified", res);
    }
    catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }
}

export const statusUpdateOfSharedPolicy = async (req: Request<{ fileId: string }, unknown, { email: string, token: string, status: "agreed" | "disagreed" }>, res: Response) => {
    const { fileId } = req.params
    const { email, token, status } = req.body

    if (!fileId || !email || !token || !status) {
        throw new BadRequestError(req.originalUrl, "", "Required field is missing")
    }
    if (fileId && !Types.ObjectId.isValid(fileId)) {
        throw new BadRequestError(req.originalUrl, "", "File Id is not a valid format")
    }
    if (!validator.isEmail(email)) {
        throw new BadRequestError(req.originalUrl, "", "Invalid Email")
    }
    try {
        const updatedPolicyDetail = await SharedPolicyFile.findOneAndUpdate({ fileId, email, token },
            {
                $set: { status }
            }, {
            new: true
        })
        if (!updatedPolicyDetail) {
            throw new NotFoundError(req.originalUrl, "Not found")
        }
        return successResponse(200, updatedPolicyDetail, `${status} Successfully`, res);
    }
    catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }
}

export const getSharedPolicyFileStats = async (req: Request<unknown, unknown, unknown, { page: string, limit: string, fileName: string, orgId?: string }>, res: Response) => {

    const { limit = "10", page, fileName, orgId } = req.query

    if (!req.user?.userId) {
        throw new BadRequestError(req.originalUrl, "", "Un authorized")
    }


    const pageNumber = Math.max(Number.parseInt(page || "1", 10), 1)
    const limitNumber = Math.max(Number.parseInt(limit || "10", 10), 1)
    const skip = (pageNumber - 1) * limitNumber

    try {
        const pipeline: any[] = [
            { $match: { ...(orgId && { orgId: new Types.ObjectId(orgId) }) } },
            {
                $group: {
                    _id: "$fileId",
                    totalCount: { $sum: 1 },
                    fileName: { $first: "$fileName" },
                    fileType: { $first: "$fileType" },
                    sharedCount: {
                        $sum: { $cond: [{ $eq: ["$status", "shared"] }, 1, 0] }
                    },
                    agreedCount: {
                        $sum: { $cond: [{ $eq: ["$status", "agreed"] }, 1, 0] }
                    },
                    disagreedCount: {
                        $sum: { $cond: [{ $eq: ["$status", "disagreed"] }, 1, 0] }
                    }
                }
            },
        ]

        if (fileName?.trim()) {
            pipeline.push({
                $match: {
                    fileName: {
                        $regex: fileName.trim(),
                        $options: "i"
                    }
                }
            });
        }

        pipeline.push(
            // sort by most shared
            { $sort: { sharedCount: -1 } },
            {
                $facet: {
                    data: [{ $skip: skip }, { $limit: limitNumber }],
                    total: [{ $count: "count" }]
                }
            });

        const result = await SharedPolicyFile.aggregate(pipeline);

        if (!result.length) {
            throw new NotFoundError(req.originalUrl, "Not found");
        }

        const data = result[0]?.data || [];
        const totalRecords = result[0]?.total[0]?.count || 0;
        const totalPages = Math.ceil(totalRecords / limitNumber);

        return successResponse(200, {
            data,
            pagination: {
                page: pageNumber,
                limit: limitNumber,
                totalRecords,
                totalPages
            }
        }, "Fetched", res)

    }
    catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }
}

export const getSharedPolicyFileDetails = async (req: Request<{ fileId: string }, unknown, unknown, { limit: string, page: string, status: "all" | "shared" | "agreed" | "disagreed", orgId?: string }>, res: Response) => {
    const { fileId } = req.params
    const { limit = "10", page = "1", status = "all", orgId } = req.query
    if (!fileId) {
        throw new BadRequestError(req.originalUrl, "", "Required field is missing")
    }
    if (fileId && !Types.ObjectId.isValid(fileId)) {
        throw new BadRequestError(req.originalUrl, "", "File Id is not a valid format")
    }

    if (!req.user?.userId) {
        throw new BadRequestError(req.originalUrl, "", "Unauthorized")
    }
    const fileID = new Types.ObjectId(fileId)


    const pageNumber = Math.max(Number.parseInt(page || "1", 10), 1)
    const limitNumber = Math.max(Number.parseInt(limit || "10", 10), 1)
    const skip = (pageNumber - 1) * limitNumber

    try {
        const query = { fileId: fileID, ...(status != "all" && { status }), ...(orgId && { orgId: new Types.ObjectId(orgId) }) }
        const data = await SharedPolicyFile.find(query)
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limitNumber);

        // total count for pagination
        const totalRecords = await SharedPolicyFile.countDocuments(query);
        // if (!data.length) {
        //     throw new NotFoundError(req.originalUrl, "No records found");
        // }
        const totalPages = Math.ceil(totalRecords / limitNumber);
        return successResponse(
            200,
            {
                data,
                pagination: {
                    page: pageNumber,
                    limit: limitNumber,
                    totalRecords,
                    totalPages
                }
            },
            "Fetched",
            res
        );

    }
    catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }

}

// You can delete multiple at time and one at time
export const deleteSharedPolicyFiles = async (req: Request<{ orgId: string }, unknown, { files: string[] }>, res: Response) => {
    const { orgId } = req.params
    const { files } = req.body
    if (!orgId || !files || files.length === 0) {
        throw new BadRequestError(req.originalUrl, "", "Required Fields are missing");
    }
    if (orgId && !Types.ObjectId.isValid(orgId)) {
        throw new BadRequestError(req.originalUrl, "", "Org Id is not a valid format")
    }
    if (!req.user?.userId) {
        throw new AuthenticationError(req.originalUrl, "", "UnAuthorized")
    }

    try {
        const deletedFiles = await SharedPolicyFile.deleteMany({ _id: { $in: files.map(file => new Types.ObjectId(file)) } })
        if (deletedFiles.deletedCount === 0) {
            throw new NotFoundError(req.originalUrl, "", "Not found in DB")
        }

        return successResponse(200, { deletedFiles, files }, "Deleted", res);

    }
    catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }
}