// All hospital dates are handled in India Standard Time.
const TZ = 'Asia/Kolkata';

/** YYYY-MM-DD for "today" (or a given Date) in IST. */
export function istDate(d = new Date()) {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
}

/** Current HH:MM in IST. */
export function istTime(d = new Date()) {
  return new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
}

/** Weekday 0-6 (Sun-Sat) for a YYYY-MM-DD string. */
export function weekday(dateStr) {
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

export const isDateStr = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s));

const toMin = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
};
const toTime = (min) => `${String(Math.floor(min / 60)).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`;

/** Build "HH:MM" slots between start and end. */
export function buildSlots(start, end, step = 15) {
  const out = [];
  for (let t = toMin(start); t + step <= toMin(end); t += step) out.push(toTime(t));
  return out;
}

export { toMin };
