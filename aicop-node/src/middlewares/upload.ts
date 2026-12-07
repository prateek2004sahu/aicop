import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { env } from '../config/env';
import { ApiError } from '../utils/apiError';

if (!fs.existsSync(env.uploadDir)) {
  fs.mkdirSync(env.uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, env.uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeBase = path
      .basename(file.originalname, ext)
      .replace(/[^a-zA-Z0-9_-]/g, '_')
      .slice(0, 48);
    cb(null, `${Date.now()}-${Math.round(Math.random() * 1e6)}-${safeBase}${ext}`);
  },
});

const allowedMimePrefixes = ['image/', 'video/'];
const allowedExactMimes = [
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
];

export const upload = multer({
  storage,
  limits: {
    fileSize: env.maxFileSizeBytes,
  },
  fileFilter: (_req, file, cb) => {
    const isAllowed =
      allowedMimePrefixes.some((p) => file.mimetype.startsWith(p)) ||
      allowedExactMimes.includes(file.mimetype);
    if (!isAllowed) {
      cb(new ApiError(400, `Unsupported file type: ${file.mimetype}`, 'UNSUPPORTED_FILE'));
      return;
    }
    cb(null, true);
  },
});
