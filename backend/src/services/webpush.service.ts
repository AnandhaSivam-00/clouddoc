import webPush from 'web-push';
import { Types } from 'mongoose';

import { WebpushNotification } from '../models/webpush-notification.model';
import { logger } from '../config/logger.config';
import { NotificationData, WebpushSubscription } from './types';

// Flag to track if VAPID details have been set
let vapidInitialized = false;

// Initialize web-push with VAPID details
export const initializeVapid = () => {
    if (!vapidInitialized) {
        try {
            webPush.setVapidDetails(
                process.env.VAPID_EMAIL || 'mailto:blabla@clouddoc.com',
                process.env.VAPID_PUBLIC_KEY!,
                process.env.VAPID_PRIVATE_KEY!
            );
            vapidInitialized = true;
            logger.info('VAPID details initialized successfully');
        }
        catch (error: any) {
            logger.error('Failed to initialize VAPID details', {
                error: error.message
            });
            throw error;
        }
    }
};

// Send push notification to a specific user
export const sendPushNotification = async (
    userId: string,
    notificationData: NotificationData
): Promise<{ sent: number; failed: number }> => {
    const stats = { sent: 0, failed: 0 };

    try {
        // Initialize VAPID details if not already done
        initializeVapid();

        // Get all subscriptions for this user, (if tab is open)
        const subscriptions = await WebpushNotification.find({ userId: new Types.ObjectId(userId) }).lean();

        if (subscriptions.length === 0) {
            logger.debug('No push subscriptions found for user', { userId });
            return stats;
        }

        // Prepare notification payload
        const payload = JSON.stringify({
            title: 'CloudDoc',
            body: notificationData.message.browserMessage || notificationData.message.notifyMessage,
            icon: '/image.png',
            // badge: '/badge.png',
            tag: `clouddoc-${notificationData.id}`,
            data: { ...notificationData },
            actions: [
                {
                    action: 'view',
                    title: 'View Details'
                },
                {
                    action: 'dismiss',
                    title: 'Dismiss'
                }
            ]
        });

        // Send to all user's subscriptions
        const sendPromises = subscriptions.map(async (subscription) => {
            try {
                await webPush.sendNotification(
                    {
                        endpoint: subscription.endpoint,
                        keys: {
                            p256dh: subscription.keys.p256dh,
                            auth: subscription.keys.auth
                        }
                    },
                    payload,
                    {
                        TTL: 24 * 60 * 60, // 24 hours
                        urgency: 'high'
                    }
                );

                // Update last used timestamp
                await WebpushNotification.updateOne(
                    { _id: subscription._id },
                    { lastUsed: new Date() }
                );

                stats.sent++;
                logger.debug('Push notification sent successfully', {
                    userId,
                    endpoint: subscription.endpoint.substring(0, 50) + '...'
                });
            }
            catch (error: any) {
                stats.failed++;

                // Handle expired/invalid subscriptions
                if (error.statusCode === 410 || error.statusCode === 404) {
                    logger.warn('Push subscription expired or invalid, removing', {
                        userId,
                        endpoint: subscription.endpoint.substring(0, 50) + '...',
                        statusCode: error.statusCode
                    });
                    await WebpushNotification.deleteOne({ _id: subscription._id });
                }
                else {
                    logger.error('Failed to send push notification', {
                        userId,
                        error: error.message,
                        statusCode: error.statusCode
                    });
                }
            }
        });

        await Promise.allSettled(sendPromises);

        logger.info('Push notifications sent', {
            userId,
            sent: stats.sent,
            failed: stats.failed,
            total: subscriptions.length
        });

        return stats;
    }
    catch (error: any) {
        logger.error('Error sending push notifications', {
            userId,
            error: error.message
        });
        return stats;
    }
};

// Clean up old/unused subscriptions
export const cleanupOldSubscriptions = async (daysOld: number = 30): Promise<number> => {
    try {
        const cutoffDate = new Date();
        cutoffDate.setDate(cutoffDate.getDate() - daysOld);

        const result = await WebpushNotification.deleteMany({
            $or: [
                { lastUsed: { $lt: cutoffDate } },
                { lastUsed: null, createdAt: { $lt: cutoffDate } }
            ]
        });

        logger.info('Cleaned up old push subscriptions', {
            deleted: result.deletedCount,
            daysOld
        });

        return result.deletedCount || 0;
    }
    catch (error: any) {
        logger.error('Failed to cleanup old subscriptions', {
            error: error.message
        });
        return 0;
    }
};