import { NextFunction, Request, Response } from "express";
import mongoose, { Types } from "mongoose";

import { Folder } from "../models/folder.model";
import { File } from "../models/file.model";

import { successResponse } from "../utils";
import { AuthenticationError, BadRequestError, InternalServerError, NotFoundError } from "../utils/errors";
import { logger } from "../config/logger.config";
import { updateFolderSize } from "../services/folder-size.service";
import { Permission } from "../models/permission.model";
import { deleteFileFromGridFS } from "./file.controller";

/**
 * GET /archive/folders
 * 
 * user/admin  → sees only folders they personally deleted (deletedBy: userId)
 * super-admin → sees all soft-deleted folders across the org
 */
export const getArchivedResources = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<any> => {
    try {
        const userId = new Types.ObjectId(req.user?.userId);
        const role = req.user?.role;

        if (!userId) {
            throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
        }

        // ── Resolve orgId ──────────────────────────────────────────────────────
        let orgFilter: Record<string, any> = {};
        let whoDeleted: Record<string, any> = {};

        if (role === "super-admin") {
            const queryOrgId = req.query.orgId as string | undefined;

  if (queryOrgId) {
    // super-admin scoped to one org
    if (!Types.ObjectId.isValid(queryOrgId)) {
      throw new BadRequestError(
        req.originalUrl,
        { orgId: queryOrgId },
        "Valid organisation id is required"
      );
    }
    orgFilter = { orgId: new Types.ObjectId(queryOrgId) };
  }
  // no queryOrgId → orgFilter stays {} → all orgs

} else {
             whoDeleted = { deletedBy: userId };
        }

        // ── Pagination ─────────────────────────────────────────────────────────
        const page = Math.max(1, parseInt(req.query.page as string) || 1);
        const limit = Math.min(50, parseInt(req.query.limit as string) || 20);
        const skip = (page - 1) * limit;

        // ══════════════════════════════════════════════════════════════════════
        // FIX 3 + FIX 6: Single aggregation query to get batch child counts
        // Groups by deletedBatchId, counts subfolders and files per batch
        // Replaces N+1 queries entirely
        // ══════════════════════════════════════════════════════════════════════
        const batchCountsPipeline = [
            {
                $match: {
                    isDeleted: true,
                    ...orgFilter,    
                    ...whoDeleted,
                    deletedBatchId: { $ne: null },
                },
            },
            {
                $project: {
                    deletedBatchId: 1,
                    resourceType: { $literal: "folder" },
                },
            },
            {
                // Join files deleted in same batch
                $unionWith: {
                    coll: "files",
                    pipeline: [
                        {
                            $match: {
                                isDeleted: true,
                                ...orgFilter,    
                                ...whoDeleted,
                                deletedBatchId: { $ne: null },
                            },
                        },
                        {
                            $project: {
                                deletedBatchId: 1,
                                resourceType: { $literal: "file" },
                            },
                        },
                    ],
                },
            },
            {
                $group: {
                    _id: "$deletedBatchId",
                    subFolders: {
                        $sum: {
                            $cond: [{ $eq: ["$resourceType", "folder"] }, 1, 0],
                        },
                    },
                    files: {
                        $sum: {
                            $cond: [{ $eq: ["$resourceType", "file"] }, 1, 0],
                        },
                    },
                },
            },
        ];

        // ══════════════════════════════════════════════════════════════════════
        // FIX 1: Unified pagination using $unionWith aggregation
        // FIX 5: $lookup replaces $nin — checks parent state in DB directly
        // FIX 6: No distinct() — parent check done via $lookup
        // ══════════════════════════════════════════════════════════════════════
        const archivePipeline: any[] = [
            // ── FOLDERS: root of deleted batch only ───────────────────────────
            {
                $match: {
                    isDeleted: true,
                    ...orgFilter,    
                    ...whoDeleted,
                },
            },
            {
                // FIX 6: Check parent folder state via $lookup instead of $nin
                $lookup: {
                    from: "folders",
                    localField: "parentId",
                    foreignField: "_id",
                    as: "parentFolder",
                },
            },
            {
                $match: {
                    $expr: {
                        $or: [
                            { $eq: ["$parentId", null] },
                            {
                                $eq: [
                                    {
                                        $ifNull: [
                                            { $arrayElemAt: ["$parentFolder.isDeleted", 0] },
                                            false
                                        ]
                                    },
                                    false
                                ]
                            }
                        ]
                    }
                }
            },
            {
                $project: {
                    _id: 1,
                    name: 1,
                    orgId: 1,
                    parentId: 1,
                    size: 1,
                    isDeleted: 1,
                    deletedBy: 1,
                    deletedAt: 1,
                    deletedByRole: 1,
                    deletedBatchId: 1,
                    createdBy: 1,
                    updatedBy: 1,
                    createdAt: 1,
                    updatedAt: 1,
                    resourceType: { $literal: "folder" },
                    parentFolder: "$$REMOVE",
                },
            },

            // ── UNION WITH FILES: individually deleted only ────────────────────
            {
                $unionWith: {
                    coll: "files",
                    pipeline: [
                        {
                            $match: {
                                isDeleted: true,
                                ...orgFilter,    
                                ...whoDeleted,
                            },
                        },
                        {
                            // FIX 6: Check parent folder state via $lookup
                            $lookup: {
                                from: "folders",
                                localField: "folderId",
                                foreignField: "_id",
                                as: "parentFolder",
                            },
                        },
                        {
                            $match: {
                                $expr: {
                                    $or: [
                                        { $eq: ["$folderId", null] },
                                        {
                                            $eq: [
                                                {
                                                    $ifNull: [
                                                        { $arrayElemAt: ["$parentFolder.isDeleted", 0] },
                                                        false
                                                    ]
                                                },
                                                false
                                            ]
                                        }
                                    ]
                                }
                            }
                        },
                        {
                            $project: {
                                _id: 1,
                                name: 1,
                                orgId: 1,
                                folderId: 1,
                                fileSize: 1,
                                fileType: 1,
                                mimeType: 1,
                                isDeleted: 1,
                                deletedBy: 1,
                                deletedAt: 1,
                                deletedByRole: 1,
                                deletedBatchId: 1,
                                metadata: 1,
                                createdBy: 1,
                                updatedBy: 1,
                                createdAt: 1,
                                updatedAt: 1,
                                resourceType: { $literal: "file" },
                                parentFolder: "$$REMOVE",
                            },
                        },
                    ],
                },
            },

            // ── FIX 1: Unified sort across both collections ────────────────────
            { $sort: { deletedAt: -1 } },

            // ── Lookup deletedBy user details ──────────────────────────────────
            {
                $lookup: {
                    from: "users",
                    localField: "deletedBy",
                    foreignField: "_id",
                    pipeline: [
                        {
                            $project: {
                                _id: 1,
                                firstName: 1,
                                lastName: 1,
                                email: 1,
                                role: 1,
                            },
                        },
                    ],
                    as: "deletedBy",
                },
            },
            {
                $addFields: {
                    deletedBy: { $arrayElemAt: ["$deletedBy", 0] },
                },
            },
            // ── Populate organisation name ─────────────────────────────────────────
{
  $lookup: {
    from: "organisations",
    localField: "orgId",
    foreignField: "_id",
    pipeline: [{ $project: { _id: 1, name: 1 } }],
    as: "organisation",
  },
},
{
  $addFields: {
    organisation: { $arrayElemAt: ["$organisation", 0] },
  },
},

            // ── Lookup createdBy user details ──────────────────────────────────
            {
                $lookup: {
                    from: "users",
                    localField: "createdBy",
                    foreignField: "_id",
                    pipeline: [
                        {
                            $project: {
                                _id: 1,
                                firstName: 1,
                                lastName: 1,
                                email: 1,
                                role: 1,
                            },
                        },
                    ],
                    as: "createdBy",
                },
            },
            {
                $addFields: {
                    createdBy: { $arrayElemAt: ["$createdBy", 0] },
                },
            },

            // ── FIX 1: Total count before pagination ───────────────────────────
            {
                $facet: {
                    metadata: [{ $count: "total" }],
                    data: [{ $skip: skip }, { $limit: limit }],
                },
            },
        ];

        // ── Run both pipelines in parallel ─────────────────────────────────────
        const [archiveResult, batchCounts] = await Promise.all([
            Folder.aggregate(archivePipeline),
            Folder.aggregate(batchCountsPipeline as any),
        ]);

        const total = archiveResult[0]?.metadata[0]?.total ?? 0;
        const items: any[] = archiveResult[0]?.data ?? [];

        // ── FIX 3: Map batch counts in memory (O(1) lookup) ───────────────────
        const batchCountMap = new Map<string, { subFolders: number; files: number }>(
            batchCounts.map((b: any) => [
                b._id.toString(),
                { subFolders: b.subFolders, files: b.files },
            ])
        );

        // ── Enrich folders with child counts, split response ──────────────────
        const folders: any[] = [];
        const files: any[] = [];

        for (const item of items) {
            if (item.resourceType === "folder") {
                const counts = item.deletedBatchId
                    ? batchCountMap.get(item.deletedBatchId.toString())
                    : null;

                folders.push({
                    ...item,
                    deletedContains: {
                        // subtract 1 — the root folder itself is counted in subFolders
                        subFolders: Math.max(0, counts?.subFolders ? counts.subFolders - 1 : 0),
                        files: counts?.files ?? 0,
                    },
                });
            } else {
                files.push(item);
            }
        }

        logger.info("Archived resources retrieved", {
            action: "GET_ARCHIVED_RESOURCES",
            requestId: req.id,
            userId: userId.toString(),
            role,
            orgId: orgFilter.toString(),
            folderCount: folders.length,
            fileCount: files.length,
            total,
        });

        return successResponse(
            200,
            {
                folders,
                files,
                pagination: {
                    total,
                    page,
                    limit,
                    totalPages: Math.ceil(total / limit),
                },
            },
            "Archived resources retrieved successfully",
            res
        );
    } catch (err: any) {
        throw new InternalServerError(
            req.originalUrl,
            err,
            err.message || "Failed to retrieve archived resources"
        );
    }
};

