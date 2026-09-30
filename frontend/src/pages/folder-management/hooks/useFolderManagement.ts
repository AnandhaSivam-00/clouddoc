import { useState, useEffect, useCallback } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import { useLocation, useNavigate, useParams } from 'react-router-dom';

import type { AppDispatch, RootState } from '../../../store.ts';
import {
  createFile,
  downloadFile,
  downloadFolder,
  fetchOrganisations,
  getBreadcrumb,
  getFolderContents,
  getmoveFileTargetFolders,
  getRootContents,
  getTargetFolders,
  uploadFiles,
} from '../../../features/file-manager/fileManagerApi.ts';
import {
  clearFileSelection,
  clearSuccess,
  invalidateFolderCache,
  resetNavigationToRoot,
  setCurrentFolderId,
  setCurrentOrgId,
  toggleFileSelection,
} from '../../../features/file-manager/fileManagerSlice.ts';
import { authUser, clearError, selectOrgName } from '../../../features/auth/authSlice.ts';
import {
  selectCurrentFolders,
  selectCurrentFiles,
  selectLoading,
  selectError,
  selectSuccess,
  selectCurrentFolderId,
  selectFolderCache,
  selectSelectedFiles,
  listOrganisation,
  currentOrgId,
  selectRootFolderId,
} from '../../../features/file-manager/fileManagerSelectors.ts';
import { setPermissionsFlowPersist } from '../../../features/permissions/permissionsSlice.ts';
import { FolderItem, FileItem } from '../../../features/file-manager/fileManagerType.ts';
import { toast } from '../../../components/ui/sonner.tsx';
import { errorToastStyle, infoToastStyle, successToastStyle, warningToastStyle } from '../../../utils/toastBgColors.tsx';
import { useIsMobile } from '../../../components/ui/use-mobile.ts';
import { useAppSelector } from '../../../hooks/redux-hooks.ts';
import { is } from 'zod/v4/locales';


type SearchFilter = 'all' | 'folders' | 'files' | 'category' | 'severity';

