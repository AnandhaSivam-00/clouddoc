import { NextFunction, Request, Response } from "express";
import { PipelineStage, Types } from "mongoose";

import { File } from "../models/file.model";
import { Folder } from "../models/folder.model";
import { Permission } from "../models/permission.model";
import { User } from "../models/user.model";

import { logger } from "../config/logger.config";
import { withAudit } from "../middleware/audit-log.middleware";

import { cleanupExpiredPermissions } from "../services/systemhealths/permission-cleanup.service";
import { resolveEffectivePermissions } from "../services/permission.service";

import { ApiErrorReturnType, ApiSuccessReturnType } from "../utils/types";
import { BulkGrantParams, MetadataType } from "./types";
import { Permissions } from "../utils/enums/permissions.enum";
import { AuditAction, ResourceType } from "../utils/enums/audit.enum";
import { successResponse } from "../utils";
import { AuthorizationError, BadRequestError, InternalServerError, NotFoundError, ValidationError } from "../utils/errors";
import { invalidatePermissionCache } from "../utils/permissionCache";
import { PermissionType } from "../models/types";


// Bulk grant permissions to multiple users for multiple resources
const _bulkGrantPermission = async (
  req: Request<{}, unknown, BulkGrantParams, {}>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
  next: NextFunction
): Promise<any> => {
  const granterId = req.user?.userId;
  const { grants } = req.body;

  if (!grants || !Array.isArray(grants) || grants.length === 0) {
    throw new BadRequestError(req.originalUrl, null, "Grants array is required and must not be empty");
  }

  // Validate all grants upfront
  const validationErrors: Array<{ index: number; error: string; details?: any }> = [];
  const validGrants: any[] = [];

  // Basic validation
  for (let i = 0; i < grants.length; i++) {
    const grant = grants[i];
    const errors: string[] = [];

    if (!grant?.userId) errors.push("userId is required");
    if (!grant?.resourceId) errors.push("resourceId is required");
    if (!grant?.resourceType) errors.push("resourceType is required");
    if (!grant?.actions || !Array.isArray(grant.actions) || grant.actions.length === 0) {
      errors.push("actions is required and must be a non-empty array");
    }

    if (grant?.resourceType && grant.resourceType !== "file" && grant.resourceType !== "folder") {
      errors.push('resourceType must be either "file" or "folder"');
    }

    if (grant?.userId && !Types.ObjectId.isValid(grant.userId)) {
      errors.push("userId must be a valid ObjectId");
    }

    if (grant?.resourceId && !Types.ObjectId.isValid(grant.resourceId)) {
      errors.push("resourceId must be a valid ObjectId");
    }

    if (errors.length > 0) {
      validationErrors.push({ index: i, error: "Validation failed", details: { errors } });
      continue;
    }

    validGrants.push(grant);
  }

  if (validationErrors.length > 0) {
    throw new BadRequestError(req.originalUrl, { validationErrors }, `Validation failed for ${validationErrors.length} grant(s)`);
  }

  // const oldValue = Permission.findById(folderId).select('actions').lean();

  try {
    // Collect unique userIds and resourceIds for batch fetching
    const userIds = [...new Set(validGrants.map(grant => grant.userId))];
    const resourceIds = [...new Set(validGrants.map(grant => grant.resourceId))];

    // Fetch all target users in a single query
    const users = await User.find({
      _id: { $in: userIds.map(id => new Types.ObjectId(id)) }
    }).select("_id title firstName lastName email").lean();

    const usersMap = new Map<string, any>();
    users.forEach(user => {
      usersMap.set(user._id.toString(), {
        ...user,
        name: `${user.firstName} ${user.lastName}`
      });
    });

    // Fetch all resources
    const fileResources = await File.find({
      _id: {
        $in: resourceIds
          .filter(id => validGrants.some(g => g.resourceType === "file" && g.resourceId === id))
          .map(id => new Types.ObjectId(id))
      },
      isDeleted: false
    }).lean();

    const folderResources = await Folder.find({
      _id: {
        $in: resourceIds
          .filter(id => validGrants.some(g => g.resourceType === "folder" && g.resourceId === id))
          .map(id => new Types.ObjectId(id))
      },
      isDeleted: false
    }).lean();

    const resourcesMap = new Map<string, any>();
    [...fileResources, ...folderResources].forEach(resource => {
      resourcesMap.set(resource._id.toString(), resource);
    });

    // Validate that all users and resources exist
    const missingUsers: string[] = [];
    const missingResources: string[] = [];

    for (const grant of validGrants) {
      if (!usersMap.has(grant.userId)) {
        missingUsers.push(grant.userId);
      }

      if (!resourcesMap.has(grant.resourceId)) {
        missingResources.push(grant.resourceId);
      }
    }

    if (missingUsers.length > 0 || missingResources.length > 0) {
      const errorDetails: any = {};
      if (missingUsers.length > 0) {
        errorDetails.missingUsers = missingUsers;
      }
      if (missingResources.length > 0) {
        errorDetails.missingResources = missingResources;
      }

      throw new NotFoundError(req.originalUrl, errorDetails, "Some users or resources were not found");
    }

    // Validate actions for all grants
    const validActions = Object.values(Permissions);
    const actionValidationErrors: Array<{ index: number; invalidActions: string[] }> = [];

    for (let i = 0; i < validGrants.length; i++) {
      const grant = validGrants[i];
      const invalidActions = grant.actions.filter(
        (action: string) => !validActions.includes(action as any)
      );

      if (invalidActions.length > 0) {
        actionValidationErrors.push({ index: i, invalidActions });
      }
    }

    if (actionValidationErrors.length > 0) {
      throw new BadRequestError(req.originalUrl, { actionValidationErrors }, "Invalid actions found in some grants");
    }

    // A user can only grant permissions that are a strict subset of their own effective permissions on that resource. 
    // super-admin and the resource creator are exceptions

    // Pre-fetch granter's effective permissions
    // Collect unique resource keys the granter needs to be checked against.
    // Keyed by "resourceId-resourceType" to handle files and folders with
    const uniqueResourceKeys = [...new Map(validGrants.map(grant => [`${grant.resourceId}-${grant.resourceType}`, grant])).values()];

    const granterPermissionsMap = new Map<string, PermissionType[]>();

    if (req?.user?.role !== 'super-admin') {
      await Promise.all(
        uniqueResourceKeys.map(async (grant) => {
          const resource = resourcesMap.get(grant.resourceId);
          const isOwner = resource?.createdBy?.toString() === granterId?.toString();

          if (isOwner) { // no need for resolve that
            granterPermissionsMap.set(`${grant.resourceId}-${grant.resourceType}`, Object.values(Permissions) as PermissionType[]);
            return;
          }

          const effectivePermissions = await resolveEffectivePermissions(
            new Types.ObjectId(granterId),
            new Types.ObjectId(grant.resourceId),
            grant.resourceType
          );

          granterPermissionsMap.set(`${grant.resourceId}-${grant.resourceType}`, effectivePermissions);
        })
      )
    }

    // Check existing permissions for all grants
    const existingPermissions = await Permission.find({
      $or: validGrants.map(grant => ({
        userId: new Types.ObjectId(grant.userId),
        resourceId: new Types.ObjectId(grant.resourceId),
        resourceType: grant.resourceType
      }))
    }).lean();

    const existingPermissionsMap = new Map<string, any>();
    existingPermissions.forEach(perm => {
      const key = `${perm.userId.toString()}-${perm.resourceId.toString()}-${perm.resourceType}`;
      existingPermissionsMap.set(key, perm);
    });

    const bulkOperations: any[] = [];
    const results: any[] = [];
    const cacheInvalidations = new Set<string>();

    for (let i = 0; i < validGrants.length; i++) {
      const grant = validGrants[i];
      const key = `${grant.userId}-${grant.resourceId}-${grant.resourceType}`;
      const existingPermission = existingPermissionsMap.get(key);
      const user = usersMap.get(grant.userId);
      const resource = resourcesMap.get(grant.resourceId);

      const resourceName = grant.resourceType === "file"
        ? (resource as any).metadata?.originalName || 'Unknown File'
        : (resource as any).name || 'Unknown Folder';

      if (req?.user?.role !== 'super-admin') {
        const granterActions = granterPermissionsMap.get(`${grant.resourceId}-${grant.resourceType}`) ?? [];

        const unauthorizedActions = grant.actions.filter((action: string) => !granterActions.includes(action as PermissionType));

        if (unauthorizedActions.length > 0) {
          results.push({
            grantIndex: i,
            status: "failed",
            reason: "Cannot grant permissions you do not hold",
            unauthorizedActions,
            userId: grant.userId,
            resourceId: grant.resourceId,
            resourceType: grant.resourceType,
            resourceName
          });
          continue;
        }
      }

      // Check if all actions already exist
      if (existingPermission &&
        grant.actions.every((action: string) => existingPermission.actions.includes(action)) &&
        grant.actions.length === existingPermission.actions.length) {

        results.push({
          grantIndex: i,
          status: "skipped",
          reason: "All actions already exist",
          userId: grant.userId,
          resourceId: grant.resourceId,
          resourceType: grant.resourceType,
          resourceName
        });
        continue;
      }

      const now = new Date();
      const expireAt = grant.expireAt ? new Date(grant.expireAt) : null;

      if (existingPermission) {
        const updateDoc: any = {
          actions: grant.actions,
          updatedAt: now,
          updatedBy: granterId,
          override: grant.override || false
        };

        if (grant.expireAt !== undefined) {
          updateDoc.expireAt = expireAt;
        }

        bulkOperations.push({
          updateOne: {
            filter: { _id: existingPermission._id },
            update: { $set: updateDoc }
          }
        });

        results.push({
          grantIndex: i,
          status: "updated",
          userId: grant.userId,
          resourceId: grant.resourceId,
          resourceType: grant.resourceType,
          resourceName,
          oldActions: existingPermission.actions
        });
      }
      else {
        bulkOperations.push({
          insertOne: {
            document: {
              userId: new Types.ObjectId(grant.userId),
              resourceId: new Types.ObjectId(grant.resourceId),
              resourceType: grant.resourceType,
              actions: grant.actions,
              grantedBy: granterId,
              updatedBy: granterId,
              grantedAt: now,
              updatedAt: now,
              expireAt: expireAt,
              isInherited: false,
              override: grant.override || false
            }
          }
        });

        results.push({
          grantIndex: i,
          status: "created",
          userId: grant.userId,
          resourceId: grant.resourceId,
          resourceType: grant.resourceType,
          resourceName
        });
      }

      // Add to cache invalidation set
      cacheInvalidations.add(`${grant.userId}-${grant.resourceId}`);
    }

    if (bulkOperations.length === 0) {
      return successResponse(200, {
        results,
        summary: {
          totalGrants: validGrants.length,
          created: 0,
          updated: 0,
          skipped: validGrants.length
        }
      }, 'All grants were skipped (permissions already exist).', res);
    }

    const bulkResult = await Permission.bulkWrite(bulkOperations);

    // Invalidate cache for all affected user-resource pairs
    cacheInvalidations.forEach(cacheKey => {
      const [userId, resourceId] = cacheKey.split('-');
      invalidatePermissionCache(userId, resourceId);
    });

    const summary = {
      created: results.filter(r => r.status === "created").length,
      updated: results.filter(r => r.status === "updated").length,
      skipped: results.filter(r => r.status === "skipped").length,
      failed: results.filter(r => r.status === "failed").length,
    }

    logger.warn("Bulk permissions granted", {
      action: "BULK_GRANT_PERMISSION",
      requestId: req.id,
      totalGrants: validGrants.length,
      created: bulkResult.insertedCount,
      updated: bulkResult.modifiedCount,
      grantedBy: granterId,
      summary,
    });

    return successResponse(200, {
      results,
      summary: {
        totalGrants: validGrants.length,
        created: bulkResult.insertedCount,
        updated: bulkResult.modifiedCount,
        skipped: results.filter(r => r.status === "skipped").length,
        failed: results.filter(r => r.status === "failed").length,
      },
      bulkResult
    }, `Permission Granted! \n ${summary.created || 0} created, ${summary.updated || 0} updated, ${summary.skipped || 0} skipped and ${summary.failed || 0} failed.`, res);
  }
  catch (error: any) {
    next(error);
  }
};

