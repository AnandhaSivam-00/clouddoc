import { Trash2, Folder, FileText, Loader2, X, AlertTriangle } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { ArchivedFile, ArchivedFolder } from "../../../features/archive/archiveTypes";


type ResourceItem =
  | (ArchivedFolder & { _itemType: "folder" })
  | (ArchivedFile & { _itemType: "file" });

interface HardDeleteConfirmModalProps {
  item: ResourceItem | null;
  onClose: () => void;
  onConfirm: () => void;
  deleting: boolean;
}

export function HardDeleteConfirmModal({
  item, onClose, onConfirm, deleting,
}: HardDeleteConfirmModalProps) {
  if (!item) return null;

  const isFolder = item._itemType === "folder";
  const folder = isFolder ? (item as ArchivedFolder) : null;
  const totalItems = isFolder
    ? (folder!.deletedContains.subFolders + folder!.deletedContains.files + 1)
    : 1;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: "rgba(0,0,0,0.75)", backdropFilter: "blur(4px)" }}
      onClick={(e) => { if (e.target === e.currentTarget && !deleting) onClose(); }}
    >
      <div className="w-full max-w-md bg-[#111322] border border-red-500/20 rounded-2xl shadow-2xl overflow-hidden">

        {/* header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-white/10">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-red-500/10 border border-red-500/20">
              <Trash2 className="w-5 h-5 text-red-400" />
            </div>
            <h2 className="text-white font-semibold text-base">
              Permanently Delete {isFolder ? "Folder" : "File"}
            </h2>
          </div>
          {!deleting && (
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg hover:bg-white/10 text-gray-400 hover:text-white transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* body */}
        <div className="px-6 py-5 space-y-4">

          {/* resource preview */}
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
              <p className="text-white text-sm font-medium truncate">{item.name}</p>
              {isFolder && folder && (
                <p className="text-xs text-gray-400 mt-0.5">
                  Contains{" "}
                  <span className="text-gray-300 font-medium">{folder.deletedContains.subFolders}</span>{" "}
                  subfolder{folder.deletedContains.subFolders !== 1 ? "s" : ""} and{" "}
                  <span className="text-gray-300 font-medium">{folder.deletedContains.files}</span>{" "}
                  file{folder.deletedContains.files !== 1 ? "s" : ""}
                </p>
              )}
            </div>
          </div>

          {/* warning */}
          <div className="flex items-start gap-3 p-3 rounded-xl bg-red-500/5 border border-red-500/20">
            <AlertTriangle className="w-4 h-4 text-red-400 mt-0.5 shrink-0" />
            <div className="space-y-1">
              <p className="text-xs text-red-300 font-medium">This action cannot be undone</p>
              <p className="text-xs text-red-400/80 leading-relaxed">
                {isFolder
                  ? `All ${totalItems} items will be permanently removed from storage. Files cannot be recovered.`
                  : "This file will be permanently removed from storage and cannot be recovered."}
              </p>
            </div>
          </div>

          {/* what will happen */}
          <div className="space-y-2">
            {[
              isFolder
                ? `${totalItems} item${totalItems !== 1 ? "s" : ""} deleted from storage permanently`
                : "File deleted from storage permanently",
              "All shared permissions removed",
              "Cannot be restored after deletion",
            ].map((point) => (
              <div key={point} className="flex items-start gap-2.5 text-sm text-gray-400">
                <div className="w-1.5 h-1.5 rounded-full bg-red-500 mt-1.5 shrink-0" />
                <span>{point}</span>
              </div>
            ))}
          </div>
        </div>

        {/* footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-white/10 bg-white/[0.02]">
          <Button
            onClick={onClose}
            disabled={deleting}
            className="bg-white/5 hover:bg-white/10 text-gray-300 border border-white/10 rounded-xl h-10 px-5 text-sm disabled:opacity-40"
          >
            Cancel
          </Button>
          <Button
            onClick={onConfirm}
            disabled={deleting}
            className="flex items-center gap-2 rounded-xl h-10 px-5 text-sm font-medium text-white bg-red-600 hover:bg-red-700 disabled:opacity-60 disabled:cursor-not-allowed"
            style={{
              boxShadow: deleting ? "none" : "0 4px 14px -2px rgba(239,68,68,0.4)",
            }}
          >
            {deleting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Deleting…
              </>
            ) : (
              <>
                <Trash2 className="w-4 h-4" />
                Delete Forever
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}