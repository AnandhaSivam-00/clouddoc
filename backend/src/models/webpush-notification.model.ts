import mongoose, { Model, Schema } from "mongoose";
import { WebPushNotificationSchemaType } from "./types";

const webpushNotificationModel = new Schema<WebPushNotificationSchemaType>({
    userId: {
        type: Schema.Types.ObjectId,
        ref: "User",
        required: true,
        index: true
    },
    endpoint: {
        type: String,
        required: true,
        unique: true
    },
    keys: {
        p256dh: {
            type: String,
            required: true
        },
        auth: {
            type: String,
            required: true
        }
    },
    userAgent: String,
    lastUsed: Date
}, { timestamps: true });

webpushNotificationModel.index({ userId: 1, createdAt: -1 });

export const WebpushNotification: Model<WebPushNotificationSchemaType> = mongoose.model<WebPushNotificationSchemaType>("WebPushNotification", webpushNotificationModel);