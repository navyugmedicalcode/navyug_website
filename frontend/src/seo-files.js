import { API_URL } from './lib/api.js';
import { staticPaths } from './App.jsx';

/*
 * /sitemap.xml, /robots.txt and /llms.txt, served by api/render.js.
 *
 * Every address uses `base`, the address the site is really visited at (https://www.… on the live
 * site), so crawlers never find links that redirect. Departments, doctors, treatments and blog posts
 * come from the API, so new ones appear without any extra step.
 */

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const day = (d) => (d ? new Date(d).toISOString().slice(0, 10) : null);
const isUrl = (s) => typeof s === 'string' && /^https?:\/\//.test(s);

// Which API list fills which section of the site, and the field holding each record's photo.
const DETAIL = {
  departments: { folder: 'departments', photo: 'image', name: 'name' },
  doctors: { folder: 'doctors', photo: 'photo', name: 'name' },
  treatments: { folder: 'treatments', photo: 'image', name: 'name' },
  posts: { folder: 'blog', photo: 'coverImage', name: 'title' },
};
const link = (base, folder, r) => `${base}/${folder}/${encodeURIComponent(r.slug)}`;

/** GET a public API path as JSON. The renderer's key (if set) keeps it clear of the rate limit. */
async function api(path) {
  const headers = process.env.SSR_API_KEY ? { 'x-ssr-key': process.env.SSR_API_KEY } : {};
  const res = await fetch(`${API_URL}${path}`, { headers, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${path}: API answered ${res.status}`);
  return res.json();
}

/** Returns the XML, and whether it is complete (false when the API could not be reached). */
export async function sitemapXml(base) {
  const pages = staticPaths.map((path) => ({ loc: base + path }));
  let complete = true;
  try {
    const records = await api('/public/sitemap');
    for (const [key, { folder, photo, name }] of Object.entries(DETAIL)) {
      for (const r of records[key] || []) {
        if (!r.slug) continue;
        // The photo shown on the page, so it can turn up in Google Images with its page.
        const image = isUrl(r[photo]) ? { loc: r[photo], title: r[name] } : null;
        pages.push({ loc: link(base, folder, r), lastmod: day(r.updatedAt), image });
      }
    }
  } catch (err) {
    // Without the API the sitemap still lists the fixed pages rather than failing.
    console.error('[sitemap] could not load records from the API:', err.message);
    complete = false;
  }
  const urls = pages.map(
    (p) =>
      `  <url><loc>${esc(p.loc)}</loc>${p.lastmod ? `<lastmod>${p.lastmod}</lastmod>` : ''}${
        p.image ? `<image:image><image:loc>${esc(p.image.loc)}</image:loc></image:image>` : ''
      }</url>`,
  );
  return {
    complete,
    xml: `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:image="http://www.google.com/schemas/sitemap-image/1.1">\n${urls.join('\n')}\n</urlset>\n`,
  };
}

export function robotsTxt(base) {
  return `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/\n\nSitemap: ${base}/sitemap.xml\n`;
}

/* llms.txt: a plain Markdown guide to the site for AI assistants (ChatGPT, Claude, Perplexity, Gemini),
 * following the llmstxt.org format: the name, a one-line summary, key facts, then links with notes. */

// The fixed pages, in the order a patient would look for them, with what each one answers.
const PAGES = {
  '/': ['Home', 'overview, emergency numbers and quick links'],
  '/about': ['About us', 'history, leadership, facilities and awards'],
  '/departments': ['Departments & services', 'every department and what it treats'],
  '/doctors': ['Doctors & OPD timings', 'all doctors with their weekly OPD days and times'],
  '/treatments': ['Treatments & procedures', 'what each procedure is for, how it is done and recovery'],
  '/appointment': ['Book an appointment', 'online OPD booking: pick department, doctor, date and time'],
  '/contact': ['Contact & directions', 'address, phone numbers, map and OPD timings'],
  '/insurance': ['Insurance & TPA', 'cashless treatment, insurers and TPAs accepted, Ayushman Bharat'],
  '/medicines': ['Medicines & prices', 'hospital pharmacy list with prices and stock (FSDA Uttar Pradesh disclosure)'],
  '/equipment': ['Medical equipment', 'MRI, CT, X-ray, ultrasound and other machines'],
  '/faq': ['FAQ', 'common questions about visiting, appointments, payment and insurance'],
  '/blog': ['Health blog', 'health tips from the doctors and hospital news'],
  '/feedback': ['Patient feedback', 'patient reviews, and a form to leave one'],
  '/gallery': ['Gallery', 'photos and videos of the hospital'],
  '/privacy-policy': ['Privacy policy', null],
  '/terms': ['Terms of use', null],
  '/disclaimer': ['Disclaimer', null],
};
// Shown under "Optional": the llmstxt.org section an assistant may skip when it is short of space.
const OPTIONAL = new Set(['/gallery', '/privacy-policy', '/terms', '/disclaimer']);

/** One line of Markdown: no line breaks, and no brackets that would break a link. */
const md = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();
const label = (s) => md(s).replace(/[[\]]/g, '');
const item = (title, url, note) => `- [${label(title)}](${url})${md(note) ? `: ${md(note)}` : ''}`;

/** Returns the Markdown, and whether it is complete (false when the API could not be reached). */
export async function llmsTxt(base) {
  const [settings, records] = await Promise.allSettled([api('/public/settings'), api('/public/sitemap')]);
  const s = settings.status === 'fulfilled' ? settings.value : {};
  const r = records.status === 'fulfilled' ? records.value : {};
  for (const x of [settings, records]) if (x.status === 'rejected') console.error('[llms.txt]', x.reason?.message);

  const name = s.hospitalName || 'Navyug Medical Center';
  const c = s.contact || {};
  const place = [c.addressLine, c.city, c.state, c.pincode].filter(Boolean).join(', ') || 'Malviya Road, Basti, Uttar Pradesh';
  const out = [`# ${name}`, '', `> ${md(s.shortDescription) || `Multi-speciality hospital in ${place}.`}`, ''];

  const facts = [
    ['Location', `${place}, India`],
    ['Emergency (24×7)', c.emergency],
    ['Ambulance', c.ambulance],
    ['Phone', [c.phone, c.phoneAlt].filter(Boolean).join(', ')],
    ['WhatsApp', /^\d{10,15}$/.test(c.whatsapp || '') ? `+${c.whatsapp}` : c.whatsapp],
    ['Email', c.email],
    ['OPD timings', (s.opdTimings || []).map((o) => `${md(o.label)}: ${md(o.time)}`).join('; ') || c.workingHours],
    ['Directions', c.mapLink],
    ['Book an appointment', `${base}/appointment`],
    ['Established', s.established],
    ['Beds', s.stats?.beds],
  ].filter(([, v]) => v);
  out.push('Key facts:', ...facts.map(([k, v]) => `- ${k}: ${md(v)}`), '');
  out.push(
    'Medical content on this site is general information written for patients, not a diagnosis. For emergencies call the emergency number above; for advice about a specific condition, book a consultation.',
    '',
  );

  const fixed = staticPaths.filter((p) => PAGES[p]);
  out.push('## Main pages', ...fixed.filter((p) => !OPTIONAL.has(p)).map((p) => item(PAGES[p][0], base + p, PAGES[p][1])), '');

  const section = (heading, list, toItem) => {
    if (list?.length) out.push(`## ${heading}`, ...list.filter((x) => x.slug).map(toItem), '');
  };
  section('Departments', r.departments, (d) => item(d.name, link(base, 'departments', d), d.shortDescription));
  section('Doctors', r.doctors, (d) =>
    item(
      d.name,
      link(base, 'doctors', d),
      [
        [d.designation, d.specialisation || d.department?.name].filter(Boolean).join(', '),
        d.department?.name && d.specialisation ? `${d.department.name} department` : '',
        d.qualification,
        d.experience ? `${d.experience} years of experience` : '',
      ]
        .filter(Boolean)
        .join('; '),
    ),
  );
  section('Treatments & procedures', r.treatments, (t) =>
    item(t.name, link(base, 'treatments', t), [md(t.shortDescription), t.department?.name && `(${t.department.name})`].filter(Boolean).join(' ')),
  );
  section('Health blog', r.posts, (p) =>
    item(p.title, link(base, 'blog', p), [p.publishedAt && day(p.publishedAt), md(p.excerpt)].filter(Boolean).join(': ')),
  );

  out.push(
    '## Optional',
    ...fixed.filter((p) => OPTIONAL.has(p)).map((p) => item(PAGES[p][0], base + p, PAGES[p][1])),
    item('Sitemap', `${base}/sitemap.xml`, 'every page, with the date it last changed'),
    '',
  );
  return { complete: settings.status === 'fulfilled' && records.status === 'fulfilled', text: out.join('\n') };
}
