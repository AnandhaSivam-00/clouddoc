import { useState, useEffect, useCallback, useMemo } from 'react';
import {
  Edit2, Trash2, Users, FileText, Image, Video, Music, File, ChevronRight, Loader, Share2, Settings, MoreVertical, Search, Filter, Upload, Download,
} from 'lucide-react';
import { Button } from '../../../components/ui/button.tsx';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../../../components/ui/select.tsx';
import { FileShareModal } from '../../../components/FileShareModal.tsx';
import { useDispatch, useSelector } from 'react-redux';
import { useIsMobile, useIsTablet } from '../../../components/ui/use-mobile.ts';
import type { AppDispatch } from '../../../store.ts';
import {
  clearFileSelection,
  toggleFileSelection,
  resetToRoot,
  setCurrentSharedFolderId,
  clearSharedError,
} from '../../../features/sharedwithme/sharedWithMeSlice.ts';
import {
  selectSharedError,
  selectSharedCurrentFolderId,
  selectSharedCurrentFolders,
  selectSharedCurrentFiles,
  selectSharedLoading,
  selectSharedSelectedFiles,
  selectSharedNavigationPath,
} from '../../../features/sharedwithme/sharedWithMeSelectors.ts';
import { selectOrgName } from '../../../features/auth/authSlice.ts';
import { useNavigate, useLocation, useParams } from 'react-router-dom';
import {
  getSharedResourcesWithMe,
  getSharedFolderContents,
  getSharedBreadcrumb,
  sharedUploadFiles,
  sharedDownloadFolder,
  sharedDownloadFile,
} from '../../../features/sharedwithme/sharedWithMeApi.ts';
import { formatFileSize } from '../../../utils/formatFileSize.ts';
import { FileSeverityCategoryModal } from '../../../components/FileSeverityCategoryModal.tsx';
import { Popover, PopoverContent, PopoverTrigger } from '../../../components/ui/popover.tsx';
import { MenuItem } from '../../../components/ui/menu-item.tsx';
import { Tooltip, TooltipContent, TooltipTrigger } from '../../../components/ui/tooltip.tsx';
import { Input } from '../../../components/ui/input.tsx';
import { toast } from '../../../components/ui/sonner.tsx';
import { errorToastStyle, warningToastStyle } from '../../../utils/toastBgColors.tsx';
import { EditFileModal } from '../../folder-management/modals/EditFileModal.tsx';
import { DeleteFileModal } from '../../folder-management/modals/DeleteFileModal.tsx';
import { SharedFileItem, SharedFolderItem, SharedResourceType } from '../../../features/sharedwithme/sharedWithMeTypes.ts';
import { setPermissionsFlowPersist } from '../../../features/permissions/permissionsSlice.ts';
import { DeleteFolderModal } from '../../folder-management/modals/DeleteFolderModal.tsx';
import { EditFolderModal } from '../../folder-management/modals/EditFolderModal.tsx';
import { MediaViewerDialog } from '../../../components/MediaViewDialog.tsx';
import { useFolderManagement } from '../../folder-management/hooks/useFolderManagement.ts';
import { GlassFolderIcon } from '../../../assets/Icons/Icons.tsx';
import { getFileIcon } from '../../folder-management/utils/folderManagementUtils.tsx';

type SearchFilter = 'all' | 'folders' | 'files' | 'category' | 'severity';

type FolderWithType = SharedFolderItem & { _itemType: 'folder' };
type FileWithType = SharedFileItem & { _itemType: 'file' };
type MixedItem = FolderWithType | FileWithType;

