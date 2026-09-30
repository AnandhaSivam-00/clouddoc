import webPush from 'web-push';

const vapidKeys = webPush.generateVAPIDKeys();

const eeeee = `VAPID_PUBLIC_KEY=${vapidKeys.publicKey} -- VAPID_PRIVATE_KEY=${vapidKeys.privateKey}`;

console.log(eeeee.trim());

// npx ts-node scripts/generate-vapid-keys.ts