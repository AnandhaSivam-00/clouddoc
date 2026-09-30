import { Request, Response } from "express";
import { Types } from "mongoose";

import { logger } from "../config/logger.config";

import { AuditLog } from "../models/audit-log.model";
import { File } from "../models/file.model";
import { Folder } from "../models/folder.model";
import { WebpushNotification } from "../models/webpush-notification.model";

import { buildNotificationMessage } from "../services/notification.service";
import { initializeVapid } from '../services/webpush.service';

import { AuditAction } from "../utils/enums/audit.enum";

import { ApiSuccessReturnType, ApiErrorReturnType } from "../utils/types";
import { getRulesForAction, successResponse } from "../utils";
import { AuthenticationError, BadRequestError, InternalServerError } from "../utils/errors";
import { WebpushSubscription } from "../services/types";


// Get paginated notifications for the user
export const getNotifications = async (
    req: Request<{}, unknown, unknown, {
        page?: number;
        since?: string,
        limit?: number,
        direction?: string
    }>,
    res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
): Promise<any> => {
    try {
        const userId = req.user?.userId;
        const role = req.user?.role;

        const { page = 0, limit = 5, since, direction = 'before' } = req.query;

        const pageNumber = Number(page);
        const limitNumber = Number(limit);

        if (!userId) {
            throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
        }

        if (pageNumber < 0) {
            throw new BadRequestError(req.originalUrl, { page }, "Invalid page number");
        }

        if (limitNumber < 1 || limitNumber > 100) {
            throw new BadRequestError(req.originalUrl, { limit }, "Limit must be between 1 and 100");
        }

        // Get role-based actions
        const rules = getRulesForAction(AuditAction.FILE_UPLOAD);
        const relevantActions = new Set<AuditAction>();

        for (const rule of rules) {
            if (rule.role === role) {
                rule.actions.forEach((action: any) => relevantActions.add(action));
            }
        }

        if (relevantActions.size === 0) {
            return successResponse(200, {
                notifications: [],
                pagination: {
                    page,
                    limit,
                    total: 0,
                    totalPages: 0,
                    hasNext: false,
                    hasPrev: false,
                },
            }, "No notifications found", res);
        }

        // Aggregation pipeline
        const pipeline: any[] = [];

        // Exclude own actions
        pipeline.push({
            $match: { userId: { $ne: new Types.ObjectId(userId) } }
        });

        // Filter by relevant actions
        pipeline.push({
            $match: { action: { $in: Array.from(relevantActions) } }
        });

        // Filter by time (only recent notifications - last 5 minutes or since parameter)
        const timeThreshold = since ? new Date(since) : new Date(Date.now() - 5 * 60 * 1000); // 5 minutes ago

        if (isNaN(timeThreshold.getTime())) {
            throw new BadRequestError(req.originalUrl, { since }, "Invalid date format for 'since' parameter");
        }

        if (direction === 'after') {
            pipeline.push({ $match: { timestamp: { $gt: timeThreshold } } });
        }
        else {
            pipeline.push({ $match: { timestamp: { $lt: timeThreshold } } });
        }

        if (role !== 'super-admin') {
            // For non-super-admins, we need to check:
            // Resources they own
            // Notifications where they are the target user
            const ownedFiles = await File.find({ createdBy: new Types.ObjectId(userId) }).select('_id').lean();
            const ownedFolders = await Folder.find({ createdBy: new Types.ObjectId(userId) }).select('_id').lean();
            const ownedResourceIds = [...ownedFiles.map(f => f._id), ...ownedFolders.map(f => f._id)];

            const orConditions: any[] = [];

            // Resources owned by user
            if (ownedResourceIds.length > 0) {
                orConditions.push({ resourceId: { $in: ownedResourceIds } });
            }

            // User is in targetUserId
            orConditions.push({ "details.metadata.targetUserId": userId });

            // User is in targetUserId - fallback when its an array
            orConditions.push({ "details.metadata.targetUserId": { $in: [userId] } });

            // If the targetUserId contains the array string
            orConditions.push({ "details.metadata.targetUserId": userId.toString() });
            orConditions.push({ "details.metadata.targetUserId": { $in: [userId.toString()] } });

            if (orConditions.length === 0) {
                return successResponse(200, {
                    notifications: [],
                    pagination: {
                        page,
                        limit,
                        total: 0,
                        totalPages: 0,
                        hasNext: false,
                        hasPrev: false,
                    },
                }, "No notifications found", res);
            }

            pipeline.push({
                $match: { $or: orConditions }
            });
        }

        // Populate user information
        pipeline.push(
            {
                $lookup: {
                    from: "users",
                    localField: "userId",
                    foreignField: "_id",
                    as: "userInfo"
                }
            },
            { $unwind: { path: "$userInfo", preserveNullAndEmptyArrays: true } }
        );

        pipeline.push({ $sort: { timestamp: -1 } });

        // Facet for pagination
        pipeline.push({
            $facet: {
                metadata: [{ $count: "totalCount" }],
                data: [
                    { $skip: pageNumber * limitNumber },
                    { $limit: limitNumber },
                    {
                        $project: {
                            _id: 1,
                            userId: {
                                _id: "$userInfo._id",
                                name: {
                                    $concat: [
                                        { $ifNull: ["$userInfo.firstName", ""] },
                                        " ",
                                        { $ifNull: ["$userInfo.lastName", ""] }
                                    ]
                                },
                                email: "$userInfo.email",
                                role: "$userInfo.role"
                            },
                            action: 1,
                            resourceType: 1,
                            resourceId: 1,
                            resourceName: 1,
                            details: 1,
                            status: 1,
                            timestamp: 1
                        }
                    }
                ]
            }
        });

        const [result] = await AuditLog.aggregate(pipeline);

        const total = result.metadata[0]?.totalCount ?? 0;
        const notifications = result.data ?? [];

        const formattedNotifications = notifications.map((n: any) => {
            const { notifyText } = buildNotificationMessage(n, n.userId?.name);

            return {
                id: n._id,
                performerName: n.userId?.name,
                userId: {
                    id: n.userId?._id,
                    email: n.userId?.email,
                    role: n.userId?.role
                },
                action: n.action,
                resourceType: n.resourceType,
                resourceId: n.resourceId,
                resourceName: n.resourceName,
                message: {
                    notifyMessage: notifyText,
                    browserMessage: ''
                },
                status: n.status,
                timestamp: n.timestamp,
                details: n.details
            };
        });

        logger.info("Notifications fetched", {
            action: "GET_NOTIFICATIONS",
            requestId: req.id,
            userId,
            page,
            count: formattedNotifications.length,
            total,
        });

        return successResponse(200, {
            notifications: formattedNotifications,
            pagination: {
                page: pageNumber,
                limit: limitNumber,
                total,
                totalPages: Math.ceil(total / limitNumber) || 0,
                hasNext: (pageNumber + 1) * limitNumber < total,
                hasPrev: pageNumber > 0,
            }
        }, "Notifications retrieved", res);

    }
    catch (error: any) {
        logger.error("Error fetching notifications", {
            error: error.message,
            stack: error.stack,
            userId: req.user?.userId
        });
        throw new InternalServerError(req.originalUrl, error, error.message || 'Error while fetching the notification data...')
    }
};


