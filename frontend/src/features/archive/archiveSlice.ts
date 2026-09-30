import { createSlice } from "@reduxjs/toolkit";
import { ArchiveState } from "./archiveTypes";
import {
  getArchivedResources,
  restoreFolder,
  restoreFile,
  hardDeleteArchivedFolder,
  hardDeleteArchivedFile,
} from "./archiveApi";

const initialState: ArchiveState = {
  folders: [],
  files: [],
  pagination: null,
  loading: false,
  restoring: null,
  deleting: null,
  error: null,
  message: null,
};

const archiveSlice = createSlice({
  name: "archive",
  initialState,
  reducers: {
    clearArchiveError: (state) => {
      state.error = null;
    },
    clearArchiveMessage: (state) => {
      state.message = null;
    },
    resetArchive: () => initialState,
  },
  extraReducers: (builder) => {
    // ── Get archived resources ─────────────────────────────────────────────
    builder
      .addCase(getArchivedResources.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getArchivedResources.fulfilled, (state, action) => {
        state.loading = false;
        if (!action.payload.data) return;
        state.folders = action.payload.data.folders;
        state.files = action.payload.data.files;
        state.pagination = action.payload.data.pagination;
      })
      .addCase(getArchivedResources.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // ── Restore folder ─────────────────────────────────────────────────────
    builder
      .addCase(restoreFolder.pending, (state, action) => {
        state.restoring = action.meta.arg.folderId;
        state.error = null;
      })
      .addCase(restoreFolder.fulfilled, (state, action) => {
        state.restoring = null;
        state.message = action.payload.message;
        // Remove restored folder from archive list instantly
        state.folders = state.folders.filter(
          (f) => f._id !== action.meta.arg.folderId
        );
      })
      .addCase(restoreFolder.rejected, (state, action) => {
        state.restoring = null;
        state.error = action.payload as string;
      });

    // ── Restore file ───────────────────────────────────────────────────────
    builder
      .addCase(restoreFile.pending, (state, action) => {
        state.restoring = action.meta.arg.fileId;
        state.error = null;
      })
      .addCase(restoreFile.fulfilled, (state, action) => {
        state.restoring = null;
        state.message = action.payload.message;
        // Remove restored file from archive list instantly
        state.files = state.files.filter(
          (f) => f._id !== action.meta.arg.fileId
        );
      })
      .addCase(restoreFile.rejected, (state, action) => {
        state.restoring = null;
        state.error = action.payload as string;
      });
    builder
  .addCase(hardDeleteArchivedFolder.pending, (state, action) => {
    state.deleting = action.meta.arg.folderId;
    state.error = null;
  })
  .addCase(hardDeleteArchivedFolder.fulfilled, (state, action) => {
    state.deleting = null;
    state.message = action.payload.message;
    state.folders = state.folders.filter(
      (f) => f._id !== action.meta.arg.folderId
    );
  })
  .addCase(hardDeleteArchivedFolder.rejected, (state, action) => {
    state.deleting = null;
    state.error = action.payload as string;
  });
  builder
  .addCase(hardDeleteArchivedFile.pending, (state, action) => {
    state.deleting = action.meta.arg.fileId;
    state.error = null;
  })
  .addCase(hardDeleteArchivedFile.fulfilled, (state, action) => {
    state.deleting = null;
    state.message = action.payload.message;
    state.files = state.files.filter(
      (f) => f._id !== action.meta.arg.fileId
    );
  })
  .addCase(hardDeleteArchivedFile.rejected, (state, action) => {
    state.deleting = null;
    state.error = action.payload as string;
  });
  },
});

export const {
  clearArchiveError,
  clearArchiveMessage,
  resetArchive,
} = archiveSlice.actions;

export const archiveReducer = archiveSlice.reducer;