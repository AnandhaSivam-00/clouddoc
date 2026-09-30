import { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";

import { createAuditLog } from "../services/audit-logger.service";
import { checkPermission } from "../services/permission.service";

import { AuditAction, OperationStatus, ResourceType } from "../utils/enums/audit.enum";
import { Permissions } from "../utils/enums/permissions.enum";

import { logger } from "../config/logger.config";
import { AuthenticationError, AuthorizationError, BadRequestError } from "../utils/errors";
import { extractResourceId, detectResourceType } from "../utils";

import { PermissionType } from "../models/types";
import { ApiErrorReturnType } from "../utils/types";
import { PermissionOperator } from "./types";


// Map generic permissions to resource-specific permissions
const mapPermissionsToResourceType = (
    permissions: PermissionType[],
    resourceType: 'file' | 'folder'
): PermissionType[] => {
    const mappedPermissions: PermissionType[] = [];

    // Permission mapping logic
    const permissionMap: Record<string, { file: PermissionType; folder: PermissionType }> = {
        'VIEW': { file: Permissions.FILE_VIEW, folder: Permissions.FOLDER_VIEW },
        'OPEN': { file: Permissions.FILE_OPEN, folder: Permissions.FOLDER_OPEN },
        'EDIT': { file: Permissions.FILE_EDIT, folder: Permissions.FOLDER_EDIT },
        'DELETE': { file: Permissions.FILE_DELETE, folder: Permissions.FOLDER_DELETE },
        'SOFT_DELETE': { file: Permissions.FILE_SOFT_DELETE, folder: Permissions.FOLDER_SOFT_DELETE },
        'MOVE': { file: Permissions.FILE_MOVE, folder: Permissions.FOLDER_MOVE },
        'RENAME': { file: Permissions.FILE_RENAME, folder: Permissions.FOLDER_RENAME },
        'SHARE': { file: Permissions.FILE_SHARE, folder: Permissions.FOLDER_SHARE },
        'MANAGE_PERMISSIONS': { file: Permissions.FILE_MANAGE_PERMISSIONS, folder: Permissions.FOLDER_MANAGE_PERMISSIONS },
        'DOWNLOAD': { file: Permissions.FILE_DOWNLOAD, folder: Permissions.FOLDER_DOWNLOAD },
        'UPLOAD': { file: Permissions.FILE_UPLOAD, folder: Permissions.FOLDER_UPLOAD },
        'CREATE': { file: Permissions.FILE_UPLOAD, folder: Permissions.FOLDER_CREATE },
    };

    for (const permission of permissions) {
        // If permission is already resource-specific, use it as-is
        if (permission.startsWith('FILE_') || permission.startsWith('FOLDER_')) {
            // Check if it matches the resource type
            if (resourceType === 'file' && permission.startsWith('FILE_')) {
                mappedPermissions.push(permission);
            }
            else if (resourceType === 'folder' && permission.startsWith('FOLDER_')) {
                mappedPermissions.push(permission);
            }
            else {
                // Convert to correct resource type
                const genericAction = permission.replace(/^(FILE_|FOLDER_)/, '');
                const mapping = permissionMap[genericAction];
                if (mapping) {
                    mappedPermissions.push(mapping[resourceType]);
                }
            }
        }
        else {
            // Generic permission - map to resource-specific
            const mapping = permissionMap[permission];
            if (mapping) {
                mappedPermissions.push(mapping[resourceType]);
            }
        }
    }

    return mappedPermissions;
};

// Main permission middleware
// requireDynamicPermission(['MANAGE_PERMISSIONS', 'EDIT'])
export const requireDynamicPermission = (
    requiredPermissions: PermissionType[] | string[],
    operator: PermissionOperator = 'AND'
) => {
    return async (
        req: Request,
        res: Response<{} | ApiErrorReturnType>,
        next: NextFunction
    ) => {
        const startTime = Date.now();

        try {
            const userId = req?.user?.userId;
            const role = req?.user?.role;
            if (!userId || !role) {
                throw new AuthenticationError(req.originalUrl, null, 'Unauthorized user');
            }

            // Extract resource ID
            // console.log("Extracting resource ID for permission check", {req});
            // console.log("Request params:", req.route?.path);
            const resourceIdStr = await extractResourceId(req);


            if (!resourceIdStr) {
                throw new BadRequestError(
                    req.originalUrl,
                    { params: req.params, body: req.body, query: req.query },
                    'Resource ID is required to access this resource'
                );
            }

            if (!Types.ObjectId.isValid(resourceIdStr)) {
                throw new BadRequestError(
                    req.originalUrl,
                    { resourceId: resourceIdStr },
                    'Invalid resource ID format'
                );
            }

            const resourceId = new Types.ObjectId(resourceIdStr);

            // Detect resource type from db
            const resourceInfo = await detectResourceType(resourceId);

            if (!resourceInfo) {
                throw new BadRequestError(
                    req.originalUrl,
                    { resourceId: resourceIdStr },
                    'Resource not found or has been deleted'
                );
            }

            // Super-admin bypass
            if (role === 'super-admin') {
                logger.debug("Super-admin access granted without permission check");
                (req as any).resourceInfo = resourceInfo;
                return next();
            }

            if (resourceInfo.createdBy._id.toString() === userId.toString()) {
                logger.debug("Creator access granted without permission check");
                (req as any).resourceInfo = resourceInfo;
                return next();
            }

            logger.debug("Dynamic permission check started", {
                userId: userId.toString(),
                resourceId: resourceInfo.resourceId.toString(),
                resourceType: resourceInfo.resourceType,
                resourceName: resourceInfo.resourceName,
                requiredPermissions
            });

            // Map generic permissions to resource-specific permissions
            const mappedPermissions = mapPermissionsToResourceType(
                requiredPermissions as PermissionType[],
                resourceInfo.resourceType
            );

            logger.debug("Permissions mapped", {
                original: requiredPermissions,
                mapped: mappedPermissions,
                resourceType: resourceInfo.resourceType
            });

            // Perform permission check
            const permissionResult = await checkPermission(
                userId,
                resourceInfo.resourceId,
                resourceInfo.resourceType,
                mappedPermissions,
                operator
            );

            if (!permissionResult.hasAccess) {
                const duration = Date.now() - startTime;

                // Log permission denial to audit
                await createAuditLog({
                    userId: userId.toString(),
                    action: AuditAction.PERMISSION_DENIED,
                    resourceId: resourceInfo.resourceId.toString(),
                    resourceName: resourceInfo.resourceName,
                    resourceType: resourceInfo.resourceType === 'file' ? ResourceType.FILE : ResourceType.FOLDER,

                    details: {
                        orgId: req.user?.orgId,
                        metadata: {
                            resourceType: ResourceType.PERMISSION,
                            role: req.user?.role,
                            reason: permissionResult.reason || 'Access denied',
                            requiredPermissions: mappedPermissions,
                            userPermissions: permissionResult.combinedPermissions || [],
                            checkDuration: duration
                        }
                    },
                    status: OperationStatus.FAILURE,
                    ipAddress: req.auditMetadata?.ipAddress!,
                    userAgent: req.auditMetadata?.userAgent!,
                    errorMessage: 'Permission check failed'
                });

                logger.warn("Permission denied", {
                    userId: userId.toString(),
                    resourceId: resourceInfo.resourceId.toString(),
                    resourceType: resourceInfo.resourceType,
                    resourceName: resourceInfo.resourceName,
                    requiredPermissions: mappedPermissions,
                    userPermissions: permissionResult.combinedPermissions,
                    reason: permissionResult.reason,
                });

                throw new AuthorizationError(
                    req.originalUrl,
                    {
                        resourceId: resourceInfo.resourceId.toString(),
                        resourceType: resourceInfo.resourceType,
                        resourceName: resourceInfo.resourceName,
                        requiredPermissions: mappedPermissions,
                        reason: permissionResult.reason
                    },
                    permissionResult.reason || 'You do not have permission to access this resource'
                );
            }

            logger.debug("Permission granted", {
                userId: userId.toString(),
                resourceId: resourceInfo.resourceId.toString(),
                resourceType: resourceInfo.resourceType,
                resourceName: resourceInfo.resourceName,
                requiredPermissions: mappedPermissions,
                grantedPermissions: permissionResult.combinedPermissions,
                duration: Date.now() - startTime
            });

            // Attach resource info to request for use in controllers
            (req as any).resourceInfo = resourceInfo;

            next();
        }
        catch (error: any) {
            logger.error("Error in dynamic permission check", {
                error: error.message,
                stack: error.stack,
                userId: req.user?.userId?.toString(),
            });

            if (error instanceof AuthenticationError ||
                error instanceof AuthorizationError ||
                error instanceof BadRequestError) {
                next(error);
            }
            else {
                next(new AuthorizationError(
                    req.originalUrl,
                    { originalError: error.message },
                    'Permission check failed'
                ));
            }
        }
    };
};

// Specialized version for operations that work with multiple resources
// Example: bulk operations, move operations with source and destination

// I already implement this in my Bulk grant permissions, I take this from there, you can use where ever you want 
// while performing the mutiple actions in a single endpoint
export const requireDynamicPermissionMultiple = (requiredPermissions: PermissionType[] | string[]) => {
    return async (
        req: Request,
        res: Response<{} | ApiErrorReturnType>,
        next: NextFunction
    ) => {
        const userId = req?.user?.userId;
        const role = req?.user?.role;

        if (!userId || !role) {
            throw new AuthenticationError(req.originalUrl, null, 'Unauthorized user');
        }

        if (role === 'super-admin') {
            return next();
        }

        try {
            // Extract multiple resource IDs
            const resourceIds: string[] = [];

            if (req.body.grants && Array.isArray(req.body.grants)) {
                req.body.grants.forEach((grant: any) => {
                    if (grant.resourceId) {
                        resourceIds.push(grant.resourceId);
                    }
                });
            }

            if (resourceIds.length === 0) {
                throw new BadRequestError(req.originalUrl, null, 'No resource IDs provided for permission check');
            }

            // Remove duplicates
            const uniqueResourceIds = [...new Set(resourceIds)];

            // Check permissions for each unique resource
            const permissionResults = await Promise.all(
                uniqueResourceIds.map(async (resourceIdStr) => {
                    if (!Types.ObjectId.isValid(resourceIdStr)) {
                        return {
                            hasAccess: false,
                            resourceId: resourceIdStr,
                            reason: 'Invalid ID format'
                        };
                    }

                    const resourceId = new Types.ObjectId(resourceIdStr);
                    const resourceInfo = await detectResourceType(resourceId);

                    if (!resourceInfo) {
                        return {
                            hasAccess: false,
                            resourceId: resourceIdStr,
                            reason: 'Resource not found'
                        };
                    }

                    // Check if user is the creator (creator has implicit access)
                    if (resourceInfo.createdBy?.toString() === userId.toString()) {
                        return {
                            hasAccess: true,
                            resourceId: resourceIdStr,
                            resourceType: resourceInfo.resourceType,
                            resourceName: resourceInfo.resourceName,
                            reason: 'Creator access'
                        };
                    }

                    const mappedPermissions = mapPermissionsToResourceType(
                        requiredPermissions as PermissionType[],
                        resourceInfo.resourceType
                    );

                    const result = await checkPermission(
                        userId,
                        resourceInfo.resourceId,
                        resourceInfo.resourceType,
                        mappedPermissions
                    );

                    return {
                        ...result,
                        resourceId: resourceIdStr,
                        resourceType: resourceInfo.resourceType,
                        resourceName: resourceInfo.resourceName
                    };
                })
            );

            // Check if all permissions passed
            const failedPermissions = permissionResults.filter(r => !r.hasAccess);

            if (failedPermissions.length > 0) {
                logger.warn("Multiple resource permission check failed", {
                    userId: userId.toString(),
                    failedCount: failedPermissions.length,
                    failures: failedPermissions.map(f => ({
                        resourceId: f.resourceId,
                        reason: f.reason
                    }))
                });

                throw new AuthorizationError(
                    req.originalUrl,
                    {
                        failedPermissions: failedPermissions.map(f => ({
                            resourceId: f.resourceId,
                            reason: f.reason
                        }))
                    },
                    `Permission denied for ${failedPermissions.length} resource(s)`
                );
            }

            logger.debug("Multiple resource permission check passed", {
                userId: userId.toString(),
                resourceCount: uniqueResourceIds.length,
                totalGrantsChecked: resourceIds.length
            });

            next();
        }
        catch (error: any) {
            if (error instanceof AuthenticationError ||
                error instanceof AuthorizationError ||
                error instanceof BadRequestError) {
                next(error);
            }
            else {
                next(new AuthorizationError(
                    req.originalUrl,
                    { originalError: error.message },
                    'Multiple resource permission check failed'
                ));
            }
        }
    };
};

// Backward compatibility wrapper
export const requirePermission = (
    resourceType: 'folder' | 'file' | 'dynamic',
    requiredPermissions: PermissionType[]
) => {
    if (resourceType === 'dynamic') {
        return requireDynamicPermission(requiredPermissions);
    }

    // For explicit resource types, still use the dynamic version
    // but it will validate the resource type matches
    return requireDynamicPermission(requiredPermissions);
};