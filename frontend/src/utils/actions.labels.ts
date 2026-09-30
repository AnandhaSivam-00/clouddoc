import { Permissions } from '../utils/enums/permissions.enums';

export const actionOptions = [
    // File Actions
    { value: Permissions.FILE_VIEW, label: 'File View' },
    { value: Permissions.FILE_OPEN, label: 'File Open' },
    { value: Permissions.FILE_DOWNLOAD, label: 'File Download' },
    { value: Permissions.FILE_PRINT, label: 'File Print' },
    { value: Permissions.FILE_EDIT, label: 'File Edit' },
    { value: Permissions.FILE_UPLOAD, label: 'File Upload' },
    { value: Permissions.FILE_RENAME, label: 'File Rename' },
    { value: Permissions.FILE_MOVE, label: 'File Move' },
    { value: Permissions.FILE_DELETE, label: 'File Delete' },
    { value: Permissions.FILE_SOFT_DELETE, label: 'File Soft Delete' },
    { value: Permissions.FILE_SHARE, label: 'File Share' },
    { value: Permissions.FILE_MANAGE_PERMISSIONS, label: 'File Manage Permissions' },
    // Folder Actions
    { value: Permissions.FOLDER_CREATE, label: 'Folder Create' },
    { value: Permissions.FOLDER_RENAME, label: 'Folder Rename' },
    { value: Permissions.FOLDER_DELETE, label: 'Folder Delete' },
    { value: Permissions.FOLDER_SOFT_DELETE, label: 'Folder Soft Delete' },
    { value: Permissions.FOLDER_VIEW, label: 'Folder View' },
    { value: Permissions.FOLDER_OPEN, label: 'Folder Open' },
    { value: Permissions.FOLDER_DOWNLOAD, label: 'Folder Download' },
    { value: Permissions.FOLDER_EDIT, label: 'Folder Edit' },
    { value: Permissions.FOLDER_UPLOAD, label: 'Folder Upload' },
    { value: Permissions.FOLDER_MOVE, label: 'Folder Move' },
    { value: Permissions.FOLDER_SHARE, label: 'Folder Share' },
    { value: Permissions.FOLDER_MANAGE_PERMISSIONS, label: 'Folder Manage Permissions' }
];