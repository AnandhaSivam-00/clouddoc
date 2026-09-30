import { describe, it, expect, jest, beforeEach } from '@jest/globals';
import { Request, Response, NextFunction } from 'express';
import { requirePermission } from '../../src/middleware/accessControl.middleware';
import * as permissionService from '../../src/services/permission.service';
import { AuditAction } from '../../src/utils/enums/audit.enum';
import { Types } from 'mongoose';
import { AuthenticationError, AuthorizationError, BadRequestError } from '../../src/utils/errors';

// Mock the dependencies
jest.mock('../../src/services/permission.service');
jest.mock('../../src/services/auditLogger.service', () => ({
    createAuditLog: jest.fn()
}));
jest.mock('../../src/models/file.model', () => ({
    File: {
        findById: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue({ name: 'Test File' })
    }
}));
jest.mock('../../src/models/folder.model', () => ({
    Folder: {
        findById: jest.fn().mockReturnThis(),
        select: jest.fn().mockReturnThis(),
        lean: jest.fn().mockResolvedValue({ name: 'Test Folder' })
    }
}));

describe('Access Control Middleware - requirePermission', () => {
    let mockRequest: Partial<Request>;
    let mockResponse: Partial<Response>;
    let nextFunction: NextFunction;

    beforeEach(() => {
        mockRequest = {
            user: {
                userId: new Types.ObjectId().toString(),
                role: 'user',
            } as any,
            params: {},
            originalUrl: '/test',
            auditMetadata: {
                ipAddress: '127.0.0.1',
                userAgent: 'test-agent'
            } as any
        };
        mockResponse = {};
        nextFunction = jest.fn();
        jest.clearAllMocks();
    });

    it('should bypass check if user is super-admin', async () => {
        mockRequest.user!.role = 'super-admin';
        
        const middleware = requirePermission('file', ['FILE_VIEW']);
        await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

        expect(nextFunction).toHaveBeenCalledTimes(1);
        expect(nextFunction).toHaveBeenCalledWith(); // Called without error
        expect(permissionService.checkPermission).not.toHaveBeenCalled();
    });

    it('should throw BadRequestError if resource ID is missing', async () => {
        const middleware = requirePermission('file', ['FILE_VIEW']);
        await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

        expect(nextFunction).toHaveBeenCalledWith(expect.any(BadRequestError));
    });

    it('should allow access if checkPermission returns hasAccess: true', async () => {
        const fileId = new Types.ObjectId();
        mockRequest.params = { fileId: fileId.toString() };
        
        (permissionService.checkPermission as jest.Mock).mockResolvedValue({
            hasAccess: true,
            combinedPermissions: ['FILE_VIEW']
        });

        const middleware = requirePermission('file', ['FILE_VIEW']);
        await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

        expect(permissionService.checkPermission).toHaveBeenCalledWith(
            mockRequest.user!.userId,
            expect.any(Types.ObjectId),
            'file',
            ['FILE_VIEW']
        );
        expect(nextFunction).toHaveBeenCalledTimes(1);
        expect(nextFunction).toHaveBeenCalledWith();
    });

    it('should deny access if checkPermission returns hasAccess: false', async () => {
        const fileId = new Types.ObjectId();
        mockRequest.params = { fileId: fileId.toString() };
        
        (permissionService.checkPermission as jest.Mock).mockResolvedValue({
            hasAccess: false,
            reason: 'Denied',
            combinedPermissions: []
        });

        const middleware = requirePermission('file', ['FILE_VIEW']);
        await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

        expect(nextFunction).toHaveBeenCalledWith(expect.any(AuthorizationError));
    });

    it('should handle errors during permission check', async () => {
        const fileId = new Types.ObjectId();
        mockRequest.params = { fileId: fileId.toString() };
        
        (permissionService.checkPermission as jest.Mock).mockRejectedValue(new Error('DB Error'));

        const middleware = requirePermission('file', ['FILE_VIEW']);
        await middleware(mockRequest as Request, mockResponse as Response, nextFunction);

        expect(nextFunction).toHaveBeenCalledWith(expect.any(AuthorizationError));
    });
});
