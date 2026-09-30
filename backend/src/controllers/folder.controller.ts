import { NextFunction, Request, Response } from "express";
import mongoose, { Types } from "mongoose";

import { Folder } from "../models/folder.model";
import { Permission } from "../models/permission.model";
import { File } from "../models/file.model";

import { deleteFileFromGridFS, substituteDocxBranding } from "./file.controller";

import { withAudit } from "../middleware/audit-log.middleware";
import { successResponse } from "../utils";
import { Permissions } from "../utils/enums/permissions.enum";
import { AuditAction, ResourceType } from "../utils/enums/audit.enum";
import { ApiErrorReturnType, ApiSuccessReturnType } from "../utils/types";
import { AuthenticationError, AuthorizationError, BadRequestError, ConflictError, InternalServerError, NotFoundError } from "../utils/errors";
import { logger } from "../config/logger.config";
import { checkPermission } from "../services/permission.service";
import { updateFolderSize } from "../services/folder-size.service";
import { Organisation } from "../models/organisation.model";
import archiver from "archiver";
import { getGridFsBucket } from "../config/connectDB";
import { Readable } from "stream";

export const getRootContents = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const userId = new Types.ObjectId(req.user!.userId);
    const role = req.user?.role;
    let orgId: Types.ObjectId;

    if (!userId) {
      throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
    }

    if (role === "super-admin") {
      const queryOrgId = req.query.orgId as string | undefined;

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

    const rootFolder = await Folder.findOneAndUpdate(
      { name: "Root", parentId: null, orgId },
      {
        $setOnInsert: {
          name: "Root",
          parentId: null,
          path: [],
          orgId,
          isDeleted: false,
          createdBy: userId,
          updatedBy: userId,
        },
      },
      { new: true, upsert: true }
    );

    /* ==============================
       SUPER ADMIN → ALL
    ============================== */
    if (role === "super-admin") {
      const [folders, files] = await Promise.all([
        Folder.find({ parentId: rootFolder._id, isDeleted: false, orgId })
          .populate("createdBy", "_id firstName lastName email role orgName")
          .populate("updatedBy", "_id firstName lastName email role orgName")
          .sort({ createdAt: -1 }),

        File.find({
          folderId: rootFolder._id,
          isDeleted: false,
          isLatest: true,
          orgId,
        })
          .populate("createdBy", "_id firstName lastName email role orgName")
          .populate("updatedBy", "_id firstName lastName email role orgName")
          .sort({ uploadedDate: -1 }),
      ]);

      return successResponse(
        200,
        {
          folder: { id: rootFolder._id, name: rootFolder.name },
          folders,
          files,
        },
        "Root contents retrieved successfully",
        res
      );
    }

    /* ==============================
       ADMIN / USER → OPTIMIZED FILTER
    ============================== */

    // 🔥 Fetch permissions once
    const folderPermissions = await Permission.find({
      userId,
      resourceType: "folder",
      actions: { $in: [Permissions.FOLDER_OPEN] },
      $or: [{ expireAt: null }, { expireAt: { $gte: new Date() } }],
    }).select("resourceId").lean();

    const filePermissions = await Permission.find({
      userId,
      resourceType: "file",
      actions: { $in: [Permissions.FILE_VIEW] },
      $or: [{ expireAt: null }, { expireAt: { $gte: new Date() } }],
    }).select("resourceId").lean();

    const permittedFolderIds = folderPermissions.map(p => p.resourceId);
    const permittedFileIds = filePermissions.map(p => p.resourceId);

    /* ==============================
       Fetch with Mongo filtering
    ============================== */

    const [folders, files] = await Promise.all([
      Folder.find({
        parentId: rootFolder._id,
        isDeleted: false,
        orgId,
        $or: [
          { createdBy: userId },
          { _id: { $in: permittedFolderIds } }
        ]
      })
        .populate("createdBy", "_id firstName lastName email role orgName")
        .populate("updatedBy", "_id firstName lastName email role orgName")
        .sort({ createdAt: -1 }),

      File.find({
        folderId: rootFolder._id,
        isDeleted: false,
        isLatest: true,
        orgId,
        $or: [
          { createdBy: userId },
          { _id: { $in: permittedFileIds } }
        ]
      })
        .populate("createdBy", "_id firstName lastName email role orgName")
        .populate("updatedBy", "_id firstName lastName email role orgName")
        .sort({ createdAt: -1 }),
    ]);

    return successResponse(
      200,
      {
        folder: { id: rootFolder._id, name: rootFolder.name },
        folders,
        files,
      },
      "Root contents retrieved successfully",
      res
    );
  } catch (err: any) {
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || "Failed to retrieve root contents"
    );
  }
};

export const getFolderBreadcrumbs = async (
  req: Request<{ folderId: string }>,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const userId = new Types.ObjectId(req.user?.userId);
    const role = req.user?.role;
    const folderId = req.params.folderId;

    if (!userId || !Types.ObjectId.isValid(folderId)) {
      throw new BadRequestError(
        req.originalUrl,
        { folderId },
        "Give valid folderId"
      );
    }

    /* ----------------------------------
       1️⃣ FETCH TARGET FOLDER
    ---------------------------------- */
    const folder = await Folder.findById(folderId)
      .select("name path parentId orgId createdBy")
      .lean();

    if (!folder) {
      throw new NotFoundError(
        req.originalUrl,
        { folderId },
        "Folder"
      );
    }

    // 🔥 Remove ROOT from path (first element)
    const pathWithoutRoot = folder.path?.slice(1) || [];

    /* ============================================
       2️⃣ SUPER ADMIN → FULL PATH (WITHOUT ROOT)
    ============================================ */
    if (role === "super-admin") {

      const fullPath = await Folder.find({
        _id: { $in: [...pathWithoutRoot, folder._id] },
        isDeleted: false,
      })
        .select("name")
        .lean();

      // Preserve correct order
      const orderMap = [...pathWithoutRoot, folder._id].map(id => id.toString());

      const breadcrumb = orderMap
        .map(id =>
          fullPath.find(f => f._id.toString() === id)
        )
        .filter(Boolean)
        .map(f => ({
          id: f!._id,
          name: f!.name,
        }));

      return successResponse(
        200,
        { breadcrumb },
        "Folder breadcrumbs retrieved successfully",
        res
      );
    }

    /* ============================================
       3️⃣ FETCH VALID FOLDER PERMISSIONS
    ============================================ */

    const folderPermissions = await Permission.find({
      userId,
      resourceType: "folder",
      actions: { $in: [Permissions.FOLDER_VIEW, Permissions.FOLDER_OPEN] },
      $or: [{ expireAt: null }, { expireAt: { $gte: new Date() } }],
    }).lean();

    const permittedFolderSet = new Set(
      folderPermissions.map(p => p.resourceId.toString())
    );

    /* ============================================
       4️⃣ FETCH ALL PARENT FOLDERS (WITHOUT ROOT)
    ============================================ */

    const parentFolders = await Folder.find({
      _id: { $in: pathWithoutRoot },
      isDeleted: false,
    })
      .select("_id name createdBy")
      .lean();

    const parentMap = new Map(
      parentFolders.map(f => [f._id.toString(), f])
    );

    /* ============================================
       5️⃣ BUILD BREADCRUMB (WITHOUT ROOT)
    ============================================ */

    const breadcrumb: { id: any; name: string }[] = [];

    for (const parentId of pathWithoutRoot) {
      const parent = parentMap.get(parentId.toString());
      if (!parent) break;

      const hasAccess =
        parent.createdBy?.toString() === userId.toString() ||
        permittedFolderSet.has(parentId.toString());

      if (!hasAccess) break;

      breadcrumb.push({
        id: parent._id,
        name: parent.name,
      });
    }

    /* ============================================
       6️⃣ ADD TARGET FOLDER
    ============================================ */

    breadcrumb.push({
      id: folder._id,
      name: folder.name,
    });

    return successResponse(
      200,
      { breadcrumb },
      "Folder breadcrumbs retrieved successfully",
      res
    );

  } catch (err: any) {
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || "Failed to retrieve breadcrumbs"
    );
  }
};

