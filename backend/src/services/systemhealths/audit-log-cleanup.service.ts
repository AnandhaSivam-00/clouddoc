import { logger } from "../../config/logger.config";
import { AuditLog } from "../../models/audit-log.model";

export const mountScheduledAuditClean = async (timestamp: Date, auditCleanupScheduled: boolean) => {
    const now = new Date();

    // Create a Date object for today at 2:00 AM
    let nextRun = new Date(
        now.getFullYear(),
        now.getMonth(),
        now.getDate(),
        2,  // hours (2 AM)
        0,  // minutes
        0,  // seconds
        0   // milliseconds
    );

    // If 2 AM today has already passed, schedule for tomorrow
    if (nextRun.getTime() <= now.getTime()) {
        nextRun.setDate(nextRun.getDate() + 1);
    }

    const delayMs = nextRun.getTime() - now.getTime();

    logger.warn(`Task scheduled to run Auditlog Cleaner 🧹 once at ${nextRun.toLocaleString()}`);

    setTimeout(async () => {
        await cleanOldAuditLogs(timestamp);
        logger.info('One-time Auditlog Cleaner 🧹 executed at 2 AM');
        auditCleanupScheduled = false;
    }, delayMs);
}

const cleanOldAuditLogs = async (timestamp: Date) => {
    try {
        const result = await AuditLog.deleteMany({
            timestamp: { $lt: timestamp },
        });

        logger.info('One-time Auditlog Cleaner 🧹 - Cleared audit logs', {
            deletedCount: result.deletedCount,
        })
    }
    catch (error: any) {
        logger.error("Auditlog Cleaner (said) 🧹 - Error during auditlog cleanup", {
            error: error.message,
            stack: error.stack,
        });
    }
}