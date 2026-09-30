import { Router } from "express";
import {
  callback,
  editorConfig,
  sharedFileEditorConfig,
  sharedPolicyFileEditorConfig,
  updateDownloadsCount
} from "../controllers/editor-config.controller";
import { authorizeRoles } from "../middleware/auth.roles";
import { auth } from "../middleware/auth";

const editorConfigRouter = Router({ mergeParams: true });

/* -------- Specific routes first -------- */

editorConfigRouter.post("/update-downloads", updateDownloadsCount);

editorConfigRouter.get("/shared/policy/:fileId", sharedPolicyFileEditorConfig);

// add auth for production 
// remove aauth for dev
editorConfigRouter.get("/shared/:fileId", auth, sharedFileEditorConfig);

editorConfigRouter.post("/callback/:fileId", callback);

/* -------- Generic route last -------- */
// add auth for production
// remove aauth for dev
editorConfigRouter.get("/:fileId", auth, editorConfig);

export default editorConfigRouter;