import { Types } from "mongoose"

import { AuditAction, OperationStatus, ResourceType } from "../utils/enums/audit.enum"
import { PermissionType } from "../models/types"

export type MailContentType = {
    sender:{
        email:string,
        name?:string
    },
    to: Array<{
        email:string,
        name?:string
    }>,
    subject:string,
    htmlContent:string
    headers?: any
}

export type SMSContentType = {
    sender:string,
    recipient:string,
    content:string,
    type:string,
    tag:string,
    webUrl:URL,
    unicodeEnabled:boolean,
    organisationPrefix:string

}
export type RecipientInfo = {
    userId: string;
    email: string;
    name: string;
    role: 'super-admin' | 'admin' | 'user';
}

export type RecipientInfoRaw = {
    _id: Types.ObjectId;
    email: string;
    firstName: string;
    lastName: string;
    role: 'super-admin' | 'admin' | 'user';
}

export type NotificationMapOutputFormat = {
    plainText: string;
    notifyText: string;
    urlToOpen: string;
}

export type EmailMapOutputFormat = {
    subject: string;
    htmlContent: string;
}

export interface AuditLogCommonParams {
    userId: Types.ObjectId | string;
    action: AuditAction;
    details: any;
    status: OperationStatus;
    ipAddress?: string;
    userAgent?: string;
    errorMessage?: string;
}

export interface AuditLogParamsType extends AuditLogCommonParams {
    resourceId?: Types.ObjectId | null | string;
    resourceType: ResourceType;
    resourceName?: string;
    orgId?: Types.ObjectId;
}

export type BulkAuditLogCommonParamsType = Pick<AuditLogParamsType, 'action' | 'status' | 'ipAddress' | 'userAgent' | 'errorMessage' | 'resourceType' | 'userId'>
export type BulkAuditLogParamsType = Omit<AuditLogParamsType, 'resourceType'>

export type CheckPermissionReturnType = {
  hasAccess: boolean;
  combinedPermissions?: PermissionType[];
  reason?: string;
  resourceName?: string;
}

export type CheckFolderInheritanceReturnType = {
  permissions: PermissionType[];
  isOverrrideStops: boolean;
}

export type CleanupStats = {
    totalFound: number;
    totalDeleted: number;
    errors: number;
    duration: number;
}

export type NotificationData = {
    id: string;
    action: AuditAction;
    resourceType: ResourceType;
    resourceId: string | Types.ObjectId | null;
    resourceName: string | undefined;
    performerName: string;
    message: {
        notifyMessage: string;
        browserMessage: string;
        urlToOpen?: string;
    };
    timestamp: Date;
    status: OperationStatus;
    details?: any;
    // metadata?: {
    //     resourceType: ResourceType;
    //     actions: string[];
    //     expireAt: Date;
    //     override: boolean;
    // };
}

export type WebpushSubscription = {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}
