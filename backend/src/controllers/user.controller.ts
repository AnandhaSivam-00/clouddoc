import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";

import { User } from "../models/user.model.js";

import { generatePassword, successResponse } from "../utils/index.js";
import { ApiErrorReturnType, ApiSuccessReturnType } from "../utils/types.js";

import { withAudit } from "../middleware/audit-log.middleware.js";
import { AuditAction, ResourceType } from "../utils/enums/audit.enum.js";
import { AuthenticationError, BadRequestError, ConflictError, InternalServerError, NotFoundError, ValidationError } from "../utils/errors.js";
import { logger } from "../config/logger.config.js";
import mongoose, { Types } from "mongoose";
import { Organisation } from "../models/organisation.model.js";

import { ADMIN_EXCLUDED_CATEGORIES, category as Category } from "../utils/enums/catagory.enum.js";
import { File } from "../models/file.model.js";
import { Folder } from "../models/folder.model.js";
import { FileSharing } from "../models/file-sharing.model.js";
import z, { email, uuid } from "zod";
import { PasswordResetToken } from "../models/password-reset.modal.js";
import { backup } from "node:sqlite";
import { categoryType } from "../models/types.js";
import validator from "validator";
import { SendTransacSms } from "@getbrevo/brevo";
import { sendSMS, sendSMSViaTwilio } from "../services/sms.service.js";
import { twilioClient } from "../config/sms.config.js";
import { sendPasswordResetEmail, sendWelcomeEmail } from "../services/email.service.js";
import { Permission } from "../models/permission.model.js";

type CreateUserReqBody = {
  email: string,
  firstName: string,
  lastName: string,
  position: string,
  title: string,
  role: string,
  orgId: string,
  category: categoryType,
  phoneNo: string
}

const _createUser = async (req: Request<unknown, unknown, CreateUserReqBody>, res: Response<ApiSuccessReturnType | ApiErrorReturnType>, next: NextFunction): Promise<any> => {
  try {
    const { email, firstName, lastName, position, title, role, orgId, category, phoneNo } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new ConflictError(
        req.originalUrl,
        { email },
        "User with this email already exists"
      );
    }

    if (role === "admin") {
      if (ADMIN_EXCLUDED_CATEGORIES.includes(category)) {
        throw new BadRequestError(req.originalUrl, "", "Invalid Category for Admin");
      }
    }

    const plainPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const newUser = await User.create({
      title,
      firstName,
      lastName,
      position,
      email,
      password: hashedPassword,
      role,
      ...(phoneNo && { phoneNo }),
      isActive: false
    });

    if (orgId) {
      newUser.orgId = new Types.ObjectId(orgId)
    }
    if (category) {
      newUser.category = category
    }
    newUser.save()

    await sendWelcomeEmail(email, plainPassword);

    logger.info("User created successfully", {
      userId: newUser._id,
      email: newUser.email,
      role: newUser.role,
      category: newUser.category,
      createdBy: req.user?.userId,
      requestId: req.id,
    });

    return successResponse(201, {
      _id: newUser._id,
      title: newUser.title,
      firstName: newUser.firstName,
      lastName: newUser.lastName,
      ...(position && { position: newUser.position }),
      email: newUser.email,
      ...(category && { category: newUser.category }),
      orgId,
      role: newUser.role,
      phoneNo: newUser.phoneNo,
      position: newUser.position,
      isActive: newUser.isActive,
      password: plainPassword, // show once
    }, `User created successfully`, res);
    
  } catch (err: any) {
    next(err);
  }
};

