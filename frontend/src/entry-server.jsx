import { prerender } from 'react-dom/static';
import { StaticRouter } from 'react-router-dom';
import Root from './Root.jsx';
import { SsrContext, createSsrState, SSR_DATA_ID } from './lib/ssr.js';
import { serializeSsrData } from './lib/useFetch.js';

export { llmsTxt, robotsTxt, sitemapXml } from './seo-files.js';

// Tags React hoists out of the page (<title>, <meta>, <link>, …): it writes them ahead of the markup.
const HEAD_TAG = /^(?:<title>[\s\S]*?<\/title>|<meta\b[^>]*>|<link\b[^>]*>|<style\b[^>]*>[\s\S]*?<\/style>|<script\b[^>]*>[\s\S]*?<\/script>)/;

function splitHead(markup) {
  let head = '';
  let rest = markup;
  for (let m = HEAD_TAG.exec(rest); m; m = HEAD_TAG.exec(rest)) {
    head += m[0];
    rest = rest.slice(m[0].length);
  }
  return { head, body: rest };
}

// JSON inside <script> must not be able to close the tag.
const safeJson = (v) => JSON.stringify(v).replace(/</g, '\\u003c').replace(/[\u2028\u2029]/g, (c) => `\\u${c.charCodeAt(0).toString(16)}`);

/**
 * Render one public page to HTML, waiting for its code and its API data.
 * Returns the tags for <head>, the markup for #root, the page's API data as a script tag, and the HTTP status.
 */
export async function render(url, { origin = '' } = {}) {
  const ssr = createSsrState(origin);
  const tree = (
    <SsrContext.Provider value={ssr}>
      <StaticRouter location={url}>
        <Root />
      </StaticRouter>
    </SsrContext.Provider>
  );
  // React waits for the page's lazy code chunk and every API answer before finishing. The huge chunk
  // size keeps all of it inline: by default React moves sections over 12.8 KB into a hidden block
  // swapped in by an inline script, which the site's CSP blocks and crawlers may not run.
  const { prelude } = await prerender(tree, {
    progressiveChunkSize: Number.MAX_SAFE_INTEGER,
    onError: (err) => console.error('[ssr]', url, err),
  });

  const markup = await new Response(prelude).text();
  const { head, body } = splitHead(markup);
  const data = `<script type="application/json" id="${SSR_DATA_ID}">${safeJson(serializeSsrData(ssr))}</script>`;
  // 503 when the API failed: the HTML has no content yet (the browser fetches it), and Google must
  // retry later rather than index an empty page. A missing page stays 404.
  const status = ssr.status === 404 ? 404 : ssr.apiFailed ? 503 : 200;
  return { head, body, data, status };
}