// Revoke permissions from a user for a specific resource
const _revokePermission = async (
  req: Request<{ permissionId: string }, unknown, unknown, {}>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
  next: NextFunction
): Promise<any> => {
  try {
    const { permissionId } = req.params;
    const id = new Types.ObjectId(permissionId);

    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestError(
        req.originalUrl,
        { permissionId },
        'Permission ID must be a valid ObjectId'
      );
    }

    const permission: any = await Permission.findById(id).populate('userId', 'firstName lastName email')

    if (!permission) {
      throw new NotFoundError(
        req.originalUrl,
        { permissionId },
        'Permission'
      );
    }

    await permission.populate({
      path: 'resourceId',
      select: 'name',
      model: permission.resourceType === 'file' ? 'File' : 'Folder'
    });

    await Permission.findByIdAndDelete(id);

    invalidatePermissionCache(
      permission.userId._id.toString(),
      permission.resourceId._id.toString()
    )

    logger.warn("Permission revoked", {
      action: "REVOKE_PERMISSION",
      requestId: req.id,
      permissionId,
      revokedBy: req.user?.userId,
    });

    const permissionData = permission._doc;

    return successResponse(200, {
      resourceName: permissionData.resourceId.name,
      ...permissionData,
      resourceId: permissionData.resourceId._id,
    }, `Permission revoked for ${permissionData.resourceId.name}.`, res)
  }
  catch (error: any) {
    next(error);
  }
};

const _revokeResourcePermissions = async (
  req: Request<{ resourceId: string, resourceType: string }, unknown, unknown, {}>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
  next: NextFunction
): Promise<any> => {
  try {
    const { resourceId, resourceType } = req.params;

    if (!Types.ObjectId.isValid(resourceId)) {
      throw new BadRequestError(
        req.originalUrl,
        { resourceId },
        'Resource ID must be a valid ObjectId'
      );
    }

    const objectId = new Types.ObjectId(resourceId);

    if (resourceType !== 'file' && resourceType !== 'folder') {
      throw new ValidationError('Invalid resource type', req.originalUrl, { resourceType });
    }

    if (!req?.resourceInfo) {
      throw new NotFoundError(
        req.originalUrl,
        { resourceId },
        'Resource not found'
      );
    }

    const resourceName = req.resourceInfo.resourceName;

    // Find all permissions for this resource
    const permissions = await Permission
      .find({
        resourceId: objectId,
        resourceType
      })
      .populate({
        path: 'userId',
        select: 'firstName lastName email',
        model: 'User'
      });

    const { deletedCount } = await Permission.deleteMany({ resourceId: objectId });

    // Invalidate cache
    invalidatePermissionCache(req?.user?.userId.toString(), resourceId);

    logger.warn("Permissions revoked for resource", {
      action: "REVOKE_RESOURCE_PERMISSIONS",
      requestId: req.id,
      resourceId,
      resourceType,
      revokedBy: req.user?.userId,
      revokedCount: deletedCount,
    });

    const revokedUsers = permissions.map((permission: any) => ({
      userId: permission.userId?._id ?? null,
      name: permission.userId ? `${permission.userId.firstName} ${permission.userId.lastName}` : 'Unknown/User Deleted',
    })).filter(user => user.userId !== null);

    const message =
      deletedCount > 0
        ? `${deletedCount} permissions for the ${resourceName} have been revoked.`
        : `No permissions were found to revoke for the resource ${resourceName}.`;

    return successResponse(200, {
      resourceId,
      resourceName,
      revokedCount: deletedCount,
      revokedUsers,
    }, message, res);
  }
  catch (error: any) {
    next(error);
  }
};