export const restoreFile = async (
    req: Request<{ fileId: string }>,
    res: Response,
    next: NextFunction
): Promise<any> => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { fileId } = req.params;
        const userId = new Types.ObjectId(req.user?.userId);
        const role = req.user?.role;

        if (!userId) {
            throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
        }

        if (!fileId || !Types.ObjectId.isValid(fileId)) {
            throw new BadRequestError(
                req.originalUrl,
                { fileId },
                "Give valid fileId"
            );
        }

        // if (role === "super-admin") {
        //     const queryOrgId = req.query.orgId as string;
        //     if (!queryOrgId || !Types.ObjectId.isValid(queryOrgId)) {
        //         throw new BadRequestError(
        //             req.originalUrl,
        //             { orgId: queryOrgId },
        //             "Valid organisation id is required"
        //         );
        //     }
        //     orgId = new Types.ObjectId(queryOrgId);
        // } else {
        //     if (!req.user?.orgId || !Types.ObjectId.isValid(req.user.orgId)) {
        //         throw new BadRequestError(
        //             req.originalUrl,
        //             { orgId: req.user?.orgId },
        //             "Invalid organisation id"
        //         );
        //     }
        //     orgId = new Types.ObjectId(req.user.orgId);
        // }

        // ── Find the deleted file ──────────────────────────────────────────────
        const fileFilter: Record<string, any> = {
  _id: new Types.ObjectId(fileId),
  isDeleted: true,
  // user/admin can only restore what they personally deleted
  ...(role !== "super-admin" ? { deletedBy: userId } : {}),
};

        const file = await File.findOne(fileFilter).session(session);

        if (!file) {
            throw new NotFoundError(
                req.originalUrl,
                { fileId },
                role !== "super-admin"
                    ? "File not found in your archive"
                    : "File not found in archive"
            );
        }

        const resourceOrgId = file.orgId;

        // ── Check parent folder is not deleted ─────────────────────────────────
        // Cannot restore a file into a deleted folder
        const parentFolder = await Folder.findOne({
            _id: file.folderId,
            isDeleted: false,
            orgId: resourceOrgId,
        }).session(session);

        if (!parentFolder) {
            throw new BadRequestError(
                req.originalUrl,
                { fileId, folderId: file.folderId },
                "Cannot restore file — its parent folder is also deleted. Restore the folder first."
            );
        }

        // ── Restore the file ───────────────────────────────────────────────────
        await File.updateOne(
            { _id: file._id, orgId: resourceOrgId },
            {
                $set: {
                    isDeleted: false,
                    deletedBy: null,
                    deletedAt: null,
                    deletedByRole: null,
                    deletedBatchId: null,
                    updatedBy: userId,
                },
            },
            { session }
        );

        // ── Restore file size to parent folder ─────────────────────────────────
        if (file.fileSize > 0) {
            await updateFolderSize(file.folderId, file.fileSize, session);
        }

        await session.commitTransaction();

        logger.info("File restored from archive", {
            action: "RESTORE_FILE",
            requestId: req.id,
            restoredBy: userId.toString(),
            fileId,
            folderId: file.folderId.toString(),
            orgId: resourceOrgId.toString(),
        });

        return successResponse(
            200,
            {
                file: {
                    id: file._id,
                    name: file.name,
                    folderId: file.folderId,
                    fileSize: file.fileSize,
                    fileType: file.fileType,
                },
            },
            "File restored successfully",
            res
        );
    } catch (err: any) {
        await session.abortTransaction();
        next(err);
    } finally {
        session.endSession();
    }
};

