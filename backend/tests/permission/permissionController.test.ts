import mongoose, { Types } from 'mongoose';
import request from 'supertest';
import { describe, it, expect, beforeEach, beforeAll, afterAll, jest } from '@jest/globals';
import { User } from '../../src/models/user.model';
import { Folder } from '../../src/models/folder.model';
import { File } from '../../src/models/file.model';
import { Permission } from '../../src/models/permission.model';
import { Permissions } from '../../src/utils/enums/permissions.enum';
import { invalidatePermissionCache } from '../../src/utils/permissionCache';

// Define a mutable mock user
const mockUser = {
    userId: new Types.ObjectId(),
    role: 'super-admin',
    email: 'admin@test.com',
    name: 'Admin User'
};

// Mock the auth middleware
jest.mock('../../src/middleware/auth', () => ({
    auth: (req: any, res: any, next: any) => {
        req.user = mockUser;
        next();
    }
}));

// Mock the role authorization middleware to always pass for this test
jest.mock('../../src/middleware/auth.roles', () => ({
    authorizeRoles: (...roles: string[]) => (req: any, res: any, next: any) => {
        next();
    }
}));

// Mock email queue to avoid errors
jest.mock('../../src/queues/email.queue', () => ({
    pushToEmailQueue: jest.fn()
}));

// Import app after mocks
import app from '../../src/app';

describe('Permission Controller', () => {
    let targetUser: any;
    let folder: any;
    let file: any;
    let apiVersion: string;

    beforeAll(() => {
        apiVersion = process.env.API_BASE_VERSION || 'v1';
    });

    beforeEach(async () => {
        invalidatePermissionCache();
        
        // Setup target user (the one receiving permissions)
        targetUser = await User.create({
            name: "Target User",
            email: "target@example.com",
            password: "password123",
            role: "user",
            isVerified: true
        });

        // Setup resources
        folder = await Folder.create({
            name: "Test Folder",
            userId: mockUser.userId, // Owned by admin
            path: ",Test Folder,"
        });

        file = await File.create({
            name: "Test File.txt",
            folderId: folder._id,
            userId: mockUser.userId,
            size: 100,
            type: "text/plain",
            storagePath: "/path",
            metadata: { originalName: "Test File.txt" }
        });
    });

    describe('POST /api/v1/permissions (Grant Permission)', () => {
        it('should grant permission to a user for a file', async () => {
            const payload = {
                userId: targetUser._id,
                resourceId: file._id,
                resourceType: 'file',
                actions: [Permissions.FILE_VIEW, Permissions.FILE_DOWNLOAD],
                override: false
            };

            const res = await request(app)
                .post(`/api/${apiVersion}/permissions`)
                .send(payload);

            expect(res.status).toBe(201);
            expect(res.body.success).toBe(true);
            expect(res.body.data.permission.userId._id).toBe(targetUser._id.toString());
            expect(res.body.data.permission.actions).toHaveLength(2);

            // Verify DB
            const permission = await Permission.findOne({
                userId: targetUser._id,
                resourceId: file._id
            });
            expect(permission).toBeTruthy();
            expect(permission?.actions).toContain(Permissions.FILE_VIEW);
        });

        it('should update existing permission if one already exists', async () => {
            // First grant
            await Permission.create({
                userId: targetUser._id,
                resourceId: file._id,
                resourceType: 'file',
                actions: [Permissions.FILE_VIEW],
                grantedBy: mockUser.userId
            });

            const payload = {
                userId: targetUser._id,
                resourceId: file._id,
                resourceType: 'file',
                actions: [Permissions.FILE_VIEW, Permissions.FILE_EDIT], // Adding EDIT
                override: false
            };

            const res = await request(app)
                .post(`/api/${apiVersion}/permissions`)
                .send(payload);

            expect(res.status).toBe(200);
            expect(res.body.success).toBe(true);
            
            const permission = await Permission.findOne({
                userId: targetUser._id,
                resourceId: file._id
            });
            expect(permission?.actions).toContain(Permissions.FILE_EDIT);
            expect(permission?.actions).toHaveLength(2);
        });

        it('should fail if invalid actions are provided', async () => {
            const payload = {
                userId: targetUser._id,
                resourceId: file._id,
                resourceType: 'file',
                actions: ['INVALID_ACTION'],
                override: false
            };

            const res = await request(app)
                .post(`/api/${apiVersion}/permissions`)
                .send(payload);

            expect(res.status).toBe(400);
        });
    });

    describe('GET /api/v1/permissions/resource/:resourceId', () => {
        it('should get all permissions for a resource', async () => {
            // Grant permission
            await Permission.create({
                userId: targetUser._id,
                resourceId: folder._id,
                resourceType: 'folder',
                actions: [Permissions.FOLDER_VIEW],
                grantedBy: mockUser.userId
            });

            const res = await request(app)
                .get(`/api/${apiVersion}/permissions/resource/${folder._id}`);

            expect(res.status).toBe(200);
            expect(res.body.data.permissions).toHaveLength(1);
            expect(res.body.data.permissions[0].userId._id).toBe(targetUser._id.toString());
        });
    });

    describe('PATCH /api/v1/permissions/:permissionId', () => {
        it('should update permission actions', async () => {
            const perm = await Permission.create({
                userId: targetUser._id,
                resourceId: file._id,
                resourceType: 'file',
                actions: [Permissions.FILE_VIEW],
                grantedBy: mockUser.userId
            });

            const res = await request(app)
                .patch(`/api/${apiVersion}/permissions/${perm._id}`)
                .send({
                    actions: [Permissions.FILE_VIEW, Permissions.FILE_PRINT],
                    override: true
                });

            expect(res.status).toBe(200);
            
            const updated = await Permission.findById(perm._id);
            expect(updated?.actions).toContain(Permissions.FILE_PRINT);
            expect(updated?.override).toBe(true);
        });
    });

    describe('DELETE /api/v1/permissions/:permissionId', () => {
        it('should revoke permission', async () => {
            const perm = await Permission.create({
                userId: targetUser._id,
                resourceId: file._id,
                resourceType: 'file',
                actions: [Permissions.FILE_VIEW],
                grantedBy: mockUser.userId
            });

            const res = await request(app)
                .delete(`/api/${apiVersion}/permissions/${perm._id}`);

            expect(res.status).toBe(200);
            expect(res.body.message).toMatch(/revoked/i);

            const check = await Permission.findById(perm._id);
            expect(check).toBeNull();
        });
    });
});
