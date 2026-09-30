import { Edit2, Loader } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Button } from "../../../components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "../../../components/ui/dialog";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { useIsMobile } from "../../../components/ui/use-mobile";
import { renameFolder } from "../../../features/file-manager/fileManagerApi";
import { FolderItem } from "../../../features/file-manager/fileManagerType";
import { AppDispatch, RootState } from "../../../store";


interface EditFolderModalProps {
    open: boolean;
    folder: FolderItem | null;
    onClose: () => void;
}

export function EditFolderModal({
    open,
    folder,
    onClose,
}: EditFolderModalProps) {
    const dispatch = useDispatch<AppDispatch>();
    const loading = useSelector((state: RootState) => state.fileManager.loading);

    const [folderName, setFolderName] = useState('');

    useEffect(() => {
        if (folder) {
            setFolderName(folder.name);
        }
    }, [folder]);

    const handleSave = useCallback(() => {
        if (!folder || !folderName.trim()) return;

        dispatch(
            renameFolder({
                folderId: folder._id,
                newName: folderName.trim(),
            })
        ).then(() => {
            onClose();
        });
    }, [folder, folderName, dispatch, onClose]);

    const isMobile = useIsMobile();

    return(
        <Dialog open={open} onOpenChange={onClose}>
                <DialogContent className={`bg-[#1a1a2e] border-white/10 text-white ${isMobile ? 'w-[calc(100vw-2rem)] max-w-sm p-4' : 'max-w-md p-6'}`}>
                  <DialogHeader className={`${isMobile ? 'gap-2' : 'gap-3'}`}>
                    <DialogTitle className={`font-bold text-white ${isMobile ? 'text-lg' : 'text-2xl'}`}>Edit Folder</DialogTitle>
                    <DialogDescription className={`text-gray-400 ${isMobile ? 'text-xs leading-relaxed' : 'text-sm'}`}>Update folder information</DialogDescription>
                  </DialogHeader>
        
                  <div className={`space-y-4 py-4 overflow-y-auto max-h-[60vh] ${isMobile ? 'px-0' : ''}`}>
                    <div>
                      <Label htmlFor="editFolderName" className={`text-gray-300 mb-2 block font-medium ${isMobile ? 'text-xs' : 'text-sm'}`}>
                        Folder Name
                      </Label>
                      <Input
                        id="editFolderName"
                        value={folderName}
                        onChange={(e: any) => setFolderName(e.target.value)}
                        className={`bg-white/5 border-white/10 text-white rounded-xl focus:border-[#FF7619] ${isMobile ? 'h-9 text-xs px-3' : 'h-12 px-4'}`}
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
                      onClick={handleSave}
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
                          Saving...
                        </>
                      ) : (
                        <>
                          <Edit2 className={`mr-2 ${isMobile ? 'w-3 h-3' : 'w-4 h-4'}`} />
                          Save Changes
                        </>
                      )}
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
    )
}