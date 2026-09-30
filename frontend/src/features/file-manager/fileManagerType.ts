import { BasicResponseType } from "../types";

export interface FolderItem {
  _id: string;
  name: string;
  parentId: string | null;
  path: string[];
  size: number;
  createdAt: string;
  updatedAt: string;
  isDeleted: boolean;

  createdBy?: UserRef;
  updatedBy?: UserRef;
}

export interface FileItem {
  _id: string;
  name: string;
  fileSize: number;
  fileType: string;
  mimeType: string;
  folderId: string | null;
  uploadedDate: string;
  isDeleted: boolean;
  isLatest: boolean;
  isTemplate?: boolean;
  metadata: {
    originalName: string;
    uploadedBy: string;
    category?: string;
    severity?: string;
  };
  createdBy?: UserRef;
updatedBy?: UserRef;
}

export interface UserRef {
  _id: string;
  name: string;
  email: string;
  role: string;
  orgName?: string;
}


export interface BreadcrumbItem {
  id: string;
  name: string;
}

export interface FileManagerState {
  currentFolderId: string | null;
  currentOrgId: string | null;
  rootFolderId: string | null;

  folderCache: {
    [folderId: string]: {
      folders: FolderItem[];
      files: FileItem[];
    };

  };
  myResources: {
  folders: FolderItem[];
  files: FileItem[];
} | null;

myResourcesLoading: boolean;

  organisations: any[];
  breadcrumb: BreadcrumbItem[];
  loading: boolean;
  uploadLoading: boolean;
  error: string | null;
  message: string | null;
  selectedFiles: string[];
  moveFileTargetFolders: any[];
  moveFolderTargetFolders: any[];
}

export type ApiResponse<T> = BasicResponseType & {
  data: T | null;
};

export type MoveTargetFolder = {
  _id: string;
  name: string;
  parentId: string | null;
  level: number;
  displayPath: string;
};

export type UploadFilesResponse = {
  filesUploaded: number;
  rootFolder: {
    id: string;
    name: string;
  };
  uploadedFolder: {
    id: string;
    name: string;
    parentId: string | null;
  };
  files: {
    id: string;
    fileName: string;
    fileSize: number;
    folderId: string;
  }[];
};
