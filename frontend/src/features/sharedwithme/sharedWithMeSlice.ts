import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  getSharedResourcesWithMe,
  getSharedFolderContents,
  getSharedBreadcrumb,
  sharedUploadFiles,
  sharedDownloadFile,
  sharedDownloadFolder,
} from "./sharedWithMeApi";
import { SharedFileItem, SharedFolderItem } from "./sharedWithMeTypes";

export interface SharedFolderCache {
  folders: SharedFolderItem[];
  files: SharedFileItem[];
  timestamp: number; // For cache invalidation
}

export interface SharedWithMeState {
  // Current navigation
  currentFolderId: string;
  navigationPath: Array<{ _id: string; name: string }>;

  // Cache
  folderCache: Record<string, SharedFolderCache>;

  // Loading & Error
  loading: boolean;
  uploadLoading: boolean;
  error: string | null;

  // UI State
  selectedFiles: string[]; // Array of file IDs
}

const SHARED_ROOT_ID = "shared-root";
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes

const initialState: SharedWithMeState = {
  currentFolderId: SHARED_ROOT_ID,
  navigationPath: [],
  folderCache: {},
  loading: false,
  uploadLoading: false,
  error: null,
  selectedFiles: [],
};

const sharedWithMeSlice = createSlice({
  name: "sharedWithMe",
  initialState,
  reducers: {
    // Navigation
    setCurrentSharedFolderId: (state, action: PayloadAction<string>) => {
      state.currentFolderId = action.payload;
    },

    pushNavigationPath: (
      state,
      action: PayloadAction<{ _id: string; name: string }>
    ) => {
      state.navigationPath.push(action.payload);
    },

    popNavigationPath: (state) => {
      state.navigationPath.pop();
    },

    setNavigationPath: (
      state,
      action: PayloadAction<Array<{ _id: string; name: string }>>
    ) => {
      state.navigationPath = action.payload;
    },

    resetToRoot: (state) => {
      state.currentFolderId = SHARED_ROOT_ID;
      state.navigationPath = [];
    },

    // Selection
    toggleFileSelection: (state, action: PayloadAction<string>) => {
      const fileId = action.payload;
      const index = state.selectedFiles.indexOf(fileId);

      if (index > -1) {
        state.selectedFiles.splice(index, 1);
      } else {
        state.selectedFiles.push(fileId);
      }
    },

    clearFileSelection: (state) => {
      state.selectedFiles = [];
    },

    setFileSelection: (state, action: PayloadAction<string[]>) => {
      state.selectedFiles = action.payload;
    },

    // Cache Management
    invalidateSharedFolderCache: (state, action: PayloadAction<string>) => {
      delete state.folderCache[action.payload];
    },

    invalidateAllSharedCache: (state) => {
      state.folderCache = {};
    },

    // Error Handling
    clearSharedError: (state) => {
      state.error = null;
    },

    // Full Reset
    resetSharedWithMe: (state) => {
      return initialState;
    },
  },

  extraReducers: (builder) => {
    /* ───────────────── GET SHARED RESOURCES (ROOT) ───────────────── */
    builder
      .addCase(getSharedResourcesWithMe.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getSharedResourcesWithMe.fulfilled, (state, action) => {
        state.loading = false;

        if (!action.payload.data) return;

        const { folders, files } = action.payload.data;

        state.currentFolderId = SHARED_ROOT_ID;
        state.navigationPath = [];

        state.folderCache[SHARED_ROOT_ID] = {
          folders,
          files,
          timestamp: Date.now(),
        };
      })
      .addCase(getSharedResourcesWithMe.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    /* ─────────────── GET SHARED FOLDER CONTENTS ─────────────── */
    builder
      .addCase(getSharedFolderContents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getSharedFolderContents.fulfilled, (state, action) => {
        state.loading = false;

        if (!action.payload.data) return;

        const { folderId, folders, files } = action.payload.data;

        state.currentFolderId = folderId;

        state.folderCache[folderId] = {
          folders,
          files,
          timestamp: Date.now(),
        };
      })
      .addCase(getSharedFolderContents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    builder
      .addCase(getSharedBreadcrumb.fulfilled, (state, action) => {
        if (!action.payload.data) return;

        state.navigationPath = action.payload.data.breadcrumb.map((item: any) => ({
          _id: item.id,
          name: item.name,
        }));
      });
    
      builder
              .addCase(sharedUploadFiles.pending, (state) => {
  state.error = null;
})
.addCase(sharedUploadFiles.fulfilled, (state) => {
})
.addCase(sharedUploadFiles.rejected, (state, action) => {
  state.error = action.payload as string;
});

builder
      .addCase(sharedDownloadFile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(sharedDownloadFile.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(sharedDownloadFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    builder
      .addCase(sharedDownloadFolder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(sharedDownloadFolder.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(sharedDownloadFolder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const {
  setCurrentSharedFolderId,
  pushNavigationPath,
  popNavigationPath,
  setNavigationPath,
  resetToRoot,
  toggleFileSelection,
  clearFileSelection,
  setFileSelection,
  invalidateSharedFolderCache,
  invalidateAllSharedCache,
  clearSharedError,
  resetSharedWithMe,
} = sharedWithMeSlice.actions;

export const sharedWithMeReducer = sharedWithMeSlice.reducer;