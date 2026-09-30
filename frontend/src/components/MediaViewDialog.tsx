import React, { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "./ui/dialog";
import { Maximize2, Minimize2 } from "lucide-react";
import { api } from "../services/api";

interface MediaViewerDialogProps {
  fileId: string | null;
  fileName?: string;
  isOpen: boolean;
  onClose: () => void;
}

export function MediaViewerDialog({
  fileId,
  fileName,
  isOpen,
  onClose,
}: MediaViewerDialogProps) {
  const [content, setContent] = useState<string | null>(null);
  const [contentType, setContentType] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const mediaRef = useRef<HTMLImageElement | HTMLVideoElement | null>(null);

  useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
    };
  }, []);

  useEffect(() => {
    let objectUrl: string | null = null;

    const fetchFileContent = async () => {
      if(!fileId || !isOpen) return;

      setLoading(true);
      setError(null);
      setContent(null);
      setContentType(null);

      try {
        const response = await api.get(`/file/view/${fileId}`, {
          responseType: "blob",
        });

        const blob = response.data;
        const mimeType = blob.type || response.headers["content-type"] || "";

        setContentType(mimeType);

        if(mimeType.startsWith("image/") || mimeType.startsWith("video/") || mimeType === "image/gif") {
          objectUrl = URL.createObjectURL(blob);
          setContent(objectUrl);
        } 
        else if (
          mimeType.startsWith("text/") ||
          mimeType === "application/json" ||
          mimeType === "application/javascript" ||
          mimeType === "application/typescript" ||
          mimeType === "application/xml" ||
          mimeType === "text/csv"
        ) {
          const text = await blob.text();
          setContent(text);
        } 
        else {
          setError("This is the unsupported file format, if you want any queries just contact the developers");
        }
      } 
      catch(err: any) {
        console.error("Failed to fetch file for preview:", err);
        setError("Failed to load file content.");
      } 
      finally {
        setLoading(false);
      }
    };

    fetchFileContent();

    return () => {
      if(objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [fileId, isOpen]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if(!isOpen) return;

      if(e.key === "F12") {
        e.preventDefault();
      }

      if (
        (e.ctrlKey && e.shiftKey && (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j")) ||
        (e.ctrlKey && (e.key === "U" || e.key === "u")) ||
        (e.metaKey && e.altKey && (e.key === "I" || e.key === "i" || e.key === "J" || e.key === "j")) ||
        (e.metaKey && (e.key === "U" || e.key === "u"))
      ) {
        e.preventDefault();
      }
    };

    if(isOpen) {
      document.addEventListener("keydown", handleKeyDown);
    }

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const toggleFullscreen = () => {
    if(!document.fullscreenElement) {
      mediaRef.current?.requestFullscreen().catch((err) => {
        console.error(`Error attempting to enable full-screen mode: ${err.message}`);
      });
    } 
    else {
      document.exitFullscreen();
    }
  };

  const handleContextMenu = (e: React.MouseEvent) => {
    e.preventDefault();
  };

  const isMediaContent = contentType?.startsWith("image/") || contentType?.startsWith("video/");

  const renderContent = () => {
    if(loading) {
      return <div className="flex justify-center items-center h-full min-h-[200px]">Loading...</div>;
    }

    if(error) {
      return (
        <div className="flex justify-center items-center h-full min-h-[200px] text-red-500 text-center p-4">
          {error}
        </div>
      );
    }

    if(!content) return null;

    if(contentType?.startsWith("image/")) {
      return (
        <img
          ref={mediaRef as React.RefObject<HTMLImageElement>}
          src={content}
          alt={fileName || "Preview"}
          className="max-w-full max-h-full object-contain mx-auto"
          onContextMenu={handleContextMenu}
        />
      );
    }

    if(contentType?.startsWith("video/")) {
      return (
        <video
          ref={mediaRef as React.RefObject<HTMLVideoElement>}
          src={content}
          controls
          controlsList="nodownload"
          className="max-w-full max-h-full mx-auto"
          onContextMenu={handleContextMenu}
        />
      );
    }

    return (
      <div
        className="w-full h-full overflow-auto bg-gray-50 dark:bg-gray-900 rounded p-4 text-sm"
        onContextMenu={handleContextMenu}
      >
        <pre className="whitespace-pre-wrap break-words m-0 font-mono">
          {content}
        </pre>
      </div>
    );
  };

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="flex flex-col gap-0 p-0 overflow-hidden w-[90vw] max-w-4xl max-h-[90vh] h-[80vh]">
        <DialogHeader className="p-4 border-b flex flex-row items-center justify-between space-y-0 relative z-10 bg-[var(--theme-bg-card)]">
          <DialogTitle className="truncate pr-8">{fileName || "Media Viewer"}</DialogTitle>
          {isMediaContent && (
            <div className="flex items-center gap-2 absolute right-12 top-1/2 -translate-y-1/2">
              <button
                onClick={toggleFullscreen}
                className="p-1.5 rounded-sm opacity-70 transition-opacity hover:opacity-100 hover:bg-[var(--theme-bg-secondary)] focus:outline-none focus:ring-2 focus:ring-[var(--theme-primary)] focus:ring-offset-2"
                title={isFullscreen ? "Exit Fullscreen" : "Fullscreen"}
              >
                {isFullscreen ? <Minimize2 className="size-4" /> : <Maximize2 className="size-4" />}
              </button>
            </div>
          )}
        </DialogHeader>

        <div className="flex-1 overflow-hidden relative flex items-center justify-center bg-[var(--theme-bg-secondary)]">
          <div className="w-full h-full p-4 flex items-center justify-center overflow-auto">
            {renderContent()}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}