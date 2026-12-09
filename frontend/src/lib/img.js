/**
 * Return a resized, compressed image URL.
 * Works for Cloudinary uploads (adds f_auto,q_auto,w_) and Unsplash placeholders.
 * face: Cloudinary only. Square crop centred on the person's face, for portraits
 * (a full-length photo still shows the face clearly in a small square).
 */
export function img(url, width = 800, { face = false } = {}) {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') && url.includes('/upload/') && !url.includes('/upload/f_auto')) {
    const t = face ? `c_thumb,g_face,z_0.7,w_${width},h_${width}` : `c_limit,w_${width}`;
    return url.replace('/upload/', `/upload/f_auto,q_auto,${t}/`);
  }
  if (url.includes('images.unsplash.com')) {
    const u = new URL(url);
    u.searchParams.set('w', String(width));
    u.searchParams.set('auto', 'format');
    u.searchParams.set('q', u.searchParams.get('q') || '70');
    return u.toString();
  }
  return url;
}

export const srcSet = (url, widths = [400, 800, 1200], opts) =>
  url && (url.includes('cloudinary') || url.includes('unsplash')) ? widths.map((w) => `${img(url, w, opts)} ${w}w`).join(', ') : undefined;
