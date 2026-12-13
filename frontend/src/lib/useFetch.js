import { useCallback, useEffect, useRef, useState } from 'react';
import { api, ApiError } from './api.js';
import { seed, useSsr } from './ssr.js';

const cache = new Map();
// 404 answers the server rendered (e.g. an unknown doctor), so the browser shows the same "not found" page.
const seededErrors = new Map();
// Keys whose cached answer came with the server-rendered page and has not been shown yet.
const seededKeys = new Set();

// Answers the server already fetched for this page. They are stamped with the server's render time:
// the first render always uses them (so it matches the HTML, however old the cached page is), and
// the usual freshness rule then decides whether to fetch newer data in the background.
if (seed) {
  for (const [key, v] of Object.entries(seed.data)) {
    if (v.error) seededErrors.set(key, new ApiError(v.error.message, v.error.status));
    else {
      cache.set(key, { data: v.data, t: seed.t });
      seededKeys.add(key);
    }
  }
}

const noop = () => {};

/**
 * Server side: read the answer for this request, or start fetching it and suspend.
 * React waits for the promise and renders the component again once it has settled.
 */
function readOnServer(ssr, key, path, params) {
  let entry = ssr.data.get(key);
  if (!entry) {
    entry = { status: 'pending' };
    entry.promise = api(path, { params, timeout: 6000 }).then(
      (d) => Object.assign(entry, { status: 'done', data: d }),
      (err) => Object.assign(entry, { status: 'error', error: { status: err.status || 0, message: err.message } })
    );
    ssr.data.set(key, entry);
  }
  if (entry.status === 'pending') throw entry.promise;
  if (entry.status === 'done') return { data: entry.data, error: null, loading: false, reload: noop, setData: noop };
  // A missing record renders the page's "not found" state; any other failure renders the loading
  // state, which the browser then fills in by fetching again.
  if (entry.error.status === 404) return { data: null, error: new ApiError(entry.error.message, 404), loading: false, reload: noop, setData: noop };
  ssr.apiFailed = true;
  return { data: null, error: null, loading: true, reload: noop, setData: noop };
}

/** The server's answers, as written into the page for the browser (see SSR_DATA_ID). */
export function serializeSsrData(ssr) {
  const out = {};
  for (const [key, e] of ssr.data) {
    if (e.status === 'done') out[key] = { data: e.data };
    else if (e.status === 'error' && e.error.status === 404) out[key] = { error: e.error };
  }
  return { t: Date.now(), origin: ssr.origin, data: out };
}
const fresh = (key, ms) => {
  const h = key && cache.get(key);
  return h && Date.now() - h.t < ms ? h : null;
};

/**
 * Load JSON from the API. Responses are cached per URL for snappy back-navigation.
 *
 * `loading` is true from the very first render until this request has answered, so a page
 * never shows "nothing found" before its data has had a chance to arrive. Only the latest
 * request may end the loading state: a cancelled one (React runs effects twice in
 * development, and quick typing cancels older searches) is ignored.
 *
 * When only the query changes (search, filter, page) the previous results stay on screen
 * while the new ones load. When the path changes (another doctor, another department)
 * the old record is dropped at once, so one page never shows another's data.
 */
export function useFetch(path, { params, enabled = true, cacheMs = 60_000 } = {}) {
  const cacheKey = path ? `${path}?${new URLSearchParams(params || {}).toString()}` : null;
  const active = Boolean(path) && enabled;
  const ssr = useSsr();

  const [state, setState] = useState(() => {
    const h = fresh(cacheKey, cacheMs) || (seededKeys.has(cacheKey) ? cache.get(cacheKey) : null);
    const seeded = !h && cacheKey && seededErrors.get(cacheKey);
    if (seeded) return { key: null, path: null, data: null, error: seeded, errorKey: cacheKey };
    return { key: h ? cacheKey : null, path: h ? path : null, data: h ? h.data : null, error: null, errorKey: null };
  });
  const [inFlight, setInFlight] = useState(false);
  const ctrl = useRef();

  const load = useCallback(async () => {
    if (!active) return;
    ctrl.current?.abort();
    const controller = new AbortController();
    ctrl.current = controller;
    setInFlight(true);
    setState((s) => (s.error ? { ...s, error: null, errorKey: null } : s));
    try {
      const d = await api(path, { params, signal: controller.signal });
      if (controller.signal.aborted) return;
      cache.set(cacheKey, { data: d, t: Date.now() });
      setState({ key: cacheKey, path, data: d, error: null, errorKey: null });
    } catch (err) {
      if (err.name === 'AbortError' || controller.signal.aborted) return;
      setState((s) => ({ ...s, error: err, errorKey: cacheKey }));
    } finally {
      if (ctrl.current === controller && !controller.signal.aborted) setInFlight(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [cacheKey, active]);

  useEffect(() => {
    if (seededErrors.has(cacheKey)) {
      // The server already found this record missing; the "not found" page is on screen.
      seededErrors.delete(cacheKey);
      return undefined;
    }
    seededKeys.delete(cacheKey);
    const h = fresh(cacheKey, cacheMs);
    if (h) {
      // Keep the same state object when this answer is already shown (e.g. it came with the
      // server-rendered page), so providers do not re-render for nothing.
      setState((s) => (s.key === cacheKey && s.data === h.data && !s.error ? s : { key: cacheKey, path, data: h.data, error: null, errorKey: null }));
      setInFlight(false);
      return undefined;
    }
    load();
    return () => ctrl.current?.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [load]);

  const reload = useCallback(() => {
    if (cacheKey) cache.delete(cacheKey);
    return load();
  }, [cacheKey, load]);

  const setData = useCallback((updater) => setState((s) => ({ ...s, data: typeof updater === 'function' ? updater(s.data) : updater })), []);

  if (ssr && active) return readOnServer(ssr, cacheKey, path, params);

  const error = state.errorKey === cacheKey ? state.error : null;
  // Keep showing earlier results only for the same path (a new search or page of the same list).
  const data = state.key === cacheKey || (state.path === path && state.data) ? state.data : null;
  const answered = state.key === cacheKey || Boolean(error);
  const loading = active && (inFlight || !answered);

  return { data, error, loading, reload, setData };
}

export const clearFetchCache = () => cache.clear();
