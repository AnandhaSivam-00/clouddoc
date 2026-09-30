import { Response, Request } from "express"
import jwt from "jsonwebtoken"
import { Types } from "mongoose"
import crypto from "node:crypto";
import ExcelJS from "exceljs"
import PptxGenJS from "pptxgenjs";
import { Readable } from "node:stream";
import { Document, Packer, Paragraph, TextRun } from "docx";

import { getGridFsBucket } from "../config/connectDB";

import { File } from "../models/file.model";
import { Folder } from "../models/folder.model";
import { Permission } from '../models/permission.model'

import { ApiErrorReturnType, ApiSuccessReturnType, DecodedTokenType, NotificationRule } from "./types"

import { AuditAction } from "./enums/audit.enum";

import { NOTIFICATION_RULES, NOTIFICATION_SEND_RULES } from "./notification.rules";

import { ResourceInfo } from "../middleware/types";
import { logger } from "../config/logger.config";

// Return message typed methods
export const successResponse = (statusCode: number, data: any, message: string, res: Response<ApiSuccessReturnType>) => {
    return res.status(statusCode).json({
        success: true,
        data,
        message,
        error: null
    })
}

export const errorResponse = (statusCode: number, title: string, details: string, instance: string, res: Response<ApiErrorReturnType>) => {
    return res.status(statusCode).json({
        success: false,
        message: title.replace(/_/, " ").toLowerCase(),
        data: null,
        error: {
            title,
            status: statusCode,
            details,
            instance,
        }
    })
}


// Auth related helper functions
export const generateAccessToken = (userId: Types.ObjectId, role: "super-admin" | "user" | "admin", name: string, tokenVersion: number, orgId?: Types.ObjectId, currentOrgId?: Types.ObjectId) => {

    return jwt.sign({ userId, role, name, tokenVersion, orgId, currentOrgId }, process.env.JWT_ACCESS_TOKEN_SECRET as string, {
        expiresIn: "1d"
    })
}

export const generateRefreshToken = (userId: Types.ObjectId, role: "super-admin" | "user" | "admin", name: string, tokenVersion: number, orgId?: Types.ObjectId, currentOrgId?: Types.ObjectId) => {
    return jwt.sign({ userId, role, name, tokenVersion, orgId, currentOrgId }, process.env.JWT_REFRESH_TOKEN_SECRET as string, {
        expiresIn: "7d"
    })
}

export const tokenVerifyAndDecode = (token: string, tokenName: "accessToken" | "refreshToken"): DecodedTokenType => {
    return jwt.verify(token, tokenName === "accessToken" ? process.env.JWT_ACCESS_TOKEN_SECRET as string : process.env.JWT_REFRESH_TOKEN_SECRET as string) as DecodedTokenType;
}

export const generatePassword = (): string => {
    const chars =
        "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";
    const bytes = crypto.randomBytes(6);
    let password = "";
    for (const byte of bytes) {
        password += chars[byte % chars.length];
    }
    return password;
};

export const isAuthorizedUser = (req: Request<unknown, unknown, unknown, unknown>, res: Response): boolean => {
    if (!req.user?.userId) {
        errorResponse(401, "UNAUTHORIZED_USER", "Unauthorized: User ID is missing in request", req.originalUrl, res);
        return false;
    }
    return true
}


// Cookies related helper functions
export const sendCookies = (res: Response, tokenName: string, token: string) => {
    res.cookie(tokenName, token, {
        ...(process.env.NODE_ENV === "production" ? { domain: '.themarginz.com' } : {}),
        httpOnly: true,

        // Only require HTTPS in production
        secure: process.env.NODE_ENV === "production",

        // CRITICAL FIX:
        // Use "none" only in production (requires HTTPS).
        // Use "lax" for localhost/dev to allow cookies over HTTP.
        sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",

        maxAge: tokenName === "accessToken"
            ? 24 * 60 * 60 * 1000
            : 7 * 24 * 60 * 60 * 1000
    });
}

export const parseCookies = (cookieStr: string) => {
    if (!cookieStr) {
        return '';
    }

    return cookieStr?.split('accessToken=')[1]?.split(';')[0];
}


// Notification rules related helper functions

// To get notification rules for a specific action
export const getRulesForAction = (action: AuditAction): NotificationRule[] => {
    return NOTIFICATION_RULES.filter(rule => rule.actions.includes(action));
}

// To check if a user should be notified based on the rule
export const shouldNotifyUser = (action: AuditAction): boolean => {
    return NOTIFICATION_RULES.some(rule => rule.actions.includes(action));
}

// Check if action should trigger email notification
export const shouldSendEmail = (action: AuditAction): boolean => {
    const emailRule = NOTIFICATION_SEND_RULES.find(rule => rule.medium === 'email');
    return emailRule?.actions.includes(action) ?? false;
};

// Check if action should trigger in-browser notification
export const shouldSendInBrowserNotification = (action: AuditAction): boolean => {
    const browserRule = NOTIFICATION_SEND_RULES.find(rule => rule.medium === 'in-browser-message');
    return browserRule?.actions.includes(action) ?? false;
};


// Middleware related helper functions

