import dotenv from "dotenv";
import http, { Server } from "node:http";
import mongoose from "mongoose";

import app from "./app";

import connectDB from "./config/connectDB";
import { logger } from "./config/logger.config";
import * as websocketConfig from "./config/websocket.config";

import * as websocketService from "./services/websocket.service";
import { schedulePermissionCleanup } from "./services/systemhealths/permission-cleanup.service";

import { initializeNotificationListeners } from "./config/notification.listener";

import { scheduleLogCleanup } from "./services/systemhealths/log-cleanup.service";
// import { cleanupOldSubscriptions } from "./services/webpush.service";


dotenv.config();
const PORT = process.env.PORT || 5000;

// Create HTTP server
const httpServer: Server = http.createServer(app);

// Initialize WebSocket
const io = websocketConfig.init(httpServer);
logger.info("WebSocket service initialized");

// Initialize notification listeners
initializeNotificationListeners();
logger.info("Notification system initialized");

// Run the permission cleanup (scheduled)
let cleanupInterval: NodeJS.Timeout | null = null;

// Start server
const startServer = async () => {
  try {
    await connectDB();
    logger.info("✅ Database connected successfully");
    logger.info(`🛡️ Database: ${mongoose.connection.name}`);

    // Cleanups
    scheduleLogCleanup();
    cleanupInterval = schedulePermissionCleanup(
      Number(process.env.PERMISSION_CLEANUP_INTERVAL) * 60000 || 60 * 60 * 1000
    );
    // setInterval(async () => {
    //   try {
    //     await cleanupOldSubscriptions(90);
    //   } 
    //   catch(error: any) {
    //     logger.error('Push subscription cleanup failed', { error: error.message });
    //   }
    // }, 24 * 60 * 60 * 1000); // Every 24 hours

    httpServer.listen(Number(PORT), "0.0.0.0", () => {
      logger.info(`🚀 Server is running on port ${PORT}`);
      logger.info(`🌐 WebSocket server ready for connections`);
      logger.info(`📝 Environment: ${process.env.NODE_ENV || "dev"}`);
      // logger.info(`🔗 API URL: ${process.env.API_URL}/api/${process.env.API_BASE_VERSION}`);
    });
  }
  catch (error: any) {
    logger.error("❌ Failed to start server:", {
      error: error.message,
      stack: error.stack,
    });
    process.exit(1);
  }
};

startServer();

// Global Error Handlers

// Graceful shutdown
const shutdown = async (signal: string) => {
  logger.info(`${signal} signal received: starting graceful shutdown`);

  await websocketService.close();

  if (cleanupInterval) {
    clearInterval(cleanupInterval);
  }

  httpServer.close(() => {
    logger.info('HTTP server closed');
    process.exit(0);
  });

  // Force close after 10 seconds
  setTimeout(() => {
    logger.error('Could not close connections in time, forcefully shutting down');
    process.exit(1);
  }, 10000);
};

// Handling uncaught exceptions
process.on("uncaughtException", (err: Error) => {
  logger.error("UNCAUGHT EXCEPTION! 💥 Shutting down...", {
    name: err.name,
    message: err.message,
    stack: err.stack,
  });
  process.exit(1);
});



// Handling unhandled promise rejections
process.on('unhandledRejection', (reason: any, promise: Promise<any>) => {
  logger.error('UNHANDLED REJECTION! 💥 Shutting down...', {
    reason: reason?.message || reason,
    stack: reason?.stack,
    promise,
  });

  // Give server time to finish processing requests, then exit
  setTimeout(() => {
    process.exit(1);
  }, 1000);
});

// Handling SIGTERM signal (graceful shutdown)
process.on('SIGTERM', () => shutdown('SIGTERM'));

// Handling SIGINT signal (Ctrl+C)
process.on('SIGINT', () => shutdown('SIGINT'));

// Export for testing (remove or guard in production if needed)
export { httpServer, io };
