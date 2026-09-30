import { Router } from "express";

import { auth } from "../middleware/auth";
import { authorizeRoles } from "../middleware/auth.roles";

import { getFile } from "../controllers/file.controller";

import { folderRouters } from "./folder.routes";
import { superadminRouters } from "./super-admin.routes";
import { authRouter } from "./auth.routes";
import { fileRouters } from "./file.routes";
import { permissionRouters } from "./permission.routes";
import { notificationRouters } from "./notification.routes";
import { orgRouters } from "./organisation.routes";
import { emailRouter } from "./email-manage.routes";
import dashboardRouter from "./dashboard.routes";
import userRouter from "./user.routes";
import healthCheckRouter from "./health-check.routes";
import { archiveRouters } from "./archive.routes";


export const mainRouter: Router = Router({ mergeParams: true });

// Checking the server health by polling
mainRouter.use("/health", healthCheckRouter);

// User related routes
mainRouter.use("/auth", authRouter);
mainRouter.use("/superadmin", auth, authorizeRoles('super-admin'), superadminRouters);
mainRouter.use("/user", auth, userRouter);

// Dashboard related routes
mainRouter.use("/dashboard", auth, dashboardRouter);

// Organisation related routes
mainRouter.use("/organisation", auth, orgRouters);

// Resource & Resource related operation routes
mainRouter.use("/folder", auth, authorizeRoles('super-admin', 'user', 'admin'), folderRouters);
mainRouter.use("/file", fileRouters);
mainRouter.use("/files/:fileId", getFile);
mainRouter.use(
  "/archive",
  auth,
  authorizeRoles("super-admin", "admin", "user"),
  archiveRouters
);
mainRouter.use("/permissions", auth, authorizeRoles('super-admin', 'admin', 'user'), permissionRouters);

// Notification related routes
mainRouter.use("/notify", auth, authorizeRoles('super-admin', 'user', 'admin'), notificationRouters);

// Email related routes
mainRouter.use("/email", auth, emailRouter)