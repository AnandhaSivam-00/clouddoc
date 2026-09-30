// Only for the websocket notifications
export const pushBrowserNotification = (data: any) => {
    const notification = new Notification('CloudDoc', { 
        body: data.message.browserMessage,
        icon: '/image.png',
        // vibrate: [200, 100, 200]
        tag: 'clouddoc-notification'
    });

    // close the notification after 10 seconds
    setTimeout(() => { notification.close() }, 10 * 1000);
}