// Get all the users in the DB with some filterations
export const getUser = async (
  req: Request<{}, unknown, unknown, {
    page?: string;
    limit?: string;
    search?: string;
    sortKey?: string;
    filterBy?: string | string[];
    orgId?: string
  }>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
): Promise<any> => {
  try {

    if (!req.user?.userId) {
      throw new AuthenticationError(req.originalUrl, null, "You are not authorized to perform this action");
    }

    const {
      page = "1",
      limit = "5",
      search,
      sortKey,
      filterBy,
      orgId,
    } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (isNaN(pageNumber) || pageNumber <= 0) {
      throw new ValidationError('Invalid page number', req.originalUrl, { page });
    }
    if (isNaN(limitNumber) || limitNumber <= 0) {
      throw new ValidationError('Invalid limit number', req.originalUrl, { limit });
    }

    // Sort handling
    const rawSortKey = (sortKey as string) ?? "-createdAt"; // Default to newest first
    const sortOrder = rawSortKey.startsWith('-') ? -1 : 1;
    const cleanSortKey = rawSortKey.replace(/^-/, "");

    const allowedSortKeys = ["name", "email", "role", "category", "isActive", "lastLoginAt", "createdAt", "updatedAt", "orgName"] as const;
    type AllowedSortKey = typeof allowedSortKeys[number];

    if (!allowedSortKeys.includes(cleanSortKey as AllowedSortKey)) {
      throw new ValidationError('Invalid sort key', req.originalUrl, `Allowed sort keys are ${allowedSortKeys.map(k => `'${k}'` || `'-${k}'`).join(", ")}`);
    }

    const sortFieldMap: Partial<Record<AllowedSortKey, string>> = {
      orgName: "organisation.name",
    };
    const sortField = sortFieldMap[cleanSortKey as AllowedSortKey] ?? cleanSortKey;

    // Filter handling
    const filterByArray: string[] = Array.isArray(filterBy) ? filterBy : filterBy ? [filterBy] : [];
    const categoryValues = Object.values(Category);
    const allowedFilters = ['active', 'inactive', 'admin', 'user', ...categoryValues] as const;

    filterByArray.forEach((f) => {
      if (!allowedFilters.includes(f as any)) {
        throw new ValidationError('Invalid filterBy value', req.originalUrl, {
          filterBy: f,
          allowed: ['active', 'inactive', 'admin', 'user', ...categoryValues]
        });
      }
    });

    // Only admin and user roles
    const baseMatch: any = {
      role: { $in: ['admin', 'user'] },
      _id: { $ne: req.user.userId }
    };

    if (orgId) {
      if (!Types.ObjectId.isValid(orgId)) {
        throw new ValidationError("Invalid orgId", req.originalUrl);
      }

      baseMatch.orgId = new Types.ObjectId(orgId);
    }

    // Admin and User only see their own orgs users
    // if(req.user.role !== 'super-admin') {
    //   if(!req.user.orgId || !Types.ObjectId.isValid(req.user.orgId)) {
    //     throw new ValidationError('Invalid or missing organization ID', req.originalUrl);
    //   }
    //   baseMatch.orgId = new Types.ObjectId(req.user.orgId);
    // }

    // Aggregation pipeline
    const pipeline: any[] = [
      { $match: baseMatch },
      {
        $lookup: {
          from: "organisations",
          localField: "orgId",
          foreignField: "_id",
          as: "organisation"
        }
      },
      { $unwind: { path: "$organisation", preserveNullAndEmptyArrays: true } },
    ];

    // Role filters
    const roleFilters = filterByArray.filter(role => role === 'admin' || role === 'user');
    if (roleFilters.length > 0) {
      pipeline.push({ $match: { role: { $in: roleFilters } } });
    }

    // Category filters
    const categoryFilters = filterByArray.filter(cat => categoryValues.includes(cat as any));
    if (categoryFilters.length > 0) {
      pipeline.push({ $match: { category: { $in: categoryFilters } } });
    }

    // active and inactive filters
    // The logic brakes needs to change that
    const activeFilters: boolean[] = [];
    if (filterByArray.includes('active')) activeFilters.push(true);
    if (filterByArray.includes('inactive')) activeFilters.push(false);
    if (activeFilters.length > 0) {
      pipeline.push({ $match: { isActive: { $in: activeFilters } } });
    }

    // Universal search
    if (search && typeof search === 'string' && search.trim().length > 0) {
      const regex = { $regex: search.trim(), $options: "i" };
      pipeline.push({
        $match: {
          $or: [
            { firstName: regex },
            { lastName: regex },
            { email: regex },
            // { role: regex },
            // { category: regex },
            // { "organisation.name": regex }
          ]
        }
      });
    }

    // Pagination facet
    const skip = (pageNumber - 1) * limitNumber;
    pipeline.push({
      $facet: {
        metadata: [{ $count: "totalCount" }],
        data: [
          { $sort: { [sortField]: sortOrder } },
          { $skip: skip },
          { $limit: limitNumber },
          {
            $project: {
              _id: 1,
              name: { $concat: ["$firstName", " ", "$lastName"] },
              title: 1,
              firstName: 1,
              lastName: 1,
              position: 1,
              phoneNo: 1,
              email: 1,
              role: 1,
              isActive: 1,
              lastLoginAt: 1,
              category: 1,
              orgId: 1,
              orgName: "$organisation.name",
              createdAt: 1,
              updatedAt: 1
            }
          }
        ]
      }
    });

    const [result] = await User.aggregate(pipeline);

    const totalCount = result.metadata[0]?.totalCount ?? 0;
    const users = result.data ?? [];

    const totalPages = totalCount > 0 ? Math.ceil(totalCount / limitNumber) : 1;

    const pagination = {
      currentPage: pageNumber,
      totalPages,
      totalCount,
      limit: limitNumber,
      hasNextPage: pageNumber < totalPages,
      hasPrevPage: pageNumber > 1,
    };

    return successResponse(200, {
      users,
      pagination
    }, users.length === 0 ? "No users found matching the criteria" : "Users retrieved successfully", res);
  }
  catch (error: any) {
    throw new InternalServerError(req.originalUrl, error, error.message);
  }
};

