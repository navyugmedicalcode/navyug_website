import { useState } from 'react';
import { img, srcSet } from '../../lib/img.js';
import { initials } from '../../lib/format.js';

/**
 * Image with lazy loading, responsive sizes and a calm placeholder if the
 * URL is missing or broken (so dummy content never shows a broken icon).
 * While the picture downloads, its box shimmers.
 */
export default function Img({ src, alt = '', width = 800, className = '', sizes, eager, label, fallbackName, face, ...rest }) {
  const [broken, setBroken] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (!src || broken) {
    return (
      <div role={alt ? 'img' : undefined} aria-label={alt || undefined} className={`grid place-items-center bg-navy-50 text-navy-300 ${className}`}>
        {fallbackName ? (
          <span className="font-display text-[clamp(1.5rem,6cqi,3.5rem)] font-semibold text-navy-400">{initials(fallbackName)}</span>
        ) : (
          <span className="flex flex-col items-center gap-2 p-4 text-center">
            <img src="/logo-192.png" alt="" className="h-10 w-10 opacity-40 grayscale" />
            {label && <span className="text-xs font-medium text-navy-400">{label}</span>}
          </span>
        )}
      </div>
    );
  }
  return (
    <img
      src={img(src, width, { face })}
      srcSet={srcSet(src, face ? [160, 240, 400] : undefined, { face })}
      sizes={sizes || `(max-width: 768px) 100vw, ${width}px`}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      decoding="async"
      // Shimmer behind the picture until it arrives; a cached image is complete at once.
      ref={(el) => {
        if (el?.complete && el.naturalWidth && !loaded) setLoaded(true);
      }}
      onLoad={() => setLoaded(true)}
      onError={() => setBroken(true)}
      className={`object-cover ${loaded ? '' : 'shimmer'} ${className}`}
      {...rest}
    />
  );
}