const _createFolder = async (
  req: Request<
    { folderId: string },
    unknown,
    { folderName: string; },
    { orgId: string }
  >,
  res: Response,
  next: NextFunction
): Promise<any> => {
  const { folderName } = req.body;
  const parentId = req.params.folderId;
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

  if (!folderName || folderName.trim().length == 0) {
    throw new BadRequestError(
      req.originalUrl,
      null,
      "Folder name is required"
    );
  }
  const userObjectId = new Types.ObjectId(req.user?.userId);
  try {
    let path: Types.ObjectId[] = [];
    if (parentId && Types.ObjectId.isValid(parentId)) {
      const parentFolder = await Folder.findOne({
        _id: parentId,
        isDeleted: false,
        orgId,
      })
        .select("path")
        .lean();
      if (!parentFolder) {
        throw new NotFoundError(
          req.originalUrl,
          { parentId },
          "Parent folder"
        );
      }

      path = [...parentFolder.path, parentFolder._id];
    }

    const exists = await Folder.findOne({
      name: folderName.trim(),
      parentId,
      isDeleted: false,
      orgId,
    });
    if (exists) {
      throw new ConflictError(
        req.originalUrl,
        { folderName, parentId },
        "A folder with the same name already exists in the specified location"
      );
    }

    const newFolder = await Folder.create({
      name: folderName,
      parentId: parentId ? new Types.ObjectId(parentId) : null,
      path: path,
      orgId,
      createdBy: userObjectId,
      updatedBy: userObjectId,
    });

    const responseData = {
      folderId: newFolder._id,
      folderName: newFolder.name,
      parentId: newFolder.parentId,
      path: newFolder.path,
      orgId: newFolder.orgId,
    };

    logger.warn("Folder created", {
      action: "CREATE_FOLDER",
      requestId: req.id,
      folderId: newFolder._id,
      folderName: newFolder.name,
      parentId: newFolder.parentId,
      orgId: newFolder.orgId.toString(),
      createdBy: req.user?.userId,
    });

    return successResponse(
      201,
      responseData,
      "Folder created Successfully",
      res
    );
  }
  catch (err: any) {
    next(err);
  }
};

const _renameFolder = async (
  req: Request<{ folderId: string | undefined }, unknown, { newName: string }>,
  res: Response,
  next: NextFunction
) => {
  const { folderId } = req.params;
  const { newName } = req.body;
  if (!folderId || !newName || newName.trim().length == 0) {
    throw new BadRequestError(
      req.originalUrl,
      null,
      "Give required values folderId / New Folder Name"
    );
  }
  if (!Types.ObjectId.isValid(folderId)) {
    throw new BadRequestError(
      req.originalUrl,
      { folderId },
      "Give valid resource ID"
    );
  }
  const userObjectId = new Types.ObjectId(req.user?.userId);
  try {
    const oldData = await Folder.findOne({
      _id: folderId
    })
    const updated = await Folder.findByIdAndUpdate(
      folderId,
      { name: newName, updatedBy: userObjectId },
      // { new: true }
    );
    if (!updated) {
      throw new NotFoundError(
        req.originalUrl,
        { folderId },
        "Folder"
      );
    }

    logger.warn("Folder renamed", {
      action: "RENAME_FOLDER",
      requestId: req.id,
      folderId,
      oldName: oldData?.name, // optional if you want to fetch before update
      newName: updated.name,
      updatedBy: req.user?.userId,
    });

    return successResponse(200, { oldName: oldData?.name, ...updated }, "Folder renamed successfully", res);
  }
  catch (err: any) {
    next(err);
  }
};

export const getFolderDetails = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const pfolderId = req.params.folderId;

    if (!pfolderId || typeof pfolderId !== 'string' || !Types.ObjectId.isValid(pfolderId)) {
      throw new BadRequestError(req.originalUrl, { folderId: pfolderId }, "Give valid folderId");
    }

    const folderId = new Types.ObjectId(pfolderId);
    const orgId = new Types.ObjectId(req.user?.orgId);
    const userId = new Types.ObjectId(req.user?.userId);
    const role = req.user?.role;

    const folder = await Folder.findOne({ _id: folderId, isDeleted: false })
      .populate("createdBy", "_id firstName lastName email role orgName")
      .populate("updatedBy", "_id firstName lastName email role orgName");

    if (!folder) {
      throw new NotFoundError(req.originalUrl, { folderId }, "Folder");
    }

    // Super admin sees everything
    if (role === "super-admin") {
      const [childFolders, files] = await Promise.all([
        Folder.find({ parentId: folderId, isDeleted: false })
          .populate("createdBy", "_id firstName lastName email role orgName")
          .populate("updatedBy", "_id firstName lastName email role orgName"),
        File.find({ folderId, isDeleted: false, isLatest: true })
          .populate("createdBy", "_id firstName lastName email role orgName")
          .populate("updatedBy", "_id firstName lastName email role orgName"),
      ]);
      return successResponse(200, { folder, childFolders, files }, "Folder fetched successfully", res);
    }

    // ✅ Check if user has access to THIS folder
    const isOwner = folder.createdBy && folder.createdBy._id.toString() === userId.toString();
    const access = await checkPermission(userId, folderId, "folder", [Permissions.FOLDER_OPEN]);

    if (!access.hasAccess && !isOwner) {
      throw new AuthenticationError(req.originalUrl, { folderId }, "You do not have permission to open this folder");
    }

    // ✅ Fetch ALL child folders and files first (parent access confirmed)
    const [allChildFolders, allChildFiles] = await Promise.all([
      Folder.find({ parentId: folderId, isDeleted: false, orgId })
        .populate("createdBy", "_id firstName lastName email role orgName")
        .populate("updatedBy", "_id firstName lastName email role orgName"),
      File.find({ folderId, isDeleted: false, isLatest: true, orgId })
        .populate("createdBy", "_id firstName lastName email role orgName")
        .populate("updatedBy", "_id firstName lastName email role orgName"),
    ]);

    // ✅ Fetch child-level permissions to check for overrides
    const childFolderIds = allChildFolders.map(f => f._id);
    const childFileIds = allChildFiles.map(f => f._id);

    const [childFolderPerms, childFilePerms] = await Promise.all([
      childFolderIds.length > 0
        ? Permission.find({
          userId,
          resourceId: { $in: childFolderIds },
          resourceType: "folder",
          $or: [{ expireAt: null }, { expireAt: { $gte: new Date() } }],
        }).select("resourceId actions override").lean()
        : [],
      childFileIds.length > 0
        ? Permission.find({
          userId,
          resourceId: { $in: childFileIds },
          resourceType: "file",
          $or: [{ expireAt: null }, { expireAt: { $gte: new Date() } }],
        }).select("resourceId actions override").lean()
        : [],
    ]);

    const childFolderPermMap = new Map(childFolderPerms.map(p => [p.resourceId.toString(), p]));
    const childFilePermMap = new Map(childFilePerms.map(p => [p.resourceId.toString(), p]));

    // ✅ Filter child folders — respect override
    const childFolders = allChildFolders.filter(f => {
      const childPerm = childFolderPermMap.get(f._id.toString());

      // Child has its own permission with override: true → use child's permission only
      if (childPerm && childPerm.override === true) {
        return childPerm.actions.includes(Permissions.FOLDER_OPEN);
      }

      // Child is owner
      if (f.createdBy && f.createdBy._id.toString() === userId.toString()) {
        return true;
      }

      // No override → inherit parent access (parent access already verified above)
      return true;
    });

    // ✅ Filter child files — respect override
    const files = allChildFiles.filter(f => {
      const childPerm = childFilePermMap.get(f._id.toString());

      // Child has its own permission with override: true → use child's permission only
      if (childPerm && childPerm.override === true) {
        return childPerm.actions.includes(Permissions.FILE_VIEW);
      }

      // Child is owner
      if (f.createdBy && f.createdBy._id.toString() === userId.toString()) {
        return true;
      }

      // No override → inherit parent access
      return true;
    });

    return successResponse(200, { folder, childFolders, files }, "Folder fetched successfully", res);

  } catch (err: any) {
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || "Failed to retrieve folder details"
    );
  }
};

