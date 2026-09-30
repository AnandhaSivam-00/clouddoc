import { logger } from "../config/logger.config";

import { User } from "../models/user.model";
import { File } from "../models/file.model";
import { Folder } from "../models/folder.model";

import { getRulesForAction } from "../utils";

import { AuditCreatedEventPayload } from "../config/types";
import { EmailMapOutputFormat, MailContentType, NotificationMapOutputFormat, RecipientInfo, RecipientInfoRaw } from "./types";
import { AuditAction, ResourceType } from "../utils/enums/audit.enum";
import { pushToEmailQueue } from "../queues/email.queue";

import { getLoginTemplate } from "../utils/emailtemplates/loginTemplate";
import { getPermissionGrantTemplate } from "../utils/emailtemplates/permissionGrantTemplate";
import { getPermissionRevokeTemplate } from "../utils/emailtemplates/permissionRevokeTemplate";
import { getPermissionUpdateTemplate } from "../utils/emailtemplates/permissionUpdateTemplate";
import { Permissions } from "../utils/enums/permissions.enum";


const actionMap: Record<any, string> = {
    [AuditAction.FILE_CREATE]: 'created a file',
    [AuditAction.FILE_UPLOAD]: 'uploaded a file',
    [AuditAction.FILE_DELETE]: 'deleted a file',
    [AuditAction.FILE_HARD_DELETE]: 'permanently deleted a file',
    [AuditAction.FILE_RENAME]: 'renamed a file',
    [AuditAction.FILE_MOVE]: 'moved a file',
    [AuditAction.FILE_UPDATE]: 'updated a file',
    [AuditAction.FILE_DOWNLOAD]: 'downloaded a file',
    [AuditAction.FILE_VIEW]: 'viewed a file',
    [AuditAction.FILE_SHARE]: 'shared a file',
    [AuditAction.FILE_SHARE_UPDATE]: 'updated a shared file',
    [AuditAction.FILE_SHARE_DELETE]: 'deleted a shared file',

    [AuditAction.FOLDER_CREATE]: 'created a folder',
    [AuditAction.FOLDER_DELETE]: 'deleted a folder',
    [AuditAction.FOLDER_HARD_DELETE]: 'permanently deleted a folder',
    [AuditAction.FOLDER_RENAME]: 'renamed a folder',
    [AuditAction.FOLDER_MOVE]: 'moved a folder',

    [AuditAction.PERMISSION_GRANT]: 'granted permission(s)',
    [AuditAction.PERMISSION_REVOKE]: 'removed permission(s)',
    [AuditAction.PERMISSION_UPDATE]: 'updated permission(s)',
    [AuditAction.PERMISSION_DENIED]: 'was denied due to insufficient permissions',

    [AuditAction.USER_CREATE]: 'created a user',
    [AuditAction.USER_UPDATE]: 'updated a user',
    [AuditAction.USER_DELETE]: 'deleted a user',

    [AuditAction.LOGIN_SUCCESS]: 'logged in successfully',
    [AuditAction.LOGIN_FAILURE]: 'failed to log in',
    [AuditAction.LOGOUT]: 'logged out',
    [AuditAction.TOKEN_REFRESH]: 'refreshed token',
};

