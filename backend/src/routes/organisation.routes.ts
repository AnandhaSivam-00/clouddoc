import express, { Router } from "express";
import {
  createOrganisation,
  deleteOrganisation,
  getMyBranding,
  getOrganisation,
  getOrganisationLogo,
  getSharedFilesCount,
  getUsers,
  listOrganisations,
  switchOrganisation,
  updateOrganisation
} from "../controllers/organisation.controller";

import { orgLogoUpload } from "../middleware/orgLogo";
import { authorizeRoles } from "../middleware/auth.roles";

export const orgRouters: Router = express.Router();

/* ---------- STATIC ROUTES ---------- */

orgRouters.get("/my-branding", getMyBranding);

orgRouters.get("/logo/:fileId", getOrganisationLogo);

orgRouters.patch("/switch/:orgId", switchOrganisation);

/* ---------- COLLECTION ROUTES ---------- */

orgRouters.post(
  "/",
  authorizeRoles("super-admin", "admin"),
  orgLogoUpload.single("logo"),
  createOrganisation
);

orgRouters.get(
  "/",
  authorizeRoles("super-admin", "admin", "user"),
  listOrganisations
);

/* ---------- ORG SPECIFIC ROUTES ---------- */

orgRouters.get(
  "/:orgId/sharedfilesCount",
  authorizeRoles("super-admin", "admin"),
  getSharedFilesCount
);

// orgRouters.patch(
//   "/:orgId/branding",
//   authorizeRoles("super-admin"),
//   orgBranding
// );

orgRouters.get(
  "/:orgId/:role",
  authorizeRoles("super-admin", "admin"),
  getUsers
);

orgRouters.patch(
  "/:orgId",
  authorizeRoles("super-admin"),
  orgLogoUpload.single("logo"),
  updateOrganisation
);

orgRouters.get(
  "/:orgId",
  authorizeRoles("super-admin", "admin"),
  getOrganisation
);

orgRouters.delete(
  "/:orgId",
  authorizeRoles("super-admin"),
  deleteOrganisation
);

export default orgRouters;