import multer from "multer";
import { getGridFsBucket } from "../config/connectDB";
import { Request } from "express";
 
// Extended request type to include user and file metadata
export interface UploadRequest extends Request {
  pathsArray?: string[];
  fileIndexMap?: Map<string, number>;
  
}
 
// Custom storage engine for GridFS with path preservation
const gridFsStorage = {
  async _handleFile(req: UploadRequest, file: Express.Multer.File, cb: any) {
    // Security: Ensure user is authenticated
    if (!req.user?.userId) {
      return cb(new Error("Unauthorized: User ID is missing in request"));
    }
 
    try {
      const bucket = getGridFsBucket('uploads');
 
      // Parse paths array from body (sent as JSON string array)
      if (!req.pathsArray && req.body.paths) {
        try {
          // Handle both single path and array of paths
          if (typeof req.body.paths === 'string') {
            req.pathsArray = [req.body.paths];
          } else if (Array.isArray(req.body.paths)) {
            req.pathsArray = req.body.paths;
          }
        } catch (error) {
          console.error("Error parsing paths:", error);
          req.pathsArray = [];
        }
      }
 
      // Initialize file index map if not exists (to track which path belongs to which file)
      if (!req.fileIndexMap) {
        req.fileIndexMap = new Map();
      }
 
      // Get the relative path for this file
      let relativePath = file.originalname;
      const currentIndex = req.fileIndexMap.size;
      console.log("ORIGINAL NAME:", file.originalname);
     
      if (req.pathsArray && req.pathsArray[currentIndex]) {
        relativePath = req.pathsArray[currentIndex];
      }
 
      // Track this file
      req.fileIndexMap.set(file.originalname, currentIndex);
 
      // Create upload stream with metadata
      const uploadStream = bucket.openUploadStream(file.originalname, {
        metadata: {
          contentType: file.mimetype,
          uploadedBy: req.user?.userId,
          relativePath: relativePath,
          encoding: file.encoding,
          uploadDate: new Date(),
        },
      });
 
      const gridFsId = uploadStream.id;
 
      // Pipe file stream to GridFS
      file.stream.pipe(uploadStream);
 
      uploadStream.on("error", (error) => {
        console.error("GridFS upload error:", error);
        cb(error);
      });
 
      uploadStream.on("finish", () => {
        cb(null, {
          filename: file.originalname,
          originalname: file.originalname,
          size: uploadStream.length,
          mimetype: file.mimetype,
          encoding: file.encoding,
          gridFsId,
          relativePath,
        });
      });
    } catch (err: any) {
      console.error("Storage handler error:", err);
      return cb(err);
    }
  },
 
  _removeFile(req: UploadRequest, file: any, cb: any) {
    // Optional: Implement cleanup logic if upload fails
    // For now, we'll handle cleanup in the controller
    cb(null);
  },
};
 
// Multer configuration with enhanced error handling
export const upload = multer({
  storage: gridFsStorage,
  preservePath: true,
  limits: {
    fileSize: 1000 * 1024 * 1024, // 1 GB per file
    files: 500, // Max 500 files per request
  },
  fileFilter: (req: UploadRequest, file, cb) => {
    // Security: Basic file validation
    // Add your own validation logic here (file types, extensions, etc.)
   
    // Example: Block executable files
    const dangerousExtensions = ['.exe', '.bat', '.cmd', '.sh', '.app'];
    const fileExt = file.originalname.toLowerCase().slice(file.originalname.lastIndexOf('.'));
   
    if (dangerousExtensions.includes(fileExt)) {
      return cb(new Error(`File type ${fileExt} is not allowed`));
    }
 
    cb(null, true);
  },
});
 
// Multer error handler middleware
export const handleMulterError = (err: any, req: Request, res: any, next: any) => {
  if (err instanceof multer.MulterError) {
    // Multer-specific errors
    switch (err.code) {
      case 'LIMIT_FILE_SIZE':
        return res.status(400).json({
          error: 'File too large',
          message: 'File size exceeds the maximum limit of 1GB',
          code: 'FILE_TOO_LARGE'
        });
      case 'LIMIT_FILE_COUNT':
        return res.status(400).json({
          error: 'Too many files',
          message: 'Maximum 500 files allowed per upload',
          code: 'TOO_MANY_FILES'
        });
      case 'LIMIT_UNEXPECTED_FILE':
        return res.status(400).json({
          error: 'Unexpected file field',
          message: 'Unexpected file field in upload',
          code: 'UNEXPECTED_FIELD'
        });
      default:
        return res.status(400).json({
          error: 'Upload error',
          message: err.message,
          code: 'UPLOAD_ERROR'
        });
    }
  } else if (err) {
    // Other errors
    return res.status(500).json({
      error: 'Server error',
      message: err.message,
      code: 'SERVER_ERROR'
    });
  }
  next();
};