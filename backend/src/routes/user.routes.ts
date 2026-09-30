import express, { Router } from "express";
import { changeStatusOf2FA, createUser, deleteUser, editUser, getUser, updateNofityVia } from "../controllers/user.controller";
import { authorizeRoles } from "../middleware/auth.roles";

export const userRouter: Router = express.Router();

// Admin / User Creation
userRouter.post("/create", authorizeRoles('super-admin', 'admin'), createUser);

// Get all users
userRouter.get("/", authorizeRoles('super-admin', 'admin', 'user'), getUser);

// Update notify via
userRouter.patch("/update-notify", updateNofityVia);

// Update user
userRouter.patch("/:id", authorizeRoles('super-admin', 'admin', 'user'), editUser);

// Delete user
userRouter.delete("/:id", authorizeRoles('super-admin', 'admin'), deleteUser);


// Change 2FA status
userRouter.patch("/change/2FA", authorizeRoles('super-admin', 'admin', 'user'), changeStatusOf2FA)

export default userRouter;

