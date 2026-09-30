import { BasicErrorType } from "../types";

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

export interface HealthStateType {
    status: HealthStatus | null;
    loading: boolean;
    error: BasicErrorType | null | string;
    message: string | null;
}