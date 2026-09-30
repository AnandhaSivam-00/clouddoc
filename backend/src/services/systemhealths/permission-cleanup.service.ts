import { logger } from "../../config/logger.config";
import { Permission } from "../../models/permission.model";
import { CleanupStats } from "../types";


// Clean up expired permissions and log to audit system
export const cleanupExpiredPermissions = async (): Promise<CleanupStats> => {
    const startTime = Date.now();
    const stats: CleanupStats = {
        totalFound: 0,
        totalDeleted: 0,
        errors: 0,
        duration: 0
    };

    try {
        logger.info("Exprired Permission Cleaner in action 🧹");
        
        const deleteResult = await Permission.deleteMany({
            expireAt: { $lte: new Date() }
        });
        
        stats.totalDeleted = deleteResult.deletedCount || 0;
        
        if(deleteResult.deletedCount === 0) {
            logger.info("Exprired Permission Cleaner (said) 🧹 - No expired permissions found");
            stats.duration = Date.now() - startTime;
            return stats;
        }
        logger.info(`Exprired Permission Cleaner (said) 🧹 - Found ${stats.totalDeleted} expired permissions`);

        stats.duration = Date.now() - startTime;

        logger.info("Exprired Permission Cleaner (said) 🧹 - Expired permission cleanup completed", {
            totalFound: stats.totalFound,
            totalDeleted: stats.totalDeleted,
            duration: stats.duration,
        });

        return stats;
    } 
    catch(error: any) {
        stats.errors++;
        stats.duration = Date.now() - startTime;

        logger.error("Exprired Permission Cleaner (said) 🧹 - Error during expired permission cleanup", {
            error: error.message,
            stack: error.stack,
            stats
        });

        return stats;
    }
};

// Schedule periodic cleanup of expired permissions, Runs every hour by default
export const schedulePermissionCleanup = (intervalMs: number) => {
    logger.info("Exprired Permission Cleaner (said) 🧹 - Scheduling expired permission cleanup", {
        intervalMinutes: intervalMs / (60 * 1000)
    });

    cleanupExpiredPermissions();

    const interval = setInterval(async () => {
        await cleanupExpiredPermissions();
    }, intervalMs);

    return interval;
};