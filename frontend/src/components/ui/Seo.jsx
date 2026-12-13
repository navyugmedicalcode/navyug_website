import { useLocation } from 'react-router-dom';
import { useSite } from '../../lib/site.jsx';
import { useSiteOrigin } from '../../lib/ssr.js';
import { isCloudinary } from '../../lib/img.js';

// Google shows about 155–160 characters of a description; longer text is cut mid-sentence.
const MAX = 158;
// Below this a description says too little, so the page's `more` sentence is added.
const MIN = 110;

/** Collapse spaces and cut at a word boundary under MAX characters. */
export function clip(text, max = MAX) {
  const s = String(text || '').replace(/\s+/g, ' ').trim();
  if (s.length <= max) return s;
  const cut = s.slice(0, max - 1);
  return `${cut.slice(0, cut.lastIndexOf(' ') > max * 0.6 ? cut.lastIndexOf(' ') : cut.length).replace(/[\s,.;:–—-]+$/, '')}…`;
}

// Link previews (WhatsApp, Facebook, LinkedIn, X) show a wide 1200 × 630 picture best.
const SHARE = { width: 1200, height: 630 };
// Built-in picture with the logo and hospital name (public/og-image.jpg), when nothing else is set.
const DEFAULT_SHARE = { url: '/og-image.jpg', ...SHARE, type: 'image/jpeg' };

/**
 * The picture for link previews. Cloudinary and Unsplash photos become 1200 × 630 JPEG (every preview
 * bot reads JPEG; some cannot read WebP or AVIF). A portrait (`face`, for doctors) is shown whole,
 * centred on a band of its own background colour, since cropping it that wide cuts off the head.
 * Other addresses are used as they are, without a declared size.
 */
export function shareImage(url, { face = false } = {}) {
  if (!url) return null;
  if (isCloudinary(url)) {
    const crop = `${face ? 'c_pad,b_auto:predominant' : 'c_fill,g_auto'},w_${SHARE.width},h_${SHARE.height}`;
    return { url: url.replace('/upload/', `/upload/f_jpg,q_auto,${crop}/`), ...SHARE, type: 'image/jpeg' };
  }
  if (url.includes('images.unsplash.com')) {
    const u = url.split('?')[0];
    return { url: `${u}?fm=jpg&q=75&fit=crop&crop=${face ? 'faces' : 'entropy'}&w=${SHARE.width}&h=${SHARE.height}`, ...SHARE, type: 'image/jpeg' };
  }
  return { url };
}

/**
 * Per-page <title>, meta description, canonical link and social tags. React 19 hoists these into <head>.
 *
 * - `description`: this page's own summary. If it is short, `more` (a sentence about the page) is
 *   appended so every page has a full, distinct description.
 * - The canonical link is the page's clean address on the main domain (no ?query, no trailing slash),
 *   so Google treats /doctors?page=2 or the vercel.app address as the same page, not duplicates.
 * - `jsonLd`: structured data for Google (one object or a list).
 * - `noindex`: pages that must not appear in search (404, staff login); they get no canonical.
 * - Open Graph and X (Twitter) tags make shared links show a title, description and large picture:
 *   `image` (the page's photo; else Settings → SEO → Default share image; else public/og-image.jpg),
 *   `imageAlt`, `face` (crop a portrait around the face), `type` ('website', 'article', 'profile'),
 *   and for articles `article` = { publishedTime, modifiedTime, author (profile URL), section, tags }.
 */
export default function Seo({ title, description, more, image, imageAlt, face, jsonLd, noindex, type = 'website', article }) {
  const { settings } = useSite();
  const { pathname } = useLocation();
  const origin = useSiteOrigin();
  const name = settings.hospitalName || 'Navyug Medical Center';
  const fullTitle = title ? `${title} | ${name}` : settings.seo?.metaTitle || name;
  const own = String(description || '').trim();
  const base = own || settings.seo?.metaDescription || settings.shortDescription;
  const desc = clip(own && more && own.length < MIN ? `${own.replace(/[.\s]*$/, '.')} ${more}` : base);
  const path = pathname.length > 1 ? pathname.replace(/\/+$/, '') : '/';
  const url = origin ? `${origin}${path}` : null;
  // Social sites need a full address for the picture.
  const pic = shareImage(image, { face }) || shareImage(settings.seo?.shareImage) || DEFAULT_SHARE;
  const picUrl = origin && pic.url.startsWith('/') ? origin + pic.url : pic.url;
  const picAlt = imageAlt || (image ? title : null) || `${name}, ${settings.contact?.city || 'Basti'}`;
  // With the hospital name: WhatsApp previews show only the title and the web address.
  const shareTitle = fullTitle;
  const handle = /(?:twitter|x)\.com\/(?:#!\/)?@?([A-Za-z0-9_]{1,15})/.exec(settings.social?.twitter || '')?.[1];
  return (
    <>
      <title>{fullTitle}</title>
      {desc && <meta name="description" content={desc} />}
      {url && !noindex && <link rel="canonical" href={url} />}
      <meta property="og:site_name" content={name} />
      <meta property="og:locale" content="en_IN" />
      <meta property="og:title" content={shareTitle} />
      {desc && <meta property="og:description" content={desc} />}
      {url && !noindex && <meta property="og:url" content={url} />}
      <meta property="og:type" content={type} />
      <meta property="og:image" content={picUrl} />
      {pic.type && <meta property="og:image:type" content={pic.type} />}
      {pic.width && <meta property="og:image:width" content={String(pic.width)} />}
      {pic.height && <meta property="og:image:height" content={String(pic.height)} />}
      <meta property="og:image:alt" content={picAlt} />
      {type === 'article' && article?.publishedTime && <meta property="article:published_time" content={new Date(article.publishedTime).toISOString()} />}
      {type === 'article' && article?.modifiedTime && <meta property="article:modified_time" content={new Date(article.modifiedTime).toISOString()} />}
      {type === 'article' && article?.author && <meta property="article:author" content={article.author} />}
      {type === 'article' && article?.section && <meta property="article:section" content={article.section} />}
      {type === 'article' &&
        (article?.tags || []).slice(0, 6).map((tag) => <meta key={tag} property="article:tag" content={tag} />)}
      <meta name="twitter:card" content="summary_large_image" />
      {handle && <meta name="twitter:site" content={`@${handle}`} />}
      <meta name="twitter:title" content={shareTitle} />
      {desc && <meta name="twitter:description" content={desc} />}
      <meta name="twitter:image" content={picUrl} />
      <meta name="twitter:image:alt" content={picAlt} />
      {noindex && <meta name="robots" content="noindex" />}
      {[].concat(jsonLd || []).map((ld, i) => (
        <script key={i} type="application/ld+json">
          {JSON.stringify(ld)}
        </script>
      ))}
    </>
  );
}
