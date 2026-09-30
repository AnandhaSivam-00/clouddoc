import express, { Router } from "express";

import { authorizeRoles } from "../middleware/auth.roles";

import { getRecentSharedResourcesForDashboard } from "../controllers/folder.controller";
import { getAdminStats, getSuperAdminStats, getUserStats } from "../controllers/dashboard.controller";

 
export const dashboardRouter: Router = express.Router();
 
// dashrouter.get("/superadmin",authorizeRoles("super-admin"),getSuperAdminStats);
// dashrouter.get("/user",getUserDashboardStats);

// Super admin dashboard stats with metrics and short activities
dashboardRouter.get("/super-admin", authorizeRoles("super-admin"), getSuperAdminStats);

// Admin dashboard stats with metrics and short activities
dashboardRouter.get("/admin", authorizeRoles("admin"), getAdminStats);

// User dashboard stats with metrics and short activities
dashboardRouter.get("/user", authorizeRoles("user"), getUserStats);

dashboardRouter.get("/recent-shared", getRecentSharedResourcesForDashboard);
 
export default dashboardRouter;