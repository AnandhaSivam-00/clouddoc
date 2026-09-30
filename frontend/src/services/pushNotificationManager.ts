import { api } from './api';

class PushNotificationManager {
    private registration: ServiceWorkerRegistration | null = null;
    private vapidPublicKey: string | null = null;

    // Initialize the push notification manager
    async initialize(): Promise<boolean> {
        try {
            if(!('serviceWorker' in navigator)) {
                console.warn('Service Workers not supported');
                return false;
            }

            if(!('PushManager' in window)) {
                console.warn('Push Manager not supported');
                return false;
            }

            this.registration = await navigator.serviceWorker.register('/sw.js', { scope: '/' });

            // console.log('Service Worker registered: ', this.registration);

            // Wait for service worker to be ready
            await navigator.serviceWorker.ready;

            // Get VAPID public key from server
            await this.fetchVapidPublicKey();

            return true;
        }
        catch(error: any) {
            console.error('Service Worker registration failed: ', error);
            return false;
        }
    }

    // Request notification permission
    async requestPermission(): Promise<NotificationPermission> {
        if(!('Notification' in window)) {
            console.error('This browser does not support notifications.');
            return 'denied';
        }

        if(Notification.permission === 'granted') {
            return 'granted';
        }

        if(Notification.permission === 'denied') {
            return 'denied';
        }

        const permission = await Notification.requestPermission();
        return permission;
    }

    // Subscribe to push notifications
    async subscribe(): Promise<boolean> {
        try {
            if(!this.registration) {
                throw new Error('Service Worker registration not found.');
            }

            if(!this.vapidPublicKey) {
                throw new Error('VAPID public key not found.');
            }

            // Request permission
            const permission = await this.requestPermission();

            if(permission !== 'granted') {
                // console.log('Notification permission not granted.');
                return false;
            }

            // Check for existing subscription
            let subscription = await this.registration.pushManager.getSubscription();

            if(!subscription) {
                subscription = await this.registration.pushManager.subscribe({
                    userVisibleOnly: true,
                    applicationServerKey: this.urlBase64ToUint8Array(this.vapidPublicKey).buffer as ArrayBuffer
                });
                // console.log('New push subscription created:', subscription);
            }
            else {
                // console.log('Existing push subscription found:', subscription);
            }

            // Send subscription to the server
            await this.sendSubscriptionToServer(subscription);
            
            return true;

        }
        catch(error: any) {
            console.error('Failed to subscribe to push notifications: ', error);
            return false;
        }
    }

    async unsubscribe(): Promise<boolean> {
        try {
            if(!this.registration) {
                return false;
            }

            const subscription = await this.registration.pushManager.getSubscription();

            if(!subscription) {
                return false;
            }
            
            // Remove subscription from the server
            await api.post('/notify/unsubscribe', { endpoint: subscription.endpoint });

            // Unsubscribe from push notifications locally
            await subscription.unsubscribe();

            // console.log('Unsubscribed from push notifications');
            return true;
        }
        catch(error: any) {
            console.error('Failed to unsubscribe from push notifications: ', error);
            return false;
        }
    }

    // Check if the user is already subscribed to push notifications
    async isSubscribed(): Promise<boolean> {
        try {
            if(!this.registration) {
                return false;
            }

            const subscription = await this.registration.pushManager.getSubscription();
            return subscription !== null;
        }
        catch(error: any) {
            console.error('Failed to check subscription status: ', error);
            return false;
        }
    }

    // Send the subscription object to the server
    private async sendSubscriptionToServer(subscription: PushSubscription): Promise<void> {
        const subscriptionData = {
            endpoint: subscription.endpoint,
            keys: {
                p256dh: this.arrayBufferToBase64(subscription.getKey('p256dh')),
                auth: this.arrayBufferToBase64(subscription.getKey('auth'))
            }
        }

        const response = await api.post('/notify/subscribe', subscriptionData);
        // console.log('Subscription sent to server:', response.data);
    }

    private async fetchVapidPublicKey(): Promise<void> {
        try {
            const response = await api.get('/notify/vapid-public-key');
            this.vapidPublicKey = response.data.data.publicKey;
            // console.log('Fetched VAPID public key');
        }
        catch(error: any) {
            console.error('Failed to fetch VAPID public key: ', error);
            throw error;
        }
    }

    // Helper function - Convert ArrayBuffer to Base64 string
    private arrayBufferToBase64(buffer: ArrayBuffer | null): string {
        if(!buffer) return '';

        const bytes = new Uint8Array(buffer);
        let binary = '';
        for(let i = 0; i < bytes.byteLength; i++) {
            binary += String.fromCharCode(bytes[i]);
        }
        return window.btoa(binary);
    }

    // Helper function - Convert VAPID public key to Uint8Array
    private urlBase64ToUint8Array(base64String: string): Uint8Array {
        const padding = '='.repeat((4 - base64String.length % 4) % 4);
        const base64 = (base64String + padding)
            .replace(/\-/g, '+')
            .replace(/_/g, '/');

        const rawData = window.atob(base64);
        const outputArray = new Uint8Array(rawData.length);

        for(let i = 0; i < rawData.length; ++i) {
            outputArray[i] = rawData.charCodeAt(i);
        }

        return outputArray;
    }
}

export const pushNotificationManager = new PushNotificationManager();