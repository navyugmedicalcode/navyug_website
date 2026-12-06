import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { protect, signToken } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { loginLimiter, passwordLimiter } from '../middleware/security.js';
import { logActivity } from '../utils/activity.js';
import { isEmail, passwordProblem, PASSWORD_MAX } from '../utils/validators.js';

const router = Router();

const MAX_FAILS = 5; // wrong passwords in a row before the account is locked
const LOCK_MINUTES = 15;
const WRONG = 'Email or password is incorrect.';

// Compared against when the email is unknown, so a missing account takes as long as a wrong password.
let dummyHash;
const dummy = async () => (dummyHash ||= await bcrypt.hash('no-such-user-0000', 12));

router.post('/login', loginLimiter, async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (!email || !password) throw new HttpError(400, 'Enter your email and password.');
  if (!isEmail(email) || password.length > PASSWORD_MAX * 4) throw new HttpError(401, WRONG);

  const user = await User.findOne({ email }).select('+password +failedLogins +lockUntil');
  if (!user) {
    await bcrypt.compare(password, await dummy());
    throw new HttpError(401, WRONG);
  }
  if (user.lockUntil && user.lockUntil > new Date()) {
    const mins = Math.ceil((user.lockUntil - Date.now()) / 60000);
    throw new HttpError(429, `Too many wrong passwords. This account is locked for ${mins} more minute${mins === 1 ? '' : 's'}.`);
  }
  if (!(await user.checkPassword(password))) {
    const fails = (user.failedLogins || 0) + 1;
    const lock = fails >= MAX_FAILS;
    // updateOne: counting a failure must not depend on the rest of the record passing validation.
    await User.updateOne({ _id: user._id }, lock ? { failedLogins: 0, lockUntil: new Date(Date.now() + LOCK_MINUTES * 60000) } : { failedLogins: fails });
    req.user = null;
    logActivity(req, 'login-failed', 'User', user._id, `Wrong password for ${user.email}${lock ? ` — locked for ${LOCK_MINUTES} minutes` : ''}`);
    if (lock) throw new HttpError(429, `Too many wrong passwords. This account is locked for ${LOCK_MINUTES} minutes.`);
    throw new HttpError(401, WRONG);
  }
  if (!user.active) throw new HttpError(403, 'This account is disabled. Contact the hospital admin.');

  await User.updateOne({ _id: user._id }, { lastLoginAt: new Date(), failedLogins: 0, $unset: { lockUntil: 1 } });
  req.user = user;
  logActivity(req, 'login', 'User', user._id, `${user.name} logged in`);
  res.json({ token: signToken(user), user: user.toJSON() });
});

router.get('/me', protect, (req, res) => res.json(req.user));

router.put('/password', protect, passwordLimiter, async (req, res) => {
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';
  const user = await User.findById(req.user._id).select('+password');
  if (!currentPassword || !(await user.checkPassword(currentPassword)))
    throw new HttpError(400, 'Current password is incorrect.', { currentPassword: 'Current password is incorrect.' });
  const problem = passwordProblem(newPassword, user) || (newPassword === currentPassword ? 'Choose a password different from the current one.' : '');
  if (problem) throw new HttpError(400, problem, { newPassword: problem });
  user.password = newPassword;
  await user.save(); // also ends sessions on other devices (tokenVersion goes up)
  logActivity(req, 'update', 'User', user._id, `${user.name} changed their password`);
  // A fresh token keeps this device signed in.
  res.json({ ok: true, token: signToken(user) });
});

export default router;
