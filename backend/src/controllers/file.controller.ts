import { NextFunction, Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import crypto from 'crypto'

import { getGridFsBucket } from "../config/connectDB";
import { logger } from "../config/logger.config";

import { File } from "../models/file.model";
import { Folder } from "../models/folder.model";
import { FileSharing } from "../models/file-sharing.model";

import { AppError, AuthenticationError, BadRequestError, ConflictError, DatabaseError, NotFoundError, InternalServerError } from "../utils/errors";

import { withAudit } from "../middleware/audit-log.middleware";

import { AuditAction, ResourceType } from "../utils/enums/audit.enum";

import { buildFileName, createEmptyFile, saveToGridFS, successResponse } from "../utils";

import { FileSchemaType } from "../models/types";
import { updateFolderSize } from "../services/folder-size.service";
import { checkPermission } from "../services/permission.service";
import { MIME_TYPE_MAP } from "../utils/mimeTypes";
import { sendEmailForFileSharing } from "../services/email.service";
import { Permissions } from "../utils/enums/permissions.enum";
import PizZip from 'pizzip';
import Docxtemplater from 'docxtemplater';
import { Organisation } from '../models/organisation.model';
import ImageModule from 'docxtemplater-image-module-free';
import { Permission } from "../models/permission.model";

type BulkUpdateOp = {
  updateOne: {
    filter: { _id: mongoose.Types.ObjectId };
    update: {
      $set: {
        email: string;
        permission: "EDIT" | "VIEW";
        expiresAt?: Date;
        updatedAt: Date;
      };
    };
  };
};

const getDocumentType = (mimeType: string) => {
  if (mimeType.includes("word")) return "word";
  if (mimeType.includes("excel") || mimeType.includes("spreadsheet")) return "cell";
  if (mimeType.includes("presentation") || mimeType.includes("powerpoint")) return "slide";
  if (mimeType.includes("pdf")) return "pdf";
  return "unknown";
};


export const deleteFileFromGridFS = async (fileId: string): Promise<any> => {
  try {
    const bucket = new mongoose.mongo.GridFSBucket(mongoose.connection.db!, {
      bucketName: 'uploads'
    });

    await bucket.delete(new Types.ObjectId(fileId));
    logger.info("File deleted from GridFS successfully", {
      action: "DELETE_FILE_GRIDFS",
      fileId,
    });
  }
  catch (error: any) {
    if (error instanceof AppError) {
      throw error;
    }
    throw new DatabaseError(
      "GridFS",
      { fileId, originalError: error?.message },
      "Failed to delete file from GridFS"
    );
  }
}

// Stream file for viewing in browser
const _viewFileController = async (
  req: Request<{ fileId: string }>,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const { fileId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new AuthenticationError(
        req.originalUrl,
        null,
        "Unauthorized"
      );
    }

    const file = await File.findById(fileId);

    if (!file) {
      throw new NotFoundError(
        req.originalUrl,
        { fileId },
        "File"
      );
    }

    if (file.isDeleted) {
      throw new NotFoundError(
        req.originalUrl,
        { fileId },
        "File"
      );
    }

    // Check permissions here (optional - add your permission logic)
    // await checkFilePermission(userId, fileId, 'FILE_VIEW');

    const bucket = getGridFsBucket();

    // Set appropriate headers for viewing in browser
    res.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `inline; filename="${encodeURIComponent(file.metadata.originalName)}"`,
      'Cache-Control': 'public, max-age=31536000',
    });

    logger.info("File view initiated", {
      action: "VIEW_FILE",
      requestId: req.id,
      fileId,
      userId,
    });

    // Stream the file from GridFS
    const downloadStream = bucket.openDownloadStream(new Types.ObjectId(file.gridFsId));

    downloadStream.on('error', (error) => {
      next(
        new DatabaseError(
          req.originalUrl,
          { fileId, originalError: error.message },
          "Error streaming file from GridFS"
        )
      );
    });

    downloadStream.pipe(res);

    return successResponse(200, {
      name: file.name,
      size: file.fileSize,
      mimeType: file.mimeType,
      originalName: file.metadata.originalName,
      fileType: file.fileType,
      orgId: file.orgId,
    }, 'File streamed...', res)
  }
  catch (error: any) {
    next(error);
  }
};

