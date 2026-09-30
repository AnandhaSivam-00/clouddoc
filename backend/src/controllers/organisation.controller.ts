import mongoose, { Types } from "mongoose";
import { Organisation } from "../models/organisation.model";
import { ApiErrorReturnType, ApiSuccessReturnType, OrganisationBody } from "../utils/types";
import { NextFunction, Request, response, Response } from "express";
import { getGridFsBucket } from "../config/connectDB";
import { logger } from "../config/logger.config";
import { AuthenticationError, BadRequestError, ConflictError, InternalServerError, NotFoundError } from "../utils/errors";
import { withAudit } from "../middleware/audit-log.middleware";
import { AuditAction, ResourceType } from "../utils/enums/audit.enum";
import { User } from "../models/user.model";
import { Folder } from "../models/folder.model";
import { FileSharing } from "../models/file-sharing.model";
import { successResponse } from "../utils";
import { File } from "../models/file.model";

const _createOrganisation = async (
    req: Request<unknown, unknown, OrganisationBody>,
    res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
    next: NextFunction
): Promise<any> => {
    try {
        const { name } = req.body;
        let themeColor: { primaryColor?: string; secondaryColor?: string } | undefined;

        if (typeof req.body.themeColor === "string") {
            themeColor = JSON.parse(req.body.themeColor);
        } else {
            themeColor = req.body.themeColor;
        }
        const userId = req.user?.userId || "69367ffb5b45f449072f0bf2"; // Remove before commit
        // *** IMPORTANT ***
        // if (!userId) {
        //     throw new AuthenticationError(
        //         req.originalUrl,
        //         null,
        //         "Unauthorized"
        //     );
        // }

        if (!name || !name.trim()) {
            throw new BadRequestError(
                req.originalUrl,
                null,
                "Organisation name is required"
            );
        }

        const newOrg = await Organisation.create({
            name: name.trim(),
            themeColor: {
                primaryColor: themeColor?.primaryColor || "#1E40AF",
                secondaryColor: themeColor?.secondaryColor || "#FACC15",
            },
            createdBy: userId,
            logoGridFsId: req.file?.gridFsId!,
            updatedBy: userId,
        });

        logger.info("Organisation created successfully", {
            action: "CREATE_ORGANISATION",
            requestId: req.id,
            organisationId: newOrg._id,
            createdBy: userId,
        });

        res.status(201).json({
            success: true,
            message: "Organisation created successfully",
            data: newOrg,
            error: null,
        });
    } catch (error: any) {
        // Handle duplicate key (unique org name)
        if (error?.code === 11000) {
            return next(
                new ConflictError(
                    req.originalUrl,
                    { name: req.body?.name },
                    "Organisation with this name already exists"
                )
            );
        }

        next(error);
    }
};


export const getOrganisation = async (
    req: Request<{ orgId: string }>,
    res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
    next: NextFunction
): Promise<any> => {
    try {
        const { orgId } = req.params;
        const userId = req.user?.userId;

        if (!userId) {
            throw new AuthenticationError(
                req.originalUrl,
                null,
                "Unauthorized"
            );
        }

        if (!mongoose.Types.ObjectId.isValid(orgId)) {
            throw new BadRequestError(
                req.originalUrl,
                { organisationId: orgId },
                "Invalid organisation ID"
            );
        }

        const organisation = await Organisation.findById(orgId).lean();

        if (!organisation) {
            throw new NotFoundError(
                req.originalUrl,
                { organisationId: orgId },
                "Organisation"
            );
        }

        logger.info("Organisation retrieved successfully", {
            action: "GET_ORGANISATION",
            requestId: req.id,
            organisationId: orgId,
            requestedBy: userId,
        });

        res.status(200).json({
            success: true,
            message: "Organisation retrieved successfully",
            data: organisation,
            error: null,
        });
    } catch (error) {
        next(error);
    }
};