export function SharedWithMe() {
  const currentOrgName = useSelector(selectOrgName);
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const location = useLocation();
  const { folderId: urlFolderId } = useParams<{ folderId?: string }>();
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();

  const currentFolderId = useSelector(selectSharedCurrentFolderId);
  const folders = useSelector(selectSharedCurrentFolders);
  const files = useSelector(selectSharedCurrentFiles);
  const loading = useSelector(selectSharedLoading);
  const error = useSelector(selectSharedError);
  const selectedFiles = useSelector(selectSharedSelectedFiles);
  const navigationPath = useSelector(selectSharedNavigationPath);

  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [selectedFolder, setSelectedFolder] = useState<any>(null);
  const [searchFilter, setSearchFilter] = useState<SearchFilter>('all');
  const [searchText, setSearchText] = useState('');
  const [showShareModal, setShowShareModal] = useState(false);
  const [showEditFileModal, setShowEditFileModal] = useState(false);
  const [showDeleteFileModal, setShowDeleteFileModal] = useState(false);
  const [showSeverityModal, setShowSeverityModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState<SharedFileItem | null>(null);

  const { showMediaViewer, setShowMediaViewer, mediaFile, setMediaFile } = useFolderManagement();

  // ── Init ──
  useEffect(() => {
    dispatch(clearFileSelection());
    if (!urlFolderId) {
      dispatch(resetToRoot());
      dispatch(getSharedResourcesWithMe());
      return;
    }
    dispatch(setCurrentSharedFolderId(urlFolderId));
    dispatch(getSharedFolderContents({ folderId: urlFolderId }));
    dispatch(getSharedBreadcrumb({ folderId: urlFolderId }));
  }, [urlFolderId, dispatch]);

  // ── Error handling ──
  useEffect(() => {
    if (error) {
      error === 'Invalid resource ID format'
        ? toast.error("You can't upload file or folder directly to shared with me", errorToastStyle)
        : toast.error(error, errorToastStyle);
      const timer = setTimeout(() => dispatch(clearSharedError()), 3000);
      return () => clearTimeout(timer);
    }
  }, [error, dispatch]);

  // ── Helpers ──
  const formatExpiry = (expiredAt: string | Date | null | undefined): string => {
    if (!expiredAt) return 'Never';
    const date = expiredAt instanceof Date ? expiredAt : new Date(expiredAt);
    if (Number.isNaN(date.getTime())) return 'Never';
    return date.toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });
  };

  const formatDate = (dateString: string) =>
    new Date(dateString).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit', year: 'numeric' });

  const isRecentlyShared = (sharedAt?: string) => {
  if (!sharedAt) return false;

  const sharedTime = new Date(sharedAt).getTime();
  if (isNaN(sharedTime)) return false;

  const ONE_DAY = 24 * 60 * 60 * 1000;

  return Date.now() - sharedTime <= ONE_DAY;
};


  const getSharedByName = (sharedBy?: SharedFolderItem['sharedBy'] | SharedFileItem['sharedBy']) => {
    if (!sharedBy) return 'Unknown';
    return sharedBy.firstName && sharedBy.lastName
      ? `${sharedBy.firstName} ${sharedBy.lastName}`.trim()
      : sharedBy.firstName || sharedBy.lastName || 'Unknown';
  };

  const getSeverityDot = (severity?: string) => {
    if (!severity) return null;
    const colorMap: Record<string, string> = {
      info: 'bg-blue-400', standard: 'bg-green-400', high: 'bg-orange-400', critical: 'bg-red-500',
    };
    const labelMap: Record<string, string> = {
      info: 'Info', standard: 'Standard', high: 'High', critical: 'Critical',
    };
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className={`inline-block w-2.5 h-2.5 rounded-full ${colorMap[severity]} shrink-0 cursor-default`} />
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={6}>
          <span className="text-xs font-medium">Severity: {labelMap[severity]}</span>
        </TooltipContent>
      </Tooltip>
    );
  };

  const getCategoryBadge = (category?: string) => {
    if (!category) return null;
    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <span className="ml-2 px-2 py-0.5 text-[10px] font-medium rounded-md border border-white/10 bg-white/5 text-gray-300 whitespace-nowrap cursor-default">
            {category}
          </span>
        </TooltipTrigger>
        <TooltipContent side="top" sideOffset={6}>
          <span className="text-xs font-medium">Category: {category}</span>
        </TooltipContent>
      </Tooltip>
    );
  };

  // Add this component above SharedWithMe (or in a separate file)
