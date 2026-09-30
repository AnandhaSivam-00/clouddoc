import { useEffect, useRef, useState } from "react";
import { DocumentEditor } from "@onlyoffice/document-editor-react";
import axios from "axios";
import { useCanvasWatermark } from "./useCanvasWatermark";
import { useAppDispatch, useAppSelector } from "./hooks/redux-hooks";
import { authUser } from "./features/auth/authSlice";
import { Button } from "./components/ui/button";
import { SharedPolicyDetails } from "./features/policy-file-sharing/policyType";
import { statusUpdateOfSharedPolicy } from "./features/policy-file-sharing/policyApi";
import { toast } from "./components/ui/sonner";
import { errorToastStyle, infoToastStyle, successToastStyle } from "./utils/toastBgColors";
import { FileClock } from "lucide-react";
import { api } from "./services/api";

interface OnlyOfficeEditorProps {
  documentType: string;
  fileId: string;
  fileName: string;
  sharedFile: boolean,
  policyFile: SharedPolicyDetails | undefined
}

const OnlyOfficeEditor = ({ documentType, fileId, fileName, sharedFile, policyFile }: OnlyOfficeEditorProps) => {
  const [config, setConfig] = useState<any>(null);
  const [showPolicyAgree, setShowPolicyAgree] = useState(false)
  const [showStatusMessage, setShowStatusMessage] = useState(false)
  const [isBlurred, setIsBlurred] = useState(false);
  const [showFullscreenPrompt, setShowFullscreenPrompt] = useState(false);
  const isDirtyRef = useRef(false);
  const canEditRef = useRef(false);
  const isViewOnlyRef = useRef(false);

  const user = useAppSelector(authUser)
  const [isTemplate, setIsTemplate] = useState(false);


  const onDocumentStateChange = (e: any) => {
    if (e.data === true) {
      isDirtyRef.current = true;
    }
  };

  const onRequestSave = () => {
    console.log("User requested save");
    // User INTENTION to save → reset dirty
    isDirtyRef.current = false;
  };



  useCanvasWatermark({
    text: user?.firstName!,
    opacity: 0.1,
    rotate: -30
  });

  const enterFullscreen = () => {
    document.documentElement.requestFullscreen?.();
    setIsBlurred(false);
    setShowFullscreenPrompt(false);
  };

  const dispath = useAppDispatch()
  useEffect(() => {
    const fetchConfig = async () => {
      try {
        let response
        if (policyFile) {
          response = await api.get(
            `/file/editor-config/shared/policy/${fileId}`,
            {
              params: {
                documentType,
                fileName,
                token: policyFile.token
              }
            }
          );
        }
        else if (sharedFile) {
          response = await api.get(
            `/file/editor-config/shared/${fileId}`,
            {
              params: {
                documentType,
                fileName,
                sharedFile
              }
            }
          );

        }
        else {
          response = await api.get(
            `/file/editor-config/${fileId}`,
            {
              params: {
                documentType,
                fileName,
              }
            }
          );
        }

        const backendConfig = response.data;

        const canEdit =
          backendConfig.editorConfig?.mode === "edit";

        const policyStatus = backendConfig?.policyStatus;

        if (policyStatus === "shared") {
          setShowPolicyAgree(true);
        } else if (policyStatus) {
          setShowStatusMessage(true);
          toast.info(`You are ${policyStatus} this document`, infoToastStyle);
        } else {
          // optional: silent fail or a generic fallback
          console.warn("policyStatus not available yet");
        }

        const isViewOnly = !canEdit;

        canEditRef.current = canEdit;
        isViewOnlyRef.current = isViewOnly;

        const finalConfig = {
          ...backendConfig,
          editorConfig: {
            ...backendConfig.editorConfig,
            events: {
              onDocumentStateChange,
              onRequestSave,
            },
          },

        };


        setConfig(finalConfig);
        if (backendConfig._templateMetadata?.isTemplate) {
          setIsTemplate(true);
        }

        if (isViewOnly) {
          setShowFullscreenPrompt(true);
        }
      } catch (error) {
        console.error("OnlyOffice config error:", error);
      }
    };

    fetchConfig();
  }, [fileId, documentType, fileName, sharedFile]);

  useEffect(() => {
    const onFullscreenChange = () => {
      if (!document.fullscreenElement && isViewOnlyRef.current) {
        setIsBlurred(true);
        setShowFullscreenPrompt(true);
      }
    };

    document.addEventListener("fullscreenchange", onFullscreenChange);

    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (isViewOnlyRef.current) {
        // Allow only Escape key
        if (e.key !== "Escape") {
          e.preventDefault();
          e.stopPropagation();
        }
      }
    };

    document.addEventListener("keydown", handleKeyDown, true);
    return () =>
      document.removeEventListener("keydown", handleKeyDown, true);
  }, []);

  useEffect(() => {
    const blockContextMenu = (e: MouseEvent) => {
      if (!canEditRef.current) {
        e.preventDefault();
      }
    };

    document.addEventListener("contextmenu", blockContextMenu);
    return () =>
      document.removeEventListener("contextmenu", blockContextMenu);
  }, []);

  useEffect(() => {
    const handleCopy = (e: ClipboardEvent) => {
      if (isViewOnlyRef.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const handlePaste = (e: ClipboardEvent) => {
      if (isViewOnlyRef.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    const handleCut = (e: ClipboardEvent) => {
      if (isViewOnlyRef.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("copy", handleCopy, true);
    document.addEventListener("paste", handlePaste, true);
    document.addEventListener("cut", handleCut, true);

    return () => {
      document.removeEventListener("copy", handleCopy, true);
      document.removeEventListener("paste", handlePaste, true);
      document.removeEventListener("cut", handleCut, true);
    };
  }, []);

  useEffect(() => {
    const blockContextMenu = (e: MouseEvent) => {
      if (isViewOnlyRef.current) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    document.addEventListener("contextmenu", blockContextMenu, true);
    return () =>
      document.removeEventListener("contextmenu", blockContextMenu, true);
  }, []);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (isDirtyRef.current && canEditRef.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, []);


  const handleStatusUpdate = async (status: "agreed" | "disagreed") => {
    if (!policyFile) {
      return toast.error("This is not a policy file", errorToastStyle);
    }
    const res = await dispath(statusUpdateOfSharedPolicy({ email: policyFile.email, fileId: fileId, status, token: policyFile.token }))

    if (statusUpdateOfSharedPolicy.fulfilled.match(res)) {
      toast.success(res.payload.message, successToastStyle)
      setShowPolicyAgree(false)
    }
    if (statusUpdateOfSharedPolicy.rejected.match(res)) {
      toast.error(res.payload, errorToastStyle)

    }
  }
  if (!config) {
    return (
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          alignItems: "center",
          height: "100vh",
        }}
      >
        <div>Loading editor...</div>
      </div>
    );
  }

  return (
    <div style={{ position: "relative", height: "90vh" }}>
      {/* Fullscreen Prompt Overlay */}
      {showFullscreenPrompt && isViewOnlyRef.current && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            width: "100vw",
            height: "100vh",
            backgroundColor: "rgba(0, 0, 0, 0.8)",
            display: "flex",
            flexDirection: "column",
            justifyContent: "center",
            alignItems: "center",
            zIndex: 9999,
            color: "white",
          }}
        >
          <div
            style={{
              backgroundColor: "#1e293b",
              padding: "2rem",
              borderRadius: "12px",
              textAlign: "center",
              maxWidth: "500px",
            }}
          >
            <h2 style={{ marginBottom: "1rem", fontSize: "1.5rem" }}>
              View-Only Mode
            </h2>
            <p style={{ marginBottom: "1.5rem", color: "#cbd5e1" }}>
              This document is in view-only mode. Please switch to fullscreen to
              view the content securely.
            </p>
            <button
              onClick={enterFullscreen}
              style={{
                padding: "0.75rem 2rem",
                fontSize: "1rem",
                backgroundColor: "#3b82f6",
                color: "white",
                border: "none",
                borderRadius: "6px",
                cursor: "pointer",
                fontWeight: "600",
              }}
              onMouseOver={(e) =>
                (e.currentTarget.style.backgroundColor = "#2563eb")
              }
              onMouseOut={(e) =>
                (e.currentTarget.style.backgroundColor = "#3b82f6")
              }
            >
              Enter Fullscreen
            </button>
          </div>
        </div>
      )}

      {/* Editor Container */}
      <div
        style={{
          height: "100%",
          filter: isBlurred ? "blur(8px)" : "none",
          pointerEvents: isBlurred ? "none" : "auto",
          transition: "filter 0.3s ease",
        }}
      >
        <DocumentEditor
          id="onlyoffice-editor"
          // This for Production
          documentServerUrl={`${import.meta.env.VITE_ONLYOFFICE_IP_ADDRESS}`}

          // This For Dev
          // documentServerUrl={`${import.meta.env.VITE_IP_ADDRESS}`}
          config={config}
          onLoadComponentError={(errorCode, errorDescription) =>
            console.error(errorCode, errorDescription)
          }
        />
      </div>

      {/* Security Notice for View-Only Mode */}
      {isViewOnlyRef.current && !isBlurred && (
        <div
          style={{
            position: "fixed",
            bottom: "45px",
            right: "20px",
            backgroundColor: "#1e293b",
            color: "white",
            padding: "0.75rem 1rem",
            borderRadius: "8px",
            fontSize: "0.875rem",
            zIndex: 1000,
            boxShadow: "0 4px 6px rgba(0, 0, 0, 0.3)",
          }}
        >
          🔒 View-Only Mode: Copy, paste, and keyboard shortcuts are disabled
        </div>
      )}
      {showPolicyAgree && !isBlurred && (
        <div
          className="
      fixed bottom-100 right-6 z-[1000]
      bg-slate-900 text-white
      px-4 py-3
      rounded-xl
      shadow-2xl
      flex flex-col gap-3
      animate-slide-up
      w-[260px] translate-x-1
    "
        >
          <p className="text-sm text-slate-300 leading-snug">
            <FileClock /> Please review the policy and confirm your decision to continue.
          </p>

          <div className="flex gap-2">
            <Button
              className="
          flex-1
          bg-orange-500 hover:bg-orange-600
          text-white
          text-sm
          font-medium
          rounded-lg
        "
              onClick={() => handleStatusUpdate("agreed")}
            >
              Agree
            </Button>

            <Button
              variant="outline"
              className="
          flex-1
          border border-red-500
          text-red-400
          hover:bg-red-500 hover:text-white
          text-sm
          font-medium
          rounded-lg
        "
              onClick={() => handleStatusUpdate("disagreed")}
            >
              Disagree
            </Button>
          </div>
        </div>
      )}

    </div>
  );
};

export default OnlyOfficeEditor;