// Get all resources with permissions grouped by resource
export const getAllResourcePermissions = async (
  req: Request<{}, unknown, unknown, {
    page?: string;
    limit?: string;
    sortKey?: string;
    search?: string;
    searchBy?: string;
    resourceType?: string;
    status?: string;
    orgId?: string;
  }>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
): Promise<any> => {
  try {
    const {
      page = "1",
      limit = "5",
      sortKey = "-createdAt",
      search,
      searchBy,
      resourceType,
      status,
      orgId
    } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (isNaN(pageNumber) || pageNumber <= 0) {
      throw new ValidationError('Invalid page number', req.originalUrl, { page });
    }

    if (isNaN(limitNumber) || limitNumber <= 0) {
      throw new ValidationError('Invalid limit number', req.originalUrl, { limit });
    }

    let orgIdFilter: Types.ObjectId | undefined;
    if (orgId) {
      const trimmedOrgId = (orgId as string).trim();
      if (!Types.ObjectId.isValid(trimmedOrgId)) {
        throw new ValidationError('Invalid orgId', req.originalUrl, 'orgId must be a valid ObjectId');
      }
      orgIdFilter = new Types.ObjectId(trimmedOrgId);
    }

    // Validate and map sort key
    const rawSortKey = sortKey as string;
    const sortOrder = rawSortKey.startsWith("-") ? -1 : 1;
    const cleanSortKey = rawSortKey.replace(/^-/, "");

    const allowedSortKeys = ["createdAt", "updatedAt", "resourceName", "totalPermissions"] as const;
    type AllowedSortKey = typeof allowedSortKeys[number];

    if (!allowedSortKeys.includes(cleanSortKey as AllowedSortKey)) {
      throw new ValidationError('Invalid sort key', req.originalUrl, `Allowed sort keys are ${allowedSortKeys.map(k => `'${k}'`).join(", ")}`);
    }

    const sortFieldMap: Record<AllowedSortKey, string> = {
      createdAt: "latestCreatedAt",
      updatedAt: "latestUpdatedAt",
      resourceName: "resourceName",
      totalPermissions: "totalPermissions",
    };

    const sortField = sortFieldMap[cleanSortKey as AllowedSortKey];

    // Validating resourceType filter
    let resourceTypeFilter: string | undefined;
    if (resourceType) {
      const rt = (resourceType as string).trim().toLowerCase();
      if (!["file", "folder"].includes(rt)) {
        throw new ValidationError('Invalid resourceType', req.originalUrl, 'resourceType must be \'file\' or \'folder\'');
      }
      resourceTypeFilter = rt;
    }

    // Handle status filter
    let expireMatch: any = {};
    if (status) {
      const statusValue = (status as string).trim();
      if (statusValue === 'Active') {
        expireMatch = {
          $or: [
            { expireAt: null },
            { expireAt: { $gte: new Date() } }
          ]
        };
      }
      else if (statusValue === 'Inactive') {
        expireMatch = {
          expireAt: { $lt: new Date() }
        };
      }
    }

    // Building search condition
    let searchCondition: any = {};
    if (search && typeof search === "string" && search.trim()) {
      const trimmedSearch = search.trim();
      const regex = { $regex: trimmedSearch, $options: "i" };

      if (searchBy && typeof searchBy === "string") {
        const allowedSearchBy = ["creatorName", "resourceName", "updatorName"];
        if (!allowedSearchBy.includes(searchBy)) {
          throw new ValidationError('Invalid searchBy field', req.originalUrl, `searchBy must be one of: ${allowedSearchBy.join(", ")}`);
        }

        let field: string;
        switch (searchBy) {
          case "creatorName": field = "createdByUser.name"; break;
          case "updatorName": field = "grantedByUser.name"; break;
          case "resourceName": field = "resource.name"; break;
        }

        searchCondition = { [field!]: regex };
      }
      else {
        // Universal search
        searchCondition = {
          $or: [
            { "user.name": regex },
            { "grantedByUser.name": regex },
            { "resource.name": regex },
          ]
        };
      }
    }

    const skip = (pageNumber - 1) * limitNumber;

    // Aggregation pipeline
    const pipeline: any[] = [];

    // Expire/status filter (only if Active or Inactive selected)
    if (Object.keys(expireMatch).length > 0) {
      pipeline.push({ $match: expireMatch });
    }

    if (resourceTypeFilter) {
      pipeline.push({ $match: { resourceType: resourceTypeFilter } });
    }

    // Add only if the id is in the grantedby or having userid === current userid and manage actions are there
    if (req?.user?.role !== 'super-admin' && req?.user?.userId) {
      pipeline.push({
        $match: {
          $or: [
            { grantedBy: new Types.ObjectId(req.user?.userId) },
            {
              $and: [
                { userId: new Types.ObjectId(req.user?.userId) },
                { actions: { $in: ['FILE_MANAGE_PERMISSIONS', 'FOLDER_MANAGE_PERMISSIONS'] } }
              ]
            }
          ]
        }
      });
    }

    // Lookups and unwinds
    pipeline.push(
      {
        $lookup: {
          from: "users",
          localField: "grantedBy",
          foreignField: "_id",
          as: "grantedByUser"
        }
      },
      { $unwind: { path: "$grantedByUser", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "files",
          let: { resourceId: "$resourceId", resourceType: "$resourceType" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$_id", "$$resourceId"] },
                    { $eq: ["$$resourceType", "file"] }
                  ]
                }
              }
            },
            { $project: { name: 1, createdBy: 1, updatedBy: 1, createdAt: 1, updatedAt: 1, orgId: 1 } }
          ],
          as: "fileResource"
        }
      },
      {
        $lookup: {
          from: "folders",
          let: { resourceId: "$resourceId", resourceType: "$resourceType" },
          pipeline: [
            {
              $match: {
                $expr: {
                  $and: [
                    { $eq: ["$_id", "$$resourceId"] },
                    { $eq: ["$$resourceType", "folder"] }
                  ]
                }
              }
            },
            { $project: { name: 1, createdBy: 1, updatedBy: 1, createdAt: 1, updatedAt: 1, orgId: 1 } }
          ],
          as: "folderResource"
        }
      },
      {
        $addFields: {
          resource: {
            $cond: {
              if: { $eq: ["$resourceType", "file"] },
              then: { $arrayElemAt: ["$fileResource", 0] },
              else: { $arrayElemAt: ["$folderResource", 0] }
            }
          }
        }
      },
      {
        $match: { resource: { $ne: null } }
      }
    );

    if (orgId) {
      pipeline.push({ $match: { "resource.orgId": orgIdFilter } });
    }

    // Lookup resource's creator user
    pipeline.push(
      {
        $lookup: {
          from: "users",
          localField: "resource.createdBy",
          foreignField: "_id",
          as: "createdByUser"
        }
      },
      { $unwind: { path: "$createdByUser", preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          "grantedByUser.name": {
            $concat: [
              { $ifNull: ["$grantedByUser.firstName", ""] }, " ",
              { $ifNull: ["$grantedByUser.lastName", ""] }
            ]
          },
          "createdByUser.name": {
            $concat: [
              { $ifNull: ["$createdByUser.firstName", ""] }, " ",
              { $ifNull: ["$createdByUser.lastName", ""] }
            ]
          }
        }
      }
    );

    if (Object.keys(searchCondition).length > 0) {
      pipeline.push({ $match: searchCondition });
    }

    pipeline.push({ $sort: { updatedAt: -1, _id: -1 } });

    // Group by resource
    pipeline.push(
      {
        $group: {
          _id: {
            resourceId: "$resource._id",
            resourceType: "$resourceType"
          },
          resourceName: { $first: "$resource.name" },
          resourceOrgId: { $first: "$resource.orgId" },
          createdById: { $first: "$resource.createdBy" },
          updatedById: { $first: "$updatedBy" }, // new permissions updator data
          latestCreatedAt: { $first: "$resource.createdAt" },
          latestUpdatedAt: { $first: "$updatedAt" }, // new permissions updator data
          totalPermissions: { $sum: 1 },
        }
      },
      {
        $project: {
          _id: 0,
          resourceId: "$_id.resourceId",
          resourceType: "$_id.resourceType",
          resourceOrgId: 1,
          resourceName: 1,
          createdById: 1,
          updatedById: 1,
          latestCreatedAt: 1,
          latestUpdatedAt: 1,
          totalPermissions: 1
        }
      }
    );

    // Lookups for createdBy & updatedBy users
    pipeline.push(
      {
        $lookup: {
          from: "users",
          localField: "createdById",
          foreignField: "_id",
          as: "createdBy"
        }
      },
      { $unwind: { path: "$createdBy", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "users",
          localField: "updatedById",
          foreignField: "_id",
          as: "updatedBy"
        }
      },
      { $unwind: { path: "$updatedBy", preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          "createdBy.name": {
            $concat: [
              { $ifNull: ["$createdBy.firstName", ""] }, " ",
              { $ifNull: ["$createdBy.lastName", ""] }
            ]
          },
          "updatedBy.name": {
            $concat: [
              { $ifNull: ["$updatedBy.firstName", ""] }, " ",
              { $ifNull: ["$updatedBy.lastName", ""] }
            ]
          }
        }
      }
    )

    // Lookup org for the resource
    pipeline.push(
      {
        $lookup: {
          from: "organisations",
          localField: "resourceOrgId",
          foreignField: "_id",
          as: "resourceOrg"
        }
      },
      { $unwind: { path: "$resourceOrg", preserveNullAndEmptyArrays: true } }
    );

    // Lookup org for createdBy user
    pipeline.push(
      {
        $lookup: {
          from: "organisations",
          localField: "createdBy.orgId",
          foreignField: "_id",
          as: "createdByOrg"
        }
      },
      { $unwind: { path: "$createdByOrg", preserveNullAndEmptyArrays: true } }
    );

    // Lookup org for updatedBy user
    pipeline.push(
      {
        $lookup: {
          from: "organisations",
          localField: "updatedBy.orgId",
          foreignField: "_id",
          as: "updatedByOrg"
        }
      },
      { $unwind: { path: "$updatedByOrg", preserveNullAndEmptyArrays: true } }
    );

    // Facet for pagination
    pipeline.push({
      $facet: {
        metadata: [{ $count: "totalCount" }],
        data: [
          { $sort: { [sortField]: sortOrder } },
          { $skip: skip },
          { $limit: limitNumber },
          {
            $project: {
              resourceId: 1,
              resourceType: 1,
              resourceName: 1,
              org: {
                orgId: { $ifNull: ["$resourceOrg._id", null] },
                orgName: { $ifNull: ["$resourceOrg.name", null] }
              },
              totalPermissions: 1,
              createdBy: {
                _id: "$createdBy._id",
                name: "$createdBy.name",
                email: "$createdBy.email",
                orgName: { $ifNull: ["$createdByOrg.name", null] }
              },
              updatedBy: {
                _id: "$updatedBy._id",
                name: "$updatedBy.name",
                email: "$updatedBy.email",
                orgName: { $ifNull: ["$updatedByOrg.name", null] }
              },
              createdAt: "$latestCreatedAt",
              updatedAt: "$latestUpdatedAt",
            }
          }
        ]
      }
    });

    const [result] = await Permission.aggregate(pipeline);

    const totalCount = result.metadata[0]?.totalCount ?? 0;
    const resources = result.data ?? [];

    const totalPages = Math.ceil(totalCount / limitNumber) || 1;

    const pagination = {
      currentPage: pageNumber,
      totalPages,
      totalCount,
      limit: limitNumber,
      hasNextPage: pageNumber < totalPages,
      hasPrevPage: pageNumber > 1,
    };

    // logger.info("Resource permissions retrieved", {
    //   action: "GET_RESOURCE_PERMISSIONS",
    //   requestId: req.id,
    //   count: totalCount,
    //   requestedBy: req.user?.userId,
    // });

    res.status(200).json({
      success: true,
      data: {
        resources,
        pagination
      },
      message: totalCount === 0 ? "No resources with permissions found" : "Resource permissions retrieved (grouped by resource)",
      error: null
    });
  }
  catch (error: any) {
    throw new InternalServerError(req.originalUrl, error, error.message || 'Error retrieving resource permissions')
  }
};

