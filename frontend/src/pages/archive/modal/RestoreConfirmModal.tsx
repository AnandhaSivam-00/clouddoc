import { ArchiveRestore, Folder, FileText, Loader2, X, AlertTriangle } from "lucide-react";
import { ArchivedFile, ArchivedFolder } from "../../../features/archive/archiveTypes";
import { Button } from "../../../components/ui/button";


type ResourceItem =
  | (ArchivedFolder & { _itemType: "folder" })
  | (ArchivedFile & { _itemType: "file" });

interface RestoreConfirmModalProps {
  item: ResourceItem | null;
  onClose: () => void;
  onConfirm: () => void;
  restoring: boolean;
}

export function RestoreConfirmModal({
  item,
  onClose,
  onConfirm,
  restoring,
}: RestoreConfirmModalProps) {
  if (!item) return null;

  const isFolder = item._itemType === "folder";
  const folder = isFolder ? (item as ArchivedFolder) : null;

  return (
    // ── Backdrop ────────────────────────────────────────────────────────────
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.7)", backdropFilter: "blur(4px)" }}
      onClick={(e) => {
        if (e.target === e.currentTarget && !restoring) onClose();
      }}
    >
      {/* ── Modal card ────────────────────────────────────────────────────── */}
      <div className="w-full max-w-md bg-[#111322] border border-white/10 rounded-2xl shadow-2xl overflow-hidden">

        {/* ── Header ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-[#FF7619]/10 border border-[#FF7619]/20">
              <ArchiveRestore className="w-5 h-5 text-[#FF7619]" />
            </div>
            <h2 className="text-white font-semibold text-base">
              Restore {isFolder ? "Folder" : "File"}
            </h2>
          </div>
          {!restoring && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* ── Body ────────────────────────────────────────────────────────── */}
        <div className="px-6 py-5 space-y-4">

          {/* resource preview card */}
          <div className="flex items-center gap-3 p-4 rounded-xl bg-white/5 border border-white/10">
            {isFolder ? (
              <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-orange-500/25 to-orange-600/25 flex items-center justify-center shrink-0">
                <Folder className="w-5 h-5 text-[#FF7619]" />
              </div>
            ) : (
              <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5 text-blue-400" />
              </div>
            )}
            <div className="min-w-0 flex-1">
              <p className="text-white text-sm font-medium truncate">
                {item.name}
              </p>
              {isFolder && folder && (
                <p className="text-xs text-gray-400 mt-0.5">
                  Contains{" "}
                  <span className="text-gray-300 font-medium">
                    {folder.deletedContains.subFolders}
                  </span>{" "}
                  subfolder
                  {folder.deletedContains.subFolders !== 1 ? "s" : ""} and{" "}
                  <span className="text-gray-300 font-medium">
                    {folder.deletedContains.files}
                  </span>{" "}
                  file
                  {folder.deletedContains.files !== 1 ? "s" : ""}
                </p>
              )}
            </div>
          </div>

          {/* what happens info */}
          <div className="space-y-2">
            <div className="flex items-start gap-2.5 text-sm text-gray-300">
              <div className="w-1.5 h-1.5 rounded-full bg-[#FF7619] mt-1.5 shrink-0" />
              {isFolder ? (
                <span>
                  The folder and{" "}
                  <span className="text-white font-medium">all its contents</span>{" "}
                  will be restored to their original location
                </span>
              ) : (
                <span>
                  The file will be restored to its{" "}
                  <span className="text-white font-medium">original folder</span>
                </span>
              )}
            </div>
            <div className="flex items-start gap-2.5 text-sm text-gray-300">
              <div className="w-1.5 h-1.5 rounded-full bg-[#FF7619] mt-1.5 shrink-0" />
              <span>
                All{" "}
                <span className="text-white font-medium">
                  shared permissions
                </span>{" "}
                will be automatically restored — no re-granting needed
              </span>
            </div>
            {isFolder && (
              <div className="flex items-start gap-2.5 text-sm text-gray-300">
                <div className="w-1.5 h-1.5 rounded-full bg-[#FF7619] mt-1.5 shrink-0" />
                <span>
                  Subfolders and files deleted in the{" "}
                  <span className="text-white font-medium">same operation</span>{" "}
                  will also be restored together
                </span>
              </div>
            )}
          </div>

          {/* warning if folder has contents */}
          {isFolder &&
            folder &&
            (folder.deletedContains.subFolders > 0 ||
              folder.deletedContains.files > 0) && (
              <div className="flex items-start gap-3 p-3 rounded-xl bg-amber-500/5 border border-amber-500/20">
                <AlertTriangle className="w-4 h-4 text-amber-400 mt-0.5 shrink-0" />
                <p className="text-xs text-amber-300 leading-relaxed">
                  This will restore{" "}
                  <span className="font-semibold">
                    {folder.deletedContains.subFolders +
                      folder.deletedContains.files +
                      1}
                  </span>{" "}
                  items in total. Make sure the parent folder is still active
                  before restoring.
                </p>
              </div>
            )}
        </div>

        {/* ── Footer ──────────────────────────────────────────────────────── */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/10 bg-white/[0.02]">
          <Button
            onClick={onClose}
            disabled={restoring}
            className="bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-xl h-10 px-5 text-sm disabled:opacity-40"
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={restoring}
            className="flex items-center gap-2 rounded-xl h-10 px-5 text-sm font-medium text-white disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              background: restoring
                ? "rgba(255,118,25,0.4)"
                : "#FF7619",
              boxShadow: restoring
                ? "none"
                : "0 4px 14px -2px rgba(255,118,25,0.4)",
            }}
          >
            {restoring ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Restoring…
              </>
            ) : (
              <>
                <ArchiveRestore className="w-4 h-4" />
                Restore {isFolder ? "Folder" : "File"}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}