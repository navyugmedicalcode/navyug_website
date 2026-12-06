import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from './api.js';

const cache = new Map();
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

  const [state, setState] = useState(() => {
    const h = fresh(cacheKey, cacheMs);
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
    const h = fresh(cacheKey, cacheMs);
    if (h) {
      setState({ key: cacheKey, path, data: h.data, error: null, errorKey: null });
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

  const error = state.errorKey === cacheKey ? state.error : null;
  // Keep showing earlier results only for the same path (a new search or page of the same list).
  const data = state.key === cacheKey || (state.path === path && state.data) ? state.data : null;
  const answered = state.key === cacheKey || Boolean(error);
  const loading = active && (inFlight || !answered);

  return { data, error, loading, reload, setData };
}

export const clearFetchCache = () => cache.clear();
