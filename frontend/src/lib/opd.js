import { DAYS, istToday, time12, weekdayOf } from './format.js';
import { now as clockNow } from './clock.js';

/** Current time in India as "HH:MM". */
export function istClock() {
  return new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(clockNow()));
}

const ymd = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);

/** Same rule as the server: leave dates are stored as UTC midnight, so compare YYYY-MM-DD strings. */
export function onLeaveOn(doctor, date) {
  if (!doctor.onLeave) return false;
  const from = ymd(doctor.leaveFrom) || '0000-00-00';
  const to = ymd(doctor.leaveTo) || '9999-12-31';
  return date >= from && date <= to;
}

/**
 * When can a patient next see this doctor?
 * Returns { state: 'in' | 'today' | 'tomorrow' | 'later' | 'leave' | 'off', ... } or null if no OPD hours are set.
 */
export function nextOpd(doctor) {
  const schedule = doctor.schedule || [];
  if (!schedule.length) return null;
  if (doctor.available === false) return { state: 'off' };
  const now = istClock();
  const today = istToday();
  for (let offset = 0; offset < 8; offset++) {
    const date = istToday(offset);
    if (onLeaveOn(doctor, date)) continue;
    const day = weekdayOf(date);
    const sessions = schedule.filter((s) => s.day === day).sort((a, b) => a.start.localeCompare(b.start));
    for (const s of sessions) {
      if (offset === 0 && s.end <= now) continue;
      if (offset === 0 && s.start <= now) return { state: 'in', until: s.end, room: s.room };
      return { state: offset === 0 ? 'today' : offset === 1 ? 'tomorrow' : 'later', day, start: s.start, end: s.end };
    }
  }
  return onLeaveOn(doctor, today) ? { state: 'leave', back: ymd(doctor.leaveTo) } : null;
}

/** Short human line for a nextOpd() result. */
export function opdLine(n) {
  if (!n) return '';
  switch (n.state) {
    case 'in':
      return `In OPD now, till ${time12(n.until)}`;
    case 'today':
      return `Today, ${time12(n.start)} – ${time12(n.end)}`;
    case 'tomorrow':
      return `Tomorrow, ${time12(n.start)}`;
    case 'later':
      return `Next OPD ${DAYS[n.day]}, ${time12(n.start)}`;
    case 'leave':
      return n.back ? `On leave till ${new Date(n.back).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : 'On leave';
    default:
      return 'Not taking appointments';
  }
}
