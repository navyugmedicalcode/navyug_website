import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { HttpError } from './error.js';

const JWT = { algorithm: 'HS256', issuer: 'navyug-api', audience: 'navyug-staff' };

const notConfigured = () => new HttpError(503, 'Staff login is not set up on the server yet (JWT_SECRET). Contact the website administrator.');

export function signToken(user) {
  if (!env.jwtReady) throw notConfigured();
  return jwt.sign({ sub: user._id.toString(), role: user.role, v: user.tokenVersion || 0 }, env.jwtSecret, { ...JWT, expiresIn: env.jwtExpiresIn });
}

async function userFromRequest(req) {
  if (!env.jwtReady) return null;
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7).trim() : null;
  if (!token || token.length > 1024) return null;
  try {
    // Pin the algorithm so a token signed with "none" or another key type is never accepted.
    const payload = jwt.verify(token, env.jwtSecret, { algorithms: [JWT.algorithm], issuer: JWT.issuer, audience: JWT.audience });
    if (typeof payload.sub !== 'string') return null;
    const user = await User.findById(payload.sub);
    // A changed password, role or disabled account ends every older session.
    if (!user || !user.active || (user.tokenVersion || 0) !== payload.v) return null;
    return user;
  } catch {
    return null;
  }
}

/** Requires a valid login. */
export async function protect(req, _res, next) {
  if (!env.jwtReady) return next(notConfigured());
  const user = await userFromRequest(req);
  if (!user) return next(new HttpError(401, 'Please log in to continue.'));
  req.user = user;
  next();
}

/** Attaches req.user if a valid token is present, otherwise continues as public. */
export async function optionalAuth(req, _res, next) {
  req.user = await userFromRequest(req);
  next();
}

/** Restrict to roles. Use after protect. */
export const allow =
  (...roles) =>
  (req, _res, next) => {
    if (!req.user) return next(new HttpError(401, 'Please log in to continue.'));
    if (!roles.includes(req.user.role))
      return next(new HttpError(403, `Your role (${req.user.role}) cannot do this. Ask an admin for access.`));
    next();
  };

/** Role groups used across the API. */
export const ROLE = {
  ALL: ['admin', 'pharmacist', 'staff'],
  CONTENT: ['admin', 'staff'],
  INVENTORY: ['admin', 'pharmacist'],
  ADMIN: ['admin'],
};
