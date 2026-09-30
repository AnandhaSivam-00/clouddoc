import { Types } from "mongoose";
import { logger } from "../config/logger.config";
import { PermissionCacheEntry } from "./types";
import { Permission } from "../models/permission.model";


// Immediate Permission invalidation operations for avoiding the race conditions like
// Revoked permissions could remain active for minutes due to race conditions
// Useing the following method Permission changes take effect within seconds, not minutes.
const permissionCache = new Map<string, PermissionCacheEntry>();
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes in milliseconds
let cacheVersion = 0;

// Invalidate cache when permissions change
export const invalidatePermissionCache = (userId?: string, resourceId?: string): void => {
    if(!userId && !resourceId) {
        cacheVersion++;
        permissionCache.clear();
        logger.info("Permission cache fully invalidated", { newVersion: cacheVersion });
        return;
    }

    // Selective invalidation
    const keysToDelete: string[] = [];
    permissionCache.forEach((entry, key) => {
        if((userId && entry.userId === userId) || (resourceId && entry.resourceId === resourceId)) {
            keysToDelete.push(key);
        }
    });

    keysToDelete.forEach(key => permissionCache.delete(key));
    logger.debug(`Invalidated ${keysToDelete.length} permission cache entries`, { userId, resourceId });
};

// Clean expired cache entries periodically
setInterval(() => {
    const now = Date.now();
    const keysToDelete: string[] = [];

    permissionCache.forEach((entry, key) => {
        if(now - entry.timestamp > CACHE_TTL || entry.version < cacheVersion) {
            keysToDelete.push(key);
        }
    });

    keysToDelete.forEach(key => permissionCache.delete(key));
    if(keysToDelete.length > 0) {
        logger.debug(`Cleaned ${keysToDelete.length} expired cache entries`);
    }
}, 60 * 1000); // Run every minute

// Get cached permissions or fetch from datadase
export const getCachedPermissions = async (
    userId: Types.ObjectId,
    resourceId: Types.ObjectId,
    resourceType: 'folder' | 'file'
): Promise<PermissionCacheEntry | null> => {
    const cacheKey = `${userId}_${resourceId}_${resourceType}`;
    const cached = permissionCache.get(cacheKey);

    // Check if cache is valid
    if (cached && (Date.now() - cached.timestamp < CACHE_TTL) && cached.version >= cacheVersion) {
        logger.debug("Permission cache hit", { cacheKey });
        return cached;
    }

    // Fetch from database
    const permission = await Permission.findOne({
        userId,
        resourceId,
        resourceType,
        $or: [
            { expireAt: { $gte: new Date() } },
            { expireAt: null }
        ]
    }).select('actions override isInherited').lean();

    if(!permission) {
        return null;
    }

    // Cache the result
    const entry: PermissionCacheEntry = {
        userId: userId.toString(),
        resourceId: resourceId.toString(),
        resourceType,
        permissions: permission.actions,
        override: permission.override || false,
        timestamp: Date.now(),
        version: cacheVersion
    };

    permissionCache.set(cacheKey, entry);
    return entry;
};