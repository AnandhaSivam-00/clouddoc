import { Socket } from "socket.io";
import { AuditLogParamsType } from "../services/types";

export type NotificationEventPayload = {
    recipients: string[];
    message: string;
    metadata?: any;
}

interface IncludeTimestamp extends AuditLogParamsType {
    timestamp: Date;
}

export type AuditCreatedEventPayload = Omit<IncludeTimestamp, 'ipAddress' | 'userAgent'>;

export interface AuthenticatedSocket extends Socket {
    userId?: string;
    role?: string;
}