function SharedWithMeSkeleton({ isMobile }: { isMobile: boolean }) {
  if (isMobile) {
    return (
      <div className="min-h-screen w-full px-4 py-4 space-y-4">
        {/* Header */}
        <div className="space-y-2">
          <div className="h-8 w-40 rounded-lg bg-white/10 animate-pulse" />
          <div className="h-4 w-64 rounded bg-white/5 animate-pulse" />
        </div>

        {/* Breadcrumb */}
        <div className="flex items-center gap-2">
          <div className="h-4 w-28 rounded bg-white/10 animate-pulse" />
        </div>

        {/* Toolbar */}
        <div className="flex flex-col gap-2">
          <div className="h-9 w-full rounded-lg bg-white/10 animate-pulse" />
          <div className="h-7 w-full rounded-lg bg-white/10 animate-pulse" />
          <div className="flex gap-1">
            <div className="h-8 flex-1 rounded-lg bg-white/10 animate-pulse" />
            <div className="h-8 flex-1 rounded-lg bg-white/10 animate-pulse" />
          </div>
        </div>

        {/* Cards */}
        <div className="bg-[#1a1a2e]/60 rounded-2xl border border-white/10 p-3 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="rounded-2xl bg-[#111322]/80 border border-white/10 p-4 flex flex-col gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-white/10 animate-pulse shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 rounded bg-white/10 animate-pulse" style={{ width: `${50 + ((i * 23) % 40)}%` }} />
                  <div className="h-3 w-32 rounded bg-white/5 animate-pulse" />
                </div>
              </div>
              <div className="flex justify-between">
                <div className="h-3 w-24 rounded bg-white/5 animate-pulse" />
                <div className="h-3 w-20 rounded bg-white/5 animate-pulse" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full px-6 py-6 space-y-6">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="space-y-2">
          <div className="h-9 w-52 rounded-lg bg-white/10 animate-pulse" />
          <div className="h-4 w-72 rounded bg-white/5 animate-pulse" />
        </div>
      </div>

      {/* Breadcrumb */}
      <div className="flex items-center gap-2">
        <div className="h-4 w-28 rounded bg-white/10 animate-pulse" />
      </div>

      {/* Toolbar */}
      <div className="flex gap-3 items-center px-4 py-4">
        <div className="flex-1 h-12 rounded-lg bg-white/10 animate-pulse" />
        <div className="h-12 w-48 rounded-lg bg-white/10 animate-pulse" />
        <div className="h-10 w-32 rounded-lg bg-white/10 animate-pulse" />
        <div className="h-10 w-36 rounded-lg bg-white/10 animate-pulse" />
      </div>

      {/* Table */}
      <div className="bg-[#1a1a2e]/60 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden">
        {/* Table header */}
        <div className="grid grid-cols-[45px_4px_80px_1fr_140px_100px_180px_100px_120px] pl-8 py-4 border-b border-white/10 bg-white/5 items-center gap-2">
          {[30, 0, 40, 180, 70, 50, 80, 60, 50].map((w, i) =>
            w > 0 ? (
              <div key={i} className="h-3 rounded bg-white/10 animate-pulse" style={{ width: w, maxWidth: '100%' }} />
            ) : (
              <span key={i} />
            )
          )}
        </div>

        {/* Rows */}
        <div className="divide-y divide-white/5">
          {Array.from({ length: 7 }).map((_, i) => (
            <div
              key={i}
              className="grid grid-cols-[45px_4px_80px_1fr_140px_100px_180px_100px_120px] pl-8 py-4 items-center gap-2"
            >
              <div className="h-4 w-4 rounded bg-white/10 animate-pulse mx-auto" />
              <span />
              <div className="h-6 w-6 rounded-md bg-white/10 animate-pulse mx-auto" />
              <div
                className="h-4 rounded bg-white/10 animate-pulse"
                style={{ width: `${45 + ((i * 31) % 45)}%` }}
              />
              <div className="h-3 w-20 rounded bg-white/10 animate-pulse mx-auto" />
              <div className="h-3 w-14 rounded bg-white/10 animate-pulse ml-auto" />
              <div className="h-3 w-24 rounded bg-white/10 animate-pulse mx-auto" />
              <div className="h-3 w-16 rounded bg-white/10 animate-pulse mx-auto" />
              <div className="h-7 w-7 rounded-full bg-white/10 animate-pulse mx-auto" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

  // ── Navigation ──
  const handleFolderDoubleClick = useCallback((folder: SharedFolderItem) => {
    if (!folder.permissions.canView) {
      toast.error("You don't have permission to view this folder", errorToastStyle);
      return;
    }
    dispatch(clearFileSelection());
    const basePath = location.pathname.split('/shared')[0];
    navigate(`${basePath}/shared/${folder._id}`);
  }, [navigate, location.pathname, dispatch]);

  const handleNavigateToBreadcrumb = useCallback((index: number) => {
    dispatch(clearFileSelection());
    const basePath = location.pathname.split('/shared')[0];
    if (index === -1) { navigate(`${basePath}/shared`); return; }
    const target = navigationPath[index];
    if (target?._id) navigate(`${basePath}/shared/${target._id}`);
  }, [navigationPath, navigate, location.pathname, dispatch]);

  // ── Upload ──
  const MAX_UPLOAD_SIZE = 200 * 1024 * 1024;

const handleUnifiedUpload = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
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

  const isFolder = files.some((f) => f.webkitRelativePath && f.webkitRelativePath !== '');
  dispatch(sharedUploadFiles({ files, folderId: currentFolderId!, isFolder }))
    .finally(() => dispatch(getSharedFolderContents({ folderId: currentFolderId! })));
  e.target.value = '';
}, [currentFolderId, dispatch]);

  // ── Modals ──
  const openEditModal = useCallback((folder: SharedFolderItem) => { setSelectedFolder(folder); setShowEditModal(true); }, []);
  const openDeleteModal = useCallback((folder: SharedFolderItem) => { setSelectedFolder(folder); setShowDeleteModal(true); }, []);

  const openEditFileModal = useCallback((file: SharedFileItem) => {
    if (!file.permissions.canEdit) { toast.error("You don't have permission to edit this file", errorToastStyle); return; }
    setSelectedFile(file); setShowEditFileModal(true);
  }, []);

  const openDeleteFileModal = useCallback((file: SharedFileItem) => {
    if (!file.permissions.canDelete) { toast.error("You don't have permission to delete this file", errorToastStyle); return; }
    setSelectedFile(file); setShowDeleteFileModal(true);
  }, []);

  const handleShareFile = useCallback((file: SharedFileItem) => { setSelectedFile(file); setShowShareModal(true); }, []);

  const handleShowSeverity = useCallback(() => {
    if (selectedFiles.length === 0) { toast.warning('No files selected', warningToastStyle); return; }
    setShowSeverityModal(true);
  }, [selectedFiles.length]);

  const openAccessModal = useCallback((resource: SharedResourceType) => {
    dispatch(setPermissionsFlowPersist({
      selectedResources: [resource.data], selectedUsers: [], selectedCapabilities: [],
      overrideParent: false, expirationDate: '', lastestStep: 2,
    }));
    const formattedLocation = location.pathname.split('/shared');
    navigate(`${formattedLocation[0]}/access/permissions-flow?opt=bulk&id=${resource.data.resourceId}`);
  }, [dispatch, navigate, location.pathname]);

  const openFileView = useCallback(
    (file: any) => {
      if (!file.permissions.canView) { toast.error("You don't have permission to view this file", errorToastStyle); return; }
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

  const refreshCurrentFolder = useCallback(() => {
    if (currentFolderId === 'shared-root') dispatch(getSharedResourcesWithMe());
    else dispatch(getSharedFolderContents({ folderId: currentFolderId }));
  }, [currentFolderId, dispatch]);

  // ── Merged + sorted filtered items ──
  const filteredItems = useMemo((): MixedItem[] => {
    const normalizedSearch = searchText.trim().toLowerCase();

    const allFolders: FolderWithType[] = (folders || []).map((f) => ({ ...f, _itemType: 'folder' as const }));
    const allFiles: FileWithType[] = (files || []).map((f) => ({ ...f, _itemType: 'file' as const }));

    let merged: MixedItem[] = [];

    switch (searchFilter) {
      case 'folders':
        merged = allFolders.filter((f) => !normalizedSearch || f.name.toLowerCase().includes(normalizedSearch));
        break;
      case 'files':
        merged = allFiles.filter((f) => !normalizedSearch || f.name.toLowerCase().includes(normalizedSearch));
        break;
      case 'category':
        merged = allFiles.filter((f) => {
          const cat = f.metadata?.category?.toLowerCase();
          return normalizedSearch ? cat?.includes(normalizedSearch) : Boolean(cat);
        });
        break;
      case 'severity':
        merged = allFiles.filter((f) => {
          const sev = f.metadata?.severity?.toLowerCase();
          return normalizedSearch ? sev?.includes(normalizedSearch) : Boolean(sev);
        });
        break;
      case 'all':
      default:
        const matchedFolders = allFolders.filter((f) => !normalizedSearch || f.name.toLowerCase().includes(normalizedSearch));
        const matchedFiles = allFiles.filter((f) => !normalizedSearch || f.name.toLowerCase().includes(normalizedSearch));
        merged = [...matchedFolders, ...matchedFiles];
        break;
    }

    // Sort by sharedAt descending — most recently shared first
    return merged.sort((a, b) => {
      const dateA = a.sharedAt ? new Date(a.sharedAt).getTime() : 0;
      const dateB = b.sharedAt ? new Date(b.sharedAt).getTime() : 0;
      return dateB - dateA;
    });
  }, [folders, files, searchFilter, searchText]);

  const isInitialLoad = loading && filteredItems.length === 0;

  if (isInitialLoad) {
  return <SharedWithMeSkeleton isMobile={isMobile} />;
  }

  const breadcrumbItems = [
    { _id: 'shared-root', name: 'Shared With Me', index: -1 },
    ...navigationPath.map((item, index) => ({ ...item, index })),
  ];

  const gridClass = isTablet
    ? 'grid-cols-[45px_4px_80px_1fr_100px]'
    : 'grid-cols-[45px_4px_80px_1fr_140px_100px_180px_100px_120px]';

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a0f] via-[#0f0f1a] to-[#0a0a0f]">

      <div className={isMobile ? 'px-4 py-4' : 'px-6 py-6'}>
        {/* Header */}
        <div className="flex items-start justify-between mb-6">
          <div>
            <h1 className={`${isMobile ? 'text-2xl' : 'text-3xl'} mb-2 font-bold text-white`}>Shared With Me</h1>
            <p className="text-gray-400 text-sm">
              Access files and folders shared by your team
              {currentOrgName && <span className="ml-2 text-[#FF7619]">• {currentOrgName}</span>}
            </p>
          </div>
        </div>

        {/* Breadcrumb */}
        <div className={`mb-6 flex items-center gap-2 ${isMobile ? 'text-xs flex-wrap' : 'text-sm flex-wrap'}`}>
          {breadcrumbItems.map((item, idx) => (
            <span key={item._id + idx} className="flex items-center gap-2">
              {idx > 0 && <ChevronRight className={isMobile ? 'w-3 h-3' : 'w-4 h-4'} style={{ color: '#4b5563' }} />}
              <button onClick={() => handleNavigateToBreadcrumb(item.index)} className="text-gray-400 hover:text-[#FF7619] transition-colors">
                {item.name}
              </button>
            </span>
          ))}
        </div>

        {/* Search & Filter Bar */}
        <div className={`${isMobile ? 'px-0 pb-4' : 'px-4 py-4'} flex ${isMobile ? 'flex-col gap-2' : 'gap-3 justify-between items-center'}`}>
          <div className={`${isMobile ? 'w-full mb-2' : 'flex gap-4 flex-1'}`}>
            <div className={`${isMobile ? 'mb-2' : 'flex-1'} relative`}>
              <Search className={`absolute left-2 top-1/2 transform -translate-y-1/2 ${isMobile ? 'w-3 h-3' : 'w-5 h-5'} text-gray-400`} />
              <Input
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                type="text"
                placeholder={isMobile ? 'Search...' : 'Search…'}
                className={`w-full ${isMobile ? 'pl-7 h-9 text-xs px-7' : 'pl-11 h-12 text-base'} bg-[#1a1a2e]/60 border-white/10 text-white placeholder:text-gray-500 rounded-lg`}
              />
            </div>
            <Select value={searchFilter} onValueChange={(value) => setSearchFilter(value as SearchFilter)}>
              <SelectTrigger className={`${isMobile ? 'w-full h-7 text-xs' : 'w-48 h-12! text-base'} bg-white/5 border-white/10 text-white`}>
                <Filter className={`${isMobile ? 'w-3 h-3' : 'w-4 h-4'} mr-1`} />
                <SelectValue placeholder="Filter by" />
              </SelectTrigger>
              <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
                <SelectItem value="all">All</SelectItem>
                <SelectItem value="folders">Folders</SelectItem>
                <SelectItem value="files">Files</SelectItem>
                <SelectItem value="category">Category</SelectItem>
                <SelectItem value="severity">Severity</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className={`flex ${isMobile ? 'gap-1 w-full' : 'gap-4'}`}>
            <input id="fileUpload" type="file" multiple onChange={handleUnifiedUpload} className="hidden" />
            <input id="folderUpload" type="file" multiple {...({ webkitdirectory: '', directory: '' } as any)} onChange={handleUnifiedUpload} className="hidden" />

            <label htmlFor="fileUpload" className="cursor-pointer flex-1">
              <div className={`${isMobile ? 'h-8 px-2 text-xs' : 'h-10 px-4 text-sm'} rounded-lg text-white font-medium flex items-center justify-center`}
                style={{ backgroundColor: '#FF7619', boxShadow: '0 4px 10px -2px rgba(255, 118, 25, 0.3)' }}>
                <Upload className={`${isMobile ? 'w-3 h-3 mr-1' : 'w-4 h-4 mr-2'}`} />
                {isMobile ? 'File' : 'Upload File'}
              </div>
            </label>
            <label htmlFor="folderUpload" className="cursor-pointer flex-1">
              <div className={`${isMobile ? 'h-8 px-2 text-xs' : 'h-10 w-40 px-4 text-sm'} rounded-lg text-white font-medium flex items-center justify-center`}
                style={{ backgroundColor: '#FF7619', boxShadow: '0 4px 10px -2px rgba(255, 118, 25, 0.3)' }}>
                <Upload className={`${isMobile ? 'w-3 h-3 mr-1' : 'w-4 h-4 mr-2'}`} />
                {isMobile ? 'Folder' : 'Upload Folder'}
              </div>
            </label>

            {selectedFiles.length > 0 && (
              <Button onClick={handleShowSeverity} className={`flex items-center rounded-lg ${isMobile ? 'text-xs h-8 px-2' : 'text-sm h-10'} gap-1 bg-[#FF7619] text-white`}>
                <Settings className={isMobile ? 'w-3 h-3' : 'w-4 h-4'} />
                Settings
              </Button>
            )}
          </div>
        </div>

        {/* Content */}
        <div className="bg-[#1a1a2e]/60 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden">

          {/* ── MOBILE ── */}
          {isMobile && (
            <div className="p-3 space-y-3">
              {filteredItems.length === 0 && (
                <div className="flex flex-col items-center justify-center py-10 text-gray-400">
                  <FileText className="w-10 h-10 mb-3 text-gray-500" />
                  <p className="text-sm font-medium text-gray-300">No shared resources</p>
                  <p className="text-xs text-gray-500 mt-1">No files or folders have been shared with you yet</p>
                </div>
              )}

              {filteredItems.map((item) => {
                const sharedByName = getSharedByName(item.sharedBy);

                if (item._itemType === 'folder') {
                  const folder = item as FolderWithType;
                  return (
                    <div key={folder._id} onClick={() => handleFolderDoubleClick(folder)}
                      className="w-full rounded-2xl bg-[#111322]/80 border border-white/10 p-4 flex flex-col gap-3 cursor-pointer">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-orange-500/25 to-orange-600/25 flex items-center justify-center shrink-0">
                          <GlassFolderIcon width={24} height={24} />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <p className="text-white text-sm font-medium truncate">{folder.name}</p>
                            {isRecentlyShared(folder.sharedAt) && (
                              <span className="shrink-0 text-[9px] px-1.5 py-0.5 rounded-full bg-green-500/15 text-green-400 border border-green-500/20 font-semibold">New</span>
                            )}
                          </div>
                          <p className="text-xs text-gray-400 mt-1">{formatDate(folder.createdAt)} • {formatFileSize(folder.size || 0)}</p>
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs text-gray-400">
                        <span>Shared by {sharedByName}</span>
                        <span>Expires {formatExpiry(folder.expiredAt)}</span>
                      </div>
                      {folder.permissions.canView && (
                        <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                          {folder.permissions.canEdit && (
                            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); openEditModal(folder); }} className="w-8 h-8 rounded-lg hover:bg-white/10 text-gray-300 hover:text-white">
                              <Edit2 className="w-4 h-4" />
                            </Button>
                          )}
                          {folder.permissions.canManage && (
                            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); openAccessModal({ type: 'folder', data: { resourceId: folder._id, resourceName: folder.name, resourceType: 'folder', createdBy: folder.createdBy, updatedBy: folder.updatedBy, createdAt: folder.createdAt, updatedAt: folder.updatedAt } }); }} className="w-8 h-8 rounded-lg hover:bg-white/10 text-gray-300 hover:text-white">
                              <Users className="w-4 h-4" />
                            </Button>
                          )}
                          {folder.permissions.canDownload && (
                            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); dispatch(sharedDownloadFolder({ folderId: folder._id, folderName: folder.name })); }} className="w-8 h-8 rounded-lg hover:bg-white/10 text-gray-300 hover:text-white">
                              <Download className="w-4 h-4" />
                            </Button>
                          )}
                          {folder.permissions.canDelete && (
                            <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); openDeleteModal(folder); }} className="w-8 h-8 rounded-lg hover:bg-red-500/20 text-gray-300 hover:text-red-400">
                              <Trash2 className="w-4 h-4" />
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  );
                }

                // File card
                const file = item as FileWithType;
                console.log(file);
                return (
                  <div key={file._id} onClick={() => openFileView(file)}
                    className="w-full rounded-2xl bg-[#111322]/80 border border-white/10 p-4 flex flex-col gap-3 cursor-pointer">
                    <div className="flex items-center gap-3">
                      <div className="w-9 h-9 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
                        {getFileIcon(file.fileType)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <p className="text-white text-sm font-medium truncate">{file.name}</p>
                            </TooltipTrigger>
                            <TooltipContent side="top" sideOffset={6}><span className="max-w-xs break-all">{file.name}</span></TooltipContent>
                          </Tooltip>
                          {isRecentlyShared(file.sharedAt) && (
                            <span className="shrink-0 text-[9px] px-1.5 py-0.5 rounded-full bg-green-500/15 text-green-400 border border-green-500/20 font-semibold">New</span>
                          )}
                        </div>
                        <div className="flex items-center gap-2 mt-1">
                          {getSeverityDot(file.metadata?.severity)}
                          {getCategoryBadge(file.metadata?.category)}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>{formatDate(file.uploadedDate)}</span>
                      <span>{file.fileSize ? `${(file.fileSize / 1024).toFixed(2)} KB` : 'N/A'}</span>
                    </div>
                    <div className="flex items-center justify-between text-xs text-gray-400">
                      <span>Shared by {sharedByName}</span>
                      <span>Expires {formatExpiry(file.expiredAt)}</span>
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-white/10">
                      {file.permissions.canEdit && (
                        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); openEditFileModal(file); }} className="w-8 h-8 rounded-lg hover:bg-white/10 text-gray-300 hover:text-white">
                          <Edit2 className="w-4 h-4" />
                        </Button>
                      )}
                      {file.permissions.canManage && (
                        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); openAccessModal({ type: 'file', data: { resourceId: file._id, resourceName: file.name, resourceType: 'file', createdBy: file.createdBy, updatedBy: file.updatedBy, mimeType: file.mimeType, fileSize: file.fileSize } }); }} className="w-8 h-8 rounded-lg hover:bg-white/10 text-gray-300 hover:text-white">
                          <Users className="w-4 h-4" />
                        </Button>
                      )}
                      {file.permissions.canShare && (
                        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); handleShareFile(file); }} className="w-8 h-8 rounded-lg hover:bg-white/10 text-gray-300 hover:text-white">
                          <Share2 className="w-4 h-4" />
                        </Button>
                      )}
                      {file.permissions.canDownload && (
                        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); dispatch(sharedDownloadFile({ fileId: file._id, fileName: file.name })); }} className="w-8 h-8 rounded-lg hover:bg-white/10 text-gray-300 hover:text-white">
                          <Download className="w-4 h-4" />
                        </Button>
                      )}
                      {file.permissions.canDelete && (
                        <Button variant="ghost" size="icon" onClick={(e) => { e.stopPropagation(); openDeleteFileModal(file); }} className="w-8 h-8 rounded-lg hover:bg-red-500/20 text-gray-300 hover:text-red-400">
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* ── DESKTOP ── */}
          {!isMobile && (
            <div>
              {/* Table Header */}
              <div className={`grid pl-8 py-4 border-b border-white/10 bg-white/5 items-center ${gridClass}`}>
                <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Select</span>
                <span></span>
                <span className="flex justify-center text-xs font-semibold text-gray-300 uppercase tracking-wider">Type</span>
                <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider">Name</span>
                {!isTablet && (
                  <>
                    <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider text-center">Modified</span>
                    <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider text-right pr-3">Size</span>
                    <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider text-center">Shared By</span>
                    <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider text-center">Expires</span>
                  </>
                )}
                <span className="text-xs font-semibold text-gray-300 uppercase tracking-wider text-center">Actions</span>
              </div>

              {/* Rows */}
              <div className="divide-y divide-white/5">
                {filteredItems.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-20 text-gray-400">
                    <FileText className="w-12 h-12 mb-4 text-gray-500" />
                    <p className="text-lg font-medium text-gray-300">No shared resources</p>
                    <p className="text-sm text-gray-500 mt-1">No files or folders have been shared with you yet</p>
                  </div>
                )}

                {filteredItems.map((item) => {
                  const sharedByName = getSharedByName(item.sharedBy);

                  if (item._itemType === 'folder') {
                    const folder = item as FolderWithType;
                    return (
                      <div key={folder._id} onClick={() => handleFolderDoubleClick(folder)}
                        className={`grid pl-8 py-4 items-center hover:bg-white/5 transition-all cursor-pointer group ${gridClass}`}>
                        <div></div>
                        <span></span>
                        <div className="flex justify-center">
                          <GlassFolderIcon width={24} height={24} />
                        </div>
                        <div className="min-w-0 pr-6 flex items-center gap-2">
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="text-white text-sm font-medium truncate group-hover:text-[#FF7619] transition-colors">
                                {folder.name}
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="top" sideOffset={6}><span className="max-w-xs break-all">{folder.name}</span></TooltipContent>
                          </Tooltip>
                          {isRecentlyShared(folder.sharedAt) && (
                            <span className="shrink-0 text-[9px] px-1.5 py-0.5 rounded-full bg-green-500/15 text-green-400 border border-green-500/20 font-semibold uppercase tracking-wide">New</span>
                          )}
                        </div>
                        {!isTablet && (
                          <>
                            <div className="text-center text-xs text-gray-400">{formatDate(folder.createdAt)}</div>
                            <div className="text-right text-xs text-gray-400">{formatFileSize(folder.size || 0)}</div>
                            <div className="text-center text-xs text-gray-400">{sharedByName}</div>
                            <div className="text-center text-xs text-gray-400">{formatExpiry(folder.expiredAt)}</div>
                          </>
                        )}
                        <div className="flex justify-center" onClick={(e) => e.stopPropagation()}>
                          {folder.permissions.canView && (
                            <Popover>
                              <PopoverTrigger asChild>
                                <Button variant="ghost" size="icon" className="text-white hover:text-orange-400"><MoreVertical className="w-4 h-4" /></Button>
                              </PopoverTrigger>
                              <PopoverContent align="end" side="bottom" className="w-44 p-1 bg-[#1a1a2e] border border-white/10">
                                {folder.permissions.canEdit && <MenuItem icon={<Edit2 className="w-4 h-4" />} label="Edit" onClick={() => openEditModal(folder)} />}
                                {folder.permissions.canManage && <MenuItem icon={<Users className="w-4 h-4" />} label="Manage Access" onClick={() => openAccessModal({ type: 'folder', data: { resourceId: folder._id, resourceName: folder.name, resourceType: 'folder', createdBy: folder.createdBy, updatedBy: folder.updatedBy, createdAt: folder.createdAt, updatedAt: folder.updatedAt } })} />}
                                {folder.permissions.canDownload && <MenuItem icon={<Download className="w-4 h-4" />} label="Download" onClick={() => dispatch(sharedDownloadFolder({ folderId: folder._id, folderName: folder.name }))} />}
                                {folder.permissions.canDelete && <MenuItem icon={<Trash2 className="w-4 h-4 text-red-400" />} label="Delete" danger onClick={() => openDeleteModal(folder)} />}
                              </PopoverContent>
                            </Popover>
                          )}
                        </div>
                      </div>
                    );
                  }

                  // File row
                  const file = item as FileWithType;
                  return (
                    <div key={file._id} onClick={() => openFileView(file)}
                      className={`grid pl-8 py-4 items-center hover:bg-white/5 transition-all cursor-pointer group ${gridClass}`}>
                      <div className="flex justify-center">
                        {file.permissions.canEdit && (
                          <input type="checkbox" checked={selectedFiles.includes(file._id)} onChange={() => dispatch(toggleFileSelection(file._id))} onClick={(e) => e.stopPropagation()} className="accent-[#FF7619] cursor-pointer" />
                        )}
                      </div>
                      <div className="flex">{getSeverityDot(file.metadata?.severity)}</div>
                      <div className="flex justify-center">
                        <div className="w-8 h-8 rounded bg-white/5 flex items-center justify-center group-hover:bg-white/10 transition-colors">
                          {getFileIcon(file.fileType)}
                        </div>
                      </div>
                      <div className="min-w-0 pr-6 flex items-center gap-2">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="text-white text-sm font-medium truncate group-hover:text-[#FF7619] transition-colors cursor-default block max-w-full">
                              {file.name}
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="top" sideOffset={6}><span className="max-w-sm break-all">{file.name}</span></TooltipContent>
                        </Tooltip>
                        {isRecentlyShared(file.sharedAt) && (
                          <span className="shrink-0 text-[9px] px-1.5 py-0.5 rounded-full bg-green-500/15 text-green-400 border border-green-500/20 font-semibold uppercase tracking-wide">New</span>
                        )}
                        {getCategoryBadge(file.metadata?.category)}
                      </div>
                      {!isTablet && (
                        <>
                          <div className="text-center text-xs text-gray-400">{formatDate(file.uploadedDate)}</div>
                          <div className="text-right text-xs text-gray-400">{file.fileSize ? `${(file.fileSize / 1024).toFixed(2)} KB` : 'N/A'}</div>
                          <div className="text-center text-xs text-gray-400">{sharedByName}</div>
                          <div className="text-center text-xs text-gray-400">{formatExpiry(file.expiredAt)}</div>
                        </>
                      )}
                      <div className="flex justify-center" onClick={(e) => e.stopPropagation()}>
                        {file.permissions.canView && (
                          <Popover>
                            <PopoverTrigger asChild>
                              <Button variant="ghost" size="icon" className="text-white hover:text-orange-400"><MoreVertical className="w-4 h-4" /></Button>
                            </PopoverTrigger>
                            <PopoverContent align="end" side="bottom" className="w-44 p-1 bg-[#1a1a2e] border border-white/10">
                              {file.permissions.canEdit && <MenuItem icon={<Edit2 className="w-4 h-4" />} label="Edit" onClick={() => openEditFileModal(file)} />}
                              {file.permissions.canManage && <MenuItem icon={<Users className="w-4 h-4" />} label="Manage Access" onClick={() => openAccessModal({ type: 'file', data: { resourceId: file._id, resourceName: file.name, resourceType: 'file', createdBy: file.createdBy, updatedBy: file.updatedBy, mimeType: file.mimeType, fileSize: file.fileSize } })} />}
                              {file.permissions.canShare && <MenuItem icon={<Share2 className="w-4 h-4" />} label="Share" onClick={() => handleShareFile(file)} />}
                              {file.permissions.canDownload && <MenuItem icon={<Download className="w-4 h-4" />} label="Download" onClick={() => dispatch(sharedDownloadFile({ fileId: file._id, fileName: file.name }))} />}
                              {file.permissions.canDelete && <MenuItem icon={<Trash2 className="w-4 h-4 text-red-400" />} label="Delete" danger onClick={() => openDeleteFileModal(file)} />}
                            </PopoverContent>
                          </Popover>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <EditFileModal
        open={showEditFileModal}
        file={selectedFile}
        onClose={() => { setShowEditFileModal(false); setSelectedFile(null); refreshCurrentFolder(); }}
      />

      {selectedFile && (
        <FileShareModal
          file={selectedFile}
          isOpen={showShareModal}
          onClose={() => { setShowShareModal(false); setSelectedFile(null); }}
        />
      )}

      <FileSeverityCategoryModal
        isOpen={showSeverityModal}
        onClose={() => setShowSeverityModal(false)}
        selectedFiles={selectedFiles}
      />

      <DeleteFolderModal
        open={showDeleteModal}
        folder={selectedFolder}
        onClose={() => { setShowDeleteModal(false); setSelectedFolder(null); refreshCurrentFolder(); }}
      />

      <EditFolderModal
        open={showEditModal}
        folder={selectedFolder}
        onClose={() => { setShowEditModal(false); setSelectedFolder(null); refreshCurrentFolder(); }}
      />

      <DeleteFileModal
        open={showDeleteFileModal}
        file={selectedFile}
        onClose={() => { setShowDeleteFileModal(false); setSelectedFile(null); refreshCurrentFolder(); }}
      />

      <MediaViewerDialog
        fileId={mediaFile?.id || null}
        fileName={mediaFile?.name}
        isOpen={showMediaViewer}
        onClose={() => {
          setShowMediaViewer(false);
          setMediaFile(null);
        }}
      />
    </div>
  );
}