import { Request, Response } from "express";
import { Types } from "mongoose";

import { Organisation } from "../models/organisation.model";
import { User } from "../models/user.model";
import { File } from "../models/file.model";
import { Folder } from "../models/folder.model";
import { Permission } from "../models/permission.model";
import { AuditLog } from "../models/audit-log.model";

import { ApiErrorReturnType, ApiSuccessReturnType } from "../utils/types";
import { AuthenticationError, BadRequestError, InternalServerError, NotFoundError } from "../utils/errors";
import { successResponse } from "../utils";
import { category } from "../utils/enums/catagory.enum";
import { AuditAction, ResourceType } from "../utils/enums/audit.enum";

export const getSuperAdminStats = async (
    req: Request<{}, unknown, unknown, { orgId?: string }>, 
    res: Response<ApiSuccessReturnType | ApiErrorReturnType>
) => {
    try {
        const userId = req.user?.userId;
        const { orgId } = req.query;

        if(orgId && !Types.ObjectId.isValid(orgId)) {
            throw new BadRequestError(req.originalUrl, { orgId }, 'Organization ID must be a valid ObjectId');
        }
        if(!userId) {
            throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
        }

        const [
            orgs,
            users,
            files,
            folders,
            permissions,
            activities,
            saUser,
        ] = await Promise.all([
            // Org related
            // Counting the orgs
            Organisation.countDocuments(),

            // User related
            User.aggregate([
                { $match: { ...(orgId && { "orgId": new Types.ObjectId(orgId) }) } },
                {
                    $facet: {
                        summary: [{
                            $group: {
                                _id: null,
                                superadmins: {
                                    $sum: {
                                        $cond: [{ $eq: ["$role", "super-admin"] }, 1, 0]
                                    }
                                },
                                admins: {
                                    $sum: {
                                        $cond: [{ $eq: ["$role", "admin"] }, 1, 0]
                                    }
                                },
                                users: {
                                    $sum: {
                                        $cond: [{ $eq: ["$role", "user"] }, 1, 0]
                                    }
                                },
                                twoMFA: {
                                    $sum: {
                                        $cond: [{ $eq: ["$twoFactor.enabled", true] }, 1, 0]
                                    }
                                },
                                activeUsers: {
                                    $sum: {
                                        $cond: [{ $eq: ["$isActive", true] }, 1, 0]
                                    }
                                }
                            }
                        },
                        {
                            $project: {
                                _id: 0,
                                superadmins: { $ifNull: ["$superadmins", 0] },
                                admins: { $ifNull: ["$admins", 0] },
                                users: { $ifNull: ["$users", 0] },
                                twoMFA: { $ifNull: ["$twoMFA", 0] },
                                activeUsers: { $ifNull: ["$activeUsers", 0] }
                            }
                        }],
                        userGrowth: [{
                            $group: {
                                _id: {
                                    year: {
                                        $year: "$createdAt"
                                    },
                                    quarter: {
                                        $ceil: { $divide: [{ $month: "$createdAt" }, 3] }
                                    }
                                },
                                internal: {
                                    $sum: {
                                        $cond: [{ $in: ["$category", [category.EMPLOYEE, category.INTERN, category.EXEC_DIRECTOR, category.DEPT_HEAD, category.GRC_TEAM]] }, 1, 0],
                                    }
                                },
                                external: {
                                    $sum: {
                                        $cond: [{ $in: ["$category", [category.INVESTORS, category.ADVISOR, category.BOARD_OF_DIRECTOR, category.GOVT_BODIES]] }, 1, 0],
                                    }
                                }
                            }
                        },
                        { $sort: { "_id.year": 1, "_id.quarter": 1 } },
                        {
                            $project: {
                                _id: 0,
                                year: {
                                    $concat: [{ $toString: "$_id.year" }]
                                },
                                quarter: {
                                    $concat: ["Q", { $toString: "$_id.quarter" }]
                                },
                                internal: { $ifNull: ["$internal", 0] },
                                external: { $ifNull: ["$external", 0] }
                            }
                        }]
                    }
                },
                {
                    $replaceRoot: {
                        newRoot: {
                            $mergeObjects: [
                                { $arrayElemAt: ["$summary", 0] },
                                { userGrowth: "$userGrowth" }
                            ]
                        }
                    }
                }

            ]).then(result => result[0]),

            // File related
            File.aggregate([
                { $match: { ...(orgId && { orgId: new Types.ObjectId(orgId) }) } },
                {
                    $facet: {
                        filesCount: [
                            {
                                $group: {
                                    _id: null,
                                    total: { $sum: 1 },
                                    todayTotal: {
                                        $sum: {
                                            $cond: [{
                                                $gte: ["$createdAt", {
                                                    $dateFromParts: {
                                                        year: { $year: "$$NOW" },
                                                        month: { $month: "$$NOW" },
                                                        day: { $dayOfMonth: "$$NOW" }
                                                    }
                                                }]
                                            }, 1, 0]
                                        }
                                    }
                                }
                            },
                            {
                                $project: {
                                    _id: 0,
                                    total: { $ifNull: ["$total", 0] },
                                    todayTotal: { $ifNull: ["$todayTotal", 0] }
                                }
                            }
                        ],
                        byCategory: [
                            {
                                $group: {
                                    _id: { $ifNull: ["$metadata.category", "Uncategorized"] },
                                    count: { $sum: 1 }
                                }
                            }
                        ],
                        bySeverity: [
                            {
                                $group: {
                                    _id: { $ifNull: ["$metadata.severity", "Unspecified"] },
                                    count: { $sum: 1 }
                                }
                            }
                        ],
                        sharedFiles: [
                            {
                                $lookup: {
                                    from: "filesharings",
                                    localField: "_id",
                                    foreignField: "fileId",
                                    as: "shared"
                                }
                            },
                            {
                                $group: {
                                    _id: null,
                                    total: {
                                        $sum: { $size: "$shared" }
                                    },
                                    expiredSoon: {
                                        $sum: {
                                            $size: {
                                                $filter: {
                                                    input: "$shared",
                                                    as: "sh",
                                                    cond: {
                                                        $and: [
                                                            { $gt: ["$$sh.expiresAt", "$$NOW"] },
                                                            { $lte: ["$$sh.expiresAt", { $add: ["$$NOW", 12 * 60 * 60 * 1000] } ] }
                                                        ]
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            },
                            {
                                $project: {
                                    _id: 0,
                                    total: { $ifNull: ["$total", 0] },
                                    expiredSoon: { $ifNull: ["$expiredSoon", 0] }
                                }
                            }
                        ]
                    }
                }
            ]).then(result => result[0]),

            // Folder related
            Folder.aggregate([
                { $match: { ...(orgId && { orgId: new Types.ObjectId(orgId) }) } },
                { $match: { name: { $ne: "Root" } } },
                {
                    $group: {
                        _id: null,
                        total: { $sum: 1 },
                        todayTotal: {
                            $sum: {
                                $cond: [{
                                    $gte: ["$createdAt", {
                                        $dateFromParts: {
                                            year: { $year: "$$NOW" },
                                            month: { $month: "$$NOW" },
                                            day: { $dayOfMonth: "$$NOW" }
                                        }
                                    }]
                                }, 1, 0]
                            }
                        }
                    }
                }
            ]).then(result => result[0]),

            // Permission related
            Permission.aggregate([
                {
                    $lookup: {
                        from: "users",
                        localField: "userId",
                        foreignField: "_id",
                        as: "user"
                    }
                },
                { $match: { ...(orgId && { "user.orgId": new Types.ObjectId(orgId) }) } },
                {
                    $group: {
                        _id: null,
                        tp: { $sum: 1 },
                        top: {
                            $sum: { $cond: { if: { $eq: ["$override", true] }, then: 1, else: 0 } }
                        },
                        tip: {
                            $sum: { $cond: { if: { $eq: ["$override", false] }, then: 1, else: 0 } }
                        },
                    }
                },
                {
                    $project: { 
                        _id: 0, 
                        tp: { $ifNull: ["$tp", 0] }, 
                        top: { $ifNull: ["$top", 0] }, 
                        tip: { $ifNull: ["$tip", 0] } 
                    }
                }
            ]).then(result => result[0]),

            // Activity related
            AuditLog.aggregate([
                { $match: { ...(orgId && { orgId: new Types.ObjectId(orgId) }) } },
                {
                    $match: {
                        action: { $in: [AuditAction.PERMISSION_GRANT, AuditAction.PERMISSION_REVOKE, AuditAction.PERMISSION_UPDATE] }
                    }
                },
                {
                    $match: {
                        $expr: {
                            $and: [
                                { $eq: [{ $month: "$timestamp" }, { $month: "$$NOW" }] },
                                { $eq: [{ $year: "$timestamp" }, { $year: "$$NOW" }] }
                            ]
                        }
                    }
                },
                {
                    $group: {
                        _id: {
                            week: { $week: "$timestamp" },
                            month: { $month: "$timestamp" },
                            year: { $year: "$timestamp" }
                        },
                        granted: {
                            $sum: {
                                $cond: [{ $eq: ["$action", AuditAction.PERMISSION_GRANT] }, 1, 0]
                            }
                        },
                        revoked: {
                            $sum: {
                                $cond: [{ $eq: ["$action", AuditAction.PERMISSION_REVOKE] }, 1, 0]
                            }
                        },
                        updated: {
                            $sum: {
                                $cond: [{ $eq: ["$action", AuditAction.PERMISSION_UPDATE] }, 1, 0]
                            }
                        }
                    }
                },
                {
                    $group: {
                        _id: "$_id.month",
                        firstWeek: { $min: "$_id.week" },
                        weeks: { $push: "$$ROOT" }
                    }
                },
                { $unwind: "$weeks" },
                {
                    $addFields: {
                        normalizedWeek: {
                            $add: [{ $subtract: ["$weeks._id.week", "$firstWeek"] }, 1]
                        }
                    }
                },
                {
                    $group: {
                        granted: { $first: "$weeks.granted" },
                        revoked: { $first: "$weeks.revoked" },
                        updated: { $first: "$weeks.updated" },
                        _id: "$normalizedWeek"
                    }
                },
                {
                    $addFields: {
                        week: { $concat: [ "Week ", { $toString: "$_id"} ] }
                    }
                },
                { $project: { _id: 0 } },
                { $sort: { week: 1 } }
            ]),

            User.findById(userId).populate({
                path: 'quickAccessIds',
                select: '_id firstName lastName email title role',
                model: 'User'
            })
        ]);

        const totalUsers = users.superadmins + users.admins + users.users;

        return successResponse(200, {
            orgMetrics: {
                orgs
            },
            usersMetrics: {
                totalUsers,
                superadmin: users.superadmins,
                admins: users.admins,
                users: users.users,
                twoMFA: {
                    enabled: users.twoMFA,
                    disabled: totalUsers - users.twoMFA,
                },
                userStatus: {
                    active: users.activeUsers,
                    inactive: totalUsers - users.activeUsers,
                },
                userGrowth: users.userGrowth
            },
            fileMetrics: {
                total: files.filesCount[0] ? files.filesCount[0].total : 0,
                todayTotal: files.filesCount[0] ? files.filesCount[0].todayTotal : 0,
                byCategory: files.byCategory,
                bySeverity: files.bySeverity
            },
            folderMetrics: {
                total: folders ? folders.total : 0,
                todayTotal: folders ? folders.todayTotal : 0
            },
            sharingMetrics: { ...files.sharedFiles[0] },
            permissionMetrics: {
                ...permissions,
            },
            activityMetrics: activities,
            quickAccessUsers: saUser?.quickAccessIds || []
        }, "Super-admin dashboard metrics and stats are gathered...", res);
    }
    catch(error: any) {
        throw new InternalServerError(req.originalUrl, error, `Error occurred while fetching super-admin stats - ${error.message}`);
    }
};

export const getAdminStats = async (
    req: Request<{}, unknown, unknown, {}>, 
    res: Response<ApiSuccessReturnType | ApiErrorReturnType>
) => {
    try {
        const { userId, orgId } = req.user || {};
        
        if(!userId) {
            throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
        }
        if(orgId && !Types.ObjectId.isValid(orgId)) {
            throw new BadRequestError(req.originalUrl, { orgId }, 'Organization ID must be a valid ObjectId');
        }

        const [
            users,
            files,
            folders,
            permissions,
            logs
        ] = await Promise.all([
            // User related
            User.aggregate([
                { $match: { orgId: new Types.ObjectId(orgId) } },
                {
                    $facet: {
                        summary: [{
                                $group: {
                                    _id: null,
                                    total: { $sum: 1 },
                                    admins: {
                                        $sum: {
                                            $cond: [{ $eq: ["$role", "admin"] }, 1, 0]
                                        }
                                    },
                                    users: {
                                        $sum: {
                                            $cond: [{ $eq: ["$role", "user"] }, 1, 0]
                                        }
                                    }
                                }
                            },
                            {
                                $project: {
                                    _id: 0,
                                    total: { $ifNull: ["$total", 0] },
                                    admins: { $ifNull: ["$admins", 0] },
                                    users: { $ifNull: ["$users", 0] }
                                }
                            }
                        ],
                        internal: [
                            {
                                $match: {
                                    category: { $in: [ category.EMPLOYEE, category.INTERN, category.EXEC_DIRECTOR, category.DEPT_HEAD, category.GRC_TEAM ] }
                                }
                            },
                            {
                                $group: {
                                    _id: "$category",
                                    count: { $sum: 1 }
                                }
                            },
                            {
                                $group: {
                                    _id: null,
                                    total: { $sum: "$count" },
                                    breakdown: {
                                        $push: { category: "$_id", count: "$count" }
                                    }
                                }
                            },
                            {
                                $project: { _id: 0, total: 1, breakdown: 1 }
                            }
                        ],
                        external: [
                            {
                                $match: {
                                    category: { $in: [ category.INVESTORS, category.ADVISOR, category.BOARD_OF_DIRECTOR, category.GOVT_BODIES ] }
                                }
                            },
                            {
                                $group: {
                                    _id: "$category",
                                    count: { $sum: 1 }
                                }
                            },
                            {
                                $group: {
                                    _id: null,
                                    total: { $sum: "$count" },
                                    breakdown: {
                                        $push: { category: "$_id", count: "$count" }
                                    }
                                }
                            },
                            {
                                $project: { _id: 0, total: 1, breakdown: 1 }
                            }
                        ],
                        recentlyCreated: [
                            { $match: { role: { $ne: "super-admin" } } },
                            { $sort: { createdAt: -1 } },
                            { $limit: 4 },
                            {
                                $project: {
                                    _id: 1,
                                    name: {
                                        $concat: [
                                            { $ifNull: ["$firstName", ""] },
                                            " ",
                                            { $ifNull: ["$lastName", ""] }
                                        ]
                                    },
                                    role: 1,
                                    category: 1,
                                    email: 1,
                                    createdAt: 1,
                                    updatedAt: 1,
                                    is2FEnabled: "$twoFactor.enabled"
                                }
                            }
                        ]
                    }
                }
            ]).then(result => result[0]),

            // File related
            File.aggregate([
                { $match: { orgId: new Types.ObjectId(orgId) } },
                {
                    $facet: {
                        filesCount: [
                            {
                                $group: {
                                    _id: null,
                                    total: { $sum: 1 },
                                    todayTotal: {
                                        $sum: {
                                            $cond: [{
                                                $gte: ["$createdAt", {
                                                    $dateFromParts: {
                                                        year: { $year: "$$NOW" },
                                                        month: { $month: "$$NOW" },
                                                        day: { $dayOfMonth: "$$NOW" }
                                                    }
                                                }]
                                            }, 1, 0]
                                        }
                                    }
                                }
                            },
                            {
                                $project: {
                                    _id: 0,
                                    total: { $ifNull: ["$total", 0] },
                                    todayTotal: { $ifNull: ["$todayTotal", 0] }
                                }
                            }
                        ],
                        byCategory: [
                            {
                                $group: {
                                    _id: { $ifNull: ["$metadata.category", "Uncategorized"] },
                                    count: { $sum: 1 }
                                }
                            }
                        ],
                        bySeverity: [
                            {
                                $group: {
                                    _id: { $ifNull: ["$metadata.severity", "Unspecified"] },
                                    count: { $sum: 1 }
                                }
                            }
                        ],
                        byUsers: [
                            {
                                $group: {
                                    _id: "$createdBy",
                                    count: { $sum: 1 }
                                }
                            },
                            {
                                $lookup: {
                                    from: "users",
                                    localField: "_id",
                                    foreignField: "_id",
                                    as: "userInfo"
                                }
                            },
                            { $unwind: "$userInfo" },
                            {
                                $project: { 
                                    _id: 0, 
                                    name: {
                                        $concat: [
                                            { $ifNull: ["$userInfo.firstName", ""] },
                                            " ",
                                            { $ifNull: ["$userInfo.lastName", ""] }
                                        ]
                                    }, 
                                    role: "$userInfo.role", 
                                    count: 1 
                                }
                            }
                        ],
                        sharedFiles: [
                            {
                                $lookup: {
                                    from: "filesharings",
                                    localField: "_id",
                                    foreignField: "fileId",
                                    as: "shared"
                                }
                            },
                            {
                                $group: {
                                    _id: null,
                                    total: {
                                        $sum: { $size: "$shared" }
                                    },
                                    expiredSoon: {
                                        $sum: {
                                            $size: {
                                                $filter: {
                                                    input: "$shared",
                                                    as: "sh",
                                                    cond: {
                                                        $and: [
                                                            { $gt: ["$$sh.expiresAt", "$$NOW"] },
                                                            { $lte: ["$$sh.expiresAt", { $add: ["$$NOW", 12 * 60 * 60 * 1000] }] }
                                                        ]
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            },
                            {
                                $project: {
                                    _id: 0,
                                    total: { $ifNull: ["$total", 0] },
                                    expiredSoon: { $ifNull: ["$expiredSoon", 0] }
                                }
                            }
                        ]
                    }
                }
            ]).then(result => result[0]),

            // Folder related
            Folder.aggregate([
                { $match: { orgId: new Types.ObjectId(orgId) } },
                {
                    $facet: {
                        summary: [
                            {
                                $group: {
                                    _id: null,
                                    total: { $sum: 1 },
                                    todayTotal: {
                                        $sum: {
                                            $cond: [{
                                                    $gte: ["$createdAt", {
                                                            $dateFromParts: {
                                                                year: {
                                                                    $year: "$$NOW"
                                                                },
                                                                month: {
                                                                    $month: "$$NOW"
                                                                },
                                                                day: {
                                                                    $dayOfMonth: "$$NOW"
                                                                }
                                                            }
                                                        }
                                                    ]
                                                }, 1, 0 ]
                                        }
                                    }
                                }
                            },
                            {
                                $project: { _id: 0, total: 1, todayTotal: 1 }
                            }
                        ],
                        byUsers: [
                            {
                                $group: {
                                    _id: "$createdBy",
                                    count: { $sum: 1 }
                                }
                            },
                            {
                                $lookup: {
                                    from: "users",
                                    localField: "_id",
                                    foreignField: "_id",
                                    as: "userInfo"
                                }
                            },
                            { $unwind: "$userInfo" },
                            {
                                $project: { 
                                    _id: 0, 
                                    name: {
                                        $concat: [
                                            { $ifNull: ["$userInfo.firstName", ""] },
                                            " ",
                                            { $ifNull: ["$userInfo.lastName", ""] }
                                        ]
                                    }, 
                                    role: "$userInfo.role", 
                                    count: 1 
                                }
                            }
                        ]
                    }
                }
            ]).then(result => result[0]),

            // Permissions related
            Permission.aggregate([
                {
                    $lookup: {
                        from: "files",
                        let: { resourceId: "$resourceId", resourceType: "$resourceType" },
                        pipeline: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $eq: ["$$resourceType", "file"] },
                                            { $eq: ["$_id", "$$resourceId"] }
                                        ]
                                    }
                                }
                            },
                            {
                                $project: { name: 1, orgId: 1, resourceType: "file", createdAt: 1, createdBy: 1 }
                            }
                        ],
                        as: "fileResources"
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
                                            { $eq: ["$$resourceType", "folder"] },
                                            { $eq: ["$_id", "$$resourceId"] }
                                        ]
                                    }
                                }
                            },
                            {
                                $project: { name: 1, orgId: 1, resourceType: "folder", createdAt: 1, createdBy: 1 }
                            }
                        ],
                        as: "folderResources"
                    }
                },
                {
                    $addFields: {
                        resource: {
                            $cond: {
                                if: { $eq: ["$resourceType", "file"] },
                                then: { $arrayElemAt: ["$fileResources", 0] },
                                else: { $arrayElemAt: ["$folderResources", 0] }
                            }
                        }
                    }
                },
                {
                    $match: {
                        resource: { $ne: null },
                        "resource.orgId": new Types.ObjectId(orgId)
                    }
                },
                {
                    $lookup: {
                        from: "users",
                        localField: "userId",
                        foreignField: "_id",
                        as: "grantedToUser"
                    }
                },
                { $unwind: { path: "$grantedToUser" } },
                {
                    $match: {
                        $expr: {
                            $ne: [
                                "$resource.orgId",
                                "$grantedToUser.orgId"
                            ]
                        }
                    }
                },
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
                        localField: "resource.createdBy",
                        foreignField: "_id",
                        as: "resourceCreatedByUser"
                    }
                },
                { $unwind: { path: "$resourceCreatedByUser", preserveNullAndEmptyArrays: true } },
                {
                    $lookup: {
                        from: "organisations",
                        localField: "grantedToUser.orgId",
                        foreignField: "_id",
                        as: "acceptorOrg"
                    }
                },
                { $unwind: { path: "$acceptorOrg", preserveNullAndEmptyArrays: true } },
                { $sort: { grantedAt: -1 } },
                {
                    $group: {
                        _id: "$resource._id",
                        name: { $first: "$resource.name" },
                        resourceType: { $first: "$resource.resourceType" },
                        createdAt: { $first: "$resource.createdAt" },
                        createdBy: {
                            $first: {
                                $concat: [
                                    { $ifNull: ["$resourceCreatedByUser.firstName", ""] },
                                    " ",
                                    { $ifNull: ["$resourceCreatedByUser.lastName", ""] }
                                ]
                            }
                        },
                        grants: {
                            $push: {
                                grantedAt: "$grantedAt",
                                grantedBy: {
                                    userId: "$grantedByUser._id",
                                    name: {
                                        $concat: [
                                            { $ifNull: ["$grantedByUser.firstName", ""] },
                                            " ",
                                            { $ifNull: ["$grantedByUser.lastName", ""] }
                                        ]
                                    },
                                    email: "$grantedByUser.email"
                                },
                                grantedTo: {
                                    userId: "grantedToUser._id",
                                    name: {
                                        $concat: [
                                            { $ifNull: ["$grantedToUser.firstName", ""] },
                                            " ",
                                            { $ifNull: ["$grantedToUser.lastName", ""] }
                                        ]
                                    },
                                    email: "$grantedToUser.email",
                                    orgId: "$grantedToUser.orgId",
                                    orgName: "$acceptorOrg.name"
                                }
                            }
                        }
                    }
                },
                {
                    $project: { _id: 0, resourceId: 1, name: 1, resourceType: 1, createdAt: 1, createdBy: 1, grants: 1 }
                }
            ]),

            // Activity related
            AuditLog.aggregate([
                {
                    $match: { 
                        resourceType: { $ne: ResourceType.AUTH }, 
                        status: "success", 
                        orgId: new Types.ObjectId(orgId) 
                    }
                },
                { $sort: { timestamp: -1 } },
                { $limit: 10 },
                {
                    $lookup: {
                        from: "users",
                        localField: "userId",
                        foreignField: "_id",
                        as: "performedUser"
                    }
                },
                { $unwind: { path: "$performedUser", preserveNullAndEmptyArrays: true } },
                {
                    $project: {
                        _id: 0,
                        resourceId: 1,
                        resourceName: 1,
                        action: 1,
                        timestamp: 1,
                        performer: {
                            userId: "$userId",
                            name: {
                                $concat: [
                                    { $ifNull: ["$performedUser.firstName", ""] },
                                    " ",
                                    { $ifNull: ["$performedUser.lastName", ""] }
                                ]
                            },
                            role: "$performedUser.role",
                            email: "$performedUser.email",
                            category: "$performedUser.category"
                        }
                    }
                }
            ])
        ]);

        return successResponse(200, {
            usersMetrics: {
                totalUsers: users.summary[0] ? users.summary[0].total : 0,
                admins: users.summary[0] ? users.summary[0].admins : 0,
                users: users.summary[0] ? users.summary[0].users : 0,
                internal: users.internal,
                external: users.external,
                recentUserDetails: users.recentlyCreated,
            },
            fileMetrics: {
                total: files.filesCount[0] ? files.filesCount[0].total : 0,
                todayTotal: files.filesCount[0] ? files.filesCount[0].todayTotal : 0,
                byCategory: files.byCategory,
                bySeverity: files.bySeverity,
                byUsers: files.byUsers,
                sharedFiles: files.filesCount[0] ? files.sharedFiles[0].total : 0,
                expiredSoon: files.filesCount[0] ? files.sharedFiles[0].expiredSoon : 0
            },
            folderMetrics: {
                total: folders.summary[0] ? folders.summary[0].total : 0,
                todayTotal: folders.summary[0] ? folders.summary[0].todayTotal : 0,
                byUsers: folders.byUsers
            },
            permissionMetrics: permissions,
            activityMetrics: logs
        }, "Admin dashboard metrics and stats are gathered...", res)
    }
    catch(error: any) {
        throw new InternalServerError(req.originalUrl, error, `Error occurred while fetching admin stats - ${error.message}`);
    }
};