// Download file
export const _downloadFileController = async (
  req: Request<{ fileId: string }>,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const { fileId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new AuthenticationError(req.originalUrl, null, 'Unauthorized');
    }

    const file = await File.findById(fileId);

    if (!file || file.isDeleted) {
      throw new NotFoundError(req.originalUrl, { fileId }, 'File');
    }

    const bucket = getGridFsBucket();

    // ── Template substitution (DOCX only) ──────────────────────────────────
    if (file.isTemplate && file.fileType === 'docx') {
      try {
        // Read raw buffer
        const chunks: Buffer[] = [];
        const readStream = bucket.openDownloadStream(
          new Types.ObjectId(file.gridFsId)
        );

        await new Promise<void>((resolve, reject) => {
          readStream.on('data', (chunk) => chunks.push(chunk));
          readStream.on('end', resolve);
          readStream.on('error', reject);
        });

        const rawBuffer = Buffer.concat(chunks);
        const substitutedBuffer = await substituteDocxBranding(rawBuffer, file.orgId);

        res.set({
          'Content-Type': file.mimeType,
          'Content-Disposition': `attachment; filename="${encodeURIComponent(file.metadata.originalName)}"`,
          'Cache-Control': 'no-store',
          'Content-Length': substitutedBuffer.length.toString(),
        });

        logger.info('Template download substitution successful', {
          action: 'DOWNLOAD_FILE_TEMPLATE',
          fileId,
          userId,
        });

        return res.end(substitutedBuffer);
      } catch (templateErr: any) {
        // Malformed template — fall through to raw download
        logger.warn('Template substitution failed during download, sending raw file', {
          fileId,
          error: templateErr.message,
        });
      }
    }
    // ────────────────────────────────────────────────────────────────────────

    // Default: stream raw file
    res.set({
      'Content-Type': file.mimeType,
      'Content-Disposition': `attachment; filename="${encodeURIComponent(file.metadata.originalName)}"`,
      'Content-Length': file.fileSize.toString(),
    });

    logger.info('File download initiated', {
      action: 'DOWNLOAD_FILE',
      requestId: req.id,
      fileId,
      userId,
    });

    const downloadStream = bucket.openDownloadStream(
      new Types.ObjectId(file.gridFsId)
    );

    downloadStream.on('error', (error) => {
      next(
        new DatabaseError(
          req.originalUrl,
          { fileId, originalError: error.message },
          'Error downloading file from GridFS'
        )
      );
    });

    downloadStream.pipe(res);

    return successResponse(200, {
      name: file.name,
      size: file.fileSize,
      mimeType: file.mimeType,
      originalName: file.metadata.originalName,
      fileType: file.fileType,
      orgId: file.orgId,
    }, 'File downloaded...', res);
  } catch (error: any) {
    next(error);
  }
};

// Get file metadata (without streaming the actual file)
export const getFileMetadataController = async (
  req: Request<{ fileId: string }>,
  res: Response,
): Promise<any> => {
  try {
    const { fileId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new AuthenticationError(
        req.originalUrl,
        null,
        "Unauthorized"
      );
    }

    if (!Types.ObjectId.isValid(fileId)) {
      throw new BadRequestError(req.originalUrl, { fileId }, "Invalid file ID");
    }

    const file = await File.findById(fileId)
      .populate('folderId', 'name path')
      .populate('metadata.uploadedBy', 'firstName lastName email')
      .populate('createdBy', '_id firstName lastName email role orgName')
      .populate('updatedBy', '_id firstName lastName email role orgName');

    if (!file || file.isDeleted) {
      throw new NotFoundError(
        req.originalUrl,
        { fileId },
        "File"
      );
    }

    logger.info("File metadata retrieved", {
      action: "GET_FILE_METADATA",
      requestId: req.id,
      fileId,
      userId,
    });

    //Need to check permissions here is this correct?
    // if(file!.isDeleted) {
    //   errorResponse(404, "FILE_DELETED", "File has been deleted", req.originalUrl, res);
    // }

    res.status(200).json({
      success: true,
      message: "File metadata retrieved successfully",
      data: file,
      error: null
    });

  }
  catch (err: any) {
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || "Failed to retrieve file metadata"
    );
  }
}

export const getFile = async (
  req: Request<{ fileId: string }>,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const { fileId } = req.params;

    const file = await File.findById(fileId);

    if (!file) {
      throw new NotFoundError(req.originalUrl, { fileId }, "File");
    }

    const bucket = getGridFsBucket();

    // ── Template substitution (DOCX only) ────────────────────────────────────
    // Always use file's own orgId — same branding for all viewers
    if (file.isTemplate && file.fileType === "docx") {

      // 1. Read raw file into buffer
      const chunks: Buffer[] = [];
      const readStream = bucket.openDownloadStream(
        new Types.ObjectId(file.gridFsId)
      );

      await new Promise<void>((resolve, reject) => {
        readStream.on("data", (chunk) => chunks.push(chunk));
        readStream.on("end", resolve);
        readStream.on("error", reject);
      });

      const rawBuffer = Buffer.concat(chunks);

      // 2. Fetch org branding using file's own orgId
      const org = await Organisation.findById(file.orgId)
        .select("name logoGridFsId")
        .lean();

      const orgName = org?.name || "";

      // 3. Fetch logo buffer from GridFS
      let logoBuffer: Buffer | null = null;


      if (org?.logoGridFsId) {
        try {
          const logoChunks: Buffer[] = [];
          const logoBucket = getGridFsBucket("organisationLogos");
          const logoStream = logoBucket.openDownloadStream(
            new Types.ObjectId(org.logoGridFsId)
          );

          await new Promise<void>((resolve, reject) => {
            logoStream.on("data", (chunk) => logoChunks.push(chunk));
            logoStream.on("end", resolve);
            logoStream.on("error", reject);
          });

          logoBuffer = Buffer.concat(logoChunks);
        } catch (logoErr: any) {
          logger.warn("Logo fetch failed, skipping image injection", {
            fileId,
            orgId: file.orgId,
            error: logoErr.message,
          });
        }
      }

      // 4. Build image module
      // {%ORG_LOGO} in doc → image injection
      // {ORG_NAME}  in doc → text substitution
      const imageModule = new ImageModule({
        centered: false,
        fileType: "docx",
        getImage: () => {
          return (
            logoBuffer ??
            // 1x1 transparent PNG — prevents error when no logo exists
            Buffer.from(
              "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
              "base64"
            )
          );
        },
        getSize: () => [150, 50] as [number, number],
      });

      // 5. Substitute and stream
      try {
        const zip = new PizZip(rawBuffer);
        const doc = new Docxtemplater(zip, {
          paragraphLoop: true,
          linebreaks: true,
          modules: [imageModule],
        });

        doc.render({
          ORG_NAME: orgName, // {ORG_NAME}  → org display name
          ORG_LOGO: true,    // {%ORG_LOGO} → org logo image
        });

        const substitutedBuffer = doc.getZip().generate({
          type: "nodebuffer",
          compression: "DEFLATE",
        });

        res.set({
          "Content-Type": file.mimeType,
          "Content-Disposition": `inline; filename="${encodeURIComponent(file.name)}"`,
          "Access-Control-Allow-Origin": "http://localhost:8080",
          "Access-Control-Allow-Methods": "GET, OPTIONS",
          "Access-Control-Allow-Headers": "Content-Type",
          "Cache-Control": "no-store",
          "Content-Length": substitutedBuffer.length.toString(),
        });

        logger.info("Template substitution successful", {
          action: "GET_FILE_TEMPLATE",
          fileId,
          orgId: file.orgId,
          hasLogo: !!logoBuffer,
        });

        return res.end(substitutedBuffer);
      } catch (templateErr: any) {
        // Malformed tokens in doc — fall through to raw stream
        logger.warn("Template substitution failed, streaming raw file", {
          fileId,
          error: templateErr.message,
        });
      }
    }
    // ─────────────────────────────────────────────────────────────────────────

    // Default: raw stream (non-template or substitution fallback)
    res.set({
      "Content-Type": file.mimeType,
      "Content-Disposition": `inline; filename="${file.name}"`,
      "Access-Control-Allow-Origin": "http://localhost:8080",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    });

    logger.info("File view initiated", {
      action: "VIEW_FILE",
      requestId: req.id,
      fileId,
    });

    const stream = bucket.openDownloadStream(
      new mongoose.Types.ObjectId(file.gridFsId)
    );

    stream.on("error", (err) =>
      next(
        new DatabaseError(
          req.originalUrl,
          { fileId, originalError: err.message },
          "Error reading file from GridFS"
        )
      )
    );

    stream.pipe(res);
  } catch (err: any) {
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || "Failed to retrieve file"
    );
  }
};

