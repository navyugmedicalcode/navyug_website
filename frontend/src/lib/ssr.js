import { createContext, useContext } from 'react';

/**
 * Server-side rendering state for one request.
 *
 * On the server, `useFetch` reads API data from `data` and waits for it (React suspends until the
 * request answers), so the HTML Google receives already contains the page's text. The same
 * answers are written into the page as JSON and fed back to `useFetch` in the browser, so the
 * first browser render matches the server HTML exactly and nothing is fetched twice.
 *
 * In the browser this context is null.
 */
export const SsrContext = createContext(null);
export const useSsr = () => useContext(SsrContext);

export const isServer = typeof window === 'undefined';

export function createSsrState(origin = '') {
  // status: 404 when the page (or its record) does not exist. apiFailed: the API could not answer,
  // so the page was rendered without its content (see entry-server.jsx). origin: the site's main
  // address (https://www.navyugmedicalcenter.in), for canonical links and structured data.
  return { data: new Map(), status: 200, apiFailed: false, origin };
}

/** Id of the <script type="application/json"> tag that carries the server's API answers. */
export const SSR_DATA_ID = '__SSR_DATA__';

/**
 * In the browser: what the server sent with the page, or null for a page rendered in the browser.
 * `t` is when the server rendered it (ms), `data` its API answers keyed like useFetch's cache.
 */
export const seed = (() => {
  if (isServer) return null;
  const el = document.getElementById(SSR_DATA_ID);
  if (!el) return null;
  try {
    const parsed = JSON.parse(el.textContent);
    return parsed && typeof parsed.t === 'number' && parsed.data ? parsed : null;
  } catch {
    return null; // a broken seed only means the page fetches its data again
  }
})();

/**
 * The site's main address, without a trailing slash: the server's answer (api/render.js picks it
 * from SITE_URL or the request), carried to the browser with the page so both render the same links.
 */
export function useSiteOrigin() {
  const ssr = useSsr();
  if (ssr) return ssr.origin;
  return seed?.origin || (isServer ? '' : window.location.origin);
}
