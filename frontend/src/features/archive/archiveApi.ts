import { createAsyncThunk } from "@reduxjs/toolkit";
import { api } from "../../services/api";
import {
  GetArchivedResourcesResponse,
  RestoreFileResponse,
  RestoreFolderResponse,
} from "./archiveTypes";
import { BasicResponseType } from "../types";

// GET /archive
export const getArchivedResources = createAsyncThunk<
  GetArchivedResourcesResponse,
  { orgId?: string | null; page?: number; limit?: number },
  { rejectValue: string }
>(
  "archive/getArchivedResources",
  async ({ orgId, page = 1, limit = 20 }, { rejectWithValue }) => {
    try {
      const params: any = {
        page,
        limit,
      };

      // ✅ Only send orgId if exists (for super-admin)
      if (orgId) {
        params.orgId = orgId;
      }

      const response = await api.get("/archive", { params });

      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message ||
        error.message ||
        "Failed to fetch archive"
      );
    }
  }
);

// PATCH /archive/folders/:folderId/restore
export const restoreFolder = createAsyncThunk<
  RestoreFolderResponse,
  { folderId: string; },
  { rejectValue: string }
>(
  "archive/restoreFolder",
  async ({ folderId }, { rejectWithValue }) => {
    try {
      const response = await api.patch(`/archive/folders/${folderId}/restore`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message || "Failed to restore folder");
    }
  }
);

// PATCH /archive/files/:fileId/restore
export const restoreFile = createAsyncThunk<
  RestoreFileResponse,
  { fileId: string; },
  { rejectValue: string }
>(
  "archive/restoreFile",
  async ({ fileId }, { rejectWithValue }) => {
    try {
      const response = await api.patch(`/archive/files/${fileId}/restore`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(error.response?.data?.message || error.message || "Failed to restore file");
    }
  }
);

// PATCH /archive/folders/:folderId/restore — already exists
// DELETE /archive/folders/:folderId — hard delete folder
export const hardDeleteArchivedFolder = createAsyncThunk<
  BasicResponseType,
  { folderId: string },
  { rejectValue: string }
>(
  "archive/hardDeleteArchivedFolder",
  async ({ folderId }, { rejectWithValue }) => {
    try {
      const response = await api.delete(`/archive/folders/${folderId}`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to permanently delete folder"
      );
    }
  }
);

// DELETE /archive/files/:fileId — hard delete file
export const hardDeleteArchivedFile = createAsyncThunk<
  BasicResponseType,
  { fileId: string },
  { rejectValue: string }
>(
  "archive/hardDeleteArchivedFile",
  async ({ fileId }, { rejectWithValue }) => {
    try {
      const response = await api.delete(`/archive/files/${fileId}`);
      return response.data;
    } catch (error: any) {
      return rejectWithValue(
        error.response?.data?.message || error.message || "Failed to permanently delete file"
      );
    }
  }
);