type EditUserReqBody = {
  title?: string,
  firstName?: string,
  lastName?: string,
  email?: string,
  position?: string,
  orgId?: string,
  phoneNo?: string,
  category?: categoryType,
  role?: 'admin' | 'user';
}

const _editUser = async (
  req: Request<{ id: string }, unknown, EditUserReqBody>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
  next: NextFunction
): Promise<any> => {
  try {
    const { id } = req.params;

    // Check authentication
    // ***IMPORTANT ***

    if (!req.user?.userId) {
      throw new AuthenticationError(
        req.originalUrl,
        null,
        "You are not authorized to perform this action"
      );
    }

    // Extract only name field - prevents email update
    const { firstName, lastName, position, title, email, phoneNo, category, orgId, role } = req.body;

    if (!firstName || typeof firstName !== "string") {
      throw new BadRequestError(
        req.originalUrl,
        { firstName },
        "Name is required and must be a string"
      );
    }

    const oldUser = await User.findById(id);

    if (!oldUser) {
      throw new NotFoundError(
        req.originalUrl,
        { userId: id },
        "User"
      );
    }
    if (title) {
      oldUser.title = title;
    }
    if (firstName) {
      oldUser.firstName = firstName;
    }
    if (lastName) {
      oldUser.lastName = lastName;
    }
    if (position) {
      oldUser.position = position;
    }
    if (email) {

      const exists = await User.findOne({
        email,
        _id: { $ne: id },
      });

      if (exists) {
        throw new BadRequestError(
          req.originalUrl,
          { email },
          "Email already exists"
        );
      }

      oldUser.email = email;
    }
    if (phoneNo) {
      const exists = await User.findOne({
        phoneNo,
        _id: { $ne: id },
      });

      if (exists) {
        throw new BadRequestError(
          req.originalUrl,
          { phoneNo },
          "Phone number already exists"
        );
      }

      oldUser.phoneNo = phoneNo;
      oldUser.phoneNo = phoneNo
    }
    if (category) {
      if (role === "admin") {
        if (ADMIN_EXCLUDED_CATEGORIES.includes(category)) {
          throw new BadRequestError(req.originalUrl, "", "Invalid Category for Admin");
        }
      }
      oldUser.category = category
    }
    if (orgId) {
      oldUser.orgId = new Types.ObjectId(orgId)
    }
    if (role) {
      oldUser.role = role
    }

    await oldUser.save();
    const userId = req.user.userId

    logger.info("User name updated successfully", {
      action: "UPDATE_USER_NAME",
      requestId: req.id,
      userId: id,
      updatedBy: userId // add here req.user.userId instead of userId
    });

    successResponse(
      200,
      oldUser,
      "User updated successfully",
      res
    );
  } catch (error: any) {
    next(error);
  }
};

