import mongoose, { Model, Schema } from "mongoose"
import { PasswordResetTokenType } from "./types"


const passwordResetTokenSchema = new Schema<PasswordResetTokenType>({
    email: { type: String, required: true, lowercase: true, trim: true, index: true },
    tokenHash: { type: String, required: true },
    used: { type: Boolean, default: false, required: true },
    expiresAt: { type: Date, required: true }
},

    {
        timestamps: true
    })


passwordResetTokenSchema.index({expiresAt:1},{expireAfterSeconds:0})

export const PasswordResetToken: Model<PasswordResetTokenType> = mongoose.model<PasswordResetTokenType>("PasswordResetToken", passwordResetTokenSchema)
