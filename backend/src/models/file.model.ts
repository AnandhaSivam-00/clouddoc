import mongoose, { Schema, Model, Types } from "mongoose";
import { FileSchemaType } from "./types";

const fileSchema = new Schema<FileSchemaType>({
    folderId: { type: Types.ObjectId, ref: 'Folder', required: true, default: null },
    name: { type: String, required: true },
    fileSize: { type: Number, required: true },
    fileType: { type: String, required: true },
    mimeType: { type: String, required: true },
    orgId: { type: Schema.Types.ObjectId, ref: 'Organisation', required: true },
    encoding: { type: String },
    storageType: { type: String, required: true, enum: ['gridfs', 'cloud'] },
    gridFsId: { type: Types.ObjectId },
    bucketName: { type: String },
    cloudProvider: { type: String, enum: ['aws', 'gcp', 'azure'] },
    cloudUrl: { type: String },
    cloudKey: { type: String },
    checksum: { type: String },
    uploadedDate: { type: Date, required: true },
    status: { type: String, required: true, enum: ['uploading', 'ready', 'failed', 'processing'] },
    version: { type: Number, required: true },
    downloadsCount: { type: Number, required: true, default: 0 },
    isLatest: { type: Boolean, required: true, default: true },
    isDeleted: { type: Boolean, required: true, default: false },
    deletedBy: { type: Types.ObjectId, ref: 'User', default: null },
    deletedAt: { type: Date, default: null },
    deletedByRole: { type: String, enum: ["user", "admin", null], default: null },
    deletedBatchId: { type: Types.ObjectId, default: null },
    expiresAt: { type: Date },
    isTemplate: { type: Boolean, required: true, default: false },
    metadata: {
        originalName: { type: String, required: true },
       uploadedBy: { type: Types.ObjectId, ref: 'User', required: true },
        category: { type: String, enum: ['finance', 'tech', 'hr', 'others'] },
        severity: { type: String, enum: ['info', 'standard', 'high', 'critical'] },
        dimensions: {
            width: { type: Number },
            height: { type: Number }
        },
        virusScanStatus: { type: String, enum: ['pending', 'clean', 'infected'] },
    },
    createdBy: { type: Types.ObjectId, ref: 'User', required: true },
    updatedBy: { type: Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

fileSchema.index({ folderId: 1, isDeleted: 1, isLatest: 1, orgId: 1 });
fileSchema.index({ 'metadata.uploadedBy': 1 });
fileSchema.index({ status: 1 });
fileSchema.index({ orgId: 1, _id: 1 });
fileSchema.index({ isDeleted: 1, expireAt: 1 }, { expireAfterSeconds: 0 });
fileSchema.index({ isDeleted: 1, orgId: 1, deletedAt: -1 });
fileSchema.index({ isDeleted: 1, orgId: 1, deletedBy: 1, deletedAt: -1 });
fileSchema.index({ deletedBatchId: 1 });
export const File: Model<FileSchemaType> = mongoose.model<FileSchemaType>('File', fileSchema);

