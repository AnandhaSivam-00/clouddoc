import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useIsMobile } from "../../../components/ui/use-mobile";
import { AppDispatch, RootState } from "../../../store";

import {
  getFolderContents,
  getRootContents,
  getmoveFileTargetFolders,
  moveFiles,
} from "../../../features/file-manager/fileManagerApi";
import {
  clearFileSelection,
  invalidateFolderCache,
} from "../../../features/file-manager/fileManagerSlice";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";

import { ChevronRight, Folder, Home, Loader, Move } from "lucide-react";
import { Button } from "../../../components/ui/button";
import { Label } from "../../../components/ui/label";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../../components/ui/tooltip";

import { toast } from "../../../components/ui/sonner";
import { currentOrgId } from "../../../features/file-manager/fileManagerSelectors";
import { infoToastStyle } from "../../../utils/toastBgColors";

/* ================================================================== */
/* TYPES                                                               */
/* ================================================================== */

interface MoveFilesModalProps {
  open: boolean;
  selectedFiles: string[];
  selectedDestinationFolder: string;
  setSelectedDestinationFolder: (id: string) => void;
  rootFolderId: string | null;
  currentFolderId: string | null;
  onClose: () => void;
}

/* ================================================================== */
/* COMPONENT                                                           */
/* ================================================================== */

