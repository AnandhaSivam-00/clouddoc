import { Types } from "mongoose";

import { logger } from "../config/logger.config";
import { AuditLog } from "../models/audit-log.model";

import { AuditLogParamsType, BulkAuditLogCommonParamsType, BulkAuditLogParamsType } from "./types";
import { OperationStatus } from "../utils/enums/audit.enum";

// This function is used for the Base Audit log entry
export const createAuditLog = async (params: AuditLogParamsType): Promise<any> => {
    try {
        if (process.env.AUDIT_LOG_ENABLED === 'true') {
            await AuditLog.create({
                userId: new Types.ObjectId(params.userId),
                action: params.action,
                resourceType: params.resourceType,
                resourceId: params.resourceId ? new Types.ObjectId(params.resourceId) : null,
                ...(params.resourceName && { resourceName: params.resourceName }),
                ...(params.ipAddress && { ipAddress: params.ipAddress }),
                ...(params.userAgent && { userAgent: params.userAgent }),
                details: params.details,
                orgId: params.details.orgId,
                status: params.status,
                ...(params.errorMessage && { errorMessage: params.errorMessage }),
                timestamp: new Date()
            });
            logger.info(`Audit log created: ${params.action} by user ${params.userId}`);
        }
        else {
            logger.info(`Audit log skipped due to .env settings: ${params.action} by user ${params.userId}`);
        }
    }
    catch (error: any) {
        logger.error(`Failed to create audit log: ${error.message}`, { params, error: error.stack });
    }
}

// This function is used to log the bulk operations like the file and folder uploads
export const createBulkAuditLog = async (
    paramsArray: BulkAuditLogParamsType[], 
    commonParams: BulkAuditLogCommonParamsType
): Promise<any> => {
    try {
        const logEntries = paramsArray.map((items) => ({
            userId: new Types.ObjectId(commonParams.userId),
            action: commonParams.action,
            resourceType: commonParams.resourceType,
            resourceId: items.resourceId ? new Types.ObjectId(items.resourceId) : null,
            resourceName: items.resourceName,
            details: items.details || {},
            ipAddress: commonParams.ipAddress,
            userAgent: commonParams.userAgent,
            orgId: items.orgId,
            status: commonParams.status || OperationStatus.SUCCESS,
            ...(commonParams.errorMessage && { errorMessage: commonParams.errorMessage }),
            timestamp: new Date()
        }))

        if (process.env.AUDIT_LOG_ENABLED === 'true') {
            // logger.debug(`AUDIT_INSERT_PAYLOAD: ${JSON.stringify(logEntries, null, 2)}`);

            await AuditLog.insertMany(logEntries);
            logger.info(`Bulk audit log created: ${logEntries.length} entries`);
        }
        else {
            logger.info(`Audit log skipped due to .env settings`);
        }
    }
    catch (error: any) {
        logger.error(`Failed to create bulk audit log: ${error.message}`, { count: paramsArray.length, error: error.stack });
    }
}