import { useState, useEffect, useCallback, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
  ArchiveRestore, Folder, FileText, Image, Video, Music, File,
  Search, Filter, RefreshCw, ChevronLeft, ChevronRight,
  Loader2, Trash2, Clock, FolderOpen, Building2,
} from "lucide-react";

import type { AppDispatch } from "../../store";
import { toast } from "../../components/ui/sonner";
import { errorToastStyle } from "../../utils/toastBgColors";
import { Button } from "../../components/ui/button";
import { Input } from "../../components/ui/input";
import {
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
} from "../../components/ui/select";
import { useIsMobile, useIsTablet } from "../../components/ui/use-mobile";
import { formatFileSize } from "../../utils/formatFileSize";
import { ArchivedFile, ArchivedFolder } from "../../features/archive/archiveTypes";
import {
  selectArchiveError, selectArchiveFiles, selectArchiveFolders,
  selectArchiveLoading, selectArchiveMessage, selectArchivePagination,
  selectArchiveRestoring, selectArchiveDeleting,
} from "../../features/archive/archiveSelectors";
import {
  getArchivedResources, restoreFile, restoreFolder,
  hardDeleteArchivedFolder, hardDeleteArchivedFile,
} from "../../features/archive/archiveApi";
import { clearArchiveError, clearArchiveMessage } from "../../features/archive/archiveSlice";
import { RestoreConfirmModal } from "./modal/RestoreConfirmModal";
import { authUser, selectedOrg } from "../../features/auth/authSlice";
import OrgFilter from "../../components/OrgFilter";
import { HardDeleteConfirmModal } from "./modal/HardDeleteModalConfirmation";
import { GlassFileIcon, GlassFolderIcon } from "../../assets/Icons/Icons";


// ── types ─────────────────────────────────────────────────────────────────────

type FilterType = "all" | "folders" | "files";
type ResourceItem =
  | (ArchivedFolder & { _itemType: "folder" })
  | (ArchivedFile & { _itemType: "file" });

// ── helpers ───────────────────────────────────────────────────────────────────

const formatDate = (dateString: string | null) => {
  if (!dateString) return "—";
  return new Date(dateString).toLocaleDateString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
  });
};

const formatDateTime = (dateString: string | null) => {
  if (!dateString) return "—";
  return new Date(dateString).toLocaleString("en-GB", {
    day: "2-digit", month: "short", year: "numeric",
    hour: "2-digit", minute: "2-digit",
  });
};

const getDeletedByName = (deletedBy: ArchivedFolder["deletedBy"]): string => {
  if (!deletedBy) return "Unknown";
  return `${deletedBy.firstName} ${deletedBy.lastName}`.trim() || deletedBy.email;
};

const getFileIcon = (fileType: string) => {
  const type = fileType?.toLowerCase() ?? "";
  if (["jpg", "jpeg", "png", "gif", "webp", "svg"].includes(type))
    return <Image className="w-4 h-4 text-pink-400" />;
  if (["mp4", "mov", "avi", "mkv", "webm"].includes(type))
    return <Video className="w-4 h-4 text-purple-400" />;
  if (["mp3", "wav", "flac", "aac"].includes(type))
    return <Music className="w-4 h-4 text-green-400" />;
  if (["pdf"].includes(type))
    return <FileText className="w-4 h-4 text-red-400" />;
  if (["doc", "docx"].includes(type))
    return <GlassFileIcon width={22} height={22} />;
  return <GlassFileIcon width={22} height={22} />;
};

// ── skeleton ──────────────────────────────────────────────────────────────────

function ArchiveSkeleton({ isMobile, isTablet }: { isMobile: boolean; isTablet: boolean }) {
  if (isMobile) {
    return (
      <div className="space-y-3 p-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="rounded-2xl bg-[#111322]/80 border border-white/10 p-4 space-y-3 animate-pulse">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-4 rounded bg-white/10" style={{ width: `${50 + ((i * 23) % 40)}%` }} />
                <div className="h-3 w-32 rounded bg-white/5" />
              </div>
            </div>
            <div className="flex justify-between">
              <div className="h-3 w-24 rounded bg-white/5" />
              <div className="h-8 w-24 rounded-lg bg-white/10" />
            </div>
          </div>
        ))}
      </div>
    );
  }

  // tablet skeleton — fewer columns
  const gridClass = isTablet
    ? "grid-cols-[40px_1fr_120px_140px]"
    : "grid-cols-[40px_1fr_130px_130px_150px_100px_160px]";

  return (
    <div className="divide-y divide-white/5">
      {Array.from({ length: 7 }).map((_, i) => (
        <div key={i} className={`grid ${gridClass} px-4 py-4 items-center gap-3 animate-pulse`}>
          <div className="w-8 h-8 rounded-xl bg-white/10 mx-auto" />
          <div className="h-4 rounded bg-white/10" style={{ width: `${40 + ((i * 29) % 45)}%` }} />
          <div className="h-3 w-20 rounded bg-white/10 mx-auto" />
          <div className="h-8 w-28 rounded-lg bg-white/10 mx-auto" />
          {!isTablet && (
            <>
              <div className="h-3 w-24 rounded bg-white/10 mx-auto" />
              <div className="h-3 w-16 rounded bg-white/10 mx-auto" />
              <div className="h-8 w-28 rounded-lg bg-white/10 mx-auto" />
            </>
          )}
        </div>
      ))}
    </div>
  );
}

