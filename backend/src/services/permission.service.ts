import { Types } from "mongoose";

import { Folder } from "../models/folder.model";
import { File } from "../models/file.model";

import { logger } from "../config/logger.config";

import { PermissionType } from "../models/types";
import { CheckPermissionReturnType } from "./types";
import { PermissionOperator } from "../middleware/types";

import { getCachedPermissions } from "../utils/permissionCache";
import { Permissions } from "../utils/enums/permissions.enum";


// Combine multiple permission sets based on override rules
// Combine explicit + inherited when override=false
const combinePermissions = (
    explicitPermissions: PermissionType[],
    inheritedPermissions: PermissionType[],
    hasOverride: boolean
): PermissionType[] => {

    // override = true, Use only explicit permissions, block inheritance
    if (hasOverride) {
        return explicitPermissions;
    }

    // override = false, Combine explicit + inherited
    const combinePermissions = new Set<PermissionType>([...explicitPermissions, ...inheritedPermissions]);
    return Array.from(combinePermissions); // Need to be covert to array for simiplicity
}

// Check if user has required permissions on a resource
// Handles both direct permissions and inherited permissions from parent folders
export const checkPermission = async (
    userId: Types.ObjectId,
    resourceId: Types.ObjectId,
    resourceType: 'folder' | 'file',
    requiredPermission: PermissionType[],
    operator: PermissionOperator = 'AND'
): Promise<CheckPermissionReturnType> => {
    if (!userId || !resourceId) {
        return {
            hasAccess: false,
            reason: 'Invalid userId or resourceId'
        };
    }

    // Check if resource is at root level (publicly accessible)
    const isRootLevel = await checkIfRootLevel(resourceId, resourceType);
    
    if(isRootLevel) {
        logger.debug("Root-level resource - granting public access", {
            userId: userId.toString(),
            resourceId: resourceId.toString(),
            resourceType
        });
        
        return {
            hasAccess: true,
            combinedPermissions: Object.values(Permissions) as PermissionType[],
            reason: 'Public root-level access'
        };
    }

    let explicitPermissions: PermissionType[] = [];
    let hasOverride = false;

    // Check for explicit permissions on the current resource
    const directPermission = await getCachedPermissions(userId, resourceId, resourceType);

    if (directPermission) {
        explicitPermissions = directPermission.permissions;
        hasOverride = directPermission.override;

        // override = true, use only these explicit permissions
        if (hasOverride) {
            const hasAll = operator === 'OR' ? 
                requiredPermission.some((p) => explicitPermissions.includes(p)) :
                requiredPermission.every((p) => explicitPermissions.includes(p));

            logger.debug("Override = true, checking explicit permissions only", {
                userId: userId.toString(),
                resourceId: resourceId.toString(),
                requiredPermission,
                explicitPermissions,
                hasAll
            });

            return {
                hasAccess: hasAll,
                combinedPermissions: explicitPermissions,
                reason: hasAll ? '' : 'Override permissions insufficient'
            }
        }
    }

    // Check inheritance and with override = false
    let inheritedPermissions: PermissionType[] = [];

    // Inherited from the parent folder (no direct for the files inside the folder)
    if (resourceType === 'file') {
        const childFile = await File.findById(resourceId)
            .select('folderId')
            .lean();

        if (childFile?.folderId) {
            const result = await checkFolderInheritance(
                userId,
                childFile.folderId,
                requiredPermission
            );

            inheritedPermissions = result ? result.permissions : [];
        }
    }
    else if (resourceType === 'folder') {
        // const result = await checkFolderInheritance(
        //     userId,
        //     resourceId,
        //     requiredPermission
        // );

        // inheritedPermissions = result ? result.permissions : [];
        // Get the folder's parent to check inheritance
        const currentFolder = await Folder.findById(resourceId)
            .select('parentId')
            .lean();

        if (currentFolder?.parentId) {
            const result = await checkFolderInheritance(
                userId,
                currentFolder.parentId,
                requiredPermission
            );
            inheritedPermissions = result ? result.permissions : [];
        }
    }

    // Combine explicit + inherited permissions
    const combinedPermissions = combinePermissions(
        explicitPermissions,
        inheritedPermissions,
        hasOverride
    );

    // Evaluate if combined permissions satisfy requirements
    const hasAll = operator === 'OR' ? 
        requiredPermission.some((p) => combinedPermissions.includes(p)) :
        requiredPermission.every((p) => combinedPermissions.includes(p));

    logger.debug('Permission evaluation completed', {
        userId: userId.toString(),
        resourceId: resourceId.toString(),
        resourceType,
        explicitPermissions,
        inheritedPermissions,
        combinedPermissions,
        requiredPermission,
        hasOverride,
        hasAll
    })

    return {
        hasAccess: hasAll,
        combinedPermissions,
        reason: hasAll ? '' : 'Insufficient combined permissions'
    };
}

