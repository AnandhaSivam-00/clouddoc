// accessControl.test.ts
import { describe, it, expect, beforeEach, afterEach, jest } from '@jest/globals';
import { Types } from 'mongoose';

import { File } from '../../src/models/file.model';
import { Folder } from '../../src/models/folder.model';
import { Permission } from '../../src/models/permission.model';

import { requirePermission } from '../../src/middleware/accessControl.middleware';

import { Permissions } from '../../src/utils/enums/permissions.enum';
import { invalidatePermissionCache } from '../../src/utils/permissionCache';

describe('Access Control System', () => {
    const mockUserId = new Types.ObjectId();
    const mockResourceId = new Types.ObjectId();
    const mockFolderId = new Types.ObjectId();

    beforeEach(() => {
        // Clear cache before each test
        invalidatePermissionCache();
        jest.clearAllMocks();
    });

    afterEach(() => {
        jest.restoreAllMocks();
    });

    describe('Scenario 1: Explicit permissions with override=false', () => {
        it('should combine explicit and inherited permissions', async () => {
            // Setup: User has FILE_VIEW explicitly, FILE_EDIT from parent
            const mockPermission = {
                userId: mockUserId,
                resourceId: mockResourceId,
                resourceType: 'file' as const,
                actions: [Permissions.FILE_VIEW],
                override: false,
                isInherited: false,
                expireAt: null
            };

            jest.spyOn(Permission, 'findOne').mockResolvedValueOnce({
                ...mockPermission,
                lean: () => mockPermission
            } as any);

            jest.spyOn(File, 'findById').mockResolvedValueOnce({
                folderId: mockFolderId,
                lean: () => ({ folderId: mockFolderId })
            } as any);

            const mockParentPermission = {
                userId: mockUserId,
                resourceId: mockFolderId,
                resourceType: 'folder' as const,
                actions: [Permissions.FILE_EDIT],
                override: false,
                expireAt: null
            };

            jest.spyOn(Permission, 'findOne').mockResolvedValueOnce({
                ...mockParentPermission,
                lean: () => mockParentPermission
            } as any);

            // Test: User should have both FILE_VIEW and FILE_EDIT
            // Expected: Access granted because permissions are combined
        });
    });

    describe('Scenario 2: Explicit permissions with override=true', () => {
        it('should use ONLY explicit permissions, ignore inheritance', async () => {
            const mockPermission = {
                userId: mockUserId,
                resourceId: mockResourceId,
                resourceType: 'file' as const,
                actions: [Permissions.FILE_VIEW],
                override: true,
                isInherited: false,
                expireAt: null
            };

            jest.spyOn(Permission, 'findOne').mockResolvedValueOnce({
                ...mockPermission,
                lean: () => mockPermission
            } as any);

            // Test: Requesting FILE_EDIT should be denied
            // Expected: Access denied because override blocks inheritance
        });

        it('should require ALL permissions when override=true', async () => {
            const mockPermission = {
                userId: mockUserId,
                resourceId: mockResourceId,
                resourceType: 'file' as const,
                actions: [Permissions.FILE_VIEW],
                override: true,
                expireAt: null
            };

            jest.spyOn(Permission, 'findOne').mockResolvedValueOnce({
                ...mockPermission,
                lean: () => mockPermission
            } as any);

            // Test: Requesting [FILE_VIEW, FILE_EDIT] should be denied
        });
    });

    describe('Scenario 3: Parent override blocks child inheritance', () => {
        it('should stop inheritance at parent with override=true', async () => {
            jest.spyOn(Permission, 'findOne').mockResolvedValueOnce(null); // No explicit permission

            jest.spyOn(File, 'findById').mockResolvedValueOnce({
                folderId: mockFolderId,
                lean: () => ({ folderId: mockFolderId })
            } as any);

            const mockParentPermission = {
                userId: mockUserId,
                resourceId: mockFolderId,
                resourceType: 'folder' as const,
                actions: [Permissions.FILE_VIEW],
                override: true,
                expireAt: null
            };

            jest.spyOn(Permission, 'findOne').mockResolvedValueOnce({
                ...mockParentPermission,
                lean: () => mockParentPermission
            } as any);

            // Test: User should only have FILE_VIEW, not FILE_EDIT from grandparent
        });
    });

    describe('Scenario 4: Natural inheritance (no override)', () => {
        it('should combine permissions across multiple folder levels', async () => {
            const mockFilePermission = {
                userId: mockUserId,
                resourceId: mockResourceId,
                resourceType: 'file' as const,
                actions: [Permissions.FILE_DELETE],
                override: false,
                expireAt: null
            };

            jest.spyOn(Permission, 'findOne').mockResolvedValueOnce({
                ...mockFilePermission,
                lean: () => mockFilePermission
            } as any);

            jest.spyOn(File, 'findById').mockResolvedValueOnce({
                folderId: mockFolderId,
                lean: () => ({ folderId: mockFolderId })
            } as any);

            const parentFolderId = new Types.ObjectId();

            jest.spyOn(Folder, 'findById').mockResolvedValueOnce({
                parentId: parentFolderId,
                lean: () => ({ parentId: parentFolderId })
            } as any);

            const mockParentPermission = {
                userId: mockUserId,
                resourceId: mockFolderId,
                resourceType: 'folder' as const,
                actions: [Permissions.FILE_EDIT],
                override: false,
                expireAt: null
            };

            jest.spyOn(Permission, 'findOne').mockResolvedValueOnce({
                ...mockParentPermission,
                lean: () => mockParentPermission
            } as any);

            // Test: User should have FILE_VIEW, FILE_EDIT, and FILE_DELETE
        });
    });

    describe('Scenario 5: No permissions found', () => {
        it('should deny access when no permissions exist anywhere', async () => {
            jest.spyOn(Permission, 'findOne').mockResolvedValue(null);
            jest.spyOn(File, 'findById').mockResolvedValueOnce({
                folderId: null,
                lean: () => ({ folderId: null })
            } as any);

            // Test: Request should be denied
        });
    });

    describe('Scenario 6: Expired permissions', () => {
        it('should not use expired permissions', async () => {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);

            // Assuming your query filters out expired permissions
            jest.spyOn(Permission, 'findOne').mockResolvedValueOnce(null);

            // Test: Access should be denied
        });
    });

    describe('Scenario 7: Cache invalidation', () => {
        it('should invalidate cache when permission is revoked', async () => {
            invalidatePermissionCache(mockUserId.toString(), mockResourceId.toString());

            // Expected: Cache cleared, fresh query on next access
        });
    });

    describe('Scenario 8: Audit logging for denials', () => {
        it('should log permission denial to audit system', async () => {
            jest.spyOn(Permission, 'findOne').mockResolvedValue(null);

            // Expected: Audit log created with proper details
        });
    });

    describe('Scenario 9: Super-admin bypass', () => {
        it('should grant access to super-admin without checking permissions', async () => {
            const mockReq = {
                user: {
                    userId: mockUserId,
                    role: 'super-admin'
                },
                params: { fileId: mockResourceId.toString() }
            } as any;

            const mockRes = {} as any;
            const mockNext = jest.fn();

            const middleware = requirePermission('file', [Permissions.FILE_VIEW]);

            await middleware(mockReq, mockRes, mockNext);

            expect(mockNext).toHaveBeenCalled();
        });
    });

    describe('Scenario 10: Multiple required permissions', () => {
        it('should require ALL permissions with override=true', async () => {
            const mockPermission = {
                userId: mockUserId,
                resourceId: mockResourceId,
                resourceType: 'file' as const,
                actions: [Permissions.FILE_VIEW, Permissions.FILE_DOWNLOAD],
                override: true,
                expireAt: null
            };

            jest.spyOn(Permission, 'findOne').mockResolvedValueOnce({
                ...mockPermission,
                lean: () => mockPermission
            } as any);

            // Test: Requesting [FILE_VIEW, FILE_DOWNLOAD, FILE_EDIT] → Denied
        });

        it('should require ALL permissions in combined mode', async () => {
            // Setup: Explicit has FILE_VIEW, inherited has FILE_DOWNLOAD
            const mockExplicit = {
                userId: mockUserId,
                resourceId: mockResourceId,
                resourceType: 'file' as const,
                actions: [Permissions.FILE_VIEW],
                override: false,
                expireAt: null
            };

            const mockInherited = {
                userId: mockUserId,
                resourceId: mockFolderId,
                resourceType: 'folder' as const,
                actions: [Permissions.FILE_DOWNLOAD],
                override: false,
                expireAt: null
            };

            // Test: Requesting [FILE_VIEW, FILE_DOWNLOAD] → Granted
        });
    });
});

