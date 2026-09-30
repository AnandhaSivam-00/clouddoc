import { Router } from "express";
import { listMessage } from "../controllers/sms-log.controller";
export const smsRouter = Router()

smsRouter.get("/",listMessage)

