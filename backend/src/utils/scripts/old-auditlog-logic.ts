import { Types } from "mongoose";
import { Request, Response } from "express";
import { successResponse } from "..";
import { logger } from "../../config/logger.config";
import { AuditLog } from "../../models/audit-log.model";
import { ResourceType } from "../enums/audit.enum";
import { BadRequestError, NotFoundError, InternalServerError } from "../errors";
import { ApiSuccessReturnType, ApiErrorReturnType } from "../types";

// Get specific audit log by ID
export const getAuditLogById = async (
  req: Request<{ auditId: string }, unknown, unknown, {}>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>
) => {
  try {
    const { auditId } = req.params;

    if (!Types.ObjectId.isValid(auditId)) {
      throw new BadRequestError(req.originalUrl, { auditId }, 'Invalid audit log ID');
    }

    const log = await AuditLog.findById(auditId)
      .select('-__v')
      .populate({
        path: 'userId',
        select: 'firstName lastName email role -_id'
      })
      .lean();

    if (!log) {
      throw new NotFoundError(req.originalUrl, { auditId }, 'Audit log not found');
    }

    return successResponse(200, log, 'Audit log retrieved successfully', res)
  }
  catch (error: any) {
    logger.error("Failed to retrieve audit log", { error });
    throw new InternalServerError(req.originalUrl, error, 'Failed to retrieve audit log');
  }
};

// Get user activity history
export const getUserActivityHistory = async (
  req: Request<{ userId: string }, unknown, unknown, { limit?: number; page?: number }>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>
) => {
  try {
    const { userId } = req.params;
    const { limit = 100, page = 0 } = req.query;

    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestError(req.originalUrl, { userId }, 'Invalid user ID');
    }

    const [logs, total] = await Promise.all([
      AuditLog.find({ userId: new Types.ObjectId(userId) })
        .select('-__v')
        .sort({ timestamp: -1 })
        .limit(limit)
        .skip(limit * page)
        .lean(),
      AuditLog.countDocuments({ userId: new Types.ObjectId(userId) }),
    ]);

    return successResponse(200, {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: (page + 1) * limit < total,
        hasPrev: page > 0
      }
    }, 'User activity history retrieved successfully', res)
  }
  catch (error: any) {
    logger.error("Failed to retrieve user activity", { error });
    throw new InternalServerError(req.originalUrl, error, error.message || 'Failed to retrieve user activity');
  }
};

// Get user activity statistics
export const getUserActivityStats = async (
  req: Request<{ userId: string }, unknown, unknown, {}>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>
) => {
  try {
    const { userId } = req.params;

    if (!Types.ObjectId.isValid(userId)) {
      throw new BadRequestError(req.originalUrl, { userId }, 'Invalid user ID');
    }

    const statistics = await AuditLog.aggregate([
      { $match: { userId: new Types.ObjectId(userId) } },
      {
        $group: {
          _id: '$action',
          count: { $sum: 1 }
        }
      },
      { $sort: { count: -1 } }
    ])

    return successResponse(200, statistics, 'User activity statistics retrieved successfully', res)
  }
  catch (error: any) {
    logger.error("Failed to retrieve user statistics", { error });
    throw new InternalServerError(req.originalUrl, error, error.message || 'Failed to retrieve user statistics');
  }
};

// Get resource history (all actions on a specific resource)
export const getResourceHistory = async (
  req: Request<{ resourceType: string; resourceId: string }, unknown, unknown, { page?: number; limit?: number }>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>
) => {
  try {
    const { resourceType, resourceId } = req.params;
    const { limit = 50, page = 0 } = req.query;

    if (!Types.ObjectId.isValid(resourceId)) {
      throw new BadRequestError(req.originalUrl, { resourceId }, 'Invalid resource ID');
    }
    if (!Object.values(ResourceType).includes(resourceType as ResourceType)) {
      throw new BadRequestError(req.originalUrl, { resourceType }, 'Invalid resource type');
    }

    if (page < 0) {
      throw new BadRequestError(req.originalUrl, { page }, 'Page must be a positive number');
    }
    if (limit < 1) {
      throw new BadRequestError(req.originalUrl, { limit }, 'Limit must be a positive number or greater than zero');
    }

    const query = {
      resourceType: resourceType as ResourceType,
      resourceId: new Types.ObjectId(resourceId)
    };

    const [logs, total] = await Promise.all([
      AuditLog.find(query)
        .select('-__v')
        .populate('userId', 'firstName lastName email role')
        .sort({ timestamp: -1 })
        .limit(limit)
        .skip(page * limit)
        .lean(),
      AuditLog.countDocuments(query)
    ]);

    return successResponse(200, {
      logs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: (page + 1) * limit < total,
        hasPrev: page > 0
      }
    }, 'Resource history retrieved successfully', res)
  }
  catch (error: any) {
    logger.error("Failed to retrieve resource history", { error });
    throw new InternalServerError(req.originalUrl, error, error.message || 'Failed to retrieve resource history');
  }
};