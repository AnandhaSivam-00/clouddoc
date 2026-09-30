import { useEffect, useState } from "react";
import { getFileViewUrl } from "../../../utils/fileTypeUtils";


export function TextViewer({ fileId, fileName }: { fileId: string; fileName: string }) {
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    fetch(getFileViewUrl(fileId), { credentials: "include" })
      .then((res) => res.text())
      .then((text) => { setContent(text); setLoading(false); })
      .catch(() => { setError(true); setLoading(false); });
  }, [fileId]);

  if (loading) return (
    <div className="flex items-center justify-center w-full h-screen bg-[#0a0a0f]">
      <p className="text-gray-400">Loading {fileName}...</p>
    </div>
  );

  if (error) return (
    <div className="flex items-center justify-center w-full h-screen bg-[#0a0a0f]">
      <p className="text-red-400">Failed to load file content.</p>
    </div>
  );

  return (
    <div className="w-full h-screen overflow-auto bg-[#0a0a0f] p-6">
      <p className="text-gray-500 text-xs mb-4">{fileName}</p>
      <pre className="text-gray-300 text-sm whitespace-pre-wrap break-words font-mono leading-relaxed">
        {content}
      </pre>
    </div>
  );
}