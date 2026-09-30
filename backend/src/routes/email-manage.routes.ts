import { Router } from "express";
import { getEmailContent, getEmailLogs, smtpReport } from "../controllers/email-log.controller";
export const emailRouter = Router()

emailRouter.get("/stats", smtpReport)
emailRouter.get("/logs", getEmailLogs)
emailRouter.get("/content/:messageId", getEmailContent)