const _softDeleteFolder = async (
  req: Request<{ folderId: string }>,
  res: Response,
  next: NextFunction
): Promise<any> => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { folderId } = req.params;
    const userId = req.user?.userId;
    const orgId = new Types.ObjectId(req.user?.orgId);

    if (!userId) {
      throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
    }

    logger.info("route check");

    if (!folderId || !Types.ObjectId.isValid(folderId)) {
      throw new BadRequestError(
        req.originalUrl,
        { folderId },
        "Give valid folderId"
      );
    }

    logger.info("folderId validated");

    const rootFolderId = new Types.ObjectId(folderId);

    const folder = await Folder.findOne({ _id: rootFolderId }).session(session);

    if (!folder) {
      throw new NotFoundError(req.originalUrl, { folderId }, "Folder");
    }

    if (folder.isDeleted) {
      throw new ConflictError(
        req.originalUrl,
        { folderId },
        "Folder already deleted"
      );
    }

    const result = await Folder.aggregate([
      {
        $match: { _id: rootFolderId, isDeleted: false },
      },
      {
        $graphLookup: {
          from: "folders",
          startWith: "$_id",
          connectFromField: "_id",
          connectToField: "parentId",
          as: "children",
          depthField: "depth",
          restrictSearchWithMatch: { isDeleted: false },
        },
      },
    ]).session(session);

    const allFolders: { _id: Types.ObjectId; name: string; parentId: Types.ObjectId | null; createdBy: Types.ObjectId }[] = [
      {
        _id: rootFolderId,
        name: folder.name,
        parentId: folder.parentId ?? null,
        createdBy: folder.createdBy,
      },
      ...result[0].children.map((f: any) => ({
        _id: f._id,
        name: f.name,
        parentId: f.parentId ?? null,
        createdBy: f.createdBy,
      })),
    ];

    const allFolderIds = allFolders.map((f) => f._id);

    const files = await File.find({
      folderId: { $in: allFolderIds },
      isDeleted: false,
    })
      .select("_id name fileSize folderId fileType createdBy")
      .session(session);

    const allFileIds = files.map((f) => f._id);

    const deletedAt = new Date();
    const deletedByRole = req.user?.role === "admin" ? "admin" : "user";
    const deletedBatchId = new Types.ObjectId();

    await Folder.updateMany(
      { _id: { $in: allFolderIds } },
      { $set: { isDeleted: true, updatedBy: userId, deletedBy: userId, deletedAt, deletedByRole, deletedBatchId } },
      { session }
    );

    await File.updateMany(
      { _id: { $in: allFileIds } },
      { $set: { isDeleted: true, updatedBy: userId, deletedBy: userId, deletedAt, deletedByRole, deletedBatchId } },
      { session }
    );

    const totalDeletedSize = files.reduce(
      (sum, file) => sum + (file.fileSize || 0),
      0
    );

    if (folder.parentId && totalDeletedSize > 0) {
      await updateFolderSize(folder.parentId, -totalDeletedSize, session);
    }

    await session.commitTransaction();

    logger.warn("Folder soft deleted (recursive)", {
      action: "SOFT_DELETE_FOLDER",
      requestId: req.id,
      deletedBy: userId,
      rootFolderId: folderId,
      orgId: orgId.toString(),
      foldersDeleted: allFolderIds.length,
      filesDeleted: allFileIds.length,
    });

    return successResponse(200, {
      folders: allFolders.map((f) => ({
        id: f._id,
        name: f.name,
        parentId: f.parentId ? f.parentId : null,
        createdBy: f.createdBy,
      })),
      files: files.map((f) => ({
        id: f._id,
        name: f.name,
        folderId: f.folderId,
        fileSize: f.fileSize,
        fileType: f.fileType,
        createdBy: f.createdBy,
      })),
    }, "Folder deleted successfully", res)
  } catch (err: any) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

// Move folder to another parent folder
const _moveFolder = async (
  req: Request<{ folderId: string }, unknown, { newParentId: string }, { orgId?: string }>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
  next: NextFunction
): Promise<any> => {
  try {
    const { folderId } = req.params;
    const newParentId = req.body?.newParentId ? req.body.newParentId : null;
    const userId = req.user?.userId;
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

    if (!userId) {
      throw new AuthenticationError(
        req.originalUrl,
        null,
        "Unauthorized"
      );
    }

    if (!Types.ObjectId.isValid(folderId)) {
      throw new BadRequestError(
        req.originalUrl,
        { folderId },
        "Folder ID must be a valid ObjectId"
      );
    }

    // Validate new parent if provided
    if (newParentId && !Types.ObjectId.isValid(newParentId)) {
      throw new BadRequestError(
        req.originalUrl,
        { newParentId },
        "Parent folder ID must be a valid ObjectId"
      );
    }

    // Preventing moving folder into itself
    if (folderId === newParentId) {
      throw new BadRequestError(
        req.originalUrl,
        null,
        "A folder cannot be its own parent"
      );
    }

    const folder = await Folder.findOne({
      _id: folderId,
      isDeleted: false,
      orgId
    });

    if (!folder) {
      throw new NotFoundError(
        req.originalUrl,
        { folderId },
        "Folder"
      );
    }

    let newPath: Types.ObjectId[] = [];
    let newParentFolder = null;

    if (newParentId) {
      newParentFolder = await Folder.findOne({
        _id: newParentId,
        isDeleted: false,
        orgId,
      });

      if (!newParentFolder) {
        throw new NotFoundError(
          req.originalUrl,
          { newParentId },
          "Parent folder"
        );
      }

      // Prevent moving folder into its own child folder
      if (
        newParentFolder.path.some(
          (id) => id.toString() === folderId
        )
      ) {
        throw new ConflictError(
          req.originalUrl,
          { folderId, newParentId },
          "This operation would create a circular folder structure"
        );
      }

      if (role !== "super-admin") {
        const permission = await checkPermission(
          new Types.ObjectId(userId),
          new Types.ObjectId(newParentId),
          "folder",
          [Permissions.FOLDER_CREATE]
        );

        if (!permission.hasAccess) {
          throw new AuthorizationError(
            req.originalUrl,
            { newParentId },
            "You do not have permission to move a folder into this location"
          );
        }
      }

      newPath = [...newParentFolder.path, newParentFolder._id];
    }
    const oldParentId = folder.parentId;

    // Update folder
    folder.parentId = newParentId ? new Types.ObjectId(newParentId) : null;
    folder.path = newPath;
    folder.updatedBy = new Types.ObjectId(userId);
    await folder.save();


    // Update paths for all descendants
    await updateDescendantPaths(req.user?.userId!, new Types.ObjectId(folderId), newParentId ? new Types.ObjectId(newParentId) : null, newPath);

    logger.warn("Folder moved", {
      action: "MOVE_FOLDER",
      requestId: req.id,
      folderId,
      oldParentId: folder.parentId,
      newParentId: newParentId ?? null,
      movedBy: userId,
    });

    res.status(200).json({
      success: true,
      message: "Folder moved successfully",
      data: {
        folder,
        oldValues: {
          parentId: oldParentId ? oldParentId.toString() : null,
          name: oldParentId ? "Previous Folder" : "Root"
        },
        newValues: {
          parentId: newParentId ?? null,
          name: newParentFolder?.name || "Root"
        }
      },
      error: null,
    });
  }
  catch (error: any) {
    next(error);
  }
};

const updateDescendantPaths = async (
  userId: Types.ObjectId,
  folderId: Types.ObjectId,
  newFolderId: Types.ObjectId | null,
  newBasePath: Types.ObjectId[]
): Promise<any> => {
  const subfolders = await Folder.find({
    parentId: folderId,
    isDeleted: false,
  });



  for (const subfolder of subfolders) {
    const newPath = [...newBasePath, folderId];
    subfolder.path = newPath;
    subfolder.updatedBy = userId;
    await subfolder.save();

    // Recursively update descendants
    await updateDescendantPaths(userId, subfolder._id, newFolderId, newPath);
  }
};

// Get all folders for the user (root level only)
export const getMoveFileTargetFolders = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const userId = req.user?.userId;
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

    if (!userId) {
      throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
    }

    const baseQuery: any = {
      orgId,
      isDeleted: false,
    };

    /* ============================================================
       🔐 SUPER ADMIN → SEE ALL
    ============================================================ */
    if (role === "super-admin") {
      const folders = await Folder.find(baseQuery)
        .select("_id name parentId path")
        .populate("path", "name")
        .sort({ path: 1, name: 1 })
        .lean();

      const result = folders.map((folder: any) => ({
        _id: folder._id,
        name: folder.name,
        parentId: folder.parentId,
        level: folder.path?.length || 0,
        displayPath: [
          ...(folder.path?.map((p: any) => p.name) || []),
          folder.name,
        ].join(" / "),
      }));

      logger.info("User folders retrieved", {
        action: "GET_USER_FOLDERS",
        requestId: req.id,
        userId,
        role,
        count: folders.length,
      });

      res.status(200).json({
        success: true,
        message: "Move file target folders retrieved successfully",
        data: {
          result,
          count: result.length,
        },
        error: null,
      });
    }

    /* ============================================================
       📁 FETCH ALL FOLDERS IN ORG
    ============================================================ */
    const folders = await Folder.find(baseQuery)
      .select("_id name parentId path createdBy")
      .populate("path", "_id name")
      .lean();

    /* ============================================================
       🔐 FETCH ALL USER PERMISSIONS (NOT FILTERED YET)
    ============================================================ */
    const permissions = await Permission.find({
      userId: new Types.ObjectId(userId),
      resourceType: "folder",
      $or: [{ expireAt: { $gte: new Date() } }, { expireAt: null }],
    }).lean();

    /* ============================================================
       🗂 BUILD PERMISSION MAP
    ============================================================ */
    const permissionMap = new Map<string, any>();

    permissions.forEach((perm) => {
      permissionMap.set(String(perm.resourceId), perm);
    });

    /* ============================================================
       🧠 PERMISSION RESOLUTION (INHERITANCE + OVERRIDE)
    ============================================================ */
    const hasRequiredPermission = (folder: any): boolean => {

      if (folder.createdBy?.toString() === userId.toString()) {
        return true;
      }

      // Build hierarchy chain: ancestors + self
      const hierarchy = [
        ...(folder.path?.map((p: any) => p._id.toString()) || []),
        folder._id.toString(),
      ];

      // Traverse from self upward
      for (let i = hierarchy.length - 1; i >= 0; i--) {
        const folderId = hierarchy[i];
        const perm = permissionMap.get(folderId);

        if (!perm) continue;

        const hasEdit = perm.actions?.includes(Permissions.FOLDER_EDIT);
        const hasOpen = perm.actions?.includes(Permissions.FOLDER_OPEN);

        // If override → stop inheritance here
        if (perm.override === true) {
          return hasEdit && hasOpen;
        }

        // If both permissions found → allow
        if (hasEdit && hasOpen) {
          return true;
        }
      }

      return false;
    };

    /* ============================================================
       ✅ FILTER FOLDERS BASED ON RESOLVED PERMISSION
    ============================================================ */
    const allowedFolders = folders.filter((folder) =>
      hasRequiredPermission(folder)
    );

    /* ============================================================
       🧠 BUILD DISPLAY PATH
    ============================================================ */
    const result = allowedFolders.map((folder: any) => ({
      _id: folder._id,
      name: folder.name,
      parentId: folder.parentId,
      level: folder.path?.length || 0,
      displayPath: [
        ...(folder.path?.map((p: any) => p.name) || []),
        folder.name,
      ].join(" / "),
    }));

    logger.info("User folders retrieved", {
      action: "GET_USER_FOLDERS",
      requestId: req.id,
      userId,
      role,
      count: folders.length,
    });

    res.status(200).json({
      success: true,
      message: "Move file target folders retrieved successfully",
      data: {
        result,
        count: result.length,
      },
      error: null,
    });
  } catch (err: any) {
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || "Failed to retrieve move file target folders"
    );
  }
};

