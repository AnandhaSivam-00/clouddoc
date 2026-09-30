import { Router } from "express";
import {
  deleteSharedPolicyFiles,
  getSharedPolicyFileDetails,
  getSharedPolicyFileStats,
  sharePolicyToUsers,
  statusUpdateOfSharedPolicy,
  verifyToken
} from "../controllers/policy.controller";
import { auth } from "../middleware/auth";
import { authorizeRoles } from "../middleware/auth.roles";

export const policyRouter = Router();

/* ---------- STATIC ROUTES ---------- */

policyRouter.get("/stats",  auth, authorizeRoles("super-admin", "admin", "user"),getSharedPolicyFileStats);

/* ---------- PREFIXED ROUTES ---------- */

policyRouter.post("/token/verify/:fileId", verifyToken);

policyRouter.post("/status/update/:fileId", statusUpdateOfSharedPolicy);

policyRouter.post("/verify/token/:fileId", verifyToken);

policyRouter.post("/share/:fileId", auth, sharePolicyToUsers);

/* ---------- GENERIC ROUTES ---------- */

policyRouter.get("/:fileId",auth, authorizeRoles("super-admin"), getSharedPolicyFileDetails);

policyRouter.delete("/:orgId", auth,deleteSharedPolicyFiles);
