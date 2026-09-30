import { Router } from "express";
import { getSystemHealthStats, exportSystemLogs } from "../controllers/health.controller";
import { auth } from "../middleware/auth";
import { authorizeRoles } from "../middleware/auth.roles";

const healthCheckRouter = Router();

healthCheckRouter.get("/", getSystemHealthStats);

healthCheckRouter.get("/export", auth, authorizeRoles('super-admin'), exportSystemLogs);

export default healthCheckRouter;
