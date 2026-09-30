import { Request, Response } from "express";
import { Parser } from 'json2csv';
import { Types } from "mongoose";

import { logger } from "../config/logger.config";

import { AuditLog } from "../models/audit-log.model";

import { AuditLogQueryParams } from "./types";
import { ApiErrorReturnType, ApiSuccessReturnType } from "../utils/types";

import { successResponse } from "../utils";
import { AuditAction, OperationStatus, ResourceType } from "../utils/enums/audit.enum";
import { BadRequestError, InternalServerError, NotFoundError, ValidationError } from "../utils/errors";

type BasicUserType = {
  firstName: string,
  lastName: string,
  email: string
}

// Get all audit logs with filtering and pagination
export const getAuditLogs = async (
  req: Request<unknown, unknown, unknown, AuditLogQueryParams>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>
) => {
  try {

    const {
      userId,
      orgId,
      action,
      resourceType,
      resourceId,
      status,
      startDate,
      role,
      endDate,
      limit = 50,
      page = 0,
      sortBy = 'timestamp',
      sortOrder = 'desc'
    } = req.query;

    // Building dynamic query
    const query: any = {};

    if (userId) {
      query.userId = new Types.ObjectId(userId);
    }
    if (orgId) {
      if (!Types.ObjectId.isValid(orgId)) {
        throw new ValidationError("Invalid orgId", req.originalUrl, { orgId });
      }

      query.orgId = new Types.ObjectId(orgId);
    }

    if (action) {
      query.action = Array.isArray(action) ? { $in: action } : action;
    }
    if (resourceType) {
      query.resourceType = Array.isArray(resourceType) ? { $in: resourceType } : resourceType;
    }
    if (resourceId) {
      query.resourceId = new Types.ObjectId(resourceId);
    }
    if (status) {
      query.status = status;
    }
    if (startDate || endDate) {
      const start = startDate ? new Date(startDate) : null;
      const end = endDate ? new Date(endDate) : null;

      if ((startDate && isNaN(start!.getTime())) ||
        (endDate && isNaN(end!.getTime()))) {
        throw new ValidationError("Invalid date format", req.originalUrl, {
          startDate,
          endDate
        });
      }

      query.timestamp = {};

      if (start) query.timestamp.$gte = start;
      if (end) query.timestamp.$lte = end;
    }

    const parsedLimit = Number(limit);
    const parsedPage = Number(page);

    const sortField = Array.isArray(sortBy) ? sortBy[0] : sortBy;

    const allowedSortFields = ['timestamp', 'action', 'status'];

    const safeSortBy = allowedSortFields.includes(sortField!)
      ? sortField
      : 'timestamp';

    const pipeline: any[] = [];

    // 🔹 Match basic filters first (except role)
    const baseMatch: any = { ...query };
    delete baseMatch.role;

    if (Object.keys(baseMatch).length > 0) {
      pipeline.push({ $match: baseMatch });
    }

    // 🔹 Join Users collection
    pipeline.push({
      $lookup: {
        from: "users", // ⚠️ must match your MongoDB collection name
        localField: "userId",
        foreignField: "_id",
        as: "user"
      }
    });

    pipeline.push({
      $unwind: {
        path: "$user",
        preserveNullAndEmptyArrays: true  // ✅ keeps logs where user no longer exists
      }
    });

    // 🔹 Filter by role (after lookup)
    if (role) {
      pipeline.push({
        $match: { "user.role": role }
      });
    }

    // 🔹 Sorting
    pipeline.push({
      $sort: { [safeSortBy!]: sortOrder === 'asc' ? 1 : -1 }
    });

    // 🔹 Pagination + total count using $facet
    pipeline.push({
      $facet: {
        logs: [
          { $skip: parsedPage * parsedLimit },
          { $limit: parsedLimit },
        ],
        totalCount: [
          { $count: "count" }
        ]
      }
    });


    const result = await AuditLog.aggregate(pipeline);

    const logs = result[0].logs;
    const total = result[0].totalCount[0]?.count || 0;


    return successResponse(200, {
      logs,
      pagination: {
        page: parsedPage,
        limit: parsedLimit,
        total,
        totalPages: Math.ceil(total / parsedLimit),
        hasNext: (parsedPage + 1) * parsedLimit < total,
        hasPrev: parsedPage > 0
      }
    }, 'Audit logs retrieved successfully', res)

  }
  catch (error: any) {
    logger.error("Failed to retrieve audit logs", { error });
    throw new InternalServerError(req.originalUrl, error, error.message || 'Failed to retrieve audit logs');
  }
};