const _softDeleteFile = async (
  req: Request<{ fileId: string }>,
  res: Response,
  next: NextFunction
): Promise<any> => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { fileId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
    }

    if (!fileId || !Types.ObjectId.isValid(fileId)) {
      throw new BadRequestError(
        req.originalUrl,
        { fileId },
        "Valid file ID is required"
      );
    }

    const file = await File.findById(fileId).session(session);

    if (!file) {
      throw new NotFoundError(req.originalUrl, { fileId }, "File");
    }

    if (file.isDeleted) {
      throw new ConflictError(
        req.originalUrl,
        { fileId },
        "File is already deleted"
      );
    }

    const deletedAt = new Date();
    const deletedByRole = req.user?.role === "admin" ? "admin" : "user";
    const deletedBatchId = new Types.ObjectId();

    // ✅ Both operations inside the same session — atomic
    await File.findByIdAndUpdate(
      fileId,
      { $set: { isDeleted: true, updatedBy: userId, deletedBy: userId, deletedAt, deletedByRole, deletedBatchId } },
      { session }
    );

    if (file.folderId && file.fileSize) {
      await updateFolderSize(
        file.folderId as Types.ObjectId,
        -file.fileSize,
        session
      );
    }

    await session.commitTransaction();

    logger.info("File soft deleted", {
      action: "SOFT_DELETE_FILE",
      requestId: req.id,
      fileId,
      deletedBy: userId,
    });

    return successResponse(200, file, "File deleted successfully", res);

  } catch (error: any) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

const _hardDeleteFile = async (
  req: Request<{ fileId: string }>,
  res: Response,
  next: NextFunction
): Promise<any> => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { fileId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
    }

    if (!fileId || !Types.ObjectId.isValid(fileId)) {
      throw new BadRequestError(
        req.originalUrl,
        { fileId },
        "Valid file ID is required"
      );
    }

    const file = await File.findById(fileId).session(session);

    if (!file) {
      throw new NotFoundError(req.originalUrl, { fileId }, "File");
    }

    // Delete from storage based on storageType
    if (file.storageType === "gridfs") {
      if (!file.gridFsId) {
        throw new BadRequestError(
          req.originalUrl,
          { fileId },
          "GridFS file ID missing for gridfs storage type"
        );
      }
      const bucket = getGridFsBucket();
      await bucket.delete(new Types.ObjectId(file.gridFsId));

    }
    // else if (file.storageType === "cloud") {
    //   if (!file.cloudKey || !file.cloudProvider) {
    //     throw new BadRequestError(
    //       req.originalUrl,
    //       { fileId },
    //       "Cloud key or provider missing for cloud storage type"
    //     );
    //   }
    //   await deleteFileFromCloud(file.cloudProvider, file.cloudKey);
    // }

    await File.findByIdAndDelete(fileId).session(session);

    await Permission.deleteMany({
      resourceId: new Types.ObjectId(fileId),
      resourceType: "file",
    }).session(session);

    if (file.folderId && file.fileSize) {
      await updateFolderSize(file.folderId as Types.ObjectId, -file.fileSize, session);
    }

    await session.commitTransaction();

    logger.warn("File permanently deleted", {
      action: "HARD_DELETE_FILE",
      requestId: req.id,
      fileId,
      deletedBy: userId,
      storageType: file.storageType,
    });

    return successResponse(200, file, "File hard deleted successfully", res);

  } catch (err: any) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

