import { Router } from 'express';
import { User } from '../models/User.js';
import { protect, signToken } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { loginLimiter } from '../middleware/security.js';
import { logActivity } from '../utils/activity.js';

const router = Router();

router.post('/login', loginLimiter, async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) throw new HttpError(400, 'Enter your email and password.');
  const user = await User.findOne({ email }).select('+password');
  if (!user || !(await user.checkPassword(password))) throw new HttpError(401, 'Email or password is incorrect.');
  if (!user.active) throw new HttpError(403, 'This account is disabled. Contact the hospital admin.');
  user.lastLoginAt = new Date();
  await user.save();
  req.user = user;
  logActivity(req, 'login', 'User', user._id, `${user.name} logged in`);
  res.json({ token: signToken(user), user: user.toJSON() });
});

router.get('/me', protect, (req, res) => res.json(req.user));

router.put('/password', protect, async (req, res) => {
  const { currentPassword, newPassword } = req.body || {};
  if (typeof newPassword !== 'string' || newPassword.length < 8) throw new HttpError(400, 'New password must be at least 8 characters.');
  const user = await User.findById(req.user._id).select('+password');
  if (!(await user.checkPassword(String(currentPassword || '')))) throw new HttpError(400, 'Current password is incorrect.');
  user.password = newPassword;
  await user.save();
  logActivity(req, 'update', 'User', user._id, `${user.name} changed their password`);
  res.json({ ok: true });
});

export default router;
