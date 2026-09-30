import axios from "axios";
import { Request, Response } from "express";
import mongoose from "mongoose";
import os from "os";
import fs from "fs";
import path from "path";
import archiver from "archiver";

import { getWebsocket } from "../config/websocket.config";
import { logger } from "../config/logger.config";
import { getGridFsBucket } from "../config/connectDB";

import { AuditLog } from "../models/audit-log.model";

import { mountScheduledAuditClean } from "../services/systemhealths/audit-log-cleanup.service";

import { ApiSuccessReturnType, ApiErrorReturnType } from "../utils/types";
import { ServiceHealth, HealthStatus } from "./types";

import { InternalServerError, NotFoundError } from "../utils/errors"
import { formatBytes, successResponse } from "../utils";

// Check MongoDB connection health
const checkDatabaseHealth = async (): Promise<ServiceHealth> => {
    const startTime = Date.now();

    try {
        const state = mongoose.connection.readyState;
        const stateMap: Record<number, string> = {
            0: "disconnected",
            1: "connected",
            2: "connecting",
            3: "disconnecting",
        };

        if (state !== 1) {
            return {
                status: "down",
                message: `Database is ${stateMap[state] || "unknown"}`,
                responseTime: Date.now() - startTime,
                details: {
                    readyState: state,
                    host: mongoose.connection.host,
                    name: mongoose.connection.name,
                },
            };
        }

        // Perform a simple ping operation
        await mongoose.connection.db?.admin().ping();

        const dbStats = await mongoose.connection.db?.stats();

        return {
            status: "up",
            message: "Database connection is healthy",
            responseTime: Date.now() - startTime,
            details: {
                host: mongoose.connection.host,
                name: mongoose.connection.name,
                collections: dbStats?.collections || 0,
                dataSize: formatBytes(dbStats?.dataSize || 0),
                indexSize: formatBytes(dbStats?.indexSize || 0),
            },
        };
    }
    catch (error: any) {
        logger.error("Database health check failed", { error: error.message });
        return {
            status: "down",
            message: `Database health check failed: ${error.message}`,
            responseTime: Date.now() - startTime,
        };
    }
};

// Check GridFS health
const checkGridFSHealth = async (): Promise<ServiceHealth> => {
    const startTime = Date.now();

    try {
        const uploadsBucket = getGridFsBucket("uploads");
        const logosBucket = getGridFsBucket("organisationLogos");

        if (!uploadsBucket || !logosBucket) {
            return {
                status: "down",
                message: "GridFS buckets not initialized",
                responseTime: Date.now() - startTime,
            };
        }

        // Try to list files to verify bucket accessibility
        const files = await uploadsBucket.find({}).limit(1).toArray();

        return {
            status: "up",
            message: "GridFS is healthy",
            responseTime: Date.now() - startTime,
            details: {
                buckets: ["uploads", "organisationLogos"],
                accessible: true,
            },
        };
    }
    catch (error: any) {
        return {
            status: "down",
            message: `GridFS health check failed: ${error.message}`,
            responseTime: Date.now() - startTime,
        };
    }
};

// Check WebSocket health
const checkWebSocketHealth = async (): Promise<ServiceHealth> => {
    const startTime = Date.now();

    try {
        const websocket = getWebsocket();

        if (!websocket) {
            return {
                status: "down",
                message: "WebSocket server not initialized",
                responseTime: Date.now() - startTime,
            };
        }

        const sockets = await websocket.fetchSockets();
        const connectedClients = sockets.length;

        return {
            status: "up",
            message: "WebSocket server is healthy",
            responseTime: Date.now() - startTime,
            details: {
                connectedClients,
                engine: websocket.engine ? "initialized" : "not initialized",
            },
        };
    }
    catch (error: any) {
        return {
            status: "degraded",
            message: `WebSocket check failed: ${error.message}`,
            responseTime: Date.now() - startTime,
        };
    }
};

// Check Server platform health
const checkServerHealth = async (): Promise<ServiceHealth> => {
    const startTime = Date.now();

    try {
        // Attempt to get IMDSv2 token
        const tokenResponse = await axios.put(
            'http://169.254.169.254/latest/api/token',
            {},
            {
                headers: { 'X-aws-ec2-metadata-token-ttl-seconds': '21600' },
                timeout: 2000
            }
        );
        const token = tokenResponse.data;

        // Sample output:
        // {
        //     "accountId" : "<>",
        //     "architecture" : "x86_64",
        //     "availabilityZone" : "eu-north-1b",
        //     "billingProducts" : null,
        //     "devpayProductCodes" : null,
        //     "marketplaceProductCodes" : null,
        //     "imageId" : "ami-<>",
        //     "instanceId" : "i-<>",
        //     "instanceType" : "t3.small",
        //     "kernelId" : null,
        //     "pendingTime" : "2026-04-03T06:22:46Z",
        //     "privateIp" : "<>",
        //     "ramdiskId" : null,
        //     "region" : "eu-north-1",
        //     "version" : "2017-09-30"
        // }

        // Use token to get metadata
        const metadataResponse = await axios.get(
            'http://169.254.169.254/latest/dynamic/instance-identity/document',
            {
                headers: { 'X-aws-ec2-metadata-token': token },
                timeout: 2000
            }
        );

        const data = metadataResponse.data;

        const serverDetails = {
            instanceId: data.instanceId || "unknown",
            region: data.region || "unknown",
            availabilityZone: data.availabilityZone || "unknown",
            instanceType: data.instanceType || "unknown"
        };

        // Check if essential environment variables are set
        const essentialEnvVars = [
            "MONGODB_URI",
            "JWT_ACCESS_TOKEN_SECRET",
            "JWT_REFRESH_TOKEN_SECRET",
            "FRONTEND_BASE_URL",
        ];

        const missingVars = essentialEnvVars.filter((varName) => !process.env[varName]);

        if (missingVars.length > 0) {
            return {
                status: "degraded",
                message: `Missing essential environment variables: ${missingVars.join(", ")}`,
                responseTime: Date.now() - startTime,
                details: serverDetails,
            };
        }

        return {
            status: "up",
            message: "Server platform is healthy",
            responseTime: Date.now() - startTime,
            details: serverDetails,
        };
    }
    catch (error: any) {
        return {
            status: "down",
            message: "Not running on Server platform (or IMDSv2 unreachable)",
            responseTime: Date.now() - startTime,
            details: {
                environment: "local or external",
                error: error.message
            },
        };
    }
};

