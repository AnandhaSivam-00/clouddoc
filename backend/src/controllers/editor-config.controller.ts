import { NextFunction, Request, Response } from "express";
import { successResponse } from "../utils";
import { Types } from "mongoose";
import { User } from "../models/user.model";
import jwt from "jsonwebtoken";
import { File } from "../models/file.model";
import { ObjectId } from "mongodb"
import axios from "axios";
import { getGridFsBucket } from "../config/connectDB";
import { Permission } from "../models/permission.model";
import { logger } from "../config/logger.config";
import { AuthorizationError, BadRequestError, InternalServerError, NotFoundError } from "../utils/errors";
import { withAudit } from "../middleware/audit-log.middleware";
import { AuditAction, ResourceType } from "../utils/enums/audit.enum";
import { Permissions } from "../utils/enums/permissions.enum";
import { SharedPolicyFile } from "../models/policy.model";
import { email } from "zod";

const _editorConfig = async (
  req: Request<
    { fileId: string },
    unknown,
    unknown,
    { fileName: string; documentType: string }
  >,
  res: Response,
  next: NextFunction
) => {
  try {
    const { fileId } = req.params;
    const { documentType, fileName } = req.query;

    if (!documentType || !fileId || !fileName) {
      throw new BadRequestError(req.originalUrl, null, "Give the required field values");
    }
    
    // Un comment before going to production
    if (!Types.ObjectId.isValid(fileId)) {
      throw new BadRequestError(req.originalUrl, { fileId }, "File Id is not valid ObjectId");
    }

    // const userId = new Types.ObjectId("695ca0b5d0cce85648738ed4")
    // const role = "super-admin"

    const userId = req.user?.userId
    const role = req.user?.role

    if(!userId) {
      throw new AuthorizationError(req.originalUrl, null, "User not authenticated");
    }

    const file = await File.findById(fileId);

    if (!file || file.isDeleted) {
      throw new NotFoundError(req.originalUrl, { fileId }, "File");
    }

    const user = await User.findById(userId).select("name");

    let actions: string[] = [];
    // ── Check if this user is the file creator ────────────────────────────
    const isCreator = file.createdBy?.toString() === userId.toString();

    if (role !== "super-admin") {
      const filePermission = await Permission.findOne({
        userId,
        resourceId: file._id,
        resourceType: "file",
        $or: [{ expireAt: null }, { expireAt: { $gte: new Date() } }],
      });

      if (filePermission?.override === false) {
        actions = filePermission.actions;
      } else {
        const folderPermission = await Permission.findOne({
          userId,
          resourceId: file.folderId,
          resourceType: "folder",
          $or: [{ expireAt: null }, { expireAt: { $gte: new Date() } }],
        });
        actions = folderPermission?.actions || [];
      }

      // Block view only if not creator and no FILE_VIEW permission
      if (!actions.includes(Permissions.FILE_VIEW) && !isCreator) {
        throw new AuthorizationError(req.originalUrl, null, "No permission to view this file");
      }
    }

    // Creator gets full access — same as super-admin for their own files
    const canEdit   = role === "super-admin" || isCreator || actions.includes(Permissions.FILE_EDIT);
    const canDownload = role === "super-admin" || isCreator || actions.includes(Permissions.FILE_DOWNLOAD);
    const canPrint  = role === "super-admin" || isCreator || actions.includes(Permissions.FILE_DOWNLOAD);
    const canCopy   = canEdit;

    let fileType: string;
    switch (documentType) {
      case "docx": case "word": fileType = "docx"; break;
      case "excel": case "csv": case "xlsx": case "cell": fileType = "xlsx"; break;
      case "ppt": case "pptx": fileType = "pptx"; break;
      default: fileType = "pdf";
    }

    let docViewType: "word" | "cell" | "slide";
    switch (documentType) {
      case "excel": case "csv": case "xlsx": case "cell": docViewType = "cell"; break;
      case "ppt": case "pptx": docViewType = "slide"; break;
      default: docViewType = "word";
    }

    const config = {
      document: {
        fileType,
        key: fileId + "_" + Date.now(),
        title: fileName,
        url: `${process.env.API_BASE_URL}/api/v1/files/${fileId}`,
        permissions: {
          copy: canCopy,
          print: canPrint,
          download: canDownload,
          edit: canEdit,
          fillForms: canEdit,
          modifyFilter: canEdit,
          modifyContentControl: canEdit,
          review: canEdit,
          comment: canEdit,
        },
      },
      documentType: docViewType,
      editorConfig: {
        customization: {
          forcesave: true,
          autosave: canEdit,
          hideFileMenu: !canEdit,
          hideRightMenu: !canEdit,
          compactToolbar: !canEdit,
          toolbarNoTabs: !canEdit,
          chat: false,
          comments: canEdit,
          plugins: canEdit,
          macros: canEdit,
          zoom: canEdit ? 100 : -1,
          logo: { visible: false },
          tabStyle: { mode: "fill", change: true },
          customer: {
            address: "My City, 123a-45",
            info: "Some additional information",
            logo: "https://example.com/logo-big.png",
            logoDark: "https://example.com/dark-logo-big.png",
            mail: "john@example.com",
            name: "John Smith and Co.",
            phone: "123456789",
            www: "example.com",
          },
        },
        mode: canEdit ? "edit" : "view",
        callbackUrl: `${process.env.API_BASE_URL}/api/v1/file/editor-config/callback/${fileId}`,
        user: {
          id: userId.toString(),
          name: user?.firstName + " " + user?.lastName,
        },
      },
      height: "110%",
      width: "100%",
      _permissionMetadata: {
        canEdit,
        canDownload,
        canPrint,
        canCopy,
        isViewOnly: !canEdit,
      },
      _templateMetadata: {
        isTemplate: file.isTemplate ?? false,
      },
    };

    const token = jwt.sign(config, process.env.ONLYOFFICE_JWT_SECRET as string, {
      algorithm: "HS256",
      expiresIn: "2h"
    });
    const finalConfig = { ...config, token };

    logger.info("Editor config generated", {
      fileId,
      userId: userId.toString(),
      canEdit,
      canDownload,
      isCreator,
    });

    res.status(200).json(finalConfig);
  } catch (err: any) {
    next(err);
  }
};