export const getUserStats = async (
    req: Request, 
    res: Response<ApiSuccessReturnType | ApiErrorReturnType>
) => {
    try {
        const { userId, orgId } = req.user || {};
        
        if(!userId) {
            throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
        }
        if(orgId && !Types.ObjectId.isValid(orgId)) {
            throw new BadRequestError(req.originalUrl, { orgId }, 'Organization ID must be a valid ObjectId');
        }

        const [
            files,
            folders,
            permissions,
            logs
        ] = await Promise.all([

            // File related
            File.aggregate([
                { $match: { createdBy: new Types.ObjectId(userId), } },
                {
                    $facet: {
                        fileCount: [
                            {
                                $group: {
                                    _id: null,
                                    total: {  $sum: 1 },
                                    thisMonth: {
                                        $sum: {
                                            $cond: [
                                                {
                                                    $gte: [
                                                        "$createdAt",
                                                        {
                                                            $dateFromParts: {
                                                                year: { $year: "$$NOW" },
                                                                month: { $month: "$$NOW" }
                                                            }
                                                        }
                                                    ]
                                                }, 1, 0
                                            ]
                                        }
                                    }
                                }
                            },
                            {
                                $project: { 
                                    _id: 0, 
                                    total: { $ifNull: ["$total", 0 ]}, 
                                    thisMonth: { $ifNull: ["$thisMonth", 0 ]} 
                                }
                            }
                        ],
                        sharedFile: [
                            {
                                $lookup: {
                                    from: "filesharings",
                                    localField: "_id",
                                    foreignField: "fileId",
                                    as: "shared"
                                }
                            },
                            {
                                $group: {
                                    _id: null,
                                    total: {
                                        $sum: { $size: "$shared" }
                                    },
                                    expiringSoon: {
                                        $sum: {
                                            $size: {
                                                $filter: {
                                                    input: "$shared",
                                                    as: "sh",
                                                    cond: {
                                                        $and: [
                                                            { $gt: ["$$sh.expiresAt", "$$NOW"] },
                                                            { $lte: ["$$sh.expiresAt", { $add: ["$$NOW", 12 * 60 * 60 * 1000] }] }
                                                        ]
                                                    }
                                                }
                                            }
                                        }
                                    }
                                }
                            },
                            {
                                $project: { _id: 0, total: 1, expiringSoon: 1 }
                            }
                        ],
                        byCategory: [
                            {
                                $group: {
                                    _id: { $ifNull: ["$metadata.category", "Uncategorized"] },
                                    count: { $sum: 1 }
                                }
                            }
                        ]
                    }
                }
            ]).then(result => result[0]),

            // Folder related
            Folder.aggregate([
                { $match: { createdBy: new Types.ObjectId(userId) } },
                {
                    $group: {
                        _id: null,
                        total: { $sum: 1 },
                        thisMonth: {
                            $sum: {
                                $cond: [
                                    {
                                        $gte: ["$createdAt", {
                                            $dateFromParts: {
                                                year: { $year: "$$NOW" },
                                                month: { $month: "$$NOW" }
                                                // day: { $dayOfMonth: "$$NOW" }
                                            }
                                        }]
                                    }, 1, 0
                                ]
                            }
                        }
                    }
                },
                {
                    $project: { _id: 0, total: 1, thisMonth: 1 }
                }
            ]).then(result => result[0]),

            // Permission related
            Permission.aggregate([
                { $match: { userId: new Types.ObjectId(userId) } },
                {
                    $group: {
                        _id: null,
                        total: { $sum: 1 },
                        permanent: {
                            $sum: {
                                $cond: [{ $eq: ["$expireAt", null] }, 1, 0]
                            }
                        }
                    }
                },
                { $project: { _id: 0 } }
            ]).then(result => result[0]),

            // Activity related
            AuditLog.aggregate([
                {
                    $match: {
                        $expr: {
                            $and: [
                                { $in: ["$resourceType", ["file", "folder", "permission"]] },
                                { $eq: ["$status", "success"] },
                                {
                                    $or: [
                                        { $eq: ["$userId", new Types.ObjectId(userId) ] },
                                        { $eq: ["$details.metadata.targetUserId", new Types.ObjectId(userId)] }
                                    ]
                                }
                            ]
                        }
                    }
                },
                { $sort: { timestamp: -1 } },
                {
                    $lookup: {
                        from: "users",
                        localField: "userId",
                        foreignField: "_id",
                        as: "performedUser"
                    }
                },
                { $unwind: { path: "$performedUser", preserveNullAndEmptyArrays: true } },
                {
                    $facet: {
                        recentActivity: [
                            { $sort: { timestamp: -1 } },
                            { $limit: 10 },
                            {
                                $project: { _id: 0, resourceId: 1, resourceName: 1, action: 1, timestamp: 1 }
                            }
                        ],
                        weeklyActivity: [
                            {
                                $match: {
                                    $expr: {
                                        $and: [
                                            { $in: ["$resourceType", ["file", "folder"]] },
                                            { $eq: [{ $month: "$timestamp" }, { $month: "$$NOW" }] },
                                            { $eq: [{ $year: "$timestamp" }, { $year: "$$NOW" }] }
                                        ]
                                    }
                                }
                            },
                            {
                                $group: {
                                    _id: {
                                        week: {
                                            // $add: [{
                                            $subtract: [
                                                { $week: "$timestamp" },
                                                {
                                                    $week: {
                                                        $dateFromParts: {
                                                            year: { $year: "$timestamp" },
                                                            month: { $month: "$timestamp" },
                                                            day: 1
                                                        }
                                                    }
                                                }
                                            ]
                                            // }, 1]
                                        },
                                        day: { $dayOfWeek: "$timestamp" }
                                    },
                                    uploads: {
                                        $sum: {
                                            $cond: [{
                                                $or: [
                                                    { $eq: ["$action", AuditAction.FOLDER_CREATE] },
                                                    { $eq: ["$action", AuditAction.FILE_CREATE] },
                                                    { $eq: ["$action", AuditAction.FILE_UPLOAD] }
                                                ]
                                            }, 1, 0]
                                        }
                                    },
                                    downloads: {
                                        $sum: {
                                            $cond: [{
                                                $or: [
                                                    { $eq: ["$action", AuditAction.FOLDER_DOWNLOAD] },
                                                    { $eq: ["$action", AuditAction.FILE_DOWNLOAD] }
                                                ]
                                            }, 1, 0]
                                        }
                                    },
                                    views: {
                                        $sum: {
                                            $cond: [{ $eq: ["$action", AuditAction.FILE_VIEW] }, 1, 0]
                                        }
                                    },
                                    edits: {
                                        $sum: {
                                            $cond: [{
                                                $or: [
                                                    { $eq: ["$action", AuditAction.FOLDER_RENAME] },
                                                    { $eq: ["$action", AuditAction.FOLDER_MOVE] },
                                                    { $eq: ["$action", AuditAction.FILE_UPDATE] }
                                                ]
                                            }, 1, 0]
                                        }
                                    }
                                }
                            },
                            { $sort: { _id: 1 } }
                        ]
                    }
                }
            ]).then(result => result[0]),
        ]);

        return successResponse(200, {
            fileMetrics: {
                total: files.fileCount[0] ? files.fileCount[0].total : 0,
                uploadedFilesThisMonth: files.fileCount[0] ? files.fileCount.thisMonth : 0,
                byCategory: files.byCategory
            },
            sharingMetrics: { ...files.sharedFile[0] },
            folderMetrics: { ...folders },
            permissionMetrics: { ...permissions },
            activityMetrics: { 
                recentActivity: logs.recentActivity,
                weeklyActivity: logs.weeklyActivity
            }
        }, "User stats are gathered...", res);
    }
    catch(error: any) {
        throw new InternalServerError(req.originalUrl, error, "Error occurred while fetching user stats");
    }
};

