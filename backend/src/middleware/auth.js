import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { HttpError } from './error.js';

export const signToken = (user) =>
  jwt.sign({ sub: user._id.toString(), role: user.role }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

async function userFromRequest(req) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  try {
    const payload = jwt.verify(token, env.jwtSecret);
    const user = await User.findById(payload.sub);
    return user && user.active ? user : null;
  } catch {
    return null;
  }
}

/** Requires a valid login. */
export async function protect(req, _res, next) {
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
