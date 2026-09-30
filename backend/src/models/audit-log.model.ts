import mongoose, { Schema, Model, Types } from "mongoose";
import { AuditLogSchemaType } from "./types";
import { AuditAction, ResourceType, OperationStatus } from "../utils/enums/audit.enum";
import { Organisation } from "./organisation.model";


const auditLogSchema = new Schema<AuditLogSchemaType>({
    userId: {
        type: Schema.Types.ObjectId,
        ref: 'User',
        required: true,
        index: true,
    },
    resourceId: {
        type: Schema.Types.ObjectId,
        index: true,
    },
    resourceType: {
        type: String,
        enum: Object.values(ResourceType),
        required: true,
        index: true,
    },
    resourceName: { type: String },
    action: {
        type: String,
        enum: Object.values(AuditAction),
        required: true,
        index: true,
    },
    details: { 
        oldValues: { type: Schema.Types.Mixed },
        newValues: { type: Schema.Types.Mixed },
        metadata: { type: Schema.Types.Mixed },
        reason: { type: String },
        affectedCount: { type: Number },
    },
    ipAddress: { type: String, },
    userAgent: { type: String, },
    orgId:{
        type:Types.ObjectId,
        ref:Organisation,
        required:true,
        index:true
    },
    status: {
        type: String,
        enum: Object.values(OperationStatus),
        required: true,
        index: true,
        default: OperationStatus.SUCCESS,
    },
    errorMessage: { type: String, },
    timestamp: {
        type: Date,
        required: true,
        default: Date.now,
        index: true,
    },
});

auditLogSchema.index({ userId: 1, orgId: 1, timestamp: -1 });
auditLogSchema.index({ resourceType: 1, resourceId: 1, timestamp: -1 });
auditLogSchema.index({ action: 1, status: 1, timestamp: -1 });
auditLogSchema.index({ "details.metadata.targetUserId": 1, timestamp: -1 });

// TTL index for automatic cleanup
auditLogSchema.index({ timestamp: 1 }, {
    expireAfterSeconds: 150 * 24 * 60 * 60, // 150 Days
    name: 'audit_log_ttl'
})

export const AuditLog: Model<AuditLogSchemaType> = mongoose.model<AuditLogSchemaType>('AuditLog', auditLogSchema);