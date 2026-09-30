import express, { Application } from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import path from "node:path";
import fs from "node:fs";
import dotenv from "dotenv";

import { morganStream } from "./config/logger.config";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.middleware";
import { assignRequestId, requestLogger } from "./middleware/log-request.middleware";
import { auditLogMiddleware } from "./middleware/audit-log.middleware";
import { mainRouter } from "./routes";
import { getEmailLogs } from "./controllers/email-log.controller";

dotenv.config();

const app: Application = express();

// Create logs directory if it doesn't exist
if (!fs.existsSync(path.join(__dirname, "../logs"))) {
  fs.mkdirSync(path.join(__dirname, "../logs"), { recursive: true });
}
let API_BASE_URL = process.env.API_BASE_URL;
if (!API_BASE_URL) {
  API_BASE_URL = "http://localhost:5000";
}
let FRONTEND_BASE_URL = process.env.FRONTEND_BASE_URL;
if (!FRONTEND_BASE_URL) {
  FRONTEND_BASE_URL = "http://localhost:3000";
}

app.use(
  cors({
    origin: [FRONTEND_BASE_URL, API_BASE_URL],
    credentials: true,
  })
);

// Body parsing
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));
app.use(cookieParser());

// Logging
const morganFormat = process.env.NODE_ENV === "production" ? "combined" : "common";
app.use(morgan(morganFormat, { stream: morganStream }));

app.use(assignRequestId);
app.use(requestLogger);
app.use(auditLogMiddleware);

// Routes
app.use(`/api/${process.env.API_BASE_VERSION}`, mainRouter);
// Error handling
app.use(errorHandler);
app.use(notFoundHandler);

export default app;