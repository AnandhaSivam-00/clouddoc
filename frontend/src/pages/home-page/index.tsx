import {
  Files, FolderOpen, Loader, Shield, Users, Building2,
  User, PlusIcon, ArrowUpRight, ChevronDown, ChevronRight, ExternalLink,
} from "lucide-react";
import { useAppSelector, useAppDispatch } from "../../hooks/redux-hooks";
import { authUser } from "../../features/auth/authSlice";
import { useIsMobile, useScreenSize } from "../../components/ui/use-mobile";
import { useEffect, useMemo, useState } from "react";
import { getSharedResourcesWithMe } from "../../features/sharedwithme/sharedWithMeApi";
import { getAllResourcePermissions } from "../../features/permissions/permissionsApi";
import { useSelector } from "react-redux";
import {
  listOrganisation, selectMyResources, selectMyResourcesLoading,
} from "../../features/file-manager/fileManagerSelectors";
import { addMyFolder, addMyFile } from "../../features/file-manager/fileManagerSlice";
import {
  getMyResources, getRootContents, getFolderContents,
} from "../../features/file-manager/fileManagerApi";
import { resourcesWithPermissionsList } from "../../features/permissions/permissionsSlice";
import { useNavigate, useLocation } from "react-router-dom";
import { RootState } from "../../store";
import { Button } from "../../components/ui/button";
import CreateResourceModal from "./modals/CreateResourceModal";
import { useCreateResource } from "../../hooks/useCreateResource";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../components/ui/tooltip";
import OrgFilter from "../../components/OrgFilter";
import { selectedOrg } from "../../features/auth/authSlice";

// ─── Types ────────────────────────────────────────────────────────────────────
interface SubItem {
  _id: string;
  name: string;
  type: "folder" | "file";
  createdAt?: string;
  updatedAt?: string;
  folderId?: string;
  orgId: string;
  uploadedDate?: string;
  metadata?: { category?: string; severity?: string };
}

interface FolderStackEntry {
  id: string;
  name: string;
  orgId: string;
  subFolders: SubItem[];
  subFiles: SubItem[];
}

type TabType = "my-resources" | "permissioned" | "shared";

