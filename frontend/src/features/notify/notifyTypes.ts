import { BasicErrorType } from "../types";

export interface NotificationUser {
    name: string;
    email: string;
    role: string;
}

export interface NotificationItem {
    id: string;
    action: string;
    resourceType: string;
    resourceId: string;
    resourceName: string;
    performerName: string;
    timestamp: string;
    status: string;
    message?: {
        notifyMessage: string;
        browserMessage: string;
    };
    metadata?: {
        resourceType: string;
        actions: string[];
        expireAt: string;
        override: boolean;
    }
}

export interface NotificationState {
    notifications: NotificationItem[];
    newNotifications: NotificationItem[];
    loading: boolean;
    error: BasicErrorType | null;
    hasMore: boolean;
    page: number;
    limit: number;
    totalMessages: number;
    message: string | null;
}

export interface GetNotificationsResponse {
    notifications: NotificationItem[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasNext: boolean;
        hasPrev: boolean;
    };
}