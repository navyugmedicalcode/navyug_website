/**
 * Return a resized, compressed image URL.
 * Works for Cloudinary uploads (adds f_auto,q_auto,w_) and Unsplash placeholders.
 * face: Cloudinary only. Square crop centred on the person's face, for portraits
 * (a full-length photo still shows the face clearly in a small square).
 * eco: stronger compression, for background photos under a dark wash where fine detail is not seen.
 * format: Cloudinary only. 'avif' or 'webp' forces that format; the default (auto) lets Cloudinary
 * choose, which on this account sometimes keeps JPEG, so <ModernSources> asks for AVIF/WebP outright.
 */
export function img(url, width = 800, { face = false, eco = false, format = 'auto' } = {}) {
  if (!url) return '';
  if (isCloudinary(url)) {
    const t = face ? `c_thumb,g_face,z_0.7,w_${width},h_${width}` : `c_limit,w_${width}`;
    return url.replace('/upload/', `/upload/f_${format},${eco ? 'q_auto:eco' : 'q_auto'},${t}/`);
  }
  if (url.includes('images.unsplash.com')) {
    const u = new URL(url);
    u.searchParams.set('w', String(width));
    u.searchParams.set('auto', 'format');
    u.searchParams.set('q', eco ? '50' : u.searchParams.get('q') || '70');
    return u.toString();
  }
  return url;
}

/** An original Cloudinary upload (not already transformed), so sizes and formats can be requested. */
export const isCloudinary = (url) => Boolean(url) && url.includes('res.cloudinary.com') && url.includes('/upload/') && !/\/upload\/f_/.test(url);

// Sizes the browser can pick from; with an accurate `sizes` it downloads the smallest one that is sharp.
const LADDER = [160, 240, 320, 480, 640, 800, 1000, 1200, 1600, 2000];

/** Candidates up to twice the image's layout width (enough for high-density phone screens). */
export const widthsFor = (width) => LADDER.filter((w) => w <= width * 2);

export const srcSet = (url, widths = [400, 800, 1200], opts) =>
  url && (url.includes('cloudinary') || url.includes('unsplash')) ? widths.map((w) => `${img(url, w, opts)} ${w}w`).join(', ') : undefined;

/**
 * <source> tags for a Cloudinary photo in AVIF, then WebP: put them in a <picture> before the <img>.
 * Each browser takes the first format it supports (AVIF is 20–40% smaller than WebP, WebP than JPEG);
 * the <img> itself stays as the fallback for old browsers. Nothing for other image hosts.
 */
export function modernSources(url, widths, sizes, opts) {
  if (!isCloudinary(url)) return null;
  return ['avif', 'webp'].map((format) => ({ type: `image/${format}`, srcSet: srcSet(url, widths, { ...opts, format }), sizes }));
}
