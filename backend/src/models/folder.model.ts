import mongoose, { Schema, Model } from "mongoose";

import type { FolderSchemaType } from "./types";

const folderSchema = new Schema<FolderSchemaType>({
  name: {
    type: String,
    required: true,
    default: 'Untitled Folder',
  },
  parentId: {
    type: Schema.Types.ObjectId,
    ref: 'Folder',
    default: null,
    required: false
  },
  orgId: {
    type: Schema.Types.ObjectId,
    ref: 'Organisation',
    required: true,
  },
  path: [
    {
      type: Schema.Types.ObjectId,
      ref: "Folder",
    },
  ],
  size: {
    type: Number,
    default: 0, // bytes
  },
  isDeleted: {
    type: Boolean,
    default: false,
  },
  deletedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    default: null,
  },
  deletedAt: {
    type: Date,
    default: null,
  },
  deletedByRole: {
    type: String,
    enum: ["user", "admin", null],
    default: null,
  },
  deletedBatchId: {
    type: Schema.Types.ObjectId,
    default: null,
  },
  createdBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  updatedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
}, { timestamps: true });

folderSchema.index({ isDeleted: 1, deletedAt: 1, orgId: 1 });
folderSchema.index({ parentId: 1, isDeleted: 1 });
folderSchema.index({ path: 1 });
folderSchema.index({ createdBy: 1, orgId: 1 });
folderSchema.index({ _id: 1, orgId: 1 });
folderSchema.index({ updatedBy: 1 });
folderSchema.index({ isDeleted: 1, orgId: 1, deletedAt: -1 });
folderSchema.index({ isDeleted: 1, orgId: 1, deletedBy: 1, deletedAt: -1 });
folderSchema.index({ deletedBatchId: 1 });

export const Folder: Model<FolderSchemaType> = mongoose.model<FolderSchemaType>('Folder', folderSchema);