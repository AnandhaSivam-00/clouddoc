// Service worker lifecycle management and registration.

// Registration
// First need to check if the browser supports service workers
// The registration part is done in the web application's entry point (e.g., index.tsx or main.ts).


// Installation
self.addEventListener("install", (event) => {
    console.log("Service worker installed");
    self.skipWaiting(); // Activate worker immediately
})

// Activation
self.addEventListener("activate", (event) => {
    console.log("Service worker activated");
    event.waitUntil(self.clients.claim()); // Take control of all clients immediately
})

self.addEventListener("push", (event) => {
    if(!event.data) {
        console.log("Push event received with no data");
        return;
    }

    const data = event.data.json();
    const title = data.title || `New Notification from CloudDoc`;
    const options = {
        body: data.body,
        icon: data.icon || '/image.png',
        badge: data.badge || '/badge.png', // Must be no color or transparent background with white pixels
        // image: data?.image, // Hero image below the text
        data: data.data || {},
        actions: data.actions || [
            { action: 'view', title: 'View' },
            { action: 'dismiss', title: 'Dismiss' }
        ],
        tag: data.action,
        requireInteraction: false,
        vibrate: [200, 100, 200]
    }

    event.waitUntil(self.registration.showNotification(title, options));

    // event.waitUntil(
    //     self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
    //         for(const client of clientList) {
    //             client.focus();
    //             client.postMessage({
    //                 type: 'notification-received',
    //                 data: data.data
    //             });
    //             return;
    //         }
    //     })
    // );
})

self.addEventListener("notificationclick", (event) => {
    event.notification.close(); // Close the notification when clicked

    if(event.action === 'dismiss') {
        return;
    }

    event.waitUntil(
        self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((clientList) => {
            const data = event.notification.data;
            const urlToOpen = data.message?.urlToOpen;

            // Check if there's already a window/tab open with the target URL
            for(const client of clientList) {
                if(client.url.includes(self.location.origin) && 'focus' in client) {
                    client.focus();
                    client.postMessage({
                        type: 'notification-click',
                        data: data
                    });
                    return;
                }
            }

            // No window open, open a new one
            if(self.clients.openWindow) {
                return self.clients.openWindow(urlToOpen);
            }
        })
    );
})

// Handle messages from the main thread
self.addEventListener("message", (event) => {
    console.log("Message received in service worker:", event.data);

    if(event.data.type === 'skipWaiting') {
        self.skipWaiting();
    }
});