export const restoreFolder = async (
    req: Request<{ folderId: string }>,
    res: Response,
    next: NextFunction
): Promise<any> => {
    const session = await mongoose.startSession();
    session.startTransaction();

    try {
        const { folderId } = req.params;
        const userId = new Types.ObjectId(req.user?.userId);
        const role = req.user?.role;

        if (!userId) {
            throw new AuthenticationError(req.originalUrl, null, "Unauthorized");
        }

        if (!folderId || !Types.ObjectId.isValid(folderId)) {
            throw new BadRequestError(
                req.originalUrl,
                { folderId },
                "Give valid folderId"
            );
        }

        // if (role === "super-admin") {
        //     const queryOrgId = req.query.orgId as string;
        //     if (!queryOrgId || !Types.ObjectId.isValid(queryOrgId)) {
        //         throw new BadRequestError(
        //             req.originalUrl,
        //             { orgId: queryOrgId },
        //             "Valid organisation id is required"
        //         );
        //     }
        //     orgId = new Types.ObjectId(queryOrgId);
        // } else {
        //     if (!req.user?.orgId || !Types.ObjectId.isValid(req.user.orgId)) {
        //         throw new BadRequestError(
        //             req.originalUrl,
        //             { orgId: req.user?.orgId },
        //             "Invalid organisation id"
        //         );
        //     }
        //     orgId = new Types.ObjectId(req.user.orgId);
        // }

        const rootFolderId = new Types.ObjectId(folderId);

        // ── Find the root deleted folder ───────────────────────────────────────
        const folderFilter: Record<string, any> = {
            _id: rootFolderId,
            ...(role !== "super-admin" ? { deletedBy: userId } : {}),
            isDeleted: true,
        };


        const folder = await Folder.findOne(folderFilter).session(session);

        if (!folder) {
            throw new NotFoundError(
                req.originalUrl,
                { folderId },
                role !== "super-admin"
                    ? "Folder not found in your archive"
                    : "Folder not found in archive"
            );
        }

        const resourceOrgId = folder.orgId;

        if (folder.parentId) {
            const parent = await Folder.findOne({
                _id: folder.parentId,
                orgId: resourceOrgId,
            }).session(session);

            if (!parent) {
                throw new BadRequestError(req.originalUrl, { folderId }, "Parent folder not found");
            }

            if (parent.isDeleted) {
                throw new BadRequestError(req.originalUrl, { folderId }, "Restore parent first");
            }
        }

        // ── Find all subfolders deleted in the same batch ──────────────────────
        // deletedAt timestamp matches = same delete operation
        const result = await Folder.aggregate([
            {
                $match: {
                    _id: rootFolderId,
                    isDeleted: true,
                    orgId: resourceOrgId,
                },
            },
            {
                $graphLookup: {
                    from: "folders",
                    startWith: "$_id",
                    connectFromField: "_id",
                    connectToField: "parentId",
                    as: "children",
                    depthField: "depth",
                    maxDepth: 20,
                    restrictSearchWithMatch: {
                        isDeleted: true,
                        orgId: resourceOrgId,
                        deletedBatchId: folder.deletedBatchId,
                    },
                },
            },
        ]).session(session);

        const allFolders: {
            _id: Types.ObjectId;
            name: string;
            parentId: Types.ObjectId | null;
        }[] = [
                {
                    _id: rootFolderId,
                    name: folder.name,
                    parentId: folder.parentId ?? null,
                },
                ...(result[0]?.children ?? []).map((f: any) => ({
                    _id: f._id,
                    name: f.name,
                    parentId: f.parentId ?? null,
                })),
            ];

        const allFolderIds = allFolders.map((f) => f._id);

        // ── Find all files deleted in the same batch ───────────────────────────
        const files = await File.find({
            folderId: { $in: allFolderIds },
            isDeleted: true,
            orgId: resourceOrgId,
            deletedBatchId: folder.deletedBatchId,
        })
            .select("_id name fileSize folderId fileType")
            .session(session);

        const allFileIds = files.map((f) => f._id);

        // ── Restore all folders ────────────────────────────────────────────────
        await Folder.updateMany(
            { _id: { $in: allFolderIds }, orgId: resourceOrgId },
            {
                $set: {
                    isDeleted: false,
                    deletedBy: null,
                    deletedAt: null,
                    deletedByRole: null,
                    deletedBatchId: null,
                    updatedBy: userId,
                },
            },
            { session }
        );

        // ── Restore all files ──────────────────────────────────────────────────
        await File.updateMany(
            { _id: { $in: allFileIds }, orgId: resourceOrgId },
            {
                $set: {
                    isDeleted: false,
                    deletedBy: null,
                    deletedAt: null,
                    deletedByRole: null,
                    deletedBatchId: null,
                    updatedBy: userId,
                },
            },
            { session }
        );

        // ── Restore folder size to parent ──────────────────────────────────────
        const totalRestoredSize = files.reduce(
            (sum, file) => sum + (file.fileSize || 0),
            0
        );

        if (folder.parentId && totalRestoredSize > 0) {
            await updateFolderSize(folder.parentId, totalRestoredSize, session);
        }

        await session.commitTransaction();

        logger.info("Folder restored from archive", {
            action: "RESTORE_FOLDER",
            requestId: req.id,
            restoredBy: userId.toString(),
            rootFolderId: folderId,
            orgId: resourceOrgId.toString(),
            foldersRestored: allFolderIds.length,
            filesRestored: allFileIds.length,
        });

        return successResponse(
            200,
            {
                folders: allFolders.map((f) => ({
                    id: f._id,
                    name: f.name,
                    parentId: f.parentId ?? null,
                })),
                files: files.map((f) => ({
                    id: f._id,
                    name: f.name,
                    folderId: f.folderId,
                    fileSize: f.fileSize,
                    fileType: f.fileType,
                })),
            },
            "Folder restored successfully",
            res
        );
    } catch (err: any) {
        await session.abortTransaction();
        next(err);
    } finally {
        session.endSession();
    }
};