const _deleteUser = async (
  req: Request,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
  next: NextFunction
): Promise<any> => {
  try {
    const { id } = req.params;
    const userId = new Types.ObjectId(id);
    const { deletionType } = req.body; // "hard" | "transfer"

    if (!req.user?.userId) {
      throw new AuthenticationError(
        req.originalUrl,
        null,
        "You are not authorized to perform this action"
      );
    }

    if (!deletionType || !["hard", "transfer"].includes(deletionType)) {
      throw new ValidationError(
        req.originalUrl,
        deletionType,
        "deletionType must be 'hard' or 'transfer'"
      );
    }

    const requestingUserId = req.user.userId;

    const targetUser = await User.findById(id);
    if (!targetUser) {
      throw new NotFoundError(req.originalUrl, { userId: id }, "User");
    }

    const session = await mongoose.startSession();
    session.startTransaction();

    try {
      if (deletionType === "hard") {
        // 1. Delete all files created by deleted user
        const [fileIds, folderIds] = await Promise.all([
          File.distinct("_id", { createdBy: userId }).session(session) as Promise<Types.ObjectId[]>,
          Folder.distinct("_id", { createdBy: userId }).session(session) as Promise<Types.ObjectId[]>,
        ]);

        // 3. Delete ALL permissions related to deleted user
        //    - permissions they granted to others (grantedBy)
        //    - permissions others granted to them (userId)
        await Permission.deleteMany(
          {
            $or: [
              { resourceId: { $in: fileIds }, resourceType: "file" },
              { resourceId: { $in: folderIds }, resourceType: "folder" },
              { grantedBy: userId },
              { userId: userId },
            ]
          },
          { session }
        );

        await FileSharing.deleteMany({
          $or: [
            { fileId: { $in: fileIds } },   // shared files that belonged to deleted user
            { userId: userId },              // files shared TO the deleted user
          ]
        }, { session });


        await File.deleteMany({ createdBy: userId }, { session });
        await Folder.deleteMany({ createdBy: userId }, { session });

      } else {
        const [fileIds, folderIds] = await Promise.all([
          File.distinct("_id", { createdBy: userId }).session(session) as Promise<Types.ObjectId[]>,
          Folder.distinct("_id", { createdBy: userId }).session(session) as Promise<Types.ObjectId[]>,
        ]);

        // Step 1 — transfer permissions granted by deleted user
        await Permission.updateMany(
          { grantedBy: userId },
          { grantedBy: requestingUserId, updatedBy: requestingUserId },
          { session }
        );

        // Step 2 — remove permissions where deleted user is receiver
        await Permission.deleteMany(
          { userId: userId },
          { session }
        );

        await FileSharing.deleteMany({ userId: userId }, { session });

        // Step 3 — find resources that STILL HAVE permissions
        const [fileIdsWithPermissions, folderIdsWithPermissions] = await Promise.all([
          Permission.distinct("resourceId", {
            resourceType: "file",
            resourceId: { $in: fileIds }, // ✅ FIX
          }).session(session),
          Permission.distinct("resourceId", {
            resourceType: "folder",
            resourceId: { $in: folderIds }, // ✅ FIX
          }).session(session),
        ]);

        // Step 4 — update/delete FILES
        await File.bulkWrite([
          {
            updateMany: {
              filter: { _id: { $in: fileIdsWithPermissions } },
              update: {
                $set: {
                  createdBy: requestingUserId,
                  updatedBy: requestingUserId,
                  "metadata.uploadedBy": requestingUserId,
                },
              },
            },
          },
          {
            deleteMany: {
              filter: { _id: { $in: fileIds, $nin: fileIdsWithPermissions } },
            },
          },
        ], { session });

        // Step 5 — update/delete FOLDERS
        await Folder.bulkWrite([
          {
            updateMany: {
              filter: { _id: { $in: folderIdsWithPermissions } },
              update: {
                $set: {
                  createdBy: requestingUserId,
                  updatedBy: requestingUserId,
                },
              },
            },
          },
          {
            deleteMany: {
              filter: { _id: { $in: folderIds, $nin: folderIdsWithPermissions } },
            },
          },
        ], { session });

        await Permission.deleteMany({
          $or: [
            {
              userId: requestingUserId,
              resourceId: { $in: fileIdsWithPermissions },
              resourceType: "file"
            },
            {
              userId: requestingUserId,
              resourceId: { $in: folderIdsWithPermissions },
              resourceType: "folder"
            },
          ]
        }, { session });

      }

      // Soft delete the user in both cases
      await User.findByIdAndDelete(
        userId,
        { session }
      );

      await session.commitTransaction();
    } catch (err) {
      await session.abortTransaction();
      throw err;
    } finally {
      session.endSession();
    }

    logger.info("User deleted successfully", {
      action: "DELETE_USER",
      requestId: req.id,
      userId,
      deletedBy: requestingUserId,
      deletionType,
    });

    successResponse(200, targetUser, "User deleted successfully", res);

  } catch (error: any) {
    next(error);
  }
};