const getFirstAuditLog = async (): Promise<Date | null> => {
    try {
        const firstlogTimestamp = await AuditLog.findOne({})
            .sort({ timestamp: 1 })
            .limit(1)
            .select('timestamp')
            .lean();

        return firstlogTimestamp ? firstlogTimestamp.timestamp : null;
    }
    catch (error: any) {
        return null
    }
}


// Health check controller
export const getSystemHealthStats = async (
    req: Request,
    res: Response<ApiSuccessReturnType | ApiErrorReturnType>
): Promise<any> => {
    const requestStartTime = Date.now();

    try {
        // logger.info("Health check initiated", { requestId: req.id });

        const [database, gridfs, websocket, server, auditlogTimestamp] = await Promise.all([
            checkDatabaseHealth(),
            checkGridFSHealth(),
            checkWebSocketHealth(),
            checkServerHealth(),
            getFirstAuditLog()
        ]);

        // Calculate overall system status
        const services = { database, gridfs, websocket, server };
        const serviceStatuses = Object.values(services).map((s) => s.status);

        let overallStatus: "healthy" | "degraded" | "unhealthy";
        if (serviceStatuses.every((s) => s === "up")) {
            overallStatus = "healthy";
        }
        else if (serviceStatuses.some((s) => s === "down")) {
            overallStatus = "unhealthy";
        }
        else {
            overallStatus = "degraded";
        }

        // System information
        const totalMem = os.totalmem();
        const freeMem = os.freemem();
        const usedMem = totalMem - freeMem;
        const now = Date.now();

        const healthStatus: HealthStatus = {
            status: overallStatus,
            timestamp: new Date().toISOString(),
            uptime: Math.floor(process.uptime()),
            environment: process.env.NODE_ENV || "dev",
            version: process.env.npm_package_version || "1.0.0",
            services,
            system: {
                platform: `${os.platform()} ${os.release()}`,
                nodeVersion: process.version,
                memory: {
                    total: formatBytes(totalMem),
                    free: formatBytes(freeMem),
                    used: formatBytes(usedMem),
                    usagePercentage: Math.round((usedMem / totalMem) * 100),
                },
                cpu: {
                    cores: os.cpus().length,
                    model: os.cpus()[0]?.model || "unknown",
                    loadAverage: os.loadavg(),
                },
            },
            responseTime: now - requestStartTime,
            lastAuditLog: auditlogTimestamp || null
        };

        const statusCode = overallStatus === "healthy" ? 200 : overallStatus === "degraded" ? 200 : 503;

        // logger.info("Health check completed", {
        //     requestId: req.id,
        //     status: overallStatus,
        //     responseTime: healthStatus.responseTime,
        // });

        let auditCleanupScheduled = false;

        // Mounting the audit log cleaner at 2 AM
        if (auditlogTimestamp !== null) {
            const daysSinceLastAuditLog = Math.floor((now - auditlogTimestamp.getTime()) / (1000 * 60 * 60 * 24));
            const retentionDays = parseInt(process.env.AUDIT_LOG_RETENTION_DAYS || '30', 10);

            if (daysSinceLastAuditLog > retentionDays && !auditCleanupScheduled) {
                // Cutoff: delete everything older than (now - retentionDays)
                const cutoffDate = new Date(now);
                cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
                mountScheduledAuditClean(cutoffDate, auditCleanupScheduled);
                auditCleanupScheduled = true;
            }
        }

        return successResponse(statusCode, healthStatus, `System is ${overallStatus}`, res);
    }
    catch (error: any) {
        logger.error("Health check failed", {
            requestId: req.id,
            error: error.message,
            stack: error.stack,
        });

        throw new InternalServerError(
            req.originalUrl,
            error,
            error.message || 'System health check failed... Please immediatly contact the respective developer to resolve the issue'
        );
    }
};


// Export system logs as zip
export const exportSystemLogs = async (
    req: Request,
    res: Response
): Promise<void> => {
    try {
        const logsDir = path.join(__dirname, '../../logs');

        if (!fs.existsSync(logsDir)) {
            throw new NotFoundError(req.originalUrl, null, "Logs directory not found")
        }

        const archive = archiver('zip', { zlib: { level: 9 } });

        // Set headers for download
        res.attachment('system-logs.zip');
        res.setHeader('Content-Type', 'application/zip');

        // Pipe archive data to the response
        archive.pipe(res);

        // Append files from logs directory
        const files = fs.readdirSync(logsDir);
        files.forEach(file => {
            if (file.endsWith('.log')) {
                archive.file(path.join(logsDir, file), { name: file });
            }
        });

        await archive.finalize();

        logger.info("System logs exported successfully", {
            requestId: (req as any).id,
            user: (req as any).user?.email
        });

    }
    catch (error: any) {
        logger.error("Failed to export system logs", {
            error: error.message,
            stack: error.stack
        });

        if (!res.headersSent) {
            throw new InternalServerError(req.originalUrl, error, 'Failed to export logs');
        }
    }
};