const _moveFiles = async (
  req: Request<unknown, unknown, { folderId: string | null; filesId: string[] }>,
  res: Response
) => {

  const session = await mongoose.startSession();
  session.startTransaction();

  try {

    const { folderId = null, filesId } = req.body;
    const userId = req.user?.userId;

    if (!userId) {
      throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
    }

    if (!Array.isArray(filesId) || filesId.length === 0) {
      throw new BadRequestError(req.originalUrl, { filesId }, "Missing fileIds");
    }

    if (folderId && !Types.ObjectId.isValid(folderId)) {
      throw new BadRequestError(req.originalUrl, { folderId }, "Invalid FolderId");
    }

    for (const fileId of filesId) {
      if (!Types.ObjectId.isValid(fileId)) {
        throw new BadRequestError(req.originalUrl, { fileId }, "Invalid FileId");
      }
    }
    const newFolderObjectId = folderId
      ? new Types.ObjectId(folderId)
      : null;

    for (const fileId of filesId) {
      await checkPermission(userId, new Types.ObjectId(fileId), 'file', [
        Permissions.FOLDER_EDIT
      ]);
    }

    if (newFolderObjectId) {
      await checkPermission(userId, newFolderObjectId, 'folder', [
        Permissions.FOLDER_EDIT
      ]);
    }

    // 1️⃣ Fetch files
    const files = await File.find({
      _id: { $in: filesId },
      isDeleted: false
    }).select("fileSize folderId");

    if (files.length === 0) {
      throw new NotFoundError(req.originalUrl, { filesId }, "No files found");
    }

    const oldFolderObjectId = files[0]!.folderId
      ? new Types.ObjectId(files[0]!.folderId)
      : null;

    const [oldFolder, newFolder] = await Promise.all([
      oldFolderObjectId
        ? Folder.findById(oldFolderObjectId).select("name")
        : null,
      newFolderObjectId
        ? Folder.findById(newFolderObjectId).select("name")
        : null,
    ]);

    // 2️⃣ GROUP sizes by OLD folder
    const sizeByOldFolder = new Map<string, number>();
    let sizeToAdd = 0;

    for (const file of files) {
      const oldFolderId = file.folderId?.toString();
      const newFolderId = newFolderObjectId?.toString();

      if (oldFolderId === newFolderId) continue;

      if (oldFolderId) {
        sizeByOldFolder.set(
          oldFolderId,
          (sizeByOldFolder.get(oldFolderId) || 0) + file.fileSize
        );
      }

      sizeToAdd += file.fileSize;
    }

    // 3️⃣ Reduce size from old folders
    for (const [folderId, size] of sizeByOldFolder.entries()) {
      await updateFolderSize(
        new Types.ObjectId(folderId),
        -size,
        session
      );
    }

    // 4️⃣ Move files
    await File.updateMany(
      {
        _id: { $in: filesId },
        isDeleted: false,
        ...(newFolderObjectId
          ? { folderId: { $ne: newFolderObjectId } }
          : {}),
      },
      {
        $set: {
          folderId: newFolderObjectId,
          updatedBy: userId
        }
      },
      { session }
    );

    // 5️⃣ Add size to destination folder
    if (newFolderObjectId && sizeToAdd > 0) {
      await updateFolderSize(newFolderObjectId, sizeToAdd, session);
    }

    await session.commitTransaction();
    session.endSession();

    return successResponse(
      200,
      {
        movedFiles: filesId.length,
        destination: newFolderObjectId ? "Folder" : "Root",
        oldValues: {
          folderId: oldFolderObjectId?.toString() || null,
          name: oldFolder?.name || "Root"
        },

        newValues: {
          folderId: newFolderObjectId?.toString() || null,
          name: newFolder?.name || "Root"
        },
      },
      "Files moved successfully",
      res
    );
  } catch (err: any) {
    await session.abortTransaction();
    session.endSession();
    logger.error("Failed to move files", { error: err });
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || "Failed to move files"
    );
  }
};

const _shareFile = async (req: Request<{ fileId: string }, unknown, { users: { _id: string, email: string, permission: "VIEW" | "EDIT", expiresAt: Date, name: string, orgId: string }[] }>, res: Response) => {

  const fileId = req.params.fileId
  const { users } = req.body

  if (!fileId) {
    throw new BadRequestError(req.originalUrl, null, "File id is required");
  }

  if (!Types.ObjectId.isValid(fileId)) {
    throw new BadRequestError(req.originalUrl, { fileId }, "File id is not valid");
  }

  if (!Array.isArray(users) || users.length == 0) {
    throw new BadRequestError(req.originalUrl, null, "Send user ids in request body");
  }
  if (!req.user?.userId) {
    throw new AuthenticationError(req.originalUrl, "USER_UN_AUTHORIZED", "UnAuthorized User",);
  }

  const userId = req.user?.userId

  try {
    const file = await File.findById(fileId)

    if (!file) {
      throw new NotFoundError(req.originalUrl, { fileId }, "File not found");
    }

    const invalidUser = users.find(u => !Types.ObjectId.isValid(u._id));
    if (invalidUser) {
      throw new BadRequestError(req.originalUrl, { userId: invalidUser._id }, `Invalid userId: ${invalidUser._id}`);
    }

    const userObjectIds = users
      .map(u => new Types.ObjectId(u._id))

    const alreadyShared = await FileSharing.find({
      fileId,
      userId: { $in: userObjectIds },
    });

    const alreadySharedIds = new Set(alreadyShared.map(user => user.userId.toString()))

    const usersMap = new Map(
      users.map(u => [u._id, u])
    );
    if (alreadyShared.length > 0) {
      updateExistingFileSharing(alreadyShared, usersMap, file, file._id)
    }
    const newUsers = users.filter(
      u => !alreadySharedIds.has(u._id.toString())
    );

    const newFileSharingDetails = await FileSharing.insertMany(

      newUsers.map(user => {
        const token = crypto.randomBytes(32).toString("hex");

        return {
          fileId: fileId,
          userId: user._id,
          email: user.email,
          token,
          orgId: user.orgId,
          permission: user.permission || "VIEW",
          sharedBy: userId,
          sharedByName: req.user?.name,
          fileName: file.name,
          sharedWith: user.name,
          fileType: file.fileType,
          expiresAt: user.expiresAt,
        };
      })
    );

    if (!newFileSharingDetails) {
      throw new DatabaseError(req.originalUrl, null, "Something went wrong in DB");
    }

    if (newFileSharingDetails.length > 0) {
      sendEmailForFileSharing(newFileSharingDetails, file, file._id, "NEW")
    }

    return successResponse(200, {
      fileName: file.name,
      newUsers
    }, "Files are shared successfully", res);
  }
  catch (err: any) {
    logger.error("Failed to share file", { error: err });
    throw new InternalServerError(req.originalUrl, err, err.message || "Failed to share file");
  }
}

