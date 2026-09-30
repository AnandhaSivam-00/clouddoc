import { getFileViewUrl } from "../../../utils/fileTypeUtils";


export function AudioViewer({ fileId, fileName }: { fileId: string; fileName: string }) {
  return (
    <div className="flex items-center justify-center w-full h-screen bg-[#0a0a0f]">
      <div className="bg-[#1a1a2e] rounded-2xl p-10 flex flex-col items-center gap-6 border border-white/10 w-full max-w-md mx-4">
        <div className="w-16 h-16 rounded-full bg-[#FF7619]/10 flex items-center justify-center">
          <svg className="w-8 h-8 text-[#FF7619]" fill="currentColor" viewBox="0 0 24 24">
            <path d="M12 3v10.55A4 4 0 1 0 14 17V7h4V3h-6z" />
          </svg>
        </div>
        <p className="text-white font-medium text-center truncate w-full">{fileName}</p>
        <audio controls src={getFileViewUrl(fileId)} className="w-full">
          Your browser does not support audio playback.
        </audio>
      </div>
    </div>
  );
}