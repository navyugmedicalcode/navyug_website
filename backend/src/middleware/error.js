import mongoose from 'mongoose';
import { env } from '../config/env.js';

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const notFound = (req, _res, next) => next(new HttpError(404, `No API route for ${req.method} ${req.originalUrl}`));

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  let status = err.status || err.statusCode || 500;
  let message = err.message || 'Something went wrong on the server.';
  let details = err.details;

  if (err instanceof mongoose.Error.ValidationError) {
    status = 400;
    details = Object.fromEntries(Object.entries(err.errors).map(([k, v]) => [k, v.message]));
    message = `Please check: ${Object.keys(details).join(', ')}`;
  } else if (err instanceof mongoose.Error.CastError) {
    status = 400;
    message = `Invalid value for ${err.path}.`;
  } else if (err.code === 11000) {
    status = 409;
    const field = Object.keys(err.keyValue || {}).join(', ');
    message = `A record with this ${field || 'value'} already exists.`;
  } else if (err.name === 'MulterError') {
    status = 400;
    message = err.code === 'LIMIT_FILE_SIZE' ? 'File is too large (max 4 MB).' : err.message;
  } else if (err.type === 'entity.too.large') {
    status = 413;
    message = 'Request is too large.';
  }

  if (status >= 500) console.error('[error]', err);
  // In production, hide unexpected 5xx details (stack traces, database errors); messages we wrote ourselves are shown.
  const hide = status >= 500 && env.isProd && !(err instanceof HttpError || err.expose === true);
  res.status(status).json({
    message: hide ? 'Something went wrong on the server. Please try again.' : message,
    ...(details ? { details } : {}),
  });
}
