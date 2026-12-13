import { createRoot, hydrateRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import Root from './Root.jsx';
import { preloadPage } from './App.jsx';
// Fonts are served from this site (no render-blocking request to Google). Each weight is split
// by alphabet, and the browser downloads only the parts a page uses (Devanagari only for Hindi or ₹).
import '@fontsource/mukta/400.css';
import '@fontsource/mukta/500.css';
import '@fontsource/mukta/600.css';
import '@fontsource/mukta/700.css';
import '@fontsource-variable/eczar/index.css'; // one file for all heading weights
import './index.css';

// Optional Google Analytics (set VITE_GA_ID in .env)
const GA = import.meta.env.VITE_GA_ID;
if (GA) {
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${GA}`;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function gtag() {
    window.dataLayer.push(arguments); // eslint-disable-line prefer-rest-params
  };
  window.gtag('js', new Date());
  window.gtag('config', GA);
}

/**
 * React does not adopt the <title>/<meta> tags the server put in <head>: it adds its own copies,
 * and on later navigation it would update only those, leaving the server's title in the tab.
 * Remove the server's tags (between the markers from api/render.js); React writes them again at once.
 */
function dropServerHead() {
  let inside = false;
  for (const node of [...document.head.childNodes]) {
    const marker = node.nodeType === Node.COMMENT_NODE ? node.data : null;
    if (marker === 'ssr-head') inside = true;
    if (inside) node.remove();
    if (marker === '/ssr-head') break;
  }
}

const app = (
  <BrowserRouter>
    <Root />
  </BrowserRouter>
);
const container = document.getElementById('root');

// Public pages arrive already rendered by the server (api/render.js): attach React to that HTML.
// The admin panel and `npm run dev` get an empty page and render in the browser as before.
// The page's own code is fetched first, so React attaches to the whole page in one pass. (Otherwise
// any update above a page still waiting for its code makes React throw that HTML away and redraw it.)
if (container.hasChildNodes()) {
  preloadPage(window.location.pathname)
    .catch(() => {}) // without the code React still hydrates, just in two steps
    .then(() => {
      dropServerHead();
      hydrateRoot(container, app);
    });
}
else createRoot(container).render(app);