const updateExistingFileSharing = async (alreadyShared: any[], usersMap: any, file: FileSchemaType, fileId: Types.ObjectId) => { //audiT

  const updatedUsers: {
    email: string;
    name?: string;
    permission: "VIEW" | "EDIT";
    orgId: string;
    token: string;
    expiresAt?: Date;
    userId: string;
  }[] = [];

  const bulkOps = alreadyShared.map(shared => {
    const user = usersMap.get(shared.userId.toString());
    if (!user) return null;
    const isPermissionChanged = shared.permission !== user.permission;
    const isExpiryChanged =
      (shared.expiresAt?.getTime() ?? null) !==
      (user.expiresAt ? new Date(user.expiresAt).getTime() : null);

    logger.debug("Permission or Expiry changed", { isPermissionChanged, isExpiryChanged });
    if (!isPermissionChanged && !isExpiryChanged) return null;

    updatedUsers.push({
      userId: shared.userId.toString(),
      email: user.email,
      orgId: user.orgId,
      name: user.name,
      token: shared.token,
      permission: user.permission || "VIEW",
      expiresAt: user.expiresAt,
    });
    return {
      updateOne: {
        filter: { _id: shared._id },
        update: {
          $set: {
            email: user.email,
            permission: user.permission || "VIEW",
            expiresAt: user.expiresAt,
            updatedAt: new Date(),
          },
        },
      },
    } as BulkUpdateOp;
  }).filter((op): op is BulkUpdateOp => op !== null);


  if (bulkOps.length > 0) {
    await FileSharing.bulkWrite(bulkOps);
    if (updatedUsers.length > 0) {
      logger.info(`Updated ${updatedUsers.length} shared user(s)`, { updatedUsers });
    }
    // sendEmailForFileSharing(updatedUsers, file, fileId, "UPDATED");

  }
}

export const getSharedFile = async (req: Request<{ fileId: string }, unknown, unknown, { token: string }>, res: Response) => {
  const fileId = req.params.fileId
  const { token } = req.query

  if (!req.user?.userId) {
    throw new AuthenticationError(req.originalUrl, null, "User is not Authorized");
  }

  const userId = req.user.userId

  if (!fileId || !userId || !token) {
    throw new BadRequestError(req.originalUrl, null, "File id or token is missing");
  }
  if (fileId && !Types.ObjectId.isValid(fileId)) {
    throw new BadRequestError(req.originalUrl, { fileId }, "File id is not mongoDB Id format");
  }
  try {
    logger.debug(`Checking shared file access`, { fileId, userId, token });

    const isShared = await FileSharing.findOne({ fileId: new Types.ObjectId(fileId), userId: new Types.ObjectId(userId), token }).select("token")

    logger.debug("Shared info found", { isShared });

    if (!isShared) {
      throw new AuthenticationError(req.originalUrl, { fileId, userId }, "File is not shared to the user");
    }

    const file = await File.findById(fileId)
    if (!file) {
      throw new NotFoundError(req.originalUrl, { fileId }, "File not found in db");
    }
    const documentType = getDocumentType(file.mimeType)
    return successResponse(200, { fileName: file.name, documentType }, "File is sended", res);
  }
  catch (err: any) {
    logger.error("Failed to get shared file", { error: err });
    throw new InternalServerError(req.originalUrl, err, err.message || "Failed to get shared file");
  }

}

export const _deleteSharedFile = async (req: Request<{ fileId: string, userId: string }>, res: Response, next: NextFunction) => {
  const { fileId, userId } = req.params
  if (!fileId || !userId) {
    throw new BadRequestError(req.originalUrl, "Required field is missing fileId or userId")
  }

  if (!Types.ObjectId.isValid(fileId) || !Types.ObjectId.isValid(userId)) {
    throw new BadRequestError(req.originalUrl, "FileId or UserId is not valid _id format")
  }

  if (!req.user?.userId) {
    throw new AuthenticationError(req.originalUrl, null, "User is not Authorized");
  }
  try {
    const deletedSharedFile = await FileSharing.findOneAndDelete({ fileId, userId })
    return successResponse(200, deletedSharedFile, "Deleted Successfully", res)
  }
  catch (err: any) {
    next(err)
  }

}

