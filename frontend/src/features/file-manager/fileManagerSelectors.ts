import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../../store';

// Base selectors
export const selectFileManagerState = (state: RootState) => state.fileManager;

export const selectCurrentFolderId = (state: RootState) => 
  state.fileManager.currentFolderId;

export const selectFolderCache = (state: RootState) => 
  state.fileManager.folderCache;

export const selectBreadcrumb = (state: RootState) => 
  state.fileManager.breadcrumb;

export const selectLoading = (state: RootState) => 
  state.fileManager.loading;

export const selectError = (state: RootState) => 
  state.fileManager.error;

export const selectSuccess = (state: RootState) => 
  state.fileManager.message;

export const selectSelectedFiles = (state: RootState) => 
  state.fileManager.selectedFiles;

// Memoized selectors for current folder data
export const selectCurrentFolderData = createSelector(
  [selectCurrentFolderId, selectFolderCache],
  (currentFolderId, folderCache) => {
    if (!currentFolderId || !folderCache[currentFolderId]) {
      return { folders: [], files: [] };
    }
    return folderCache[currentFolderId];
  }
);

export const selectCurrentFolders = createSelector(
  [selectCurrentFolderData],
  (data) => data.folders
);

export const selectCurrentFiles = createSelector(
  [selectCurrentFolderData],
  (data) => data.files
);

// Check if a folder is cached
export const selectIsFolderCached = (folderId: string) =>
  createSelector(
    [selectFolderCache],
    (cache) => !!cache[folderId]
  );

// Get specific folder data from cache
export const selectFolderDataById = (folderId: string) =>
  createSelector(
    [selectFolderCache],
    (cache) => cache[folderId] || null
  );

export const listOrganisation = (state: RootState) => 
  state.fileManager.organisations;

export const currentOrgId = (state: RootState) => state.fileManager.currentOrgId;

export const selectRootFolderId = (state: RootState) =>
  state.fileManager.rootFolderId;

export const selectMyResources = (state: RootState) =>
  state.fileManager.myResources;

export const selectMyResourcesLoading = (state: RootState) =>
  state.fileManager.myResourcesLoading;