const _callback = async (
  req: Request<{ fileId: string }, unknown, { status: number; url: string }>,
  res: Response
) => {
  const { fileId } = req.params;
  const { status, url } = req.body;

  logger.info("OnlyOffice callback", { fileId, status });

  res.json({ error: 0 });

  if (status !== 2 && status !== 6) return;
  if (!url) return;

  (async () => {
    try {
      const fileDoc = await File.findById(fileId);
      if (!fileDoc) return;

      const response = await axios.get(url, { responseType: "stream" });
      const bucket = getGridFsBucket();

      const uploadStream = bucket.openUploadStream(fileDoc.name, {
        metadata: {
          contentType: fileDoc.mimeType,
          uploadedBy: fileDoc.metadata?.uploadedBy,
          previousGridFsId: fileDoc.gridFsId,
          version: fileDoc.version + 1,
        },
      });

      response.data.pipe(uploadStream);

      await new Promise<any>((resolve, reject) => {
        uploadStream.on("finish", resolve);
        uploadStream.on("error", reject);
      });

      const oldGridFsId = fileDoc.gridFsId;

      fileDoc.gridFsId = uploadStream.id;
      fileDoc.version += 1;
      fileDoc.fileSize = Number(response.headers["content-length"]) || fileDoc.fileSize;
      fileDoc.updatedAt = new Date();

      await fileDoc.save();

      if (oldGridFsId) {
        try {
          await bucket.delete(new ObjectId(oldGridFsId));
        } catch (e: any) {
          logger.warn("Old GridFS cleanup failed", { oldGridFsId }, { e });
        }
      }

      logger.info("OnlyOffice save completed", { fileId, newGridFsId: uploadStream.id.toString() });
    } catch (err: any) {
      logger.error("OnlyOffice save failed", { fileId, message: err.message, stack: err.stack });
    }
  })();
};