// Delete all the files and folders permanently
const _hardDeleteFolder = async (
  req: Request<{ folderId: string }, unknown, unknown, {}>,
  res: Response<ApiSuccessReturnType | ApiErrorReturnType>,
  next: NextFunction
): Promise<any> => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { folderId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
    }

    logger.info("route check");

    if (!Types.ObjectId.isValid(folderId)) {
      throw new BadRequestError(
        req.originalUrl,
        { folderId },
        "Folder ID must be a valid ObjectId"
      );
    }

    const folder = await Folder.findOne({ _id: folderId }).session(session);

    if (!folder) {
      throw new NotFoundError(req.originalUrl, { folderId }, "Folder");
    }

    // Fetch full details of all folders and files before deleting
    const result = await Folder.aggregate([
      {
        $match: { _id: new Types.ObjectId(folderId) },
      },
      {
        $graphLookup: {
          from: "folders",
          startWith: "$_id",
          connectFromField: "_id",
          connectToField: "parentId",
          as: "children",
          depthField: "depth",
        },
      },
    ]).session(session);

    const allFolders: { _id: Types.ObjectId; name: string; parentId: Types.ObjectId | null; createdBy: Types.ObjectId }[] = [
      {
        _id: folder._id,
        name: folder.name,
        parentId: folder.parentId ?? null,
        createdBy: folder.createdBy,
      },
      ...(result[0]?.children ?? []).map((f: any) => ({
        _id: f._id,
        name: f.name,
        parentId: f.parentId ?? null,
        createdBy: f.createdBy,
      })),
    ];

    const allFolderIds = allFolders.map((f) => f._id);

    const files = await File.find({
      folderId: { $in: allFolderIds },
    })
      .select("_id name fileSize folderId fileType createdBy")
      .session(session);

    const { folders: deletedFolderIds, files: deletedFileIds } = await hardDeleteSubFoldersAndFiles(
      folderId,
      userId.toString(),
      session
    );

    await session.commitTransaction();

    logger.warn("Folder hard deleted recursively", {
      action: "HARD_DELETE_FOLDER",
      requestId: req.id,
      folderId,
      deletedBy: userId,
      deletedFolders: deletedFolderIds.length,
      deletedFiles: deletedFileIds.length,
    });

    return successResponse(200, {
      folders: allFolders.map((f) => ({
        id: f._id,
        name: f.name,
        parentId: f.parentId ? f.parentId : null,
        createdBy: f.createdBy,
      })),
      files: files.map((f) => ({
        id: f._id,
        name: f.name,
        folderId: f.folderId,
        fileSize: f.fileSize,
        fileType: f.fileType,
        createdBy: f.createdBy,
      })),
    }, "Folder(s) permanently deleted", res)
  } catch (error: any) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

const hardDeleteSubFoldersAndFiles = async (
  folderId: string,
  userId: string,
  session: mongoose.ClientSession
): Promise<{ folders: Types.ObjectId[]; files: Types.ObjectId[] }> => {

  let deletedFolders: Types.ObjectId[] = [];
  let deletedFiles: Types.ObjectId[] = [];

  const subfolders = await Folder.find({ parentId: folderId }).session(session);

  for (const subfolder of subfolders) {
    const result = await hardDeleteSubFoldersAndFiles(
      subfolder._id.toString(),
      userId,
      session
    );

    deletedFolders.push(...result.folders);
    deletedFiles.push(...result.files);
  }

  // Deleting all the files in this folder
  const files = await File.find({ folderId }).session(session);

  // 🔹 Calculate total size in this folder
  const totalSize = files.reduce(
    (sum, file) => sum + (file.fileSize || 0),
    0
  );

  // 🔹 Reduce folder size
  if (totalSize > 0) {
    await updateFolderSize(
      new Types.ObjectId(folderId),
      -totalSize,
      session
    );
  }

  for (const file of files) {
    // Only delete the gridFS if exists
    if (file.gridFsId) {
      await deleteFileFromGridFS(file.gridFsId.toString());
    }
    await File.deleteOne({ _id: file._id }).session(session);
    deletedFiles.push(file._id);
  }

  // Delete permissions of the files also
  if (files.length > 0) {
    await Permission.deleteMany({
      resourceId: { $in: files.map(file => file._id) },
      resourceType: 'file'
    }).session(session);
  }

  // Delete respective permissions of the folders
  await Permission.deleteMany({
    resourceId: new Types.ObjectId(folderId),
    resourceType: 'folder',
  }).session(session);

  // // Delete respective permissions of the files
  // await Permission.deleteMany({
  //   resourceId: { $in: files.map((file) => file._id) },
  //   resourceType: "file",
  // }).session(session);

  await Folder.deleteOne({ _id: folderId }).session(session);
  deletedFolders.push(new Types.ObjectId(folderId));

  return {
    folders: deletedFolders,
    files: deletedFiles,
  };
};

export const getFolderAndFileCounts = async (req: Request<{ orgId: string }>, res: Response, next: NextFunction) => {
  const { orgId } = req.params
  if (!orgId) {
    throw new BadRequestError(
      req.originalUrl,
      { orgId },
      "Org ID is not in the params"
    );
  }
  if (orgId && !Types.ObjectId.isValid(orgId)) {
    throw new BadRequestError(
      req.originalUrl,
      { orgId },
      "Org ID must be a valid ObjectId"
    );
  }
  if (!req.user?.userId) {
    throw new AuthenticationError(
      req.originalUrl,
      null,
      "Unauthorized"
    );
  }
  try {
    const org = await Organisation.findById(orgId)
    if (!org) {
      throw new NotFoundError(req.originalUrl, "Organisation is not found")
    }
    const folderCounts = await Folder.countDocuments({ orgId })
    const fileCounts = await File.countDocuments({ orgId })

    return successResponse(200, { folderCounts, fileCounts }, "Fetched Successfuly", res)

  }
  catch (err: any) {
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || "Failed to retrieve folder and file counts"
    );
  }


}

