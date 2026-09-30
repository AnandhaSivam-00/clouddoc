import mongoose, { Schema, Model } from "mongoose";

import { PermissionSchemaType } from "./types";
import { Permissions } from "../utils/enums/permissions.enum";

const permissionSchema = new Schema<PermissionSchemaType>({
  userId: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  resourceId: {
    type: Schema.Types.ObjectId,
    required: true,
  },
  resourceType: {
    type: String,
    enum: ['folder', 'file'],
    required: true,
  },
  actions: [{
    type: String,
    enum: Object.values(Permissions),
    required: true
  }],
  grantedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  updatedBy: {
    type: Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  grantedAt: {
    type: Date,
    default: Date.now,
    required: true,
  },
  updatedAt: {
    type: Date,
    default: Date.now,
    required: true,
  },
  expireAt: {
    type: Date,
    default: null,
  },
  // isInherited: {
  //   type: Boolean,
  //   default: false,
  // },
  override: {
    type: Boolean,
    default: false,
  }
}, { timestamps: false });

permissionSchema.index({ grantedBy: 1 });
permissionSchema.index({ resourceId: 1, resourceType: 1, userId: 1 });
permissionSchema.index({ resourceId: 1, resourceType: 1, });
permissionSchema.index({ userId: 1, resourceType: 1 });
permissionSchema.index({ userId: 1 });
permissionSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 }); // The second parameter for the clean-up (don't delete that)

export const Permission: Model<PermissionSchemaType> = mongoose.model<PermissionSchemaType>('Permission', permissionSchema);