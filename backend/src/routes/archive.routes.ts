import express from "express";
import type { Router } from "express";

import {
  getArchivedResources,
  restoreFolder,
  restoreFile,
  hardDeleteArchivedFile,
  hardDeleteArchivedFolder,
} from "../controllers/archive.controller";

export const archiveRouters: Router = express.Router({ mergeParams: true });

/* ---------- ARCHIVE ROUTES ---------- */

// GET /archive → get all archived folders + files
archiveRouters.get("/", getArchivedResources);

archiveRouters.delete("/folders/:folderId", hardDeleteArchivedFolder);

// DELETE /archive/files/:fileId — super admin hard delete from archive
archiveRouters.delete("/files/:fileId", hardDeleteArchivedFile);

// PATCH /archive/folders/:folderId/restore → restore a deleted folder + its batch
archiveRouters.patch("/folders/:folderId/restore", restoreFolder);

// PATCH /archive/files/:fileId/restore → restore an individually deleted file
archiveRouters.patch("/files/:fileId/restore", restoreFile);