const _createFile = async (
  req: Request<{ orgId: string }, unknown, { fileName: string, fileType: string, folderId: string, mimeType: string, isTemplate?: boolean }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { fileName, fileType, folderId, isTemplate = false } = req.body
    if (!req.user?.userId) {
      throw new AuthenticationError(
        req.originalUrl,
        "UN_AUTHORIZED_USER",
        "User is not authorized"
      );
    }
    const role = req.user.role;
    let orgId: Types.ObjectId;
    if (role === "super-admin") {
      const queryOrgId = req.query.orgId as string;

      if (!queryOrgId || !Types.ObjectId.isValid(queryOrgId)) {
        throw new BadRequestError(
          req.originalUrl,
          { orgId: queryOrgId },
          "Valid organisation id is required"
        );
      }

      orgId = new Types.ObjectId(queryOrgId);
    }

    else {
      if (!req.user?.orgId || !Types.ObjectId.isValid(req.user.orgId)) {
        throw new BadRequestError(
          req.originalUrl,
          { orgId: req.user?.orgId },
          "Invalid organisation id"
        );
      }

      orgId = new Types.ObjectId(req.user.orgId);
    }
    const userId = req.user.userId
    const finalFileName = buildFileName(fileName, fileType)
    const mimeType = MIME_TYPE_MAP[fileType]
    if (!mimeType) {
      throw new BadRequestError(req.originalUrl, "Unsupported File type")
    }

    const exists = await File.findOne({ name: finalFileName, folderId, orgId, isLatest: true, isDeleted: false })


    if (exists) {
      throw new ConflictError(req.originalUrl, "Already Exist this name in this folder")
    }
    const buffer = await createEmptyFile(fileType, finalFileName)

    const gridFsId = await saveToGridFS(buffer, finalFileName, mimeType, userId)

    const file = await File.create({
      folderId,
      name: finalFileName,
      fileSize: buffer.length,
      fileType,
      mimeType,
      gridFsId,
      orgId,
      storageType: "gridfs",
      uploadedDate: new Date(),
      status: "ready",
      version: 1,
      isLatest: true,
      isDeleted: false,
      isTemplate,
      metadata: {
        originalName: finalFileName,
        uploadedBy: userId,
      },
      createdBy: userId,
      updatedBy: userId,

    })

    return successResponse(201, file, "created successfully", res);
  }
  catch (err: any) {
    next(err);
  }
}

const _renameFile = async (
  req: Request<{ fileId?: string }, unknown, { newName: string }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { fileId } = req.params;
    const { newName } = req.body;

    if (!fileId || !newName || !newName.trim()) {
      throw new BadRequestError(
        req.originalUrl,
        null,
        "fileId and newName are required"
      );
    }

    if (!Types.ObjectId.isValid(fileId)) {
      throw new BadRequestError(
        req.originalUrl,
        { fileId },
        "Invalid file ID"
      );
    }

    const userObjectId = new Types.ObjectId(req.user!.userId);

    /** 1️⃣ Fetch existing file */
    const file = await File.findOne({
      _id: fileId,
      isDeleted: false,
      isLatest: true
    });

    if (!file) {
      throw new NotFoundError(
        req.originalUrl,
        { fileId },
        "File"
      );
    }

    const oldName = file.name;

    /** 2️⃣ Prevent renaming to same name */
    if (oldName === newName.trim()) {
      throw new BadRequestError(
        req.originalUrl,
        { newName },
        "New file name is same as existing name"
      );
    }

    /** 3️⃣ Check duplicate name inside folder */
    const duplicate = await File.exists({
      folderId: file.folderId,
      name: newName.trim(),
      isDeleted: false,
      isLatest: true,
      _id: { $ne: fileId }
    });

    if (duplicate) {
      throw new BadRequestError(
        req.originalUrl,
        { newName },
        "A file with this name already exists in the folder"
      );
    }

    /** 4️⃣ Update file */
    file.name = newName.trim();
    file.updatedBy = userObjectId;

    await file.save();

    logger.info("File renamed successfully", {
      action: "RENAME_FILE",
      requestId: req.id,
      fileId,
      oldName,
      newName: file.name,
      updatedBy: req.user?.userId
    });

    return successResponse(
      200,
      {
        file,
        metadata: {
          oldName,
        }
      }
      ,
      "FILE_RENAMED_SUCCESSFULLY",
      res
    );
  }
  catch (err) {
    next(err);
  }

}

export const getSharedFiles = async (
  req: Request<unknown, unknown, unknown, { userId?: string, orgId?: string }>,
  res: Response) => {
  try {
    const { orgId, userId } = req.query;


    if (orgId && !Types.ObjectId.isValid(orgId)) {
      throw new BadRequestError(
        req.originalUrl,
        { orgId },
        "Organisation Id is not vaild"
      );
    }

    if (!req.user?.userId) {
      throw new AuthenticationError(
        req.originalUrl,
        "UN_AUTHORIZED_USER",
        "User is not authorized"
      );
    }

    const query: any = {};
    if (orgId) {
      query.orgId = new Types.ObjectId(orgId)
    }

    if (req.user?.role !== "super-admin") {
      query.sharedBy = new Types.ObjectId(userId)
    }

    const files = await FileSharing.find(query)
      .select(
        "+fileName +userName +expiresAt +fileId +userId +sharedBy +fileType +sharedWith"
      )
      .lean();

    if (!files || files.length <= 0) {
      throw new NotFoundError(
        req.originalUrl,
        "FILES_NOT_FOUND",
        "Shared files"  // → "Shared files not found"
      );
    }
    
    return successResponse(200, files, "Fetched", res);
  } catch (err: any) {
    throw new InternalServerError(req.originalUrl, "", err.message)
  }
};

