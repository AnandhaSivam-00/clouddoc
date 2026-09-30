import express from "express";
import type { Router } from "express";
import {  
    exportAuditLogs,
    getAuditLogs, 
    getAuditStatistics,
} from "../controllers/audit-log.controller";

export const auditLogRouters: Router = express.Router({ mergeParams: true });

/**
 * @route   GET /api/v1/superadmin/auditlogs/audit/stats
 * @desc    Get audit statistics for dashboard with optional days filter
 * @access  Private
 * @query   days - Number of days to include in statistics (default: 30)
 */
auditLogRouters.get("/stats", getAuditStatistics);
auditLogRouters.get("/logs", getAuditLogs);
/**
 * @route   GET /api/v1/superadmin/auditlogs/audit/export
 * @desc    Export audit logs as CSV or JSON format
 * @access  Private
 * @query   format - Export format (csv or json, default: csv)
 * @query   userId - Filter by user ID
 * @query   action - Filter by action type
 * @query   resourceType - Filter by resource type
 * @query   resourceId - Filter by resource ID
 * @query   status - Filter by operation status
 * @query   startDate - Filter by start date (ISO format)
 * @query   endDate - Filter by end date (ISO format)
 */
auditLogRouters.get("/export", exportAuditLogs);

/**
 * @route   GET /api/v1/superadmin/auditlogs/audit/user/stats/:userId
 * @desc    Get activity statistics for a specific user
 * @access  Private
 * @param   userId - User ID (MongoDB ObjectId)
 */
// auditLogRouters.get("/user/stats/:userId", getUserActivityStats);

/**
 * @route   GET /api/v1/superadmin/auditlogs/audit/user/:userId
 * @desc    Get activity history for a specific user with pagination
 * @access  Private
 * @param   userId - User ID (MongoDB ObjectId)
 * @query   limit - Number of records per page (default: 100)
 * @query   page - Page number (default: 0)
 */
// auditLogRouters.get("/user/:userId", getUserActivityHistory);

/**
 * @route   GET /api/v1/superadmin/auditlogs/audit/resource/:resourceType/:resourceId
 * @desc    Get all audit logs for a specific resource
 * @access  Private
 * @param   resourceType - Type of resource (FILE, FOLDER, USER, etc.)
 * @param   resourceId - Resource ID (MongoDB ObjectId)
 * @query   limit - Number of records per page (default: 50)
 * @query   page - Page number (default: 0)
 */
// auditLogRouters.get("/resource/:resourceType/:resourceId", getResourceHistory);

/**
 * @route   GET /api/v1/superadmin/auditlogs/audit/:auditId
 * @desc    Get specific audit log by ID
 * @access  Private
 * @param   auditId - Audit log ID (MongoDB ObjectId)
 */
// auditLogRouters.get("/:auditId", getAuditLogById);

/**
 * @route   GET /api/v1/superadmin/auditlogs/audit
 * @desc    Get all audit logs with filtering and pagination
 * @access  Private
 * @query   userId - Filter by user ID
 * @query   action - Filter by action type (can be array)
 * @query   resourceType - Filter by resource type (can be array)
 * @query   resourceId - Filter by resource ID
 * @query   status - Filter by operation status
 * @query   startDate - Filter by start date (ISO format)
 * @query   endDate - Filter by end date (ISO format)
 * @query   limit - Number of records per page (default: 50)
 * @query   page - Page number (default: 0)
 * @query   sortBy - Field to sort by (default: timestamp)
 * @query   sortOrder - Sort order: asc or desc (default: desc)
 */
