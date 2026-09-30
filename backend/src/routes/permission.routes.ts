import { Router } from "express";

import {
    revokePermission,
    getResourcePermissions,
    updatePermission,
    revokeResourcePermissions,
    getResourcesHavingPermission,
    bulkGrantPermission,
    getPermissionById,
    getAllResourcePermissions
} from "../controllers/permission.controller";

import { requireDynamicPermission, requireDynamicPermissionMultiple } from '../middleware/access-control.middleware'


export const permissionRouters: Router = Router({ mergeParams: true });


// Get all the resource with a permission
permissionRouters.get("/", getAllResourcePermissions);

// Get all the resources with a permission having the manage access
permissionRouters.get("/resources", getResourcesHavingPermission);

// Grant permissions to the users for a specific resources (POST)
permissionRouters.post("/bulk-grant", bulkGrantPermission);

// Get all permissions for a specific resource
permissionRouters.get("/resource/:resourceId", requireDynamicPermission(['MANAGE_PERMISSIONS', 'SHARE', 'VIEW'], 'OR'), getResourcePermissions);

// Get the permission details with appropriate resource and user using the permission id
permissionRouters.get("/:permissionId", getPermissionById)

// Update permission actions
permissionRouters.patch("/:permissionId", requireDynamicPermission(['MANAGE_PERMISSIONS']), updatePermission);

// Revoke permissions from a user for a specific resource
permissionRouters.delete("/:permissionId", requireDynamicPermission(['MANAGE_PERMISSIONS']), revokePermission);

// Revoke all permissions for a specific resource
permissionRouters.delete("/:resourceType/:resourceId", requireDynamicPermission(['MANAGE_PERMISSIONS']), revokeResourcePermissions);
