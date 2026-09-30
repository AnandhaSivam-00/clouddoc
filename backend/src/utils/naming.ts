import { Types } from "mongoose";
import { Folder } from "../models/folder.model";
import { File } from "../models/file.model";
import { logger } from "../config/logger.config";
import { InternalServerError } from "./errors";
import { CapabilityType } from "./types";

/**
 * Generates a unique folder name by appending (1), (2), etc.
 * @param baseName - Original folder name
 * @param parentId - Parent folder ID
 * @returns Unique folder name
 */
export async function getUniqueFolderName(
  baseName: string,
  parentId: Types.ObjectId | null,
  orgId: Types.ObjectId
): Promise<string> {
  let uniqueName = baseName;
  let counter = 1;

  while (true) {
    const existing = await Folder.findOne({
      name: uniqueName,
      parentId: parentId,
      orgId,
      isDeleted: false,
    });

    if (!existing) {
      // logger.debug("Generated unique folder name", {
      //   action: "NAMING_UNIQUE_FOLDER",
      //   original: baseName,
      //   unique: uniqueName,
      //   counter: counter - 1,
      // });
      return uniqueName;
    }

    uniqueName = `${baseName} (${counter})`;
    counter++;
  }
}

/**
 * Generates a unique file name by appending (1), (2), etc. before extension
 * @param fileName - Original file name
 * @param folderId - Folder ID where file will be stored
 * @returns Unique file name
 */
export async function getUniqueFileName(
  fileName: string,
  folderId: Types.ObjectId,
  orgId: Types.ObjectId
): Promise<string> {
  const lastDotIndex = fileName.lastIndexOf(".");
  const hasExtension =
    lastDotIndex > 0 && lastDotIndex < fileName.length - 1;

  const baseName = hasExtension
    ? fileName.substring(0, lastDotIndex)
    : fileName;
  const extension = hasExtension ? fileName.substring(lastDotIndex) : "";

  let uniqueName = fileName;
  let counter = 1;

  while (true) {
    const existing = await File.findOne({
      name: uniqueName,
      folderId: folderId,
      orgId,
      isDeleted: false,
      isLatest: true,
    });

    if (!existing) {
      // logger.debug("Generated unique file name", {
      //   action: "NAMING_UNIQUE_FILE",
      //   original: fileName,
      //   unique: uniqueName,
      //   counter: counter - 1,
      //   extension: extension,
      // });
      return uniqueName;
    }

    uniqueName = `${baseName} (${counter})${extension}`;
    counter++;
  }
}

/**
 * Parses folder structure from file paths
 * @param filePaths - Array of relative file paths
 * @param isFolder - Whether this is a folder upload
 * @returns Root folder name and folder hierarchy
 */
export function parseFolderStructure(filePaths: string[], isFolder: boolean) {
  if (!isFolder || filePaths.length === 0) {
    return {
      folderHierarchy: new Map<string, string[]>(), // path -> segments
    };
  }

  const folderHierarchy = new Map<string, string[]>();

  filePaths.forEach((filePath) => {
    // Normalize path separators
    const normalized = filePath.replace(/\\/g, "/");
    const segments = normalized.split("/").filter((s) => s.length > 0);

    if (segments.length > 1) {
      folderHierarchy.set(normalized, segments);
    }
  });

  // logger.debug("Parsed folder structure", {
  //   action: "NAMING_PARSE_STRUCTURE",
  //   totalPaths: folderHierarchy.size,
  //   isFolder: isFolder,
  // });

  return { folderHierarchy };
}

/**
 * Gets the path array for a folder
 * @param folderId - Folder ID
 * @param session - MongoDB session
 * @returns Path array
 */
async function getFolderPath(
  folderId: Types.ObjectId | null,
  session: any
): Promise<Types.ObjectId[]> {
  if (!folderId) return [];

  const folder = await Folder.findById(folderId)
    .select("path")
    .session(session);

  return folder ? folder.path : [];
}


/**
 * Creates folder hierarchy in database with duplicate handling
 * @param folderSegments - Array of folder path segments
 * @param userId - User ID creating the folders
 * @param session - MongoDB session for transactions
 * @param baseParentId - Base parent folder ID
 * @returns Map of folder paths to folder IDs
 */
