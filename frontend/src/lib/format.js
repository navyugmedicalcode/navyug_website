import { now } from './clock.js';

export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DAYS_FULL = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

/** "14:30" -> "2:30 PM" */
export function time12(t) {
  if (!t) return '';
  const [h, m] = t.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2, '0')} ${ap}`;
}

/** Compact "9–1:30 PM" style range. */
export function range12(a, b) {
  return `${time12(a)} – ${time12(b)}`;
}

/** YYYY-MM-DD today in India time. */
export function istToday(offsetDays = 0) {
  const d = new Date(now() + offsetDays * 864e5);
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

export function weekdayOf(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export function niceDate(d, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!d) return '';
  const date = typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d) ? new Date(`${d}T12:00:00+05:30`) : new Date(d);
  return date.toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', ...opts });
}

export const inr = (n) =>
  typeof n === 'number' ? n.toLocaleString('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: n % 1 ? 2 : 0 }) : '';

export const telHref = (p) => `tel:${String(p || '').replace(/[^\d+]/g, '')}`;
export const waHref = (n, text = '') => `https://wa.me/${String(n || '').replace(/\D/g, '')}${text ? `?text=${encodeURIComponent(text)}` : ''}`;

export const initials = (name = '') =>
  name
    .replace(/^(dr|mr|mrs|ms)\.?\s+/i, '')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();

/** Group a doctor's schedule by weekday: { 1: [{start,end,room}], ... } */
export function scheduleByDay(schedule = []) {
  const out = {};
  for (const s of schedule) (out[s.day] ||= []).push(s);
  Object.values(out).forEach((arr) => arr.sort((a, b) => a.start.localeCompare(b.start)));
  return out;
}

export const youtubeId = (url = '') => /(?:youtu\.be\/|v=|embed\/|shorts\/)([\w-]{11})/.exec(url)?.[1];

/**
 * Links typed in the admin panel are checked by the server, but check again
 * when rendering: a javascript: or data: link must never reach an href.
 * Returns the link if it is http(s), a site path, #anchor, tel: or mailto:, otherwise ''.
 */
export function safeHref(url) {
  if (typeof url !== 'string') return '';
  const v = url.trim();
  if (!v) return '';
  if (/^\/(?![/\\])/.test(v) || /^#[\w-]*$/.test(v) || /^(tel|mailto):/i.test(v)) return v;
  try {
    const u = new URL(v);
    return u.protocol === 'https:' || u.protocol === 'http:' ? u.href : '';
  } catch {
    return '';
  }
}

/** Map iframes may only load Google Maps. */
export function safeEmbed(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'https:' && /(^|\.)google\.(com|co\.in)$/.test(u.hostname) && u.pathname.startsWith('/maps') ? u.href : '';
  } catch {
    return '';
  }
}