export const listOrganisations = async (
    req: Request,
    res: Response<ApiSuccessReturnType | ApiErrorReturnType>
): Promise<any> => {
    try {
        const userId = req.user?.userId

        // *** IMPORTANT ***
        if (!userId) {
            throw new AuthenticationError(
                req.originalUrl,
                null,
                "Unauthorized"
            );
        }

        const organisations = await Organisation.find()
            .select("_id name logoGridFsId themeColor createdAt")
            .sort({ createdAt: -1 })
            .lean();

        logger.info("Organisations listed successfully", {
            action: "LIST_ORGANISATIONS",
            requestId: req.id,
            requestedBy: userId,
            count: organisations.length,
        });

        res.status(200).json({
            success: true,
            message: "Organisations retrieved successfully",
            data: organisations,
            error: null,
        });
    } catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }
};


const _updateOrganisation = async (
    req: Request<{ orgId: string }, unknown, OrganisationBody>,
    res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
    next: NextFunction
): Promise<any> => {
    try {
        const { orgId } = req.params;
        const { name, themeColor } = req.body;
        const userId = req.user?.userId

        if (!userId) {
            throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
        }

        if (!mongoose.Types.ObjectId.isValid(orgId)) {
            throw new BadRequestError(
                req.originalUrl,
                { organisationId: orgId },
                "Invalid organisation ID"
            );
        }

        const organisation = await Organisation.findById(orgId);
        const oldValues = organisation;

        if (!organisation) {
            // cleanup uploaded logo if org not found
            if (req.file?.gridFsId) {
                const bucket = getGridFsBucket("organisationLogos");
                await bucket.delete(new mongoose.Types.ObjectId(req.file.gridFsId));
            }

            throw new NotFoundError(
                req.originalUrl,
                { organisationId: orgId },
                "Organisation"
            );
        }

        if (name && name.trim() !== organisation.name) {
            const existingOrg = await Organisation.findOne({
                name: name.trim(),
                _id: { $ne: orgId },
            });

            if (existingOrg) {
                throw new ConflictError(
                    req.originalUrl,
                    { name },
                    "Organisation with this name already exists"
                );
            }

            organisation.name = name.trim();
        }

        if (themeColor) {
            organisation.themeColor = {
                ...organisation.themeColor,
                ...themeColor,
            };
        }

        if (req.file?.gridFsId) {
            const bucket = getGridFsBucket("organisationLogos");

            if (organisation.logoGridFsId) {
                await bucket.delete(organisation.logoGridFsId);
            }

            organisation.logoGridFsId = req.file.gridFsId;
        }

        organisation.updatedBy = userId;
        await organisation.save();

        logger.info("Organisation updated successfully", {
            action: "UPDATE_ORGANISATION",
            requestId: req.id,
            organisationId: orgId,
            updatedBy: userId,
        });

        res.status(200).json({
            success: true,
            message: "Organisation updated successfully",
            data: {
                oldValues,
                organisation
            },
            error: null,
        });
    } catch (error) {
        next(error);
    }
};




const _deleteOrganisation = async (
    req: Request<{ orgId: string }>,
    res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
    next: NextFunction
): Promise<any> => {
    const session = await mongoose.startSession();

    try {
        const { orgId } = req.params;
        const userId = req.user?.userId;

        if (!userId) {
            throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
        }

        if (!orgId) {
            throw new BadRequestError(
                req.originalUrl,
                "OrgId is required",
                "Org Id is missing"
            );
        }

        if (!Types.ObjectId.isValid(orgId)) {
            throw new BadRequestError(
                req.originalUrl,
                { organisationId: orgId },
                "Invalid organisation ID"
            );
        }

        let organisation: any;

        await session.withTransaction(async () => {
            // Delete child data first
            await Folder.deleteMany({ orgId }).session(session);
            await File.deleteMany({ orgId }).session(session);
            await FileSharing.deleteMany({ orgId }).session(session);
            await User.deleteMany({ orgId }).session(session);

            // Delete organisation
            organisation = await Organisation.findByIdAndDelete(orgId).session(session);

            if (!organisation) {
                throw new NotFoundError(
                    req.originalUrl,
                    { organisationId: orgId },
                    "Organisation"
                );
            }
        });

        //  IMPORTANT: GridFS is NOT transaction-aware
        // Delete GridFS file ONLY after DB transaction success
        if (organisation?.logoGridFsId) {
            const bucket = getGridFsBucket("organisationLogos");
            await bucket.delete(organisation.logoGridFsId);
        }

        logger.warn("Organisation deleted", {
            action: "DELETE_ORGANISATION",
            requestId: req.id,
            organisationId: orgId,
            deletedBy: userId,
        });

        res.status(200).json({
            success: true,
            message: "Organisation deleted successfully",
            data: organisation,
            error: null,
        });
    } catch (error) {
        await session.abortTransaction();
        next(error);
    } finally {
        session.endSession();
    }
};

