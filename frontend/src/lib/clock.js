import { useLayoutEffect } from 'react';
import { seed } from './ssr.js';

/*
 * The time that time-dependent UI ("In OPD now", today's date, the live clock) renders with.
 *
 * A server-rendered page can be a few seconds to a few minutes old by the time it opens (Vercel's
 * CDN caches it). While React attaches to that HTML, the browser must render exactly what the
 * server did, so until then `now()` returns the server's render time. <ReleaseClock /> switches
 * to the real time as soon as the page has hydrated; pages refresh their data right after, which
 * re-renders anything that showed the old time.
 */
let frozen = seed?.t ?? null;

export const now = () => frozen ?? Date.now();

/** Render once at the end of the server-rendered tree (inside the page's Suspense boundary). */
export function ReleaseClock() {
  // A layout effect runs before every passive effect of the same commit, so components that
  // read the time in their own effects (the OPD board's clock) already get the real time.
  useLayoutEffect(() => {
    frozen = null;
  }, []);
  return null;
}
