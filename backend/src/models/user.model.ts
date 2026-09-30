import mongoose, { Schema, Model } from "mongoose";
import { UserSchemaType } from "./types";
import { category } from "../utils/enums/catagory.enum";
import { privileges } from "../utils/enums/privileges.enum"
import { string } from "zod";
import parsePhoneNumberFromString from "libphonenumber-js";


const userSchema = new Schema<UserSchemaType>(
  {
    title: { type: String, required: true, trim: true },
    firstName:{ type: String, required: true, trim: true },
    lastName:{type:String,required:true,trim:true},
    position:{type:String,trim:true},
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    phoneNo: { 
      type: String, 
      trim: true,
      unique: true,
      sparse: true,
      validate: {
        validator: function(value: string) {
          if(!value || value.trim() === "") {
            return true;
          }
          const phone = parsePhoneNumberFromString(value)
          return phone ? phone.isValid() : false
        },
        message: "Invalid Phone Number"
      },
      set: (v: string) => { 
        if(!v || v.trim() === "") {
          return undefined;
        }
        const phone = parsePhoneNumberFromString(v, "IN")
        return phone ? phone.format('E.164') : v;
      }
    },
    password: {
      type: String,
      required: true,
    },
    notifyVia: {type:String, enum:["whatsapp","sms"], default:"sms",lowercase:true,trim:true},
    tokenVersion: {
      type: Number,
      required: true,
      default: 0,
    },
    role: { type: String, required: true, enum: ['super-admin', 'user', 'admin'] },

    isActive: { type: Boolean, required: true, default: false },

    lastLoginAt: { type: Date, default: Date.now },

    orgId: { 
      type: Schema.Types.ObjectId,
      ref: "Organisation", 
    },

    category: { type: String, enum: Object.values(category) },

    privileges: { type: [String], enum: Object.values(privileges), default: [] },

    twoFactor: {
      enabled: { type: Boolean, default: true },
      otpHash: { type: String, default: null },
      otpExpiresAt: { type: Date, default: null },
      otpAttempts: { type: Number, default: 0 }
    },
    currentOrgId: { type: Schema.Types.ObjectId },
    currentOrgName: { type: String },
    quickAccessIds: { type: [Schema.Types.ObjectId] },

    // twoFactorEnabled: { type: Boolean, default: false },
    // twoFactorSecret: { type: String },
    // backupCodes: [String],
    // preferred2FAMethod: { type: String, enum: ['email', 'sms'] },
    createdBy: { type: Schema.Types.ObjectId },
    updatedBy: { type: Schema.Types.ObjectId },

  }, { timestamps: true });

userSchema.index({ _id: 1, orgId: 1 });
userSchema.index({ email: 1, orgId: 1 }, { unique: true });
userSchema.index({ role: 1 });

export const User: Model<UserSchemaType> = mongoose.model<UserSchemaType>("User", userSchema);