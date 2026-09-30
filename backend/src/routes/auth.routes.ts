import express, { Router } from "express";

import { auth } from "../middleware/auth";

import { login, logout, me, sendOtp, updatePassword, verifyOtp } from "../controllers/login.controller";
import { resetPassword, sendPasswordResetToken, verifyPasswordResetToken } from "../controllers/user.controller";

import { smsRouter } from "./sms.routes";

export const authRouter: Router = express.Router();

// Authenticating the user
authRouter.post("/login", login);

// OTP related routes
authRouter.post("/send-otp", sendOtp);
authRouter.post("/verify-otp", verifyOtp);

// Polling for user details
authRouter.get("/me", me);

// Erase all the user data from the server
authRouter.post("/logout", logout);

// Update user password
authRouter.patch("/update-password", auth, updatePassword)

// Reset user password
authRouter.post("/reset/password", resetPassword)

// Send and verify prt. prt denotes Password Reset Token
authRouter.post("/send-prt", sendPasswordResetToken)
authRouter.post("/verify-prt", verifyPasswordResetToken)

authRouter.use("/sms", smsRouter)