// Get all permissions for a specific resource
export const getResourcePermissions = async (
  req: Request<{ resourceId: string }, unknown, unknown, {
    page?: string;
    limit?: string;
    sortKey?: string;
    search?: string;
    role?: string;
    filterBy?: string | string[];
    actions?: string | string[];
    orgId?: string;
  }>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
): Promise<any> => {
  try {
    if (!Types.ObjectId.isValid(req.params?.resourceId)) {
      throw new BadRequestError(req.originalUrl, {}, 'Resource ID must be a valid ObjectId');
    }

    const resourceId = new Types.ObjectId(req.params?.resourceId);

    const {
      page = "1",
      limit = "3",
      sortKey = "-grantedAt",
      search,
      role,
      filterBy,
      actions,
      orgId
    } = req.query;

    const pageNumber = Number(page);
    const limitNumber = Number(limit);

    if (isNaN(pageNumber) || pageNumber <= 0) {
      throw new ValidationError('Invalid page number', req.originalUrl, { page });
    }
    if (isNaN(limitNumber) || limitNumber <= 0) {
      throw new ValidationError('Invalid limit number', req.originalUrl, { limit });
    }

    let orgIdFilter: Types.ObjectId | undefined;
    if (orgId) {
      const trimmedOrgId = (orgId as string).trim();
      if (!Types.ObjectId.isValid(trimmedOrgId)) {
        throw new ValidationError('Invalid orgId', req.originalUrl, 'orgId must be a valid ObjectId');
      }
      orgIdFilter = new Types.ObjectId(trimmedOrgId);
    }

    const rawSortKey = sortKey as string;
    const sortOrder = rawSortKey.startsWith("-") ? -1 : 1;
    const cleanSortKey = rawSortKey.replace(/^-/, "");

    const allowedSortKeys = ["grantedAt", "updatedAt", "userName", "granterName"] as const;
    type AllowedSortKey = typeof allowedSortKeys[number];

    if (!allowedSortKeys.includes(cleanSortKey as AllowedSortKey)) {
      throw new ValidationError('Invalid sort key', req.originalUrl, `Allowed sort keys are ${allowedSortKeys.map(k => `'${k}'`).join(", ")}`);
    }

    const sortFieldMap: Record<AllowedSortKey, string> = {
      grantedAt: "grantedAt",
      updatedAt: "updatedAt",
      userName: "user.name",
      granterName: "grantedByUser.name",
    };

    const sortField = sortFieldMap[cleanSortKey as AllowedSortKey];

    // Normalizing the filters and actions
    const filterByArray = Array.isArray(filterBy) ? filterBy : filterBy ? [filterBy] : [];
    const actionsArray = Array.isArray(actions) ? actions : actions ? [actions] : [];

    const allowedFilters = ['permanent', 'expiring', 'expired', 'overrided', 'non overrided', 'edited', 'non edited'] as const;

    filterByArray.forEach((filter) => {
      if (!allowedFilters.includes(filter as any)) {
        throw new ValidationError('Invalid filter', req.originalUrl, `Allowed filters are ${allowedFilters.map(f => `'${f}'`).join(", ")}`);
      }
    });

    const pipeline: any[] = [
      { $match: { resourceId: resourceId } }
    ];

    const currentDate = new Date();

    const lifetimeConditions: any[] = [];
    const overrideValues: boolean[] = [];

    if (filterByArray.includes('permanent')) {
      lifetimeConditions.push({ expireAt: null });
    }
    if (filterByArray.includes('expiring')) {
      lifetimeConditions.push({ expireAt: { $gte: currentDate, $ne: null } });
    }
    if (filterByArray.includes('expired')) {
      lifetimeConditions.push({ expireAt: { $lt: currentDate } });
    }
    if (lifetimeConditions.length > 0) {
      pipeline.push({ $match: { $or: lifetimeConditions } });
    }

    if (filterByArray.includes('overrided')) {
      overrideValues.push(true);
    }
    if (filterByArray.includes('non overrided')) {
      overrideValues.push(false);
    }
    if (overrideValues.length > 0) {
      pipeline.push({ $match: { override: { $in: overrideValues } } });
    }

    if (filterByArray.includes('edited')) {
      pipeline.push({
        $match: {
          $expr: { $gt: ["$updatedAt", "$grantedAt"] }
        }
      });
    }

    if (actionsArray.length > 0) {
      pipeline.push({ $match: { actions: { $in: actionsArray } } });
    }

    // Lookups
    pipeline.push(
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "organisations",
          let: { orgId: "$user.orgId" },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$orgId"] } } },
            { $project: { name: 1 } }
          ],
          as: "org"
        }
      },
      { $unwind: { path: "$org", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "users",
          localField: "grantedBy",
          foreignField: "_id",
          as: "grantedByUser"
        }
      },
      { $unwind: { path: "$grantedByUser", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "users",
          localField: "updatedBy",
          foreignField: "_id",
          as: "updatedByUser"
        }
      },
      { $unwind: { path: "$updatedByUser", preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          "user.name": {
            $concat: [
              { $ifNull: ["$user.firstName", ""] }, " ",
              { $ifNull: ["$user.lastName", ""] }
            ]
          },
          "grantedByUser.name": {
            $concat: [
              { $ifNull: ["$grantedByUser.firstName", ""] }, " ",
              { $ifNull: ["$grantedByUser.lastName", ""] }
            ]
          },
          "updatedByUser.name": {
            $concat: [
              { $ifNull: ["$updatedByUser.firstName", ""] }, " ",
              { $ifNull: ["$updatedByUser.lastName", ""] }
            ]
          }
        }
      },
      {
        $lookup: {
          from: "organisations",
          let: { orgId: "$grantedByUser.orgId" },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$orgId"] } } },
            { $project: { name: 1 } }
          ],
          as: "grantedByOrg"
        }
      },
      { $unwind: { path: "$grantedByOrg", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "organisations",
          let: { orgId: "$updatedByUser.orgId" },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$orgId"] } } },
            { $project: { name: 1 } }
          ],
          as: "updatedByOrg"
        }
      },
      { $unwind: { path: "$updatedByOrg", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "files",
          let: { resourceId: "$resourceId" },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$resourceId"] } } },
            { $project: { name: 1 } }
          ],
          as: "fileResource"
        }
      },
      {
        $lookup: {
          from: "folders",
          let: { resourceId: "$resourceId" },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$resourceId"] } } },
            { $project: { name: 1 } }
          ],
          as: "folderResource"
        }
      },
      {
        $addFields: {
          resource: {
            $cond: {
              if: { $eq: ["$resourceType", "file"] },
              then: { $arrayElemAt: ["$fileResource", 0] },
              else: { $arrayElemAt: ["$folderResource", 0] }
            }
          }
        }
      },
      { $match: { resource: { $ne: null } } }
    );

    if (orgId) {
      pipeline.push({ $match: { "user.orgId": orgIdFilter } });
    }

    // Universal search
    if (search && typeof search === 'string' && search.trim()) {
      const trimmedSearch = search.trim();
      const regex = { $regex: trimmedSearch, $options: "i" };

      pipeline.push({
        $match: {
          $or: [
            { "user.name": regex },
            { "grantedByUser.name": regex },
            { "updatedByUser.name": regex },
            { actions: regex }
          ]
        }
      });
    }

    if (role) {
      if (req.user?.role !== 'super-admin') {
        throw new ValidationError('You must be super-admin to use this filter', req.originalUrl, { role });
      }
      const userRole = (role as string).trim().toLowerCase();
      const allowedRoles = ['admin', 'user'];
      if (!allowedRoles.includes(userRole)) {
        throw new ValidationError('Invalid role', req.originalUrl, `role must be one of: ${allowedRoles.join(", ")}`);
      }
      pipeline.push({ $match: { "user.role": userRole } });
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
              userId: {
                _id: "$user._id",
                name: "$user.name",
                email: "$user.email",
                role: "$user.role",
                orgName: "$org.name"
              },
              grantedBy: {
                _id: "$grantedByUser._id",
                name: "$grantedByUser.name",
                email: "$grantedByUser.email",
                orgName: { $ifNull: ["$grantedByOrg.name", null] }
              },
              updatedBy: {
                _id: "$updatedByUser._id",
                name: "$updatedByUser.name",
                email: "$updatedByUser.email",
                orgName: { $ifNull: ["$updatedByOrg.name", null] }
              },
              actions: 1,
              grantedAt: 1,
              updatedAt: 1,
              expireAt: 1,
              override: 1,
              isInherited: 1,
            }
          }
        ]
      }
    });

    const [result] = await Permission.aggregate(pipeline);

    const totalCount = result.metadata[0]?.totalCount ?? 0;
    const permissions = result.data ?? [];

    const totalPages = Math.ceil(totalCount / limitNumber) || 1;

    const pagination = {
      currentPage: pageNumber,
      totalPages,
      totalCount,
      limit: limitNumber,
      hasNextPage: pageNumber < totalPages,
      hasPrevPage: pageNumber > 1,
    };

    // Gathering the metadata related to the resource permissions.
    let metadata: MetadataType | null = null;

    const totalPermissionsCount = await Permission.countDocuments({ resourceId, resourceType: req?.resourceInfo?.resourceType as string });
    metadata = {
      resourceName: req?.resourceInfo?.resourceName!,
      resourceId: req?.resourceInfo?.resourceId!,
      resourceType: req?.resourceInfo?.resourceType!,
      createdBy: req?.resourceInfo?.createdBy!,
      org: req?.resourceInfo?.org!,
      totalPermissionsCount
    }

    return successResponse(200, {
      permissions,
      metadata,
      pagination
    },
      permissions.length === 0
        ? "No permissions found for the specified resource"
        : "Permissions retrieved", res);
  }
  catch (error: any) {
    throw new InternalServerError(req.originalUrl, error, error.message);
  }
};

