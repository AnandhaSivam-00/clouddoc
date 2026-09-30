import { Request, Response, NextFunction } from "express";
import { v4 as uuidv4 } from 'uuid';
import { logger } from "../config/logger.config";

// Request ID middleware (for tracking requests in logs)
export const assignRequestId = (req: Request, res: Response, next: NextFunction) => {
    req.id = uuidv4();
    res.setHeader('X-Request-Id', req.id);

    next();
}

export const requestLogger = (req: Request, res: Response, next: NextFunction) => {
    logger.http(`Incoming ${req.method} ${req.originalUrl}`, {
        requestId: req.id,
        ip: req.ip,
        userAgent: req.get('user-agent'),
    });

    next();
}