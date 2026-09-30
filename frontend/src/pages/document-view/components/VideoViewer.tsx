import { getFileViewUrl } from "../../../utils/fileTypeUtils";


export function VideoViewer({ fileId }: { fileId: string }) {
  return (
    <div className="flex items-center justify-center w-full h-screen bg-black">
      <video controls autoPlay className="max-w-full max-h-full" src={getFileViewUrl(fileId)}>
        Your browser does not support video playback.
      </video>
    </div>
  );
}