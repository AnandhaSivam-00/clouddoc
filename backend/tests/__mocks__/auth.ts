import { Request, Response, NextFunction } from "express";
import { Types } from "mongoose";

export const auth = (req: Request, _res: Response, next: NextFunction) => {
  console.log("✅ MOCK AUTH USED");
  req.user = {
    userId: new Types.ObjectId(),
    role: "super-admin",
    exp: Math.floor(Date.now() / 1000) + 3600,
  };
  next();
};
