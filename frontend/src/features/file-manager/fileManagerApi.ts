import { createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "../../services/api";
import { ApiResponse, FileItem, FolderItem, MoveTargetFolder, UploadFilesResponse } from "./fileManagerType";
import { BasicResponseType } from "../types";
import {
  addUploadJob,
  updateUploadProgress,
  completeUploadJob,
  failUploadJob,
} from '../upload-manager/uploadManagerSlice';

// Get Root Folder Contents
export const getRootContents = createAsyncThunk<
  ApiResponse<{
    folder: { id: string; name: string };
    folders: FolderItem[];
    files: FileItem[];
  }>,
  { orgId?: string | null },   // 👈 accept orgId
  { rejectValue: string }
>(
  "fileManager/getRootContents",
  async ({ orgId }, { rejectWithValue }) => {
    try {
      const response = await api.get("/folder/root", {
        params: orgId ? { orgId } : {},  // 👈 send only if exists
      });

      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);


// Get Folder Details and Contents
// Get Folder Details and Contents - UPDATED
export const getFolderContents = createAsyncThunk<
  ApiResponse<{
    folder: FolderItem;
    childFolders: FolderItem[];
    files: FileItem[];
  }>,
  { folderId: string },
  { rejectValue: string }
>(
  "fileManager/getFolderContents",
  async ({ folderId }, { rejectWithValue }) => {
    try {
      const response = await api.get(`/folder/${folderId}`);

      // ✅ return backend response AS-IS
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

// Get Folder Breadcrumbs
export const getBreadcrumb = createAsyncThunk<
  ApiResponse<{ breadcrumb: Array<{ id: string; name: string }> }>,
  { folderId: string },
  { rejectValue: string }
>(
  "fileManager/getBreadcrumb",
  async ({ folderId }, { rejectWithValue }) => {
    try {
      const response = await api.get(`/folder/${folderId}/breadcrumbs`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.message
      );
    }
  }
);

// Create Folder
export const createFolder = createAsyncThunk<
  ApiResponse<{ _id: string; name: string; parentId: string | null }>,
  { folderName: string; parentId?: string | null; orgId?: string | null },
  { rejectValue: string }
>("fileManager/createFolder", async ({ folderName, parentId, orgId }, { rejectWithValue }) => {
  try {
    // Route: POST /folder/:folderId with folderName in body
    const endpoint = parentId ? `/folder/${parentId}` : `/folder`;
    const response = await api.post(endpoint, {
      folderName,
    }, {
      params: orgId ? { orgId } : {},
    });
    return response.data;
  } catch (error: any) {
    return rejectWithValue(
      error.message || "Failed to create folder"
    );
  }
});

// Rename Folder
export const renameFolder = createAsyncThunk<
  ApiResponse<{ _id: string; name: string }>,
  { folderId: string; newName: string },
  { rejectValue: string }
>(
  "fileManager/renameFolder",
  async ({ folderId, newName }, { rejectWithValue }) => {
    try {
      // Route: PATCH /folder/:folderId with newName in body
      const response = await api.patch(`/folder/${folderId}`, {
        newName,
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.message
      );
    }
  }
);

export const deleteFolder = createAsyncThunk<
   ApiResponse<{
    folders: { id: string; name: string; parentId: string | null; createdBy: string }[];
    files: { id: string; name: string; folderId: string; fileSize: number; fileType: string; createdBy: string }[];
  }>,
  { folderId: string },
  { rejectValue: string }
>(
  "fileManager/deleteFolder",
  async ({ folderId }, { rejectWithValue }) => {
    try {
      // 1️⃣ Try HARD DELETE
      const hardResponse = await api.delete(
        `/folder/${folderId}/hard`
      );

      return hardResponse.data;
    } catch (hardError: any) {
      try {
        // 2️⃣ Fallback → SOFT DELETE
        const softResponse = await api.delete(
          `/folder/${folderId}/soft`
        );

        return softResponse.data;
      } catch (softError: any) {
        // 3️⃣ Both failed → show error
        return rejectWithValue(
          softError.message ||
          hardError.message
        );
      }
    }
  }
);

// Move Folder
export const moveFolder = createAsyncThunk<
  ApiResponse<{
    folder: {
      _id: string;
      parentId: string | null;
    };
  }>,
  { folderId: string; newParentId: string | null; orgId: string | null },
  { rejectValue: string }
>(
  "fileManager/moveFolder",
  async ({ folderId, newParentId, orgId }, { rejectWithValue }) => {
    try {
      // Route: PATCH /folder/:folderId/move with newParentId in body
      const response = await api.patch(`/folder/${folderId}/move`, {
        newParentId,
      }, {
        params: orgId ? { orgId } : {},
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.message
      );
    }
  }
);

// // Hard Delete Folder
// export const hardDeleteFolder = createAsyncThunk<
//   void,
//   { folderId: string },
//   { rejectValue: string }
// >("fileManager/hardDeleteFolder", async ({ folderId }, { rejectWithValue }) => {
//   try {
//     // Route: DELETE /folder/deleted/:folderId
//     await api.delete(`/folder/deleted/${folderId}`);
//     return undefined;
//   } catch (error: any) {
//     return rejectWithValue(
//       error.response?.data?.message || "Failed to permanently delete folder"
//     );
//   }
// });

// Download File
export const downloadFile = createAsyncThunk<
  void,
  { fileId: string; fileName: string },
  { rejectValue: string }
>("fileManager/downloadFile", async ({ fileId, fileName }, { rejectWithValue }) => {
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


// Delete File (Soft Delete)
export const deleteFile = createAsyncThunk<
  ApiResponse<{ files: string[] }>,
  { fileId: string },
  { rejectValue: string }
>(
  "fileManager/deleteFile",
  async ({ fileId }, { rejectWithValue }) => {
    try {
      // 1️⃣ Try HARD DELETE
      const hardResponse = await api.delete(`/file/${fileId}/hard`);

      return hardResponse.data; // { files: [...] }
    } catch (hardError: any) {
      try {
        // 2️⃣ Fallback → SOFT DELETE
        const softResponse = await api.patch(`/file/${fileId}/soft`);

        return softResponse.data; // { files: [...] }
      } catch (softError: any) {
        // 3️⃣ Both failed → show error
        return rejectWithValue(
          softError.message ||
          hardError.message
        );
      }
    }
  }
);


// Hard Delete File 
// export const hardDeleteFile = createAsyncThunk<
//   void,
//   { fileId: string },
//   { rejectValue: string }
// >("fileManager/hardDeleteFile", async ({ fileId }, { rejectWithValue }) => {
//   try {
//     // Route: DELETE /file/delete/:fileId
//     await api.delete(`/file/delete/${fileId}`);
//     return undefined;
//   } catch (error: any) {
//     return rejectWithValue(
//       error.response?.data?.message || "Failed to permanently delete file"
//     );
//   }
// });

// Move Files
export const moveFiles = createAsyncThunk<
  ApiResponse<{ matched: number; modified: number }>,
  { filesId: string[]; folderId: string | null; sourceFolderId: string | null },
  { rejectValue: string }
>(
  "fileManager/moveFiles",
  async ({ filesId, folderId }, { rejectWithValue }) => {
    try {
      // Route: PATCH /file/move with filesId and folderId in body
      const response = await api.patch("/file/move", {
        filesId,
        folderId,
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.message
      );
    }
  }
);

export const uploadFiles = createAsyncThunk<
  ApiResponse<UploadFilesResponse>,
  { files: File[]; folderId?: string | null; isFolder?: boolean; orgId: string | null },
  { rejectValue: string }
>(
  'fileManager/uploadFiles',
  async ({ files, folderId, isFolder, orgId }, { rejectWithValue, dispatch }) => {
    const jobId = generateJobId();
    const totalSize = files.reduce((sum, f) => sum + f.size, 0);
    const displayName = getJobDisplayName(files, isFolder ?? false);

    // Register job in upload manager slice
    dispatch(addUploadJob({ id: jobId, fileName: displayName, totalSize, retryData: {
    files,
    folderId: folderId ?? null,
    isFolder: isFolder ?? false,
    orgId,
  }, }));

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

        // Get base URL from your axios instance
        const baseURL = (api.defaults.baseURL ?? '').replace(/\/$/, '');
        const url = `${baseURL}${endpoint}${orgId ? `?orgId=${orgId}` : ''}`;

        const xhr = new XMLHttpRequest();
        xhr.open('POST', url, true);

        // Cookie-based auth — no Authorization header needed
        xhr.withCredentials = true;

        let lastLoaded = 0;
        let lastTime = Date.now();

        // ── Progress events ──
        xhr.upload.onprogress = (event) => {
          if (!event.lengthComputable) return;

          const now = Date.now();
          const elapsed = (now - lastTime) / 1000; // seconds
          const loadedDiff = event.loaded - lastLoaded;

          // Bytes per second — recalculate every tick
          const speed = elapsed > 0 ? loadedDiff / elapsed : 0;

          lastLoaded = event.loaded;
          lastTime = now;

          const progress = Math.round((event.loaded / event.total) * 100);

          dispatch(
            updateUploadProgress({
              id: jobId,
              uploadedSize: event.loaded,
              progress,
              speed,
            })
          );
        };

        // ── Success ──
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
            } catch { }
            dispatch(failUploadJob({ id: jobId, error: errorMessage }));
            reject(rejectWithValue(errorMessage));
          }
        };

        // ── Network error ──
        xhr.onerror = () => {
          const msg = 'Network error — upload failed';
          dispatch(failUploadJob({ id: jobId, error: msg }));
          reject(rejectWithValue(msg));
        };

        // ── Timeout ──
        xhr.ontimeout = () => {
          const msg = 'Upload timed out';
          dispatch(failUploadJob({ id: jobId, error: msg }));
          reject(rejectWithValue(msg));
        };

        // ── Abort ──
        xhr.onabort = () => {
          const msg = 'Upload cancelled';
          dispatch(failUploadJob({ id: jobId, error: msg }));
          reject(rejectWithValue(msg));
        };

        // 10 minute timeout for large files
        xhr.timeout = 10 * 60 * 1000;

        xhr.send(formData);
      } catch (error: any) {
        dispatch(failUploadJob({ id: jobId, error: error.message || 'Upload failed' }));
        reject(rejectWithValue(error.message || 'Upload failed'));
      }
    });
  }
);

// Share File
export const shareFile = createAsyncThunk<
  ApiResponse<{ fileName: string; newUsers: any[] }>,
  {
    fileId: string;
    users: Array<{
      id: string;
      email: string;
      permission: "VIEW" | "EDIT";
      expiresAt?: Date;
      name: string;
      orgId: string;
    }>;
  },
  { rejectValue: string }
>("fileManager/shareFile", async ({ fileId, users }, { rejectWithValue }) => {
  try {
    // Route: POST /file/share/:fileId
    const response = await api.post(`/file/share/${fileId}`, { users });
    return response.data;
  } catch (error: any) {
    return rejectWithValue(
      error.message
    );
  }
});

// Get Shared File (with token)
export const getSharedFile = createAsyncThunk<
  ApiResponse<{ fileName: string; documentType: string }>,
  { fileId: string; token: string },
  { rejectValue: string }
>(
  "fileManager/getSharedFile",
  async ({ fileId, token }, { rejectWithValue }) => {
    try {
      // Route: GET /file/share/:fileId?token=...
      const response = await api.get(`/file/share/${fileId}`, {
        params: { token },
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.message || "Failed to access shared file"
      );
    }
  }
);

// View File in Browser
export const viewFile = createAsyncThunk<
  Blob,
  { fileId: string },
  { rejectValue: string }
>("fileManager/viewFile", async ({ fileId }, { rejectWithValue }) => {
  try {
    // Route: GET /file/view/:fileId
    const response = await api.get(`/file/view/${fileId}`, {
      responseType: "blob",
    });
    return response.data;
  } catch (error: any) {
    return rejectWithValue(
      error.response?.data?.message || "Failed to view file"
    );
  }
});

// Get File Metadata
export const getFileMetadata = createAsyncThunk<
  ApiResponse<FileItem>,
  { fileId: string },
  { rejectValue: string }
>(
  "fileManager/getFileMetadata",
  async ({ fileId }, { rejectWithValue }) => {
    try {
      // Route: GET /file/metadata/:fileId
      const response = await api.get(`/file/metadata/${fileId}`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.message
      );
    }
  }
);

export const getmoveFileTargetFolders = createAsyncThunk<
  ApiResponse<{
    result: MoveTargetFolder[];
    count: number;
  }>,
  { orgId: string | null },
  { rejectValue: string }
>(
  "fileManager/getMoveTargets",
  async ({ orgId }, { rejectWithValue }) => {
    try {
      const res = await api.get("/folder/move-targets", {
        params: orgId ? { orgId } : {},
      });
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.message);
    }
  }
);

export const severityUpdateFile = createAsyncThunk<
  ApiResponse<null>,
  {
    fileIds: string[];
    category?: string;
    severity?: string;
    orgId: string | null,
  },
  { rejectValue: string }
>(
  "fileManager/updateSeverity",
  async ({ fileIds, category, severity, orgId }, { rejectWithValue }) => {
    try {
      const res = await api.patch("/file/severity", {
        fileIds,
        category,
        severity,
      },{
        params: orgId ? { orgId } : {},
      });

      return res.data;
    } catch (err: any) {
      return rejectWithValue(
        err.message
      );
    }
  }
);


export const getTargetFolders = createAsyncThunk<
  ApiResponse<{
    result: MoveTargetFolder[];
  }>,
  {
    folderId: string;
    orgId: string | null
  },
  { rejectValue: string }
>(
  "fileManager/getMoveTargetFolders",
  async ({ folderId, orgId }, { rejectWithValue }) => {
    try {
      const res = await api.get(
        `/folder/${folderId}/move-targets`, {
        params: orgId ? { orgId } : {},
      }
      );

      return res.data;
    } catch (err: any) {
      return rejectWithValue(
        err.message
      );
    }
  }
);

export const renameFile = createAsyncThunk<
  ApiResponse<{ _id: string; name: string }>,
  { fileId: string; newName: string },
  { rejectValue: string }
>(
  "fileManager/renameFile",
  async ({ fileId, newName }, { rejectWithValue }) => {
    try {
      // Route: PATCH /file/:fileId with newName in body
      const response = await api.patch(`/file/rename/${fileId}`, {
        newName,
      });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.message
      );
    }
  }
);

export const createFile = createAsyncThunk<
  ApiResponse<FileItem>, { fileName: string, fileType: string, folderId: string | null, orgId: string | null, isTemplate?: boolean }, { rejectValue: string }
>
  (
    "/create/file", async ({ fileName, fileType, folderId, orgId, isTemplate }, { rejectWithValue }) => {
      try {
        const res = await api.post("/file/create", { fileName, fileType, folderId, isTemplate }, {

          params: orgId ? { orgId } : {},
        })
        return res.data;
      }
      catch (err: any) {
        return rejectWithValue(err.message)
      }
    }
  )

export const searchEmails = createAsyncThunk<
  BasicResponseType & { data: string[] }, { email: string }, { rejectValue: string }
>
("/search/emails",async({email},{rejectWithValue})=>{
  try{
    const res = await api.get("/superadmin/search/emails",{params:{email}})
    return res.data
  }catch(err:any){
    return rejectWithValue(err.message)
  }
})

export const fetchOrganisations = createAsyncThunk(
  "filemanager/fetchOrganisations",
  async (_, { rejectWithValue }) => {
    try {
      const res = await api.get("/organisation");
      return res.data;
    } catch (err: any) {
      return rejectWithValue(err.message)
    }
  });


export const downloadFolder = createAsyncThunk<
  void,
  { folderId: string; folderName: string },
  { rejectValue: string }
>(
  "fileManager/downloadFolder",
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


export const getMyResources = createAsyncThunk<
  ApiResponse<{
    folders: FolderItem[];
    files: FileItem[];
  }>,
  { orgId: string | null },
  { rejectValue: string }
>(
  "fileManager/getMyResources",
  async ({ orgId }, { rejectWithValue }) => {
    try {
      const response = await api.get("/folder/my-resources", {
        params: orgId ? { orgId } : {},
      });
      if (!response.data?.data) throw new Error("Invalid response structure");
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message || "Failed to fetch my resources");
    }
  }
);

export const updateFileTemplate = createAsyncThunk<
  ApiResponse<{ _id: string; isTemplate: boolean }>,
  { fileId: string; isTemplate: boolean },
  { rejectValue: string }
>(
  "fileManager/updateFileTemplate",
  async ({ fileId, isTemplate }, { rejectWithValue }) => {
    try {
      const response = await api.patch(`/file/${fileId}`, { isTemplate });
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.message);
    }
  }
);

// Helper — generates a unique job ID
const generateJobId = () => `upload_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

// Helper — formats multiple files into a single display name
const getJobDisplayName = (files: File[], isFolder: boolean): string => {
  if (isFolder) {
    // Get the top-level folder name from the first file's relative path
    const firstPath = files[0]?.webkitRelativePath;
    if (firstPath) return firstPath.split('/')[0];
  }
  if (files.length === 1) return files[0].name;
  return `${files[0].name} + ${files.length - 1} more`;
};