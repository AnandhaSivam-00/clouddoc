import { GraduationCap, Users, Brain, Briefcase, Star, Search } from "lucide-react";
import { category } from "../../utils/enums/category.enums";
import { Permissions } from "../../utils/enums/permissions.enums";
import { CapabilityType } from "./types";
import { GlassFileIcon, GlassFolderV2Icon, GlassWarningIcon } from "../../assets/Icons/Icons";

export const categoryMap: Record<string, string> = {
  'Interns': category.INTERN,
  'GRG': category.GRC_TEAM,
  'Dept. Head': category.DEPT_HEAD,
  'Associates': category.EMPLOYEE,
  'Directors': category.EXEC_DIRECTOR,
};

export const groups = [
  { icon: GraduationCap, label: 'Interns' },
  { icon: Users, label: 'GRG' },
  { icon: Brain, label: 'Dept. Head' },
  { icon: Briefcase, label: 'Associates' },
  { icon: Star, label: 'Directors' },
  { icon: Search, label: 'Selective' },
];

export const sections = [
  { id: 'folder', label: 'Folder Actions', icon: GlassFolderV2Icon },
  { id: 'file', label: 'File Actions', icon: GlassFileIcon },
  { id: 'admin', label: 'Admin Actions', icon: GlassWarningIcon },
];

export const capabilities: CapabilityType[] = [
  { id: Permissions.FILE_VIEW, name: 'View', description: 'Only View the file and its metadata.', category: 'file' },
  { id: Permissions.FILE_OPEN, name: 'Open', description: 'Open and preview the file contents.', category: 'file' },
  { id: Permissions.FILE_EDIT, name: 'Edit', description: 'Edit and modify the file contents.', category: 'file' },
  { id: Permissions.FILE_UPLOAD, name: 'Upload', description: 'Upload new file inside the folder.', category: 'file' },
  { id: Permissions.FILE_RENAME, name: 'Rename', description: 'Rename the file.', category: 'file' },
  { id: Permissions.FILE_MOVE, name: 'Move', description: 'Move the file to another folder destination.', category: 'file' },
  { id: Permissions.FILE_DELETE, name: 'File Delete', description: 'Permanently delete the file.', category: 'admin' },
  { id: Permissions.FILE_SOFT_DELETE, name: 'Soft Delete', description: 'Move the file to trash. Only Super-Admin can recover that.', category: 'file' },
  { id: Permissions.FILE_DOWNLOAD, name: 'Download', description: 'Download the file.', category: 'file' },
  { id: Permissions.FILE_PRINT, name: 'Print', description: 'Print the file contents.', category: 'file' },
  { id: Permissions.FILE_SHARE, name: 'Share', description: 'Share the file with others as link.', category: 'file' },
  { id: Permissions.FILE_MANAGE_PERMISSIONS, name: 'File Manage Permissions', description: 'Manage access permissions for the file.', category: 'admin' },
  { id: Permissions.FOLDER_VIEW, name: 'View', description: 'View folder contents and metadata.', category: 'folder' },
  { id: Permissions.FOLDER_OPEN, name: 'Open', description: 'Open and navigate into the folder.', category: 'folder' },
  { id: Permissions.FOLDER_EDIT, name: 'Edit', description: 'Edit folder properties or metadata.', category: 'folder' },
  { id: Permissions.FOLDER_CREATE, name: 'Create', description: 'Create new subfolders.', category: 'folder' },
  { id: Permissions.FOLDER_UPLOAD, name: 'Upload', description: 'Upload subfolder into the folder - not files.', category: 'folder' },
  { id: Permissions.FOLDER_RENAME, name: 'Rename', description: 'Rename the folder.', category: 'folder' },
  { id: Permissions.FOLDER_MOVE, name: 'Move', description: 'Move the folder to another location.', category: 'folder' },
  { id: Permissions.FOLDER_DELETE, name: 'Folder Delete', description: 'Permanently delete the folder.', category: 'admin' },
  { id: Permissions.FOLDER_SOFT_DELETE, name: 'Soft Delete', description: 'Move the folder & related files to trash. Only Super-Admin can recover that.', category: 'folder' },
  { id: Permissions.FOLDER_DOWNLOAD, name: 'Download', description: 'Download the folder contents (e.g., as a zip).', category: 'folder' },
  { id: Permissions.FOLDER_SHARE, name: 'Share', description: 'Share the folder with others using permission-flow.', category: 'folder' },
  { id: Permissions.FOLDER_MANAGE_PERMISSIONS, name: 'Folder Manage Permissions', description: 'Manage access permissions for the folder.', category: 'admin' },
];

const MIXER1 = [Permissions.FOLDER_VIEW, Permissions.FOLDER_OPEN];
const MIXER2 = [Permissions.FILE_VIEW, Permissions.FILE_OPEN];
const MIXER3 = [Permissions.FILE_MANAGE_PERMISSIONS, Permissions.FILE_SHARE, Permissions.FILE_SOFT_DELETE, Permissions.FILE_DELETE];
const MIXER4 = [Permissions.FOLDER_MANAGE_PERMISSIONS, Permissions.FOLDER_SHARE, Permissions.FOLDER_SOFT_DELETE, Permissions.FOLDER_DELETE];

// When capability X is selected --> also force-select these
export const selectedDependencies: Partial<Record<string, string[]>> = {
  [Permissions.FILE_MANAGE_PERMISSIONS]: MIXER2,
  [Permissions.FILE_SHARE]: MIXER2,
  [Permissions.FOLDER_MANAGE_PERMISSIONS]: MIXER1,
  [Permissions.FOLDER_SHARE]: MIXER1,
  [Permissions.FOLDER_SOFT_DELETE]: MIXER1,
  [Permissions.FOLDER_DELETE]: MIXER1,
  [Permissions.FILE_SOFT_DELETE]: MIXER2,
  [Permissions.FILE_DELETE]: MIXER2,
};

// When capability X is deselected --> also force-remove these
export const deselectedDependencies: Partial<Record<string, string[]>> = {
  [Permissions.FILE_VIEW]: MIXER3,
  [Permissions.FOLDER_VIEW]: MIXER4,
  [Permissions.FILE_OPEN]: MIXER3,
  [Permissions.FOLDER_OPEN]: MIXER4,
};