export const getOrganisationLogo = async (
    req: Request<{ fileId: string }>,
    res: Response
) => {
    try {
        const { fileId } = req.params;

        if (!Types.ObjectId.isValid(fileId)) {
            return res.status(400).send("Invalid file id");
        }

        const bucket = getGridFsBucket("organisationLogos");
        const _id = new Types.ObjectId(fileId);

        const files = await bucket.find({ _id }).toArray();
        const file = files[0];

        if (!file) {
            res.setHeader(
                "Cache-Control",
                "public, max-age=86400"
            ); // cache 404 for 1 day

            return res.status(404).send("Image not found");
        }

        res.setHeader(
            "Content-Type",
            file.metadata?.contentType || "image/png"
        );

        res.setHeader(
            "Cache-Control",
            "public, max-age=31536000, immutable"
        );

        res.setHeader("ETag", file._id.toString());

        res.setHeader(
            "Last-Modified",
            new Date(file.uploadDate).toUTCString()
        );

        bucket.openDownloadStream(_id).pipe(res);
    } catch (err) {
        console.error("GridFS image error:", err);
        res.status(500).send("Failed to load image");
    }
};


export const switchOrganisation = async (req: Request<{ orgId: string }, unknown, { orgName: string }>, res: Response, next: NextFunction) => {
    try {
        const { orgId } = req.params;
        const userId = req.user?.userId;
        const { orgName } = req.body

        if (!userId) {
            throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
        }
        if (!orgName) {
            throw new BadRequestError(
                req.originalUrl,
                "Orgname is required",
                "Orgname is missing"
            );
        }

        if (!orgId) {
            throw new BadRequestError(
                req.originalUrl,
                "OrgId is required",
                "Org Id is missing"
            );
        }

        if (!Types.ObjectId.isValid(orgId)) {
            throw new BadRequestError(
                req.originalUrl,
                { organisationId: orgId },
                "Invalid organisation ID"
            );
        }
        if (req.user?.role != "super-admin") {
            throw new AuthenticationError(req.originalUrl, null, "Unauthorized to perform this action");
        }
        const updatedOrg = await User.findByIdAndUpdate({ _id: userId },
            {
                $set: {
                    currentOrgId: orgId,
                    currentOrgName: orgName
                }
            }
        ).select("+currentOrgId +currentOrgName")
        return successResponse(200, updatedOrg, "Updated", res)
    }
    catch (err: any) {
        next(err)
    }

}


export const getUsers = async (req: Request<{ orgId: string, role: string }>, res: Response) => {
    const { orgId, role } = req.params
    if (!orgId) {
        throw new BadRequestError(
            req.originalUrl,
            { orgId },
            "OrgId is required and must be a string"
        );
    }
    if (orgId && !Types.ObjectId.isValid(orgId)) {
        throw new BadRequestError(
            req.originalUrl,
            { orgId },
            "Invalid Organisation ID"
        );
    }

    if (!req.user?.userId) {
        throw new AuthenticationError(
            req.originalUrl,
            null,
            "You are not authorized to perform this action"
        );
    }

    const validRoles = ["super-admin", "admin"]
    const userRole = req.user?.role

    if (!validRoles.includes(userRole)) {
        throw new BadRequestError(
            req.originalUrl,
            { role },
            "Invalid role"
        );
    }
    try {
        const admins = await User.find({ orgId, role })
        if (!admins) {
            throw new BadRequestError(req.originalUrl, "No admins found", "No admins found in the organization");
        }
        return successResponse(200, admins, "Admins fetched successfully", res);
    }
    catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }

}

