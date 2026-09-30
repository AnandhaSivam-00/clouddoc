import { NextFunction, Request, Response } from "express";
import mongoose, { Types } from "mongoose";
import { Folder } from "../models/folder.model";
import { File } from "../models/file.model";
import {
  parseFolderStructure,
  createFolderHierarchy,
  processFileInfo,
  getUniqueFileName,
  getOrCreateRootFolder,
  getUniqueFolderName,
} from "../utils/naming";
import { logger } from "../config/logger.config";
import { BadRequestError, AuthenticationError, NotFoundError } from "../utils/errors";
import { updateFolderSize } from "../services/folder-size.service";
import { withAudit } from "../middleware/audit-log.middleware";
import { AuditAction, ResourceType } from "../utils/enums/audit.enum";
import { successResponse } from "../utils";

/**
 * Upload Controller - Handles file and folder uploads with GridFS
 * Supports single file, multiple files, and folder uploads with nested structure
 */
const _uploadFolderController = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<any> => {
  const session = await mongoose.startSession();
  let transactionStarted = false;
  const userId = new Types.ObjectId(req.user?.userId);
  const role = req.user?.role;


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

  try {
    // logger.info("Upload request received", {
    //   action: "UPLOAD_START",
    //   requestId: req.id,
    //   userId: req.user?.userId,
    //   orgId,
    // });

    // 1. Authentication check
    if (!req.user?.userId) {
      logger.warn("Upload blocked: unauthenticated request", {
        action: "UPLOAD_UNAUTHORIZED",
        requestId: req.id,
      });

      throw new AuthenticationError(
        req.originalUrl,
        null,
        "User authentication required"
      );
    }


    // 2. Validate files
    if (!req.files || !Array.isArray(req.files) || req.files.length === 0) {
      logger.warn("Upload failed: no files provided", {
        action: "UPLOAD_NO_FILES",
        requestId: req.id,
        userId: userId.toString(),
      });

      throw new BadRequestError(
        req.originalUrl,
        null,
        "Please select at least one file to upload"
      );
    }

    const files = req.files as any[];
    const isFolder = req.body.isFolder === 'true';

    // logger.info("Upload validation passed", {
    //   action: "UPLOAD_VALIDATED",
    //   requestId: req.id,
    //   userId: userId.toString(),
    //   orgId: orgId?.toString(),
    //   filesCount: files.length,
    //   isFolderUpload: isFolder,
    // });

    await session.startTransaction();
    transactionStarted = true;

    // 3. Get or create root folder
    const rootFolder = await getOrCreateRootFolder(userId, orgId, session);

    const rootFolderId = rootFolder;

    let parentFolderId = rootFolderId;

    // 4. Check if uploading to a specific folder
    if (req.params.folderId && req.params.folderId !== "root") {
      const parentFolder = await Folder.findOne({
        _id: new Types.ObjectId(req.params.folderId),
        orgId,
        isDeleted: false,
      }).session(session).lean();

      if (!parentFolder) {
        throw new NotFoundError(
          req.originalUrl,
          { folderId: req.params.folderId },
          "Parent folder"
        );
      }

      parentFolderId = parentFolder._id;
      logger.debug("Parent folder found", {
        parentId: parentFolderId.toString(),
        name: parentFolder.name,
      });
    }

    const uploadedFolders: { id: Types.ObjectId; name: string; parentId: Types.ObjectId | null }[] = [];

    let uploadedFolderResult = {
      _id: parentFolderId,
      name: "Root",
      parentId: null as Types.ObjectId | null,
    };

    const filePaths = files.map((f) => f.relativePath || f.originalname);
    const { folderHierarchy } = parseFolderStructure(filePaths, isFolder);

    // 7. Create uploaded folder if this is a folder upload
    if (isFolder) {
      const firstFilePath = files[0].relativePath || files[0].originalname;
      const uploadedFolderName = firstFilePath.split("/")[0];

      const uniqueFolderName = await getUniqueFolderName(
        uploadedFolderName,
        parentFolderId,
        orgId,
      );

      const parentPath = await Folder.findById(parentFolderId)
        .select("path")
        .session(session);

      const newPath = [
        ...(parentPath?.path || []),
        parentFolderId
      ];

      const [createdFolder] = await Folder.create(
        [
          {
            name: uniqueFolderName,
            parentId: parentFolderId,
            orgId,
            path: newPath,
            createdBy: userId,
            updatedBy: userId,
            isDeleted: false,
          },
        ],
        { session }
      );

      uploadedFolderResult = {
        _id: createdFolder!._id,
        name: uniqueFolderName,
        parentId: parentFolderId,
      };

      uploadedFolders.push({
        id: createdFolder!._id,
        name: uniqueFolderName,
        parentId: parentFolderId,
      });

    }

    // logger.debug("Parsed folder structure", {
    //   action: "UPLOAD_PARSE_STRUCTURE",
    //   requestId: req.id,
    //   hierarchySize: folderHierarchy.size,
    // });

    const folderMap = new Map<string, Types.ObjectId>();

    if (isFolder) {
      const uploadedFolderName = filePaths[0].split("/")[0];
      folderMap.set(uploadedFolderName, uploadedFolderResult._id);
    }

    // 9. Create subfolder hierarchy
    if (isFolder && folderHierarchy.size > 0) {
      const allSegments = Array.from(folderHierarchy.values());

      const createdFolders = await createFolderHierarchy(
        allSegments,
        userId,
        session,
        orgId,
        uploadedFolderResult!._id,
        folderMap
      );

      createdFolders.forEach((folderId, path) => {
        folderMap.set(path, folderId);
      });

      const uploadedFolderRootName = filePaths[0].split("/")[0];

      createdFolders.forEach((folderId, folderPath) => {
        const segments = folderPath.split("/");
        const name = segments[segments.length - 1];
        const parentPath = segments.slice(0, -1).join("/");
        // Parent is either another sub-folder or the root uploaded folder
        const parentId = folderMap.get(parentPath) ?? uploadedFolderResult._id;

        uploadedFolders.push({ id: folderId, name: name!, parentId });
      });

      // logger.info("Subfolder hierarchy created", {
      //   action: "UPLOAD_SUBFOLDERS_CREATED",
      //   count: createdFolders.size,
      //   uploadedFolderId: uploadedFolderResult._id.toString(),
      // });
    }

    // 10. Prepare file documents for batch insert
    const fileDocuments = [];

    for (const file of files) {
      const fileInfo = processFileInfo(file);

      // Determine which folder this file belongs to
      let targetFolderId = uploadedFolderResult._id;

      if (isFolder && fileInfo.relativePath) {
        const pathSegments = fileInfo.relativePath
          .split("/")
          .filter((s: string) => s.length > 0);

        if (pathSegments.length > 1) {
          const folderPath = pathSegments.slice(0, -1).join("/");
          const mappedFolderId = folderMap.get(folderPath);
          if (mappedFolderId) {
            targetFolderId = mappedFolderId;
          } else {
            logger.warn("Folder path not found in map", {
              action: "UPLOAD_PATH_NOT_FOUND",
              folderPath,
              availablePaths: Array.from(folderMap.keys()),
            });
            targetFolderId = uploadedFolderResult._id;
          }
        }
      }

      // Handle duplicate file names
      const uniqueFileName = await getUniqueFileName(
        fileInfo.name,
        targetFolderId,
        orgId
      );

      // logger.debug("Prepared file for upload", {
      //   action: "UPLOAD_FILE_PREPARED",
      //   requestId: req.id,
      //   userId: userId.toString(),
      //   originalName: fileInfo.name,
      //   finalName: uniqueFileName,
      //   targetFolderId: targetFolderId.toString(),
      // });
      const isDocx = fileInfo.fileType === 'docx';

      // Create file document
      const fileDoc = {
        folderId: targetFolderId,
        name: uniqueFileName,
        fileSize: fileInfo.fileSize,
        fileType: fileInfo.fileType,
        mimeType: fileInfo.mimeType,
        encoding: fileInfo.encoding,
        orgId,
        isTemplate: isDocx && (req.body.isTemplate === true || req.body.isTemplate === 'true'),
        storageType: "gridfs" as const,
        gridFsId: fileInfo.gridFsId,
        bucketName: "fs",
        uploadedDate: new Date(),
        status: "ready" as const,
        version: 1,
        downloadsCount: 0,
        isLatest: true,
        isDeleted: false,
        metadata: {
          originalName: fileInfo.name,
          uploadedBy: userId,
          virusScanStatus: "pending" as const,
        },
        createdBy: userId,
        updatedBy: userId,
      };

      fileDocuments.push(fileDoc);
    }

    // 11. Batch insert all files
    const insertedFiles = await File.insertMany(fileDocuments, { session });
    

    const totalUploadedSize = insertedFiles.reduce(
      (sum, file) => sum + file.fileSize,
      0
    );

    // 11.2 Update folder sizes (bubble to root)
    const sizeByFolder = new Map<string, number>();

    for (const file of insertedFiles) {
      const key = file.folderId.toString();
      sizeByFolder.set(
        key,
        (sizeByFolder.get(key) || 0) + file.fileSize
      );
    }

    for (const [folderId, size] of sizeByFolder.entries()) {
      await updateFolderSize(
        new Types.ObjectId(folderId),
        size,
        session
      );
    }

    // 13. Commit transaction
    await session.commitTransaction();
    transactionStarted = false;

    logger.info("Upload completed successfully", {
      action: "UPLOAD_SUCCESS",
      requestId: req.id,
      userId: userId.toString(),
      filesUploaded: insertedFiles.length,
      rootFolderId: rootFolderId.toString(),
    });

    return successResponse(201, {
      filesUploaded: insertedFiles.length,
      rootFolder: {
        id: rootFolderId,
        name: "Root",
      },
      uploadedFolders: uploadedFolders.map((f) => ({
        id: f.id,
        name: f.name,
        parentId: f.parentId,
      })),
      files: insertedFiles.map((f) => ({
        id: f._id,
        fileName: f.name,
        fileSize: f.fileSize,
        folderId: f.folderId,
      })),
    }, "Files uploaded successfully", res)
  } catch (error: any) {
    // Rollback transaction on error
    if (transactionStarted) {
      try {
        await session.abortTransaction();
      } catch (abortError: any) {
        logger.warn("Failed to abort transaction", {
          action: "ABORT_TRANSACTION_ERROR",
          requestId: req.id,
          error: abortError.message,
        });
      }
    }

    logger.error("Upload failed", {
      action: "UPLOAD_FAILED",
      requestId: req.id,
      userId: req.user?.userId || "unknown",
      error: error.message,
      stack: error.stack,
    });

    next(error);
  } finally {
    await session.endSession();
  }
};

