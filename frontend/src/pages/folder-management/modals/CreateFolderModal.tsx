import { useDispatch, useSelector } from "react-redux";
import { AppDispatch, RootState } from "../../../store";
import { useCallback, useState } from "react";
import { createFolder } from "../../../features/file-manager/fileManagerApi";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../components/ui/dialog";
import { FolderPlus, Loader } from "lucide-react";
import { Label } from "../../../components/ui/label";
import { Input } from "../../../components/ui/input";
import { Button } from "../../../components/ui/button";
import { useIsMobile } from "../../../components/ui/use-mobile";
import { currentOrgId } from "../../../features/file-manager/fileManagerSelectors";


interface CreateFolderModalProps{
    open: boolean;
    parentFolderId: string | null;
    onClose: ()=> void;
}

export function CreateFolderModal({
    open,
    parentFolderId,
    onClose,
}: CreateFolderModalProps){
    const dispatch = useDispatch<AppDispatch>();
    const loading = useSelector((state:RootState)=>state.fileManager.loading);
    const isMobile = useIsMobile();
    const orgId = useSelector(currentOrgId);

    const [folderName, setFolderName] = useState("");

    const handleCreate = useCallback(() =>{
        if (!folderName.trim()) return;
        dispatch(
      createFolder({
        folderName: folderName.trim(),
        parentId: parentFolderId,
        orgId
      })
    ).then(() => {
      setFolderName('');
      onClose();
    });
  }, [folderName, parentFolderId, dispatch, onClose]);

  return(
      <Dialog open={open} onOpenChange={onClose}>
        <DialogContent className={`bg-[#1a1a2e] border-white/10 text-white ${isMobile ? 'w-[calc(100vw-2rem)] max-w-sm p-4' : 'max-w-md p-6'}`}>
          <DialogHeader className={`${isMobile ? 'gap-2' : 'gap-3'}`}>
            <DialogTitle className={`font-bold text-white flex items-center gap-3 ${isMobile ? 'text-lg' : 'text-2xl'}`}>
              <div
                className={`rounded-xl flex items-center justify-center shadow-lg ${isMobile ? 'w-8 h-8' : 'w-10 h-10'}`}
                style={{
                  backgroundColor: '#FF7619',
                  boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)',
                }}
              >
                <FolderPlus className={`text-white ${isMobile ? 'w-4 h-4' : 'w-5 h-5'}`} />
              </div>
              Create New Folder
            </DialogTitle>
            <DialogDescription className={`text-gray-400 ${isMobile ? 'text-xs leading-relaxed' : 'text-sm'}`}>Add a new folder to organize your files</DialogDescription>
          </DialogHeader>

          <div className={`space-y-4 py-4 overflow-y-auto max-h-[60vh] ${isMobile ? 'px-0' : ''}`}>
            <div>
              <Label htmlFor="folderName" className={`text-gray-300 mb-2 block font-medium ${isMobile ? 'text-xs' : 'text-sm'}`}>
                Folder Name
              </Label>
              <Input
                id="folderName"
                value={folderName}
                onChange={(e: any) => setFolderName(e.target.value)}
                placeholder="Enter folder name"
                className={`bg-white/5 border-white/10 text-white placeholder:text-gray-500 rounded-xl focus:border-[#FF7619] ${isMobile ? 'h-9 text-xs px-3' : 'h-12 px-4'}`}
              />
            </div>
          </div>

          <DialogFooter className={`gap-2 flex-col-reverse sm:flex-row ${isMobile ? 'mt-4' : 'mt-6'}`}>
            <Button
              variant="outline"
              onClick={onClose}
              className={`border-white/10 text-gray-400 hover:bg-white/10 hover:text-white rounded-xl ${isMobile ? 'h-9 px-4 text-xs' : 'h-12 px-6'}`}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreate}
              disabled={loading}
              className={`rounded-xl shadow-lg text-white font-semibold ${isMobile ? 'h-9 px-4 text-xs' : 'h-12 px-6'}`}
              style={{
                backgroundColor: '#FF7619',
                boxShadow: '0 10px 15px -3px rgba(255, 118, 25, 0.3)',
              }}
            >
              {loading ? (
                <>
                  <Loader className={`mr-2 animate-spin ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                  Creating...
                </>
              ) : (
                <>
                  <FolderPlus className={`mr-2 ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                  Create Folder
                </>
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
  )
}