// Get permission and resource, user related data with permission id
export const getPermissionById = async (
  req: Request<{ permissionId: string }, unknown, unknown, {}>,
  res: Response<ApiSuccessReturnType>
) => {
  try {
    const { permissionId } = req.params;

    if (!Types.ObjectId.isValid(permissionId)) {
      throw new ValidationError('Permission id is not valid', req.originalUrl, { permissionId });
    }

    const pipeline: PipelineStage[] = [
      { $match: { _id: new Types.ObjectId(permissionId) } },

      // Lookup the user who has been granted the permission
      {
        $lookup: {
          from: "users",
          localField: "userId",
          foreignField: "_id",
          as: "user"
        }
      },
      { $unwind: { path: "$user", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "organisations",
          localField: "user.orgId",
          foreignField: "_id",
          as: "org"
        }
      },
      { $unwind: { path: "$org", preserveNullAndEmptyArrays: true } },

      // Lookup file resource
      {
        $lookup: {
          from: "files",
          let: { rid: "$resourceId" },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$rid"] } } },
            {
              $lookup: {
                from: "users",
                localField: "createdBy",
                foreignField: "_id",
                as: "createdByUser"
              }
            },
            { $unwind: { path: "$createdByUser", preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: "users",
                localField: "updatedBy",
                foreignField: "_id",
                as: "updatedByUser"
              }
            },
            { $unwind: { path: "$updatedByUser", preserveNullAndEmptyArrays: true } },
            {
              $addFields: {
                "createdByUser.name": {
                  $concat: [
                    { $ifNull: ["$createdByUser.firstName", ""] }, " ",
                    { $ifNull: ["$createdByUser.lastName", ""] }
                  ]
                },
                "updatedByUser.name": {
                  $concat: [
                    { $ifNull: ["$updatedByUser.firstName", ""] }, " ",
                    { $ifNull: ["$updatedByUser.lastName", ""] }
                  ]
                }
              }
            },
            {
              $project: {
                resourceId: { $toString: "$_id" },
                resourceName: "$name",
                resourceType: { $literal: "file" },
                parentId: { $toString: "$folderId" },
                mimeType: "$mimeType",
                fileSize: "$fileSize",
                path: { $literal: [] },
                createdAt: 1,
                updatedAt: 1,
                createdBy: {
                  _id: { $toString: "$createdByUser._id" },
                  name: "$createdByUser.name",
                  email: "$createdByUser.email",
                  role: "$createdByUser.role"
                },
                updatedBy: {
                  _id: { $toString: "$updatedByUser._id" },
                  name: "$updatedByUser.name",
                  email: "$updatedByUser.email",
                  role: "$updatedByUser.role"
                }
              }
            }
          ],
          as: "fileResource"
        }
      },

      // Lookup folder resource
      {
        $lookup: {
          from: "folders",
          let: { rid: "$resourceId" },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$rid"] } } },
            {
              $lookup: {
                from: "users",
                localField: "createdBy",
                foreignField: "_id",
                as: "createdByUser"
              }
            },
            { $unwind: { path: "$createdByUser", preserveNullAndEmptyArrays: true } },
            {
              $lookup: {
                from: "users",
                localField: "updatedBy",
                foreignField: "_id",
                as: "updatedByUser"
              }
            },
            { $unwind: { path: "$updatedByUser", preserveNullAndEmptyArrays: true } },
            {
              $addFields: {
                path: { $map: { input: "$path", in: { $toString: "$$this" } } },
                "createdByUser.name": {
                  $concat: [
                    { $ifNull: ["$createdByUser.firstName", ""] }, " ",
                    { $ifNull: ["$createdByUser.lastName", ""] }
                  ]
                },
                "updatedByUser.name": {
                  $concat: [
                    { $ifNull: ["$updatedByUser.firstName", ""] }, " ",
                    { $ifNull: ["$updatedByUser.lastName", ""] }
                  ]
                }
              }
            },
            {
              $project: {
                resourceId: { $toString: "$_id" },
                resourceName: "$name",
                resourceType: { $literal: "folder" },
                parentId: { $cond: { if: "$parentId", then: { $toString: "$parentId" }, else: null } },
                mimeType: null,
                fileSize: null,
                path: "$path",
                createdAt: 1,
                updatedAt: 1,
                createdBy: {
                  _id: { $toString: "$createdByUser._id" },
                  name: "$createdByUser.name",
                  email: "$createdByUser.email",
                  role: "$createdByUser.role"
                },
                updatedBy: {
                  _id: { $toString: "$updatedByUser._id" },
                  name: "$updatedByUser.name",
                  email: "$updatedByUser.email",
                  role: "$updatedByUser.role"
                }
              }
            }
          ],
          as: "folderResource"
        }
      },

      // Combine file/folder into a single "resource" field
      {
        $addFields: {
          resource: {
            $cond: [
              { $gt: [{ $size: "$fileResource" }, 0] },
              { $arrayElemAt: ["$fileResource", 0] },
              {
                $cond: [
                  { $gt: [{ $size: "$folderResource" }, 0] },
                  { $arrayElemAt: ["$folderResource", 0] },
                  null
                ]
              }
            ]
          }
        }
      },

      // Construct user name before final projection
      {
        $addFields: {
          "user.name": {
            $concat: [
              { $ifNull: ["$user.firstName", ""] }, " ",
              { $ifNull: ["$user.lastName", ""] }
            ]
          }
        }
      },

      // Final projection
      {
        $project: {
          _id: 0,
          resources: "$resource",
          users: {
            _id: { $toString: "$user._id" },
            name: "$user.name",
            email: "$user.email",
            role: "$user.role",
            orgName: "$org.name",
            isActive: "$user.isActive",
            lastLoginAt: "$user.lastLoginAt",
            createdAt: "$user.createdAt",
            updatedAt: "$user.updatedAt",
            orgId: { $toString: "$user.orgId" },
            category: "$user.category"
          },
          permissions: {
            actions: "$actions",
            override: "$override",
            expireAt: "$expireAt"
          }
        }
      }
    ];

    const result = await Permission.aggregate(pipeline).exec();

    if (!result.length || !result[0].resources) {
      throw new NotFoundError(req.originalUrl, { permissionId }, 'Permission not found or resource missing');
    }

    successResponse(200, result[0], 'Permission and resource data retrieved', res);
  }
  catch (error: any) {
    throw new InternalServerError(req.originalUrl, error, error.message);
  }
};