export const getMoveTargetFolders = async (
  req: Request<{ folderId: string }>,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const { folderId } = req.params;
    const userId = req.user?.userId;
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

    if (!userId || !Types.ObjectId.isValid(folderId)) {
      throw new BadRequestError(
        req.originalUrl,
        { folderId },
        "Give valid folderId"
      );
    }

    /* ============================================================
       1️⃣ FETCH FOLDER BEING MOVED
    ============================================================ */
    const folderToMove = await Folder.findOne({
      _id: folderId,
      orgId,
      isDeleted: false,
    }).lean();

    if (!folderToMove) {
      throw new NotFoundError(
        req.originalUrl,
        { folderId },
        "Folder"
      );
    }

    /* ============================================================
       2️⃣ BASE QUERY → EXCLUDE SELF + DESCENDANTS
    ============================================================ */
    const baseQuery: any = {
      orgId,
      isDeleted: false,
      _id: { $ne: folderToMove._id },
      path: { $nin: [folderToMove._id] }, // exclude descendants
    };

    /* ============================================================
       🔐 SUPER ADMIN → SEE ALL VALID FOLDERS
    ============================================================ */
    if (role === "super-admin") {
      const folders = await Folder.find(baseQuery)
        .select("_id name parentId path")
        .populate("path", "_id name")
        .sort({ path: 1, name: 1 })
        .lean();

      const result = folders.map((folder: any) => ({
        _id: folder._id,
        name: folder.name,
        parentId: folder.parentId,
        level: folder.path?.length || 0,
        displayPath: [
          ...(folder.path?.map((p: any) => p.name) || []),
          folder.name,
        ].join(" / "),
      }));

      return successResponse(
        200,
        { result },
        "Folder breadcrumbs retrieved successfully",
        res
      );
    }

    /* ============================================================
       3️⃣ FETCH ALL FOLDERS (CANDIDATES)
    ============================================================ */
    const folders = await Folder.find(baseQuery)
      .select("_id name parentId path createdBy")
      .populate("path", "_id name")
      .lean();

    /* ============================================================
       4️⃣ FETCH USER PERMISSIONS (VALID ONLY)
    ============================================================ */
    const permissions = await Permission.find({
      userId: new Types.ObjectId(userId),
      resourceType: "folder",
      $or: [
        { expireAt: null },
        { expireAt: { $gte: new Date() } }
      ]
    }).lean();

    /* ============================================================
       5️⃣ BUILD PERMISSION MAP
    ============================================================ */
    const permissionMap = new Map<string, any>();

    permissions.forEach((perm) => {
      permissionMap.set(String(perm.resourceId), perm);
    });

    /* ============================================================
       6️⃣ PERMISSION RESOLUTION (INHERITANCE + OVERRIDE)
    ============================================================ */
    const hasRequiredPermission = (folder: any): boolean => {

      if (folder.createdBy?.toString() === userId.toString()) {
        return true;
      }
      const hierarchy = [
        ...(folder.path?.map((p: any) => p._id.toString()) || []),
        folder._id.toString(),
      ];

      // Traverse from self upward
      for (let i = hierarchy.length - 1; i >= 0; i--) {
        const currentId = hierarchy[i];
        const perm = permissionMap.get(currentId);

        if (!perm) continue;

        const hasEdit = perm.actions?.includes(Permissions.FOLDER_EDIT);
        const hasOpen = perm.actions?.includes(Permissions.FOLDER_OPEN);

        // If override → stop inheritance
        if (perm.override === true) {
          return hasEdit && hasOpen;
        }

        // If both present → allow
        if (hasEdit && hasOpen) {
          return true;
        }
      }

      return false;
    };

    /* ============================================================
       7️⃣ FILTER ALLOWED FOLDERS
    ============================================================ */
    const allowedFolders = folders.filter((folder) =>
      hasRequiredPermission(folder)
    );

    /* ============================================================
       8️⃣ BUILD DISPLAY PATH
    ============================================================ */
    const result = allowedFolders.map((folder: any) => ({
      _id: folder._id,
      name: folder.name,
      parentId: folder.parentId,
      level: folder.path?.length || 0,
      displayPath: [
        ...(folder.path?.map((p: any) => p.name) || []),
        folder.name,
      ].join(" / "),
    }));

    logger.info("Move target folders retrieved", {
      action: "GET_MOVE_TARGET_FOLDERS",
      requestId: req.id,
      folderId,
      userId,
      role,
      folderCount: result.length,
    });

    return successResponse(
      200,
      { result },
      "Folder breadcrumbs retrieved successfully",
      res
    );
  } catch (err: any) {
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || "Failed to retrieve target folder"
    );
  }
};

export const getSharedResourcesWithMe = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const userId = new Types.ObjectId(req.user?.userId);
    const orgId = new Types.ObjectId(req.user?.orgId);

    if (!userId) {
      throw new AuthenticationError(
        req.originalUrl,
        null,
        'Unauthorized'
      );
    }

    // 1️⃣ FETCH VALID PERMISSIONS (non-expired)
    const permissions = await Permission.find({
      userId,
      isInherited: false, // 🔑 KEY FIX
      actions: { $in: ['FILE_VIEW', 'FOLDER_VIEW'] },
      $or: [{ expireAt: null }, { expireAt: { $gte: new Date() } }],
    })
      .populate('grantedBy', '_id firstName lastName email role orgName')
      .select('_id resourceId resourceType actions expireAt override grantedAt grantedBy')
      .lean();

    if (!permissions || permissions.length === 0) {
      return successResponse(
        200,
        {
          folders: [],
          files: [],
        },
        'No shared resources found',
        res
      );
    }

    const uniquePermissions = Array.from(
      new Map(permissions.map(p => [p.resourceId.toString(), p])).values()
    );

    // 2️⃣ SEPARATE BY TYPE
    const folderPermissions = uniquePermissions.filter((p) => p.resourceType === 'folder');
    const filePermissions = uniquePermissions.filter((p) => p.resourceType === 'file');

    const folderIds = folderPermissions.map((p) => p.resourceId);
    const fileIds = filePermissions.map((p) => p.resourceId);

    // 3️⃣ FETCH RESOURCES IN PARALLEL
    const [folders, files] = await Promise.all([
      folderIds.length > 0
        ? Folder.find({
          _id: { $in: folderIds },
          isDeleted: false,
        })
          .populate('createdBy', '_id firstName lastName email role orgName')
          .populate('updatedBy', '_id firstName lastName email role orgName')
          .select('_id name size createdAt createdBy updatedBy updatedAt')
          .lean()
        : [],
      fileIds.length > 0
        ? File.find({
          _id: { $in: fileIds },
          isDeleted: false,
          isLatest: true,
        })
          .populate('createdBy', '_id firstName lastName email role orgName')
          .populate('updatedBy', '_id firstName lastName email role orgName')
          .select(
            '_id name fileSize fileType uploadedDate metadata createdBy updatedBy'
          )
          .lean()
        : [],
    ]);

    // 4️⃣ BUILD LOOKUP MAPS
    const folderMap = new Map(
      folders.map((f) => [f._id.toString(), f])
    );
    const fileMap = new Map(
      files.map((f) => [f._id.toString(), f])
    );

    // 5️⃣ BUILD RESPONSE WITH PERMISSIONS AND SHARED BY INFO
    const folderResponses = folderPermissions
      .map((perm) => {
        const folder = folderMap.get(perm.resourceId.toString());
        if (!folder) return null;

        return {
          _id: folder._id,
          name: folder.name,
          createdAt: folder.createdAt,
          createdBy: folder.createdBy,
          updatedBy: folder.updatedBy,
          updatedAt: folder.updatedAt,
          path: folder.path,
          size: folder.size || 0,
          sharedBy: perm.grantedBy, // Who shared this with the user
          sharedAt: perm.grantedAt, // When it was shared
          expiredAt: perm.expireAt,
          permissions: {
            canView: perm.actions.includes('FOLDER_VIEW'),
            canEdit: perm.actions.includes('FOLDER_EDIT'),
            canDelete: perm.actions.includes('FOLDER_DELETE') || perm.actions.includes('FOLDER_SOFT_DELETE'),
            canManage: perm.actions.includes('FOLDER_MANAGE_PERMISSIONS'),
            canMove: perm.actions.includes('FOLDER_MOVE'),
            canDownload: perm.actions.includes('FOLDER_DOWNLOAD'),
          },
        };
      })
      .filter((f) => f !== null)
      .sort((a, b) => new Date(b.sharedAt).getTime() - new Date(a.sharedAt).getTime());

    const fileResponses = filePermissions
      .map((perm) => {
        const file = fileMap.get(perm.resourceId.toString());
        if (!file) return null;

        return {
          _id: file._id,
          name: file.name,
          fileType: file.fileType,
          fileSize: file.fileSize,
          uploadedDate: file.uploadedDate,
          metadata: file.metadata,
          createdBy: file.createdBy,
          updatedBy: file.updatedBy,
          updatedAt: file.updatedAt,
          sharedBy: perm.grantedBy, // Who shared this with the user
          sharedAt: perm.grantedAt, // When it was shared
          mimeType: file.mimeType,
          expiredAt: perm.expireAt,
          permissions: {
            canView: perm.actions.includes('FILE_VIEW'),
            canEdit: perm.actions.includes('FILE_EDIT'),
            canDelete: perm.actions.includes('FILE_DELETE') || perm.actions.includes('FILE_SOFT_DELETE'),
            canShare: perm.actions.includes('FILE_SHARE'),
            canManage: perm.actions.includes('FILE_MANAGE_PERMISSIONS'),
            canMove: perm.actions.includes('FILE_MOVE'),
            canDownload: perm.actions.includes('FILE_DOWNLOAD'),
          },
        };
      })
      .filter((f) => f !== null)
      .sort((a, b) => new Date(b!.sharedAt).getTime() - new Date(a!.sharedAt).getTime());

    // 6️⃣ LOG & RESPOND
    logger.info('Shared resources fetched', {
      action: 'GET_SHARED_RESOURCES_WITH_ME',
      requestId: req.id,
      userId: req.user?.userId,
      folderCount: folderResponses.length,
      fileCount: fileResponses.length,
    });

    return successResponse(
      200,
      {
        folders: folderResponses,
        files: fileResponses,
      },
      'Shared resources retrieved successfully',
      res
    );
  } catch (err: any) {
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || "Failed to retrieve shared resources"
    );
  }
};

