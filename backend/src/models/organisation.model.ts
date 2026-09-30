import mongoose, { Schema, Model } from "mongoose";
import { OrganisationSchemaType } from "./types";
import { Types } from "mongoose";

const organisationSchema = new Schema<OrganisationSchemaType>({
    name: { type: String, required: true },
    logoGridFsId: { type: Types.ObjectId },
    themeColor: {
    primaryColor: {
      type: String,
      required: true,
      default: "#1E40AF"
    },
    secondaryColor: {
      type: String,
      required: true,
      default: "#FACC15"
    }
  },
    createdBy: { type: Types.ObjectId, required: true },
    updatedBy: { type: Types.ObjectId, required: true }
}, { timestamps: true });

organisationSchema.index({ _id: 1, name: 1 });
organisationSchema.index({ name: 1 }, { unique: true });

export const Organisation: Model<OrganisationSchemaType> = mongoose.model<OrganisationSchemaType>('Organisation', organisationSchema);