// Update permission actions
const _updatePermission = async (
  req: Request<{ permissionId: string }, unknown, { actions?: string[], expireAt?: Date, override?: boolean }, {}>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
  next: NextFunction
): Promise<any> => {
  try {
    const id = new Types.ObjectId(req.params.permissionId);
    const { actions, expireAt, override } = req.body;

    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestError(req.originalUrl, { permissionId: req.params.permissionId }, "Invalid permission ID");
    }

    const permission: any = await Permission.findById(id);

    if (!permission) {
      throw new NotFoundError(req.originalUrl, { permissionId: req.params.permissionId }, "Permission");
    }

    if (actions &&
      actions.every(action => permission.actions.includes(action)) &&
      actions.length === permission.actions.length &&
      permission.expireAt == expireAt &&
      permission.override === override
    ) {
      throw new BadRequestError(req.originalUrl, { actions }, "Kindly make some changes on the things...")
    }

    await permission.populate([
      {
        path: 'resourceId',
        select: 'name',
        model: permission.resourceType === 'file' ? 'File' : 'Folder'
      },
      {
        path: 'userId',
        select: 'firstName lastName email'
      },
      {
        path: 'updatedBy',
        select: 'firstName lastName email'
      }
    ]);

    // Store old values for audit
    const oldValues = {
      actions: [...permission.actions],
      expireAt: permission.expireAt,
      override: permission.override
    };

    // Validate actions if provided
    if (actions !== undefined) {
      if (!Array.isArray(actions)) {
        throw new BadRequestError(req.originalUrl, { actions }, "Actions must be an array");
      }

      const validActions = Object.values(Permissions);
      const invalidActions = actions.filter((action: string) => !validActions.includes(action as any));

      if (invalidActions.length > 0) {
        throw new BadRequestError(req.originalUrl, { invalidActions }, `Invalid actions: ${invalidActions.join(", ")}`);
      }

      permission.actions = actions;
    }

    if (expireAt !== undefined) {
      permission.expireAt = expireAt ? new Date(expireAt) : null;
    }

    if (override !== undefined) {
      permission.override = override;
    }

    permission.updatedAt = new Date();
    await permission.save();

    invalidatePermissionCache(permission.userId._id.toString(), permission.resourceId.toString())

    logger.warn("Permission updated", {
        ...permission._doc,
        userId: {
          name: permission._doc.userId.firstName + ' ' + permission._doc.userId.lastName,
          email: permission._doc.userId.email
        },
        updatedBy: {
          name: permission._doc.updatedBy.firstName + ' ' + permission._doc.updatedBy.lastName,
          email: permission._doc.updatedBy.email
        },
        resourceId: permission.resourceId._id,
        resourceName: permission.resourceId.name,
    });

    return successResponse(200, {
      permission: {
        ...permission._doc,
        userId: {
          name: permission._doc.userId.firstName + ' ' + permission._doc.userId.lastName,
          email: permission._doc.userId.email
        },
        updatedBy: {
          name: permission._doc.updatedBy.firstName + ' ' + permission._doc.updatedBy.lastName,
          email: permission._doc.updatedBy.email
        },
        resourceId: permission.resourceId._id,
        resourceName: permission.resourceId.name,
      },
      oldValues
    }, `Permission updated for ${permission.resourceId.name}.`, res)
  }
  catch (error: any) {
    next(error);
  }
}

