import { createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "../../services/api";
import { ApiResponse, UploadFilesResponse } from "../file-manager/fileManagerType";
import { SharedFileItem, SharedFolderItem } from "./sharedWithMeTypes";
import {
  addUploadJob,
  updateUploadProgress,
  completeUploadJob,
  failUploadJob,
} from '../upload-manager/uploadManagerSlice';

/**
 * Represents permission capabilities returned by backend
 */
export interface ResourcePermissions {
  canView: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canShare?: boolean;
  canDownload?: boolean;
}

/**
 * 🟢 GET SHARED RESOURCES (Root)
 * Returns all resources shared with current user at root level
 * 
 * Expected backend response:
 * {
 *   folders: [{ _id, name, createdAt, createdBy, permissions }],
 *   files: [{ _id, name, fileType, fileSize, metadata, permissions }]
 * }
 */
export const getSharedResourcesWithMe = createAsyncThunk<
  ApiResponse<{
    folders: (SharedFolderItem & { permissions: ResourcePermissions })[];
    files: (SharedFileItem & { permissions: ResourcePermissions })[];
  }>,
  void,
  { rejectValue: string }
>(
  "sharedWithMe/getSharedResourcesWithMe",
  async (_, { rejectWithValue }) => {
    try {
      const response = await api.get("/folder/shared-with-me");

      // 🔍 Validate response structure
      if (!response.data?.data) {
        throw new Error("Invalid response structure from backend");
      }

      return response.data;
    } catch (error: any) {
      console.error("Failed to fetch shared resources:", error);
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to fetch shared resources"
      );
    }
  }
);

/**
 * 🟢 GET SHARED FOLDER CONTENTS
 * Returns contents (child folders & files) of a specific shared folder
 * 
 * Only shows resources the user has permission to access
 * 
 * Expected backend response:
 * {
 *   folderId: "string",
 *   folders: [{ _id, name, createdAt, createdBy, permissions }],
 *   files: [{ _id, name, fileType, fileSize, metadata, permissions }]
 * }
 */
export const getSharedFolderContents = createAsyncThunk<
  ApiResponse<{
    folderId: string;
    folders: (SharedFolderItem & { permissions: ResourcePermissions })[];
    files: (SharedFileItem & { permissions: ResourcePermissions })[];
  }>,
  { folderId: string },
  { rejectValue: string }
>(
  "sharedWithMe/getSharedFolderContents",
  async ({ folderId }, { rejectWithValue }) => {
    try {
      // Validate folderId
      if (!folderId || typeof folderId !== "string") {
        throw new Error("Invalid folder ID");
      }

      const response = await api.get(`/folder/shared-with-me/${folderId}`);

      // 🔍 Validate response structure
      if (!response.data?.data) {
        throw new Error("Invalid response structure from backend");
      }

      return response.data;
    } catch (error: any) {
      console.error("Failed to fetch folder contents:", error);
      return rejectWithValue(
        error.response?.data?.message ||
          error.message ||
          "Failed to fetch folder contents"
      );
    }
  }
);


export const getSharedBreadcrumb = createAsyncThunk<
  ApiResponse<{ breadcrumb: { id: string; name: string }[] }>,
  { folderId: string },
  { rejectValue: string }
