import express from "express";
import type { Router } from "express";

import {
  createFolder,
  getFolderDetails,
  renameFolder,
  moveFolder,
  getMoveFileTargetFolders,
  hardDeleteFolder,
  getRootContents,
  getFolderBreadcrumbs,
  softDeleteFolder,
  getFolderAndFileCounts,
  getMoveTargetFolders,
  getSharedResourcesWithMe,
  getSharedFolderContents,
  downloadFolderController,
  getMyResources,
} from "../controllers/folder.controller";

import { requireDynamicPermission } from "../middleware/access-control.middleware";
import { fileRouters } from "./file.routes";

export const folderRouters: Router = express.Router({ mergeParams: true });

/* ---------- ROOT LEVEL ROUTES ---------- */

folderRouters.get("/root", getRootContents);
folderRouters.get("/my-resources", getMyResources);

folderRouters.get("/shared-with-me", getSharedResourcesWithMe);
folderRouters.get("/shared-with-me/:folderId", getSharedFolderContents);

folderRouters.get("/move-targets", getMoveFileTargetFolders);

folderRouters.get("/count/:orgId", getFolderAndFileCounts);

folderRouters.get(
  "/download/:folderId",
  requireDynamicPermission(["FOLDER_OPEN", "FOLDER_DOWNLOAD"]),
  downloadFolderController
);

/* ---------- FOLDER OPERATIONS ---------- */

folderRouters.post(
  "/:folderId",
  requireDynamicPermission(["FOLDER_CREATE"]),
  createFolder
);

folderRouters.patch(
  "/:folderId/move",
  requireDynamicPermission(["FOLDER_MOVE"]),
  moveFolder
);

folderRouters.get("/:folderId/move-targets", getMoveTargetFolders);

folderRouters.patch(
  "/:folderId",
  requireDynamicPermission(["FOLDER_RENAME"]),
  renameFolder
);

folderRouters.delete(
  "/:folderId/hard",
  requireDynamicPermission(["FOLDER_DELETE"]),
  hardDeleteFolder
);

folderRouters.delete(
  "/:folderId/soft",
  requireDynamicPermission(["FOLDER_SOFT_DELETE"]),
  softDeleteFolder
);

/* ---------- FILE ROUTES INSIDE FOLDER ---------- */

folderRouters.use("/:folderId/file", fileRouters);

/* ---------- GENERIC ROUTES LAST ---------- */

folderRouters.get("/:folderId/breadcrumbs", getFolderBreadcrumbs);

folderRouters.get("/:folderId", getFolderDetails);