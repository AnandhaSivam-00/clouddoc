import { Schema, Types } from "mongoose";
import { Permissions } from "../utils/enums/permissions.enum";
import { AuditAction, OperationStatus, ResourceType } from "../utils/enums/audit.enum";
import { category } from "../utils/enums/catagory.enum";
import { privileges } from "../utils/enums/privileges.enum";

export interface UserSchemaType {
  title: string;
  firstName:string;
  lastName:string;
  position:string;
  email: string;
  password: string;
  notifyVia?:"whatsapp" | "sms"
  phoneNo?:string,
  tokenVersion: number;
  role: "user" | "super-admin" | "admin";
  isActive: boolean;
  orgId?: Types.ObjectId,
  category?: categoryType,
  privileges?: privilegesType[],
  lastLoginAt: Date | null;
  twoFactorEnabled?: boolean;
  currentOrgId?: Types.ObjectId;
  currentOrgName?: string;
  twoFactor: {
    enabled: boolean;
    otpHash?: string | null;
    otpExpiresAt?: Date | null;
    otpAttempts: number;
  }
  quickAccessIds: [Types.ObjectId],
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export type categoryType = keyof typeof category
export type privilegesType = keyof typeof privileges

export type PermissionSchemaType = {
  userId: Types.ObjectId,
  resourceId: Types.ObjectId,
  resourceType: "folder" | "file",
  actions: PermissionType[],
  grantedBy: Types.ObjectId,
  updatedBy: Types.ObjectId,
  grantedAt: Date,
  expireAt?: Date | null,
  updatedAt?: Date,
  isInherited?: boolean,
  override?: boolean
}

export type PermissionType = keyof typeof Permissions;

export interface FolderSchemaType {
  name: string,
  parentId: Types.ObjectId | null,
  orgId: Types.ObjectId,
  path: Types.ObjectId[],
  size: number,
  isDeleted: boolean,
  deletedBy: Types.ObjectId | null,
  deletedAt: Date | null,
  deletedByRole: "user" | "admin" | null,
  deletedBatchId: Types.ObjectId | null,
  createdBy: Types.ObjectId,
  updatedBy: Types.ObjectId,
  createdAt?: Date,
  updatedAt?: Date,
}

export type MetadataSchemaType = {
  uploadedBy: Types.ObjectId;
  originalName: string;
  category?: 'finance' | 'tech' | 'hr' | 'others';
  severity?: 'info' | 'standard' | 'high' | 'critical';
  dimensions?: {
    // for images/videos
    width: number;
    height: number;
  };
  virusScanStatus?: "pending" | "clean" | "infected";
}

export interface FileSchemaType {
  folderId: Types.ObjectId;
  name: string;
  orgId: Types.ObjectId;
  fileSize: number;
  fileType: string;
  relativePath?: string;
  mimeType: string;
  encoding?: string;
  storageType: "gridfs" | "cloud";
  gridFsId?: Types.ObjectId;
  bucketName?: string;
  cloudProvider?: "aws" | "gcp" | "azure";
  cloudUrl?: string;
  cloudKey?: string;
  checksum?: string;
  isTemplate: boolean;
  uploadedDate: Date;
  status: "uploading" | "ready" | "failed" | "processing";
  version: number;
  isLatest: boolean;
  isDeleted: boolean;
  deletedBy: Types.ObjectId | null,
  deletedAt: Date | null,
  deletedByRole: "user" | "admin" | null,
  deletedBatchId: Types.ObjectId | null,
  downloadsCount: number;
  expiresAt?: Date;
  metadata: MetadataSchemaType;
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface OrganisationSchemaType {
  name: string;
  logoGridFsId?: Types.ObjectId;
  themeColor?: {
    primaryColor?: string;
    secondaryColor?: string;
  };
  createdBy: Types.ObjectId;
  updatedBy: Types.ObjectId;
  createdAt?: Date;
  updatedAt?: Date;
}
export interface AuditLogSchemaType {
  userId: Types.ObjectId;
  action: AuditAction;
  resourceType: ResourceType;
  resourceId?: Types.ObjectId | null;
  resourceName?: string;
  details: {
    oldValues?: any;
    newValues?: any;
    metadata?: any;
    reason?: string;
    affectedCount?: number;
  };
  ipAddress?: string;
  orgId?: Types.ObjectId,
  userAgent?: string;
  status: OperationStatus;
  errorMessage?: string;
  timestamp: Date;
  createdAt: Date;
}

export interface FileSharingSchemaType {
  fileId: Types.ObjectId,
  fileType: string,
  userId: Types.ObjectId,
  sharedWith: string,
  sharedByName:string,
  fileName: string,
  orgId: Types.ObjectId,
  sharedBy: Types.ObjectId,
  email: string,
  token: string,
  permission: "EDIT" | "VIEW",
  expiresAt: Date,
  createdAt: Date,
  updatedAt: Date
}

export interface PasswordResetTokenType {
  email: string,
  tokenHash: string,
  expiresAt: Date,
  used: boolean
}

export interface PolicyType{
  email:string,
  status:"shared" | "agreed" | "disagree", 
  sharedBy:string,
  orgId:Types.ObjectId,
  fileId:Types.ObjectId,
  fileType:string,
  fileName:string,
  expiresAt: Date,
  token:string,
  createdBy:Types.ObjectId,
  updatedBy:Types.ObjectId
  createdAt?:Date,
  updatedAt?:Date
}
export interface WebPushNotificationSchemaType {
  userId: Types.ObjectId;
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  userAgent?: string;
  createdAt: Date;
  lastUsed?: Date;
}
