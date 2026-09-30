import { BasicResponseType } from "../types";

export interface ArchivedByUser {
  _id: string;
  firstName: string;
  lastName: string;
  email: string;
  role: string;
}

export interface ArchivedFolder {
  _id: string;
  name: string;
  orgId: string;
  parentId: string | null;
  size: number;
  isDeleted: boolean;
  deletedBy: ArchivedByUser | null;
  deletedAt: string | null;
  deletedByRole: "user" | "admin" | null;
  deletedBatchId: string | null;
  createdBy: ArchivedByUser | null;
  updatedBy: ArchivedByUser | null;
  createdAt: string;
  updatedAt: string;
  resourceType: "folder";
  organisation?: { _id: string; name: string };
  deletedContains: {
    subFolders: number;
    files: number;
  };
}

export interface ArchivedFile {
  _id: string;
  name: string;
  orgId: string;
  folderId: string | null;
  fileSize: number;
  fileType: string;
  mimeType: string;
  isDeleted: boolean;
  deletedBy: ArchivedByUser | null;
  deletedAt: string | null;
  deletedByRole: "user" | "admin" | null;
  deletedBatchId: string | null;
  metadata: {
    originalName: string;
    uploadedBy: string;
    category?: string;
    severity?: string;
  };
  createdBy: ArchivedByUser | null;
  updatedBy: ArchivedByUser | null;
  createdAt: string;
  updatedAt: string;
  resourceType: "file";
  organisation?: { _id: string; name: string };
}

export interface ArchivePagination {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ArchiveState {
  folders: ArchivedFolder[];
  files: ArchivedFile[];
  pagination: ArchivePagination | null;
  loading: boolean;
  restoring: string | null; // id of item being restored
  deleting: string | null;
  error: string | null;
  message: string | null;
}

export type GetArchivedResourcesResponse = BasicResponseType & {
  data: {
    folders: ArchivedFolder[];
    files: ArchivedFile[];
    pagination: ArchivePagination;
  } | null;
};

export type RestoreFolderResponse = BasicResponseType & {
  data: {
    folders: { id: string; name: string; parentId: string | null }[];
    files: { id: string; name: string }[];
  } | null;
};

export type RestoreFileResponse = BasicResponseType & {
  data: {
    file: { id: string; name: string; folderId: string };
  } | null;
};