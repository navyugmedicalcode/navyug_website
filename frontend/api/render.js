// Server-side rendering for the public site (Vercel Function).
//
// vercel.json sends every page URL here. The page is rendered with its data from the backend API,
// so Google and link previews receive the real text, title and description instead of an empty
// <div id="root">. In the browser, React then takes over the same HTML (hydration).
//
// The files imported below are produced by `npm run build` (see scripts/postbuild.mjs).
import { llmsTxt, render, robotsTxt, sitemapXml } from '../ssr/entry-server.js';
import template from '../ssr/template.js';

// The default tags in index.html, replaced by each page's own when it renders them.
const DEFAULT_TITLE = /<title>[\s\S]*?<\/title>\s*/;
const DEFAULT_DESCRIPTION = /<meta name="description"[^>]*>\s*/;
// All Open Graph and X (Twitter) tags: a page that sets its own replaces the whole set, so a preview
// never mixes the page's title with the template's picture.
const DEFAULT_SOCIAL = /<meta (?:property="og:|name="twitter:)[^>]*>\s*/g;

function page({ head, body, data }) {
  let html = template;
  if (head.includes('<title>')) html = html.replace(DEFAULT_TITLE, '');
  if (head.includes('name="description"')) html = html.replace(DEFAULT_DESCRIPTION, '');
  if (head.includes('property="og:')) html = html.replace(DEFAULT_SOCIAL, '');
  // The markers let the browser swap these tags for React's own (see main.jsx).
  return html.replace('</head>', `<!--ssr-head-->${head}<!--/ssr-head--></head>`).replace('<div id="root"></div>', `<div id="root">${body}</div>${data}`);
}

/**
 * The site's own address, for sitemap and robots.txt links: SITE_URL if set in the environment,
 * otherwise the address this request came to (https://www.navyugmedicalcenter.in on the live site).
 */
function siteUrl(req) {
  if (process.env.SITE_URL) return process.env.SITE_URL.replace(/\/$/, '');
  const host = req.headers['x-forwarded-host'] || req.headers.host;
  const proto = req.headers['x-forwarded-proto'] || (/^(localhost|127\.)/.test(host) ? 'http' : 'https');
  return `${String(proto).split(',')[0]}://${host}`;
}

const SEO_FILES = new Set(['/sitemap.xml', '/robots.txt', '/llms.txt']);

async function seoFile(req, res, path) {
  const cached = 'public, max-age=0, s-maxage=3600, stale-while-revalidate=86400';
  const base = siteUrl(req);
  if (path === '/robots.txt') {
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Cache-Control', cached);
    return res.end(robotsTxt(base));
  }
  const { complete, xml, text } = path === '/sitemap.xml' ? await sitemapXml(base) : await llmsTxt(base);
  // Markdown, sent as plain text so a browser shows it instead of downloading it.
  res.setHeader('Content-Type', xml ? 'application/xml; charset=utf-8' : 'text/plain; charset=utf-8');
  // A file missing the doctors and other records (API unreachable) must not be kept by the CDN.
  res.setHeader('Cache-Control', complete ? cached : 'no-store');
  res.end(xml || text);
}

export default async function handler(req, res) {
  const url = req.url?.startsWith('/api/') ? '/' : req.url || '/';
  const path = url.split('?')[0];
  if (SEO_FILES.has(path)) return seoFile(req, res, path);
  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  try {
    const result = await render(url, { origin: siteUrl(req) });
    res.statusCode = result.status;
    if (result.status === 503) {
      // The API could not answer: visitors still get a working page (it loads its data in the
      // browser), crawlers are told to come back, and the CDN must not keep this copy.
      res.setHeader('Retry-After', '120');
      res.setHeader('Cache-Control', 'no-store');
      res.end(page(result));
      return;
    }
    // Vercel's CDN serves each page from cache. For a minute it counts as fresh; after that, for up to
    // a day, the cached copy is still sent at once while a new one renders in the background. So
    // visits almost never wait for the server, and the browser fetches newer data straight after
    // opening a copy older than a minute (lib/useFetch.js), so visitors still see admin edits.
    // A "not found" is kept only briefly, so a page that is added later (a new doctor) shows at once.
    res.setHeader('Cache-Control', result.status === 404 ? 'public, max-age=0, s-maxage=60' : 'public, max-age=0, s-maxage=60, stale-while-revalidate=86400');
    res.end(page(result));
  } catch (err) {
    // Never show a broken page: fall back to the browser-rendered app. Crawlers get 503 so they
    // come back later instead of indexing the empty shell.
    console.error('[ssr] failed for', url, err);
    res.statusCode = 503;
    res.setHeader('Retry-After', '120');
    res.setHeader('Cache-Control', 'no-store');
    res.end(template);
  }
}
