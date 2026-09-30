import { getFileViewUrl } from "../../../utils/fileTypeUtils";


export function ImageViewer({ fileId, fileName }: { fileId: string; fileName: string }) {
  return (
    <div className="flex items-center justify-center w-full h-screen bg-black">
      <img
        src={getFileViewUrl(fileId)}
        alt={fileName}
        className="max-w-full max-h-full object-contain"
      />
    </div>
  );
}