// This audit controller handles both the resources like folder and file uploads
// Basically the withAudit middleware handles only one operation at single call,
// But here we are handling multiple operations at once
// So that narrows the both operations as under one like FILE_UPLOAD
export const uploadFolderController = withAudit(
  AuditAction.FILE_UPLOAD,
  async (req, responseData) => {
    const uploadedFiles   = responseData?.files ?? [];
    const uploadedFolders = responseData?.uploadedFolders ?? [];

    // Nothing uploaded
    if (uploadedFiles.length === 0 && uploadedFolders.length === 0) {
      return {
        resourceId: null,
        resourceName: "Unknown File",
        details: {
          oldValues: null,
          newValues: null,
          metadata: {
            resourceType: ResourceType.FILE,
            uploaded: 0,
            status: "skipped",
            role: req.user?.role,
          },
          affectedCount: 0,
        },
      };
    }

    // Folder upload (has folders) OR multiple files — use bulk operations
    if (uploadedFolders.length > 0 || uploadedFiles.length > 1) {
      const bulkOperations = uploadedFiles.map((file: any) => ({
        resourceId: file.id,
        resourceName: file.fileName,
        details: {
          oldValues: null,
          newValues: {
            folderId: file.folderId,
            fileSize: file.fileSize,
            rootFolder: responseData?.rootFolder ?? null,
          },
          metadata: {
            status: "uploaded",
            resourceType: ResourceType.FILE,
            role: req.user?.role,
          },
          affectedCount: 1,
        },
      }));

      if(uploadedFolders.length > 0) {
        uploadedFolders.forEach((folder: any) => {
          bulkOperations.push({
            resourceId: folder.id,
            resourceName: folder.name,
            details: {
              oldValues: null,
              newValues: {
                folderId: folder.parentId,
                rootFolder: responseData?.rootFolder ?? null,
              },
              metadata: {
                status: "uploaded",
                resourceType: ResourceType.FOLDER,
                role: req.user?.role,
              },
              affectedCount: 1,
            },
          });
        });
      }

      return { bulkOperations };
    }

    // Single file upload
    return {
      resourceId: uploadedFiles[0].id,
      resourceName: uploadedFiles[0].fileName,
      details: {
        oldValues: null,
        newValues: {
          folderId: uploadedFiles[0].folderId,
          fileSize: uploadedFiles[0].fileSize,
          rootFolder: responseData?.rootFolder ?? null,
        },
        metadata: {
          status: "uploaded",
          resourceType: ResourceType.FILE,
          role: req.user?.role,
        },
      },
    };
  }
)(_uploadFolderController as any);