/**
 * ✅ GET /shared-with-me/folder/:folderId
 * 
 * Returns contents (child folders & files) of a specific shared folder.
 * 
 * IMPORTANT LOGIC:
 * - If child has override: true, use child's permission
 * - If child has override: false, use parent's permission
 * - If no permission exists, don't show resource
 * 
 * Response includes:
 * - Child resources with proper permissions
 * - Who shared it (grantedBy)
 * - When it was shared (sharedAt)
*/

const resolveFolderPermission = async (
  startFolderId: Types.ObjectId,
  userId: Types.ObjectId
) => {
  let currentFolderId: Types.ObjectId | null = startFolderId;

  while (currentFolderId) {
    const permission = await Permission.findOne({
      userId,
      resourceId: currentFolderId,
      resourceType: 'folder',
      $or: [{ expireAt: null }, { expireAt: { $gte: new Date() } }],
    })
      .populate('grantedBy', '_id firstName lastName email')
      .lean();

    if (permission) return permission;

    const folder = await Folder.findById(currentFolderId)
      .select('parentId')
      .lean() as { parentId: Types.ObjectId | null } | null;

    currentFolderId = folder?.parentId || null;
  }

  return null;
};

export const getSharedFolderContents = async (
  req: Request<{ folderId: string }>,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const userId = new Types.ObjectId(req.user?.userId);
    const orgId = new Types.ObjectId(req.user?.orgId);
    const folderId = req.params.folderId;

    // 🔐 VALIDATE INPUT
    if (!userId) {
      throw new AuthenticationError(
        req.originalUrl,
        null,
        'Unauthorized'
      );
    }

    if (!Types.ObjectId.isValid(folderId)) {
      throw new AuthenticationError(
        req.originalUrl,
        { folderId },
        'Invalid folder ID'
      );
    }

    // 🔐 CHECK PERMISSION ON THE PARENT FOLDER
    const folderPermission = await resolveFolderPermission(
      new Types.ObjectId(folderId),
      userId
    );

    if (!folderPermission || !folderPermission.actions.includes('FOLDER_VIEW') || !folderPermission.actions.includes('FOLDER_OPEN')) {
      throw new AuthenticationError(
        req.originalUrl,
        { folderId },
        'You do not have permission to view this folder'
      );
    }

    // ✅ CHECK IF FOLDER EXISTS & IS NOT DELETED
    const folder = await Folder.findOne({
      _id: new Types.ObjectId(folderId),
      isDeleted: false,
    })
      .select('_id name parentId')
      .lean();

    if (!folder) {
      throw new AuthenticationError(
        req.originalUrl,
        { folderId },
        'Folder not found'
      );
    }

    // 2️⃣ FETCH CHILD FOLDERS & FILES
    const [childFolders, childFiles] = await Promise.all([
      Folder.find({
        parentId: new Types.ObjectId(folderId),
        isDeleted: false,
      })
        .populate('createdBy', '_id firstName lastName email role orgName')
        .populate('updatedBy', '_id firstName lastName email role orgName')
        .select('_id name size createdAt createdBy updatedBy')
        .lean(),
      File.find({
        folderId: new Types.ObjectId(folderId),
        isDeleted: false,
        isLatest: true,
      })
        .populate('createdBy', '_id firstName lastName email role orgName')
        .populate('updatedBy', '_id firstName lastName email role orgName')
        .select(
          '_id name fileSize fileType uploadedDate metadata createdBy updatedBy mimeType'
        )
        .lean(),
    ]);

    // 3️⃣ FETCH PERMISSIONS FOR CHILD RESOURCES
    const childFolderIds = childFolders.map((f) => f._id);
    const childFileIds = childFiles.map((f) => f._id);

    const [folderPerms, filePerms] = await Promise.all([
      childFolderIds.length > 0
        ? Permission.find({
          userId,
          resourceId: { $in: childFolderIds },
          resourceType: 'folder',
          $or: [
            { expireAt: null },
            { expireAt: { $gte: new Date() } },
          ],
        })
          .populate('grantedBy', '_id firstName lastName email')
          .select('resourceId actions override grantedAt grantedBy expireAt')
          .lean()
        : [],
      childFileIds.length > 0
        ? Permission.find({
          userId,
          resourceId: { $in: childFileIds },
          resourceType: 'file',
          $or: [
            { expireAt: null },
            { expireAt: { $gte: new Date() } },
          ],
        })
          .populate('grantedBy', '_id firstName lastName email')
          .select('resourceId actions override grantedAt grantedBy expireAt')
          .lean()
        : [],
    ]);

    const folderPermMap = new Map(folderPerms.map(p => [p.resourceId.toString(), p]));
    const filePermMap = new Map(filePerms.map(p => [p.resourceId.toString(), p]));

    const resolveFolderPerm = (childPerm?: any) => {
      if (childPerm && childPerm.override) {
        return {
          canView: childPerm.actions.includes('FOLDER_VIEW'),
          canEdit: childPerm.actions.includes('FOLDER_EDIT'),
          canDelete: childPerm.actions.includes('FOLDER_DELETE') || childPerm.actions.includes('FOLDER_SOFT_DELETE'),
          canManage: childPerm.actions.includes('FOLDER_MANAGE_PERMISSIONS'),
          canMove: childPerm.actions.includes('FOLDER_MOVE'),
          canDownload: childPerm.actions.includes('FOLDER_DOWNLOAD'), // Assuming view allows download
          inherited: false,
          grantedBy: childPerm.grantedBy,
          grantedAt: childPerm.grantedAt,
          expiresAt: childPerm.expireAt,
        };
      }

      return {
        canView: folderPermission.actions.includes('FOLDER_VIEW'),
        canEdit: folderPermission.actions.includes('FOLDER_EDIT'),
        canDelete: folderPermission.actions.includes('FOLDER_DELETE') || folderPermission.actions.includes('FOLDER_SOFT_DELETE'),
        canManage: folderPermission.actions.includes('FOLDER_MANAGE_PERMISSIONS'),
        canMove: folderPermission.actions.includes('FOLDER_MOVE'),
        canDownload: folderPermission.actions.includes('FOLDER_DOWNLOAD'), // Assuming view allows download
        inherited: true,
        grantedBy: folderPermission.grantedBy,
        grantedAt: folderPermission.grantedAt,
        expiresAt: folderPermission.expireAt,
      };
    };

    // 4️⃣ BUILD PERMISSION MAPS - HANDLING OVERRIDE LOGIC
    const resolveFilePerm = (childPerm?: any) => {
      if (childPerm && childPerm.override) {
        return {
          canView: childPerm.actions.includes('FILE_VIEW'),
          canEdit: childPerm.actions.includes('FILE_EDIT'),
          canDelete: childPerm.actions.includes('FILE_DELETE') || childPerm.actions.includes('FILE_SOFT_DELETE'),
          canShare: childPerm.actions.includes('FILE_SHARE'),
          canManage: childPerm.actions.includes('FILE_MANAGE_PERMISSIONS'),
          canMove: childPerm.actions.includes('FILE_MOVE'),
          canDownload: childPerm.actions.includes('FILE_DOWNLOAD'), // Assuming view allows download
          inherited: false,
          grantedBy: childPerm.grantedBy,
          grantedAt: childPerm.grantedAt,
          expiresAt: childPerm.expireAt,
        };
      }

      return {
        canView: folderPermission.actions.includes('FILE_VIEW'),
        canEdit: folderPermission.actions.includes('FILE_EDIT'),
        canDelete: folderPermission.actions.includes('FILE_DELETE') || folderPermission.actions.includes('FILE_SOFT_DELETE'),
        canShare: folderPermission.actions.includes('FILE_SHARE'),
        canManage: folderPermission.actions.includes('FILE_MANAGE_PERMISSIONS'),
        canMove: folderPermission.actions.includes('FILE_MOVE'),
        canDownload: folderPermission.actions.includes('FILE_DOWNLOAD'), // Assuming view allows download
        inherited: true,
        grantedBy: folderPermission.grantedBy,
        grantedAt: folderPermission.grantedAt,
        expiresAt: folderPermission.expireAt,
      };
    };


    const folderResponses = childFolders
      .map((f) => {
        const effectivePerm = resolveFolderPerm(folderPermMap.get(f._id.toString()));
        if (!effectivePerm.canView) return null;

        return {
          _id: f._id,
          name: f.name,
          createdAt: f.createdAt,
          createdBy: f.createdBy,
          updatedBy: f.updatedBy,
          updatedAt: f.updatedAt,
          size: f.size || 0,
          sharedBy: effectivePerm.grantedBy,
          sharedAt: effectivePerm.grantedAt,
          inherited: effectivePerm.inherited,
          expiredAt: effectivePerm.expiresAt,
          permissions: {
            canView: effectivePerm.canView,
            canEdit: effectivePerm.canEdit,
            canDelete: effectivePerm.canDelete,
            canManage: effectivePerm.canManage,
            canMove: effectivePerm.canMove,
            canDownload: effectivePerm.canDownload, // Assuming view permission allows download
          },
        };
      })
      .filter(Boolean)
      .sort((a, b) => a!.name.localeCompare(b!.name));

    // 📄 BUILD FILE RESPONSE
    const fileResponses = childFiles
      .map((f) => {
        const effectivePerm = resolveFilePerm(filePermMap.get(f._id.toString()));
        if (!effectivePerm.canView) return null;

        return {
          _id: f._id,
          name: f.name,
          fileType: f.fileType,
          fileSize: f.fileSize,
          uploadedDate: f.uploadedDate,
          metadata: f.metadata,
          createdBy: f.createdBy,
          updatedBy: f.updatedBy,
          updatedAt: f.updatedAt,
          mimeType: f.mimeType,
          sharedBy: effectivePerm.grantedBy,
          sharedAt: effectivePerm.grantedAt,
          inherited: effectivePerm.inherited,
          expiredAt: effectivePerm.expiresAt,
          permissions: {
            canView: effectivePerm.canView,
            canEdit: effectivePerm.canEdit,
            canDelete: effectivePerm.canDelete,
            canShare: effectivePerm.canShare,
            canManage: effectivePerm.canManage,
            canMove: effectivePerm.canMove,
            canDownload: effectivePerm.canDownload, // Assuming view permission allows download
          },
        };
      })
      .filter(Boolean)
      .sort((a, b) => a!.name.localeCompare(b!.name));

    logger.info('Shared folder contents fetched', {
      action: 'GET_SHARED_FOLDER_CONTENTS',
      requestId: req.id,
      folderId,
      userId: req.user?.userId,
      childFolderCount: folderResponses.length,
      childFileCount: fileResponses.length,
    });

    return successResponse(
      200,
      { folderId, folders: folderResponses, files: fileResponses },
      'Folder contents retrieved successfully',
      res
    );
  } catch (err: any) {
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || "Failed to retrieve shared folder contents"
    );
  }
};