// Get all the resource list where the user having the FILE_MANAGE_PERMISSIONS, FOLDER_MANAGE_PERMISSIONS and FOLDER_SHARE, FILE_SHARE (except for super-admin)
export const getResourcesHavingPermission = async (
  req: Request<{}, unknown, unknown, {
    page?: string;
    limit?: string;
    search?: string;
    resourceType?: string;
    sortKey?: string;
    orgId?: string;
  }>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
) => {
  try {
    const userId = req.user?.userId;
    const role = req.user?.role;

    if (!userId || !role) {
      throw new AuthorizationError(req.originalUrl, {}, 'Unauthorized')
    }

    const {
      page = "1",
      limit = "5",
      search,
      resourceType,
      sortKey = "name",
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

    let orgIdFilter: Types.ObjectId | undefined;
    if (orgId) {
      const trimmedOrgId = (orgId as string).trim();
      if (!Types.ObjectId.isValid(trimmedOrgId)) {
        throw new ValidationError('Invalid orgId', req.originalUrl, 'orgId must be a valid ObjectId');
      }
      orgIdFilter = new Types.ObjectId(trimmedOrgId);
    }

    // Sort handling
    const rawSortKey = sortKey as string;
    const sortOrder = rawSortKey.startsWith("-") ? -1 : 1;
    const cleanSortKey = rawSortKey.replace(/^-/, "");
    const allowedSortKeys = ["name", "createdAt", "updatedAt"] as const;
    if (!allowedSortKeys.includes(cleanSortKey as any)) {
      throw new ValidationError('Invalid sortKey', req.originalUrl, `Allowed: ${allowedSortKeys.join(", ")} (prefix with - for descending)`);
    }
    const sortField = cleanSortKey === "name" ? "resource.name" : `resource.${cleanSortKey}`;

    // Resource type filter
    let resourceTypeFilter: "file" | "folder" | undefined;
    if (resourceType) {
      const rt = (resourceType as string).trim().toLowerCase();
      if (rt !== "file" && rt !== "folder") {
        throw new ValidationError('Invalid resourceType', req.originalUrl, "resourceType must be 'file' or 'folder'");
      }
      resourceTypeFilter = rt as "file" | "folder";
    }

    // Search
    const trimmedSearch = search?.toString().trim();
    const escapedSearch = trimmedSearch ? trimmedSearch.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : null;

    const isSuperAdmin = role === "super-admin";
    const userObjectId = isSuperAdmin ? null : new Types.ObjectId(userId);

    const pipeline: any = [];

    // Start from ready/latest/non-deleted files
    pipeline.push(
      {
        $match: {
          isDeleted: false,
          // isLatest: true,
          // status: "ready",
        },
      },
      {
        $addFields: {
          resourceType: "file",
          resource: {
            _id: "$_id",
            name: "$name",
            createdAt: "$createdAt",
            updatedAt: "$updatedAt",
            parentId: "$folderId",
            folderId: "$folderId",
            pathIds: [],
            mimeType: "$mimeType",
            fileSize: "$fileSize",
            category: "$metadata.category",
            severity: "$metadata.severity",
            createdBy: "$createdBy",
            updatedBy: "$updatedBy",
            orgId: "$orgId",
          },
        },
      },
      // Union with non-deleted folders
      {
        $unionWith: {
          coll: "folders",
          pipeline: [
            { $match: { isDeleted: false } },
            {
              $addFields: {
                resourceType: "folder",
                resource: {
                  _id: "$_id",
                  name: "$name",
                  createdAt: "$createdAt",
                  updatedAt: "$updatedAt",
                  parentId: "$parentId",
                  folderId: null,
                  pathIds: "$path",
                  mimeType: null,
                  fileSize: null,
                  category: null,
                  severity: null,
                  createdBy: "$createdBy",
                  updatedBy: "$updatedBy",
                  orgId: "$orgId",
                },
              },
            },
          ],
        },
      }
    );

    if (resourceTypeFilter) {
      pipeline.push({ $match: { resourceType: resourceTypeFilter } });
    }
    if (escapedSearch) {
      pipeline.push({ $match: { "resource.name": { $regex: escapedSearch, $options: "i" } } });
    }

    if (orgId) {
      pipeline.push({ $match: { "resource.orgId": orgIdFilter } });
    }

    // Removing the Root named folder from the result
    pipeline.push({ $match: { "resource.name": { $ne: "Root" } } });

    // Lookup parent folder for pathIds
    pipeline.push(
      {
        $lookup: {
          from: "folders",
          let: { folderId: "$resource.folderId" },
          pipeline: [
            { $match: { $expr: { $eq: ["$_id", "$$folderId"] } } },
            { $project: { _id: 1, path: 1 } },
          ],
          as: "parentFolder",
        },
      },
      {
        $addFields: {
          "resource.pathIds": {
            $cond: {
              if: { $eq: ["$resourceType", "file"] },
              then: {
                $let: {
                  vars: { parent: { $arrayElemAt: ["$parentFolder", 0] } },
                  in: {
                    $cond: {
                      if: { $ne: ["$$parent", null] },
                      then: { $concatArrays: [{ $ifNull: ["$$parent.path", []] }, ["$$parent._id"]] },
                      else: [],
                    },
                  },
                },
              },
              else: "$resource.pathIds",
            },
          },
        },
      }
    );


    // Resource shows if: 
    // 1. Owner (or)
    // 2. Has explicit MANAGE/SHARE (or)
    // 3. File with inherited MANAGE/SHARE from parent folder
    if (!isSuperAdmin) {
      pipeline.push(
        // All active explicit permissions on this exact resource for the user
        {
          $lookup: {
            from: "permissions",
            let: { rid: "$resource._id", rtype: "$resourceType" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$userId", userObjectId] },
                      { $eq: ["$resourceId", "$$rid"] },
                      { $eq: ["$resourceType", "$$rtype"] },
                      {
                        $or: [
                          { $eq: ["$expireAt", null] },
                          { $gte: ["$expireAt", new Date()] },
                        ],
                      },
                    ],
                  },
                },
              },
              { $project: { actions: 1 } },
            ],
            as: "selfPermissions",
          },
        },
        // Active permissions on direct parent folder that include FILE_MANAGE_PERMISSIONS (only relevant for files)
        {
          $lookup: {
            from: "permissions",
            let: { folderId: "$resource.folderId" },
            pipeline: [
              {
                $match: {
                  $expr: {
                    $and: [
                      { $eq: ["$userId", userObjectId] },
                      { $eq: ["$resourceId", "$$folderId"] },
                      { $eq: ["$resourceType", "folder"] },
                      {
                        $or: [
                          { $eq: ["$expireAt", null] },
                          { $gte: ["$expireAt", new Date()] },
                        ],
                      },
                      {
                        $or: [
                          { $in: [Permissions.FOLDER_MANAGE_PERMISSIONS, "$actions"] },
                          { $in: [Permissions.FOLDER_SHARE, "$actions"] },
                        ],
                      },
                    ],
                  },
                },
              },
            ],
            as: "parentFolderPermissions",
          },
        },

        // Access flags
        {
          $addFields: {
            isOwned: { $eq: ["$resource.createdBy", userObjectId] },

            hasQualifyingExplicitPermission: {
              $gt: [
                {
                  $size: {
                    $filter: {
                      input: "$selfPermissions",
                      as: "p",
                      cond: {
                        $or: [
                          { $in: [Permissions.FILE_MANAGE_PERMISSIONS, "$$p.actions"] },
                          { $in: [Permissions.FILE_SHARE, "$$p.actions"] },
                          { $in: [Permissions.FOLDER_MANAGE_PERMISSIONS, "$$p.actions"] },
                          { $in: [Permissions.FOLDER_SHARE, "$$p.actions"] },
                        ],
                      },
                    },
                  },
                },
                0,
              ],
            },

            hasQualifyingParentPermission: { $gt: [{ $size: "$parentFolderPermissions" }, 0] },
          },
        },
        {
          $match: {
            $or: [
              { isOwned: true },
              { hasQualifyingExplicitPermission: true },
              {
                $and: [
                  { resourceType: "file" },
                  { hasQualifyingParentPermission: true },
                ],
              },
            ],
          },
        }
      );
    }

    pipeline.push(
      {
        $lookup: {
          from: "users",
          localField: "resource.createdBy",
          foreignField: "_id",
          as: "createdByInfo",
        },
      },
      { $unwind: { path: "$createdByInfo", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "users",
          localField: "resource.updatedBy",
          foreignField: "_id",
          as: "updatedByInfo",
        },
      },
      { $unwind: { path: "$updatedByInfo", preserveNullAndEmptyArrays: true } },
      {
        $addFields: {
          "createdByInfo.name": {
            $concat: [
              { $ifNull: ["$createdByInfo.firstName", ""] }, " ",
              { $ifNull: ["$createdByInfo.lastName", ""] }
            ]
          },
          "updatedByInfo.name": {
            $concat: [
              { $ifNull: ["$updatedByInfo.firstName", ""] }, " ",
              { $ifNull: ["$updatedByInfo.lastName", ""] }
            ]
          }
        }
      },
      {
        $lookup: {
          from: "organisations",
          localField: "resource.orgId",
          foreignField: "_id",
          as: "orgInfo",
        }
      },
      { $unwind: { path: "$orgInfo", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "organisations",
          localField: "createdByInfo.orgId",
          foreignField: "_id",
          as: "createdByOrg"
        }
      },
      { $unwind: { path: "$createdByOrg", preserveNullAndEmptyArrays: true } },
      {
        $lookup: {
          from: "organisations",
          localField: "updatedByInfo.orgId",
          foreignField: "_id",
          as: "updatedByOrg"
        }
      },
      { $unwind: { path: "$updatedByOrg", preserveNullAndEmptyArrays: true } },
    );

    // Resolving path
    pipeline.push(
      {
        $lookup: {
          from: "folders",
          localField: "resource.pathIds",
          foreignField: "_id",
          as: "pathMap",
        },
      },
      {
        $addFields: {
          "resource.path": {
            $cond: {
              if: { $and: [{ $isArray: "$resource.pathIds" }, { $gt: [{ $size: "$resource.pathIds" }, 0] }] },
              then: {
                $map: {
                  input: "$resource.pathIds",
                  as: "pathId",
                  in: {
                    $let: {
                      vars: {
                        matched: {
                          $arrayElemAt: [
                            {
                              $filter: {
                                input: "$pathMap",
                                as: "pm",
                                cond: { $eq: ["$$pm._id", "$$pathId"] },
                              },
                            },
                            0,
                          ],
                        },
                      },
                      in: {
                        _id: "$$pathId",
                        name: { $ifNull: ["$$matched.name", "Unknown Folder"] },
                      },
                    },
                  },
                },
              },
              else: [],
            },
          },
        },
      }
    );

    // Pagination facet
    pipeline.push({
      $facet: {
        metadata: [{ $count: "totalCount" }],
        data: [
          { $sort: { [sortField]: sortOrder } },
          { $skip: (pageNumber - 1) * limitNumber },
          { $limit: limitNumber },
          {
            $project: {
              _id: 0,
              resourceId: "$resource._id",
              resourceType: "$resourceType",
              resourceName: "$resource.name",
              org: {
                orgId: "$orgInfo._id",
                orgName: "$orgInfo.name"
              },
              parentId: "$resource.parentId",
              path: "$resource.path",
              createdAt: "$resource.createdAt",
              updatedAt: "$resource.updatedAt",
              mimeType: "$resource.mimeType",
              fileSize: "$resource.fileSize",
              category: "$resource.category",
              severity: "$resource.severity",
              createdBy: {
                _id: "$createdByInfo._id",
                name: "$createdByInfo.name",
                email: "$createdByInfo.email",
                role: "$createdByInfo.role",
                orgName: { $ifNull: ["$createdByOrg.name", null] }
              },
              updatedBy: {
                _id: "$updatedByInfo._id",
                name: "$updatedByInfo.name",
                email: "$updatedByInfo.email",
                role: "$updatedByInfo.role",
                orgName: { $ifNull: ["$updatedByOrg.name", null] }
              },
            },
          },
        ],
      },
    });

    const aggregation = File.aggregate(pipeline);
    const [aggResult] = await aggregation.exec();

    const totalCount = aggResult?.metadata?.[0]?.totalCount ?? 0;
    const resources = aggResult?.data ?? [];

    const totalPages = Math.ceil(totalCount / limitNumber) || 1;

    const pagination = {
      currentPage: pageNumber,
      totalPages,
      totalCount,
      limit: limitNumber,
      hasNextPage: pageNumber < totalPages,
      hasPrevPage: pageNumber > 1,
    };

    return successResponse(200, {
      resources,
      pagination
    }, resources.length === 0 ? "No manageable resources found" : "Manageable resources retrieved", res)
  }
  catch (error: any) {
    throw new InternalServerError(req.originalUrl, error, error.message || "Failed to retrieve manageable resources");
  }
}

