import fs from 'fs';
import path from 'path';
import archiver from 'archiver';
import cron from 'node-cron';

import { logger } from '../../config/logger.config';

const LOG_DIR = path.join(__dirname, '../../../logs');
const ARCHIVE_DIR = path.join(LOG_DIR, 'archive');
const LOG_RETENTION_DAYS = parseInt(process.env.LOG_RETENTION_DAYS || '30', 10);

// Create archive directory if it doesn't exist
const ensureArchiveDir = (): void => {
  if (!fs.existsSync(ARCHIVE_DIR)) {
    fs.mkdirSync(ARCHIVE_DIR, { recursive: true });
    logger.info('Created archive directory for log files');
  }
};

// Get file age in days
const getFileAgeDays = (filePath: string): number => {
  const stats = fs.statSync(filePath);
  const now = Date.now();
  const fileTime = stats.mtime.getTime();
  return Math.floor((now - fileTime) / (1000 * 60 * 60 * 24));
};

// Archive old log files
export const archiveOldLogs = async (): Promise<any> => {
  try {
    ensureArchiveDir();

    const files = fs.readdirSync(LOG_DIR);
    const logFiles = files.filter(file =>
      /\.log(\.?\d+)?$/.test(file) &&
      !file.includes('archive') &&
      getFileAgeDays(path.join(LOG_DIR, file)) > 7 // Archive logs older than 7 days
    );

    if (logFiles.length === 0) {
      logger.info('No log files to archive');
      return;
    }

    const timestamp = new Date().toISOString().split('T')[0];
    const archivePath = path.join(ARCHIVE_DIR, `logs-${timestamp}.zip`);

    const output = fs.createWriteStream(archivePath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    return new Promise<void>((resolve, reject) => {
      output.on('close', () => {
        logger.info(`Archived ${logFiles.length} log files (${archive.pointer()} bytes)`);

        // Delete original files after successful archiving
        logFiles.forEach(file => {
          fs.unlinkSync(path.join(LOG_DIR, file));
        });

        resolve();
      });

      archive.on('error', (err) => {
        logger.error('Error archiving logs:', err);
        reject(err);
      });

      archive.pipe(output);

      logFiles.forEach(file => {
        archive.file(path.join(LOG_DIR, file), { name: file });
      });

      archive.finalize();
    });
  } catch (error: any) {
    logger.error('Failed to archive old logs:', error);
  }
};

// Delete old archived log files
export const deleteOldArchives = (): void => {
  try {
    ensureArchiveDir();

    const archives = fs.readdirSync(ARCHIVE_DIR);

    archives.forEach(archive => {
      const archivePath = path.join(ARCHIVE_DIR, archive);
      const ageDays = getFileAgeDays(archivePath);

      if (ageDays > LOG_RETENTION_DAYS) {
        fs.unlinkSync(archivePath);
        logger.info(`Deleted old archive: ${archive} (${ageDays} days old)`);
      }
    });
  }
  catch (error: any) {
    logger.error('Failed to delete old archives:', error);
  }
};

// Get log directory statistics
export const getLogStats = (): { totalSize: number; fileCount: number; oldestFile: string | null } => {
  try {
    const files = fs.readdirSync(LOG_DIR);
    let totalSize = 0;
    let oldestTime = Date.now();
    let oldestFile: string | null = null;

    files.forEach(file => {
      const filePath = path.join(LOG_DIR, file);
      const stats = fs.statSync(filePath);

      if (stats.isFile()) {
        totalSize += stats.size;

        if (stats.mtime.getTime() < oldestTime) {
          oldestTime = stats.mtime.getTime();
          oldestFile = file;
        }
      }
    });

    return {
      totalSize: Math.round(totalSize / 1024 / 1024 * 100) / 100, // MB
      fileCount: files.filter(f => fs.statSync(path.join(LOG_DIR, f)).isFile()).length,
      oldestFile
    };
  }
  catch (error: any) {
    logger.error('Failed to get log stats:', error);
    return { totalSize: 0, fileCount: 0, oldestFile: null };
  }
};

// Perform complete log cleanup
export const performLogCleanup = async (): Promise<any> => {
  logger.info('Starting scheduled log cleanup...');

  try {
    // Archive old logs
    await archiveOldLogs();

    // Delete old archives
    deleteOldArchives();

    const stats = getLogStats();
    logger.info(`Log cleanup completed. Total size: ${stats.totalSize}MB, Files: ${stats.fileCount}`);
  }
  catch (error: any) {
    logger.error('Log cleanup failed:', error);
  }
};

// Schedule daily log cleanup at 2 AM
export const scheduleLogCleanup = (): void => {
  // Run daily at 2:00 AM
  cron.schedule('0 13 * * *', () => {
    performLogCleanup();
  });

  logger.info('Scheduled daily log cleanup at 2:00 AM');

  // Run initial cleanup on startup
  setTimeout(() => {
    performLogCleanup();
  }, 5000); // Wait 5 seconds after startup
};

// Check log directory disk space
export const checkLogDiskSpace = (): { available: boolean; message: string } => {
  try {
    const stats = getLogStats();
    const maxSize = 1000; // 1GB limit

    if (stats.totalSize > maxSize) {
      return {
        available: false,
        message: `Log directory exceeds size limit (${stats.totalSize}MB / ${maxSize}MB)`
      };
    }

    return {
      available: true,
      message: `Log directory size is ${stats.totalSize}MB (under ${maxSize}MB limit)`
    };
  }
  catch (error: any) {
    return {
      available: false,
      message: `Failed to check log disk space: ${error.message}`
    };
  }
};