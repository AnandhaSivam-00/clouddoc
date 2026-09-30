import { useCallback, useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { renameFile, updateFileTemplate } from "../../../features/file-manager/fileManagerApi";
import { FileItem } from "../../../features/file-manager/fileManagerType";
import { AppDispatch, RootState } from "../../../store";

import { Edit2, Loader } from "lucide-react";
import { Button } from "../../../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "../../../components/ui/dialog";
import { Input } from "../../../components/ui/input";
import { Label } from "../../../components/ui/label";
import { useIsMobile } from "../../../components/ui/use-mobile";
import { SharedFileItem } from "../../../features/sharedwithme/sharedWithMeTypes";
import { authUser } from "../../../features/auth/authSlice";
import { useAppSelector } from "../../../hooks/redux-hooks";

interface EditFileModalProps {
  open: boolean;
  file: FileItem | SharedFileItem | null;
  onClose: () => void;
}

export function EditFileModal({ open, file, onClose }: EditFileModalProps) {
  const dispatch = useDispatch<AppDispatch>();
  const loading = useSelector((state: RootState) => state.fileManager.loading);
  const isMobile = useIsMobile();
  const user = useAppSelector(authUser);

  const isSuperAdmin = user?.role === 'super-admin';

  const [fileBaseName, setFileBaseName] = useState("");
  const [fileExtension, setFileExtension] = useState("");
  const [isTemplate, setIsTemplate] = useState(false);

  // Initialise local state whenever the file prop changes
  useEffect(() => {
    if (!file) return;

    const lastDot = file.name.lastIndexOf(".");
    if (lastDot !== -1) {
      setFileBaseName(file.name.substring(0, lastDot));
      setFileExtension(file.name.substring(lastDot));
    } else {
      setFileBaseName(file.name);
      setFileExtension("");
    }

    // Pre-fill the toggle from the file's current value
    // FileItem has isTemplate; SharedFileItem may not — default false
    setIsTemplate((file as FileItem).isTemplate ?? false);
  }, [file]);

  const handleSave = useCallback(async () => {
    if (!file || !fileBaseName.trim()) return;

    const newName = fileBaseName.trim() + fileExtension;
    const nameChanged = newName !== file.name;
    const templateChanged = isSuperAdmin &&
      (file as FileItem).isTemplate !== isTemplate;

    // Run both updates in parallel if both changed; otherwise just the one that changed
    const tasks: Promise<any>[] = [];

    if (nameChanged) {
      tasks.push(
        dispatch(renameFile({ fileId: file._id, newName })).unwrap()
      );
    }

    if (templateChanged) {
      tasks.push(
        dispatch(updateFileTemplate({ fileId: file._id, isTemplate })).unwrap()
      );
    }

    if (tasks.length === 0) {
      onClose();
      return;
    }

    try {
      await Promise.all(tasks);
      onClose();
      setFileBaseName("");
      setFileExtension("");
    } catch {
      // Errors are handled by the slice (toast via success/error effect)
    }
  }, [dispatch, file, fileBaseName, fileExtension, isTemplate, isSuperAdmin, onClose]);

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent
        className={`bg-[#1a1a2e] border-white/10 text-white ${
          isMobile ? "w-[calc(100vw-2rem)] max-w-sm p-4" : "max-w-md p-6"
        }`}
      >
        <DialogHeader className={isMobile ? "gap-2" : "gap-3"}>
          <DialogTitle
            className={`font-bold text-white ${isMobile ? "text-lg" : "text-2xl"}`}
          >
            Edit File
          </DialogTitle>
          <DialogDescription
            className={`text-gray-400 ${
              isMobile ? "text-xs leading-relaxed" : "text-sm"
            }`}
          >
            Edit file information
          </DialogDescription>
        </DialogHeader>

        <div
          className={`space-y-4 py-4 overflow-y-auto max-h-[60vh] ${
            isMobile ? "px-0" : ""
          }`}
        >
          {/* ── File Name ── */}
          <div>
            <Label
              htmlFor="editFileName"
              className={`text-gray-300 mb-2 block font-medium ${
                isMobile ? "text-xs" : "text-sm"
              }`}
            >
              File Name
            </Label>
            <Input
              id="editFileName"
              value={fileBaseName}
              onChange={(e) => {
                // Prevent dots in the base name — extension is fixed
                const value = e.target.value.replace(/\./g, "");
                setFileBaseName(value);
              }}
              className={`bg-white/5 border-white/10 text-white rounded-xl focus:border-[#FF7619] ${
                isMobile ? "h-9 text-xs px-3" : "h-12 px-4"
              }`}
            />
            {fileExtension && (
              <p className={`text-gray-400 mt-2 ${isMobile ? "text-xs" : "text-sm"}`}>
                Extension:{" "}
                <span className="text-white font-medium">{fileExtension}</span>
              </p>
            )}
          </div>

          {/* ── Template Toggle (super-admin + docx only) ── */}
          {isSuperAdmin && file && (file as FileItem).fileType === 'docx' && (
            <div className="flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-4 py-3">
              <div>
                <p className={`text-white font-medium ${isMobile ? "text-xs" : "text-sm"}`}>
                  Org Template
                </p>
                <p className={`text-gray-400 mt-0.5 ${isMobile ? "text-[10px]" : "text-xs"}`}>
                  Auto-fills org name &amp; logo for each viewer
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={isTemplate}
                onClick={() => setIsTemplate((prev) => !prev)}
                className={`relative flex-shrink-0 w-11 h-6 rounded-full transition-colors duration-200 focus:outline-none focus:ring-2 focus:ring-[#FF7619]/50 ${
                  isTemplate ? "bg-[#FF7619]" : "bg-white/20"
                }`}
              >
                <span
                  className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform duration-200 ${
                    isTemplate ? "translate-x-5" : "translate-x-0"
                  }`}
                />
              </button>
            </div>
          )}
        </div>

        <DialogFooter
          className={`gap-2 flex-col-reverse sm:flex-row ${isMobile ? "mt-4" : "mt-6"}`}
        >
          <Button
            variant="outline"
            onClick={onClose}
            className={`border-white/10 text-gray-400 hover:bg-white/10 hover:text-white rounded-xl ${
              isMobile ? "h-9 px-4 text-xs" : "h-12 px-6"
            }`}
          >
            Cancel
          </Button>
          <Button
            onClick={handleSave}
            disabled={loading || !fileBaseName.trim()}
            className={`rounded-xl shadow-lg text-white font-semibold ${
              isMobile ? "h-9 px-4 text-xs" : "h-12 px-6"
            }`}
            style={{
              backgroundColor: "#FF7619",
              boxShadow: "0 10px 15px -3px rgba(255, 118, 25, 0.3)",
            }}
          >
            {loading ? (
              <>
                <Loader
                  className={`mr-2 animate-spin ${isMobile ? "w-3 h-3" : "w-4 h-4"}`}
                />
                Saving...
              </>
            ) : (
              <>
                <Edit2 className={`mr-2 ${isMobile ? "w-3 h-3" : "w-4 h-4"}`} />
                Save Changes
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}