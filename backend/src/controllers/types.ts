import { Types } from "mongoose";

import { PermissionSchemaType } from "../models/types";

import { AuditAction, OperationStatus, ResourceType } from "../utils/enums/audit.enum";
import { Permissions } from "../utils/enums/permissions.enum"
import { ResourceInfo } from "../middleware/types";

export type AccessGrantParams = Omit<PermissionSchemaType, 'grantedBy' | 'grantedAt' | 'updatedAt' | 'isInherited'>;

type OnlyFolderKeys = Extract<keyof typeof Permissions, `FOLDER_${string}`>
export type FolderPermissionsType = typeof Permissions[OnlyFolderKeys]

export interface BulkGrantParams {
    grants: Array<{
        userId: string;
        resourceId: string;
        resourceType: "file" | "folder";
        actions: string[];
        expireAt?: string;
        override?: boolean;
    }>;
}

export interface CreateAuditLogParams {
    userId: Types.ObjectId | string;
    action: AuditAction;
    resourceType: ResourceType;
    resourceId?: Types.ObjectId | string;
    resourceName?: string;
    details?: any;
    ipAddress?: string;
    userAgent?: string;
    status?: OperationStatus;
    errorMessage?: string;
}

export interface AuditLogQueryParams {
    userId?: string;
    action?: AuditAction | AuditAction[];
    resourceType?: ResourceType | ResourceType[];
    resourceId?: string;
    status?: OperationStatus;
    startDate?: Date;
    endDate?: Date;
    orgId?:string;
    limit?: number;
    page?: number;
    role?:"admin"|"user";
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
}

export interface AuditLogResponse {
    _id: string;
    user: {
        id: string;
        name: string;
        email: string;
    };
    action: AuditAction;
    resourceType: ResourceType;
    resourceId?: string;
    resourceName?: string;
    details: any;
    ipAddress?: string;
    userAgent?: string;
    status: OperationStatus;
    errorMessage?: string;
    timestamp: Date;
}

export interface HealthStatus {
    status: "healthy" | "degraded" | "unhealthy";
    timestamp: string;
    uptime: number;
    environment: string;
    version: string;
    services: {
        database: ServiceHealth;
        gridfs: ServiceHealth;
        websocket: ServiceHealth;
        server: ServiceHealth;
    };
    system: {
        platform: string;
        nodeVersion: string;
        memory: {
            total: string;
            free: string;
            used: string;
            usagePercentage: number;
        };
        cpu: {
            cores: number;
            model: string;
            loadAverage: number[];
        };
    };
    responseTime: number;
    lastAuditLog: Date | null;
}

export interface ServiceHealth {
    status: "up" | "down" | "degraded";
    message: string;
    responseTime?: number;
    details?: any;
}

export type MetadataType = ResourceInfo & { totalPermissionsCount?: number }

export interface EmailLogParams {
    limit?: number | undefined,
    offset?: number | undefined,
    startDate?: string | undefined,
    endDate?: string | undefined,
    days?: number | undefined,
    email?: string | undefined,
    event?: "error" | "bounces" | "hardBounces" | "softBounces" | "delivered" | "spam" | "requests" | "opened" | "clicks" | "invalid" | "deferred" | "blocked" | "unsubscribed" | "loadedByProxy" | undefined,
    tags?: string | undefined,
    messageId?: string | undefined,
    templateId?: number | undefined,
    sort?: "asc" | "desc" | undefined
}