// Determining the recipients for the both emails and in-browser notifications
export const determineRecipients = async (auditLog: AuditCreatedEventPayload): Promise<RecipientInfo[]> => {
    try {
        const rules = getRulesForAction(auditLog.action);
        if(rules.length === 0) {
            return [];
        }

        // Get the user who performed the action
        const performer = await User.findById(auditLog.userId).lean();
        if(!performer) {
            logger.warn(`Actor user not found: ${auditLog.userId}. Please inform the developer about the Stranger actions`); 
            return [];
        }

        const recipients = new Map<string, RecipientInfo>();

        // Function to add a recipient
        const addRecipient = async (user: string | RecipientInfoRaw) => {
            if(typeof user === 'object') {
                if(user._id.toString() === auditLog.userId.toString()) {
                    return;
                }
                if(recipients.has(user._id.toString())) {
                    return;
                }

                recipients.set(user.toString(), {
                    userId: user._id.toString(),
                    email: user.email,
                    name: user.firstName + " " + user.lastName,
                    role: user.role
                });
            }
            else {
                if(user === auditLog.userId.toString()) {
                    return;
                }
                if(recipients.has(user)) {
                    return;
                }

                const data = await User.findById(user).select('_id email firstName lastName role').lean();
                if(data) {
                    recipients.set(user.toString(), {
                        userId: data._id.toString(),
                        email: data.email,
                        name: data.firstName + " " + data.lastName,
                        role: data.role
                    });
                    // logger.debug(`Recipients Number: ${user._id.toString()}`);
                }
            }

        }

        // Get the resource creator if needed
        let resourceCreator: RecipientInfoRaw | null = null;
        if(auditLog.resourceId && auditLog.resourceType !== 'auth') {
            if(auditLog.resourceType === 'file') {
                const file = await File.findById(auditLog.resourceId)
                    .select('createdBy')
                    .populate<{ createdBy: RecipientInfoRaw }>('createdBy', '_id firstName lastName email role')
                    .lean();
                resourceCreator = file?.createdBy ? file.createdBy : null;
            }
            else if(auditLog.resourceType === 'folder') {
                const folder = await Folder.findById(auditLog.resourceId)
                    .select('createdBy')
                    .populate<{ createdBy: RecipientInfoRaw }>('createdBy', '_id firstName lastName email role')
                    .lean();
                resourceCreator = folder?.createdBy ? folder.createdBy : null;
            }
            else if(auditLog.resourceType === 'permission') {
                if(auditLog.details?.metadata?.resourceType && auditLog.details?.metadata?.resourceType === 'file') {
                    const file = await File.findById(auditLog.resourceId)
                        .select('createdBy')
                        .populate<{ createdBy: RecipientInfoRaw }>('createdBy', '_id firstName lastName email role')
                        .lean();
                    resourceCreator = file?.createdBy ? file.createdBy : null;
                }
                else if(auditLog.details?.metadata?.resourceType && auditLog.details?.metadata?.resourceType === 'folder') {
                    const folder = await Folder.findById(auditLog.resourceId)
                        .select('createdBy')
                        .populate<{ createdBy: RecipientInfoRaw }>('createdBy', '_id firstName lastName email role')
                        .lean();
                    resourceCreator = folder?.createdBy ? folder.createdBy : null;
                }
            }
        }

        // Targeting the user for the permission operations
        const targetUserId = auditLog.details?.metadata?.targetUserId || null;

        // Notify the target user
        if(targetUserId && Array.isArray(targetUserId)) {
            for(const id of targetUserId) {
                await addRecipient(id.toString());
            }
        }
        else if(targetUserId) {
            await addRecipient(targetUserId.toString());
        }
        // logger.debug(`Target user: ${targetUserId} - ${auditLog.details?.metadata?.resourceType} - ${auditLog.details?.metadata?.resourceType.includes('permission')}`)

        // Processing the rule
        for(const rule of rules) {
            if(rule.conditions?.performedByRole) {
                if(!rule.conditions.performedByRole.includes(performer.role)) {
                    continue;
                }
            }

            // Only notify resource owner
            if(rule.conditions?.checkResourceOwnership && resourceCreator) {
                await addRecipient(resourceCreator);
            } 
        }

        return Array.from(recipients.values());
    }
    catch(error: any) {
        logger.error(`Error determining notification recipients: ${error.message}`);
        return [];
    }
}

// Building the token texts like the actionText and resourceText
export const buildingTokenTexts = (auditLog: AuditCreatedEventPayload) => {
    const actionText = actionMap[auditLog.action] || 'performed an action';
    const resourceText = auditLog.resourceName ? `"${auditLog.resourceName}"` : auditLog.resourceType !== 'auth' 
      ? `a ${auditLog.resourceType}` 
      : '';

    return { actionText, resourceText };
}

