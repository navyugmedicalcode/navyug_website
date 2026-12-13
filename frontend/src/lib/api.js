const BASE = (import.meta.env.VITE_API_URL || 'http://localhost:5000').replace(/\/$/, '');
export const API_URL = `${BASE}/api`;

const TOKEN_KEY = 'navyug_token';
const hasStorage = typeof localStorage !== 'undefined';
export const getToken = () => (hasStorage ? localStorage.getItem(TOKEN_KEY) : null);
export const setToken = (t) => (t ? localStorage.setItem(TOKEN_KEY, t) : localStorage.removeItem(TOKEN_KEY));

export class ApiError extends Error {
  constructor(message, status, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

/** fetch wrapper: JSON in/out, auth header, readable errors. */
export async function api(path, { method = 'GET', body, params, raw, signal, timeout } = {}) {
  // `timeout` (ms) is used by server-side rendering, so a slow API cannot hold a page forever.
  if (timeout) signal = AbortSignal.timeout(timeout);
  const url = new URL(API_URL + path);
  if (params) Object.entries(params).forEach(([k, v]) => v !== undefined && v !== null && v !== '' && url.searchParams.set(k, v));
  const headers = {};
  // Server-side rendering only (never in the browser bundle): identifies the renderer to the API so
  // its calls are not rate-limited. Set the same SSR_API_KEY on the backend and frontend projects.
  if (typeof window === 'undefined' && typeof process !== 'undefined' && process.env.SSR_API_KEY) headers['x-ssr-key'] = process.env.SSR_API_KEY;
  const token = getToken();
  if (token) headers.Authorization = `Bearer ${token}`;
  const isForm = body instanceof FormData;
  if (body && !isForm) headers['Content-Type'] = 'application/json';

  let res;
  try {
    res = await fetch(url, { method, headers, body: body ? (isForm ? body : JSON.stringify(body)) : undefined, signal });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    if (err.name === 'TimeoutError') throw new ApiError('The server took too long to answer.', 0);
    throw new ApiError('Cannot reach the server. Check your internet connection and try again.', 0);
  }
  if (raw && res.ok) return res;
  const data = res.headers.get('content-type')?.includes('application/json') ? await res.json() : null;
  if (!res.ok) {
    if (res.status === 401 && token && path !== '/auth/login') {
      setToken(null);
      window.dispatchEvent(new Event('navyug:logout'));
    }
    throw new ApiError(data?.message || `Request failed (${res.status})`, res.status, data?.details);
  }
  return data;
}

/** Download a file from an authenticated endpoint. */
export async function download(path, params, fallbackName = 'download') {
  const res = await api(path, { params, raw: true });
  const blob = await res.blob();
  const cd = res.headers.get('content-disposition') || '';
  const name = /filename="?([^"]+)"?/.exec(cd)?.[1] || fallbackName;
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}
