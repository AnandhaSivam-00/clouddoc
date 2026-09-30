import { AuditAction } from "./enums/audit.enum";
import { NotificationRule, NotificationSendRules } from "./types";

// Defining the notification rules
export const NOTIFICATION_RULES: NotificationRule[] = [
    // Super Admin: notified about file and folder operations by admin or an user
    {
        role: "super-admin",
        actions: [
            AuditAction.FILE_UPLOAD,
            AuditAction.FILE_DELETE,
            AuditAction.FILE_HARD_DELETE,
            AuditAction.FILE_RENAME,
            AuditAction.FILE_MOVE,
            AuditAction.FILE_UPDATE,
            AuditAction.FILE_SHARE,
            AuditAction.FILE_SHARE_DELETE,
            AuditAction.FOLDER_CREATE,
            AuditAction.FOLDER_DELETE,
            AuditAction.FOLDER_HARD_DELETE,
            AuditAction.FOLDER_RENAME,
            AuditAction.FOLDER_MOVE,
            AuditAction.PERMISSION_GRANT,
            AuditAction.PERMISSION_REVOKE,
            AuditAction.PERMISSION_UPDATE,
        ],
        conditions: {
            performedByRole: ["admin", "user"],
        }
    },

    // Admin: Notified about operations by super-admin and user on resources they created
    {
        role: "admin",
        actions: [
            AuditAction.FILE_UPLOAD,
            AuditAction.FILE_DELETE,
            AuditAction.FILE_HARD_DELETE,
            AuditAction.FILE_RENAME,
            AuditAction.FILE_MOVE,
            AuditAction.FILE_UPDATE,
            AuditAction.FILE_SHARE,
            AuditAction.FILE_SHARE_DELETE,
            AuditAction.FOLDER_CREATE,
            AuditAction.FOLDER_DELETE,
            AuditAction.FOLDER_HARD_DELETE,
            AuditAction.FOLDER_RENAME,
            AuditAction.FOLDER_MOVE,
            AuditAction.PERMISSION_GRANT,
            AuditAction.PERMISSION_REVOKE,
            AuditAction.PERMISSION_UPDATE,
        ],
        conditions: {
            performedByRole: ["super-admin", "user", "admin"],
            checkResourceOwnership: true,
        }
    },

    // User: Notified about operations by super-admin and admin on resources they created
    {
        role: "user",
        actions: [
            AuditAction.FILE_UPLOAD,
            AuditAction.FILE_DELETE,
            AuditAction.FILE_HARD_DELETE,
            AuditAction.FILE_RENAME,
            AuditAction.FILE_MOVE,
            AuditAction.FILE_UPDATE,
            AuditAction.FILE_SHARE,
            AuditAction.FILE_SHARE_DELETE,
            AuditAction.FOLDER_CREATE,
            AuditAction.FOLDER_DELETE,
            AuditAction.FOLDER_HARD_DELETE,
            AuditAction.FOLDER_RENAME,
            AuditAction.FOLDER_MOVE,
            AuditAction.PERMISSION_GRANT,
            AuditAction.PERMISSION_REVOKE,
            AuditAction.PERMISSION_UPDATE,
        ],
        conditions: {
            performedByRole: ["super-admin", "admin"],
            checkResourceOwnership: true,
        }
    }
]

export const NOTIFICATION_SEND_RULES: NotificationSendRules[] = [
    {
        medium: 'email',
        actions: [
            AuditAction.PERMISSION_GRANT,
            AuditAction.PERMISSION_REVOKE,
            AuditAction.PERMISSION_UPDATE,
            AuditAction.LOGIN_SUCCESS,
            AuditAction.USER_CREATE,
            AuditAction.PASSWORD_CHANGE,
            AuditAction.FILE_HARD_DELETE,
            AuditAction.FOLDER_HARD_DELETE,
        ]
    },
    {
        medium: 'in-browser-message',
        actions: [
            AuditAction.PERMISSION_GRANT,
            AuditAction.PERMISSION_REVOKE,
            AuditAction.PERMISSION_UPDATE,
            AuditAction.PERMISSION_DENIED,
            AuditAction.FILE_DELETE,
            AuditAction.FOLDER_DELETE,
            AuditAction.FILE_HARD_DELETE,
            AuditAction.FOLDER_HARD_DELETE,
            AuditAction.FILE_MOVE,
            AuditAction.FOLDER_MOVE,
            AuditAction.FILE_RENAME,
            AuditAction.FOLDER_RENAME,
            AuditAction.FILE_DOWNLOAD,
            AuditAction.FILE_SHARE
        ]
    }
]