import mongoose from 'mongoose';
import { isEmail, isPhone, isSafeUrl, isMapEmbed, stripControl, RX } from '../utils/validators.js';

/**
 * Validation every model gets, keyed on the field's name. Each model file
 * imports this module first so the plugin is registered before the model is
 * compiled. A field that sets its own maxlength/min keeps it.
 *
 *  - strings: control characters removed, trimmed, length capped
 *  - image / link / website fields: only safe URLs (no javascript: or data:)
 *  - email / phone fields: format checked
 *  - numbers: finite and not negative
 *  - arrays: at most 300 items
 */

const IMAGE = new Set(['image', 'photo', 'logo', 'coverImage', 'thumbnail']);
const WEB = new Set(['website', 'mapLink', 'facebook', 'instagram', 'youtube', 'twitter', 'linkedin']);
const LINK = new Set(['ctaLink', 'link']);
const PHONE = new Set(['phone', 'phoneAlt', 'emergency', 'ambulance', 'deskPhone']);
const LONG = new Set(['content', 'description', 'history', 'procedure', 'about']); // articles and page text
const MEDIUM = new Set([
  'message', 'answer', 'bio', 'intro', 'vision', 'mission', 'recovery', 'note', 'notes', 'adminNote', 'excerpt',
  'shortDescription', 'text', 'summary', 'leaveNote', 'metaDescription', 'purpose', 'address', 'subtitle',
]);
const RAW = new Set(['password']); // never trimmed or altered

const LIMIT = { long: 50000, medium: 5000, url: 2048, short: 500 };
const MAX_ITEMS = 300;

const hasValidator = (type, name) => type.validators.some((v) => v.type === name);

function stringRules(type, field) {
  if (RAW.has(field)) return;
  type.set((v) => (typeof v === 'string' ? stripControl(v).trim() : v));

  if (IMAGE.has(field) || field === 'url') type.validate((v) => isSafeUrl(v, 'image'), 'Enter a full web link starting with https://');
  else if (WEB.has(field)) type.validate((v) => isSafeUrl(v, 'web'), 'Enter a full web link starting with https://');
  else if (LINK.has(field)) type.validate((v) => isSafeUrl(v, 'link'), 'Use a page on this site (/contact), a web link (https://…), tel: or mailto:');
  else if (field === 'mapEmbedUrl') type.validate((v) => isSafeUrl(v, 'web') && isMapEmbed(v), 'Paste the Google Maps embed link (https://www.google.com/maps/…)');
  else if (field === 'email') type.validate((v) => !v || isEmail(v), 'Enter a valid email address.');
  else if (PHONE.has(field)) type.validate((v) => !v || isPhone(v), 'Enter a valid phone number (digits, spaces, + and - only).');
  else if (field === 'whatsapp') type.validate((v) => !v || RX.whatsapp.test(v.replace(/[\s-]/g, '')), 'Enter the WhatsApp number with country code, e.g. 919876543210.');
  else if (field === 'pincode') type.validate((v) => !v || RX.pincode.test(v), 'Enter a 6-digit PIN code.');

  if (!hasValidator(type, 'maxlength')) {
    const isUrl = IMAGE.has(field) || WEB.has(field) || LINK.has(field) || field === 'url' || field === 'mapEmbedUrl';
    const max = isUrl ? LIMIT.url : LONG.has(field) ? LIMIT.long : MEDIUM.has(field) ? LIMIT.medium : LIMIT.short;
    type.validate((v) => v == null || String(v).length <= max, `Keep this under ${max.toLocaleString('en-IN')} characters.`);
  }
}

function numberRules(type) {
  if (hasValidator(type, 'min') || hasValidator(type, 'max')) return;
  type.validate((v) => v == null || (Number.isFinite(v) && v >= 0 && v <= 1e10), 'Enter a number that is 0 or more.');
}

function arrayRules(type, field) {
  type.validate((v) => !Array.isArray(v) || v.length <= MAX_ITEMS, `Keep this list under ${MAX_ITEMS} items.`);
  if (type.caster?.instance === 'String' || type.embeddedSchemaType?.instance === 'String') {
    const max = MEDIUM.has(field) ? LIMIT.medium : LIMIT.short;
    type.validate((v) => !Array.isArray(v) || v.every((s) => s == null || String(s).length <= max), `Each entry must be under ${max} characters.`);
  }
}

export function validationPlugin(schema) {
  schema.eachPath((path, type) => {
    const field = path.split('.').pop();
    if (field === '_id' || field === '__v') return;
    if (type.instance === 'String') stringRules(type, field);
    else if (type.instance === 'Number') numberRules(type);
    else if (type.instance === 'Array') arrayRules(type, field);
  });
}

// Registered once, before any model is compiled.
if (!globalThis.__navyugValidationPlugin) {
  mongoose.plugin(validationPlugin);
  globalThis.__navyugValidationPlugin = true;
}
