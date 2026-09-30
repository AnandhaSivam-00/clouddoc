import { Server } from "socket.io";

import { logger } from "../config/logger.config";
import { getWebsocket } from "../config/websocket.config";

// Emit event to a specific user
export const emitToUser = (userId: string, event: string, data: any): boolean => {
    const websocket: Server | null = getWebsocket();
    if (!websocket) {
        logger.error("Socket.io not initialized - cannot emit to user");
        return false;
    }

    const userRoom = `user_${userId}`;
    try {
        websocket.to(userRoom).emit(event, data);

        // logger.debug(`Event emitted to user ${userId}`, {
        //     event,
        //     room: userRoom,
        //     dataKeys: Object.keys(data),
        // });

        return true;
    }
    catch (error: any) {
        logger.error("Error emitting to user", {
            userId,
            event,
            error: error.message,
        });
        return false;
    }
};

// Emit event to multiple users
export const emitToUsers = (userIds: string[], event: string, data: any): void => {
    const websocket: Server | null = getWebsocket();
    if (!websocket) {
        logger.error("Socket.io not initialized - cannot emit to users");
        return;
    }

    userIds.forEach(userId => {
        emitToUser(userId, event, data);
    });
};

// Broadcast event to all connected clients
export const broadcast = (event: string, data: any): void => {
    const websocket: Server | null = getWebsocket();
    if (!websocket) {
        logger.error("Socket.io not initialized - cannot broadcast");
        return;
    }

    try {
        websocket.emit(event, data);
        logger.debug(`Event broadcasted to all clients`, { event });
    }
    catch (error: any) {
        logger.error("Error broadcasting event", {
            event,
            error: error.message,
        });
    }
};

// Get count of connected clients
export const getConnectedClientsCount = async (): Promise<number> => {
    const websocket: Server | null = getWebsocket();
    if (!websocket) {
        return 0;
    }

    try {
        const sockets = await websocket.fetchSockets()
        return sockets.length;
    }
    catch (error: any) {
        logger.error("Error getting connected clients count", { error: error.message });
        return 0;
    }
};

// Check if user is connected
export const isUserConnected = async (userId: string): Promise<boolean> => {
    const websocket: Server | null = getWebsocket();
    if (!websocket) {
        logger.error("Socket.io not initialized - cannot check user connection");
        return false;
    }

    try {
        // logger.debug("Checking user connection", { userId });
        const socketsInRoom = await websocket.in(`user_${userId}`).fetchSockets();
        return socketsInRoom.length > 0;
    }
    catch (error: any) {
        logger.error("Error checking user connection", {
            userId,
            error: error.message,
        });
        return false;
    }
};

// Cleanup and close Socket.io server
export const close = async (): Promise<void> => {
    const websocket: Server | null = getWebsocket();
    if (!websocket) {
        return;
    }

    try {
        await new Promise<void>((resolve) => {
            websocket!.close(() => {
                logger.info("Socket.io server closed");
                resolve();
            });
        });
    }
    catch (error: any) {
        logger.error("Error closing Socket.io server", { error: error.message });
    }
};