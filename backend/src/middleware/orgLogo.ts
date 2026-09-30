import multer from "multer";
import { getGridFsBucket } from "../config/connectDB";

const orgLogoStorage = {
    async _handleFile(req: any, file: any, cb: any) {
        // *** IMPORTANT ***
        // if(!req.user?.userId) {
        //     return cb(new Error("Unauthorized: User ID is missing in request"));
        // }

        if(!file.mimetype.startsWith("image/")) {
            return cb(new Error("Invalid file type. Only image files are allowed for organisation logos."));
        }   

        try {
            const bucket = getGridFsBucket("organisationLogos");

            const fileName = `orgLogo_${Date.now()}_${file.originalname}`;

            const uploadStream = bucket.openUploadStream(fileName, {
                metadata: {
                    contentType: file.mimetype,
                    uploadedBy: req.user?.userId,
                    purpose: "ORG_LOGO",
                },
            });

            const fileId = uploadStream.id;

            file.stream.on("error", cb);
            uploadStream.on("error", cb);

            file.stream.pipe(uploadStream);

            uploadStream.on("finish", () => {
                cb(null, {
                    gridFsId: fileId,
                    filename: fileName,
                    originalname: file.originalname,
                    mimetype: file.mimetype,
                    size: uploadStream.length,
                });
            });
        } catch (err: any) {
            return cb(err);
        }
    },
    _removeFile(req: any, file: any, cb: any) {
        cb(null);
    }
}

export const orgLogoUpload = multer({ 
    storage: orgLogoStorage,
    limits: { fileSize: 2 * 1024 * 1024 } // 2 MB limit
 });