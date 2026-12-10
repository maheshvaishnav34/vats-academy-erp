// ============================================================
//  src/services/upload.service.ts
//  Multer configuration for local file uploads.
//  TODO: Replace diskStorage with S3 for production.
// ============================================================

import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import fs from 'fs';
import { v4 as uuid } from 'uuid';
import { Request } from 'express';
import { APP_CONFIG } from '../config/app.config';
import { ApiError } from '../utils/ApiError';

/* ─── Ensure upload directory exists ─────────────────── */
const ensureDir = (dir: string): void => {
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
};

/* ─── Disk storage engine ─────────────────────────────── */
const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    const dest = process.env.VERCEL
      ? path.join('/tmp', APP_CONFIG.UPLOAD.DIR)
      : path.resolve(APP_CONFIG.UPLOAD.DIR);
    ensureDir(dest);
    cb(null, dest);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    cb(null, `${uuid()}${ext}`);
  },
});

/* ─── File type filter ────────────────────────────────── */
const fileFilter = (
  _req: Request,
  file: Express.Multer.File,
  cb: FileFilterCallback,
): void => {
  if (APP_CONFIG.UPLOAD.ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(
      ApiError.badRequest(
        `File type "${file.mimetype}" is not allowed. Allowed types: ${APP_CONFIG.UPLOAD.ALLOWED_MIME_TYPES.join(', ')}`,
      ),
    );
  }
};

export const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: APP_CONFIG.UPLOAD.MAX_SIZE_BYTES },
});
