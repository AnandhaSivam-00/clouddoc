import { NextFunction, Request, Response } from "express";
import { errorResponse, generateAccessToken, generateRefreshToken, sendCookies, successResponse, tokenVerifyAndDecode } from "../utils";
import z from "zod";
import bcrypt from "bcryptjs";
import { User } from "../models/user.model";
import { Types } from "mongoose";
import { AuthenticationError, AuthorizationError, BadRequestError, InternalServerError, NotFoundError, ValidationError } from "../utils/errors";
import { logger } from "../config/logger.config";
import { withAudit } from "../middleware/audit-log.middleware";
import { AuditAction, ResourceType } from "../utils/enums/audit.enum";
import { sendOtpEmail } from "../services/email.service";
import { category } from "../utils/enums/catagory.enum";

const _login = async (req: Request<unknown, unknown, { email: string, password: string }, unknown>, res: Response, next: NextFunction): Promise<any> => {
    try {
        const { email, password } = req.body;

        if (!email || !password) {
            throw new BadRequestError(
                req.originalUrl,
                null,
                "Email and password are required"
            );
        }

        const emailSchema = z.string().regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/, { message: "Invalid email format." });

        if (!emailSchema.safeParse(email).success) {
            throw new BadRequestError(
                req.originalUrl,
                { email },
                "Invalid email format"
            );
        }

        logger.info("Login attempt", {
            action: "LOGIN_ATTEMPT",
            requestId: req.id,
            email,
            ip: req.ip,
            userAgent: req.get("user-agent"),
        });

        const user = await User.findOne({ email })
            .select("password role firstName lastName tokenVersion twoFactor lastLoginAt isActive currentOrgId currentOrgName title orgId")
            .populate([
                {
                    path: "orgId",
                    select: "_id name",
                    model: "Organisation"
                }
            ]);

        if (!user) {
            logger.warn("Invalid login credentials", {
                action: "LOGIN_FAILED",
                requestId: req.id,
                email,
                reason: "USER_NOT_FOUND",
                ip: req.ip,
            });

            throw new AuthenticationError(
                req.originalUrl,
                null,
                "Invalid credentials"
            );
        }

        const isMatch = await bcrypt.compare(password, user.password);
        if (!isMatch) {
            logger.warn("Invalid login credentials", {
                action: "LOGIN_FAILED",
                requestId: req.id,
                userId: user._id,
                email,
                reason: "INVALID_PASSWORD",
                ip: req.ip,
            });

            throw new AuthenticationError(
                req.originalUrl,
                null,
                "Invalid credentials"
            );
        }

        if (user.twoFactor?.enabled) {
            logger.info("Two-factor authentication required", {
                action: "LOGIN_2FA_REQUIRED",
                requestId: req.id,
                userId: user._id,
                email,
            });

            return successResponse(
                200,
                {
                    twoFactorRequired: true,
                    userId: user._id,
                },
                "OTP required",
                res
            );

        }

        const accessToken = generateAccessToken(user._id, user.role, user.title + " " + user.firstName + " " + user.lastName, user.tokenVersion, user.currentOrgId || user.orgId);
        const refreshToken = generateRefreshToken(user._id, user.role, user.title + " " + user.firstName + " " + user.lastName, user.tokenVersion, user.currentOrgId || user.orgId);
        const lastLogin = user.lastLoginAt;
        // Update last login time
        user.lastLoginAt = new Date();
        await user.save();

        sendCookies(res, "accessToken", accessToken);
        sendCookies(res, "refreshToken", refreshToken);

        logger.info("User logged in successfully", {
            action: "LOGIN_SUCCESS",
            requestId: req.id,
            userId: user._id,
            role: user.role,
            ip: req.ip,
        });

        (req as any).user = {
            userId: user._id.toString(),
            role: user.role,
            orgId: user.role === "super-admin" ? user.currentOrgId : user.orgId
        };
        user.isActive = true
        await user.save()
        return successResponse(
            200,
            {
                user: {
                    userId: user._id,
                    role: user.role,
                    name: user.title + " " + user.firstName + " " + user.lastName,
                    firstName: user.firstName,
                    email,
                    orgId: user.role !== "super-admin" ? (user.orgId as any)?._id : undefined,
                    orgName: user.role !== "super-admin" ? (user.orgId as any)?.name : undefined,
                    lastName: user.lastName,
                    category: user.role!== "super-admin" && user.category,
                    title: user.title,
                    currentOrgId: user.currentOrgId,
                    currentOrgName: user.currentOrgName,
                    lastLoginAt: lastLogin,
                    loginAt: user.lastLoginAt
                },
            },
            "Login successful",
            res
        );
    } catch (error) {
        next(error);
    }
};

