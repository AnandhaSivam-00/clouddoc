import { Response, Request, NextFunction } from "express"
import { apiInstance } from "../config/email.config"
import { AuthenticationError, InternalServerError, NotFoundError } from "../utils/errors";
import { errorResponse, successResponse } from "../utils";
import { EmailLogParams } from "./types";
import { logger } from "../config/logger.config";
import { smsApiInstance } from "../config/sms.config";

export const getEmailLogs = async (
    req: Request<unknown, unknown, unknown, EmailLogParams>,
    res: Response,
) => {
    const { days, email, endDate, event, limit, messageId, offset, sort, startDate, tags, templateId } = req.query

    try {
        const pageLimit = Number(limit) + 1;

        const response = await apiInstance().getEmailEventReport(
            pageLimit,
            Number(offset),
            startDate,
            endDate,
            days,
            email,
            event,
            tags,
            messageId,
            templateId,
            sort
        );

        let events = response.body.events || [];

        const hasMore = events.length > Number(limit);

        // trim extra record
        if (hasMore) {
            events = events.slice(0, Number(limit));
        }

        return successResponse(
            200,
            {
                logs: events,
                hasMore,
                nextOffset: Number(offset) + Number(limit),
            },
            "Fetched Successfully",
            res
        );
    } catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }
};

export const smtpReport = async (req: Request<unknown, unknown, unknown, { startDate?: string, endDate?: string }>, res: Response) => {
    const { startDate, endDate } = req.query
    if (!req.user?.userId) {
        throw new AuthenticationError(req.originalUrl, "Not Authorized User")
    }
    try {
        const response = await apiInstance().getAggregatedSmtpReport(startDate, endDate)

        return successResponse(200, response.body, "Fetched", res);

    }
    catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }
}


export const getEmailContent = async (req: Request<{ messageId: string }>, res: Response) => {
    const { messageId } = req.params

    if (!req.user?.userId) {
        throw new AuthenticationError(req.originalUrl, "Not Authorized User")
    }

    try {
        const response = await apiInstance().getTransacEmailsList(undefined, undefined, messageId)

        if (!response.body.transactionalEmails) {
            throw new NotFoundError(req.originalUrl, "Message Id is not found in DB")
        }

        const uuid = response?.body?.transactionalEmails[0]?.uuid

        if (!uuid) {
            throw new NotFoundError(req.originalUrl, "uuid is not found")
        }

        const emailContent = await apiInstance().getTransacEmailContent(uuid)
        return successResponse(200, emailContent.body, "Fetched", res)

    }
    catch (err: any) {
        throw new InternalServerError(req.originalUrl, "", err.message)
    }

}