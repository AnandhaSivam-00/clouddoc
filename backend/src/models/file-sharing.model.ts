import mongoose, { Model, Schema, Types } from "mongoose";
import { FileSharingSchemaType } from "./types";

const fileSharingSchema = new Schema<FileSharingSchemaType>({
    fileId: { type: Types.ObjectId, required: true },
    fileName: { type: String, required: true },
    userId: { type: Types.ObjectId, required: true },
    fileType: {type:String,required:true},
    sharedWith: { type: String, required: true },
    email: { type: String, required: true },
    orgId: { type: Types.ObjectId, required: true },
    sharedBy: { type: Types.ObjectId, required: true },
    sharedByName: {type:String,required:true},
    token: { type: String, required: true },
    permission: { type: String, enum: ["EDIT", "VIEW"], default: "VIEW" },
    expiresAt: {
        type: Date,
        index: { expireAfterSeconds: 0 }
    },
},
    {
        timestamps: true
    }
)

fileSharingSchema.index(
    { fileId: 1, userId: 1, orgId: 1 },
    { unique: true }
)


export const FileSharing: Model<FileSharingSchemaType> = mongoose.model<FileSharingSchemaType>("FileSharing", fileSharingSchema)