export const sendOtp = async (
    req: Request,
    res: Response,
): Promise<any> => {
    try {
        const { userId } = req.body;

        if (!userId) {
            throw new BadRequestError(
                req.originalUrl,
                null,
                "User ID is required"
            );
        }

        if (!Types.ObjectId.isValid(userId)) {
            throw new BadRequestError(
                req.originalUrl,
                { userId },
                "Invalid user ID"
            );
        }

        // 🔐 OTP REQUEST AUDIT
        logger.info("OTP request initiated", {
            action: "OTP_REQUEST",
            requestId: req.id,
            userId,
            ip: req.ip,
            userAgent: req.get("user-agent"),
        });

        const user = await User.findById(userId);



        if (!user) {
            logger.warn("OTP request failed - user not found", {
                action: "OTP_REQUEST_FAILED",
                requestId: req.id,
                userId,
                reason: "USER_NOT_FOUND",
            });

            throw new NotFoundError(
                req.originalUrl,
                { userId },
                "User"
            );
        }

        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const otpHash = await bcrypt.hash(otp, 10);

        user.twoFactor.otpHash = otpHash;
        user.twoFactor.otpExpiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 mins
        user.twoFactor.otpAttempts = 0;

        await user.save();
        const fullName = user.title + ' ' + user.firstName + ' ' + user.lastName

        await sendOtpEmail({ email: user.email, name: fullName }, otp);

        // ✅ OTP SENT AUDIT
        logger.info("OTP sent successfully", {
            action: "OTP_SENT",
            requestId: req.id,
            userId,
            email: user.email,
            expiresAt: user.twoFactor.otpExpiresAt,
        });

        return successResponse(
            200,
            null,
            "OTP sent successfully to your mail",
            res
        );
    } catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }
};



const _verifyOtp = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<any> => {
    try {
        const { userId, otp } = req.body;

        if (!userId || !otp) {
            throw new BadRequestError(
                req.originalUrl,
                null,
                "User ID and OTP are required"
            );
        }

        if (!Types.ObjectId.isValid(userId)) {
            throw new BadRequestError(
                req.originalUrl,
                { userId },
                "Invalid user ID"
            );
        }

        logger.info("OTP verification attempt", {
            action: "OTP_VERIFY_ATTEMPT",
            requestId: req.id,
            userId,
            ip: req.ip,
        });

        const user = await User.findById(userId);
        const lastLogin = user?.lastLoginAt;

        if (!user || !user.twoFactor?.otpHash) {
            logger.warn("OTP verification failed", {
                action: "OTP_VERIFY_FAILED",
                requestId: req.id,
                userId,
                reason: "OTP_NOT_REQUESTED",
            });

            throw new BadRequestError(
                req.originalUrl,
                null,
                "OTP not requested"
            );
        }

        if (Date.now() > user.twoFactor.otpExpiresAt!.getTime()) {
            throw new BadRequestError(
                req.originalUrl,
                null,
                "OTP expired"
            );
        }

        if (user.twoFactor.otpAttempts >= 5) {
            logger.warn("OTP blocked due to attempts", {
                action: "OTP_BLOCKED",
                requestId: req.id,
                userId,
            });

            throw new AuthorizationError(
                req.originalUrl,
                null,
                "Too many OTP attempts"
            );
        }

        const isValid = await bcrypt.compare(otp, user.twoFactor.otpHash);

        if (!isValid) {
            user.twoFactor.otpAttempts += 1;
            await user.save();

            logger.warn("Invalid OTP attempt", {
                action: "INVALID_OTP",
                requestId: req.id,
                userId,
                attempts: user.twoFactor.otpAttempts,
            });

            throw new BadRequestError(
                req.originalUrl,
                null,
                "Invalid OTP"
            );
        }

        // ✅ Clear OTP
        user.twoFactor.otpHash = null;
        user.twoFactor.otpExpiresAt = null;
        user.twoFactor.otpAttempts = 0;


        const accessToken = generateAccessToken(
            user._id,
            user.role,
            user.title + " " + user.firstName + " " + user.lastName,
            user.tokenVersion,
            user?.orgId,
            user?.currentOrgId
        );

        const refreshToken = generateRefreshToken(
            user._id,
            user.role,
            user.title + " " + user.firstName + " " + user.lastName,
            user.tokenVersion,
            user?.orgId,
            user?.currentOrgId
        );

        sendCookies(res, "accessToken", accessToken);
        sendCookies(res, "refreshToken", refreshToken);

        logger.info("OTP verified successfully", {
            action: "OTP_VERIFY_SUCCESS",
            requestId: req.id,
            userId,
            role: user.role,
        });

        user.lastLoginAt = new Date();

        (req as any).user = {
            userId: user._id.toString(),
            email: user.email,
            role: user.role,
            lastLoginAt: user.lastLoginAt
        };
        user.isActive = true
        await user.save()

        return successResponse(
            200,
            {
                user: {
                    userId: user._id.toString(),
                    email: user.email,
                    role: user.role,
                    firstName: user.firstName,
                    lastName: user.lastName,
                    title: user.title,
                    name: user.title + " " + user.firstName + " " + user.lastName,
                    currentOrgId: user.currentOrgId,
                    currentOrgName: user.currentOrgName,
                    lastLoginAt: lastLogin,
                    loginAt: user.lastLoginAt,
                    orgId: user.role !== "super-admin" ? (user.orgId as any)?._id : undefined,
                    orgName: user.role !== "super-admin" ? (user.orgId as any)?.name : undefined,
                }
            },
            "Login successful",
            res
        );
    } catch (error) {
        next(error);
    }
};