export const addQuickAccessAdmins = async (req: Request<{ orgId: string }, unknown, { admins: string[] }>, res: Response) => {
  const { orgId } = req.params
  const { admins } = req.body

  if (!orgId) {
    throw new BadRequestError(req.originalUrl, "Give OrgID", "ORGID is missing in the params")
  }

  if (orgId && !Types.ObjectId.isValid(orgId)) {
    throw new BadRequestError(req.originalUrl, "Invalid OrgId", "ORGID is not valid mongoDB _id format")
  }


  if (admins.length == 0 || !admins.map(admin => Types.ObjectId.isValid(admin))) {
    throw new BadRequestError(req.originalUrl, "Invalid Admin Ids", "Admins are empty or admin Id is not valid mongoDB _id format")
  }

  if (!req.user?.userId) {
    throw new AuthenticationError(req.originalUrl, "UN_AUTHORIZED_USER", "User is not authorized");
  }
  const userId = req.user?.userId
  try {
    const superadmin = await User.findByIdAndUpdate(
      userId,
      {
        $addToSet: {
          quickAccessIds: { $each: admins }
        }
      },
      { new: true }
    )

    if (!superadmin) {
      throw new NotFoundError(req.originalUrl, "Not found")
    }

    const quickAccessUsers = await User.find({ _id: { $in: superadmin.quickAccessIds } }).lean()
    return successResponse(200, quickAccessUsers, "Added", res);

  } catch (err: any) {
    throw new InternalServerError(req.originalUrl, "", err.message)
  }
}

export const deleteAdminFromQA = async (req: Request<{ adminId: string }>, res: Response) => {
  const { adminId } = req.params

  if (!adminId) {
    throw new BadRequestError(req.originalUrl, "Give OrgID", "ORGID is missing in the params")
  }

  if (adminId && !Types.ObjectId.isValid(adminId)) {
    throw new BadRequestError(req.originalUrl, "Invalid OrgId", "ORGID is not valid mongoDB _id format")
  }
  if (!req.user?.userId) {
    throw new AuthenticationError(req.originalUrl, "UN_AUTHORIZED_USER", "User is not authorized");
  }
  const userId = req.user?.userId

  try {
    const superadmin = await User.findByIdAndUpdate(userId,
      {
        $pull: {
          quickAccessIds: new Types.ObjectId(adminId)
        },
        $set: {
          updatedBy: userId
        }
      },
      {
        new: true
      }
    )
    if (!superadmin) {
      throw new NotFoundError("User not found");
    }
    const quickAccessUsers = await User.find({ _id: { $in: superadmin.quickAccessIds } }).lean()
    return successResponse(200, quickAccessUsers, "Deleted", res);

  }
  catch (err: any) {
    throw new InternalServerError(req.originalUrl, "", err.message)
  }
}
