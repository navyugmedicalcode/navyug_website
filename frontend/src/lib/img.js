/**
 * Return a resized, compressed image URL.
 * Works for Cloudinary uploads (adds f_auto,q_auto,w_) and Unsplash placeholders.
 */
export function img(url, width = 800) {
  if (!url) return '';
  if (url.includes('res.cloudinary.com') && url.includes('/upload/') && !url.includes('/upload/f_auto')) {
    return url.replace('/upload/', `/upload/f_auto,q_auto,c_limit,w_${width}/`);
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

export const srcSet = (url, widths = [400, 800, 1200]) =>
  url && (url.includes('cloudinary') || url.includes('unsplash')) ? widths.map((w) => `${img(url, w)} ${w}w`).join(', ') : undefined;
