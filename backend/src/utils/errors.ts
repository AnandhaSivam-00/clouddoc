import { ErrorTypes } from "./enums/error.enum";

// Base Error class to extend for other errors
export class AppError extends Error {
    public readonly statusCode: number;
    public readonly errorCode: string;
    public readonly details?: any;
    public readonly instance: string;
    public readonly isOperational: boolean;

    constructor(message: string, statusCode: number, errorCode: string, instance: string, isOperational = true, details?: any) {
        super(message);

        this.statusCode = statusCode;
        this.errorCode = errorCode;
        this.details = details;
        this.instance = instance || "";
        this.isOperational = isOperational;

        Error.captureStackTrace(this, this.constructor); // Stack trace for console (don't delete this one)
        Object.setPrototypeOf(this, AppError.prototype);
    }
}

// 400 - Validation Error (request validation failures)
export class ValidationError extends AppError {
    constructor(message: string, instance: string, details?: any) {
        super(message, 400, ErrorTypes.VALIDATION_ERROR, instance, details);
        Object.setPrototypeOf(this, ValidationError.prototype);
    }
}

// 400 - Bad Request Error ()
export class BadRequestError extends AppError {
    constructor(instance: string, details?: any, message: string = 'Bad Request') {
        super(message, 400, ErrorTypes.BAD_REQUEST, instance, details);
        Object.setPrototypeOf(this, BadRequestError.prototype);
    }
}

// 401 - Authentication Error (user authentication fails)
export class AuthenticationError extends AppError {
    constructor(instance: string, details?: any, message: string = 'Authentication failed') {
        super(message, 401, ErrorTypes.AUTHENTICATION_ERROR, instance, details);
        Object.setPrototypeOf(this, AuthenticationError.prototype);
    }
}

// 403 - Authorization Error (user lacks permission for an action)
export class AuthorizationError extends AppError {
    constructor(instance: string, details?: any, message: string = 'Insufficient permissions') {
        super(message, 403, ErrorTypes.AUTHORIZATION_ERROR, instance, details);
        Object.setPrototypeOf(this, AuthorizationError.prototype);
    }
}

// 404 - Not Found Error (requested resource doesn't exist)
export class NotFoundError extends AppError {
    constructor(instance: string, details?: any, resource: string = 'Resource') {
        super(`${resource} not found`, 404, ErrorTypes.NOT_FOUND, instance, details);
        Object.setPrototypeOf(this, NotFoundError.prototype);
    }
}

// 409 - Conflict Error (e.g, duplicate entries)
export class ConflictError extends AppError {
    constructor(instance: string, details?: any, message: string = 'Resource conflict') {
        super(message, 409, ErrorTypes.CONFLICT_ERROR, instance, details);
        Object.setPrototypeOf(this, ConflictError.prototype);
    }
}

// 429 - Rate Limit Error (when rate limits are exceeded)
export class RateLimitError extends AppError {
    constructor(instance: string, details?: any, message: string = 'Too many requests') {
        super(message, 429, ErrorTypes.RATE_LIMIT_ERROR, instance, details);
        Object.setPrototypeOf(this, RateLimitError.prototype);
    }
}

// 500 - Internal Server Error (unexpected server errors)
export class InternalServerError extends AppError {
    constructor(instance: string, details?: any, message: string = 'Internal Server Error') {
        super(message, 500, ErrorTypes.INTERNAL_SERVER_ERROR, instance, details);
        Object.setPrototypeOf(this, InternalServerError.prototype);
    }
}

// 500 - Database Error (database operation failures)
export class DatabaseError extends AppError {
    constructor(instance: string, details?: any, message: string = 'Database operation failed') {
        super(message, 500, ErrorTypes.DATABASE_ERROR, instance, details);
        Object.setPrototypeOf(this, DatabaseError.prototype);
    }
}