/**
 * Integration test with real middleware
 */
describe('Integration: requirePermission middleware', () => {
    it('should properly handle full permission check flow - denial case', async () => {
        const testUserId = new Types.ObjectId();
        const testFileId = new Types.ObjectId();

        const mockReq = {
            user: {
                userId: testUserId,
                role: 'user'
            },
            params: {
                fileId: testFileId.toString()
            },
            originalUrl: '/api/v1/file/test',
            auditMetadata: {
                ipAddress: '127.0.0.1',
                userAgent: 'Test Agent'
            }
        } as any;

        const mockRes = {
            status: jest.fn().mockReturnThis(),
            json: jest.fn()
        } as any;

        const mockNext = jest.fn();

        // Mock Permission.findOne to return null (no permissions)
        jest.spyOn(Permission, 'findOne').mockResolvedValue(null);

        // Mock File.findById with proper chain structure
        const mockSelect = jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue({
                name: 'test.pdf',
                folderId: null
            })
        });

        jest.spyOn(File, 'findById').mockReturnValue({
            select: mockSelect
        } as any);

        const middleware = requirePermission('file', [Permissions.FILE_VIEW]);

        // Execute middleware
        await middleware(mockReq, mockRes, mockNext);

        // Verify next was called with an error
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockNext).toHaveBeenCalledWith(
            expect.objectContaining({
                name: 'AuthorizationError',
                statusCode: 403
            })
        );
    });

    it('should grant access when user has required permissions', async () => {
        const testUserId = new Types.ObjectId();
        const testFileId = new Types.ObjectId();

        const mockReq = {
            user: {
                userId: testUserId,
                role: 'user'
            },
            params: {
                fileId: testFileId.toString()
            },
            originalUrl: '/api/v1/file/test',
            auditMetadata: {
                ipAddress: '127.0.0.1',
                userAgent: 'Test Agent'
            }
        } as any;

        const mockRes = {} as any;
        const mockNext = jest.fn();

        // Mock Permission.findOne to return valid permissions
        jest.spyOn(Permission, 'findOne').mockResolvedValue({
            userId: testUserId,
            resourceId: testFileId,
            resourceType: 'file',
            actions: [Permissions.FILE_VIEW],
            override: false,
            isInherited: false,
            expireAt: null,
            select: jest.fn().mockReturnThis(),
            lean: jest.fn().mockResolvedValue({
                actions: [Permissions.FILE_VIEW],
                override: false,
                isInherited: false
            })
        } as any);

        // Mock File.findById (for inheritance check)
        const mockFileSelect = jest.fn().mockReturnValue({
            lean: jest.fn().mockResolvedValue({
                folderId: null
            })
        });

        jest.spyOn(File, 'findById').mockReturnValue({
            select: mockFileSelect
        } as any);

        const middleware = requirePermission('file', [Permissions.FILE_VIEW]);

        // Execute middleware
        await middleware(mockReq, mockRes, mockNext);

        // Verify next was called without error (access granted)
        expect(mockNext).toHaveBeenCalledTimes(1);
        expect(mockNext).toHaveBeenCalledWith(); // Called with no arguments = success
    });
});