export const severityFile = async (req: Request, res: Response) => {
  try {
    const { fileIds, category, severity } = req.body;
    const userId = req.user?.userId;
    const role = req.user?.role;

    if (!userId) {
      throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
    }
    let orgId: Types.ObjectId | null = null;
    if (role === "super-admin") {
      const queryOrgId = req.query.orgId as string;

      if (!queryOrgId || !Types.ObjectId.isValid(queryOrgId)) {
        throw new BadRequestError(
          req.originalUrl,
          { orgId: queryOrgId },
          "Valid organisation id is required"
        );
      }

      orgId = new Types.ObjectId(queryOrgId);
    }else {
      if (!req.user?.orgId || !Types.ObjectId.isValid(req.user.orgId)) {
        throw new BadRequestError(
          req.originalUrl,
          { orgId: req.user?.orgId },
          "Invalid organisation id"
        );
      }

      orgId = new Types.ObjectId(req.user.orgId);
    }

    if (!fileIds?.length) {
      return res.status(400).json({ message: "No files selected" });
    }

    const updateData: any = {
      updatedBy: new Types.ObjectId(userId),
      updatedAt: new Date()
    };

    if (category) updateData["metadata.category"] = category;
    if (severity) updateData["metadata.severity"] = severity;

    await File.updateMany(
      {
        _id: { $in: fileIds },
        orgId,
        isDeleted: false
      },
      { $set: updateData }
    );

    res.status(200).json({
      message: "Files updated successfully"
    });
  } catch (err: any) {
    throw new InternalServerError(req.originalUrl, "", err.message)
  }
};

export const updateFile = async (
  req: Request<{ fileId: string }, unknown, { isTemplate?: boolean }>,
  res: Response,
  next: NextFunction
) => {
  try {
    const { fileId } = req.params;
    const { isTemplate } = req.body;

    if (!fileId || !Types.ObjectId.isValid(fileId)) {
      throw new BadRequestError(req.originalUrl, { fileId }, "Invalid file ID");
    }

    // Only super-admin can toggle template flag
    if (isTemplate !== undefined && req.user?.role !== 'super-admin') {
      throw new AuthenticationError(
        req.originalUrl,
        null,
        "Only super-admins can mark files as templates"
      );
    }

    const file = await File.findOneAndUpdate(
      { _id: fileId, isDeleted: false, isLatest: true },
      {
        ...(isTemplate !== undefined && { isTemplate }),
        updatedBy: req.user!.userId,
      },
      { new: true }
    );

    if (!file) {
      throw new NotFoundError(req.originalUrl, { fileId }, "File");
    }

    return successResponse(200, file, "File updated successfully", res);
  } catch (err) {
    next(err);
  }
};

export const substituteDocxBranding = async (
  rawBuffer: Buffer,
  orgId: Types.ObjectId
): Promise<Buffer> => {
  const org = await Organisation.findById(orgId)
    .select('name displayName logoGridFsId')
    .lean();

  const orgName = org?.name || '';
  let logoBuffer: Buffer | null = null;

  if (org?.logoGridFsId) {
    try {
      const logoBucket = getGridFsBucket('organisationLogos');
      const logoChunks: Buffer[] = [];
      const logoStream = logoBucket.openDownloadStream(
        new Types.ObjectId(org.logoGridFsId)
      );

      await new Promise<void>((resolve, reject) => {
        logoStream.on('data', (chunk) => logoChunks.push(chunk));
        logoStream.on('end', resolve);
        logoStream.on('error', reject);
      });

      logoBuffer = Buffer.concat(logoChunks);
    } catch (logoErr: any) {
      logger.warn('Logo fetch failed during download, skipping image injection', {
        orgId,
        error: logoErr.message,
      });
    }
  }

  const imageModule = new ImageModule({
    centered: false,
    fileType: 'docx',
    getImage: () => {
      return (
        logoBuffer ??
        Buffer.from(
          'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
          'base64'
        )
      );
    },
    getSize: () => [150, 50] as [number, number],
  });

  const zip = new PizZip(rawBuffer);
  const doc = new Docxtemplater(zip, {
    paragraphLoop: true,
    linebreaks: true,
    modules: [imageModule],
  });

  doc.render({
    ORG_NAME: orgName,
    ORG_LOGO: true,
  });

  return doc.getZip().generate({
    type: 'nodebuffer',
    compression: 'DEFLATE',
  });
};


// Public controllers

export const viewFileController = withAudit(
  AuditAction.FILE_VIEW,
  async (req, responseData) => {
    return {
      resourceId: (req.params as any).fileId,
      resourceName: responseData.name || 'Unknown File',
      details: {
        oldValues: null,
        newValues: null,
        metadata: {
          fileSize: responseData.size,
          mimeType: responseData.mimeType,
          fileType: responseData.fileType,
          originalName: responseData.originalName,
          orgId: responseData.orgId,
          viewedBy: req.user?.name,
          role: req.user?.role,
          resourceType: ResourceType.FILE
        },
        affectedCount: 0
      }
    }
  }
)(_viewFileController as any);