/**
 * DELETE /archive/folders/:folderId
 * Super admin only — permanently deletes a soft-deleted folder + batch
 */
export const hardDeleteArchivedFolder = async (
  req: Request<{ folderId: string }>,
  res: Response,
  next: NextFunction
): Promise<any> => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { folderId } = req.params;
    const userId = new Types.ObjectId(req.user?.userId);

    if (!folderId || !Types.ObjectId.isValid(folderId)) {
      throw new BadRequestError(req.originalUrl, { folderId }, "Give valid folderId");
    }

    // Find the soft-deleted folder — no org filter, use document's orgId
    const folder = await Folder.findOne({
      _id: new Types.ObjectId(folderId),
      isDeleted: true,
    }).session(session);

    if (!folder) {
      throw new NotFoundError(req.originalUrl, { folderId }, "Folder not found in archive");
    }

    const resourceOrgId = folder.orgId;

    // Find all subfolders in same batch
    const result = await Folder.aggregate([
      { $match: { _id: folder._id, isDeleted: true, orgId: resourceOrgId } },
      {
        $graphLookup: {
          from: "folders",
          startWith: "$_id",
          connectFromField: "_id",
          connectToField: "parentId",
          as: "children",
          depthField: "depth",
          maxDepth: 20,
          restrictSearchWithMatch: {
            isDeleted: true,
            orgId: resourceOrgId,
            deletedBatchId: folder.deletedBatchId,
          },
        },
      },
    ]).session(session);

    const allFolderIds = [
      folder._id,
      ...(result[0]?.children ?? []).map((f: any) => f._id),
    ];

    // Find all files in same batch
    const files = await File.find({
      folderId: { $in: allFolderIds },
      isDeleted: true,
      orgId: resourceOrgId,
      deletedBatchId: folder.deletedBatchId,
    }).session(session);

    // Delete GridFS files
    for (const file of files) {
      if (file.gridFsId) {
        await deleteFileFromGridFS(file.gridFsId.toString());
      }
    }

    // Hard delete files + permissions
    const allFileIds = files.map((f) => f._id);
    if (allFileIds.length > 0) {
      await File.deleteMany({ _id: { $in: allFileIds }, orgId: resourceOrgId }).session(session);
      await Permission.deleteMany({
        resourceId: { $in: allFileIds },
        resourceType: "file",
      }).session(session);
    }

    // Hard delete folders + permissions
    await Folder.deleteMany({ _id: { $in: allFolderIds }, orgId: resourceOrgId }).session(session);
    await Permission.deleteMany({
      resourceId: { $in: allFolderIds },
      resourceType: "folder",
    }).session(session);

    await session.commitTransaction();

    logger.warn("Archived folder hard deleted by super admin", {
      action: "HARD_DELETE_ARCHIVED_FOLDER",
      requestId: req.id,
      deletedBy: userId.toString(),
      folderId,
      orgId: resourceOrgId.toString(),
      foldersDeleted: allFolderIds.length,
      filesDeleted: allFileIds.length,
    });

    return successResponse(
      200,
      { foldersDeleted: allFolderIds.length, filesDeleted: allFileIds.length },
      "Folder permanently deleted",
      res
    );
  } catch (err: any) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};