export async function createFolderHierarchy(
  folderSegments: string[][],
  userId: Types.ObjectId,
  session: any,
  orgId: Types.ObjectId,
  baseParentId: Types.ObjectId,
  existingFolderMap: Map<string, Types.ObjectId> = new Map()
): Promise<Map<string, Types.ObjectId>> {
  const folderMap = existingFolderMap;
  const uniquePaths = new Set<string>();

  // Extract all unique folder paths
  folderSegments.forEach((segments) => {
    for (let i = 1; i < segments.length; i++) {
      const path = segments.slice(0, i).join("/");
      uniquePaths.add(path);
    }
  });

  // Sort paths by depth (shallowest first) to create parent folders before children
  const sortedPaths = Array.from(uniquePaths).sort((a, b) => {
    return a.split("/").length - b.split("/").length;
  });

  // logger.info("Creating folder hierarchy", {
  //   action: "NAMING_CREATE_HIERARCHY",
  //   userId: userId.toString(),
  //   totalFolders: sortedPaths.length,
  //   baseParentId: baseParentId.toString(),
  // });

  // Create folders level by level
  for (const path of sortedPaths) {
    if (folderMap.has(path)) {
      logger.debug("Folder already exists in map", { path });
      continue;
    }
    const segments = path.split("/");
    const folderName: string | undefined = segments[segments.length - 1];
    const parentPath = segments.slice(0, -1).join("/");
    let parentId: Types.ObjectId;

    if (parentPath === "") {
      // Direct child of uploaded folder
      parentId = baseParentId;
    } else {
      // Child of another subfolder
      parentId = folderMap.get(parentPath) || baseParentId;
    }

    if (!parentId) {
      logger.error("Cannot resolve parent folder", {
        action: "HIERARCHY_PARENT_ERROR",
        path,
        parentPath,
      });
      throw new Error(`Cannot resolve parent for folder: ${path}`);
    }

    const parentFolder = await Folder.findById(parentId)
      .select("path")
      .session(session);

    if (!parentFolder) {
      logger.error("Parent folder not found", {
        action: "HIERARCHY_PARENT_NOT_FOUND",
        parentId: parentId.toString(),
      });
      throw new Error(`Parent folder not found: ${parentId}`);
    }

    const newPath = [...parentFolder.path, parentId];

    // Check for duplicates and get unique name
    const uniqueName = await getUniqueFolderName(folderName!, parentId, orgId);

    // Calculate path array for this folder
    //   const parentPathIds = await getFolderPath(parentId, session);
    //   const pathArray: Types.ObjectId[] = parentId
    // ? [...parentPathIds, parentId]
    // : [];

    // Create the folder
    const [newFolder] = await Folder.create(
      [
        {
          name: uniqueName,
          parentId: parentId,
          orgId,
          path: newPath,
          isDeleted: false,
          createdBy: userId,
          updatedBy: userId,
        },
      ],
      { session }
    );

    folderMap.set(path, newFolder!._id);

    logger.debug("Folder created", {
      action: "HIERARCHY_FOLDER_CREATED",
      folderName: uniqueName,
      folderPath: path,
      folderId: newFolder?._id.toString(),
      parentId: parentId.toString(),
      pathArray: newPath.map(id => id.toString()),
    });
  }

  // logger.info("Folder hierarchy creation completed", {
  //   action: "NAMING_HIERARCHY_CREATED",
  //   foldersCreated: folderMap.size,
  // });

  return folderMap;
}

/**
 * Extracts file information from Multer file object
 * @param file - Multer file object
 * @returns Processed file information
 */
export function processFileInfo(file: any) {
  const fullPath = file.relativePath || file.originalname;
  const fileName = fullPath.split("/").pop()!;
  const lastDotIndex = fileName.lastIndexOf(".");
  const fileType =
    lastDotIndex > 0
      ? fileName.substring(lastDotIndex + 1).toLowerCase()
      : "unknown";

  // logger.debug("Processed file info", {
  //   action: "NAMING_PROCESS_FILE",
  //   fileName: file.originalname,
  //   fileSize: file.size,
  //   fileType: fileType,
  //   mimeType: file.mimetype,
  // });

  return {
    name: fileName,
    fileSize: file.size,
    fileType,
    mimeType: file.mimetype,
    encoding: file.encoding,
    gridFsId: file.gridFsId,
    relativePath: fullPath
  };
}

/**
 * Gets or creates the root folder for a user
 * @param userId - User ID
 * @param session - MongoDB session
 * @returns Root folder ID
 */
