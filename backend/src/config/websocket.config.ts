import { Server as HttpServer } from "http";
import { Server } from "socket.io";
import jwt from "jsonwebtoken";

import { logger } from "./logger.config";
import { DecodedTokenType } from "../utils/types";
import { AuthenticatedSocket } from "./types";
import { parseCookies } from "../utils";


let websocket: Server | null = null;

// Initialize Socket.io server
export const init = (server: HttpServer): Server => {
    if(websocket) {
        logger.warn("Socket.io already initialized");
        return websocket;
    }

    websocket = new Server(server, {
        cors: {
            origin: `${process.env.FRONTEND_BASE_URL}/api/${process.env.API_BASE_VERSION}` || "http://localhost:3000",
            methods: ["GET", "POST"],
            credentials: true,
        },
        transports: ["websocket", "polling"],
        pingTimeout: 60000,
        pingInterval: 25000,
        allowEIO3: true
    });

    // Authentication middleware
    websocket.use((socket: AuthenticatedSocket, next) => {
        try {
            const cookies = parseCookies(socket.handshake.headers.cookie || "");
            // logger.debug(`Before parsing cookies: ${socket.handshake.headers.cookie}`)

            const token = cookies || socket.handshake.auth.token || socket.handshake.headers.authorization?.replace("Bearer ", "");
            // logger.debug(`Token parsing result: ${token}`)

            if(!token) {
                logger.warn("WebSocket connection attempt without token", {
                    socketId: socket.id,
                    ip: socket.handshake.address,
                });
                return next(new Error("Authentication token missing"));
            }

            const decoded = jwt.verify(token, process.env.JWT_ACCESS_TOKEN_SECRET!) as DecodedTokenType;

            // Attach user info to socket
            socket.userId = decoded.userId.toString();
            socket.role = decoded.role;

            logger.info("WebSocket authentication successful", {
                socketId: socket.id,
                userId: socket.userId,
                role: socket.role,
            });

            next();
        }
        catch(error: any) {
            logger.error("WebSocket authentication failed", {
                socketId: socket.id,
                error: error.message,
            });
            next(new Error("Authentication failed"));
        }
    });

    // Connection handler
    websocket.on("connection", (socket: AuthenticatedSocket) => {
        const userId = socket.userId!;

        logger.info("WebSocket client connected", {
            socketId: socket.id,
            userId,
            role: socket.role,
        });

        // Join user-specific room
        const userRoom = `user_${userId}`;
        socket.join(userRoom);

        logger.debug(`User ${userId} joined room: ${userRoom}`, { socketId: socket.id });

        // Handling ping from client
        socket.on("ping", () => {
            socket.emit("pong", { timestamp: Date.now() });
            logger.debug("Ping received from client", { socketId: socket.id });
        });

        // Handling custom events
        socket.on("subscribe", (data: { room: string }) => {
            if(data.room && data.room.startsWith("user_") && data.room === userRoom) {
                socket.join(data.room);
                logger.debug(`User ${userId} subscribed to room: ${data.room}`);
            }
        });

        socket.on("unsubscribe", (data: { room: string }) => {
            if(data.room) {
                socket.leave(data.room);
                logger.debug(`User ${userId} unsubscribed from room: ${data.room}`);
            }
        });

        // Handling disconnect and websocket errors
        socket.on("disconnect", (reason) => {
            logger.info("WebSocket client disconnected", {
                socketId: socket.id,
                userId,
                reason,
            });
        });

        socket.on("error", (error) => {
            logger.error("WebSocket error", {
                socketId: socket.id,
                userId,
                error: error.message,
            });
        });

        socket.emit("connected", {
            message: "Successfully connected to notifications",
            userId,
            timestamp: Date.now(),
        });
    });

    logger.info("Socket.io server initialized successfully");
    return websocket;
};

// Get Socket.io instance
export const getWebsocket = () => websocket;