// Export audit logs as CSV or JSON
export const exportAuditLogs = async (
  req: Request<{}, unknown, unknown, AuditLogQueryParams & { format?: 'csv' | 'json' }>,
  res: Response
) => {
  try {
    const { format = 'csv', ...queryParams } = req.query;

    const query: any = {};

    if (queryParams.userId) query.userId = new Types.ObjectId(queryParams.userId);
    if (queryParams.action) query.action = queryParams.action;
    if (queryParams.resourceType) query.resourceType = queryParams.resourceType;
    if (queryParams.resourceId) query.resourceId = new Types.ObjectId(queryParams.resourceId);
    if (queryParams.status) query.status = queryParams.status;

    if (queryParams.startDate || queryParams.endDate) {
      query.timestamp = {};
      if (queryParams.startDate) query.timestamp.$gte = new Date(queryParams.startDate);
      if (queryParams.endDate) query.timestamp.$lte = new Date(queryParams.endDate);
    }

    const logs = await AuditLog.find(query)
      .select('-__v')
      .populate('userId', 'firstName lastName email')
      .sort({ timestamp: -1 })
      .limit(10000) // Max export limit
      .lean();

    if (format === 'json') {
      res.setHeader('Content-Type', 'application/json');
      res.setHeader('Content-Disposition', `attachment; filename=audit-logs-${Date.now()}.json`);
      return res.send(JSON.stringify(logs, null, 2));
    }

    const fields = [
      { label: 'Timestamp', value: 'timestamp' },
      { label: 'User Email', value: 'userId.email' },
      { label: 'User Name', value: 'userId.name' },
      { label: 'Action', value: 'action' },
      { label: 'Resource Type', value: 'resourceType' },
      { label: 'Resource Name', value: 'resourceName' },
      { label: 'Status', value: 'status' },
      { label: 'IP Address', value: 'ipAddress' },
      { label: 'Error Message', value: 'errorMessage' }
    ];

    const parser = new Parser({ fields });
    const csv = parser.parse(logs);

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', `attachment; filename=audit-logs-${Date.now()}.csv`);
    return res.send(csv);
  }
  catch (error: any) {
    logger.error("Failed to export audit logs", { error });
    throw new InternalServerError(req.originalUrl, error, error.message || 'Failed to export audit logs');
  }
};

// Get audit statistics for dashboard
export const getAuditStatistics = async (
  req: Request<unknown, unknown, unknown, { days?: number, orgId?: string }>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>
) => {
  try {
    const { days = 30, orgId } = req.query;

    const daysNumber = Number(days);

    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysNumber);
    startDate.setHours(0, 0, 0, 0);

    const endDate = new Date();
    endDate.setHours(23, 59, 59, 999);



    const [
      totalActions,
      actionsByType,
      failedActions,
      topUsers,
      rawCriticalActions
    ] = await Promise.all([
      // Total actions
      AuditLog.countDocuments({
        ...(orgId && { orgId: new Types.ObjectId(orgId) })
        , timestamp: {
          $gte: startDate,
          $lte: endDate
        }
      }),

      // Actions by type
      AuditLog.aggregate([
        {
          $match: {
            ...(orgId && { orgId: new Types.ObjectId(orgId) })
            , timestamp: {
              $gte: startDate,
              $lte: endDate
            }
          }
        },
        { $group: { _id: '$action', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 }
      ]),

      // Failed actions
      AuditLog.countDocuments({
        ...(orgId && { orgId: new Types.ObjectId(orgId) })
        ,
        timestamp: {
          $gte: startDate,
          $lte: endDate
        }
        ,
        status: OperationStatus.FAILURE
      }),

      // Top users by activity
      AuditLog.aggregate([
        {
          $match: {
            ...(orgId && { orgId: new Types.ObjectId(orgId) })
            , timestamp: {
              $gte: startDate,
              $lte: endDate
            }
          }
        },
        { $group: { _id: '$userId', count: { $sum: 1 } } },
        { $sort: { count: -1 } },
        { $limit: 10 },
        {
          $lookup: {
            from: 'users',
            localField: '_id',
            foreignField: '_id',
            as: 'user'
          }
        },
        { $unwind: '$user' },
        {
          $project: {
            userId: '$_id',
            count: 1,
            name: '$user.firstName',
            email: '$user.email'
          }
        }
      ]),

      // Recent critical actions
      AuditLog.find({
        ...(orgId && { orgId: new Types.ObjectId(orgId) })
        ,
        action: {
          $in: [
            AuditAction.USER_DELETE,
            AuditAction.PERMISSION_GRANT,
            AuditAction.PERMISSION_DENIED,
            AuditAction.PERMISSION_REVOKE,
            AuditAction.FILE_HARD_DELETE,
            AuditAction.FOLDER_HARD_DELETE
          ]
        },
        timestamp: {
          $gte: startDate,
          $lte: endDate
        }

      })
        .select('-__v')
        .populate<{ userId: BasicUserType }>('userId', 'firstName lastName email')
        .sort({ timestamp: -1 })
        .limit(20)
        .lean()
    ]);

    const recentCriticalActions = rawCriticalActions.map((items) => ({
      ...items,
      user: {
        firstName: items.userId?.firstName,
        lastName: items.userId?.lastName,
        email: items.userId?.email
      }
    }))

    return successResponse(200, {
      period: {
        days: Number(days),
        startDate,
        endDate
      },
      totalActions,
      failedActions,
      actionsByType,
      topUsers,
      recentCriticalActions
    }, 'Audit statistics retrieved successfully', res)
  }
  catch (error: any) {
    logger.error("Failed to retrieve statistics", { error });
    throw new InternalServerError(req.originalUrl, error, error.message || 'Failed to retrieve statistics');
  }
};