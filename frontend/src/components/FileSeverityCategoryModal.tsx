import { useState } from "react";
import { X, Tag, AlertTriangle, Mail } from "lucide-react";
import { cn } from "./ui/utils";
import { useAppDispatch } from "../hooks/redux-hooks";
import { severityUpdateFile } from "../features/file-manager/fileManagerApi";

interface Props {
  isOpen: boolean;
  onClose: () => void;
  selectedFiles: string[];
  orgId?: string | null;
}

const CATEGORIES = ["finance", "tech", "hr", "policy","others"];
const SEVERITIES = ["info", "standard", "high", "critical"];

export function FileSeverityCategoryModal({
  isOpen,
  onClose,
  selectedFiles,
  orgId
}: Readonly<Props>) {
  const dispatch = useAppDispatch();

  const [category, setCategory] = useState<string | null>(null);
  const [severity, setSeverity] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleApply = async () => {
    if (!category && !severity) return;

    setLoading(true);

    const res = await dispatch(
      severityUpdateFile({
        fileIds: selectedFiles,
        category: category ?? undefined,
        severity: severity ?? undefined,
        orgId: orgId ?? null
      })
    );

    setLoading(false);

    if (severityUpdateFile.fulfilled.match(res)) {
      onClose();
      setCategory(null);
      setSeverity(null);
    } else {
      alert("Failed to update files");
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm z-50 flex items-center justify-center">
      <div className="bg-[#1a1a2e] border border-white/10 rounded-2xl w-full max-w-lg p-6 shadow-xl">

        {/* Header */}
        <div className="flex justify-between items-center mb-6">
            <div className="flex items-center space-x-4">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-orange-500 to-orange-600 flex items-center justify-center shadow-lg">
              <Tag className="w-6 h-6 text-white" />
            </div>
           
          <h2 className="text-xl font-semibold text-white">
            Set Category & Severity
          </h2>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-white/10 rounded-lg"
          >
            <X className="w-5 h-5 text-gray-400 " />
          </button>
        </div>

        <div className="bg-white/5 rounded-xl p-4 mb-6">
                            <div className="flex items-center space-x-4">
                                <div className="w-10 h-10 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                                    <Mail className="w-5 h-5 text-blue-400" />
                                </div>
                                <div className='ml-4'>
                                    <p className="text-white font-medium">{selectedFiles.length} Files</p>
                                    <p className="text-sm text-gray-400">Ready to set the Severvity</p>
                                </div>
                            </div>
                        </div>

        {/* Category */}
        <div className="mb-6">
          <h4 className="text-white mb-3 flex items-center gap-2">
            <Tag className="w-4 h-4" /> Category
          </h4>
          <div className="grid grid-cols-2 gap-3">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={cn(
                  "p-3 rounded-xl border text-left transition-all",
                  "bg-white/5 border-white/10 hover:bg-white/10",
                  category === c && "border-orange-400 bg-orange-500/20"
                )}
              >
                <span className="text-white capitalize">{c}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Severity */}
        <div className="mb-6">
          <h4 className="text-white mb-3 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" /> Severity
          </h4>
          <div className="grid grid-cols-2 gap-3">
            {SEVERITIES.map((s) => (
              <button
                key={s}
                onClick={() => setSeverity(s)}
                className={cn(
                  "p-3 rounded-xl border text-left transition-all",
                  "bg-white/5 border-white/10 hover:bg-white/10",
                  severity === s && "border-red-400 bg-red-500/20"
                )}
              >
                <span className="text-white capitalize">{s}</span>
              </button>
            ))}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-3 pt-4 border-t border-white/10">
          <button
            onClick={onClose}
            className="px-5 py-2 text-gray-400 hover:text-white"
          >
            Cancel
          </button>
          <button
            disabled={loading || (!category && !severity)}
            onClick={handleApply}
            className="px-6 py-2 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-xl disabled:opacity-50"
          >
            {loading ? "Applying..." : `Apply (${selectedFiles.length})`}
          </button>
        </div>
      </div>
    </div>
  );
}
