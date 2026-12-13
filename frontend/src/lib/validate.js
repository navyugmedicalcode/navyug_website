/**
 * Form validation in the browser. Mirrors backend/src/utils/validators.js so
 * people see a clear message before anything is sent. The server checks
 * everything again; this is for convenience, not protection.
 */

export const RX = {
  email: /^[^\s@<>()[\]\\,;:"']{1,64}@[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?)*\.[A-Za-z]{2,24}$/,
  phone: /^\+?[\d\s()-]{3,20}$/,
  mobile: /^[6-9]\d{9}$/,
  personName: /^[\p{L}\p{M}][\p{L}\p{M} .'-]{1,99}$/u,
  time: /^([01]\d|2[0-3]):[0-5]\d$/,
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

/** kind: 'web' (http/https only), 'image' (+ site paths), 'link' (+ #anchor, tel:, mailto:) */
export function isSafeUrl(value, kind = 'web') {
  if (typeof value !== 'string') return false;
  const v = value.trim();
  if (!v) return true;
  if (v.length > 2048 || /[\s<>"'`\\]/.test(v)) return false;
  if (kind !== 'web' && /^\/(?![/\\])/.test(v)) return true;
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
export const PASSWORD_MAX = 72;

export function passwordProblem(pw, { email } = {}) {
  if (typeof pw !== 'string' || pw.length < PASSWORD_MIN) return `Password must be at least ${PASSWORD_MIN} characters.`;
  if (new TextEncoder().encode(pw).length > PASSWORD_MAX) return `Password must be at most ${PASSWORD_MAX} characters.`;
  if (!/[A-Za-z]/.test(pw) || !/\d/.test(pw)) return 'Password must contain at least one letter and one number.';
  const lower = pw.toLowerCase();
  if (/^(.)\1+$/.test(pw) || ['password1', 'password123', 'admin123', 'qwerty123', '12345678a', 'navyug123'].includes(lower))
    return 'This password is too easy to guess. Choose another.';
  const local = (email || '').split('@')[0].toLowerCase();
  if (local.length >= 4 && lower.includes(local)) return 'Password must not contain your email address.';
  return '';
}

/** 0–4: rough strength for the meter under a new-password box. */
export function passwordScore(pw = '') {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[a-z]/.test(pw) && /[A-Z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return Math.min(4, s);
}

/* ------------------------------------------------------------------ */
/* Admin forms: rules come from the field config and the field's name  */
/* (the same names the server keys its rules on).                       */
/* ------------------------------------------------------------------ */

const IMAGE = new Set(['image', 'photo', 'logo', 'coverImage', 'thumbnail', 'url']);
const WEB = new Set(['website', 'mapLink', 'facebook', 'instagram', 'youtube', 'twitter', 'linkedin']);
const LINK = new Set(['ctaLink', 'link']);
const PHONE = new Set(['phone', 'phoneAlt', 'emergency', 'ambulance', 'deskPhone']);
const LONG = new Set(['content', 'description', 'history', 'procedure', 'about']);
const MEDIUM = new Set([
  'message', 'answer', 'bio', 'intro', 'vision', 'mission', 'recovery', 'note', 'notes', 'adminNote', 'excerpt',
  'shortDescription', 'text', 'summary', 'leaveNote', 'metaDescription', 'purpose', 'address', 'subtitle',
]);

const leaf = (name = '') => name.split('.').pop();

/** Longest text a field accepts (also used for the input's maxLength). */
export function maxLengthFor(field) {
  if (field.maxLength) return field.maxLength;
  const n = leaf(field.name);
  if (field.type === 'password') return PASSWORD_MAX;
  if (IMAGE.has(n) || WEB.has(n) || LINK.has(n) || n === 'mapEmbedUrl' || field.type === 'url') return 2048;
  if (LONG.has(n) || field.type === 'longtext') return 50000;
  if (MEDIUM.has(n) || field.type === 'textarea') return 5000;
  if (n === 'email') return 254;
  if (PHONE.has(n) || field.type === 'tel') return 20;
  return 500;
}

const empty = (v) => v === undefined || v === null || v === '' || (Array.isArray(v) && v.length === 0);

/** Check one admin field. Returns a message or ''. */
export function checkField(field, value, values = {}) {
  const n = leaf(field.name);
  if (field.required && (empty(value) || (typeof value === 'string' && !value.trim()))) return `${field.label.replace(/\s*\(.*\)$/, '')} is required.`;
  if (empty(value)) return '';

  if (typeof value === 'string') {
    const v = value.trim();
    const max = maxLengthFor(field);
    if (v.length > max) return `Keep this under ${max.toLocaleString('en-IN')} characters.`;
    if (field.type === 'password') return field.validate ? field.validate(v, values) || '' : passwordProblem(v, { email: values.email });
    if (IMAGE.has(n) && !isSafeUrl(v, 'image')) return 'Enter a full web link starting with https://';
    if ((WEB.has(n) || field.type === 'url') && !IMAGE.has(n) && !isSafeUrl(v, 'web')) return 'Enter a full web link starting with https://';
    if (n === 'mapEmbedUrl' && !isMapEmbed(v)) return 'Paste the Google Maps embed link (https://www.google.com/maps/…).';
    if ((LINK.has(n) || field.type === 'link') && !isSafeUrl(v, 'link')) return 'Use a page on this site (/contact), a web link (https://…), tel: or mailto:';
    if ((n === 'email' || field.type === 'email') && !isEmail(v)) return 'Enter a valid email address.';
    if ((PHONE.has(n) || field.type === 'tel') && !isPhone(v)) return 'Enter a valid phone number (digits, spaces, + and - only).';
    if (n === 'whatsapp' && !RX.whatsapp.test(v.replace(/[\s-]/g, ''))) return 'Enter the number with country code, e.g. 919876543210.';
    if (n === 'pincode' && !RX.pincode.test(v)) return 'Enter a 6-digit PIN code.';
    if (n === 'gaId' && !RX.gaId.test(v)) return 'Google Analytics ID looks like G-XXXXXXXXXX.';
    if (n === 'googleVerification' && !RX.googleVerification.test(verificationCode(v))) return 'Paste the code from Google Search Console (the HTML tag option).';
    if (n === 'gstin' && !RX.gstin.test(v.toUpperCase())) return 'GSTIN has 15 letters and digits.';
    if (field.personName && !RX.personName.test(v)) return 'Use letters, spaces, dots and hyphens only.';
    if (field.pattern && !field.pattern.test(v)) return field.patternMessage || 'Check the format.';
  }

  if (field.type === 'number') {
    const num = Number(value);
    if (!Number.isFinite(num)) return 'Enter a number.';
    const min = field.min ?? 0;
    if (num < min) return `Enter ${min} or more.`;
    if (field.max !== undefined && num > field.max) return `Enter ${field.max} or less.`;
  }

  if (field.type === 'schedule' && Array.isArray(value)) {
    for (const [i, s] of value.entries()) {
      if (!RX.time.test(s.start || '') || !RX.time.test(s.end || '')) return `Session ${i + 1}: enter both times.`;
      if (s.end <= s.start) return `Session ${i + 1}: must end after it starts.`;
    }
  }

  if (field.type === 'objects' && Array.isArray(value)) {
    for (const [i, row] of value.entries()) {
      for (const sub of field.fields || []) {
        const msg = checkField(sub, row?.[sub.name], row || {});
        if (msg) return `Item ${i + 1}, ${sub.label.toLowerCase()}: ${msg}`;
      }
    }
  }

  if (field.validate) return field.validate(value, values) || '';
  return '';
}

/**
 * Check every visible field in a config-driven form.
 * Returns { fieldName: message } — empty when all good.
 */
export function validateFields(fields, values, get = (o, p) => p.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o)) {
  const errors = {};
  for (const f of fields) {
    if (!f.name || f.section) continue;
    if (f.showIf && !f.showIf(values)) continue;
    const msg = checkField(f, get(values, f.name), values);
    if (msg) errors[f.name] = msg;
  }
  return errors;
}

/** One stock-in line (stock form or purchase invoice row). Returns a message or ''. */
export function stockLineProblem(l, prefix = '') {
  if (!String(l.batchNo || '').trim()) return `${prefix}Enter the batch number.`;
  if (String(l.batchNo).trim().length > 50) return `${prefix}Batch number must be under 50 characters.`;
  const qty = Number(l.quantity);
  if (!Number.isFinite(qty) || qty < 1) return `${prefix}Quantity must be at least 1.`;
  if (qty > 1_000_000) return `${prefix}Quantity is too large. Check the number.`;
  if (!l.expiryDate) return `${prefix}Enter the expiry date.`;
  if (l.mfgDate && l.mfgDate > new Date().toISOString().slice(0, 10)) return `${prefix}Manufacturing date cannot be in the future.`;
  if (l.mfgDate && l.mfgDate >= l.expiryDate) return `${prefix}Expiry date must be after the manufacturing date.`;
  for (const [k, label, max] of [['purchasePrice', 'Purchase price', 1e7], ['mrp', 'MRP', 1e7], ['gst', 'GST %', 100]]) {
    if (l[k] === undefined || l[k] === null || l[k] === '') continue;
    const n = Number(l[k]);
    if (!Number.isFinite(n) || n < 0 || n > max) return `${prefix}${label} must be between 0 and ${max.toLocaleString('en-IN')}.`;
  }
  return '';
}