export const changeStatusOf2FA = async (req: Request<unknown, unknown, { isEnabled: boolean }>, res: Response) => {
  const { isEnabled } = req.body

  if (typeof isEnabled !== "boolean") {
    throw new BadRequestError("Invalid 2FA value");
  }


  if (!req.user?.userId) {
    throw new AuthenticationError(
      req.originalUrl,
      null,
      "You are not authorized to perform this action"
    );
  }
  const userId = req.user?.userId
  try {
    const user = await User.findByIdAndUpdate(userId, {
      $set: {
        "twoFactor.enabled": isEnabled,
        updatedBy: userId
      }
    },
      {
        new: true
      })
    if (!user) {
      throw new NotFoundError(req.originalUrl, "User Not found")
    }
    return successResponse(200, user, "Updated Successfully", res)
  }
  catch (err: any) {
    throw new InternalServerError(req.originalUrl, "", err.message)
  }
}

export const updateNofityVia = async (req: Request<unknown, unknown, { via: "sms" | "whatsapp" }>, res: Response) => {
  const { via } = req.body

  if (!via) {
    throw new BadRequestError(req.originalUrl, "", "Via value is missing")
  }
  if (!req.user?.userId) {
    throw new AuthenticationError(req.originalUrl, "", "Un Authorized User")
  }
  const userId = req.user?.userId
  try {
    const user = await User.findByIdAndUpdate(userId, { $set: { notifyVia: via } }, { new: true })
    if (!user) {
      throw new NotFoundError(req.originalUrl)
    }

    return successResponse(200, user, "Updated", res)

  }
  catch (err: any) {
    throw new InternalServerError(req.originalUrl, "", err.message)
  }

}

export const sendPasswordResetToken = async (req: Request<unknown, unknown, { email: string }>, res: Response) => {
  const { email } = req.body
  if (!email) {
    throw new BadRequestError(req.originalUrl, "", "Email is missing")
  }
  const emailSchema = z.string().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, { message: "Invalid email format." });

  if (!emailSchema.safeParse(email).success) {
    throw new BadRequestError(
      req.originalUrl,
      { email },
      "Invalid email format"
    );
  }
  try {
    const user = await User.findOne({ email })
    if (!user) {
      throw new NotFoundError(req.originalUrl, "", "Invalid Email")
    }

    await PasswordResetToken.updateMany(
      { email, used: false },
      { $set: { used: true } }
    );

    const token = Math.floor(100000 + Math.random() * 900000).toString();
    const tokenHash = await bcrypt.hash(token, 10);

    await PasswordResetToken.create({ email, tokenHash, used: false, expiresAt: new Date(Date.now() + 5 * 60 * 1000) })

    await sendPasswordResetEmail(email, user?.title + ' ' + user?.firstName + " " + user?.lastName, token);

    return successResponse(200, true, "Email is Sended", res)

  } catch (err: any) {
    throw new InternalServerError(req.originalUrl, err.message, err.message)
  }

}


