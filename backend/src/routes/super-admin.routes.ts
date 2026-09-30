import express from "express";
import type { Router } from "express";

import { createSuperadmin } from "../controllers/super-admin.controller";
import { expiredPermissionManualCleanup } from "../controllers/permission.controller";
import { searchEmails } from "../controllers/user.controller";
import { addQuickAccessAdmins, deleteAdminFromQA } from "../controllers/dashboard.controller";

import { folderRouters } from "./folder.routes";
import { orgRouters } from "./organisation.routes";
import { auditLogRouters } from "./audit-log.routes";

export const superadminRouters: Router = express.Router({ mergeParams:true });

// Quick access related in the dashboard
superadminRouters.patch("/:orgId/addQAadmins", addQuickAccessAdmins);
superadminRouters.patch("/deleteQAadmin/:adminId", deleteAdminFromQA);

// Creating a new super-admin - No UI
superadminRouters.post("/create", createSuperadmin);

// Cleaning up the expired permissions in the local cache
superadminRouters.post('/permissions/cleanup', expiredPermissionManualCleanup)

// Showing the email related metrics from Brevo API
superadminRouters.get("/search/emails", searchEmails)


superadminRouters.use('/folder', folderRouters);
superadminRouters.use("/organisation", orgRouters);
superadminRouters.use('/auditlogs', auditLogRouters);