// Get VAPID public key for client-side subscription
export const getVapidPublicKey = async (
    req: Request,
    res: Response<ApiSuccessReturnType>
): Promise<any> => {
    try {
        const publicKey = process.env.VAPID_PUBLIC_KEY;

        if (!publicKey) {
            throw new InternalServerError(req.originalUrl, null, 'VAPID public key not configured');
        }

        return successResponse(200, { publicKey }, 'VAPID public key retrieved', res);
    }
    catch (error: any) {
        throw new InternalServerError(req.originalUrl, error, error.message || 'Failed to retrieve VAPID public key');
    }
};

// Subscribe to push notifications
export const subscribe = async (
    req: Request<{}, unknown, WebpushSubscription, {}>,
    res: Response<ApiSuccessReturnType | ApiErrorReturnType>
): Promise<any> => {
    try {
        const userId = req.user?.userId;

        if (!userId) {
            throw new AuthenticationError(req.originalUrl, null, 'Unauthorized');
        }

        const { endpoint, keys } = req.body;

        if (!endpoint || !keys?.p256dh || !keys?.auth) {
            throw new BadRequestError(req.originalUrl, { endpoint, keys }, 'Invalid subscription data');
        }

        const userAgent = req.get('user-agent');

        // Initialize VAPID details if not already done
        initializeVapid();

        await WebpushNotification.findOneAndUpdate(
            { endpoint: endpoint },
            {
                userId,
                endpoint: endpoint,
                keys: {
                    p256dh: keys.p256dh,
                    auth: keys.auth
                },
                userAgent,
                lastUsed: new Date()
            },
            { upsert: true, new: true }
        );

        logger.info('User subscribed to push notifications', {
            userId: userId.toString(),
            requestId: req.id
        });

        return successResponse(201, { subscribed: true }, 'Subscribed to push notifications', res);
    }
    catch (error: any) {
        throw new InternalServerError(req.originalUrl, error, error.message || 'Failed to subscribe to push notifications');
    }
};

// Unsubscribe from push notifications
export const unsubscribe = async (
    req: Request<{}, unknown, { endpoint: string }>,
    res: Response<ApiSuccessReturnType | ApiErrorReturnType>
): Promise<any> => {
    try {
        const { endpoint } = req.body;

        if (!endpoint) {
            throw new BadRequestError(req.originalUrl, { endpoint }, 'Endpoint is required');
        }

        await WebpushNotification.deleteOne({ endpoint });

        logger.info('User unsubscribed from push notifications', {
            userId: req.user?.userId?.toString(),
            requestId: req.id,
            endpoint: endpoint.substring(0, 50) + '...'
        });

        return successResponse(200, { unsubscribed: true }, 'Unsubscribed from push notifications', res);
    }
    catch (error: any) {
        throw new InternalServerError(req.originalUrl, error, error.message || 'Failed to unsubscribe from push notifications');
    }
};