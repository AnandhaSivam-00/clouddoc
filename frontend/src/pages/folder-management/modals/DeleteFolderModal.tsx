import { Loader } from "lucide-react";
import { useCallback } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Button } from "../../../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../components/ui/dialog";
import { useIsMobile } from "../../../components/ui/use-mobile";
import { deleteFolder } from "../../../features/file-manager/fileManagerApi";
import { FolderItem } from "../../../features/file-manager/fileManagerType";
import { AppDispatch, RootState } from "../../../store";


interface DeleteFolderModalProps{
    open: boolean;
    folder: FolderItem | null;
    onClose: ()=>void;
}

export function DeleteFolderModal({
    open,
    folder,
    onClose,
}: DeleteFolderModalProps){
    const dispatch = useDispatch<AppDispatch>();
    const loading = useSelector((state: RootState)=>state.fileManager.loading);
    const isMobile = useIsMobile();

    const handleDelete = useCallback(() => {
  if (!folder) return;

  dispatch(deleteFolder({ folderId: folder._id }))
    .unwrap()                     // ✅ throws if rejected
    .then(() => onClose())        // ✅ only close on success
    .catch(() => {});             // error is already handled by the slice
}, [folder, dispatch, onClose]);

  return(
    <Dialog open={open} onOpenChange={onClose}>
            <DialogContent className={`bg-[#1a1a2e] border-white/10 text-white ${isMobile ? 'w-[calc(100vw-2rem)] max-w-sm p-4' : 'max-w-md p-6'}`}>
              <DialogHeader className={`${isMobile ? 'gap-2' : 'gap-3'}`}>
                <DialogTitle className={`font-bold ${isMobile ? 'text-lg' : 'text-xl'}`}>Delete Folder</DialogTitle>
                <DialogDescription className={`text-gray-400 ${isMobile ? 'text-xs leading-relaxed' : 'text-sm'}`}>
                  Are you sure you want to delete "{folder?.name}"?
                </DialogDescription>
              </DialogHeader>
              <DialogFooter className={`gap-2 flex-col-reverse sm:flex-row ${isMobile ? 'mt-4' : 'mt-6'}`}>
                <Button
                  variant="outline"
                  onClick={onClose}
                  className={`border-white/10 text-gray-400 hover:bg-white/10 hover:text-white rounded-xl ${isMobile ? 'h-9 px-4 text-xs' : 'h-12 px-6'}`}
                >
                  Cancel
                </Button>
                <Button
                  onClick={handleDelete}
                  disabled={loading}
                  className={`bg-red-500 hover:bg-red-600 rounded-xl ${isMobile ? 'h-9 px-4 text-xs' : 'h-12 px-6'}`}
                >
                  {loading ? (
                    <>
                      <Loader className={`mr-2 animate-spin ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                      Deleting...
                    </>
                  ) : (
                    'Delete'
                  )}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
  )
}