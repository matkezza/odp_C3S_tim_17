import multer from "multer";
import path from "path";
import fs from "fs";
import type { Request } from "express";

const uploadDirectory = path.join(process.cwd(), "uploads", "profile-images");

fs.mkdirSync(uploadDirectory, { recursive: true });

const allowedMimeTypes = ["image/jpeg", "image/jpg", "image/png", "image/gif"];

const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(undefined as never, uploadDirectory);
  },

  filename: function (req, file, cb) {
    const extension = path.extname(file.originalname).toLowerCase();

    const safeBaseName = path
      .basename(file.originalname, extension)
      .replace(/[^a-zA-Z0-9-_]/g, "_");

    const uniqueFileName = `${file.fieldname}-${safeBaseName}-${Date.now()}${extension}`;

    cb(undefined as never, uniqueFileName);
  },
});

function fileFilter(
  req: Request,
  file: Express.Multer.File,
  cb: multer.FileFilterCallback,
) {
  if (!allowedMimeTypes.includes(file.mimetype)) {
    cb(new Error("Profile image must be jpeg, jpg, png or gif."));
    return;
  }

  cb(undefined as never, true);
}

export const uploadProfileImage = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
}).single("_profileImage");

export function getProfileImagePath(req: Request): string {
  if (!req.file) {
    return "";
  }

  return `/uploads/profile-images/${req.file.filename}`;
}
