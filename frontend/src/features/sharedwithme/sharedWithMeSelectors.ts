import { RootState } from "../../store";

// Root selector
export const selectSharedWithMeState = (state: RootState) =>
  state.sharedWithMe;

// Current folder navigation
export const selectSharedCurrentFolderId = (state: RootState) =>
  state.sharedWithMe.currentFolderId;

export const selectSharedNavigationPath = (state: RootState) =>
  state.sharedWithMe.navigationPath;

// Current folder contents
export const selectSharedCurrentFolders = (state: RootState) => {
  const { currentFolderId, folderCache } = state.sharedWithMe;
  return folderCache[currentFolderId]?.folders || [];
};

export const selectSharedCurrentFiles = (state: RootState) => {
  const { currentFolderId, folderCache } = state.sharedWithMe;
  return folderCache[currentFolderId]?.files || [];
};

// Cache
export const selectSharedFolderCache = (state: RootState) =>
  state.sharedWithMe.folderCache;

export const selectSharedCacheForFolder = (folderId: string) => (state: RootState) =>
  state.sharedWithMe.folderCache[folderId];

// Loading & Error
export const selectSharedLoading = (state: RootState) =>
  state.sharedWithMe.loading;

export const selectSharedError = (state: RootState) =>
  state.sharedWithMe.error;

// Selection
export const selectSharedSelectedFiles = (state: RootState) =>
  state.sharedWithMe.selectedFiles;

export const selectSharedSelectedFilesCount = (state: RootState) =>
  state.sharedWithMe.selectedFiles.length;

export const selectIsFileSelected = (fileId: string) => (state: RootState) =>
  state.sharedWithMe.selectedFiles.includes(fileId);

// Combined selectors
export const selectSharedBreadcrumbItems = (state: RootState) => {
  const path = state.sharedWithMe.navigationPath;
  return [
    { _id: "shared-root", name: "Shared With Me" },
    ...path,
  ];
};

export const selectHasSharedSelection = (state: RootState) =>
  state.sharedWithMe.selectedFiles.length > 0;

/**
 * Get all resources (folders + files) for current folder
 * Useful for filtered searches
 */
export const selectSharedAllResources = (state: RootState) => {
  const folders = selectSharedCurrentFolders(state);
  const files = selectSharedCurrentFiles(state);
  return [...folders, ...files];
};