// Build a human-readable notification message
export const buildNotificationMessage = (
    auditLog: AuditCreatedEventPayload,
    actorName: string,
    recipient?: RecipientInfo
): NotificationMapOutputFormat => {
    const { actionText, resourceText } = buildingTokenTexts(auditLog);
    let plainText = '', notifyText = '', urlToOpen = `${process.env.FRONTEND_BASE_URL}/${recipient?.role}`;

    //   logger.debug("Notification data checking: ", auditLog);

    switch(auditLog.resourceType) {
        case ResourceType.PERMISSION:
            plainText = `${actorName} ${actionText} on the ${auditLog?.details?.metadata?.resourceType} named ${resourceText ? ' ' + resourceText : ''} on ${process.env.WEB_APPLICATION_NAME}.`;

            if(auditLog.action === AuditAction.PERMISSION_REVOKE) {
                notifyText = `${actorName} ${actionText} on the ${auditLog?.details?.metadata?.resourceType} ${resourceText ? resourceText : ''}.`
                urlToOpen += '/access';
            }
            else if(auditLog.action === AuditAction.PERMISSION_DENIED) {
                notifyText = `Your operation on the ${auditLog?.details?.metadata?.resourceType} ${resourceText ? resourceText : ''} ${actionText}`
                urlToOpen += '/access';
            }
            else if(auditLog.action === AuditAction.PERMISSION_GRANT) {
                notifyText = `${actorName} ${actionText} on the ${auditLog?.details?.metadata?.resourceType} ${resourceText ? resourceText : ''}
                ${auditLog?.details?.metadata?.expireAt ? ' with limited timespan.' : '.'}
            `
                if(auditLog?.details?.newValues?.actions.includes(Permissions.FOLDER_MANAGE_PERMISSIONS) || auditLog?.details?.newValues?.actions.includes(Permissions.FILE_MANAGE_PERMISSIONS)) {
                    urlToOpen += `/access?search=${auditLog.resourceName}&searchBy=resourceName&id=${auditLog.resourceId}`;
                }
                else {
                    urlToOpen += `/shared/${auditLog.resourceId}`;
                }
            }
            else {
                notifyText = `${actorName} ${actionText} on the ${auditLog?.details?.metadata?.resourceType} ${resourceText ? resourceText : ''}`
                urlToOpen += `/access?search=${auditLog.resourceName}&searchBy=resourceName&id=${auditLog.resourceId}`;
            }
            break;
        case ResourceType.AUTH:
            break;
        case ResourceType.FILE:
            switch(auditLog.action) {
                case AuditAction.FILE_CREATE:
                    plainText = `${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''}`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''}`
                    urlToOpen += `/folders/${auditLog.resourceId}`;
                    break;
                case AuditAction.FILE_MOVE:
                    plainText = `${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''} to new distination.`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''} from ${auditLog.details?.oldValues?.name} into new distination folder ${auditLog.details?.newValues?.name}`
                    urlToOpen += `/folders/${auditLog.resourceId}`;
                    break;
                case AuditAction.FILE_RENAME:
                    plainText = `${actorName} ${actionText} named "${auditLog.details?.oldValues?.name}"`
                    notifyText = `${actorName} ${actionText} "${auditLog.details?.oldValues?.name}" to ${resourceText ? ' ' + resourceText : ''}`
                    urlToOpen += `/folders/${auditLog.resourceId}`;
                    break;
                case AuditAction.FILE_DELETE:
                    plainText = `${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''}`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''} you can still see that deleted file.`
                    break;
                case AuditAction.FILE_HARD_DELETE:
                    plainText = `Caution! ${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''}`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''} you cannot recover that deleted file.`
                    break;
                case AuditAction.FILE_SHARE:
                    plainText = `Caution! ${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''} to ${auditLog.details?.metadata?.targetUserName}`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''} to ${auditLog.details?.metadata?.targetUserNames?.length > 1
                            ? `${auditLog.details.metadata.targetUserNames.length} users`
                            : `"${auditLog.details?.metadata?.targetUserNames?.[0]}"`}`
                    urlToOpen += `/dashboard?goto=#shared-for-you`;
                    break;
                case AuditAction.FILE_SHARE_UPDATE:
                    plainText = `Caution! ${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''}, Go to dashboard for more details.`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''}`
                    urlToOpen += `/dashboard?goto=#shared-for-you`;
                    break;
                case AuditAction.FILE_SHARE_DELETE:
                    plainText = `Caution! ${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''}`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''}`
                    urlToOpen += `/dashboard?goto=#shared-for-you`;
                    break;
                case AuditAction.FILE_DOWNLOAD:
                    plainText = `Caution! ${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''}`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''}`
                    urlToOpen += `/folders/${auditLog.resourceId}`;
                default:
                    plainText = `${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''}`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''}`
                    break;
            }
            break;
        case ResourceType.FOLDER:
            switch (auditLog.action) {
                case AuditAction.FOLDER_CREATE:
                    plainText = `${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''}`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''}`
                    urlToOpen += `/folders/${auditLog.resourceId}`;
                    break;
                case AuditAction.FOLDER_MOVE:
                    plainText = `${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''} to new distination.`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''} from ${auditLog.details?.oldValues?.name} into new distination folder ${auditLog.details?.newValues?.name}`
                    urlToOpen += `/folders/${auditLog.resourceId}`;
                    break;
                case AuditAction.FOLDER_RENAME:
                    plainText = `${actorName} ${actionText} named "${auditLog.details?.oldValues?.name}"`
                    notifyText = `${actorName} ${actionText} "${auditLog.details?.oldValues?.name}" to ${resourceText ? ' ' + resourceText : ''}`
                    urlToOpen += `/folders/${auditLog.resourceId}`;
                    break;
                case AuditAction.FOLDER_DELETE:
                    plainText = `${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''}`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''} you can still see that deleted folder.`
                    break;
                case AuditAction.FOLDER_HARD_DELETE:
                    plainText = `${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''}`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''} you cannot recover that deleted folder.`
                    break
                default:
                    plainText = `${actorName} ${actionText} named ${resourceText ? ' ' + resourceText : ''}`
                    notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''}`
                    break;
            }
            break;
        default:
            plainText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''} on ${process.env.WEB_APPLICATION_NAME}.`;
            notifyText = `${actorName} ${actionText} ${resourceText ? ' ' + resourceText : ''} on ${process.env.WEB_APPLICATION_NAME}.`;
            break;
    }

    return { plainText, notifyText, urlToOpen };
};

