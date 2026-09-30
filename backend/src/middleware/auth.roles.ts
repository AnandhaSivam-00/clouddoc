import { Request, Response, NextFunction } from "express";
import { AuthenticationError, AuthorizationError } from "../utils/errors";


export type Role = "super-admin" | "user" | "admin";

export const authorizeRoles = 
(...allowedRoles: Role[]) => 
(req: Request, res: Response, next: NextFunction) => {
    if(!req.user){
        throw new AuthenticationError(req.originalUrl, null, "Unauthorized User");
    }
    if(!allowedRoles.includes(req.user.role)){
        throw new AuthorizationError(req.originalUrl, null, "Forbidden: You don't have permission to access this resource");
    }
    next()
}
