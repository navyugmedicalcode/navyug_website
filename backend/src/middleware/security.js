import rateLimit from 'express-rate-limit';
import multer from 'multer';

/** Strip Mongo operator keys ($gt, a.b) from request bodies to block NoSQL injection. */
function clean(value) {
  if (Array.isArray(value)) return value.map(clean);
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.')) delete value[key];
      else value[key] = clean(value[key]);
    }
  }
  return value;
}
export const sanitizeBody = (req, _res, next) => {
  if (req.body) clean(req.body);
  next();
};

/** Read a query param as a plain string (ignores arrays/objects). */
export const q = (req, key) => {
  const v = req.query[key];
  return typeof v === 'string' ? v.trim() : '';
};

const limiter = (windowMin, max, message) =>
  rateLimit({
    windowMs: windowMin * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message },
  });

export const loginLimiter = limiter(15, 10, 'Too many login attempts. Please wait 15 minutes and try again.');
export const formLimiter = limiter(10, 8, 'Too many submissions from this device. Please wait a few minutes or call us.');
export const apiLimiter = limiter(1, 300, 'Too many requests. Please slow down.');

// Vercel serverless bodies are capped at ~4.5 MB, so keep uploads under 4 MB.
const MAX = 4 * 1024 * 1024;
export const uploadImage = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX },
  fileFilter: (_req, file, cb) =>
    /^(image\/(jpeg|png|webp|gif|svg\+xml|avif)|video\/mp4|application\/pdf)$/.test(file.mimetype)
      ? cb(null, true)
      : cb(new Error('Only images (JPG, PNG, WebP, SVG), MP4 or PDF files are allowed.')),
});
export const uploadSheet = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX },
  fileFilter: (_req, file, cb) =>
    /spreadsheetml|ms-excel|csv/.test(file.mimetype) || /\.(xlsx|csv)$/i.test(file.originalname)
      ? cb(null, true)
      : cb(new Error('Please upload an Excel (.xlsx) or CSV file.')),
});