export const createFile = withAudit(
  AuditAction.FILE_CREATE,
  async (req, responseData) => {
    return {
      resourceId: responseData._id,
      resourceName: responseData.name,
      details: {
        oldValues: null,
        newValues: responseData,
        metadata: {
          role: req.user?.role,
          resourceType: ResourceType.FILE
        },
        affectedCount: 1
      }
    }
  }
)(_createFile as any);

export const downloadFileController = withAudit(
  AuditAction.FILE_DOWNLOAD,
  async (req, responseData) => {
    const file = await File.findById(req.params.fileId).lean();
    return {
      resourceId: (req.params as any).fileId,
      resourceName: responseData.name,
      details: {
        oldValues: null,
        newValues: null,
        metadata: {
          fileSize: responseData.fileSize,
          mimeType: responseData.mimeType,
          fileType: responseData.fileType,
          originalName: responseData.originalName,
          orgId: responseData.orgId,
          downloadedBy: req.user?.name,
          role: req.user?.role,
          resourceType: ResourceType.FILE
        },
        affectedCount: 1
      }
    }
  }
)(_downloadFileController as any);

export const softDeleteFile = withAudit(
  AuditAction.FILE_DELETE,
  async (req, responseData) => {
    return {
      resourceId: (req.params as any).fileId,
      resourceName: responseData.name || 'Unknown File',
      details: {
        oldValues: { isDeleted: false },
        newValues: { isDeleted: true },
        metadata: {
          fieldName: 'isDeleted',
          deletedBy: req.user?.name,
          orgId: responseData.orgId,
          role: req.user?.role,
          resourceType: ResourceType.FILE
        },
        affectedCount: 1
      }
    }
  }
)(_softDeleteFile as any);

export const hardDeleteFile = withAudit(
  AuditAction.FILE_HARD_DELETE,
  async (req, responseData) => {
    return {
      resourceId: (req.params as any).fileId,
      resourceName: responseData.name || 'Unknown File',
      details: {
        oldValues: responseData,
        newValues: null,
        metadata: {
          deletedBy: req.user?.name,
          orgId: responseData.orgId,
          permanent: true,
          role: req.user?.role,
          resourceType: ResourceType.FILE
        },
        affectedCount: 1
      }
    }
  }
)(_hardDeleteFile as any);

export const moveFiles = withAudit(
  AuditAction.FILE_MOVE,
  async (req, responseData) => {
    return {
      resourceId: (req.params as any).folderId,
      resourceName: responseData?.folderName || 'Unknown Folder',
      details: {
        oldValues: responseData.oldValues,
        newValues: responseData.newValues,
        metadata: {
          updatedBy: req.user?.name,
          role: req.user?.role,
          resourceType: ResourceType.FILE
        },
        affectedCount: responseData.modified,
      }
    }
  }
)(_moveFiles)

export const shareFile = withAudit(
  AuditAction.FILE_SHARE,
  async (req, responseData) => {
    return {
      resourceId: (req.params as any).fileId,
      resourceName: responseData?.fileName || 'Unknown File',
      details: {
        oldValues: null,
        newValues: responseData?.newUsers.map((user: any) => {
          const { expiresAt, ...rest } = user;
          return {
            ...rest,
            deadline: expiresAt,
          };
        }),
        metadata: {
          sharedBy: req.user?.name,
          targetUserId: responseData?.newUsers.map((user: any) => user._id),
          role: req.user?.role,
          resourceType: ResourceType.FILE,
          targetUserNames: responseData?.newUsers.map((u: any) => u.name)
        },
        affectedCount: responseData.newUsers.length,
      }
    }
  }
)(_shareFile as any)

export const renameFile = withAudit(
  AuditAction.FILE_RENAME,
  async (req, responseData) => {
    return {
      resourceId: req.params.fileId || "",
      resourceName: req.body.newName,
      details: {
        oldValues: {
          name: responseData?.metadata?.oldName
        },
        newValues: {
          name: req.body.newName
        },
        metadata: {
          resourceType: ResourceType.FILE,
          updatedBy: req.user?.name,
          role: req.user?.role
        },
        affectedCount: 1
      }
    };
  }
)(_renameFile as any);

// export const updateExistingFileSharing = withAudit(
//   AuditAction.FILE_SHARE_UPDATE,
//   async (req, responseData) => {
//     return {
//       resourceId: req.params?.fileId || '',
//       resourceName: responseData.name,
//       details: {
//         oldValues: null, // Get the name, email, org and others
//         newValues: {
//           user: responseData.newUsers
//         },
//         metadata: {
//           updatedBy: req.user?.name,
//           role: req.user?.role,
//           targetUserId: responseData.map((user: any) => user._id),
//           resourceType: ResourceType.FILE
//         },
//         affectedCount: 1
//       }
//     }
//   }
// )(_updateExistingFileSharing as any)

export const deleteSharedFile = withAudit(
  AuditAction.FILE_SHARE_DELETE,
  async (req, responseData) => {
    return {
      resourceId: req.params.fileId || "",
      resourceName: responseData.fileName,
      details: {
        oldValues: {
          _id: responseData.fileId,
          email: responseData.email,
          orgId: responseData.orgId,
          permission: responseData.permission,
          expireAt: responseData.expiresAt,
        },
        newValues: null,
        metadata: {
          revokedBy: req.user?.userId,
          role: req.user?.role,
          targetUserId: req.params.userId,
          resourceType: ResourceType.FILE
        },
        affectedCount: 1
      }
    }
  }
)(_deleteSharedFile as any)
