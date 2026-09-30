import { Router } from "express";
import { 
    getNotifications, 
    getVapidPublicKey, 
    subscribe, 
    unsubscribe
} from "../controllers/notification.controller";

export const notificationRouters: Router = Router();

// Get the notification history
notificationRouters.get("/", getNotifications);

// For Web-push notifications
// Get the Vapid public key
notificationRouters.get('/vapid-public-key', getVapidPublicKey);

// Subscribe to push notifications
notificationRouters.post('/subscribe', subscribe);

// Unsubscribe from push notifications
notificationRouters.delete('/unsubscribe', unsubscribe);