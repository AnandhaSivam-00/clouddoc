import mongoose from "mongoose";
import request from "supertest"
import { Folder } from "../../src/models/folder.model";
import { File } from "../../src/models/file.model";
import app from "../../src/app";
import { describe, expect, jest,it } from "@jest/globals";
jest.setTimeout(15000);



describe("MOVE FILES API", () => {
    it("should move file to another folder", async () => {
        const userId = new mongoose.Types.ObjectId;

        const sourceFolder = await Folder.create({ name: "Source", parentId: null, createdBy: userId, updatedBy: userId })
        const targetFolder = await Folder.create({ name: "Target", parentId: null, createdBy: userId, updatedBy: userId })

        const file1 = await File.create({
            fileName: "file1.pdf",
            folderId: sourceFolder._id,

            fileType: "PDF",
            mimeType: "application/pdf",
            fileSize: 1024, // bytes

             storageType: "cloud", // or S3, AZURE, etc
            status: "ready",
            version: 1,

            uploadedDate: new Date(),

            metadata: {
                originalName: "test-file.pdf",
                uploadedBy: new mongoose.Types.ObjectId()
            },
            createdBy:userId,
            updatedBy:userId,

            isDeleted: false
        })
        const file2 = await File.create({
            fileName: "file2.pdf",
            folderId: sourceFolder._id,

            fileType: "PDF",
            mimeType: "application/pdf",
            fileSize: 1024, // bytes

            storageType: "cloud", // or S3, AZURE, etc
            status: "ready",
            version: 1,

            uploadedDate: new Date(),

            metadata: {
                originalName: "test-file.pdf",
                uploadedBy: new mongoose.Types.ObjectId()
            },
            createdBy:userId,
            updatedBy:userId,
            isDeleted: false
        })

        const res = await request(app).patch("/api/v1/file/move").send({
            "folderId": targetFolder._id,
            "filesId": [file1._id.toString(), file2._id.toString()]
        })
            .expect(200)

        expect(res.body.message).toBe("Files moved Successfully")

        const movedFiles = await File.find({ _id: { $in: [file1._id, file2._id] } })

        for (const file of movedFiles) {
            expect(file.folderId?.toString()).toBe(targetFolder._id.toString())
        }
    })
})