export const getRecentSharedResourcesForDashboard = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const userId = new Types.ObjectId(req.user?.userId);
    const orgId = new Types.ObjectId(req.user?.orgId);

    if (!userId) {
      throw new AuthenticationError(
        req.originalUrl,
        null,
        'Unauthorized'
      );
    }

    // 🔥 1️⃣ Fetch ONLY latest 3 permissions
    const permissions = await Permission.find({
      userId,
      isInherited: false,
      actions: { $in: ['FILE_VIEW', 'FOLDER_VIEW'] },
      $or: [{ expireAt: null }, { expireAt: { $gte: new Date() } }],
    })
      .sort({ grantedAt: -1 }) // ✅ Latest first
      .limit(3)                // ✅ Only 3
      .populate('grantedBy', '_id firstName lastName email')
      .select('resourceId resourceType grantedAt expireAt grantedBy')
      .lean();

    if (!permissions || permissions.length === 0) {
      console.log('No recent shared resources found for user', { userId: userId.toString() });
      return successResponse(
        200,
        { items: [] },
        'No recent shared resources found',
        res
      );
    }

    // 🔥 2️⃣ Separate IDs
    const folderIds = permissions
      .filter(p => p.resourceType === 'folder')
      .map(p => p.resourceId);

    const fileIds = permissions
      .filter(p => p.resourceType === 'file')
      .map(p => p.resourceId);

    // 🔥 3️⃣ Fetch only required minimal fields
    const [folders, files] = await Promise.all([
      folderIds.length > 0
        ? Folder.find({
          _id: { $in: folderIds },
          isDeleted: false,
        })
          .select('_id name')
          .lean()
        : [],
      fileIds.length > 0
        ? File.find({
          _id: { $in: fileIds },
          isDeleted: false,
          isLatest: true,
        })
          .select('_id name fileType fileSize')
          .lean()
        : [],
    ]);

    const folderMap = new Map(
      folders.map(f => [f._id.toString(), f])
    );

    const fileMap = new Map(
      files.map(f => [f._id.toString(), f])
    );

    // 🔥 4️⃣ Build mixed response (keep original order)
    const mixedItems = permissions
      .map((perm) => {
        if (perm.resourceType === 'folder') {
          const folder = folderMap.get(perm.resourceId.toString());
          if (!folder) return null;

          return {
            _id: folder._id,
            name: folder.name,
            type: 'folder',
            sharedBy: perm.grantedBy,
            sharedAt: perm.grantedAt,
            expiredAt: perm.expireAt,
          };
        }

        if (perm.resourceType === 'file') {
          const file = fileMap.get(perm.resourceId.toString());
          if (!file) return null;

          return {
            _id: file._id,
            name: file.name,
            type: 'file',
            fileType: file.fileType,
            fileSize: file.fileSize,
            sharedBy: perm.grantedBy,
            sharedAt: perm.grantedAt,
            expiredAt: perm.expireAt,
          };
        }

        return null;
      })
      .filter(Boolean);

    logger.info('Recent shared resources fetched for dashboard', {
      action: 'GET_RECENT_SHARED_DASHBOARD',
      requestId: req.id,
      userId: req.user?.userId,
      itemCount: mixedItems.length,
    });

    return successResponse(
      200,
      { items: mixedItems },
      'Recent shared resources retrieved successfully',
      res
    );

  } catch (err: any) {
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || "Failed to retrieve recent shared resources for dashboard"
    );
  }
};