export async function getOrCreateRootFolder(
  userId: Types.ObjectId,
  orgId: Types.ObjectId,
  session: any
): Promise<any> {

  let root = await Folder.findOne({
    name: "Root",
    parentId: null,
    orgId,
    isDeleted: false,
  }).session(session);

  if (!root) {
    logger.info("Creating root folder", {
      action: "NAMING_CREATE_ROOT",
      userId: userId.toString(),
      orgId: orgId.toString(),
    });

    const newRoot = await Folder.create(
      [{
        name: "Root",
        parentId: null,
        orgId,
        path: [],
        createdBy: userId,
        updatedBy: userId,
        isDeleted: false,
      }],
      { session }
    );


    if (!newRoot || newRoot.length === 0) {
      throw new InternalServerError("Failed to create Folder");
    }

    logger.info("Root folder created", {
      action: "NAMING_ROOT_CREATED",
      userId: userId.toString(),
      rootId: newRoot[0]?._id.toString(),
      orgId: orgId.toString(),
    });
    return newRoot[0]?._id;
  }

  // logger.debug("Root folder already exists", {
  //   action: "NAMING_ROOT_EXISTS",
  //   userId: userId.toString(),
  //   rootId: root?._id.toString(),
  // });

  return root?._id;
}

export const capabilities: CapabilityType[] = [
  { id: 'FILE_VIEW', name: 'View', description: 'View the file and its metadata.', category: 'file' },
  { id: 'FILE_OPEN', name: 'Open', description: 'Open and preview the file contents.', category: 'file' },
  { id: 'FILE_DOWNLOAD', name: 'Download', description: 'Download the file.', category: 'file' },
  { id: 'FILE_PRINT', name: 'Print', description: 'Print the file contents.', category: 'file' },
  { id: 'FILE_EDIT', name: 'Edit', description: 'Edit and modify the file contents.', category: 'file' },
  { id: 'FILE_UPLOAD', name: 'Upload', description: 'Upload a new version or replace the file.', category: 'file' },
  { id: 'FILE_RENAME', name: 'Rename', description: 'Rename the file.', category: 'file' },
  { id: 'FILE_MOVE', name: 'Move', description: 'Move the file to another folder.', category: 'file' },
  { id: 'FILE_DELETE', name: 'File Delete', description: 'Permanently delete the file.', category: 'admin' },
  { id: 'FILE_SOFT_DELETE', name: 'Soft Delete', description: 'Move the file to trash.', category: 'file' },
  { id: 'FILE_SHARE', name: 'Share', description: 'Share the file with others.', category: 'file' },
  { id: 'FILE_MANAGE_PERMISSIONS', name: 'File Manage Permissions', description: 'Manage access permissions for the file.', category: 'admin' },
  { id: 'FOLDER_CREATE', name: 'Create', description: 'Create new subfolders.', category: 'folder' },
  { id: 'FOLDER_RENAME', name: 'Rename', description: 'Rename the folder.', category: 'folder' },
  { id: 'FOLDER_DELETE', name: 'Folder Delete', description: 'Permanently delete the folder.', category: 'admin' },
  { id: 'FOLDER_SOFT_DELETE', name: 'Soft Delete', description: 'Move the folder to trash.', category: 'folder' },
  { id: 'FOLDER_VIEW', name: 'View', description: 'View folder contents and metadata.', category: 'folder' },
  { id: 'FOLDER_OPEN', name: 'Open', description: 'Open and navigate into the folder.', category: 'folder' },
  { id: 'FOLDER_DOWNLOAD', name: 'Download', description: 'Download the folder contents (e.g., as a zip).', category: 'folder' },
  { id: 'FOLDER_EDIT', name: 'Edit', description: 'Edit folder properties or metadata.', category: 'folder' },
  { id: 'FOLDER_UPLOAD', name: 'Upload', description: 'Upload files into the folder.', category: 'folder' },
  { id: 'FOLDER_MOVE', name: 'Move', description: 'Move the folder to another location.', category: 'folder' },
  { id: 'FOLDER_SHARE', name: 'Share', description: 'Share the folder with others.', category: 'folder' },
  { id: 'FOLDER_MANAGE_PERMISSIONS', name: 'Folder Manage Permissions', description: 'Manage access permissions for the folder.', category: 'admin' },
];