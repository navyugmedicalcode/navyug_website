import './plugins.js'; // must stay first: registers validation before models compile
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { isEmail, passwordProblem, RX } from '../utils/validators.js';

export const ROLES = ['admin', 'pharmacist', 'staff'];

/** Fields only the server may change. The users API strips these from request bodies. */
export const USER_SYSTEM_FIELDS = ['tokenVersion', 'failedLogins', 'lockUntil', 'lastLoginAt'];

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Enter the full name.'],
      trim: true,
      maxlength: [100, 'Keep the name under 100 characters.'],
      validate: { validator: (v) => RX.personName.test(v), message: 'Use letters, spaces, dots and hyphens only.' },
    },
    email: {
      type: String,
      required: [true, 'Enter the email address.'],
      unique: true,
      lowercase: true,
      trim: true,
      validate: { validator: isEmail, message: 'Enter a valid email address.' },
    },
    phone: { type: String, trim: true },
    password: { type: String, required: [true, 'Enter a password.'], select: false },
    role: { type: String, enum: { values: ROLES, message: 'Choose a valid role.' }, default: 'staff' },
    active: { type: Boolean, default: true },
    lastLoginAt: Date,
    // Bumped when the password, role or active flag changes: every token issued before that stops working.
    tokenVersion: { type: Number, default: 0 },
    failedLogins: { type: Number, default: 0, select: false },
    lockUntil: { type: Date, select: false },
  },
  { timestamps: true }
);

// Check the plain password before it is hashed. A stored hash is never re-checked.
userSchema.path('password').validate(function (v) {
  if (!this.isModified('password') || /^\$2[aby]\$\d{2}\$/.test(v)) return true;
  const problem = passwordProblem(v, { email: this.email });
  if (problem) throw new Error(problem);
  return true;
});

userSchema.pre('save', async function () {
  if (!this.isNew && (this.isModified('password') || this.isModified('role') || this.isModified('active'))) {
    this.tokenVersion = (this.tokenVersion || 0) + 1;
  }
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
  // A new password set by an admin also clears any lockout.
  this.failedLogins = 0;
  this.lockUntil = undefined;
});

userSchema.methods.checkPassword = function (plain) {
  return bcrypt.compare(plain, this.password);
};

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.password;
    for (const f of ['tokenVersion', 'failedLogins', 'lockUntil']) delete ret[f];
    return ret;
  },
});

export const User = mongoose.model('User', userSchema);
