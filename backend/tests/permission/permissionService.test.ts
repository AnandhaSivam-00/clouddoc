import mongoose, { Types } from "mongoose";
import { describe, it, expect, beforeEach } from '@jest/globals';
import { checkPermission } from "../../src/services/permission.service";
import { Permission } from "../../src/models/permission.model";
import { Folder } from "../../src/models/folder.model";
import { File } from "../../src/models/file.model";
import { User } from "../../src/models/user.model";
import { Permissions } from "../../src/utils/enums/permissions.enum";
import { invalidatePermissionCache } from "../../src/utils/permissionCache";

describe("Permission Service - checkPermission", () => {
    let userId: Types.ObjectId;
    let rootFolderId: Types.ObjectId;
    let childFolderId: Types.ObjectId;
    let fileId: Types.ObjectId;

    beforeEach(async () => {
        // Clear cache before each test
        invalidatePermissionCache();

        // Setup basic data
        const user = await User.create({
            name: "Test User",
            email: "test@example.com",
            password: "password123",
            role: "user",
            isVerified: true
        });
        userId = user._id;

        const rootFolder = await Folder.create({
            name: "Root Folder",
            userId: userId,
            parentId: null,
            path: ",Root Folder,"
        });
        rootFolderId = rootFolder._id;

        const childFolder = await Folder.create({
            name: "Child Folder",
            userId: userId,
            parentId: rootFolder._id,
            path: `,Root Folder,${rootFolder._id},Child Folder,`
        });
        childFolderId = childFolder._id;

        const file = await File.create({
            name: "Test File.txt",
            folderId: childFolder._id,
            userId: userId,
            size: 1024,
            type: "text/plain",
            storagePath: "/path/to/file",
            metadata: { originalName: "Test File.txt" }
        });
        fileId = file._id;
    });

    // Scenario 1: Natural Flow (override=false)
    // Root Folder (VIEW) -> Child Folder (EDIT) -> File (DELETE) 
    // Result: [VIEW, EDIT, DELETE]
    it("Scenario 1: Should combine permissions naturally when override is false", async () => {
        // Grant VIEW on Root
        await Permission.create({
            userId,
            resourceId: rootFolderId,
            resourceType: "folder",
            actions: [Permissions.FOLDER_VIEW, Permissions.FILE_VIEW],
            grantedBy: userId,
            override: false
        });

        // Grant EDIT on Child
        await Permission.create({
            userId,
            resourceId: childFolderId,
            resourceType: "folder",
            actions: [Permissions.FOLDER_EDIT, Permissions.FILE_EDIT],
            grantedBy: userId,
            override: false
        });

        // Grant DELETE on File
        await Permission.create({
            userId,
            resourceId: fileId,
            resourceType: "file",
            actions: [Permissions.FILE_DELETE],
            grantedBy: userId,
            override: false
        });

        // Check if user has all permissions on the file
        const result = await checkPermission(
            userId,
            fileId,
            "file",
            [Permissions.FILE_VIEW, Permissions.FILE_EDIT, Permissions.FILE_DELETE]
        );

        expect(result.hasAccess).toBe(true);
        expect(result.combinedPermissions).toContain(Permissions.FILE_VIEW);
        expect(result.combinedPermissions).toContain(Permissions.FILE_EDIT);
        expect(result.combinedPermissions).toContain(Permissions.FILE_DELETE);
    });

    // Scenario 2: Override Blocks Inheritance (override=true) on Folder
    // Root (VIEW, EDIT) -> Child (VIEW) [override=true] -> File (no explicit)
    // Result: [VIEW] only
    it("Scenario 2: Should block inheritance when a parent folder has override=true", async () => {
        // Grant VIEW & EDIT on Root
        await Permission.create({
            userId,
            resourceId: rootFolderId,
            resourceType: "folder",
            actions: [Permissions.FILE_VIEW, Permissions.FILE_EDIT],
            grantedBy: userId,
            override: false
        });

        // Grant VIEW on Child with OVERRIDE=TRUE
        await Permission.create({
            userId,
            resourceId: childFolderId,
            resourceType: "folder",
            actions: [Permissions.FILE_VIEW],
            grantedBy: userId,
            override: true
        });

        // Check permissions on File (inside child)
        const result = await checkPermission(
            userId,
            fileId,
            "file",
            [Permissions.FILE_VIEW]
        );

        expect(result.hasAccess).toBe(true);
        
        // Should NOT have EDIT
        const resultEdit = await checkPermission(
            userId,
            fileId,
            "file",
            [Permissions.FILE_EDIT]
        );
        expect(resultEdit.hasAccess).toBe(false);
    });

    // Scenario 3: Explicit + Inherited (override=false)
    // Parent (VIEW) -> File (EDIT) [override=false]
    // Result: [VIEW, EDIT]
    it("Scenario 3: Should combine explicit file permissions with inherited permissions", async () => {
        // Grant VIEW on Child Folder
        await Permission.create({
            userId,
            resourceId: childFolderId,
            resourceType: "folder",
            actions: [Permissions.FILE_VIEW],
            grantedBy: userId,
            override: false
        });

        // Grant EDIT on File explicitly
        await Permission.create({
            userId,
            resourceId: fileId,
            resourceType: "file",
            actions: [Permissions.FILE_EDIT],
            grantedBy: userId,
            override: false
        });

        const result = await checkPermission(
            userId,
            fileId,
            "file",
            [Permissions.FILE_VIEW, Permissions.FILE_EDIT]
        );

        expect(result.hasAccess).toBe(true);
    });

    // Scenario 4: Explicit Override on File (override=true)
    // Parent (VIEW, EDIT) -> File (VIEW) [override=true]
    // Result: [VIEW] only
    it("Scenario 4: Should ignore parent permissions if file has override=true", async () => {
        // Grant VIEW & EDIT on Child Folder
        await Permission.create({
            userId,
            resourceId: childFolderId,
            resourceType: "folder",
            actions: [Permissions.FILE_VIEW, Permissions.FILE_EDIT],
            grantedBy: userId,
            override: false
        });

        // Grant VIEW on File with OVERRIDE=TRUE
        await Permission.create({
            userId,
            resourceId: fileId,
            resourceType: "file",
            actions: [Permissions.FILE_VIEW],
            grantedBy: userId,
            override: true
        });

        // Should have VIEW
        const resultView = await checkPermission(
            userId,
            fileId,
            "file",
            [Permissions.FILE_VIEW]
        );
        expect(resultView.hasAccess).toBe(true);

        // Should NOT have EDIT
        const resultEdit = await checkPermission(
            userId,
            fileId,
            "file",
            [Permissions.FILE_EDIT]
        );
        expect(resultEdit.hasAccess).toBe(false);
    });

    // Scenario 5: No Permissions
    it("Scenario 5: Should deny access if no permissions exist", async () => {
        const result = await checkPermission(
            userId,
            fileId,
            "file",
            [Permissions.FILE_VIEW]
        );
        expect(result.hasAccess).toBe(false);
    });

    // Expired Permissions
    it("Should ignore expired permissions", async () => {
         // Grant VIEW on File explicitly but EXPIRED
         await Permission.create({
            userId,
            resourceId: fileId,
            resourceType: "file",
            actions: [Permissions.FILE_VIEW],
            grantedBy: userId,
            override: false,
            expireAt: new Date(Date.now() - 10000) // 10s ago
        });

        const result = await checkPermission(
            userId,
            fileId,
            "file",
            [Permissions.FILE_VIEW]
        );

        expect(result.hasAccess).toBe(false);
    });

    // Folder Check: Direct permission on folder
    it("Should allow access if permission is on the folder itself", async () => {
        await Permission.create({
            userId,
            resourceId: childFolderId,
            resourceType: "folder",
            actions: [Permissions.FOLDER_VIEW],
            grantedBy: userId
        });

        const result = await checkPermission(
            userId,
            childFolderId,
            "folder",
            [Permissions.FOLDER_VIEW]
        );

        expect(result.hasAccess).toBe(true);
    });

    // Folder Inheritance: Parent -> Child
    it("Should inherit permissions from parent folder to child folder", async () => {
         // Grant VIEW on Root
         await Permission.create({
            userId,
            resourceId: rootFolderId,
            resourceType: "folder",
            actions: [Permissions.FOLDER_VIEW],
            grantedBy: userId
        });

        const result = await checkPermission(
            userId,
            childFolderId,
            "folder",
            [Permissions.FOLDER_VIEW]
        );

        expect(result.hasAccess).toBe(true);
    });
});