// Extract resource ID from request
// Checks params, body, and query in order
export const extractResourceId = async (req: Request): Promise<string | null> => {

    // Check URL params first
    if(req?.params?.fileId) return req.params.fileId as string;
    if(req?.params?.folderId) return req.params.folderId as string;
    if(req?.params?.resourceId) return req.params.resourceId as string;
    
    // Check body (for POST/PATCH requests)
    if(req?.body?.resourceId) return req.body.resourceId as string;
    if(req?.body?.fileId) return req.body.fileId as string;
    if(req?.body?.folderId) return req.body.folderId as string;
    
    // Check query params
    if(req?.query?.resourceId) return req.query.resourceId as string;
    if(req?.query?.fileId) return req.query.fileId as string;
    if(req?.query?.folderId) return req.query.folderId as string;

    // If no one found, then check last for the permission, may there
    const permissionId = req?.params?.permissionId || req?.body?.permissionId || req?.query?.permissionId;
    if(permissionId) {
        const permission = await Permission.findById(permissionId);
        return permission?.resourceId?.toString() || null;
    }

    const isRoot = req.route?.path.includes("/upload") || false;

    if(isRoot && req.user?.orgId) {
        const rootFolderId = await Folder.findOne({
            name: "Root",
            orgId: req.user?.orgId
        }).select('_id');

        if(rootFolderId) {
            return rootFolderId._id.toString();
        }
    }
    
    return null;
};

// Detect resource type by querying the database
export const detectResourceType = async (resourceId: Types.ObjectId): Promise<ResourceInfo | null> => {
    const file = await File.findById(resourceId)
        .select('name createdBy orgId')
        .populate<{ createdBy: { _id: Types.ObjectId, firstName: string, lastName: string } }>('createdBy', '_id firstName lastName')
        .populate<{ orgId: { _id: Types.ObjectId, name: string } }>('orgId', '_id name')
        .lean();
    
    if(file) {
        return {
            resourceId,
            resourceType: 'file',
            resourceName: file.name,
            org: {
                _id: file.orgId._id,
                orgName: file.orgId.name
            },
            createdBy: {
                _id: file.createdBy._id,
                name: file.createdBy.firstName + " " + file.createdBy.lastName
            }
        };
    }

    const folder = await Folder.findById(resourceId)
        .select('name createdBy orgId')
        .populate<{ createdBy: { _id: Types.ObjectId, firstName: string, lastName: string } }>('createdBy', '_id firstName lastName')
        .populate<{ orgId: { _id: Types.ObjectId, name: string } }>('orgId', '_id name')
        .lean();
    
    if(folder) {
        return {
            resourceId,
            resourceType: 'folder',
            resourceName: folder.name,
            org: {
                _id: folder.orgId._id,
                orgName: folder.orgId.name
            },
            createdBy: {
                _id: folder.createdBy._id,
                name: folder.createdBy.firstName + " " + folder.createdBy.lastName
            }
        };
    }
    
    return null;
};


// Format conversion related helper functions

// Format bytes to human-readable format
export const formatBytes = (bytes: number): string => {
    const sizes = ["Bytes", "KB", "MB", "GB", "TB"];
    if (bytes === 0) return "0 Bytes";
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + " " + sizes[i];
};

export const sizeToBytes = (value: string | number): number => {
  if (!value) return 0;
  if (typeof value === "number") return value;

  const [num, unit] = value.split(" ");
  const size = parseFloat(num!);

  switch (unit?.toUpperCase()) {
    case "KB":
      return size * 1024;
    case "MB":
      return size * 1024 * 1024;
    case "GB":
      return size * 1024 * 1024 * 1024;
    default:
      return size;
  }
};

export const bytesToReadable = (bytes: number): string => {
  if (bytes >= 1024 ** 3)
    return `${(bytes / 1024 ** 3).toFixed(2)} GB`;
  if (bytes >= 1024 ** 2)
    return `${(bytes / 1024 ** 2).toFixed(2)} MB`;
  if (bytes >= 1024)
    return `${(bytes / 1024).toFixed(2)} KB`;
  return `${bytes} B`;
};


export const buildFileName = (fileName: string, fileType: string) => {
    fileName = fileName.trim()

    if (!fileName) return "";

    return fileName.toLowerCase().endsWith(`.${fileType}`) ? fileName : `${fileName}.${fileType}`
}

export const createEmptyFile = async (fileType: string, fileName: string) => {

    switch (fileType) {
        case "docx": {
            const doc = new Document({
                title: fileName,
                sections: [{
                    children: [
                        new Paragraph({
                            children: [new TextRun({
                                text: "This is dynamically generated",
                                bold: true,
                                size: 12
                            })]
                        })
                    ]
                }]
            })
            const buffer = await Packer.toBuffer(doc)
            return Buffer.from(buffer)

        }
        case "xlsx": {
            const workbook = new ExcelJS.Workbook()
            workbook.addWorksheet("Sheet1")
            workbook.title = fileName
            const buffer = await workbook.xlsx.writeBuffer()
            return Buffer.from(buffer)

        }
        case "pptx": {
            const pptx = new PptxGenJS()
            pptx.addSlide()
            const buffer = await pptx.writeFile({ fileName })
            return Buffer.from(buffer)

        }
        default:
            return Buffer.from("")
    }

}

export const saveToGridFS = async (buffer: Buffer, fileName: string, mimetype: string, userId: Types.ObjectId) => {
    const bucket = getGridFsBucket("uploads")
    return new Promise<Types.ObjectId>((resolve, reject) => {
        const uploadStream = bucket.openUploadStream(fileName, {
            metadata: {
                contentType: mimetype,
                uploadedBy: userId,
                // relativePath: relativePath,
                // encoding: file.encoding,
                uploadDate: new Date(),
            }
        });

        Readable.from(buffer)
            .pipe(uploadStream)
            .on("error", reject)
            .on("finish", () => resolve(uploadStream.id));
    });
}