// Recursively check folder inheritance chain for permissions
// Stops at override = true or when no more parents exist
const checkFolderInheritance = async (
    userId: Types.ObjectId,
    folderId: Types.ObjectId | null,
    requiredPermission: PermissionType[]
): Promise<{ permissions: PermissionType[]; isOverrrideStops: boolean }> => {
    if(!folderId) {
        return {
            permissions: [],
            isOverrrideStops: false
        };
    }

    // Check if reached root level
    const folder = await Folder.findById(folderId)
        .select('parentId')
        .lean();
    
    if(!folder) {
        return {
            permissions: [],
            isOverrrideStops: false
        };
    }

    // Stop inheritance at root level - don't check permissions
    if(folder.parentId === null) {
        logger.debug("Reached root folder - stopping inheritance chain", {
            userId: userId.toString(),
            folderId: folderId.toString()
        });
        
        return {
            permissions: [],
            isOverrrideStops: false
        };
    }

    const folderPermission = await getCachedPermissions(userId, folderId, 'folder');

    if(folderPermission) {
        // If override = true, stop inheritance here
        if(folderPermission.override) {
            logger.debug("Inheritance stopped by override at folder", {
                userId: userId.toString(),
                folderId: folderId.toString(),
                permissions: folderPermission.permissions
            });

            return {
                permissions: folderPermission.permissions,
                isOverrrideStops: true
            };
        }

        // If override = false, continue to dig the tree and combine the permissions
        if(folder.parentId) {
            const result = await checkFolderInheritance(userId, folder.parentId, requiredPermission);

            const combined = combinePermissions(folderPermission.permissions, result.permissions, false);

            return {
                permissions: combined,
                isOverrrideStops: result.isOverrrideStops
            }
        }

        // No parent, return
        return {
            permissions: folderPermission.permissions,
            isOverrrideStops: false
        };
    }

    // If no permissions on this folder, check the parent
    if(folder.parentId) {
        return checkFolderInheritance(userId, folder.parentId, requiredPermission);
    }

    return {
        permissions: [],
        isOverrrideStops: false
    }
};

export function getViewerPolicy(capability: "EDIT" | "VIEW") {
    if (capability === "EDIT") {
        return {
            permission: "EDIT",
            enforceFullscreen: false,
            disableKeys: false,
            blurOnExit: false,
            watermark: false,
        };
    }

    return {
        permission: "VIEW",
        enforceFullscreen: true,
        disableKeys: true,
        blurOnExit: true,
        watermark: true,
    };
}

// Check if a resource is at root level
const checkIfRootLevel = async (
    resourceId: Types.ObjectId,
    resourceType: 'folder' | 'file'
): Promise<boolean> => {
    try {
        if(resourceType === 'file') {
            const file = await File.findById(resourceId)
                .select('folderId')
                .lean();
            return file?.folderId === null;
        }
        else if(resourceType === 'folder') {
            const folder = await Folder.findById(resourceId)
                .select('parentId')
                .lean();
            return folder?.parentId === null;
        }
        
        return false;
    }
    catch(error: any) {
        logger.error("Error checking root level status", {
            resourceId: resourceId.toString(),
            resourceType,
            error: error.message
        });
        return false;
    }
};

// Getting the combined permission for the user on that resource for fixing the issue in the permission escalation
export const resolveEffectivePermissions = async (
    userId: Types.ObjectId,
    resourceId: Types.ObjectId,
    resourceType: 'folder' | 'file'
): Promise<PermissionType[]> => {
    const result = await checkPermission(userId, resourceId, resourceType, []);
    return result.combinedPermissions ?? [];
    // just return combinedPermissions directly without the hasAccess gate
};