export function MoveFilesModal({
  open,
  selectedFiles,
  selectedDestinationFolder,
  setSelectedDestinationFolder,
  rootFolderId,
  currentFolderId,
  onClose,
}: MoveFilesModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const isMobile = useIsMobile();
  const orgId = useSelector(currentOrgId);

  const fmLoading = useSelector((state: RootState) => state.fileManager.loading);
  const moveFileTargetFolders = useSelector(
    (state: RootState) => state.fileManager.moveFileTargetFolders
  );

  /* ================================================================== */
  /* LOCAL STATE - MODAL NAVIGATION                                     */
  /* ================================================================== */

  const [modalFolderId, setModalFolderId] = useState<string | null>(null);
  const [modalBreadcrumb, setModalBreadcrumb] = useState<{ id: string; name: string }[]>([]);

  /* ================================================================== */
  /* INIT MODAL                                                         */
  /* ================================================================== */

  useEffect(() => {
    if (!open) return;
    setModalFolderId(rootFolderId);
    setModalBreadcrumb([]);
    setSelectedDestinationFolder(rootFolderId || "");
    dispatch(getmoveFileTargetFolders({ orgId }));
  }, [open, rootFolderId, dispatch]);

  /* ================================================================== */
  /* DERIVED                                                            */
  /* ================================================================== */

  const currentNavigationFolders = useMemo(() => {
    if (!modalFolderId || !Array.isArray(moveFileTargetFolders)) return [];
    return moveFileTargetFolders.filter(
      (f) => String(f.parentId ?? "") === String(modalFolderId)
    );
  }, [modalFolderId, moveFileTargetFolders]);

  const destinationName = useMemo(() => {
    if (modalFolderId === rootFolderId) return "My Folders (Root)";
    return modalBreadcrumb[modalBreadcrumb.length - 1]?.name || "My Folders";
  }, [modalFolderId, rootFolderId, modalBreadcrumb]);

  /* ================================================================== */
  /* PICKER NAVIGATION                                                  */
  /* ================================================================== */

  const handleFolderClick = useCallback(
    (folderId: string, folderName: string) => {
      setModalBreadcrumb((prev) => [...prev, { id: folderId, name: folderName }]);
      setModalFolderId(folderId);
      setSelectedDestinationFolder(folderId);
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

  /* ================================================================== */
  /* MOVE FILES                                                         */
  /* ================================================================== */

  const handleMoveFiles = useCallback(() => {
    if (!selectedDestinationFolder || selectedFiles.length === 0) return;

    // Resolve the true source folder:
    // When browsing root, currentFolderId may be null — fall back to rootFolderId
    // so the slice can correctly remove files from the root cache entry.
    const sourceFolderId = currentFolderId ?? rootFolderId;
    const isSourceRoot = !currentFolderId;

    if (selectedDestinationFolder === sourceFolderId) {
      toast.info("Files are already in this folder", infoToastStyle);
      onClose();
      return;
    }

    dispatch(
      moveFiles({
        filesId: selectedFiles,
        folderId: selectedDestinationFolder,
        // Pass the resolved sourceFolderId so the slice removes files from the
        // correct cache key (rootFolderId when at root level).
        sourceFolderId,
      })
    ).then(() => {
      // Invalidate source cache
      if (sourceFolderId) dispatch(invalidateFolderCache(sourceFolderId));
      // Invalidate destination cache
      dispatch(invalidateFolderCache(selectedDestinationFolder));

      if (isSourceRoot) {
        // Re-fetch root so the list re-renders without the moved files
        dispatch(getRootContents({orgId}));
      } else {
        // Re-fetch the sub-folder the files were moved from
        dispatch(getFolderContents({ folderId: sourceFolderId! }));
      }

      dispatch(clearFileSelection());
      onClose();
    });
  }, [
    dispatch,
    selectedDestinationFolder,
    selectedFiles,
    currentFolderId,
    rootFolderId,
    onClose,
  ]);

  /* ================================================================== */
  /* RENDER HELPERS                                                     */
  /* ================================================================== */

  const renderBreadcrumb = () => (
    <div className="flex items-center gap-2 text-sm mb-4 flex-wrap">
      <button
        onClick={() => handleBreadcrumbClick(-1)}
        className={`flex items-center gap-1 ${
          modalBreadcrumb.length === 0
            ? "text-[#FF7619] font-medium"
            : "text-gray-400 hover:text-[#FF7619]"
        }`}
      >
        <Home className="w-4 h-4" />
        My Folders
      </button>
      {modalBreadcrumb.map((item, index) => (
        <div key={item.id} className="flex items-center gap-2">
          <ChevronRight className="w-4 h-4 text-gray-600" />
          <button
            onClick={() => handleBreadcrumbClick(index)}
            className="text-gray-400 hover:text-[#FF7619]"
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
        <div className="flex justify-center py-8">
          <Loader className="w-5 h-5 animate-spin text-[#FF7619]" />
        </div>
      );
    }
    if (currentNavigationFolders.length === 0) {
      return (
        <div className="bg-white/5 border border-white/10 rounded-xl p-6 text-center">
          <p className="text-gray-400 text-sm">No subfolders available</p>
        </div>
      );
    }
    return (
      <div className="bg-white/5 border border-white/10 rounded-xl max-h-73 overflow-y-auto hide-scrollbar">
        {currentNavigationFolders.map((folder) => (
          <Tooltip key={folder._id}>
            <TooltipTrigger asChild>
              <button
                onClick={() => handleFolderClick(folder._id, folder.name)}
                className={`w-full px-4 py-3 flex items-center gap-3 hover:bg-white/10 transition-colors ${
                  selectedDestinationFolder === folder._id
                    ? "bg-[#FF7619]/10 border-l-2 border-[#FF7619]"
                    : ""
                }`}
              >
                <Folder className="w-4 h-4 text-[#FF7619]" />
                <span className="text-sm text-gray-200 truncate">{folder.name}</span>
                {selectedDestinationFolder === folder._id && (
                  <span className="ml-auto text-[#FF7619] text-xs">Selected</span>
                )}
              </button>
            </TooltipTrigger>
            <TooltipContent side="right">{folder.name}</TooltipContent>
          </Tooltip>
        ))}
      </div>
    );
  };

  /* ================================================================== */
  /* RENDER                                                             */
  /* ================================================================== */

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
              className={`rounded-xl flex items-center justify-center ${isMobile ? "w-8 h-8" : "w-10 h-10"}`}
              style={{ backgroundColor: "#FF7619" }}
            >
              <Move className={`text-white ${isMobile ? "w-4 h-4" : "w-5 h-5"}`} />
            </div>
            Move Files
          </DialogTitle>
          <DialogDescription
            className={`text-gray-400 ${isMobile ? "text-xs leading-relaxed" : "text-sm"}`}
          >
            Select destination folder for{" "}
            <span className="text-white font-medium">{selectedFiles.length}</span> file(s)
          </DialogDescription>
        </DialogHeader>

        <div className={`space-y-4 py-4 overflow-y-auto max-h-[60vh] ${isMobile ? "px-0" : ""}`}>
          {renderBreadcrumb()}
          <div>
            <Label className={`text-gray-300 mb-3 block font-medium ${isMobile ? "text-xs" : "text-sm"}`}>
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
            className={`${isMobile ? "h-9 px-4 text-xs" : "h-12 px-6"}`}
          >
            Cancel
          </Button>
          <Button
            onClick={handleMoveFiles}
            disabled={fmLoading || selectedFiles.length === 0}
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
                Move {selectedFiles.length} Files
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}