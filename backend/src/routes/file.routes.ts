import express, { Router } from "express";
import { handleMulterError, upload } from "../middleware/multer";
import { Types } from "mongoose";
import { uploadFolderController } from "../controllers/upload.controller";
import {
  createFile,
  deleteSharedFile,
  downloadFileController,
  getFileMetadataController,
  getSharedFile,
  getSharedFiles,
  hardDeleteFile,
  moveFiles,
  renameFile,
  severityFile,
  shareFile,
  softDeleteFile,
  updateFile,
  viewFileController
} from "../controllers/file.controller";

import { requireDynamicPermission } from "../middleware/access-control.middleware";
import editorConfigRouter from "./editor-config.routes";
import { policyRouter } from "./policy.routes";
import { auth } from "../middleware/auth";
import { authorizeRoles } from "../middleware/auth.roles";

export const fileRouters: Router = express.Router({ mergeParams: true });

declare module "express-serve-static-core" {
  interface Request {
    file?: {
      filename: string;
      originalname: string;
      size: number;
      mimetype: string;
      gridFsId: Types.ObjectId;
    };
  }
}

/* ---------------------- UPLOAD ---------------------- */

fileRouters.post(
  "/upload/:folderId",
  auth, authorizeRoles("super-admin", "admin", "user"),
  requireDynamicPermission(["FILE_UPLOAD"]),
  upload.array("files", 500),
  handleMulterError,
  uploadFolderController
);

fileRouters.post(
  "/upload",
  auth, authorizeRoles("super-admin", "admin", "user"),
  upload.array("files", 500),
  handleMulterError,
  uploadFolderController
);

/* ---------------------- FILE CREATION ---------------------- */

fileRouters.post("/create", auth, authorizeRoles("super-admin", "admin", "user"), createFile);

/* ---------------------- SHARING ---------------------- */

fileRouters.post("/share/:fileId", auth, authorizeRoles("super-admin", "admin", "user"), shareFile);
fileRouters.get("/sharedfiles", auth, authorizeRoles("super-admin", "admin", "user"), getSharedFiles);
fileRouters.get("/shared/:fileId", auth, authorizeRoles("super-admin", "admin", "user"), getSharedFile);
fileRouters.delete("/shared/:fileId/:userId", auth, authorizeRoles("super-admin", "admin", "user"), deleteSharedFile);

/* ---------------------- FILE OPERATIONS ---------------------- */

fileRouters.patch("/move", auth, authorizeRoles("super-admin", "admin", "user"), requireDynamicPermission(["FILE_MOVE"]), moveFiles);
fileRouters.patch("/severity", auth, authorizeRoles("super-admin", "admin", "user"), severityFile);

/* ---------------------- FILE ACTIONS ---------------------- */

fileRouters.get(
  "/view/:fileId",
  auth, authorizeRoles("super-admin", "admin", "user"),
  requireDynamicPermission(["FILE_VIEW", "FILE_OPEN"]),
  viewFileController
);

fileRouters.get(
  "/download/:fileId",
  auth, authorizeRoles("super-admin", "admin", "user"),
  requireDynamicPermission(["FILE_VIEW", "FILE_OPEN", "FILE_DOWNLOAD"]),
  downloadFileController
);

fileRouters.get("/metadata/:fileId", auth, authorizeRoles("super-admin", "admin", "user"), getFileMetadataController);

/* ---------------------- FILE MODIFICATION ---------------------- */

fileRouters.patch(
  "/rename/:fileId",
  auth, authorizeRoles("super-admin", "admin", "user"),
  requireDynamicPermission(["FILE_RENAME"]),
  renameFile
);

fileRouters.patch(
  "/:fileId/soft",
  auth, authorizeRoles("super-admin", "admin", "user"),
  requireDynamicPermission(["FILE_SOFT_DELETE"]),
  softDeleteFile
);

fileRouters.delete(
  "/:fileId/hard",
  auth, authorizeRoles("super-admin", "admin", "user"),
  requireDynamicPermission(["FILE_DELETE"]),
  hardDeleteFile
);

fileRouters.patch(
  "/:fileId",
  auth, authorizeRoles("super-admin", "admin", "user"),
  requireDynamicPermission(["FILE_EDIT"]),
  updateFile
);

fileRouters.use("/editor-config", editorConfigRouter);
fileRouters.use("/policy", policyRouter);