// Build a email message and html templates
export const buildEmailMessage = (
    auditLog: AuditCreatedEventPayload,
    actorName: string,
    reciptions?: RecipientInfo
): EmailMapOutputFormat => {
    let subject = '', htmlContent = '';
    const { actionText } = buildingTokenTexts(auditLog);

    // logger.debug("Notification data checking: ", auditLog);

    switch(auditLog.resourceType) {
        case ResourceType.PERMISSION:
            subject = `${actorName} ${actionText} on the respective resource`

            if(auditLog.action === AuditAction.PERMISSION_REVOKE) {
                htmlContent = getPermissionRevokeTemplate(actorName, auditLog, reciptions);
            }
            else if(auditLog.action === AuditAction.PERMISSION_DENIED) {
            }
            else {
                htmlContent = auditLog.action === AuditAction.PERMISSION_GRANT ?
                    getPermissionGrantTemplate(actorName, auditLog, reciptions) :
                    getPermissionUpdateTemplate(actorName, auditLog, reciptions);
            }
            break;
        case ResourceType.AUTH:
            subject = `New login to your ${process.env.WEB_APPLICATION_NAME} account`
            htmlContent = getLoginTemplate(actorName, auditLog, reciptions);
            break;
        case ResourceType.FILE:
            subject = `${actorName} ${actionText} where you have a ownership.`
            break;
        case ResourceType.FOLDER:
            subject = `${actorName} ${actionText} where you have a ownership.`
            break;
        default:
            subject = `${actorName} ${actionText}`;
            break;
    }

    return { subject, htmlContent }
}

// Sending emails to the reciptions
export const sendEmails = async (
    recipient: RecipientInfo,
    payload: AuditCreatedEventPayload,
    message: EmailMapOutputFormat
) => {
    try {
        const mailContent: MailContentType = {
            sender: {
                email: process.env.BREVO_EMAIL as string,
                name: `${process.env.WEB_APPLICATION_NAME} Notifications`,
            },
            to: [{
                email: recipient.email,
                name: recipient.name
            }],
            subject: message.subject,
            htmlContent: message.htmlContent,
            headers: {
                'X-Notification-Type': payload.action,
                'X-Resource-Type': payload.resourceType,
                'X-Notification-ID': `${payload.timestamp.getTime()}-${recipient.userId}`,
            }
        };

        // Push to email queue
        await pushToEmailQueue(mailContent);

        logger.info(`Email notification queued successfully`, {
            recipientId: recipient.userId,
            recipientEmail: recipient.email,
            action: payload.action,
            subject: message.subject
        });
    }
    catch (error: any) {
        logger.error('Error queuing email notification', {
            recipientId: recipient.userId,
            recipientEmail: recipient.email,
            error: error.message,
            stack: error.stack
        });
    }
}
