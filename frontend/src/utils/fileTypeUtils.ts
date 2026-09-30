export type FileCategory =
  | "document"
  | "pdf"
  | "image"
  | "video"
  | "audio"
  | "text"
  | "unknown";

export function getFileCategory(documentType: string): FileCategory {
  const t = documentType?.toLowerCase();

  if (["docx", "xlsx", "pptx", "doc", "xls", "ppt", "word", "excel", "cell", "slide"].includes(t))
    return "document";
  if (t === "pdf") return "pdf";
  if (["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp"].includes(t)) return "image";
  if (["mp4", "webm", "mov", "avi", "mkv"].includes(t)) return "video";
  if (["mp3", "wav", "ogg", "aac", "flac"].includes(t)) return "audio";
  if (["txt", "csv", "json", "xml", "md", "log"].includes(t)) return "text";

  return "unknown";
}

const BASE_URL = import.meta.env.VITE_API_BASE_URL || "http://localhost:5000/api/v1";

// For image, video, audio, text → viewFileController
export const getFileViewUrl = (fileId: string) =>
  `${BASE_URL}/file/view/${fileId}`;

// For PDF → getFile controller (streams directly)
export const getFileStreamUrl = (fileId: string) =>
  `${BASE_URL}/files/${fileId}`;