// Manually trigger cleanup with detailed response
export const expiredPermissionManualCleanup = async (req: Request, res: Response<ApiSuccessReturnType | ApiErrorReturnType>) => {
  logger.info("Exprired Permission Cleaner (said) 🧹 - Manual cleanup triggered");
  try {
    const stats = await cleanupExpiredPermissions();
    successResponse(200, stats, 'Exprired Permission Cleaner (said) 🧹 - Expired permission cleanup completed', res);
  }
  catch(error: any) {
    throw new InternalServerError(req.originalUrl, error, error.message || 'Exprired Permission Cleaner (said) 🧹 - Error during expired permission cleanup')
  }

};



// Public controllers

export const revokePermission = withAudit(
  AuditAction.PERMISSION_REVOKE,
  async (req, responseData) => {
    return {
      resourceId: responseData?.resourceId,
      resourceName: responseData.resourceName,
      // resourceType: responseData?.resourceType, // where the action is performing
      details: {
        oldValues: {
          actions: [...responseData?.actions],
          targetUserId: responseData?._id
        },
        newValues: null,
        metadata: {
          revokedBy: req.user?.name,
          targetUserId: responseData?.userId?._id,
          targetUserName: responseData?.name,
          role: req.user?.role,
          resourceType: responseData?.resourceType === "file" ? ResourceType.FILE : ResourceType.FOLDER
        },
        affectedCount: 1
      }
    }
  }
)(_revokePermission as any);

export const revokeResourcePermissions = withAudit(
  AuditAction.PERMISSION_REVOKE,
  async (req, responseData) => {
    return {
      resourceId: (req.params as any).resourceId,
      resourceName: responseData.resourceName,
      details: {
        oldValues: null,
        newValues: null,
        metadata: {
          revokedBy: req.user?.name,
          targetUserId: responseData?.revokedUsers.map((user: any) => user.userId),
          targetUserName: [responseData?.revokedUsers.map((user: any) => user.name)].flat().join(", "),
          role: req.user?.role,
          resourceType: (req.params as any).resourceType === "file" ? ResourceType.FILE : ResourceType.FOLDER
        },
        affectedCount: responseData?.revokedCount + 1 || 0
      }
    }
  }
)(_revokeResourcePermissions as any);

export const updatePermission = withAudit(
  AuditAction.PERMISSION_UPDATE,
  async (req, responseData) => {
    return {
      resourceId: responseData?.permission?.resourceId,
      resourceName: responseData?.permission?.resourceName,
      details: {
        oldValues: responseData?.oldValues,
        newValues: {
          ...(req.body.actions.length === responseData?.permission?.actions.length && 
            req.body.actions.every((action: string) => responseData?.permission?.actions.includes(action)) ? {} : { actions: req.body.actions }),
          ...(req.body.expireAt === responseData?.permission?.expireAt ? {} : { expireAt: new Date(req.body.expireAt) }),
          ...(req.body.override === responseData?.permission?.override ? {} : { override: req.body.override })
        },
        metadata: {
          targetUserId: responseData?.permission?.userId?._id,
          targetUserName: responseData?.permission?.userId?.name,
          updatedBy: req.user?.name,
          role: req.user?.role,
          resourceType: responseData?.permission?.resourceType === "file" ? ResourceType.FILE : ResourceType.FOLDER
        },
        affectedCount: 1
      }
    }
  }
)(_updatePermission as any);

export const bulkGrantPermission = withAudit(
  AuditAction.PERMISSION_GRANT,
  async (req, responseData) => {
    const successfulGrants = responseData?.results?.filter((r: any) => r.status === 'created' || r.status === 'updated') || [];

    const bulkOperations = successfulGrants.map((result: any) => {
      const grant = req.body.grants.find((g: any) => g.userId === result.userId && g.resourceId === result.resourceId);

      return {
        resourceId: result.resourceId,
        resourceName: result.resourceName,
        details: {
          oldValues: result.oldActions || null,
          newValues: {
            actions: grant?.actions || [],
            expireAt: grant?.expireAt || null,
            override: grant?.override || false,
          },
          metadata: {
            resourceType: result.resourceType === 'file' ? ResourceType.FILE : ResourceType.FOLDER,
            targetUserId: new Types.ObjectId(result.userId),
            status: result.status,
            orgId: req?.user?.orgId,
          },
          affectedCount: 1
        }
      };
    });

    return {
      bulkOperations
    };
  }
)(_bulkGrantPermission as any);