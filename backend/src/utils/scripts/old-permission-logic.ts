import { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";

import { logger } from "../../config/logger.config";

import { Folder } from "../../models/folder.model";
import { Permission } from "../../models/permission.model";
import { User } from "../../models/user.model";
import { File } from "../../models/file.model";

import { withAudit } from "../../middleware/audit-log.middleware";

import { pushToEmailQueue } from "../../queues/email.queue";
import { MailContentType } from "../../services/types";
import { BadRequestError, InternalServerError, NotFoundError } from "../errors";
import { invalidatePermissionCache } from "../permissionCache";

import { AccessGrantParams } from "../../controllers/types";
import { ApiSuccessReturnType, ApiErrorReturnType } from "../types";

import { AuditAction, ResourceType } from "../enums/audit.enum";
import { successResponse } from "..";

// Grant permissions to a user for a specific resource
const _grantPermission = async (
  req: Request<{}, unknown, AccessGrantParams, {}>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
  next: NextFunction
): Promise<any> => {
  try {
    const { userId, resourceId, resourceType, actions, expireAt, override } =
      req.body;
    const granterId = req.user?.userId;

    if (
      !userId ||
      !resourceId ||
      !resourceType ||
      !actions ||
      !Array.isArray(actions)
    ) {
      throw new BadRequestError(
        req.originalUrl,
        null,
        "Missing required fields"
      );
    }

    if (
      !Types.ObjectId.isValid(userId) ||
      !Types.ObjectId.isValid(resourceId)
    ) {
      throw new BadRequestError(
        req.originalUrl,
        { userId, resourceId },
        "User ID and Resource ID must be valid ObjectIds"
      );
    }

    if (resourceType !== "file" && resourceType !== "folder") {
      throw new BadRequestError(
        req.originalUrl,
        { resourceType },
        'Resource type must be either "file" or "folder"'
      );
    }

    // Validate actions for extra security
    const validActions = Object.values(Permissions);
    const invalidActions = actions.filter(
      (action: string) => !validActions.includes(action as any)
    );

    if (invalidActions.length > 0) {
      throw new BadRequestError(
        req.originalUrl,
        { invalidActions },
        `Invalid actions: ${invalidActions.join(", ")}`
      );
    }

    // Check if target user exists
    const targetUser = await User.findById(userId)
      .select("_id firstName lastName email")
      .lean();
    if (!targetUser) {
      throw new NotFoundError(
        req.originalUrl,
        { userId },
        "User"
      );
    }

    const resource =
      resourceType === "file"
        ? await File.findOne({
          _id: new Types.ObjectId(resourceId),
          isDeleted: false,
        }).lean()
        : await Folder.findOne({
          _id: new Types.ObjectId(resourceId),
          isDeleted: false,
        }).lean();

    if (!resource) {
      throw new NotFoundError(
        req.originalUrl,
        { resourceId, resourceType },
        "Resource"
      );
    }

    const resourceName = resourceType === "file"
      ? (resource as any).metadata?.originalName || 'Unknown File'
      : (resource as any).name || 'Unknown Folder';

    // Check if permission already exists, just update the permission
    const existingPermission = await Permission.findOne({
      userId: userId,
      resourceId,
      resourceType,
    });

    if (existingPermission) {
      if (actions && actions.every(action => existingPermission.actions.includes(action)) && actions.length === existingPermission.actions.length) {
        throw new BadRequestError(
          req.originalUrl,
          { actions },
          "All the actions already exists in the permission"
        )
      }

      const oldActions = existingPermission.actions;
      existingPermission.actions = actions;
      existingPermission.expireAt = expireAt ? new Date(expireAt) : null;
      existingPermission.override = override || false;
      existingPermission.updatedAt = new Date();

      await existingPermission.populate({
        path: 'resourceId',
        select: 'name',
        model: existingPermission.resourceType === 'file' ? 'File' : 'Folder'
      })
      await existingPermission.save();

      invalidatePermissionCache(userId.toString(), resourceId.toString());

      logger.warn("Permission updated", {
        action: "UPDATE_PERMISSION",
        requestId: req.id,
        resourceId,
        resourceType,
        targetUserId: userId,
        updatedBy: granterId,
        actions,
        override: override || false,
      });

      return successResponse(200, {
        permission: {
          ...existingPermission.toObject(),
          userId: {
            _id: targetUser?._id,
            name: `${targetUser.firstName} ${targetUser.lastName}`,
            email: targetUser?.email
          },
          resourceName
        },
        oldActions,
      }, `Permission updated for ${resourceName}.`, res)
    }

    // Create new permission, if not exists
    const newPermission: any = await Permission.create({
      userId: new Types.ObjectId(userId),
      resourceId,
      resourceType,
      actions,
      grantedBy: granterId!,
      grantedAt: new Date(),
      updatedAt: new Date(),
      expireAt: expireAt ? expireAt : null,
      isInherited: false,
      override: override || false,
    });

    invalidatePermissionCache(userId.toString(), resourceId.toString());

    const mailContent: MailContentType = {
      sender: {
        email: process.env.BREVO_EMAIL as string,
        name: process.env.WEB_APPLICATION_NAME as string,
      },
      to: [{ email: targetUser?.email! }],
      subject: "Access Granted",
      htmlContent: `<p>
      Provided Access - ${actions}
      </p>`
    };

    pushToEmailQueue(mailContent)

    logger.warn("Permission granted", {
      action: "GRANT_PERMISSION",
      requestId: req.id,
      resourceId,
      resourceType,
      targetUserId: userId,
      grantedBy: granterId,
      actions,
      expireAt: expireAt || null,
      override: override || false,
    });

    return successResponse(201, {
      permission: {
        ...newPermission._doc,
        userId: {
          _id: targetUser?._id,
          name: `${targetUser.firstName} ${targetUser.lastName}`,
          email: targetUser?.email
        },
        resourceName
      }
    }, `Permission granted for ${resourceName}.`, res)
  }
  catch (error: any) {
    next(error);
  }
};

// Get all permissions for a specific user
export const getUserPermissions = async (
  req: Request<{}, unknown, unknown, { resourceType?: string }>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
): Promise<any> => {
  try {
    const userId = req.user?.userId;
    const { resourceType } = req.query;

    if (!userId || !Types.ObjectId.isValid(userId!)) {
      throw new BadRequestError(
        req.originalUrl,
        { userId },
        "User ID must be a valid ObjectId"
      );
    }

    const query: any = {
      userId,
      $or: [{ expireAt: { $gte: new Date() } }, { expireAt: null }],
    };

    if (resourceType === "file" || resourceType === "folder") {
      query.resourceType = resourceType;
    }

    const permissions = await Permission.find(query)
      .populate("grantedBy", "firstName lastName email")
      .sort({ grantedAt: -1 })
      .lean();

    // Map the permissions to include constructed name
    const mappedPermissions = permissions.map((perm: any) => ({
      ...perm,
      grantedBy: perm.grantedBy ? {
        ...perm.grantedBy,
        name: `${perm.grantedBy.firstName} ${perm.grantedBy.lastName}`
      } : null
    }));

    logger.info("User permissions retrieved", {
      action: "GET_USER_PERMISSIONS",
      requestId: req.id,
      userId,
      resourceType: resourceType || "all",
      count: mappedPermissions.length,
    });


    return successResponse(200, {
      permissions: mappedPermissions,
      count: mappedPermissions.length,
    }, 'User permissions retrieved', res)
  }
  catch (error: any) {
    throw new InternalServerError(req.originalUrl, error, error.message);
  }
};

export const grantPermission = withAudit(
  AuditAction.PERMISSION_GRANT,
  async (req, responseData) => {
    return {
      resourceId: req.body.resourceId,
      resourceName: responseData?.permission.resourceName,
      // resourceType: req.body.resourceType,
      details: {
        oldValues: responseData?.oldActions ? { actions: responseData.oldActions } : null,
        newValues: { actions: req.body.actions },
        metadata: {
          targetUserId: req.body.userId,
          targetUserName: responseData?.permission?.userId?.name,
          grantedBy: req.user?.name,
          expireAt: req.body.expireAt || null,
          override: req.body.override || false,
          role: req.user?.role,
          resourceType: req.body.resourceType === "file" ? ResourceType.FILE : ResourceType.FOLDER
        },
        affectedCount: 1
      }
    }
  }
)(_grantPermission as any);