export const updateDownloadsCount = async (req: Request<unknown, unknown, { fileId: string }>, res: Response) => {
  try {
    const { fileId } = req.body;

    if (!fileId) throw new BadRequestError(req.originalUrl, null, "File Id is required");
    if (!Types.ObjectId.isValid(fileId)) throw new BadRequestError(req.originalUrl, { fileId }, "File Id is not mongo object id format");

    const file = await File.findByIdAndUpdate(
      fileId,
      { $set: { updatedBy: req.user?.userId }, $inc: { downloadsCount: 1 } },
      { new: true }
    );

    if (!file) throw new NotFoundError(req.originalUrl, { fileId }, "File is not found");

    return successResponse(200, "DOWNLOAD_COUNT_UPDATED", "file download count updated", res);
  } catch (err: any) {
    throw new InternalServerError(req.originalUrl, "", err.message);
  }
};


export const sharedFileEditorConfig = async (
  req: Request<
    { fileId: string },
    unknown,
    unknown,
    { fileName: string; documentType: string; sharedFile: boolean }
  >,
  res: Response,
) => {
  try {
    const { fileId } = req.params;
    const { documentType, fileName } = req.query;

    if (!documentType || !fileId || !fileName) {
      throw new BadRequestError(req.originalUrl, null, "Give the required field values");
    }

    if (!Types.ObjectId.isValid(fileId)) {
      throw new BadRequestError(req.originalUrl, { fileId }, "File Id is not valid ObjectId");
    }

    const userId = req.user?.userId;

    if(!userId) {
      throw new AuthorizationError(req.originalUrl, null, "User not authenticated");
    }

    const file = await File.findById(fileId);
    if (!file) throw new NotFoundError(req.originalUrl, { fileId }, "File");

    let fileType: string;
    if (documentType === "word") fileType = "docx";
    else if (["excel", "xlsx", "csv", "cell"].includes(documentType)) fileType = "xlsx";
    else if (documentType === "ppt") fileType = "pptx";
    else fileType = "pdf";

    let docViewType: string;
    if (["excel", "xlsx", "csv", "cell"].includes(documentType)) docViewType = "cell";
    else if (documentType === "ppt") docViewType = "slide";
    else docViewType = "word";

    const user = await User.findById(userId).select("+name");

    const config = {
      document: {
        fileType,
        key: fileId + "_" + Date.now(),
        title: fileName,
        url: `${process.env.API_BASE_URL}/api/v1/files/${fileId}`,
        permissions: {
          copy: false, print: false, download: false, edit: false,
          fillForms: false, modifyFilter: false, modifyContentControl: false,
          review: false, comment: false,
        },
      },
      documentType: docViewType,
      editorConfig: {
        customization: {
          forcesave: false, autosave: false, hideFileMenu: true,
          hideRightMenu: true, toolbarNoTabs: true, compactToolbar: true,
          chat: false, comments: false, plugins: false, macros: false,
          zoom: -1, logo: { visible: false },
          tabStyle: { mode: "fill", change: true },
          customer: {
            address: "My City, 123a-45", info: "Some additional information",
            logo: "https://example.com/logo-big.png",
            logoDark: "https://example.com/dark-logo-big.png",
            mail: "john@example.com", name: "John Smith and Co.",
            phone: "123456789", www: "example.com",
          },
        },
        mode: "view",
        callbackUrl: `${process.env.API_BASE_URL}/api/v1/file/editor-config/callback/${fileId}`,
        user: { id: userId, name: user?.firstName + " " + user?.lastName },
      },
      height: "110%",
      width: "100%",
      _permissionMetadata: {
        canEdit: false, canDownload: false, canPrint: false,
        canCopy: false, isViewOnly: true, isSharedFile: true,
      },
      // ── Template metadata — branding banner shown in viewer ──
      _templateMetadata: {
        isTemplate: file.isTemplate ?? false,
      },
    };

    const token = jwt.sign(config, process.env.ONLYOFFICE_JWT_SECRET as string, {
      algorithm: "HS256",
      expiresIn: "2h"
    });
    const finalConfig = { ...config, token };

    logger.info("Shared editor config generated", { fileId, userId });

    res.status(200).json(finalConfig);
  } catch (err: any) {
    throw new InternalServerError(req.originalUrl, "", err.message);
  }
};