export const downloadFolderController = async (
  req: Request<{ folderId: string }>,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const { folderId } = req.params;
    const userId = req.user?.userId;

    if (!userId) {
      throw new AuthenticationError(req.originalUrl, null, 'Unauthorized');
    }

    const folder = await Folder.findById(folderId);
    if (!folder || folder.isDeleted) {
      throw new NotFoundError(req.originalUrl, { folderId }, 'Folder');
    }

    res.setHeader('Content-Type', 'application/zip');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename*=UTF-8''${encodeURIComponent(folder.name)}.zip`
    );

    const archive = archiver('zip', { zlib: { level: 9 } });

    archive.on('error', (err) => { throw err; });
    archive.pipe(res);

    const bucket = getGridFsBucket();

    // Recursive: add all files and subfolders to zip
    const addFolderToArchive = async (
      currentFolderId: Types.ObjectId,
      parentPath: string
    ) => {
      const files = await File.find({ folderId: currentFolderId, isDeleted: false });

      for (const file of files) {
        // Template DOCX — substitute before zipping
        if (file.isTemplate && file.fileType === 'docx') {
          try {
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

            // Convert buffer to readable stream for archiver
            const readable = Readable.from(substitutedBuffer);
            archive.append(readable, {
              name: `${parentPath}/${file.metadata.originalName}`,
            });

            logger.info('Template substitution in zip successful', {
              fileId: file._id,
            });
            continue;
          } catch (templateErr: any) {
            logger.warn('Template substitution failed in zip, adding raw file', {
              fileId: file._id,
              error: templateErr.message,
            });
          }
        }

        // Non-template or fallback — stream raw
        const downloadStream = bucket.openDownloadStream(
          new Types.ObjectId(file.gridFsId)
        );

        archive.append(downloadStream, {
          name: `${parentPath}/${file.metadata.originalName}`,
        });
      }

      const subFolders = await Folder.find({
        parentId: currentFolderId,
        isDeleted: false,
      });

      for (const subFolder of subFolders) {
        await addFolderToArchive(subFolder._id, `${parentPath}/${subFolder.name}`);
      }
    };

    await addFolderToArchive(folder._id, folder.name);
    await archive.finalize();
  } catch (error) {
    next(error);
  }
};

export const getMyResources = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<any> => {
  try {
    const userId = new Types.ObjectId(req.user?.userId);
    const role = req.user?.role;

    if (!userId) {
      throw new AuthenticationError(req.originalUrl, null, 'Unauthorized');
    }

    // ─── Resolve orgId ────────────────────────────────────────────────────────
    let orgId: Types.ObjectId | null = null;

    if (role === "super-admin") {
      const queryOrgId = req.query.orgId as string | undefined;
      if (queryOrgId) {
        if (!Types.ObjectId.isValid(queryOrgId)) {
          throw new BadRequestError(
            req.originalUrl,
            { orgId: queryOrgId },
            "Invalid organisation id"
          );
        }
        orgId = new Types.ObjectId(queryOrgId);
      }
      // orgId stays null → "All Organisations" mode
    } else {
      if (!req.user?.orgId || !Types.ObjectId.isValid(req.user.orgId)) {
        throw new BadRequestError(
          req.originalUrl,
          { orgId: req.user?.orgId },
          "Invalid organisation id"
        );
      }
      orgId = new Types.ObjectId(req.user.orgId);
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CASE 1 — Super-admin, "All Organisations" (orgId is null)
    // Return ALL top-level folders and root-level files across every org.
    // ══════════════════════════════════════════════════════════════════════════
    if (role === "super-admin" && orgId === null) {

      // Find every root folder across all orgs (parentId = null)
      const allRootFolders = await Folder.find({
        parentId: null,
        isDeleted: false,
      })
        .select('_id orgId')
        .lean();

      const allRootIds = allRootFolders.map(f => f._id);

      // All top-level folders = direct children of any root folder
      const allTopLevelFolders = await Folder.find({
        parentId: { $in: allRootIds },
        isDeleted: false,
      })
        .select('_id name size createdAt updatedAt parentId path orgId')
        .sort({ createdAt: -1 })
        .lean();

      // All root-level files = files sitting directly in any root folder
      const allRootFiles = await File.find({
        folderId: { $in: allRootIds },
        isDeleted: false,
        isLatest: true,
      })
        .select('_id name fileSize fileType mimeType uploadedDate metadata folderId orgId')
        .sort({ uploadedDate: -1 })
        .lean();

      return successResponse(
        200,
        { folders: allTopLevelFolders, files: allRootFiles },
        'My resources retrieved successfully',
        res
      );
    }

    // ══════════════════════════════════════════════════════════════════════════
    // CASE 2 — Super-admin with a specific org  OR  regular user
    // ══════════════════════════════════════════════════════════════════════════

    let rootFolderIds: Types.ObjectId[] = [];

    if (role === "super-admin" && orgId) {
      // Super-admin scoped to one org: find ALL root folders in that org
      const orgRootFolders = await Folder.find({
        parentId: null,
        isDeleted: false,
        orgId,
      })
        .select('_id')
        .lean();

      rootFolderIds = orgRootFolders.map(f => f._id as Types.ObjectId);

    } else {
      // Regular user: find their root folder by orgId only (NOT createdBy)
      // Root folders are system-created so createdBy won't match the user
      const rootFolder = await Folder.findOne({
        parentId: null,
        isDeleted: false,
        orgId,
      })
        .select('_id')
        .lean();

      if (rootFolder) {
        rootFolderIds = [rootFolder._id as Types.ObjectId];
      }
    }

    if (rootFolderIds.length === 0) {
      return successResponse(
        200,
        { folders: [], files: [] },
        'My resources retrieved successfully',
        res
      );
    }

    // For regular users, scope folders/files to only those created by them
    const ownerFilter = role === "super-admin" ? {} : { createdBy: userId };

    const topLevelFolders = await Folder.find({
      parentId: { $in: rootFolderIds },
      isDeleted: false,
      ...ownerFilter,   // ← apply ownership filter HERE, not on root lookup
    })
      .select('_id name size createdAt updatedAt parentId path orgId')
      .sort({ createdAt: -1 })
      .lean();

    const rootFiles = await File.find({
      folderId: { $in: rootFolderIds },
      isDeleted: false,
      isLatest: true,
      ...ownerFilter,   // ← apply ownership filter HERE too
    })
      .select('_id name fileSize fileType mimeType uploadedDate metadata folderId orgId')
      .sort({ uploadedDate: -1 })
      .lean();

    return successResponse(
      200,
      { folders: topLevelFolders, files: rootFiles },
      'My resources retrieved successfully',
      res
    );

  } catch (err: any) {
    throw new InternalServerError(
      req.originalUrl,
      err,
      err.message || 'Failed to retrieve my resources'
    );
  }
};


// Public controllers

export const createFolder = withAudit(
  AuditAction.FOLDER_CREATE,
  async (req, responseData) => {
    return {
      resourceId: responseData?.folderId,
      resourceName: responseData?.folderName,
      details: {
        oldValues: null,
        newValues: {
          parentId: responseData?.parentId,
        },
        metadata: {
          path: responseData?.path,
          resourceType: ResourceType.FOLDER,
          createdBy: req.user?.name,
          role: req.user?.role
        },
        affectedCount: 1
      }
    }
  }
)(_createFolder as any)

export const renameFolder = withAudit(
  AuditAction.FOLDER_RENAME,
  async (req, responseData) => {
    return {
      resourceId: (req.params.folderId || '') as string,
      resourceName: req.body.newName,
      details: {
        oldValues: { name: responseData?.oldName },
        newValues: { name: req.body.newName },
        metadata: {
          resourceType: ResourceType.FOLDER,
          updatedBy: req.user?.name,
          role: req.user?.role
        },
        affectedCount: 1
      }
    }
  }
)(_renameFolder as any)

export const moveFolder = withAudit(
  AuditAction.FOLDER_MOVE,
  async (req, responseData) => {
    return {
      resourceId: (req.params as any).folderId || undefined,
      details: {
        oldValues: responseData.oldValues,
        newValues: responseData.newValues,
        metadata: {
          movedBy: req.user?.name,
          role: req.user?.role,
          resourceType: ResourceType.FOLDER
        },
        affectedCount: 1
      }
    }
  }
)(_moveFolder as any)

export const softDeleteFolder = withAudit(
  AuditAction.FOLDER_DELETE,
  async (req, responseData) => {
    const folders = responseData?.folders ?? [];
    const files = responseData?.files ?? [];
    let bulkOperations: any[] = [];

    if (folders.length === 1 && files.length === 0) {
      return {
        resourceId: folders[0].id,
        resourceName: folders[0].name,
        details: {
          oldValues: {
            ...folders[0]
          },
          newValues: null,
          metadata: {
            resourceType: ResourceType.FOLDER,
            role: req.user?.role
          },
          affectedCount: 1
        }
      }
    }

    if (folders.length > 0) {
      bulkOperations = folders.map((folder: any) => ({
        resourceId: folder.id,
        resourceName: folder.name,
        details: {
          oldValues: {
            ...folder
          },
          newValues: null,
          metadata: {
            resourceType: ResourceType.FOLDER,
            role: req.user?.role
          },
          affectedCount: 1
        }
      }))
    }

    if (files.length > 0) {
      files.forEach((file: any) => {
        bulkOperations.push({
          resourceId: file.id,
          resourceName: file.name,
          details: {
            oldValues: {
              ...file
            },
            newValues: null,
            metadata: {
              resourceType: ResourceType.FILE,
              role: req.user?.role,
            },
            affectedCount: 1
          }
        })
      })
    }

    return {
      bulkOperations
    }
  }
)(_softDeleteFolder as any);

export const hardDeleteFolder = withAudit(
  AuditAction.FOLDER_HARD_DELETE,
  async (req, responseData) => {
    const folders = responseData?.folders ?? [];
    const files = responseData?.files ?? [];
    let bulkOperations: any[] = [];

    if (folders.length === 1 && files.length === 0) {
      return {
        resourceId: folders[0].id,
        resourceName: folders[0].name,
        details: {
          oldValues: {
            ...folders[0]
          },
          newValues: null,
          metadata: {
            resourceType: ResourceType.FOLDER,
            role: req.user?.role
          },
          affectedCount: 1
        }
      }
    }

    if (folders.length > 0) {
      bulkOperations = folders.map((folder: any) => ({
        resourceId: folder.id,
        resourceName: folder.name,
        details: {
          oldValues: {
            ...folder
          },
          newValues: null,
          metadata: {
            resourceType: ResourceType.FOLDER,
            role: req.user?.role
          },
          affectedCount: 1
        }
      }))
    }

    if (files.length > 0) {
      files.forEach((file: any) => {
        bulkOperations.push({
          resourceId: file.id,
          resourceName: file.name,
          details: {
            oldValues: {
              ...file
            },
            newValues: null,
            metadata: {
              resourceType: ResourceType.FILE,
              role: req.user?.role,
            },
            affectedCount: 1
          }
        })
      })
    }

    return {
      bulkOperations
    }
  }
)(_hardDeleteFolder as any);

// export const downloadFolderController = withAudit(
//   AuditAction.FOLDER_DOWNLOAD,
//   async (req, responseData) => {
//     return {
//       resourceId: (req.params as any).folderId,
//       resourceName: responseData?.folderName,
//       details: {
//         oldValues: null,
//         newValues: null,
//         metadata: {
//           downloadedBy: req.user?.name,
//           role: req.user?.role,
//           resourceType: ResourceType.FOLDER,
//         },
//         affectedCount: 1
//       }
//     }
//   }
// )(_downloadFolderController as any)