import { User } from "../models/user.model";

import { logger } from "./logger.config";

import { 
    determineRecipients, 
    buildNotificationMessage,
    buildEmailMessage,
    sendEmails 
} from "../services/notification.service";
import { emitToUser, isUserConnected } from "../services/websocket.service";

import { notificationEventEmitter } from "./notification.events";
import { AuditCreatedEventPayload } from "./types";
import { ResourceType } from "../utils/enums/audit.enum";
import { NotificationData, RecipientInfo } from "../services/types";
import { shouldSendEmail, shouldSendInBrowserNotification } from "../utils";
import { sendPushNotification } from "../services/webpush.service";

// Initialize notification event listeners
export const initializeNotificationListeners = (): void => {
    logger.info('Initializing notification event listeners...');

    notificationEventEmitter.onAuditCreated(async (payload: AuditCreatedEventPayload) => {
        try {
            // Only process successful operations
            if(payload.status !== 'success') {
                logger.debug(`Skipping notification for failed operation: ${payload.action}`);
                return;
            }

            // Get actor name for message
            const performer = await User.findById(payload.userId).select('firstName lastName').lean();
            const performerName = performer ? `${performer.firstName} ${performer.lastName}` : 'A user';

            // logger.debug(`Processing notification for action: ${payload.action}`, {
            //     userId: payload.userId,
            //     resourceId: payload.resourceId,
            //     resourceType: payload.resourceType
            // });

            // Handle AUTH resource type
            if(payload.resourceType === ResourceType.AUTH) {
                await handleAuthNotification(payload);
                return;
            }

            // Handle regular resource notifications
            await handleResourceNotification(payload, performerName);

        } 
        catch(error: any) {
            logger.error('Error processing notification event:', {
                error: error.message,
                stack: error.stack,
                payload: {
                    action: payload.action,
                    userId: payload.userId,
                    resourceId: payload.resourceId,
                },
            });
        }
    });

    logger.info('Notification event listeners initialized successfully');
};

// Handle notifications for authentication-related events
const handleAuthNotification = async (payload: AuditCreatedEventPayload): Promise<void> => {
    const loggedUser = await User.findById(payload.userId)
        .select('firstName lastName email role twoFactor.enabled isActive')
        .lean();

    if(!loggedUser) {
        logger.warn('No user found for auth notification - Anonymous action performed');
        return;
    }
    const fullName = `${loggedUser.firstName} ${loggedUser.lastName}`;
    // Send email if configured
    if(shouldSendEmail(payload.action)) {
        const message = buildEmailMessage(payload, fullName);
        await sendEmails({
            userId: loggedUser._id.toString(),
            email: loggedUser.email,
            name: fullName,
            role: loggedUser.role,
        },
        payload,
        message);
        logger.info('Email notification sent for auth action', {
            action: payload.action,
            userId: loggedUser._id.toString(),
        });
    }
}

// Handle notifications for resource-related events (files, folders, permissions, etc.)
const handleResourceNotification = async(
    payload: AuditCreatedEventPayload,
    performerName: string
): Promise<void> => {
    // Determine who should receive notifications
    const recipients = await determineRecipients(payload);

    if(recipients.length === 0) {
        logger.debug(`No recipients found for action: ${payload.action}`);
        return;
    }

    logger.info(`Found ${recipients.length} recipient(s) for notification`, {
        action: payload.action,
        recipients: recipients.map((r) => r.email),
        types: recipients.map((r) => typeof r.userId)
    });

    // Send in-browser notifications
    if(shouldSendInBrowserNotification(payload.action)) {
        await sendInBrowserNotifications(recipients, payload, performerName);
    }

    // Send email notifications
    if(shouldSendEmail(payload.action)) {
        await sendEmailNotifications(recipients, payload, performerName);
    }

    logger.info(`Notifications processed successfully for action: ${payload.action}`, {
        recipientCount: recipients.length
    });
}

// Send in-browser notifications via WebSocket
const sendInBrowserNotifications = async (
    recipients: RecipientInfo[],
    payload: AuditCreatedEventPayload,
    performerName: string
): Promise<void> => {
    
    for (const recipient of recipients) {
        const message = buildNotificationMessage(payload, performerName, recipient);

        // Build notification data
        let notificationData: NotificationData = {
            id: payload.timestamp.getTime().toString(),
            action: payload.action,
            resourceType: payload.resourceType,
            resourceId: payload.resourceId || null,
            resourceName: payload.resourceName,
            performerName,
            message: {
                notifyMessage: message.notifyText,
                browserMessage: message.plainText,
                urlToOpen: message.urlToOpen,
            },
            timestamp: payload.timestamp,
            status: payload.status,
        };
        
        try {  
            // Check if user is connected via WebSocket
            const isConnected = await isUserConnected(recipient.userId);

            if(!isConnected) {
                logger.debug(`User ${recipient.userId} not connected - skipping in-browser notification`);
                throw new Error('User not connected via WebSocket');
            }
 
            // Emit the notification
            emitToUser(recipient.userId, 'notification:new', notificationData);
            
            logger.info('Real-time notification sent via WebSocket', {
                recipientId: recipient.userId,
                recipientEmail: recipient.email,
                action: payload.action,
            });
        } 
        catch(error: any) {
            logger.error('Error sending notification', {
                recipientId: recipient.userId,
                error: error.message,
            });

            // If the user is not connected via Websocket - then send via Web Push as fallback (if they have subscriptions)
            logger.debug('User not connected via WebSocket, attempting Web Push', {
                recipientId: recipient.userId
            });

            const result = await sendPushNotification(
                recipient.userId,
                notificationData
            );

            if(result.sent > 0) {
                logger.info('Push notification sent as fallback', {
                    recipientId: recipient.userId,
                    sent: result.sent,
                    failed: result.failed
                });
            }
            else {
                logger.warn('No push subscriptions available for offline user', { recipientId: recipient.userId });
            }
        }
    }
}

// Send email notifications to recipients
const sendEmailNotifications = async (
    recipients: RecipientInfo[],
    payload: AuditCreatedEventPayload,
    performerName: string
): Promise<void> => {
    for(const recipient of recipients) {
        try {
            const message = buildEmailMessage(payload, performerName, recipient);
            await sendEmails(recipient, payload, message);

            logger.info('Email notification sent', {
                recipientId: recipient.userId,
                recipientEmail: recipient.email,
                action: payload.action,
            });
        } 
        catch(error: any) {
            logger.error('Error sending email notification', {
                recipientId: recipient.userId,
                recipientEmail: recipient.email,
                error: error.message,
            });
        }
    }
}

// Cleanup function to remove listeners
export const cleanupNotificationListeners = (): void => {
    logger.info('Cleaning up notification event listeners...');
    notificationEventEmitter.removeAllListeners();
    logger.info('Notification event listeners cleaned up');
};