/**
 * DELETE /archive/files/:fileId
 * Super admin only — permanently deletes a soft-deleted file
 */
export const hardDeleteArchivedFile = async (
  req: Request<{ fileId: string }>,
  res: Response,
  next: NextFunction
): Promise<any> => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { fileId } = req.params;
    const userId = new Types.ObjectId(req.user?.userId);

    if (!fileId || !Types.ObjectId.isValid(fileId)) {
      throw new BadRequestError(req.originalUrl, { fileId }, "Give valid fileId");
    }

    const file = await File.findOne({
      _id: new Types.ObjectId(fileId),
      isDeleted: true,
    }).session(session);

    if (!file) {
      throw new NotFoundError(req.originalUrl, { fileId }, "File not found in archive");
    }

    // Delete from GridFS if applicable
    if (file.gridFsId) {
      await deleteFileFromGridFS(file.gridFsId.toString());
    }

    await File.deleteOne({ _id: file._id }).session(session);
    await Permission.deleteMany({
      resourceId: file._id,
      resourceType: "file",
    }).session(session);

    await session.commitTransaction();

    logger.warn("Archived file hard deleted by super admin", {
      action: "HARD_DELETE_ARCHIVED_FILE",
      requestId: req.id,
      deletedBy: userId.toString(),
      fileId,
      orgId: file.orgId.toString(),
    });

    return successResponse(
      200,
      { fileId },
      "File permanently deleted",
      res
    );
  } catch (err: any) {
    await session.abortTransaction();
    next(err);
  } finally {
    session.endSession();
  }
};