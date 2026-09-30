import { NextFunction, Response, Request } from "express";
import { ApiErrorReturnType, ApiSuccessReturnType } from "../utils/types";
import { generateAccessToken, sendCookies, tokenVerifyAndDecode } from "../utils";
import { Types } from "mongoose";
import { User } from "../models/user.model";
import { AuthenticationError } from "../utils/errors";
import { logger } from "../config/logger.config";


declare module "express-serve-static-core" {
    interface Request {
        user?: {
            userId: Types.ObjectId;
            role: "super-admin" | "user" | "admin";
            name: string;
            exp?: number | undefined;
            orgId: Types.ObjectId;
        }
    }
}

export const auth = async (req: Request<unknown, unknown, unknown, unknown>, res: Response<ApiSuccessReturnType | ApiErrorReturnType>, next: NextFunction) => {
    try {
        let refreshToken = req.cookies.refreshToken;
        let accessToken = req.cookies.accessToken;

        if (!refreshToken && !accessToken) {
            logger.warn("No tokens provided in request");
            throw new AuthenticationError(req.originalUrl, { reason: "No tokens provided" }, "No tokens were provided in the request.");
        }

        if (!accessToken) {
            const decodeRefreshToken = tokenVerifyAndDecode(refreshToken, "refreshToken");
            if (!decodeRefreshToken) {
                logger.warn("Invalid refresh token");
                throw new AuthenticationError(req.originalUrl, { reason: "Invalid refresh token" }, "The provided refresh token is invalid.");
            }

            accessToken = generateAccessToken(decodeRefreshToken.userId, decodeRefreshToken.role, decodeRefreshToken.name, decodeRefreshToken.tokenVersion,decodeRefreshToken?.orgId,decodeRefreshToken?.currentOrgId);
            sendCookies(res, "accessToken", accessToken);
        }
        const decodedToken = tokenVerifyAndDecode(accessToken, "accessToken");

    const user = await User.findById(decodedToken.userId).select("tokenVersion role orgId currentOrgId").lean();
     if(!user ||  user.tokenVersion !== decodedToken.tokenVersion){
        logger.warn("Token version mismatch");
        throw new AuthenticationError(req.originalUrl, { reason: "Token version mismatch" }, "Token version mismatch, authentication required.");
    }

     const resolvedOrgId =
            user.role === "super-admin"
                ? user.currentOrgId
                : user.orgId;

    req.user = {
        userId: new Types.ObjectId(decodedToken.userId),
        role: decodedToken.role,
        name: decodedToken.name,
        exp: decodedToken.exp,
        orgId: new Types.ObjectId(resolvedOrgId),
    }
    // console.log("Authenticated user:", req.user);
    next();
}
catch(err:any){
    logger.error("Authentication error", { error: err });
    throw new AuthenticationError(req.originalUrl, err, err.message);
}

}


