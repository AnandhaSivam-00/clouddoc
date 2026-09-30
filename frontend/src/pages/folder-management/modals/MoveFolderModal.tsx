import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useIsMobile } from "../../../components/ui/use-mobile";
import {
  getTargetFolders,
  getFolderContents,
  getRootContents,
  moveFolder,
} from "../../../features/file-manager/fileManagerApi";
import { FolderItem } from "../../../features/file-manager/fileManagerType";
import { AppDispatch, RootState } from "../../../store";

import { ChevronRight, Folder, Home, Loader, Move } from "lucide-react";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import { Label } from "../../../components/ui/label";
import { toast } from "../../../components/ui/sonner";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../components/ui/tooltip";
import { currentOrgId } from "../../../features/file-manager/fileManagerSelectors";
import { invalidateFolderCache, setCurrentFolderId } from "../../../features/file-manager/fileManagerSlice";
import { infoToastStyle } from "../../../utils/toastBgColors";

interface MoveFolderModalProps {
  open: boolean;
  folder: FolderItem | null;
  rootFolderId: string | null;
  selectedDestinationFolder: string;
  setSelectedDestinationFolder: (id: string) => void;
  onClose: () => void;
}

export function MoveFolderModal({
  open,
  folder,
  rootFolderId,
  selectedDestinationFolder,
  setSelectedDestinationFolder,
  onClose,
}: MoveFolderModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const isMobile = useIsMobile();
  const orgId = useSelector(currentOrgId) ?? null;

  const fmLoading = useSelector((state: RootState) => state.fileManager.loading);
  const moveTargetFolders = useSelector(
    (state: RootState) => state.fileManager.moveFolderTargetFolders
  );

  /* ============================================================
     LOCAL MODAL NAVIGATION STATE
  ============================================================ */

  const [modalFolderId, setModalFolderId] = useState<string | null>(null);
  const [modalBreadcrumb, setModalBreadcrumb] = useState<{ id: string; name: string }[]>([]);

  /* ============================================================
     INIT WHEN MODAL OPENS
  ============================================================ */

  useEffect(() => {
    if (!open || !rootFolderId) return;
    setModalFolderId(rootFolderId);
    setModalBreadcrumb([]);
    setSelectedDestinationFolder(rootFolderId);
    if (orgId && folder?._id) {
      dispatch(getTargetFolders({ folderId: folder._id, orgId }));
    }
  }, [open, rootFolderId, folder, dispatch, setSelectedDestinationFolder, orgId]);

  /* ============================================================
     DERIVED
  ============================================================ */

  const currentNavigationFolders = useMemo(() => {
    if (!modalFolderId || !Array.isArray(moveTargetFolders)) return [];
    return moveTargetFolders.filter(
      (f) => String(f.parentId ?? "") === String(modalFolderId)
    );
  }, [modalFolderId, moveTargetFolders]);

  const destinationName = useMemo(() => {
    if (modalFolderId === rootFolderId) return "My Folders (Root)";
    return modalBreadcrumb[modalBreadcrumb.length - 1]?.name || "My Folders";
  }, [modalFolderId, rootFolderId, modalBreadcrumb]);

  /* ============================================================
     PICKER NAVIGATION
  ============================================================ */

  const handleFolderClick = useCallback(
    (id: string, name: string) => {
      setModalBreadcrumb((prev) => [...prev, { id, name }]);
      setModalFolderId(id);
      setSelectedDestinationFolder(id);
    },
    [setSelectedDestinationFolder]
  );

  const handleBreadcrumbClick = useCallback(
    (index: number) => {
      if (index === -1) {
        setModalFolderId(rootFolderId);
        setModalBreadcrumb([]);
        setSelectedDestinationFolder(rootFolderId || "");
        return;
      }
      const target = modalBreadcrumb[index];
      if (!target) return;
      setModalFolderId(target.id);
      setModalBreadcrumb(modalBreadcrumb.slice(0, index + 1));
      setSelectedDestinationFolder(target.id);
    },
    [modalBreadcrumb, rootFolderId, setSelectedDestinationFolder]
  );

  /* ============================================================
     MOVE FOLDER
  ============================================================ */

  const handleMove = useCallback(() => {
    if (!folder || !selectedDestinationFolder) return;

    // folder.parentId is null when the folder lives at root level.
    // Treat null parentId as rootFolderId for cache + refresh purposes.
    const sourceParentId = folder.parentId ?? rootFolderId;
    const isSourceRoot = !folder.parentId;

    if (sourceParentId === selectedDestinationFolder) {
      toast.info("Folder is already in this location", infoToastStyle);
      onClose();
      return;
    }

    dispatch(
      moveFolder({
        folderId: folder._id,
        newParentId: selectedDestinationFolder,
        orgId,
      })
    ).then(() => {
      // Invalidate the source parent cache (root or sub-folder)
      if (sourceParentId) dispatch(invalidateFolderCache(sourceParentId));
      // Invalidate the destination cache
      dispatch(invalidateFolderCache(selectedDestinationFolder));

      if (isSourceRoot) {
        // Re-fetch root so the list re-renders without the moved folder
        dispatch(getRootContents({ orgId }));
      } else {
        // Re-fetch the sub-folder the moved folder came from
        dispatch(getFolderContents({ folderId: sourceParentId! }));
      }

      dispatch(setCurrentFolderId(selectedDestinationFolder));
      onClose();
    });
  }, [dispatch, folder, selectedDestinationFolder, rootFolderId, orgId, onClose]);

  /* ============================================================
     RENDER HELPERS
  ============================================================ */

  const renderBreadcrumb = () => (
    <div className="flex items-center gap-2 text-sm mb-4 flex-wrap">
      <button
        onClick={() => handleBreadcrumbClick(-1)}
        className={`flex items-center gap-1 transition-colors ${
          modalBreadcrumb.length === 0
            ? "text-[#FF7619] font-medium"
            : "text-gray-400 hover:text-[#FF7619]"
        }`}
        title="Navigate to root"
      >
        <Home className="w-4 h-4" />
        My Folders
      </button>
      {modalBreadcrumb.map((item, index) => (
        <div key={item.id} className="flex items-center gap-2">
          <ChevronRight className="w-4 h-4 text-gray-600" />
          <button
            onClick={() => handleBreadcrumbClick(index)}
            className="text-gray-400 hover:text-[#FF7619] transition-colors"
            title={`Navigate back to ${item.name}`}
          >
            {item.name}
          </button>
        </div>
      ))}
    </div>
  );

  const renderFolderList = () => {
    if (fmLoading) {
      return (
        <div className="flex items-center justify-center py-8">
          <Loader className="w-5 h-5 text-[#FF7619] animate-spin mr-2" />
          <p className="text-gray-400 text-sm">Loading folders...</p>
        </div>
      );
    }
    if (currentNavigationFolders.length === 0) {
      return (
        <div className="bg-white/5 border border-white/10 rounded-xl p-6 text-center">
          <p className="text-gray-400 text-sm">No subfolders available in this location</p>
        </div>
      );
    }
    return (
      <div className="bg-white/5 border border-white/10 rounded-xl max-h-73 overflow-y-auto hide-scrollbar">
        {currentNavigationFolders.map((f) => (
          <Tooltip key={f._id}>
            <TooltipTrigger asChild>
              <button
                onClick={() => handleFolderClick(f._id, f.name)}
                className={`w-full px-4 py-3 flex items-center gap-3
                  hover:bg-white/10 transition-colors border-b border-white/5 last:border-b-0
                  ${
                    selectedDestinationFolder === f._id
                      ? "bg-[#FF7619]/10 border-l-2 border-[#FF7619]"
                      : ""
                  }`}
              >
                <Folder className="w-4 h-4 text-[#FF7619] shrink-0" />
                <span className="text-sm text-gray-200 truncate">{f.name}</span>
                {selectedDestinationFolder === f._id && (
                  <span className="ml-auto text-[#FF7619] text-xs font-medium">Selected</span>
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">{f.name}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    );
  };

  /* ============================================================
     RENDER
  ============================================================ */

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className={`bg-[#1a1a2e] border-white/10 text-white ${
          isMobile ? "w-[calc(100vw-2rem)] max-w-sm p-4" : "max-w-2xl p-6"
        }`}
      >
        <DialogHeader className={isMobile ? "gap-2" : "gap-3"}>
          <DialogTitle
            className={`font-bold flex items-center gap-3 ${isMobile ? "text-lg" : "text-2xl"}`}
          >
            <div
              className={`rounded-xl flex items-center justify-center bg-[#FF7619] ${
                isMobile ? "w-8 h-8" : "w-10 h-10"
              }`}
            >
              <Move className={`text-white ${isMobile ? "w-4 h-4" : "w-5 h-5"}`} />
            </div>
            Move Folder
          </DialogTitle>
          <DialogDescription
            className={`text-gray-400 ${isMobile ? "text-xs leading-relaxed" : "text-sm"}`}
          >
            Select destination for{" "}
            <span className="text-white font-medium">{folder?.name}</span>
          </DialogDescription>
        </DialogHeader>

        <div className={`space-y-4 py-4 max-h-[60vh] overflow-y-auto ${isMobile ? "px-0" : ""}`}>
          {renderBreadcrumb()}
          <div>
            <Label
              className={`text-gray-300 mb-3 block font-medium ${isMobile ? "text-xs" : "text-sm"}`}
            >
              Navigate to Destination
            </Label>
            {renderFolderList()}
          </div>
          <div className="bg-white/5 rounded-xl p-4 border border-white/10">
            <p className={`text-gray-400 ${isMobile ? "text-xs" : "text-sm"}`}>
              <span className="font-medium text-white">Destination:</span> {destinationName}
            </p>
          </div>
        </div>

        <DialogFooter
          className={`gap-2 flex-col-reverse sm:flex-row ${isMobile ? "mt-4" : "mt-6"}`}
        >
          <Button
            variant="outline"
            onClick={onClose}
            className={`border-white/10 text-gray-400 hover:bg-white/10 rounded-xl ${
              isMobile ? "h-9 px-4 text-xs" : "h-12 px-6"
            }`}
          >
            Cancel
          </Button>
          <Button
            onClick={handleMove}
            disabled={fmLoading || !folder}
            className={`bg-[#FF7619] text-white font-semibold rounded-xl ${
              isMobile ? "h-9 px-4 text-xs" : "h-12 px-6"
            }`}
          >
            {fmLoading ? (
              <>
                <Loader className={`mr-2 animate-spin ${isMobile ? "w-3 h-3" : "w-4 h-4"}`} />
                Moving...
              </>
            ) : (
              <>
                <Move className={`mr-2 ${isMobile ? "w-3 h-3" : "w-4 h-4"}`} />
                Move Folder
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}