// ── main component ────────────────────────────────────────────────────────────

export function Archive() {
  const dispatch = useDispatch<AppDispatch>();
  const navigate = useNavigate();
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();

  const user = useSelector(authUser);
  const role = user?.role;
  const isSuperAdmin = role === "super-admin";

  const folders = useSelector(selectArchiveFolders);
  const files = useSelector(selectArchiveFiles);
  const pagination = useSelector(selectArchivePagination);
  const loading = useSelector(selectArchiveLoading);
  const restoring = useSelector(selectArchiveRestoring);
  const deleting = useSelector(selectArchiveDeleting);
  const error = useSelector(selectArchiveError);
  const message = useSelector(selectArchiveMessage);

  const selectedOrgId = useSelector(selectedOrg);
  const resolvedOrgId = selectedOrgId === "all" || !selectedOrgId ? null : selectedOrgId;

  const [filter, setFilter] = useState<FilterType>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [confirmItem, setConfirmItem] = useState<ResourceItem | null>(null);
  const [deleteItem, setDeleteItem] = useState<ResourceItem | null>(null);

  // ── fetch ──────────────────────────────────────────────────────────────
  const fetchArchive = useCallback(() => {
    dispatch(getArchivedResources({
      orgId: isSuperAdmin ? resolvedOrgId : null,
      page,
      limit: 20,
    }));
  }, [dispatch, resolvedOrgId, isSuperAdmin, page]);

  useEffect(() => { setPage(1); }, [resolvedOrgId]);
  useEffect(() => { fetchArchive(); }, [fetchArchive]);

  // ── toasts ────────────────────────────────────────────────────────────
  useEffect(() => {
    if (error) {
      toast.error(error, errorToastStyle);
      const t = setTimeout(() => dispatch(clearArchiveError()), 3000);
      return () => clearTimeout(t);
    }
  }, [error, dispatch]);

  useEffect(() => {
    if (message) {
      toast.success(message);
      const t = setTimeout(() => dispatch(clearArchiveMessage()), 3000);
      return () => clearTimeout(t);
    }
  }, [message, dispatch]);

  // ── filtered items ────────────────────────────────────────────────────
  const items = useMemo((): ResourceItem[] => {
    const q = search.trim().toLowerCase();
    const allFolders = folders.map((f) => ({ ...f, _itemType: "folder" as const }));
    const allFiles = files.map((f) => ({ ...f, _itemType: "file" as const }));

    let merged: ResourceItem[] =
      filter === "folders" ? allFolders :
      filter === "files" ? allFiles :
      [...allFolders, ...allFiles];

    if (q) {
      merged = merged.filter((item) =>
        item.name.toLowerCase().includes(q) ||
        item.organisation?.name?.toLowerCase().includes(q)
      );
    }

    return merged.sort((a, b) => {
      const dA = a.deletedAt ? new Date(a.deletedAt).getTime() : 0;
      const dB = b.deletedAt ? new Date(b.deletedAt).getTime() : 0;
      return dB - dA;
    });
  }, [folders, files, filter, search]);

  // ── restore handler ───────────────────────────────────────────────────
  const handleRestoreConfirm = useCallback(async () => {
    if (!confirmItem) return;
    if (confirmItem._itemType === "folder") {
      await dispatch(restoreFolder({ folderId: confirmItem._id }));
    } else {
      await dispatch(restoreFile({ fileId: confirmItem._id }));
    }
    setConfirmItem(null);
  }, [confirmItem, dispatch]);

  // ── hard delete handler ────────────────────────────────────────────────
  const handleHardDeleteConfirm = useCallback(async () => {
    if (!deleteItem) return;
    if (deleteItem._itemType === "folder") {
      await dispatch(hardDeleteArchivedFolder({ folderId: deleteItem._id }));
    } else {
      await dispatch(hardDeleteArchivedFile({ fileId: deleteItem._id }));
    }
    setDeleteItem(null);
  }, [deleteItem, dispatch]);

  const isInitialLoad = loading && items.length === 0;
  const isBusy = restoring !== null || deleting !== null;

  // ── responsive grid ───────────────────────────────────────────────────
  // Desktop: all 7 columns
  // Tablet:  type | name | deleted on | actions (hide org, deleted by, contains)
  const desktopGrid = isSuperAdmin
    ? "grid-cols-[60px_1fr_130px_130px_150px_100px_160px]"
    : "grid-cols-[60px_1fr_130px_130px_150px_100px_120px]";

  const tabletGrid = "grid-cols-[40px_1fr_120px_100px_95px_80px]";

  const gridClass = isTablet ? tabletGrid : desktopGrid;

  const desktopHeaders = isSuperAdmin
    ? ["Type", "Name", "Organisation", "Deleted on", "Deleted by", "Contains", "Actions"]
    : ["Type", "Name", "Organisation", "Deleted on", "Deleted by", "Contains", "Restore"];

  const tabletHeaders = isSuperAdmin
    ? ["Type", "Name", "Organisation", "Deleted on", "Deleted by", "Actions"]
    : ["Type", "Name", "Organisation", "Deleted on", "Deleted by", "Restore"];

  const headers = isTablet ? tabletHeaders : desktopHeaders;

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0a0a0f] via-[#0f0f1a] to-[#0a0a0f]">
      <div className={isMobile ? "px-4 py-4" : "px-6 py-6"}>

        {/* ── Header ────────────────────────────────────────────────── */}
        <div className={`flex items-start justify-between mb-6 ${isMobile ? "flex-col gap-4" : ""}`}>
          <div>
            <div className="flex items-center gap-3 mb-2">
              <h1 className={`${isMobile ? "text-2xl" : "text-3xl"} font-bold text-white flex items-center gap-3`}>
                <ArchiveRestore className="w-7 h-7 text-[#FF7619]" />
                Archive
              </h1>
            </div>
            <p className="text-gray-400 text-sm ml-10">
              {isSuperAdmin
                ? "Soft-deleted resources — restore or permanently delete"
                : "Deleted resources — restore to recover"}
            </p>
          </div>

          <div className={`flex items-center gap-3 ${isMobile ? "w-full" : ""}`}>
            {isSuperAdmin && (
              <OrgFilter className={isMobile ? "flex-1" : "w-52"} />
            )}
            <Button
              onClick={fetchArchive}
              disabled={loading}
              className="flex items-center gap-2 bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-lg px-4 h-10 text-sm"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
              {!isMobile && "Refresh"}
            </Button>
          </div>
        </div>

        {/* ── Org indicator (super admin) ────────────────────────────── */}
        {isSuperAdmin && (
          <div className="flex items-center gap-2 mb-4 ml-10">
            <Building2 className="w-3.5 h-3.5 text-gray-500" />
            <span className="text-xs text-gray-500">
              {resolvedOrgId
                ? "Showing archive for selected organisation"
                : "Showing archive across all organisations"}
            </span>
          </div>
        )}

        {/* ── Stats ──────────────────────────────────────────────────── */}
        <div className={`grid ${isMobile ? "grid-cols-2" : "grid-cols-4"} gap-3 mb-6`}>
          {[
            {
              label: "Total items",
              value: (pagination?.total ?? 0).toString(),
              icon: <Trash2 className="w-5 h-5 text-red-400" />,
              color: "from-red-500/10 to-red-600/5",
              border: "border-red-500/20",
            },
            {
              label: "Folders",
              value: folders.length.toString(),
              icon: <GlassFolderIcon width={24} height={24} />,
              color: "from-orange-500/10 to-orange-600/5",
              border: "border-orange-500/20",
            },
            {
              label: "Files",
              value: files.length.toString(),
              icon: <GlassFileIcon width={22} height={22} />,
              color: "from-blue-500/10 to-blue-600/5",
              border: "border-blue-500/20",
            },
            {
              label: "Page",
              value: `${page} / ${pagination?.totalPages ?? 1}`,
              icon: <Clock className="w-5 h-5 text-purple-400" />,
              color: "from-purple-500/10 to-purple-600/5",
              border: "border-purple-500/20",
            },
          ]
            .slice(0, isMobile ? 2 : 4)
            .map((stat) => (
              <div
                key={stat.label}
                className={`bg-gradient-to-br ${stat.color} border ${stat.border} rounded-2xl p-4 flex items-center gap-3`}
              >
                <div className="p-2 rounded-xl bg-white/5">{stat.icon}</div>
                <div>
                  <p className="text-2xl font-bold text-white">{stat.value}</p>
                  <p className="text-xs text-gray-400">{stat.label}</p>
                </div>
              </div>
            ))}
        </div>

        {/* ── Search + Filter ────────────────────────────────────────── */}
        <div className={`flex ${isMobile ? "flex-col gap-2" : "gap-3 items-center"} mb-4`}>
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by name or organisation…"
              className="px-10 bg-[#1a1a2e]/60 border-white/10 text-white placeholder:text-gray-500 rounded-lg h-11"
            />
          </div>
          <Select value={filter} onValueChange={(v) => setFilter(v as FilterType)}>
            <SelectTrigger className="bg-white/5 border-white/10 text-white w-40 h-11">
              <Filter className="w-4 h-4 mr-1" />
              <SelectValue placeholder="Filter" />
            </SelectTrigger>
            <SelectContent className="bg-[#1a1a2e] border-white/10 text-white">
              <SelectItem value="all">All</SelectItem>
              <SelectItem value="folders">Folders only</SelectItem>
              <SelectItem value="files">Files only</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* ── Table ──────────────────────────────────────────────────── */}
        <div className="bg-[#1a1a2e]/60 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden">

          {!isMobile && (
            <div className={`grid ${gridClass} px-4 py-3 border-b border-white/10 bg-white/5 items-center gap-3`}>
              {headers.map((h) => (
                <span
                  key={h}
                  className={`text-xs font-semibold flex ${h==="Name" ? "justify-start" : "justify-center"} items-center text-gray-400 uppercase tracking-wider text-center first:text-left`}
                >
                  {h}
                </span>
              ))}
            </div>
          )}

          {isInitialLoad && <ArchiveSkeleton isMobile={isMobile} isTablet={isTablet} />}

          {!isInitialLoad && items.length === 0 && (
            <div className="flex flex-col items-center justify-center py-20 text-gray-400">
              <ArchiveRestore className="w-14 h-14 mb-4 text-gray-600" />
              <p className="text-lg font-medium text-gray-300">Archive is empty</p>
              <p className="text-sm text-gray-500 mt-1">
                {isSuperAdmin && resolvedOrgId
                  ? "No deleted resources in the selected organisation"
                  : "Deleted folders and files will appear here"}
              </p>
            </div>
          )}

          {!isInitialLoad && items.length > 0 && (
            <>
              {isMobile && (
                <div className="p-3 space-y-3">
                  {items.map((item) => (
                    <MobileCard
                      key={item._id}
                      item={item}
                      isSuperAdmin={isSuperAdmin}
                      restoring={restoring}
                      deleting={deleting}
                      isBusy={isBusy}
                      onRestore={() => setConfirmItem(item)}
                      onDelete={() => setDeleteItem(item)}
                      getDeletedByName={getDeletedByName}
                      formatDateTime={formatDateTime}
                    />
                  ))}
                </div>
              )}
              {!isMobile && (
                <div className="divide-y divide-white/5">
                  {items.map((item) => (
                    <DesktopRow
                      key={item._id}
                      item={item}
                      isSuperAdmin={isSuperAdmin}
                      isTablet={isTablet}
                      restoring={restoring}
                      deleting={deleting}
                      isBusy={isBusy}
                      onRestore={() => setConfirmItem(item)}
                      onDelete={() => setDeleteItem(item)}
                      getDeletedByName={getDeletedByName}
                      formatDate={formatDate}
                      gridClass={gridClass}
                    />
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        {/* ── Pagination ─────────────────────────────────────────────── */}
        {pagination && (
          <div className="flex items-center justify-center gap-3 mt-6">
            <Button
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => p - 1)}
              className="bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 rounded-lg h-9 px-4 text-sm disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4 mr-1" />
              Prev
            </Button>
            <span className="text-sm text-gray-400">
              Page <span className="text-white font-medium">{page}</span> of{" "}
              <span className="text-white font-medium">{pagination.totalPages}</span>
            </span>
            <Button
              disabled={page >= pagination.totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="bg-white/5 hover:bg-white/10 border border-white/10 text-gray-300 rounded-lg h-9 px-4 text-sm disabled:opacity-40"
            >
              Next
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          </div>
        )}
      </div>

      {/* ── Modals ─────────────────────────────────────────────────── */}
      <RestoreConfirmModal
        item={confirmItem}
        onClose={() => setConfirmItem(null)}
        onConfirm={handleRestoreConfirm}
        restoring={restoring !== null}
      />

      <HardDeleteConfirmModal
        item={deleteItem}
        onClose={() => setDeleteItem(null)}
        onConfirm={handleHardDeleteConfirm}
        deleting={deleting !== null}
      />
    </div>
  );
}

// ── Desktop row ───────────────────────────────────────────────────────────────

function DesktopRow({
  item, isSuperAdmin, isTablet, restoring, deleting, isBusy,
  onRestore, onDelete, getDeletedByName, formatDate, gridClass,
}: {
  item: ResourceItem;
  isSuperAdmin: boolean;
  isTablet: boolean;
  restoring: string | null;
  deleting: string | null;
  isBusy: boolean;
  onRestore: () => void;
  onDelete: () => void;
  getDeletedByName: (d: ArchivedFolder["deletedBy"]) => string;
  formatDate: (d: string | null) => string;
  gridClass: string;
}) {
  const isRestoring = restoring === item._id;
  const isDeleting = deleting === item._id;

  return (
    <div className={`grid ${gridClass} px-4 py-4 items-center gap-3 hover:bg-white/[0.02] transition-colors group`}>

      {/* type */}
      <div className="flex justify-center">
        {item._itemType === "folder" ? (
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500/25 to-orange-600/25 flex items-center justify-center">
            <GlassFolderIcon width={22} height={22} />
          </div>
        ) : (
          <div className="w-10 h-10 bg-blue-500/25 rounded-xl flex items-center justify-center">
            {getFileIcon((item as ArchivedFile).fileType)}
          </div>
        )}
      </div>

      {/* name + org tag on tablet */}
      <div className="min-w-0">
        <p className="text-white text-sm font-medium truncate group-hover:text-[#FF7619] transition-colors">
          {item.name}
        </p>
        <div className="flex items-center gap-2 mt-0.5 flex-wrap">
          <p className="text-xs text-gray-500">
            {item._itemType === "file"
              ? formatFileSize((item as ArchivedFile).fileSize)
              : (item as ArchivedFolder).size > 0
                ? formatFileSize((item as ArchivedFolder).size)
                : "—"}
          </p>
          {/* On tablet show org inline under name since org column is hidden */}
          {/* {isTablet && item.organisation && (
            <span className="flex items-center gap-1 text-[10px] px-1.5 py-0.5 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20">
              <Building2 className="w-2.5 h-2.5 shrink-0" />
              <span className="truncate max-w-[100px]">{item.organisation.name}</span>
            </span>
          )} */}
          {/* On tablet show deleted by inline under name */}
          {/* {isTablet && (
            <span className="text-[10px] text-gray-500 truncate">
              {getDeletedByName(item.deletedBy)}
            </span>
          )} */}
        </div>
      </div>

      {/* org — desktop only */}
        <div className="flex justify-center">
          {item.organisation ? (
            <span className="flex items-center gap-1 text-[10px] px-2 py-1 rounded-md bg-blue-500/10 text-blue-400 border border-blue-500/20 font-medium max-w-full">
              <Building2 className="w-3 h-3 shrink-0" />
              <span className="truncate">{item.organisation.name}</span>
            </span>
          ) : (
            <span className="text-gray-600 text-xs">—</span>
          )}
        </div>

      {/* deleted on */}
      <div className="text-center text-xs text-gray-400">
        {formatDate(item.deletedAt)}
      </div>

      {/* deleted by — desktop only */}
        <div className="flex flex-col items-center gap-1">
          <span className="text-xs text-gray-400 truncate max-w-full px-1">
            {getDeletedByName(item.deletedBy)}
          </span>
          {item.deletedByRole && (
            <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-white/5 text-gray-500 border border-white/10">
              {item.deletedByRole}
            </span>
          )}
        </div>

      {/* contains — desktop only */}
      {!isTablet && (
        <div className="text-center text-xs text-gray-400">
          {item._itemType === "folder" ? (
            <div className="flex flex-col items-center gap-0.5">
              <span>
                {(item as ArchivedFolder).deletedContains.subFolders} sub
                {(item as ArchivedFolder).deletedContains.subFolders !== 1 ? "s" : ""}
              </span>
              <span>
                {(item as ArchivedFolder).deletedContains.files} file
                {(item as ArchivedFolder).deletedContains.files !== 1 ? "s" : ""}
              </span>
            </div>
          ) : (
            <span className="text-gray-600">—</span>
          )}
        </div>
      )}

      {/* actions */}
      <div className="flex items-center justify-center gap-2">
        <Button
          onClick={onRestore}
          disabled={isBusy}
          className="flex items-center gap-1 bg-[#FF7619]/10 hover:bg-[#FF7619]/20 text-[#FF7619] border border-[#FF7619]/30 rounded-lg h-8 px-2.5 text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed"
        >
          {isRestoring
            ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
            : <ArchiveRestore className="w-3.5 h-3.5" />}
          {!isTablet && (isRestoring ? "Restoring…" : "Restore")}
        </Button>

        {isSuperAdmin && (
          <Button
            onClick={onDelete}
            disabled={isBusy}
            className="flex items-center gap-1 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 rounded-lg h-8 px-2.5 text-xs font-medium disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {isDeleting
              ? <Loader2 className="w-3.5 h-3.5 animate-spin" />
              : <Trash2 className="w-3.5 h-3.5" />}
            {!isTablet && (isDeleting ? "Deleting…" : "Delete")}
          </Button>
        )}
      </div>
    </div>
  );
}

// ── Mobile card ───────────────────────────────────────────────────────────────

function MobileCard({
  item, isSuperAdmin, restoring, deleting, isBusy,
  onRestore, onDelete, getDeletedByName, formatDateTime,
}: {
  item: ResourceItem;
  isSuperAdmin: boolean;
  restoring: string | null;
  deleting: string | null;
  isBusy: boolean;
  onRestore: () => void;
  onDelete: () => void;
  getDeletedByName: (d: ArchivedFolder["deletedBy"]) => string;
  formatDateTime: (d: string | null) => string;
}) {
  const isRestoring = restoring === item._id;
  const isDeleting = deleting === item._id;

  return (
    <div className="rounded-2xl bg-[#111322]/80 border border-white/10 p-4 space-y-3">
      <div className="flex items-center gap-3">
        {item._itemType === "folder" ? (
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500/25 to-orange-600/25 flex items-center justify-center shrink-0">
            <GlassFolderIcon width={22} height={22} />
          </div>
        ) : (
          <div className="w-10 h-10 rounded-xl bg-blue-500/25 flex items-center justify-center shrink-0">
            {getFileIcon((item as ArchivedFile).fileType)}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-white text-sm font-medium truncate">{item.name}</p>
          <p className="text-xs text-gray-500 mt-0.5">
            {item._itemType === "file"
              ? formatFileSize((item as ArchivedFile).fileSize)
              : `${(item as ArchivedFolder).deletedContains.subFolders} subfolders · ${(item as ArchivedFolder).deletedContains.files} files`}
          </p>
        </div>
      </div>

      {item.organisation && (
        <div className="flex items-center gap-1.5">
          <Building2 className="w-3 h-3 text-blue-400 shrink-0" />
          <span className="text-[11px] text-blue-400 font-medium truncate">
            {item.organisation.name}
          </span>
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-gray-400">
        <span>Deleted {formatDateTime(item.deletedAt)}</span>
        <span>By {getDeletedByName(item.deletedBy)}</span>
      </div>

      {/* action buttons */}
      <div className={`grid gap-2 ${isSuperAdmin ? "grid-cols-2" : "grid-cols-1"}`}>
        <Button
          onClick={onRestore}
          disabled={isBusy}
          className="flex items-center justify-center gap-2 bg-[#FF7619]/10 hover:bg-[#FF7619]/20 text-[#FF7619] border border-[#FF7619]/30 rounded-xl h-9 text-sm font-medium disabled:opacity-40"
        >
          {isRestoring ? <Loader2 className="w-4 h-4 animate-spin" /> : <ArchiveRestore className="w-4 h-4" />}
          {isRestoring ? "Restoring…" : "Restore"}
        </Button>

        {isSuperAdmin && (
          <Button
            onClick={onDelete}
            disabled={isBusy}
            className="flex items-center justify-center gap-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 border border-red-500/30 rounded-xl h-9 text-sm font-medium disabled:opacity-40"
          >
            {isDeleting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />}
            {isDeleting ? "Deleting…" : "Delete Forever"}
          </Button>
        )}
      </div>
    </div>
  );
}