export function HomePage() {
  const user = useAppSelector(authUser);
  const isMobile = useIsMobile();
  const screenSize = useScreenSize();
  const role = user?.role || "";
  const loading = useSelector((s: RootState) => s.fileManager.loading);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const selectedOrgId = useAppSelector(selectedOrg);
  const homeOrgId = selectedOrgId === "all" || !selectedOrgId ? null : selectedOrgId;
  const [activeTab, setActiveTab] = useState<TabType>("my-resources");

  // ── Folder drill-down stack ──
  const [folderStack, setFolderStack] = useState<FolderStackEntry[]>([]);
  const [stackLoading, setStackLoading] = useState(false);

  const organisations = useSelector(listOrganisation);
  const resourcesWithPerms = useSelector(resourcesWithPermissionsList);
  const sharedWithMeCache = useSelector((s: RootState) => s.sharedWithMe.folderCache["shared-root"]);
  const sharedWithMeLoading = useSelector((s: RootState) => s.sharedWithMe.loading);
  const rootId = useSelector((s: RootState) => s.fileManager.rootFolderId);

  const myResources = useSelector(selectMyResources);
  const myFolders = myResources?.folders ?? [];
  const myFiles = myResources?.files ?? [];
  const myResourcesLoading = useSelector(selectMyResourcesLoading);

  const {
    createResourceModalOpen,
    setCreateResourceModalOpen,
    selectedResource,
    setSelectedResource,
    folderName,
    setFolderName,
    fileName,
    setFileName,
    fileType,
    setFileType,
    handleCreateFolder,
    handleCreateFile,
    handleResourceUpload,
    alert,
  } = useCreateResource();

  const gridCols =
    screenSize === "mobile" ? "grid-cols-2" :
      screenSize === "tablet" ? "grid-cols-3" :
        "grid-cols-4";


  useEffect(() => {
    if (role === "super-admin") {
      dispatch(getAllResourcePermissions({ orgId: homeOrgId ?? undefined, limit: 12 }));
    } else {
      dispatch(getSharedResourcesWithMe());
    }
    dispatch(getMyResources({ orgId: homeOrgId ?? null }));
    if (role !== "super-admin" || homeOrgId) {
    dispatch(getRootContents({ orgId: homeOrgId ?? null }));
    }
    setFolderStack([]);
  }, [role, homeOrgId, dispatch]);

  const basePath = location.pathname.split("/home")[0];

  // Add this component above HomePage
  function HomePageSkeleton({ isMobile, role, gridCols }: {
    isMobile: boolean;
    role: string;
    gridCols: string;
  }) {
    return (
      <div className="space-y-6">
        {/* Header */}
        <div className={`flex gap-4 ${isMobile ? "flex-col" : "flex-row items-start justify-between"}`}>
          <div className="space-y-2">
            <div className="h-7 w-20 rounded-lg bg-white/10 animate-pulse" />
            <div className="h-3 w-64 rounded bg-white/5 animate-pulse" />
          </div>
          {role === "super-admin" && (
            <div className={`h-9 rounded-lg bg-white/10 animate-pulse ${isMobile ? "w-full" : "w-52"}`} />
          )}
        </div>

        {/* Tab bar + button */}
        <div className="relative flex items-center justify-center min-h-[40px]">
          <div className="flex items-center gap-1 bg-white/[0.03] border border-white/8 rounded-xl p-1">
            {[1, 2].map((i) => (
              <div key={i} className="h-8 w-28 rounded-lg bg-white/10 animate-pulse" />
            ))}
          </div>
          <div className="absolute right-0 h-9 w-32 rounded-lg bg-white/10 animate-pulse" />
        </div>

        {/* Sub-section label */}
        <div className="flex items-center gap-2 mb-3">
          <div className="w-px h-3 bg-white/15 rounded-full" />
          <div className="h-3 w-3 rounded bg-white/10 animate-pulse" />
          <div className="h-3 w-16 rounded bg-white/10 animate-pulse" />
        </div>

        {/* Folder cards grid */}
        <div className={`grid gap-3 ${gridCols}`}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div
              key={i}
              className="p-3 rounded-xl bg-[#0f0f1a]/80 border border-white/8 flex flex-col gap-2"
            >
              {/* Icon area */}
              <div className="w-full aspect-square max-h-16 rounded-lg bg-white/10 animate-pulse" />
              {/* Name */}
              <div
                className="h-3 rounded bg-white/10 animate-pulse"
                style={{ width: `${50 + ((i * 19) % 40)}%` }}
              />
              {/* Date */}
              <div className="h-2.5 w-20 rounded bg-white/5 animate-pulse" />
            </div>
          ))}
        </div>

        {/* View all link */}
        <div className="h-3 w-16 rounded bg-white/5 animate-pulse mt-1" />

        {/* Sub-section label — files */}
        <div className="flex items-center gap-2 mt-6 mb-3">
          <div className="w-px h-3 bg-white/15 rounded-full" />
          <div className="h-3 w-3 rounded bg-white/10 animate-pulse" />
          <div className="h-3 w-10 rounded bg-white/10 animate-pulse" />
        </div>

        {/* File cards grid */}
        <div className={`grid gap-3 ${gridCols}`}>
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="p-3 rounded-xl bg-[#0f0f1a]/80 border border-white/8 flex flex-col gap-2"
            >
              <div className="w-full aspect-square max-h-16 rounded-lg bg-white/10 animate-pulse" />
              <div
                className="h-3 rounded bg-white/10 animate-pulse"
                style={{ width: `${45 + ((i * 27) % 45)}%` }}
              />
              <div className="h-2.5 w-16 rounded bg-white/5 animate-pulse" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  // ── Folder stack helpers ──
  const openFolder = async (folderId: string, name: string, orgId: string) => {
    setStackLoading(true);
    try {
      const result = await dispatch(getFolderContents({ folderId })).unwrap();
      if (result?.data) {
        const subFolders = (result.data.childFolders ?? []).map((f: any) => ({ ...f, type: "folder" as const }));
        const subFiles = (result.data.files ?? []).map((f: any) => ({ ...f, type: "file" as const }));
        setFolderStack(prev => [...prev, { id: folderId, name, orgId, subFolders, subFiles }]);
      }
    } catch { }
    finally { setStackLoading(false); }
  };

  const navigateStackTo = (depth: number) => setFolderStack(prev => prev.slice(0, depth + 1));
  const closeStack = () => setFolderStack([]);

  // ── Derived data ──
  const superAdminResources = resourcesWithPerms?.data ?? [];
  const sharedFolders = sharedWithMeCache?.folders ?? [];
  const sharedFiles = sharedWithMeCache?.files ?? [];

  const recentMyFolders = useMemo(() =>
    [...myFolders].sort((a: any, b: any) =>
      new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime()
    ).slice(0, 8),
    [myFolders]);

  const recentMyFiles = useMemo(() =>
    [...myFiles].sort((a: any, b: any) =>
      new Date(b.uploadedDate || b.createdAt || 0).getTime() - new Date(a.uploadedDate || a.createdAt || 0).getTime()
    ).slice(0, 8),
    [myFiles]);

  const recentSharedFolders = useMemo(() =>
    [...sharedFolders].sort((a: any, b: any) =>
      new Date(b.sharedAt || b.createdAt || 0).getTime() - new Date(a.sharedAt || a.createdAt || 0).getTime()
    ),
    [sharedFolders]);

  const recentSharedFiles = useMemo(() =>
    [...sharedFiles].sort((a: any, b: any) =>
      new Date(b.sharedAt || b.createdAt || 0).getTime() - new Date(a.sharedAt || a.createdAt || 0).getTime()
    ),
    [sharedFiles]);

  const isSuperAdminLoading = resourcesWithPerms?.loading;
  const isUserLoading = sharedWithMeLoading || myResourcesLoading;
  const superAdminEmpty = superAdminResources.length === 0;
  const userEmpty = sharedFolders.length === 0 && sharedFiles.length === 0 && myFolders.length === 0 && myFiles.length === 0;

  if (
    (role === "super-admin" ? isSuperAdminLoading : isUserLoading) &&
    (role === "super-admin" ? superAdminEmpty : userEmpty)
  ) {
    return (
      <HomePageSkeleton isMobile={isMobile} role={role} gridCols={gridCols} />
    );
  }

  // ─────────────────────── UI HELPERS ──────────────────────────────────────────

  const SubSectionLabel = ({ label, icon: Icon, iconColor = "text-gray-500" }: {
    label: string; icon: any; iconColor?: string;
  }) => (
    <div className="flex items-center gap-2 mb-3">
      <div className="w-px h-3 bg-white/15 rounded-full" />
      <Icon className={`w-3 h-3 ${iconColor}`} />
      <span className="text-[10px] font-semibold text-gray-500 uppercase tracking-widest">{label}</span>
    </div>
  );

  const EmptySection = ({ message, sub }: { message: string; sub: string }) => (
    <div className="flex flex-col items-center justify-center py-10 rounded-xl border border-dashed border-white/8 bg-white/[0.01]">
      <FolderOpen className="w-6 h-6 text-gray-600 mb-2" />
      <p className="text-gray-500 text-xs font-medium">{message}</p>
      <p className="text-gray-700 text-[10px] mt-0.5">{sub}</p>
    </div>
  );

  // ─────────────────────── TAB BAR ─────────────────────────────────────────────

  const tabs: { id: TabType; label: string; icon: any; show: boolean }[] = [
    { id: "my-resources", label: "My Resources", icon: FolderOpen, show: true },
    { id: "permissioned", label: "Permissioned", icon: Shield, show: role === "super-admin" },
    { id: "shared", label: "Shared With Me", icon: Users, show: role !== "super-admin" },
  ];

  // ─────────────────────── MY RESOURCES CARDS ──────────────────────────────────

  const MyFolderCard = ({ item }: { item: any }) => {
    const isOpen = folderStack.length > 0 && folderStack[0].id === item._id;
    return (
      <div className={`relative group text-left p-3 rounded-xl border transition-all duration-200
        ${isOpen ? "bg-[#1a1a2e] border-[#FF7619]/50" : "bg-[#0f0f1a]/80 border-white/8 hover:border-[#FF7619]/40 hover:bg-[#1a1a2e]"}`}>
        <button
          className="w-full text-left"
          onClick={() => { if (isOpen) closeStack(); else { closeStack(); openFolder(item._id, item.name, item.orgId); } }}
        >
          <div className="w-full aspect-square max-h-16 flex flex-col items-center justify-center rounded-lg bg-white/5 group-hover:bg-white/10 mb-2.5 transition-colors relative">
            <div className={`absolute top-1 right-1 transition-transform duration-200 ${isOpen ? "rotate-180 text-[#FF7619]" : "text-gray-600"}`}>
              <ChevronDown className="w-3 h-3" />
            </div>
            <FolderOpen className={`w-7 h-7 ${isOpen ? "text-[#FF7619]" : "text-orange-400"}`} />
          </div>
          <p className={`text-[11px] font-medium truncate transition-colors leading-snug ${isOpen ? "text-[#FF7619]" : "text-white group-hover:text-[#FF7619]"}`}>
            {item.name}
          </p>
          <p className="text-gray-600 text-[10px] mt-0.5 truncate">
            {item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
          </p>
        </button>
        <div className="absolute bottom-2 right-2 flex items-center gap-1">
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" onClick={(e) => { e.stopPropagation(); navigate(`${basePath}/folders/${item._id}?org=${item.orgId}`); }} className="shadow-lg cursor-pointer shadow-slate-700/30 p-2! h-auto!">
                <ArrowUpRight />
              </Button>
            </TooltipTrigger>
            <TooltipContent>View in Folder Management</TooltipContent>
          </Tooltip>
          <Tooltip>
            <TooltipTrigger asChild>
              <Button
                variant="outline"
                onClick={(e) => {
                  e.stopPropagation();
                  setCreateResourceModalOpen(true);
                  setSelectedResource({ resourceId: item._id, resourceName: item.name, resourceType: "folder", orgId: item.orgId });
                }}
                className="shadow-lg cursor-pointer shadow-slate-700/30 p-2! h-auto!"
              >
                <PlusIcon />
              </Button>
            </TooltipTrigger>
            <TooltipContent>Create inside this folder</TooltipContent>
          </Tooltip>
        </div>
      </div>
    );
  };

  const MyFileCard = ({ item }: { item: any }) => {
    const ext = item.name?.split(".").pop()?.toUpperCase() || "FILE";
    return (
      <div className="relative group text-left p-3 rounded-xl bg-[#0f0f1a]/80 border border-white/8 hover:border-[#FF7619]/40 hover:bg-[#1a1a2e] transition-all duration-200">
        <button className="w-full text-left" onClick={() => {
          navigate(`/file-view/${item._id}`, {
            state: {
              fileName: item.name || item.fileName,
              documentType: item.fileType,
              sharedFile: item.shared || false,
            },
          });
        }}>
          <div className="w-full aspect-square max-h-16 flex flex-col items-center justify-center rounded-lg bg-white/5 group-hover:bg-white/10 mb-2.5 transition-colors">
            <Files className="w-6 h-6 text-blue-400" />
            <span className="text-[9px] font-bold tracking-wider text-blue-400 opacity-70 mt-0.5">{ext}</span>
          </div>
          <p className="text-white text-[11px] font-medium truncate group-hover:text-[#FF7619] transition-colors leading-snug">{item.name}</p>
          <p className="text-gray-600 text-[10px] mt-0.5 truncate">
            {new Date(item.uploadedDate || item.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
          </p>
          {item.metadata?.category && (
            <span className="mt-1.5 inline-block text-[9px] px-1.5 py-0.5 rounded-md bg-white/5 border border-white/10 text-gray-400 font-medium">{item.metadata.category}</span>
          )}
        </button>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" onClick={(e) => { e.stopPropagation(); navigate(`${basePath}/folders?org=${item.orgId}`); }} className="absolute bottom-2 right-2 shadow-lg cursor-pointer shadow-slate-700/30 p-2! h-auto!">
              <ArrowUpRight />
            </Button>
          </TooltipTrigger>
          <TooltipContent>View file</TooltipContent>
        </Tooltip>
      </div>
    );
  };

  // ─────────────────────── FOLDER DRILL PANEL ──────────────────────────────────

  const SubFolderCard = ({ item }: { item: SubItem }) => (
    <div className="relative group text-left p-3 rounded-xl bg-[#0f0f1a]/80 border border-white/8 hover:border-[#FF7619]/40 hover:bg-[#1a1a2e] transition-all duration-200">
      <button className="w-full text-left" onClick={() => openFolder(item._id, item.name, item.orgId)}>
        <div className="w-full aspect-square max-h-16 flex items-center justify-center rounded-lg bg-white/5 group-hover:bg-white/10 mb-2.5 transition-colors relative">
          <ChevronRight className="absolute top-1 right-1 w-3 h-3 text-gray-600 group-hover:text-[#FF7619] transition-colors" />
          <FolderOpen className="w-7 h-7 text-orange-400" />
        </div>
        <p className="text-white text-[11px] font-medium truncate group-hover:text-[#FF7619] transition-colors leading-snug">{item.name}</p>
        <p className="text-gray-600 text-[10px] mt-0.5">
          {item.createdAt ? new Date(item.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "—"}
        </p>
      </button>
      <div className="absolute bottom-2 right-2 flex items-center gap-1">
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" onClick={(e) => { e.stopPropagation(); navigate(`${basePath}/folders?org=${item.orgId}`); }} className="shadow-lg cursor-pointer shadow-slate-700/30 p-2! h-auto!">
              <ArrowUpRight />
            </Button>
          </TooltipTrigger>
          <TooltipContent>View in Folder Management</TooltipContent>
        </Tooltip>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="outline"
              onClick={(e) => {
                e.stopPropagation();
                setCreateResourceModalOpen(true);
                setSelectedResource({ resourceId: item._id, resourceName: item.name, resourceType: "folder", orgId: item.orgId });
              }}
              className="shadow-lg cursor-pointer shadow-slate-700/30 p-2! h-auto!"
            >
              <PlusIcon />
            </Button>
          </TooltipTrigger>
          <TooltipContent>Create inside this folder</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );

  const SubFileCard = ({ item }: { item: SubItem }) => {
    const ext = item.name?.split(".").pop()?.toUpperCase() || "FILE";
    return (
      <div className="relative group text-left p-3 rounded-xl bg-[#0f0f1a]/80 border border-white/8 hover:border-[#FF7619]/40 hover:bg-[#1a1a2e] transition-all duration-200">
        <button className="w-full text-left" onClick={() => navigate(`/file-view/${item._id}`)}>
          <div className="w-full aspect-square max-h-16 flex flex-col items-center justify-center rounded-lg bg-white/5 group-hover:bg-white/10 mb-2.5 transition-colors">
            <Files className="w-6 h-6 text-blue-400" />
            <span className="text-[9px] font-bold tracking-wider text-blue-400 opacity-70 mt-0.5">{ext}</span>
          </div>
          <p className="text-white text-[11px] font-medium truncate group-hover:text-[#FF7619] transition-colors leading-snug">{item.name}</p>
          <p className="text-gray-600 text-[10px] mt-0.5">
            {(item.uploadedDate || item.createdAt)
              ? new Date((item.uploadedDate || item.createdAt) as string).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })
              : "—"}
          </p>
        </button>
        <Tooltip>
          <TooltipTrigger asChild>
            <Button variant="outline" onClick={() => navigate(`${basePath}/folders/${item.folderId}?org=${item.orgId}`)} className="absolute bottom-2 right-2 shadow-lg cursor-pointer shadow-slate-700/30 p-2! h-auto!">
              <ArrowUpRight />
            </Button>
          </TooltipTrigger>
          <TooltipContent>View file</TooltipContent>
        </Tooltip>
      </div>
    );
  };

  const FolderDrillPanel = () => {
    if (folderStack.length === 0) return null;
    const current = folderStack[folderStack.length - 1];
    const hasSubFolders = current.subFolders.length > 0;
    const hasSubFiles = current.subFiles.length > 0;

    return (
      <div className="mt-5 rounded-xl border border-[#FF7619]/20 bg-white/[0.015] p-4">
        {/* Breadcrumb */}
        <div className="flex items-center gap-1.5 mb-4 flex-wrap">
          <button onClick={closeStack} className="flex items-center gap-1 text-[11px] text-gray-500 hover:text-[#FF7619] transition-colors">
            <FolderOpen className="w-3 h-3" /><span>My Resources</span>
          </button>
          {folderStack.map((entry, i) => (
            <span key={entry.id} className="flex items-center gap-1.5">
              <ChevronRight className="w-3 h-3 text-gray-600" />
              {i < folderStack.length - 1 ? (
                <button onClick={() => navigateStackTo(i)} className="text-[11px] text-gray-400 hover:text-[#FF7619] transition-colors">{entry.name}</button>
              ) : (
                <span className="text-[11px] font-semibold text-[#FF7619]">{entry.name}</span>
              )}
            </span>
          ))}
          <div className="ml-auto flex items-center gap-1">
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="outline"
                  onClick={() => {
                    setCreateResourceModalOpen(true);
                    setSelectedResource({ resourceId: current.id, resourceName: current.name, resourceType: "folder", orgId: current.orgId });
                  }}
                  className="shadow-lg cursor-pointer shadow-slate-700/30 p-1.5! h-auto!"
                >
                  <PlusIcon className="w-3 h-3" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Add resource inside {current.name}</TooltipContent>
            </Tooltip>
            <button onClick={() => setFolderStack(prev => prev.slice(0, -1))} className="text-gray-600 hover:text-gray-300 transition-colors text-base leading-none ml-1">×</button>
          </div>
        </div>

        {stackLoading && (
          <div className={`grid gap-3 ${gridCols}`}>
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="p-3 rounded-xl bg-[#0f0f1a]/80 border border-white/8 flex flex-col gap-2">
                <div className="w-full aspect-square max-h-16 rounded-lg bg-white/10 animate-pulse" />
                <div className="h-3 rounded bg-white/10 animate-pulse" style={{ width: `${50 + ((i * 21) % 40)}%` }} />
                <div className="h-2.5 w-16 rounded bg-white/5 animate-pulse" />
              </div>
            ))}
          </div>
        )}
        {!stackLoading && !hasSubFolders && !hasSubFiles && (
          <div className="flex flex-col items-center justify-center py-8 rounded-xl border border-dashed border-white/8">
            <FolderOpen className="w-6 h-6 text-gray-600 mb-2" />
            <p className="text-gray-500 text-xs font-medium">This folder is empty</p>
          </div>
        )}

        {!stackLoading && hasSubFolders && (
          <div className={hasSubFiles ? "mb-5" : ""}>
            <SubSectionLabel label="Folders" icon={FolderOpen} iconColor="text-orange-400" />
            <div className={`grid gap-3 ${gridCols}`}>
              {current.subFolders.map(item => <SubFolderCard key={item._id} item={item} />)}
            </div>
          </div>
        )}

        {!stackLoading && hasSubFiles && (
          <div>
            <SubSectionLabel label="Files" icon={Files} iconColor="text-blue-400" />
            <div className={`grid gap-3 ${gridCols}`}>
              {current.subFiles.map(item => <SubFileCard key={item._id} item={item} />)}
            </div>
          </div>
        )}
      </div>
    );
  };

  // ─────────────────────── SHARED / PERMISSION CARDS ───────────────────────────

  const SharedCard = ({ item, type }: { item: any; type: "folder" | "file" }) => {
    const ext = item.name?.split(".").pop()?.toUpperCase() || "FILE";
    const grantedByName = item.sharedBy?.firstName && item.sharedBy?.lastName
      ? `${item.sharedBy.firstName} ${item.sharedBy.lastName}`.trim()
      : item.sharedBy?.firstName || item.sharedBy?.lastName;

    return (
      <button onClick={() => navigate(`${basePath}/shared`)} className="group text-left p-3 rounded-xl bg-[#0f0f1a]/80 border border-white/8 hover:border-[#FF7619]/40 hover:bg-[#1a1a2e] transition-all duration-200">
        <div className="w-full aspect-square max-h-16 flex flex-col items-center justify-center rounded-lg bg-white/5 group-hover:bg-white/10 mb-2.5 transition-colors relative">
          <div className="absolute top-1 right-1">
            <div className="w-3.5 h-3.5 rounded-full bg-green-500/20 border border-green-500/30 flex items-center justify-center">
              <Users className="w-2 h-2 text-green-400" />
            </div>
          </div>
          {type === "folder"
            ? <FolderOpen className="w-7 h-7 text-orange-400" />
            : <><Files className="w-6 h-6 text-blue-400" /><span className="text-[9px] font-bold tracking-wider text-blue-400 opacity-70 mt-0.5">{ext}</span></>}
        </div>
        <p className="text-white text-[11px] font-medium truncate group-hover:text-[#FF7619] transition-colors leading-snug">{item.name}</p>
        {grantedByName && (
          <div className="flex items-center gap-1 mt-1">
            <User className="w-2.5 h-2.5 text-gray-500 shrink-0" />
            <p className="text-gray-500 text-[10px] truncate">by {grantedByName}</p>
          </div>
        )}
        <p className="text-gray-600 text-[10px] mt-0.5 truncate">
          {new Date(item.sharedAt || item.createdAt).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" })}
        </p>
      </button>
    );
  };

  const PermissionResourceCard = ({ resource }: { resource: any }) => (
    <button
      onClick={() => navigate(`${basePath}/access/${resource.resourceId}/details`)}
      className="group text-left p-3 rounded-xl bg-[#0f0f1a]/80 border border-white/8 hover:border-[#FF7619]/40 hover:bg-[#1a1a2e] transition-all duration-200 relative"
    >
      <div className="absolute top-2 right-2">
        <span className={`text-[8px] px-1.5 py-0.5 rounded-full font-semibold uppercase tracking-wide ${resource.resourceType === "folder"
          ? "bg-orange-500/15 text-orange-400 border border-orange-500/20"
          : "bg-blue-500/15 text-blue-400 border border-blue-500/20"
          }`}>{resource.resourceType}</span>
      </div>
      <div className="w-full aspect-square max-h-16 flex items-center justify-center rounded-lg bg-white/5 group-hover:bg-white/10 mb-2.5 transition-colors">
        {resource.resourceType === "folder" ? <FolderOpen className="w-7 h-7 text-orange-400" /> : <Files className="w-7 h-7 text-blue-400" />}
      </div>
      <p className="text-white text-[11px] font-medium truncate group-hover:text-[#FF7619] transition-colors leading-snug pr-8">{resource.resourceName}</p>
      {resource.org?.orgName && (
        <div className="flex items-center gap-1 mt-0.5">
          <Building2 className="w-2.5 h-2.5 text-gray-600 shrink-0" />
          <p className="text-gray-500 text-[10px] truncate">{resource.org.orgName}</p>
        </div>
      )}
      <div className="flex items-center gap-1 mt-1.5">
        <Users className="w-2.5 h-2.5 text-gray-500" />
        <span className="text-gray-500 text-[10px]">{resource.totalPermissions} permission{resource.totalPermissions !== 1 ? "s" : ""}</span>
      </div>
    </button>
  );

  // ─────────────────────── TAB CONTENT ─────────────────────────────────────────

  const MyResourcesTab = () => {
    const hasFolders = recentMyFolders.length > 0;
    const hasFiles = recentMyFiles.length > 0;

    if (myResourcesLoading) return (
      <div className={`grid gap-3 ${gridCols}`}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="p-3 rounded-xl bg-[#0f0f1a]/80 border border-white/8 flex flex-col gap-2">
            <div className="w-full aspect-square max-h-16 rounded-lg bg-white/10 animate-pulse" />
            <div className="h-3 rounded bg-white/10 animate-pulse" style={{ width: `${50 + ((i * 19) % 40)}%` }} />
            <div className="h-2.5 w-20 rounded bg-white/5 animate-pulse" />
          </div>
        ))}
      </div>
    );
    if (!hasFolders && !hasFiles) return <EmptySection message="No resources created or uploaded yet" sub="Files and folders you create will appear here" />;

    return (
      <>
        {/* Folders */}
        {hasFolders && (
          <div className={hasFiles ? "mb-7" : ""}>
            <SubSectionLabel label="Folders" icon={FolderOpen} iconColor="text-orange-400" />
            <div className={`grid gap-3 ${gridCols}`}>
              {recentMyFolders.map((item: any) => <MyFolderCard key={item._id} item={item} />)}
            </div>
            <button
              onClick={() => navigate(`${basePath}/folders`)}
              className="mt-3 flex items-center gap-1 text-[11px] text-gray-500 hover:text-[#FF7619] transition-colors"
            >
              View all <ExternalLink className="w-3 h-3" />
            </button>
          </div>
        )}

        {/* Files */}
        {hasFiles && (
          <div>
            <SubSectionLabel label="Files" icon={Files} iconColor="text-blue-400" />
            <div className={`grid gap-3 ${gridCols}`}>
              {recentMyFiles.map((item: any) => <MyFileCard key={item._id} item={item} />)}
            </div>
          </div>
        )}

        {/* Drill-down panel */}
        <FolderDrillPanel />
      </>
    );
  };

  const PermissionedTab = () => {
    const folders = superAdminResources.filter((r: any) => r.resourceType === "folder");
    const files = superAdminResources.filter((r: any) => r.resourceType === "file");

    if (isSuperAdminLoading) return (
      <div className={`grid gap-3 ${gridCols}`}>
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="p-3 rounded-xl bg-[#0f0f1a]/80 border border-white/8 flex flex-col gap-2">
            <div className="w-full aspect-square max-h-16 rounded-lg bg-white/10 animate-pulse" />
            <div className="h-3 rounded bg-white/10 animate-pulse" style={{ width: `${50 + ((i * 23) % 40)}%` }} />
            <div className="h-2.5 w-24 rounded bg-white/5 animate-pulse" />
            <div className="h-2.5 w-16 rounded bg-white/5 animate-pulse" />
          </div>
        ))}
      </div>
    );
    if (!folders.length && !files.length) return (
      <EmptySection
        message="No permissioned resources found"
        sub={homeOrgId ? "No resources with permissions in this organisation" : "No resources with permissions found across all organisations"}
      />
    );

    return (
      <>
        {folders.length > 0 && (
          <div className={files.length > 0 ? "mb-7" : ""}>
            <SubSectionLabel label="Folders" icon={FolderOpen} iconColor="text-orange-400" />
            <div className={`grid gap-3 ${gridCols}`}>
              {folders.map((r: any) => <PermissionResourceCard key={r.resourceId} resource={r} />)}
            </div>
          </div>
        )}
        {files.length > 0 && (
          <div>
            <SubSectionLabel label="Files" icon={Files} iconColor="text-blue-400" />
            <div className={`grid gap-3 ${gridCols}`}>
              {files.map((r: any) => <PermissionResourceCard key={r.resourceId} resource={r} />)}
            </div>
          </div>
        )}
      </>
    );
  };

  const SharedTab = () => {
    const hasFolders = recentSharedFolders.length > 0;
    const hasFiles = recentSharedFiles.length > 0;

    if (sharedWithMeLoading) return (
      <div className={`grid gap-3 ${gridCols}`}>
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="p-3 rounded-xl bg-[#0f0f1a]/80 border border-white/8 flex flex-col gap-2">
            <div className="w-full aspect-square max-h-16 rounded-lg bg-white/10 animate-pulse" />
            <div className="h-3 rounded bg-white/10 animate-pulse" style={{ width: `${45 + ((i * 27) % 45)}%` }} />
            <div className="h-2.5 w-20 rounded bg-white/5 animate-pulse" />
            <div className="h-2.5 w-28 rounded bg-white/5 animate-pulse" />
          </div>
        ))}
      </div>
    );
    if (!hasFolders && !hasFiles) return <EmptySection message="Nothing shared with you yet" sub="Resources shared with you will appear here" />;

    return (
      <>
        {hasFolders && (
          <div className={hasFiles ? "mb-7" : ""}>
            <SubSectionLabel label="Folders" icon={FolderOpen} iconColor="text-orange-400" />
            <div className={`grid gap-3 ${gridCols}`}>
              {recentSharedFolders.map((item: any) => <SharedCard key={item._id} item={item} type="folder" />)}
            </div>
          </div>
        )}
        {hasFiles && (
          <div>
            <SubSectionLabel label="Files" icon={Files} iconColor="text-blue-400" />
            <div className={`grid gap-3 ${gridCols}`}>
              {recentSharedFiles.map((item: any) => <SharedCard key={item._id} item={item} type="file" />)}
            </div>
          </div>
        )}
      </>
    );
  };

  const wrappedHandleCreateFolder = (resourceId?: string | null) => {
    const targetId = resourceId ?? selectedResource.resourceId;

    // Check if we're creating inside an open stack folder
    const isInsideStackFolder = folderStack.some(entry => entry.id === targetId);

    handleCreateFolder(
      targetId,
      homeOrgId,
      async (newFolder: any) => {
        if (isInsideStackFolder) {
          // ✅ Refresh the open folder's contents in the drill panel
          setStackLoading(true);
          try {
            const result = await dispatch(getFolderContents({ folderId: targetId! })).unwrap();
            if (result?.data) {
              const subFolders = (result.data.childFolders ?? []).map((f: any) => ({ ...f, type: "folder" as const }));
              const subFiles = (result.data.files ?? []).map((f: any) => ({ ...f, type: "file" as const }));
              // Replace the stack entry for this folder with fresh data
              setFolderStack(prev =>
                prev.map(entry =>
                  entry.id === targetId
                    ? { ...entry, subFolders, subFiles }
                    : entry
                )
              );
            }
          } catch { }
          finally { setStackLoading(false); }
        } else {
          // ✅ Top-level creation — instant UI prepend as before
          dispatch(addMyFolder({
            _id: newFolder._id,
            name: newFolder.name,
            parentId: newFolder.parentId ?? null,
            path: newFolder.path ?? [],
            size: newFolder.size ?? 0,
            createdAt: newFolder.createdAt ?? new Date().toISOString(),
            updatedAt: newFolder.updatedAt ?? new Date().toISOString(),
            isDeleted: false,
          }));
        }
      }
    );
  };

  const wrappedHandleCreateFile = async (resourceId?: string | null) => {
    const targetId = resourceId ?? selectedResource.resourceId;

    // Check if we're creating inside an open stack folder
    const isInsideStackFolder = folderStack.some(entry => entry.id === targetId);

    await handleCreateFile(
      targetId,
      homeOrgId,
      async (newFile: any) => {
        if (isInsideStackFolder) {
          // ✅ Refresh the open folder's contents in the drill panel
          setStackLoading(true);
          try {
            const result = await dispatch(getFolderContents({ folderId: targetId! })).unwrap();
            if (result?.data) {
              const subFolders = (result.data.childFolders ?? []).map((f: any) => ({ ...f, type: "folder" as const }));
              const subFiles = (result.data.files ?? []).map((f: any) => ({ ...f, type: "file" as const }));
              setFolderStack(prev =>
                prev.map(entry =>
                  entry.id === targetId
                    ? { ...entry, subFolders, subFiles }
                    : entry
                )
              );
            }
          } catch { }
          finally { setStackLoading(false); }
        } else {
          // ✅ Top-level creation — instant UI prepend as before
          dispatch(addMyFile({
            _id: newFile._id,
            name: newFile.name,
            fileSize: newFile.fileSize ?? 0,
            fileType: newFile.fileType ?? '',
            mimeType: newFile.mimeType ?? '',
            folderId: newFile.folderId ?? null,
            uploadedDate: newFile.uploadedDate ?? new Date().toISOString(),
            isDeleted: false,
            isLatest: true,
            metadata: newFile.metadata ?? { originalName: newFile.name, uploadedBy: '' },
          }));
        }
      }
    );
  };

  const wrappedHandleResourceUpload = async (
    resourceId: string | null,
    orgId: string | null,
    e: React.ChangeEvent<HTMLInputElement> | null
  ) => {
    const isInsideStackFolder = folderStack.some(entry => entry.id === resourceId);

    await handleResourceUpload(resourceId, orgId, e, homeOrgId);

    // ✅ After upload, if we're inside a stack folder, refresh its contents
    if (isInsideStackFolder && resourceId) {
      setStackLoading(true);
      try {
        const result = await dispatch(getFolderContents({ folderId: resourceId })).unwrap();
        if (result?.data) {
          const subFolders = (result.data.childFolders ?? []).map((f: any) => ({ ...f, type: "folder" as const }));
          const subFiles = (result.data.files ?? []).map((f: any) => ({ ...f, type: "file" as const }));
          setFolderStack(prev =>
            prev.map(entry =>
              entry.id === resourceId
                ? { ...entry, subFolders, subFiles }
                : entry
            )
          );
        }
      } catch { }
      finally { setStackLoading(false); }
    }
  };

  // ─────────────────────── RENDER ──────────────────────────────────────────────
  return (
    <>
      <div className="space-y-6">

        {/* ── Header ── */}
        <div className={`flex gap-4 ${isMobile ? "flex-col" : "flex-row items-start justify-between"}`}>
          <div>
            <h1 className={`${isMobile ? "text-xl" : "text-2xl"} font-bold text-white leading-tight`}>Home</h1>
            <p className="text-gray-500 text-xs mt-0.5">
              {role === "super-admin"
                ? "Overview of resources with active permissions"
                : `Welcome back, ${user?.firstName || "there"} — your files and shared resources`}
            </p>
          </div>
          {user?.role === "super-admin" && (
            <OrgFilter className={isMobile ? "w-full" : "w-52"} />
          )}
        </div>

        {/* ── Tab bar (centered) + Create button (absolute right) ── */}
        <div className="relative flex items-center justify-center min-h-[40px]">
          {/* Centered tab bar */}
          <div className="flex items-center gap-1 bg-white/[0.03] border border-white/8 rounded-xl p-1">
            {tabs.filter(t => t.show).map(tab => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => { setActiveTab(tab.id); closeStack(); }}
                  className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all duration-200 whitespace-nowrap ${isActive
                    ? "bg-[#FF7619] text-white shadow-lg shadow-[#FF7619]/20"
                    : "text-gray-400 hover:text-white hover:bg-white/5"
                    }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {!isMobile && tab.label}
                </button>
              );
            })}
          </div>

          {/* Create button — pinned to right, only on My Resources tab */}
          {activeTab === "my-resources" && (
            <div className="absolute right-0">
              <Tooltip>
                <TooltipTrigger asChild>
                  <div>
                    <Button
                      onClick={() => {
                        setCreateResourceModalOpen(true);
                        setSelectedResource({ resourceId: rootId, resourceName: null, resourceType: null, orgId: homeOrgId });
                      }}
                      className="rounded-lg transition-all shadow-lg text-white font-semibold cursor-pointer flex items-center gap-1.5"
                      style={{ backgroundColor: '#FF7619', boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)' }}
                      disabled={loading || (homeOrgId === null && role === "super-admin")}
                    >
                      <PlusIcon className="w-3.5 h-3.5" />
                      {!isMobile && "New Resource"}
                    </Button>
                  </div>
                </TooltipTrigger>
                <TooltipContent className="bg-[#1a1a2e] border-white/10 text-white" side="bottom">
                  Create new resource
                </TooltipContent>
              </Tooltip>
            </div>
          )}
        </div>

        {/* ── Tab content ── */}
        <div>
          {activeTab === "my-resources" && <MyResourcesTab />}
          {activeTab === "permissioned" && role === "super-admin" && <PermissionedTab />}
          {activeTab === "shared" && role !== "super-admin" && <SharedTab />}
        </div>

      </div>

      <CreateResourceModal
        createResourceModalOpen={createResourceModalOpen}
        setCreateResourceModalOpen={setCreateResourceModalOpen}
        selectedResource={selectedResource}
        folderName={folderName}
        setFolderName={setFolderName}
        fileName={fileName}
        setFileName={setFileName}
        fileType={fileType}
        setFileType={setFileType}
        handleCreateFolder={wrappedHandleCreateFolder}
        handleCreateFile={wrappedHandleCreateFile}
        handleResourceUpload={wrappedHandleResourceUpload}
        alert={alert}
        loading={loading}
      />
    </>
  );
}