export const me = async (
    req: Request,
    res: Response
): Promise<any> => {
    try {
        const token = req.cookies?.accessToken;

        if (!token) {
            throw new AuthenticationError(
                req.originalUrl,
                null,
                "You are not logged in"
            );
        }

        const decoded = tokenVerifyAndDecode(token, "accessToken");

        logger.info("User authenticated via token", {
            action: "ME",
            requestId: req.id,
            userId: decoded.userId,
            role: decoded.role,
        });
        const user = await User.findById(decoded.userId).select("-password")
        return successResponse(
            200,
            user,
            "User authenticated",
            res
        );
    } catch (err: any) {
        logger.warn("Invalid access token", {
            action: "ME_FAILED",
            requestId: req.id,
            reason: "INVALID_OR_EXPIRED_TOKEN",
        });

        throw new InternalServerError(req.originalUrl, "", err.message)
    }
};


export const logout = async (
    req: Request,
    res: Response
): Promise<any> => {
    try {
        res.clearCookie("accessToken", {
            ...(process.env.NODE_ENV === "production" ? { domain: '.themarginz.com' } : {}),
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        });


        res.clearCookie("refreshToken", {
            ...(process.env.NODE_ENV === "production" ? { domain: '.themarginz.com' } : {}),
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
        });

        await User.findByIdAndUpdate(req.user?.userId, { isActive: false })
        logger.info("User logged out", {
            action: "LOGOUT",
            requestId: req.id,
            userId: req.user?.userId,
        });

        return successResponse(200, null, "Logout successful", res);
    } catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }
};

export const updatePassword = async (
    req: Request<unknown, unknown, { currentPassword: string, newPassword: string, confirmPassword: string }, unknown>,
    res: Response
) => {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
        throw new BadRequestError(req.originalUrl, "Bad Request Give Required field values")
    }
    const STRONG_PASSWORD_REGEX =
        /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&])[A-Za-z\d@$!%*?&]{8,}$/;

    if (!STRONG_PASSWORD_REGEX.test(newPassword)) {
        throw new BadRequestError("Password does not meet security requirements");
    }

    if (!req.user?.userId) {
        throw new AuthenticationError(req.originalUrl, "Un authorized user")
    }

    const userId = req.user.userId;

    try {
        const user = await User.findById(userId).select("+password");

        if (!user) {
            throw new NotFoundError(req.originalUrl, "User Not Found")
        }

        console.log("old password", user.password);

        const isMatch = await bcrypt.compare(currentPassword, user.password);
        if (!isMatch) {
            throw new ValidationError("Password Doesn't Match", req.originalUrl)
        }
        const salt = await bcrypt.genSalt(10);
        const hashedNewPassword = await bcrypt.hash(newPassword, salt);
        const updatedUser = await User.findByIdAndUpdate(
            userId,
            { password: hashedNewPassword, $inc: { tokenVersion: 1 } },
            { new: true, runValidators: true }
        );

        res.clearCookie("accessToken");
        res.clearCookie("refreshToken");

        return successResponse(
            200,
            updatedUser,
            "Password updated successfully",
            res
        );
    } catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }
};

// Public Controllers

export const login = withAudit(
    AuditAction.LOGIN_SUCCESS,
    async (req, responseData) => {
        const user = responseData?.user;
        return {
            resourceId: user?.userId.toString(),
            resourceName: user?.name || req.body.email,
            details: {
                oldValues: { lastLoginAt: user?.lastLoginAt },
                newValues: { lastLoginAt: new Date() },
                metadata: {
                    email: user?.email || req.body.email,
                    role: user?.role,
                    loginTime: new Date(),
                    resourceType: ResourceType.AUTH
                },
                affectedCount: 1
            }
        };
    }
)(_login as any);

export const verifyOtp = withAudit(
    AuditAction.LOGIN_SUCCESS,
    async (req, responseData) => {
        const user = responseData?.user;
        return {
            resourceId: user?.userId.toString(),
            resourceName: user?.name || req.body.email,
            details: {
                oldValues: { lastLoginAt: responseData?.loginAt },
                newValues: { lastLoginAt: user?.lastLoginAt },
                metadata: {
                    email: user?.email || req.body.email,
                    role: user?.role,
                    loginTime: new Date(),
                    resourceType: ResourceType.AUTH
                },
                affectedCount: 1
            }
        };
    }
)(_verifyOtp as any);