>(
  "sharedWithMe/getSharedBreadcrumb",
  async ({ folderId }, { rejectWithValue }) => {
    try {
      const response = await api.get(`/folder/${folderId}/breadcrumbs`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);


export const sharedUploadFiles = createAsyncThunk<
  ApiResponse<UploadFilesResponse>,
  { files: File[]; folderId?: string; isFolder?: boolean },
  { rejectValue: string }
>(
  'sharedWithMe/uploadFiles',
  async ({ files, folderId, isFolder }, { rejectWithValue, dispatch }) => {
    const jobId = generateJobId();
    const totalSize = files.reduce((sum, f) => sum + f.size, 0);
    const displayName = getJobDisplayName(files, isFolder ?? false);

    dispatch(addUploadJob({
      id: jobId,
      fileName: displayName,
      totalSize,
      retryData: {
        files,
        folderId: folderId ?? null,
        isFolder: isFolder ?? false,
        orgId: null, // shared uploads don't have orgId
      },
    }));

    return new Promise<ApiResponse<UploadFilesResponse>>((resolve, reject) => {
      try {
        const formData = new FormData();

        files.forEach((file) => {
          const filename =
            isFolder && file.webkitRelativePath
              ? file.webkitRelativePath
              : file.name;
          formData.append('files', file, filename);
        });

        if (isFolder) {
          formData.append('isFolder', 'true');
        }

        const endpoint = folderId ? `/file/upload/${folderId}` : `/file/upload`;
        const baseURL = (api.defaults.baseURL ?? '').replace(/\/$/, '');
        const url = `${baseURL}${endpoint}`;

        const xhr = new XMLHttpRequest();
        xhr.open('POST', url, true);
        xhr.withCredentials = true;

        let lastLoaded = 0;
        let lastTime = Date.now();

        xhr.upload.onprogress = (event) => {
          if (!event.lengthComputable) return;

          const now = Date.now();
          const elapsed = (now - lastTime) / 1000;
          const loadedDiff = event.loaded - lastLoaded;
          const speed = elapsed > 0 ? loadedDiff / elapsed : 0;

          lastLoaded = event.loaded;
          lastTime = now;

          const progress = Math.round((event.loaded / event.total) * 100);

          dispatch(updateUploadProgress({
            id: jobId,
            uploadedSize: event.loaded,
            progress,
            speed,
          }));
        };

        xhr.onload = () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            try {
              const data: ApiResponse<UploadFilesResponse> = JSON.parse(xhr.responseText);
              dispatch(completeUploadJob({ id: jobId }));
              resolve(data);
            } catch {
              dispatch(failUploadJob({ id: jobId, error: 'Invalid server response' }));
              reject(rejectWithValue('Invalid server response'));
            }
          } else {
            let errorMessage = 'Upload failed';
            try {
              const errData = JSON.parse(xhr.responseText);
              errorMessage = errData?.message || errorMessage;
            } catch {}
            dispatch(failUploadJob({ id: jobId, error: errorMessage }));
            reject(rejectWithValue(errorMessage));
          }
        };

        xhr.onerror = () => {
          const msg = 'Network error — upload failed';
          dispatch(failUploadJob({ id: jobId, error: msg }));
          reject(rejectWithValue(msg));
        };

        xhr.ontimeout = () => {
          const msg = 'Upload timed out';
          dispatch(failUploadJob({ id: jobId, error: msg }));
          reject(rejectWithValue(msg));
        };

        xhr.onabort = () => {
          const msg = 'Upload cancelled';
          dispatch(failUploadJob({ id: jobId, error: msg }));
          reject(rejectWithValue(msg));
        };

        xhr.timeout = 10 * 60 * 1000;
        xhr.send(formData);

      } catch (error: any) {
        dispatch(failUploadJob({ id: jobId, error: error.message || 'Upload failed' }));
        reject(rejectWithValue(error.message || 'Upload failed'));
      }
    });
  }
);


export const sharedDownloadFolder = createAsyncThunk<
  void,
  { folderId: string; folderName: string },
  { rejectValue: string }
>(
  "sharedWithMe/downloadFolder",
  async ({ folderId, folderName }, { rejectWithValue }) => {
    try {
      const response = await api.get(
        `/folder/download/${folderId}`,
        {
          responseType: "blob",
        }
      );

      const blob = new Blob([response.data], {
        type: "application/zip",
      });

      const url = window.URL.createObjectURL(blob);

      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", `${folderName}.zip`);

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || "Failed to download folder"
      );
    }
  }
);

export const sharedDownloadFile = createAsyncThunk<
  void,
  { fileId: string; fileName: string },
  { rejectValue: string }
>("sharedWithMe/downloadFile", async ({ fileId, fileName }, { rejectWithValue }) => {
  try {
    const response = await api.get(`/file/download/${fileId}`, {
      responseType: "blob",
    });

    const blob = new Blob([response.data]);
    const url = window.URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = url;
    link.setAttribute("download", fileName);

    document.body.appendChild(link);
    link.click();
    link.remove();

    window.URL.revokeObjectURL(url);
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || "Failed to download file"
    );
  }
});


const generateJobId = () => `upload_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

const getJobDisplayName = (files: File[], isFolder: boolean): string => {
  if (isFolder) {
    const firstPath = files[0]?.webkitRelativePath;
    if (firstPath) return firstPath.split('/')[0];
  }
  if (files.length === 1) return files[0].name;
  return `${files[0].name} + ${files.length - 1} more`;
};

