import type { RootState } from "../../store";

export const selectArchiveFolders = (state: RootState) =>
  state.archive.folders;

export const selectArchiveFiles = (state: RootState) =>
  state.archive.files;

export const selectArchivePagination = (state: RootState) =>
  state.archive.pagination;

export const selectArchiveLoading = (state: RootState) =>
  state.archive.loading;

export const selectArchiveRestoring = (state: RootState) =>
  state.archive.restoring;

export const selectArchiveError = (state: RootState) =>
  state.archive.error;

export const selectArchiveMessage = (state: RootState) =>
  state.archive.message;

export const selectArchiveDeleting = (state: RootState) =>
  state.archive.deleting;