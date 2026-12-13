/**
 * Shared validation rules. frontend/src/lib/validate.js mirrors these so the
 * browser shows the same messages before a request is sent; the server is the
 * one that actually enforces them.
 */

export const RX = {
  // Plain address check: one @, a dot in the domain, no spaces, quotes or angle brackets.
  email: /^[^\s@<>()[\]\\,;:"']{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,24}$/,
  // Any phone number shown on the site: landlines, 108, +91 numbers. Digits, spaces, + ( ) - only.
  phone: /^\+?[\d\s()-]{3,20}$/,
  // Indian mobile used for patient bookings (after removing +91 / 0 and spaces).
  mobile: /^[6-9]\d{9}$/,
  // Letters in any script, spaces, dots, apostrophes and hyphens: "Dr. A. K. Sharma", "राम".
  personName: /^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,99}$/u,
  time: /^([01]\d|2[0-3]):[0-5]\d$/,
  date: /^\d{4}-\d{2}-\d{2}$/,
  pincode: /^[1-9]\d{5}$/,
  whatsapp: /^\+?\d{10,15}$/,
  gaId: /^G-[A-Z0-9]{4,20}$/,
  // Google Search Console HTML-tag verification code (the content="…" part of the meta tag).
  googleVerification: /^[A-Za-z0-9_-]{10,100}$/,
  gstin: /^[0-9A-Z]{15}$/,
};

/** Search Console shows a whole tag: <meta name="google-site-verification" content="CODE" />. Keep only CODE. */
export const verificationCode = (v) => {
  const s = String(v ?? '').trim();
  return (/content\s*=\s*["']([^"']+)["']/i.exec(s)?.[1] || s).trim();
};

export const isEmail = (v) => typeof v === 'string' && v.length <= 254 && RX.email.test(v);
export const isPhone = (v) => typeof v === 'string' && RX.phone.test(v) && (v.match(/\d/g) || []).length >= 3;
export const normaliseMobile = (v) => String(v || '').replace(/[\s()-]/g, '').replace(/^(\+91|91|0)(?=\d{10}$)/, '');
export const isMobile = (v) => RX.mobile.test(normaliseMobile(v));

/**
 * Links an admin can type. Blocks javascript:, data: and other schemes that
 * run code when clicked or rendered.
 *   kind 'web'   http(s) only (social links, websites)
 *   kind 'image' http(s) or a path on this site ("/logo.png")
 *   kind 'link'  http(s), a site path, #anchor, tel: or mailto:
 */
export function isSafeUrl(value, kind = 'web') {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v) return true;
  if (v.length > 2048 || /[\s<>"'`\\]/.test(v)) return false;
  if (kind !== 'web' && /^\/(?![/\\])/.test(v)) return true; // same-site path, not protocol-relative "//evil"
  if (kind === 'link') {
    if (/^#[\w-]*$/.test(v)) return true;
    if (/^tel:\+?[\d-]{3,20}$/.test(v)) return true;
    if (/^mailto:/.test(v)) return isEmail(v.slice(7).split('?')[0]);
  }
  try {
    const u = new URL(v);
    return (u.protocol === 'https:' || u.protocol === 'http:') && Boolean(u.hostname) && !u.username && !u.password;
  } catch {
    return false;
  }
}

/** The map shown in an iframe must come from Google Maps, so nobody can frame another site inside ours. */
export function isMapEmbed(value) {
  if (!value) return true;
  try {
    const u = new URL(value);
    return u.protocol === 'https:' && /(^|\.)google\.(com|co\.in)$/.test(u.hostname) && u.pathname.startsWith('/maps');
  } catch {
    return false;
  }
}

export const PASSWORD_MIN = 8;
export const PASSWORD_MAX = 72; // bcrypt ignores anything after 72 bytes

/** Returns a sentence describing what is wrong with a password, or '' if it is acceptable. */
export function passwordProblem(pw, { email } = {}) {
  if (typeof pw !== 'string' || pw.length < PASSWORD_MIN) return `Password must be at least ${PASSWORD_MIN} characters.`;
  if (Buffer.byteLength(pw, 'utf8') > PASSWORD_MAX) return `Password must be at most ${PASSWORD_MAX} characters.`;
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password must contain at least one letter and one number.';
  const lower = pw.toLowerCase();
  if (/^(.)\1+$/.test(pw) || ['password1', 'password123', 'admin123', 'qwerty123', '12345678a', 'navyug123'].includes(lower))
    return 'This password is too easy to guess. Choose another.';
  const local = (email || '').split('@')[0].toLowerCase();
  if (local.length >= 4 && lower.includes(local)) return 'Password must not contain your email address.';
  return '';
}

/** Remove invisible control characters (keeps new lines and tabs). */
export const stripControl = (v) => (typeof v === 'string' ? v.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F‪-‮⁦-⁩]/g, '') : v);
