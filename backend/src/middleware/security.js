import rateLimit from 'express-rate-limit';
import multer from 'multer';
import crypto from 'node:crypto';
import { env } from '../config/env.js';
import { HttpError } from './error.js';

const BLOCKED_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const MAX_DEPTH = 12;

/**
 * Clean every request body before a route sees it:
 *  - drops Mongo operator keys ($gt, $where) and dotted keys (a.b) that could change a query
 *  - drops __proto__ / constructor / prototype keys (prototype pollution)
 *  - removes NUL bytes from strings
 *  - rejects absurdly deep JSON
 */
function clean(value, depth = 0) {
  if (depth > MAX_DEPTH) throw new HttpError(400, 'Request is nested too deeply.');
  if (typeof value === 'string') return value.includes('\0') ? value.replace(/\0/g, '') : value;
  if (Array.isArray(value)) return value.map((v) => clean(v, depth + 1));
  if (value && typeof value === 'object' && !(value instanceof Date)) {
    for (const key of Object.keys(value)) {
      if (key.startsWith('$') || key.includes('.') || BLOCKED_KEYS.has(key)) delete value[key];
      else value[key] = clean(value[key], depth + 1);
    }
  }
  return value;
}
export const sanitizeBody = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') clean(req.body);
  next();
};

/** Read a query param as a plain, length-limited string (ignores arrays/objects). */
export const q = (req, key, max = 200) => {
  const v = req.query[key];
  return typeof v === 'string' ? v.trim().replace(/\0/g, '').slice(0, max) : '';
};

/** Logged-in responses carry patient and stock data: never let a browser or proxy cache them. */
export const noStoreForStaff = (req, res, next) => {
  if (req.headers.authorization) res.set('Cache-Control', 'no-store');
  next();
};

/** A request from the website's own server-side renderer (it sends SSR_API_KEY; see config/env.js). */
export function isRenderer(req) {
  const sent = req.get('x-ssr-key');
  if (!env.ssrApiKey || !sent) return false;
  const a = Buffer.from(sent);
  const b = Buffer.from(env.ssrApiKey);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

const limiter = (windowMin, max, message, { skip } = {}) =>
  rateLimit({
    windowMs: windowMin * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    message: { message },
    skip,
  });

export const loginLimiter = limiter(15, 10, 'Too many login attempts. Please wait 15 minutes and try again.');
export const formLimiter = limiter(10, 8, 'Too many submissions from this device. Please wait a few minutes or call us.');
export const passwordLimiter = limiter(15, 10, 'Too many password attempts. Please wait 15 minutes and try again.');
// Page rendering for visitors and Google goes through the renderer, which is exempt from this general limit.
export const apiLimiter = limiter(1, 300, 'Too many requests. Please slow down.', { skip: isRenderer });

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
/**
 * The browser decides a file's declared type, so check the first bytes too.
 * An SVG may not contain scripts or event handlers.
 */
const SIGNATURES = [
  [/^image\/jpeg$/, (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff],
  [/^image\/png$/, (b) => b.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))],
  [/^image\/gif$/, (b) => b.subarray(0, 4).toString('latin1') === 'GIF8'],
  [/^image\/webp$/, (b) => b.subarray(0, 4).toString('latin1') === 'RIFF' && b.subarray(8, 12).toString('latin1') === 'WEBP'],
  [/^image\/avif$/, (b) => b.subarray(4, 8).toString('latin1') === 'ftyp'],
  [/^video\/mp4$/, (b) => b.subarray(4, 8).toString('latin1') === 'ftyp'],
  [/^application\/pdf$/, (b) => b.subarray(0, 5).toString('latin1') === '%PDF-'],
  [
    /^image\/svg\+xml$/,
    (b) => {
      const text = b.toString('utf8');
      return /<svg[\s>]/i.test(text) && !/<script|<foreignObject|\bon[a-z]+\s*=|javascript:|<iframe|<embed|<object/i.test(text);
    },
  ],
];
export function checkUploadedFile(file) {
  const rule = SIGNATURES.find(([rx]) => rx.test(file.mimetype));
  if (!rule || !rule[1](file.buffer)) throw new HttpError(400, 'This file is damaged or is not the type it claims to be. Please upload a real JPG, PNG, WebP, SVG, MP4 or PDF.');
}
export const isZipOrCsv = (file) => {
  const b = file.buffer;
  if (/\.csv$/i.test(file.originalname)) return !b.subarray(0, 512).includes(0);
  return b[0] === 0x50 && b[1] === 0x4b; // .xlsx is a zip file ("PK")
};

export const uploadSheet = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX },
  fileFilter: (_req, file, cb) =>
    /spreadsheetml|ms-excel|csv/.test(file.mimetype) || /\.(xlsx|csv)$/i.test(file.originalname)
      ? cb(null, true)
      : cb(new Error('Please upload an Excel (.xlsx) or CSV file.')),
});
