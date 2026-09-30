import mongoose, { Schema, Types, Model } from "mongoose";
import validator from "validator";
import { PolicyType } from "./types";
import { File } from "./file.model";
import { User } from "./user.model";

const policySchema = new Schema<PolicyType>(
    {
        email: {
            type: String,
            required: true,
            lowercase: true,
            trim: true,
            validate: {
                validator: (value: string) => validator.isEmail(value),
                message: "Invalid email address",
            },
            index: true
        },

        status: {
            type: String,
            enum: ["shared", "agreed", "disagreed"],
            default: "shared",
            index: true
        },

        fileId: {
            type: Types.ObjectId,
            ref: File,
            required: true,
            index: true
        },

        fileName: {
            type: String,
            required: true,
            index:1
        },
        fileType: {
            type: String,
            required: true
        },
        orgId:{
            type:Types.ObjectId,
            required:true,
            ref:User,
            index:1
        },
        sharedBy: {
            type: String,
            required: true
        },

        token: {
            type: String,
            required: true,
            index: true
        },

        expiresAt: {
            type: Date,
            required: true
        },

        createdBy: {
            type: Types.ObjectId,
            ref: User,
            required: true,
        },

        updatedBy: {
            type: Types.ObjectId,
            ref: User,
            required: true
        }
    },
    {
        timestamps: true
    }
);

/// ✅ Compound unique index (MOST IMPORTANT)
policySchema.index(
    { fileId: 1, email: 1 },
    { unique: true }
);

/// ✅ TTL index (auto delete after expiry)
policySchema.index(
    { expiresAt: 1 },
    { expireAfterSeconds: 0 }
);


policySchema.index({ orgId: 1, fileId: 1, status: 1 });

export const SharedPolicyFile: Model<PolicyType> =
mongoose.model<PolicyType>("SharedPolicyFile", policySchema);

