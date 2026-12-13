// Runs after the client and server builds (npm run build).
//
// dist/index.html is moved to dist/_shell.html, so the CDN does not serve the empty page for "/"
// and every page URL reaches the server renderer (api/render.js). The admin panel keeps using
// the shell (see vercel.json). The same HTML is saved as ssr/template.js for the renderer.
import { readdir, readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
let html = await readFile(new URL('dist/index.html', root), 'utf8');

// Preload the two fonts every page shows first (body text and headings, Latin letters), so the
// browser fetches them alongside the stylesheet instead of after it.
const assets = await readdir(new URL('dist/assets/', root));
const preloads = ['mukta-latin-400-normal', 'eczar-latin-wght-normal'].map((name) => {
  const file = assets.find((f) => f.startsWith(name) && f.endsWith('.woff2'));
  if (!file) throw new Error(`postbuild: font file ${name}*.woff2 not found in dist/assets`);
  return `<link rel="preload" href="/assets/${file}" as="font" type="font/woff2" crossorigin />`;
});
html = html.replace('</head>', `    ${preloads.join('\n    ')}\n  </head>`);
if (!html.includes('<div id="root"></div>')) throw new Error('index.html must contain <div id="root"></div> for server-side rendering');
await writeFile(new URL('dist/_shell.html', root), html);
await rm(new URL('dist/index.html', root));
await writeFile(new URL('ssr/template.js', root), `export default ${JSON.stringify(html)};\n`);
console.log('postbuild: dist/_shell.html and ssr/template.js written');
