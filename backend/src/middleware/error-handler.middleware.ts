import { Request, Response, NextFunction } from "express";
import { logger } from "../config/logger.config";
import { AppError } from "../utils/errors";
import { ApiErrorReturnType } from "../utils/types";

export const errorHandler = (
    error: Error | AppError,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    logError(error, req);

    // Check for an custom errors
    if(error instanceof AppError) {
        return handleAppError(error, req, res);
    }

    if(error.name === 'ValidationError') {
        return handleMongooseValidationError(error, req, res);
    }

    if(error.name === 'CastError') {
        return handleCastError(error, req, res);
    }

    if((error as any).code === 11000) {
        return handleDuplicateKeyError(error, req, res);
    }

    if(error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
        return handleJWTError(error, req, res);
    }

    if(error.name === 'MulterError') {
        return handleMulterError(error, req, res);
    }

    // Handle all other errors as Internal Server Errors
    return handleGenericError(error, req, res);
}

// Log error with full context and stack trace
const logError = (error: Error | AppError, req: Request) => {
    const errorLog = {
        message: error.message,
        stack: error.stack,
        url: req.originalUrl,
        method: req.method,
        ip: req.ip,
        userAgent: req.get('user-agent'),
        userId: req.user?.userId || 'Mr. Strange Person',
        role: req.user?.role || 'unknown',
        timestamp: new Date().toISOString()
    }

    if(error instanceof AppError) {
        if(error.isOperational && error.statusCode < 500) {
            logger.warn(`Operational Error: ${JSON.stringify(errorLog, null, 2)}`);
        }
        else {
            logger.error(`System Error: ${JSON.stringify(errorLog, null, 2)}`);
        }
    }
    else {
        logger.error(`Unknown Error: ${JSON.stringify(errorLog, null, 2)}`);
    }
}

// Handle custom error instance
const handleAppError = (error: AppError, req: Request, res: Response): Response<ApiErrorReturnType> => {
    return res.status(error.statusCode).json({
        success: false,
        message: error.message,
        data: null,
        error: {
            title: error.errorCode,
            status: error.statusCode,
            details: error.details || null,
            instance: req.originalUrl
        }
    });
}

// Handle mongoose validation errors
const handleMongooseValidationError = (error: any, req: Request, res: Response): Response<ApiErrorReturnType> => {
    const errors = Object.values(error.errors).map((e: any) => ({
        field: e.path,
        message: e.message
    }));

    return res.status(400).json({
        success: false,
        message: 'Validation failed',
        data: null,
        error: {
            title: 'VALIDATION_ERROR',
            status: 400,
            details: errors,
            instance: req.originalUrl,
        },
    });
}

// Handle Mongoose CastError
const handleCastError = (error: any, req: Request, res: Response): Response<ApiErrorReturnType> => {
    return res.status(400).json({
        success: false,
        message: `Invalid ${error.path}: ${error.value}`,
        data: null,
        error: {
            title: 'INVALID_ID',
            status: 400,
            details: `Invalid ${error.path}: ${error.value}`,
            instance: req.originalUrl,
        },
    })
}

// Handle MongoDB duplicate key error
const handleDuplicateKeyError = (error: any, req: Request, res: Response): Response<ApiErrorReturnType> => {
    const field = Object.keys(error.keyPattern)[0];

    return res.status(409).json({
        success: false,
        message: `${field} already exists`,
        data: null,
        error: {
            title: 'DUPLICATE_ERROR',
            status: 409,
            details: { field, value: error.keyValue[field || 0] },
            instance: req.originalUrl,
        },
    });
}

// Handle JWT errors
const handleJWTError = (error: Error, req: Request, res: Response): Response<ApiErrorReturnType> => {
  const message = error.name === 'TokenExpiredError' 
    ? 'Token has expired' 
    : 'Invalid token';

  return res.status(401).json({
    success: false,
    message,
    data: null,
    error: {
      title: 'AUTHENTICATION_ERROR',
      status: 401,
      details: null,
      instance: req.originalUrl,
    },
  });
};

// Handle Multer errors (file upload)
const handleMulterError = (error: any, req: Request, res: Response): Response<ApiErrorReturnType> => {
  let message = 'File upload error';
  
  if(error.code === 'LIMIT_FILE_SIZE') {
    message = 'File size exceeds limit';
  } 
  else if(error.code === 'LIMIT_FILE_COUNT') {
    message = 'Too many files';
  } 
  else if(error.code === 'LIMIT_UNEXPECTED_FILE') {
    message = 'Unexpected file field';
  }

  return res.status(400).json({
    success: false,
    message,
    data: null,
    error: {
      title: 'FILE_UPLOAD_ERROR',
      status: 400,
      details: null,
      instance: req.originalUrl,
    },
  });
};

// Handle generic/unknown errors
const handleGenericError = (error: Error, req: Request, res: Response): Response<ApiErrorReturnType> => {
  const isInDev = process.env.NODE_ENV !== 'production';

  return res.status(500).json({
    success: false,
    message: isInDev ? error.message : 'Something went wrong',
    data: null,
    error: {
      title: 'INTERNAL_SERVER_ERROR',
      status: 500,
      details: isInDev ? error.stack : null,
      instance: req.originalUrl,
    },
  });
};

// Not Found Middleware (404 handler)
export const notFoundHandler = (req: Request, res: Response<ApiErrorReturnType>, next: NextFunction) => {
  logger.warn(`404 Not Found: ${req.method} ${req.originalUrl}`);
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
    data: null,
    error: {
      title: 'NOT_FOUND',
      status: 404,
      details: 'The requested resource was not found',
      instance: req.originalUrl,
    },
  });
};