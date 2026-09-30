import { createSlice, PayloadAction } from "@reduxjs/toolkit";
import {
  getRootContents,
  getFolderContents,
  getBreadcrumb,
  createFolder,
  renameFolder,
  deleteFolder,
  moveFolder,
  downloadFile,
  deleteFile,
  moveFiles,
  uploadFiles,
  shareFile,
  getSharedFile,
  viewFile,
  getFileMetadata,
  getmoveFileTargetFolders,
  severityUpdateFile,
  getTargetFolders,
  renameFile,
  createFile,
  fetchOrganisations,
  downloadFolder,
  getMyResources,
  updateFileTemplate,
} from "./fileManagerApi";
import { FileItem, FileManagerState, FolderItem } from "./fileManagerType";

const initialState: FileManagerState = {
  currentFolderId: null,
  currentOrgId: null,
  rootFolderId: null,
  myResources: null,
  myResourcesLoading: false,
  organisations: [],
  folderCache: {},
  breadcrumb: [],
  loading: false,
  uploadLoading: false,
  error: null,
  message: null,
  selectedFiles: [],
  moveFileTargetFolders: [],
  moveFolderTargetFolders: [],
};

const fileManagerSlice = createSlice({
  name: "fileManager",
  initialState,
  reducers: {
    setCurrentFolderId: (state, action: PayloadAction<string>) => {
      state.currentFolderId = action.payload;
    },
    setCurrentOrgId: (state, action: PayloadAction<string>) => {
      state.currentOrgId = action.payload;

      // 🔥 Important: reset navigation when org changes
      state.currentFolderId = null;
      state.folderCache = {};
      state.breadcrumb = [];
    },
    resetFileManager: (state) => {
      state.currentFolderId = null;
      state.folderCache = {};
      state.breadcrumb = [];
      state.error = null;
      state.message = null;
      state.selectedFiles = [];
    },
    clearError: (state) => {
      state.error = null;
    },
    clearSuccess: (state) => {
      state.message = null;
    },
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
    invalidateFolderCache: (state, action: PayloadAction<string>) => {
      const folderId = action.payload;
      delete state.folderCache[folderId];
    },
    // New action to invalidate entire cache
    invalidateAllCache: (state) => {
      state.folderCache = {};
    },
    clearMoveFolderTargetFolders: (state) => {
      state.moveFolderTargetFolders = [];
    },
    clearMoveFileTargetFolders: (state) => {
      state.moveFileTargetFolders = [];
    },
    navigateToFolder: (
      state,
      action: PayloadAction<{ id: string; name: string }>
    ) => {
      const { id, name } = action.payload;

      // push current folder into breadcrumb
      if (state.currentFolderId) {
        const alreadyExists = state.breadcrumb.some(b => b.id === id);
        if (!alreadyExists) {
          state.breadcrumb.push({ id, name });
        }
      }

      state.currentFolderId = id;
    },

    navigateToBreadcrumb: (state, action: PayloadAction<number>) => {
      const index = action.payload;

      if (index === -1) {
        // root
        state.breadcrumb = [];
        return;
      }

      const target = state.breadcrumb[index];
      if (!target) return;

      state.breadcrumb = state.breadcrumb.slice(0, index + 1);
      state.currentFolderId = target.id;
    },

    resetNavigationToRoot: (state) => {
      state.breadcrumb = [];
    },
     addMyFolder: (state, action: PayloadAction<Partial<FolderItem> & { _id: string; name: string }>) => {
      if (!state.myResources) {
        state.myResources = { folders: [], files: [] };
      }
      // Avoid duplicates if getMyResources fires before this action
      const alreadyExists = state.myResources.folders.some(f => f._id === action.payload._id);
      if (alreadyExists) return;

      const newFolder: FolderItem = {
        _id: action.payload._id,
        name: action.payload.name,
        parentId: action.payload.parentId ?? null,
        path: action.payload.path ?? [],
        size: action.payload.size ?? 0,
        createdAt: action.payload.createdAt ?? new Date().toISOString(),
        updatedAt: action.payload.updatedAt ?? new Date().toISOString(),
        isDeleted: false,
      };
      // Prepend so it appears first (list is sorted createdAt desc)
      state.myResources.folders = [newFolder, ...state.myResources.folders];
    },

    // ─── Instant UI update: prepend a newly created file to myResources ───────
    // Same pattern as addMyFolder — instant feedback, no filter side-effect.
    addMyFile: (state, action: PayloadAction<Partial<FileItem> & { _id: string; name: string }>) => {
      if (!state.myResources) {
        state.myResources = { folders: [], files: [] };
      }
      // Avoid duplicates
      const alreadyExists = state.myResources.files.some(f => f._id === action.payload._id);
      if (alreadyExists) return;

      const newFile: FileItem = {
        _id: action.payload._id,
        name: action.payload.name,
        fileSize: action.payload.fileSize ?? 0,
        fileType: action.payload.fileType ?? '',
        mimeType: action.payload.mimeType ?? '',
        folderId: action.payload.folderId ?? null,
        uploadedDate: action.payload.uploadedDate ?? new Date().toISOString(),
        isDeleted: false,
        isLatest: true,
        metadata: action.payload.metadata ?? {
          originalName: action.payload.name,
          uploadedBy: '',
        },
      };
      // Prepend so it appears first (list is sorted uploadedDate desc)
      state.myResources.files = [newFile, ...state.myResources.files];
    },
  },
  extraReducers: (builder) => {
    // Get Root Contents
    builder
      .addCase(getRootContents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getRootContents.fulfilled, (state, action) => {
        state.loading = false;
        state.message = action.payload.message;

        const data = action.payload.data;
        if (!data || !data.folder) return;
        // For root, set currentFolder to a minimal root object
        const rootId = data.folder.id;

        state.rootFolderId = rootId;
        // state.currentFolderId = rootId;

        state.folderCache[rootId] = {
          folders: data.folders,
          files: data.files,
        };
      })
      .addCase(getRootContents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Get Folder Contents - FIXED
    builder
      .addCase(getFolderContents.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getFolderContents.fulfilled, (state, action) => {
        state.loading = false;
        // The API returns { folder, childFolders, files }
        if (!action.payload.data) return;
        const data = action.payload.data;
        const { folder, childFolders, files } = data;
        state.currentFolderId = folder._id;
        state.message = action.payload.message;

        state.folderCache[folder._id] = {
          folders: childFolders,
          files: files,
        };
      })
      .addCase(getFolderContents.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Get Breadcrumb
    builder.addCase(getBreadcrumb.fulfilled, (state, action) => {
      if (!action.payload.data) return;
      state.breadcrumb = action.payload.data.breadcrumb;
    });


    // Create Folder
    builder
      .addCase(createFolder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createFolder.fulfilled, (state, action) => {
        state.loading = false;
        state.message = action.payload.message;
        if (!action.payload.data) return;

        const data = action.payload.data;
        const newFolder: FolderItem = {
          _id: data._id,
          name: data.name,
          parentId: data.parentId || null,
          path: [],
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          isDeleted: false,
          size: 0
        };
        const currentId = state.currentFolderId;

        if (currentId && state.folderCache[currentId]) {
          state.folderCache[currentId].folders.push(newFolder);
        }
      })
      .addCase(createFolder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Rename Folder
    builder
      .addCase(renameFolder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(renameFolder.fulfilled, (state, action) => {
        state.loading = false;
        state.message = action.payload.message;

        if (!action.payload.data) return;
        const data = action.payload.data;

        const currentId = state.currentFolderId;
        if (currentId && state.folderCache[currentId]) {
          const folder = state.folderCache[currentId].folders.find(
            (f) => f._id === data._id
          );
          if (folder) {
            folder.name = data.name;
          }
        }
      })
      .addCase(renameFolder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Delete Folder
    builder
      .addCase(deleteFolder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })

      .addCase(deleteFolder.fulfilled, (state, action) => {
  state.loading = false;
  state.message = action.payload.message;

  if (!action.payload.data) return;
  const data = action.payload.data;

  // Extract IDs from the new object array response
  const deletedFolderSet = new Set(data.folders.map((f: any) => f.id));
  const deletedFileSet   = new Set(data.files.map((f: any) => f.id));

  for (const cachedFolderId of Object.keys(state.folderCache)) {

    if (deletedFolderSet.has(cachedFolderId)) {
      delete state.folderCache[cachedFolderId];
      continue;
    }

    const cachedEntry = state.folderCache[cachedFolderId];
    if (!cachedEntry) continue;

    const hadDeletedFolder = cachedEntry.folders.some(f => deletedFolderSet.has(f._id));
    const hadDeletedFile   = cachedEntry.files.some(f => deletedFileSet.has(f._id));

    if (hadDeletedFolder) {
      cachedEntry.folders = cachedEntry.folders.filter(f => !deletedFolderSet.has(f._id));
    }

    if (hadDeletedFile) {
      cachedEntry.files = cachedEntry.files.filter(f => !deletedFileSet.has(f._id));
    }
  }
})

      .addCase(deleteFolder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Move Folder
    builder
      .addCase(moveFolder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(moveFolder.fulfilled, (state, action) => {
        state.loading = false;
        state.message = action.payload.message;

        if (!action.payload.data) return;
        const data = action.payload.data.folder;

        const currentId = state.currentFolderId;
        if (currentId && state.folderCache[currentId]) {
          // Remove from current location
          state.folderCache[currentId].folders = state.folderCache[currentId].folders.filter(
            (f) => f._id !== data._id
          );
        }

        // Invalidate destination folder cache if it exists
        if (data.parentId && state.folderCache[data.parentId]) {
          delete state.folderCache[data.parentId];
        }
      })
      .addCase(moveFolder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Download File
    builder
      .addCase(downloadFile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(downloadFile.fulfilled, (state) => {
        state.loading = false;
        state.message = "File downloaded successfully";
      })
      .addCase(downloadFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    builder
      .addCase(downloadFolder.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(downloadFolder.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(downloadFolder.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Delete File
    builder
      .addCase(deleteFile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(deleteFile.fulfilled, (state, action) => {
        state.loading = false;
        state.message = action.payload.message;

        if (!action.payload.data) return;
        const data = action.payload.data;

        const currentId = state.currentFolderId;
        if (!currentId || !state.folderCache[currentId]) return;

        const deletedFiles = data.files ?? [];

        state.folderCache[currentId].files =
          state.folderCache[currentId].files.filter(
            (f) => !deletedFiles.includes(f._id)
          );
      })
      .addCase(deleteFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // // Hard Delete File
    // builder
    //   .addCase(hardDeleteFile.pending, (state) => {
    //     state.loading = true;
    //     state.error = null;
    //   })
    //   .addCase(hardDeleteFile.fulfilled, (state) => {
    //     state.loading = false;
    //     state.success = "File permanently deleted";
    //   })
    //   .addCase(hardDeleteFile.rejected, (state, action) => {
    //     state.loading = false;
    //     state.error = action.payload as string;
    //   });

    // Move Files
    builder
      .addCase(moveFiles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(moveFiles.fulfilled, (state, action) => {
        state.loading = false;
        state.message = action.payload.message;

        const { filesId, folderId: destinationFolderId, sourceFolderId } =
          action.meta.arg;


        // 🔥 Remove files from SOURCE folder cache
        if (sourceFolderId && state.folderCache[sourceFolderId]) {
          state.folderCache[sourceFolderId].files =
            state.folderCache[sourceFolderId].files.filter(
              file => !filesId.includes(file._id)
            );
        }

        // 🔥 Invalidate DESTINATION folder cache (so it refetches)
        if (destinationFolderId && state.folderCache[destinationFolderId]) {
          delete state.folderCache[destinationFolderId];
        }

        state.selectedFiles = [];
      })

      .addCase(moveFiles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Upload Files
    builder
      .addCase(uploadFiles.pending, (state) => {
        state.error = null;
      })
      .addCase(uploadFiles.fulfilled, (state, action) => {
  state.uploadLoading = false;

  if (!action.payload.data) return;

  state.message = action.payload.message;

  // Invalidate current folder cache so next navigation refetches
  // with complete file + folder metadata (fileType, mimeType, etc.)
  const currentId = state.currentFolderId;
  if (currentId && state.folderCache[currentId]) {
    delete state.folderCache[currentId];
  }
})
      // .addCase(uploadFiles.fulfilled, (state, action) => {
      //   state.uploadLoading = false;

      //   if (!action.payload.data) return;

      //   state.message = action.payload.message;
      //   // Add uploaded files to current folder
      //   const currentId = state.currentFolderId;
      //   if (!currentId || !state.folderCache[currentId]) return;

      //   const uploadedFiles = action.payload.data.files;
      //   state.folderCache[currentId].files.push(
      //     ...uploadedFiles.map((f) => ({
      //       _id: f.id,
      //       name: f.fileName,
      //       fileSize: f.fileSize,
      //       folderId: f.folderId,
      //       fileType: "",
      //       mimeType: "",
      //       uploadedDate: new Date().toISOString(),
      //       isDeleted: false,
      //       isLatest: true,
      //       metadata: {
      //         originalName: f.fileName,
      //         uploadedBy: "", // populated on refetch
      //       },
      //     }))
      //   )
      // })
      .addCase(uploadFiles.rejected, (state, action) => {
        state.error = action.payload as string;
      });

    // Share File
    builder
      .addCase(shareFile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(shareFile.fulfilled, (state) => {
        state.loading = false;
        state.message = "File shared successfully";
      })
      .addCase(shareFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Get Shared File
    builder
      .addCase(getSharedFile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getSharedFile.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(getSharedFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // View File
    builder
      .addCase(viewFile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(viewFile.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(viewFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });

    // Get File Metadata
    builder
      .addCase(getFileMetadata.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getFileMetadata.fulfilled, (state) => {
        state.loading = false;
      })
      .addCase(getFileMetadata.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
    builder
      .addCase(getmoveFileTargetFolders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getmoveFileTargetFolders.fulfilled, (state, action) => {
        state.loading = false;

        if (!action.payload.data) return;
        state.moveFileTargetFolders = action.payload.data.result; // 👈 STORE HERE
      })
      .addCase(getmoveFileTargetFolders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
    builder
      .addCase(severityUpdateFile.pending, (state) => {
        state.loading = true;
      })
      .addCase(severityUpdateFile.fulfilled, (state, action) => {
        state.loading = false;
        state.message = action.payload.message;

        const { fileIds, severity, category } = action.meta.arg;
        const currentId = state.currentFolderId;

        if (!currentId || !state.folderCache[currentId]) return;

        state.folderCache[currentId].files.forEach((file) => {
          if (fileIds.includes(file._id)) {
            if (!file.metadata) file.metadata = { originalName: file.name, uploadedBy: "" };

            if (severity) file.metadata.severity = severity;
            if (category) file.metadata.category = category;
          }
        });

        state.selectedFiles = [];
      })
      .addCase(severityUpdateFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
    builder
      // 🔄 Fetch move targets
      .addCase(getTargetFolders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(getTargetFolders.fulfilled, (state, action) => {
        state.loading = false;

        if (!action.payload.data) return;
        state.moveFolderTargetFolders = action.payload.data.result;
      })
      .addCase(getTargetFolders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
    builder
      .addCase(renameFile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(renameFile.fulfilled, (state, action) => {
        state.loading = false;
        state.message = action.payload.message;

        if (!action.payload.data) return;
        const data = action.payload.data;
        const currentId = state.currentFolderId;
        if (!currentId || !state.folderCache[currentId]) return;

        const file = state.folderCache[currentId].files.find(
          (f) => f._id === data._id
        );

        if (file) {
          file.name = data.name; // ✅ update UI instantly
        }
      })
      .addCase(renameFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
    builder
      .addCase(createFile.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createFile.fulfilled, (state, action) => {
        state.loading = false;
        state.message = action.payload.message;

        if (!action.payload.data) return;

        const newFile = action.payload.data;
        const folderId = newFile.folderId;

        if (!folderId || !state.folderCache[folderId]) return;
        state.folderCache[folderId].files.push(newFile);
      })
      .addCase(createFile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

    builder
      .addCase(fetchOrganisations.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchOrganisations.fulfilled, (state, action) => {
        state.loading = false;
        state.organisations = action.payload.data;

        // set default org if not selected
        if (!state.currentOrgId && action.payload.data.length > 0) {
          state.currentOrgId = action.payload.data[0]._id;
        }
      })
      .addCase(fetchOrganisations.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })

    builder
      .addCase(getMyResources.pending, (state) => {
        state.myResourcesLoading = true;
        state.error = null;
      })
      .addCase(getMyResources.fulfilled, (state, action) => {
        state.myResourcesLoading = false;
        if (!action.payload.data) return;
        const data = action.payload.data;
        state.myResources = { 
          ...data,
          folders: data.folders.filter((r) => r.parentId !== null) 
        };
        // state.myResources = action.payload.data;
      })
      .addCase(getMyResources.rejected, (state, action) => {
        state.myResourcesLoading = false;
        state.error = action.payload as string;
      })

      builder
  .addCase(updateFileTemplate.pending, (state) => {
    state.loading = true;
    state.error = null;
  })
  .addCase(updateFileTemplate.fulfilled, (state, action) => {
    state.loading = false;
    state.message = action.payload.message;

    // Instantly update isTemplate in the folder cache — no refetch needed
    const updatedFile = action.payload.data;
    const currentId = state.currentFolderId;
    if (!currentId || !state.folderCache[currentId]) return;

    const file = state.folderCache[currentId].files
      .find(f => f._id === updatedFile!._id);
    if (file) {
      file.isTemplate = updatedFile!.isTemplate;
    }
  })
  .addCase(updateFileTemplate.rejected, (state, action) => {
    state.loading = false;
    state.error = action.payload as string;
  });

  },
});

export const {
  resetFileManager,
  clearError,
  clearSuccess,
  toggleFileSelection,
  clearFileSelection,
  invalidateFolderCache,
  invalidateAllCache,
  setCurrentFolderId,
  setCurrentOrgId,
  clearMoveFileTargetFolders,
  clearMoveFolderTargetFolders,
  navigateToFolder,
  navigateToBreadcrumb,
  resetNavigationToRoot,
  addMyFolder,   // ← new
  addMyFile, 
} = fileManagerSlice.actions;

export const fileManagerReducer = fileManagerSlice.reducer;