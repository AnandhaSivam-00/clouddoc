import { Types } from "mongoose";

import { PermissionType } from "../models/types";
import { AuditAction } from "./enums/audit.enum";

export type ApiSuccessReturnType = {
    success: true;
    data: any;
    message: string;
    error: null;
}

export type ApiErrorReturnType = {
    success: false;
    data: null;
    message: string;
    error: {
        title: string;
        status: number;
  	    details?: string;
  	    instance: string;
    }
}

export type DecodedTokenType = {
    userId: Types.ObjectId;
    role: "super-admin" | "user";
    name: string;
    tokenVersion: number;
    iat: number;
    exp: number;
    orgId?: Types.ObjectId;
    currentOrgId?: Types.ObjectId;
}

// Extending the Express Request Type to add a request id
declare global {
  namespace Express {
    interface Request {
      id: string;
    }
  }
}

export type NotificationRule = {
  role: "super-admin" | "admin" | "user",
  actions: AuditAction[],
  conditions: {
    performedByRole: ("super-admin" | "admin" | "user")[],
    checkResourceOwnership?: boolean
  }
}

export type NotificationSendRules = {
  medium: 'email' | 'in-browser-message';
  actions: AuditAction[];
}

export type OrganisationBody = {
  name: string;
  themeColor: {
    primaryColor: string;
    secondaryColor: string;
  };
};

export interface PermissionCacheEntry {
  userId: string;
  resourceId: string;
  resourceType: 'folder' | 'file';
  permissions: PermissionType[];
  override: boolean;
  timestamp: number;
  version: number;
}

export interface CapabilityType {
  id: string;
  name: string;
  description: string;
  category: 'folder' | 'file' | 'admin';
}
