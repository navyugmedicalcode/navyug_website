// Local check of the production build with server-side rendering, the way Vercel serves it:
//   npm run build && npm run preview
// Files from dist/ are served as they are, /admin gets the browser-rendered shell, and every other
// URL goes through api/render.js.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';
import handler from '../api/render.js';

const dist = fileURLToPath(new URL('../dist/', import.meta.url));
const port = Number(process.env.PORT) || 4173;
const TYPES = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon', '.txt': 'text/plain', '.xml': 'application/xml', '.woff2': 'font/woff2', '.webp': 'image/webp',
};

// Compress text like Vercel does, so local speed tests are realistic.
const compressible = /^(text\/|application\/(json|xml|manifest))/;

async function sendFile(req, res, file) {
  const type = TYPES[extname(file)] || 'application/octet-stream';
  let body = await readFile(file);
  res.setHeader('Content-Type', type);
  if (file.includes('/assets/')) res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  if (compressible.test(type) && /gzip/.test(req.headers['accept-encoding'] || '')) {
    body = gzipSync(body);
    res.setHeader('Content-Encoding', 'gzip');
  }
  res.end(body);
}

// Rendered pages are compressed too.
function gzipResponse(req, res) {
  if (!/gzip/.test(req.headers['accept-encoding'] || '')) return res;
  const end = res.end.bind(res);
  res.end = (chunk) => {
    res.setHeader('Content-Encoding', 'gzip');
    return end(gzipSync(chunk));
  };
  return res;
}

createServer(async (req, res) => {
  const path = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  // Same redirects as vercel.json (trailingSlash: false, /index.html → /).
  const target = path === '/index.html' ? '/' : path.length > 1 && path.endsWith('/') ? path.replace(/\/+$/, '') : null;
  if (target !== null) {
    res.writeHead(308, { Location: target + (req.url.includes('?') ? req.url.slice(req.url.indexOf('?')) : '') });
    return res.end();
  }
  if (path === '/favicon.ico') return sendFile(req, res, join(dist, 'favicon.png'));
  const file = join(dist, normalize(path));
  if (file.startsWith(dist) && path !== '/' && (await stat(file).catch(() => null))?.isFile()) return sendFile(req, res, file);
  if (path === '/admin' || path.startsWith('/admin/')) return sendFile(req, res, join(dist, '_shell.html'));
  return handler(req, gzipResponse(req, res));
}).listen(port, () => console.log(`SSR preview on http://localhost:${port}`));