export const getSharedFilesCount = async (req: Request<{ orgId: string }>, res: Response) => {
    const { orgId } = req.params
    if (!orgId) {
        throw new BadRequestError(
            req.originalUrl,
            { orgId },
            "OrgId is required and must be a string"
        );
    }
    if (orgId && !Types.ObjectId.isValid(orgId)) {
        throw new BadRequestError(
            req.originalUrl,
            { orgId },
            "Invalid Organisation ID"
        );
    }
    // *** IMPORTANT ***
    if (!req.user?.userId) {
        throw new AuthenticationError(
            req.originalUrl,
            null,
            "You are not authorized to perform this action"
        );
    }

    try {
        const count = await FileSharing.countDocuments({ orgId: new Types.ObjectId(orgId) })
        return successResponse(200, count, "Fetched Successfully", res);
    }
    catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }
}


// Public controllers

export const deleteOrganisation = withAudit(
    AuditAction.ORGANISATION_DELETE,
    async (req, responseData) => {
        return {
            resourceId: (req.params as any).id,
            resourceName: responseData.name,
            details: {
                oldValues: { ...responseData },
                newValues: null,
                metadata: {
                    deletedBy: req.user?.userId,
                    resourceType: ResourceType.ORGANISATION,
                    role: req.user?.role
                },
                affectedCount: 1
            }
        };
    }
)(_deleteOrganisation as any);

export const updateOrganisation = withAudit(
    AuditAction.ORGANISATION_UPDATE,
    async (req, responseData) => {
        return {
            resourceId: (req.params as any).orgId,
            resourceName: responseData.organisation.name,
            details: {
                oldValues: {
                    name: responseData.oldValues.name,
                    themeColor: responseData.oldValues.themeColor
                },
                newValues: {
                    name: req.body.name,
                    themeColor: req.body.themeColor
                },
                metadata: {
                    updatedBy: req.user?.userId,
                    resourceType: ResourceType.ORGANISATION,
                    role: req.user?.role
                },
                affectedCount: 1
            }
        };
    }
)(_updateOrganisation as any);

export const createOrganisation = withAudit(
    AuditAction.ORGANISATION_CREATE,
    async (req, responseData) => {
        return {
            resourceId: responseData._id,
            resourceName: responseData.name,
            details: {
                oldValues: null,
                newValues: { orgId: responseData._id },
                metadata: {
                    createdBy: req.user?.userId,
                    resourceType: ResourceType.ORGANISATION,
                    role: req.user?.role
                },
                affectedCount: 1
            }
        };
    }
)(_createOrganisation as any);

// export const orgBranding = async (req: Request<{ orgId: string }>, res: Response) => {
//     const { displayName } = req.body;

//     const org = await Organisation.findByIdAndUpdate(req.params.orgId, { displayName, updatedBy: req.user?.userId }, { new: true });

//     if (!org) {
//         throw new NotFoundError(req.originalUrl, { orgId: req.params.orgId }, "Organisation");
//     }

//     return successResponse(200, org, "Organisation branding updated successfully", res);
// }

export const getMyBranding = async (req: Request, res: Response) => {
  const orgId = req.user?.orgId;

  const org = await Organisation.findById(orgId)
    .select('name logoGridFsId themeColor')
    .lean();

  if (!org) {
    throw new NotFoundError(req.originalUrl, { orgId }, "Organisation");
  }

  return successResponse(200, {
    orgId: org._id,
    displayName: org.name,
    // Point to your existing logo serving endpoint
    logoUrl: org.logoGridFsId
      ? `/api/organisations/logo/${org.logoGridFsId}`
      : null,
    themeColor: org.themeColor,
  }, "Branding fetched successfully", res);
};