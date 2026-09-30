import winston, { format, transports } from "winston";
import path from "node:path";

// Log levels
const levels = {
    error: 0,
    warn: 1,
    info: 2,
    http: 3,
    debug: 4,
}

// Log colors
const colors = {
    error: 'red',
    warn: 'yellow',
    info: 'green',
    http: 'magenta',
    debug: 'white',
}
winston.addColors(colors);

const isInDev = process.env.NODE_ENV !== 'production';

// Logging format
const consoleFormat = format.combine(
    format.timestamp({ format: 'DD-MM-YYYY HH:mm:ss:ms' }),
    format.colorize(), // { all: true }
    format.printf(
        (info) => {
            const { timestamp, level, message, ...meta } = info;
            const metaStringFormat = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
            return `[${level}]: ${timestamp} - ${message} ${metaStringFormat}`;
        }
    )
);

// Logging format for file logs
const fileFormat = format.combine(
    format.timestamp({ format: 'DD-MM-YYYY HH:mm:ss:ms' }),
    format.printf(
        (info) => {
            const { timestamp, level, message, ...meta } = info;
            const metaStringFormat = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
            return `[${level.toUpperCase()}]: ${timestamp} - ${message} - ${metaStringFormat}`;
        }
    )
);

const transportFormat = [
    // Console
    new transports.Console({
        format: consoleFormat,
    }),

    // File
    new transports.File({
        filename: path.join(__dirname, '../../logs/error.log'),
        level: 'error',
        format: fileFormat,
        maxsize: 5242880, // 5MB
        maxFiles: 5,
    }),

    // Combined log file
    new transports.File({
        filename: path.join(__dirname, '../../logs/combined.log'),
        format: fileFormat,
        maxsize: 5242880, // 5MB
        maxFiles: 5,
    }),
];

export const logger = winston.createLogger({
    level: isInDev ? 'debug' : 'info',
    levels,
    transports: transportFormat,
    exitOnError: false,
    exceptionHandlers: [
        new transports.File({
            filename: path.join(__dirname, '../../logs/exceptions.log'),
            format: fileFormat,
        })
    ],
    rejectionHandlers: [
        new transports.File({
            filename: path.join(__dirname, '../../logs/rejections.log'),
            format: fileFormat,
        })
    ]
});


// Create a stream object for morgan HTTP logger
export const morganStream = {
    write: (message: string) => {
        logger.http(message.trim());
    },
};