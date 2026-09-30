import { User } from "../models/user.model.js";
import { Request, Response } from "express";
import { generatePassword, successResponse } from "../utils/index.js";
import bcrypt from "bcryptjs";
import { ApiErrorReturnType, ApiSuccessReturnType } from "../utils/types.js";
import { ConflictError, InternalServerError } from "../utils/errors.js";
import { logger } from "../config/logger.config.js";

export const createSuperadmin = async (req: Request, res: Response<ApiSuccessReturnType | ApiErrorReturnType>): Promise<any> => {
  try {
    const superAdminCount = await User.countDocuments({ role: "super-admin" });
    // if (superAdminCount > 0) {
    //   throw new ConflictError(
    //     req.originalUrl,
    //     null,
    //     "A super-admin already exists. Cannot create another."
    //   );
    // }
    const { email, firstName, lastName, title } = req.body;

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      throw new ConflictError(
        req.originalUrl,
        { email },
        "User with this email already exists"
      );
    }

    const plainPassword = generatePassword();
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    const newUser = await User.create({
      firstName,
      lastName,
      title,
      email,
      password: hashedPassword,
      role: "super-admin",
      createdBy: null as any,
      updatedBy: null as any,
      isActive: false,
      lastLoginAt: null,
    });

    // ⚠️ SECURITY-SENSITIVE / HIGH-PRIVILEGE ACTION → warn
    logger.warn("Super admin created", {
      action: "CREATE_SUPERADMIN",
      requestId: req.id,
      userId: newUser._id,
      email: newUser.email,
      createdBy: req.user?.userId ?? "system",
    });

    successResponse(201, {
      id: newUser._id,
      email: newUser.email,
      password: plainPassword, // show once
    }, "Super admin created successfully", res);

  } catch (err: any) {
    throw new InternalServerError(req.originalUrl,"",err.message)
  }
};