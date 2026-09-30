import { useEffect, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import OnlyOfficeEditor from "../OnlyOfficeEditor";
import { useAppSelector, useAppDispatch } from "../hooks/redux-hooks";
import { authUser } from "../features/auth/authSlice";
import { SharedPolicyDetails } from "../features/policy-file-sharing/policyType";
import { getFileCategory } from "../utils/fileTypeUtils";
import { getFileMetadata } from "../features/file-manager/fileManagerApi";
import { ImageViewer } from "../pages/document-view/components/ImageViewer";
import { VideoViewer } from "../pages/document-view/components/VideoViewer";
import { AudioViewer } from "../pages/document-view/components/AudioViewer";
import { TextViewer } from "../pages/document-view/components/TextViewer";


const FileViewPage = () => {
  const { fileId } = useParams<{ fileId: string }>();
  const location   = useLocation();
  const navigate   = useNavigate();
  const dispatch   = useAppDispatch();
  const user       = useAppSelector(authUser);

  const state = location.state as
    | { fileName: string; documentType: string; sharedFile?: boolean; policyFile?: SharedPolicyDetails }
    | undefined;

  // ── Resolved file type from DB ──────────────────────────────────────────
  const [fileType, setFileType]   = useState<string | null>(null);
  const [fileName, setFileName]   = useState<string>(state?.fileName ?? "");
  const [loadingMeta, setLoadingMeta] = useState(true);

  useEffect(() => {
    // if (!user) { navigate("/", { replace: true }); return; }
    if (!fileId) return;

    dispatch(getFileMetadata({ fileId }))
      .unwrap()
      .then((meta) => {
        // meta.fileType is exactly what's in your DB e.g. "docx", "mp4", "png"
        setFileType(meta.data!.fileType);
        setFileName(meta.data!.name);
      })
      .catch(() => {
        // Fallback to location.state if metadata fetch fails
        setFileType(state?.documentType ?? "unknown");
      })
      .finally(() => setLoadingMeta(false));
  }, [fileId]);

  // ── Guards ──────────────────────────────────────────────────────────────
  if (!fileId) return <div className="text-white p-8">File not found</div>;

  if (loadingMeta) return (
    <div className="flex items-center justify-center w-full h-screen bg-[#0a0a0f]">
      <p className="text-gray-400 animate-pulse">Loading file...</p>
    </div>
  );

  // ── Route to correct viewer ─────────────────────────────────────────────
  const category = getFileCategory(fileType ?? "");
  const { sharedFile = false, policyFile } = state ?? {};

  switch (category) {
    case "document":
      return (
        <OnlyOfficeEditor
          fileId={fileId}
          fileName={fileName}
          documentType={fileType!}   // already exact DB value e.g. "docx"
          sharedFile={sharedFile}
          policyFile={policyFile}
        />
      );
    case "pdf":
      return (
        <OnlyOfficeEditor
          fileId={fileId}
          fileName={fileName}
          documentType={fileType!}   // already exact DB value e.g. "docx"
          sharedFile={sharedFile}
          policyFile={policyFile}
        />
      );
    case "image":
      return <ImageViewer fileId={fileId} fileName={fileName} />;
    case "video":
      return <VideoViewer fileId={fileId} />;
    case "audio":
      return <AudioViewer fileId={fileId} fileName={fileName} />;
    case "text":
      return <TextViewer fileId={fileId} fileName={fileName} />;
    default:
      return (
        <div className="flex items-center justify-center w-full h-screen bg-[#0a0a0f]">
          <p className="text-gray-400">
            Unsupported file type: <span className="text-white">{fileType}</span>
          </p>
        </div>
      );
  }
};

export default FileViewPage;