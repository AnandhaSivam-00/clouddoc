// sharedWithMeTypes.ts

import { Shared } from "react-redux";

export interface SharedFilePermissions {
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canShare: boolean;
  canManage: boolean;
  canMove: boolean;
  canDownload: boolean;
}

export interface SharedFolderPermissions {
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canManage: boolean;
  canMove: boolean;
  canDownload: boolean;
}

export interface SharedUser {
  _id: string;
  firstName: string;
  lastName: string;
  email?: string;
  role?: string;
  orgName?: string;
}

export interface SharedFolderItem {
  _id: string;
  name: string;
  createdAt: string;
  createdBy?: SharedUser;
  updatedAt?: string;
  updatedBy?: SharedUser;
  path: string[];
  size?: number;
  sharedBy: SharedUser; // Who shared this folder
  sharedAt?: string; // When it was shared
  inherited?: boolean; // Whether permission is inherited from parent
  expiredAt: string | null; // When the share expires (if applicable)
  permissions: SharedFolderPermissions;
}

export interface SharedFileItem {
  _id: string;
  name: string;
  fileType: string;
  fileSize: number;
  uploadedDate: string;
  createdBy?: SharedUser;
  updatedAt?: string;
  updatedBy?: SharedUser;
  mimeType?: string;
  metadata?: {
    category?: string;
    severity?: string;
  };
  sharedBy: SharedUser; // Who shared this file
  sharedAt?: string; // When it was shared
  inherited?: boolean; // Whether permission is inherited from parent
  expiredAt: string | null; // When the share expires (if applicable)
  permissions: SharedFilePermissions;
}

export type SharedResourceType =
  | { type: 'file'; data: any }
  | { type: 'folder'; data: any };

export interface ResourcePermissions {
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canShare?: boolean;
  canDownload?: boolean;
}

export interface SharedResourcesResponse {
  folders: SharedFolderItem[];
  files: SharedFileItem[];
}

export interface SharedFolderContentsResponse {
  folderId: string;
  folders: SharedFolderItem[];
  files: SharedFileItem[];
}

export interface GrantedByUser {
  _id: string;
  name: string;
  email: string;
}

export interface ResourceMetadata {
  category?: 'finance' | 'tech' | 'hr' | 'others';
  severity?: 'info' | 'standard' | 'high' | 'critical';
  originalName?: string;
  uploadedBy?: string;
}

export type SharedResourceAction = 
  | 'FILE_VIEW'
  | 'FILE_EDIT'
  | 'FILE_DELETE'
  | 'FILE_OPEN'
  | 'FILE_DOWNLOAD'
  | 'FILE_SHARE'
  | 'FOLDER_VIEW'
  | 'FOLDER_EDIT'
  | 'FOLDER_OPEN'
  | 'FOLDER_CREATE'
  | 'FOLDER_DELETE';

export interface PermissionFilter {
  requiredActions?: SharedResourceAction[];
  excludeExpired?: boolean;
  resourceType?: 'folder' | 'file' | 'all';
}