export const verifyPasswordResetToken = async (req: Request<unknown, unknown, { token: string, email: string }>, res: Response) => {
  const { token, email } = req.body
  if (!token) {
    throw new BadRequestError(req.originalUrl, "", "token is missing")
  }
  if (!email) {
    throw new BadRequestError(req.originalUrl, "", "Email is missing")
  }
  try {
    const userData = await PasswordResetToken.findOne({ email, used: false })

    if (!userData) {
      throw new NotFoundError(req.originalUrl, "", "Invalid Email")
    }

    const isValid = await bcrypt.compare(token, userData?.tokenHash)

    if (!isValid) {
      throw new ConflictError(req.originalUrl, "", "Token is mismatch")
    }
    userData.used = true
    userData.save()

    return successResponse(200, true, "Valid Token", res)

  }
  catch (err: any) {
    if (err instanceof BadRequestError ||
      err instanceof NotFoundError ||
      err instanceof ConflictError) {
      throw err; // ✅ preserve correct status code
    }

    throw new InternalServerError(req.originalUrl, err.message);
  }

}

const PASSWORD_REGEX =
  /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

const isValidPassword = (password: string) =>
  PASSWORD_REGEX.test(password);

export const resetPassword = async (req: Request<unknown, unknown, { email: string, newPassword: string, confirmPassword: string }>, res: Response) => {


  const { confirmPassword, email, newPassword } = req.body
  if (!email || !confirmPassword || !newPassword) {
    throw new BadRequestError(req.originalUrl, "", "Required field is missing")
  }
  if (newPassword !== confirmPassword) {
    throw new ConflictError(req.originalUrl, "", "Password mispatch")
  }
  if (!isValidPassword(newPassword)) {
    throw new ConflictError(
      req.originalUrl,
      "",
      "Password must be at least 8 characters long and include uppercase, lowercase, number and special character"
    );
  }
  try {
    const user = await User.findOne({ email })
    if (!user) {
      throw new NotFoundError(req.originalUrl, "", "Invalid email")
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10)
    user.password = hashedPassword
    user.save()

    return successResponse(200, user, "Updated Successfully", res);

  }
  catch (err: any) {
    throw new InternalServerError(req.originalUrl, err.message)
  }
}

export const searchEmails = async (req: Request<unknown, unknown, unknown, { email: string }>, res: Response) => {
  const { email } = req.query
  if (!email) {
    throw new BadRequestError(req.originalUrl, "", "Required field is missing")
  }
  if (!req.user?.userId) {
    throw new AuthenticationError(req.originalUrl, "", "Un Authorized")
  }
  try {
    const escapedEmail = email.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`);

    const emails = await User.find({
      email: { $regex: `^${escapedEmail}`, $options: "i" }
    }).select("email -_id")

    return successResponse(200, emails, "Fetched", res);

  }
  catch (err: any) {
    throw new InternalServerError(req.originalUrl, "", err.message)
  }
}

// Public controllers

export const createUser = withAudit(
  AuditAction.USER_CREATE,
  async (req, responseData) => {
    return {
      resourceId: responseData?._id.toString(),
      resourceName: responseData?.data || req.body.email,
      details: {
        oldValues: null,
        newValues: {
          email: req.body.email,
          name: req.body.name,
          role: req.body.role,
          isActive: responseData?.isActive,
        },
        metadata: {
          field: ['email', 'name', 'role', 'isActive'],
          createdBy: req.user?.name,
          role: req.user?.role,
          resourceType: ResourceType.USER
        },
        affectedCount: 1
      }
    }
  }
)(_createUser as any);

export const editUser = withAudit(
  AuditAction.USER_UPDATE,
  async (req, responseData) => {
    return {
      resourceId: req.params.id || '',
      resourceName: responseData?.user?.email,
      details: {
        oldValues: { name: responseData?.oldName },
        newValues: { name: req.body.name, email: req.body.email },
        metadata: {
          field: 'name',
          updatedBy: req.user?.name,
          role: req.user?.role,
          resourceType: ResourceType.USER
        },
        affectedCount: 1
      }
    }
  }
)(_editUser as any)

export const deleteUser = withAudit(
  AuditAction.USER_DELETE,
  async (req, responseData) => {
    return {
      resourceId: req.params.id || '',
      resourceName: responseData?.email,
      details: {
        oldValues: {
          email: responseData?.email,
          name: responseData?.name,
        },
        newValues: null,
        metadata: {
          userRole: responseData?.role, // delete res role
          deletedBy: req.user?.name,
          role: req.user?.role, // login role
          resourceType: ResourceType.USER
        },
        affectedCount: 1
      }
    }
  }
)(_deleteUser as any)