export function useFolderManagement() {
  const currentOrgName = useSelector(selectOrgName);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();
  const isMobile = useIsMobile();

  const currentFolderId = useSelector(selectCurrentFolderId);
  const folders = useSelector(selectCurrentFolders);
  const files = useSelector(selectCurrentFiles);
  const loading = useSelector(selectLoading);
  const error = useSelector(selectError);
  const success = useSelector(selectSuccess);
  const folderCache = useSelector(selectFolderCache);
  const selectedFiles = useSelector(selectSelectedFiles);
  const organisaitons = useSelector(listOrganisation);
  const orgId = useSelector(currentOrgId);
  const rootFolderId = useSelector(selectRootFolderId);
  const breadcrumb = useSelector((s: RootState) => s.fileManager.breadcrumb);
  const user = useAppSelector(authUser);

  const { folderId: urlFolderId } = useParams<{ folderId?: string }>();

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showEditFileModal, setShowEditFileModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [showMoveFolderModal, setShowMoveFolderModal] = useState(false);
  const [showMoveFilesModal, setShowMoveFilesModal] = useState(false);
  const [showDeleteFileModal, setShowDeleteFileModal] = useState(false);
  const [showSeverityModal, setShowSeverityModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showCreateFileModal, setShowCreateFileModal] = useState(false);
  const [showPolicyShareModal, setShowPolicyShareModal] = useState(false);
  const [showMediaViewer, setShowMediaViewer] = useState(false);
  const [mediaFile, setMediaFile] = useState<{ id: string; name: string } | null>(null);
  const [isTemplate, setIsTemplate] = useState(false);

  const [searchFilter, setSearchFilter] = useState<SearchFilter>('all');
  const [searchText, setSearchText] = useState('');
  const [fileType, setFileType] = useState<string>('docx');
  const [fileName, setFileName] = useState<string>('');
  const [alert, setAlert] = useState<string | null>(null);
  const [selectedFolder, setSelectedFolder] = useState<any>(null);
  const [selectedFile, setSelectedFile] = useState<any>(null);
  const [selectedDestinationFolder, setSelectedDestinationFolder] = useState<string>('root');
  const [isDragging, setIsDragging] = useState(false);

  // 1. Add this effect — place it BEFORE the org initialisation effect
useEffect(() => {
  const params = new URLSearchParams(window.location.search);
  const orgFromUrl = params.get('org');

  if (orgFromUrl && user?.role === 'super-admin') {
    dispatch(setCurrentOrgId(orgFromUrl));
  }
}, []); 

useEffect(() => {
  if (!orgId && user?.role === 'super-admin') return;

  // Always fetch root to hydrate rootFolderId in the store.
  // The URL-sync effect above handles which folder is *displayed*.
  dispatch(getRootContents({ orgId }));
}, [orgId, dispatch]);

  useEffect(() => {
    if (!fileName) {
      setAlert(null);
      return;
    }
    const finalFilename = fileName + '.' + fileType;
    const isDuplicate = files.some((file) => file.name == finalFilename);
    if (isDuplicate) {
      toast.warning('A file with this name and extension already exists.', warningToastStyle);
    }
  }, [fileName, files, fileType]);

  const refreshCurrentFolder = useCallback(() => {
    if (!currentFolderId) return;
    if (currentFolderId === rootFolderId) {
      dispatch(getRootContents({ orgId }));
      return;
    }
    dispatch(invalidateFolderCache(currentFolderId));
    dispatch(getFolderContents({ folderId: currentFolderId }));
  }, [currentFolderId, dispatch, rootFolderId, orgId]);

  // ── Toast for success / error ─────────────────────────────────────────────
  useEffect(() => {
    if (success) {
      toast.success(success, successToastStyle);
      const timer = setTimeout(() => {
        dispatch(clearSuccess());
      }, 2000);

      if (
        success.includes('created') ||
        success.includes('renamed') ||
        success.includes('deleted') ||
        success.includes('moved') ||
        success.includes('uploaded')
      ) {
        const refreshTimer = setTimeout(() => {
          refreshCurrentFolder();
        }, 500);
        return () => {
          clearTimeout(timer);
          clearTimeout(refreshTimer);
        };
      }
      return () => clearTimeout(timer);
    }

    if (error) {
      toast.error(error, errorToastStyle);
      const errorTimer = setTimeout(() => {
        dispatch(clearError());
      }, 2000);
      return () => clearTimeout(errorTimer);
    }
  }, [success, error, dispatch]);

  // ── URL → Redux navigation sync ───────────────────────────────────────────
  // Runs when the URL folderId param changes (including going back to root).
  // Only fetches if the data isn't already cached.
useEffect(() => {
  if (!urlFolderId) {
    // At root — wait for rootFolderId before doing anything
    if (!rootFolderId) return;
    dispatch(resetNavigationToRoot());
    dispatch(setCurrentFolderId(rootFolderId));
    if (!folderCache[rootFolderId]) {
      dispatch(getRootContents({ orgId }));
    }
    return;
  }

  // Inside a sub-folder — fetch immediately, don't wait for rootFolderId
  dispatch(setCurrentFolderId(urlFolderId));
  dispatch(getBreadcrumb({ folderId: urlFolderId }));
  if (!folderCache[urlFolderId]) {
    dispatch(getFolderContents({ folderId: urlFolderId }));
  }
}, [urlFolderId, rootFolderId, dispatch]);
  // ─────────────────────────────────────────────────────────────────────────
  // NOTE: `orgId` is intentionally NOT in the deps above.
  // Org changes are handled by the effect below which fully resets state.
  // Including orgId here would cause double-fetching on org change.

  // ── Org initialisation ────────────────────────────────────────────────────
  // Runs only when orgId changes (org selector, first load).
  // Does NOT fetch root if we're already inside a sub-folder (urlFolderId set),
  // because the URL-sync effect above will load the correct folder instead.
  useEffect(() => {
  if (!orgId && user?.role === 'super-admin') return;

  if (!urlFolderId) {
    dispatch(getRootContents({ orgId }));
  }


}, [orgId, dispatch]);
  // ─────────────────────────────────────────────────────────────────────────
  // NOTE: `urlFolderId` is intentionally NOT in the deps above.
  // This effect is purely for org-level initialisation. Navigation changes
  // are handled by the URL-sync effect above.

  useEffect(() => {
    if (user?.role === 'super-admin') {
      dispatch(fetchOrganisations());
    }
  }, [user?.role, dispatch]);

  const handleShareFile = (file: FileItem) => {
    setSelectedFile(file);
    setShowShareModal(true);
  };

  const handleDownload = (fileId: string, fileName: string) => {
    dispatch(downloadFile({ fileId, fileName }));
  };

  const handlePolicyShare = (file: FileItem) => {
    setSelectedFile(file);
    setShowPolicyShareModal(true);
  };

  const handleShowSeverity = (e: React.MouseEvent) => {
    e.stopPropagation();
    setShowSeverityModal(true);
  };

  const openMoveFolderModal = useCallback(
    (folder: any) => {
      if (!rootFolderId) return;
      setSelectedFolder(folder);
      setSelectedDestinationFolder(rootFolderId);
      dispatch(getTargetFolders({ folderId: folder._id, orgId }));
      setShowMoveFolderModal(true);
    },
    [dispatch, rootFolderId, orgId]
  );

  const openMoveFilesModal = useCallback(() => {
    if (!rootFolderId) return;
    dispatch(getmoveFileTargetFolders({ orgId }));
    setSelectedDestinationFolder(rootFolderId!);
    setShowMoveFilesModal(true);
  }, [dispatch, rootFolderId, orgId]);

  const handleFolderDoubleClick = useCallback(
    (folder: FolderItem) => {
      dispatch(clearFileSelection());
      const basePath = location.pathname.split('/folders')[0];
      const orgParam = new URLSearchParams(location.search).get('org');
    const query = orgParam ? `?org=${orgParam}` : '';
    navigate(`${basePath}/folders/${folder._id}${query}`);
    },
    [navigate, location, dispatch]
  );

  const handleNavigateHome = useCallback(() => {
    dispatch(clearFileSelection());
    const basePath = location.pathname.split('/folders')[0];
    const orgParam = new URLSearchParams(location.search).get('org');
  const query = orgParam ? `?org=${orgParam}` : '';
  navigate(`${basePath}/folders${query}`);
  }, [navigate, location, dispatch]);

  const handleNavigateToBreadcrumb = useCallback(
    (index: number) => {
      dispatch(clearFileSelection());
      const basePath = location.pathname.split('/folders')[0];
      const orgParam = new URLSearchParams(location.search).get('org');
    const query = orgParam ? `?org=${orgParam}` : '';

    if (index === -1) {
      navigate(`${basePath}/folders${query}`);
      return;
    }
    const targetFolderId = breadcrumb[index]?.id;
    if (targetFolderId) {
      navigate(`${basePath}/folders/${targetFolderId}${query}`);
    }
    },
    [dispatch, breadcrumb, navigate, location]
  );

  const openEditModal = useCallback((folder: FolderItem) => {
    setSelectedFolder(folder);
    setShowEditModal(true);
  }, []);

  const openEditFileModal = useCallback((file: any) => {
    setSelectedFile(file);
    setShowEditFileModal(true);
  }, []);

  const openDeleteModal = useCallback((folder: any) => {
    setSelectedFolder(folder);
    setShowDeleteModal(true);
  }, []);

  type ResourcePayload =
    | { type: 'folder'; data: any }
    | { type: 'file'; data: any };

  const openAccessModal = useCallback(
    (resource: ResourcePayload) => {
      dispatch(
        setPermissionsFlowPersist({
          selectedResources: [resource.data],
          selectedUsers: [],
          selectedCapabilities: [],
          overrideParent: false,
          expirationDate: '',
          lastestStep: 2,
        })
      );
      const formattedLocation = location.pathname.split('/folders');
      navigate(
        `${formattedLocation[0]}/access/permissions-flow?opt=bulk&id=${resource.data.resourceId}`
      );
    },
    [dispatch, navigate, location]
  );

  const openDeleteFileModal = useCallback((file: any) => {
    setSelectedFile(file);
    setShowDeleteFileModal(true);
  }, []);

  const openFileView = useCallback(
    (file: any) => {
      const officeExtensions = ['.docx', '.doc', '.odt', '.rtf', '.xlsx', '.xls', '.ods', '.pptx', '.ppt', '.odp', '.pdf'];
      const fileName = file.name.toLowerCase();
      const isOfficeFile = officeExtensions.some(ext => fileName.endsWith(ext));

      // if(currentFolderId) {
      //   dispatch(invalidateFolderCache(currentFolderId));
      // }

      if(isOfficeFile) {
        navigate(`/file-view/${file._id}`, {
          state: {
            fileName: file.name,
            documentType: file.fileType,
            sharedFile: file.shared || false,
          },
        });
      } 
      else {
        setMediaFile({ id: file._id, name: file.name });
        setShowMediaViewer(true);
      }
    },
    [navigate, currentFolderId, dispatch, location]
  );

  const handleMoveFile = useCallback((file: FileItem) => {
  // Select just this file, then open move modal
  dispatch(clearFileSelection());
  dispatch(toggleFileSelection(file._id));
  if (!rootFolderId) return;
  dispatch(getmoveFileTargetFolders({ orgId }));
  setSelectedDestinationFolder(rootFolderId);
  setShowMoveFilesModal(true);
}, [dispatch, rootFolderId, orgId]);

const handleShowFileSeverity = useCallback((file: FileItem) => {
  // Select just this file, then open severity modal
  dispatch(clearFileSelection());
  dispatch(toggleFileSelection(file._id));
  setShowSeverityModal(true);
}, [dispatch]);

  const readEntry = useCallback(
    (entry: any, path = '', files: File[] = []): Promise<File[]> => {
      return new Promise((resolve) => {
        if (entry.isFile) {
          entry.file((file: File) => {
            Object.defineProperty(file, 'webkitRelativePath', {
              value: path + file.name,
            });
            files.push(file);
            resolve(files);
          });
        } else if (entry.isDirectory) {
          const reader = entry.createReader();
          reader.readEntries(async (entries: any[]) => {
            for (const ent of entries) {
              await readEntry(ent, path + entry.name + '/', files);
            }
            resolve(files);
          });
        }
      });
    },
    []
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleDrop = useCallback(
  async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);

    try {
      const items = e.dataTransfer.items;
      if (!items) return;

      const entries: any[] = [];
      for (let i = 0; i < items.length; i++) {
        const entry = (items[i] as any).webkitGetAsEntry?.();
        if (entry) entries.push(entry);
      }

      const collectedFiles: File[] = [];
      let isFolder = false;

      const readFileEntry = (entry: any): Promise<File> => {
        return new Promise((resolve, reject) => {
          entry.file(resolve, reject);
        });
      };

      for (const entry of entries) {
        if (entry.isDirectory) {
          isFolder = true;
          const files = await readEntry(entry);
          collectedFiles.push(...files);
        } else if (entry.isFile) {
          const file = await readFileEntry(entry);
          collectedFiles.push(file);
        }
      }

      if (collectedFiles.length === 0) {
        toast.error('No files found', errorToastStyle);
        return;
      }

      if (isFolder && collectedFiles.some((f) => !f.webkitRelativePath)) {
        toast.info('Please drag either a folder OR files, not both', infoToastStyle);
        return;
      }

      // ── 200MB limit check ──
      const totalSize = collectedFiles.reduce((sum, f) => sum + f.size, 0);
      if (totalSize > MAX_UPLOAD_SIZE) {
        toast.error(
          `Upload exceeds the 200MB limit. Selected size: ${(totalSize / (1024 * 1024)).toFixed(1)}MB`,
          errorToastStyle
        );
        return;
      }

      await dispatch(
        uploadFiles({
          files: collectedFiles,
          folderId: currentFolderId === rootFolderId ? null : currentFolderId,
          isFolder,
          orgId,
        })
      ).unwrap();
    } catch (error: any) {
      toast.error(error.message || 'Upload failed', errorToastStyle);
    }
  },
  [currentFolderId, readEntry, dispatch, rootFolderId, orgId]
);

  const MAX_UPLOAD_SIZE = 200 * 1024 * 1024;

  const handleUnifiedUpload = useCallback(
  (e: React.ChangeEvent<HTMLInputElement>) => {
    const filteredFiles = e.target.files;
    if (!filteredFiles || filteredFiles.length === 0) return;

    const files = Array.from(filteredFiles);

    // ── 200MB limit check ──
    const totalSize = files.reduce((sum, f) => sum + f.size, 0);
    if (totalSize > MAX_UPLOAD_SIZE) {
      toast.error(
        `Upload exceeds the 200MB limit. Selected size: ${(totalSize / (1024 * 1024)).toFixed(1)}MB`,
        errorToastStyle
      );
      e.target.value = '';
      return;
    }

    const isFolder = files.some(
      (file) => file.webkitRelativePath && file.webkitRelativePath !== ''
    );

    dispatch(
      uploadFiles({
        files,
        folderId: currentFolderId === rootFolderId ? null : currentFolderId,
        isFolder,
        orgId,
      })
    ).finally(() => {});

    e.target.value = '';
  },
  [currentFolderId, dispatch, rootFolderId, orgId]
);

  const handleCreateFile = async () => {
    if (!currentFolderId) return;
    const nameToSubmit = fileName;   // capture before clearing
    const typeToSubmit = fileType;
    setFileName('');
    setFileType('docx');
    setIsTemplate(false);
    setShowCreateFileModal(false);
    await dispatch(createFile({ fileName: nameToSubmit, fileType: typeToSubmit, folderId: currentFolderId, orgId, isTemplate }));
  };

  const normalizedSearch = searchText.trim().toLowerCase();

  const filteredFolders = (folders || []).filter((folder) => {
    if (searchFilter === 'files') return false;
    if (searchFilter === 'category' || searchFilter === 'severity') return false;
    if (!normalizedSearch) return true;
    return folder.name.toLowerCase().includes(normalizedSearch);
  });

  const filteredFiles = (files || []).filter((file) => {
    const nameMatch = file.name?.toLowerCase().includes(normalizedSearch);
    const category = file.metadata?.category?.toLowerCase();
    const severity = file.metadata?.severity?.toLowerCase();

    switch (searchFilter) {
      case 'all':
        return !normalizedSearch || nameMatch;
      case 'folders':
        return false;
      case 'files':
        return !normalizedSearch || nameMatch;
      case 'category':
        if (!normalizedSearch) return Boolean(category);
        return category?.includes(normalizedSearch);
      case 'severity':
        if (!normalizedSearch) return Boolean(severity);
        return severity?.includes(normalizedSearch);
      default:
        return true;
    }
  });

  const isInitialLoad = loading && !filteredFolders.length && !filteredFiles.length;

  return {
    // Selectors / state
    currentOrgName,
    isMobile,
    currentFolderId,
    loading,
    error,
    folderCache,
    selectedFiles,
    organisaitons,
    orgId,
    rootFolderId,
    breadcrumb,
    isInitialLoad,
    user,
    filteredFolders,
    filteredFiles,
    isDragging,
    // Local UI state
    alert,
    fileName,
    setFileName,
    fileType,
    setFileType,
    searchFilter,
    setSearchFilter,
    searchText,
    setSearchText,
    selectedFolder,
    setSelectedFolder,
    selectedFile,
    setSelectedFile,
    selectedDestinationFolder,
    setSelectedDestinationFolder,
    // Modal states
    showCreateModal,
    setShowCreateModal,
    showEditModal,
    setShowEditModal,
    showEditFileModal,
    setShowEditFileModal,
    showDeleteModal,
    setShowDeleteModal,
    showMoveFolderModal,
    setShowMoveFolderModal,
    showMoveFilesModal,
    setShowMoveFilesModal,
    showDeleteFileModal,
    setShowDeleteFileModal,
    showSeverityModal,
    setShowSeverityModal,
    showShareModal,
    setShowShareModal,
    showCreateFileModal,
    setShowCreateFileModal,
    showPolicyShareModal,
    setShowPolicyShareModal,
    showMediaViewer,
    setShowMediaViewer,
    mediaFile,
    setMediaFile,
    // Handlers
    handleShareFile,
    handleDownload,
    handlePolicyShare,
    handleShowSeverity,
    openMoveFolderModal,
    openMoveFilesModal,
    handleFolderDoubleClick,
    handleNavigateHome,
    handleNavigateToBreadcrumb,
    openEditModal,
    openEditFileModal,
    openDeleteModal,
    openAccessModal,
    openDeleteFileModal,
    openFileView,
    handleDragOver,
    handleDragLeave,
    handleDrop,
    handleUnifiedUpload,
    handleCreateFile,
    dispatch,
    setCurrentOrgId,
    resetNavigationToRoot,
    toggleFileSelection,
    downloadFolder,
    handleMoveFile,
    handleShowFileSeverity,
    isTemplate,
    setIsTemplate,
    navigate,
  };
}