export const sharedPolicyFileEditorConfig = async (
  req: Request<{ fileId: string }, unknown, unknown, { fileName: string; documentType: string; token: string }>,
  res: Response
) => {
  const { fileId } = req.params;
  const { documentType, fileName, token } = req.query;

  if (!documentType || !fileId || !fileName) {
    throw new BadRequestError(req.originalUrl, null, "Give the required field values");
  }

  if (!Types.ObjectId.isValid(fileId)) {
    throw new BadRequestError(req.originalUrl, { fileId }, "File Id is not valid ObjectId");
  }

  const file = await File.findById(fileId);
  if (!file) throw new NotFoundError(req.originalUrl, { fileId }, "File");

  let fileType: string;
  if (["word", "docx"].includes(documentType)) fileType = "docx";
  else if (["excel", "xlsx", "csv", "cell"].includes(documentType)) fileType = "xlsx";
  else if (documentType === "ppt") fileType = "pptx";
  else fileType = "pdf";

  let docViewType: string;
  if (["excel", "xlsx", "csv", "cell"].includes(documentType)) docViewType = "cell";
  else if (documentType === "ppt") docViewType = "slide";
  else docViewType = "word";

  const policyDetails = await SharedPolicyFile.findOne({ fileId, token });

  if (!policyDetails) {
    throw new BadRequestError(req.originalUrl, "", "You don't have access to this file || Link has been expired");
  }

  const config = {
    document: {
      fileType,
      key: fileId + "_" + Date.now(),
      title: fileName,
      url: `${process.env.API_BASE_URL}/api/v1/files/${fileId}`,
      permissions: {
        copy: false, print: false, download: false, edit: false,
        fillForms: false, modifyFilter: false, modifyContentControl: false,
        review: false, comment: false,
      },
    },
    documentType: docViewType,
    policyStatus: policyDetails.status,
    editorConfig: {
      customization: {
        forcesave: false, autosave: false, hideFileMenu: true,
        hideRightMenu: true, toolbarNoTabs: true, compactToolbar: true,
        chat: false, comments: false, plugins: false, macros: false,
        zoom: -1, logo: { visible: false },
        tabStyle: { mode: "fill", change: true },
        customer: {
          address: "My City, 123a-45", info: "Some additional information",
          logo: "https://example.com/logo-big.png",
          logoDark: "https://example.com/dark-logo-big.png",
          mail: "john@example.com", name: "John Smith and Co.",
          phone: "123456789", www: "example.com",
        },
      },
      mode: "view",
      callbackUrl: `${process.env.API_BASE_URL}/api/v1/file/editor-config/callback/${fileId}`,
      user: { id: "1", name: "Anonymous" },
    },
    height: "110%",
    width: "100%",
    _permissionMetadata: {
      canEdit: false, canDownload: false, canPrint: false,
      canCopy: false, isViewOnly: true, isSharedFile: false, isSharedPolicyFile: true,
    },
    // ── Template metadata — branding banner shown in viewer ──
    _templateMetadata: {
      isTemplate: file.isTemplate ?? false,
    },
  };

  const secToken = jwt.sign(config, process.env.ONLYOFFICE_JWT_SECRET as string, {
      algorithm: "HS256",
      expiresIn: "2h"
    });
  const finalConfig = { ...config, token: secToken };

  logger.info("Shared policy editor config generated", { fileId, email });

  res.status(200).json(finalConfig);
};


// ── Public Controllers ────────────────────────────────────────────────────────

export const editorConfig = withAudit(
  AuditAction.FILE_UPDATE,
  async (req, responseData) => ({
    resourceId: (req.params as any).fileId,
    resourceName: responseData.document.title,
    details: {
      metadata: {
        oldValues: null, newValues: null,
        updatedBy: req.user?.userId,
        url: responseData.document.url,
        fileType: responseData.document.fileType,
        resourceType: ResourceType.FILE,
      },
      affectedCount: 1,
    },
  })
)(_editorConfig as any);

export const callback = withAudit(
  AuditAction.FILE_UPDATE,
  async (req, responseData) => ({
    resourceId: (req.params as any).fileId,
    resourceName: responseData.document?.title,
    details: {
      metadata: {
        oldValues: null, newValues: null,
        updatedBy: req.user?.userId,
        url: responseData.document?.url,
        fileType: responseData.document?.fileType,
        resourceType: ResourceType.FILE,
      },
      affectedCount: 1,
    },
  })
)(_callback as any);