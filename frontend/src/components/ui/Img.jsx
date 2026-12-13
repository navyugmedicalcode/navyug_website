import { useState } from 'react';
import { img, modernSources, srcSet, widthsFor } from '../../lib/img.js';
import { initials } from '../../lib/format.js';
import logoSmall from '../../assets/logo-96.webp';

/**
 * Image with lazy loading, responsive sizes and a calm placeholder if the
 * URL is missing or broken (so dummy content never shows a broken icon).
 * While the picture downloads, its box shimmers.
 *
 * `width` is the largest size the picture is shown at (CSS px). Pass `sizes` when it is shown
 * smaller on some screens, so phones do not download more than they display.
 * `eager`: the main picture at the top of a page; loads first, at high priority.
 * `eco`: stronger compression, for a background photo under a dark wash.
 * Without an `alt`, the picture is described by its `label` or `fallbackName` (the department,
 * treatment or doctor it shows), so every image has alt text for Google and screen readers.
 */
export default function Img({ src, alt: altProp, width = 800, className = '', sizes, eager, label, fallbackName, face, eco, ...rest }) {
  const alt = altProp || label || fallbackName || '';
  const [broken, setBroken] = useState(false);
  const [loaded, setLoaded] = useState(false);
  if (!src || broken) {
    return (
      <div role={alt ? 'img' : undefined} aria-label={alt || undefined} className={`grid place-items-center bg-navy-50 text-navy-300 ${className}`}>
        {fallbackName ? (
          <span className="font-display text-[clamp(1.5rem,6cqi,3.5rem)] font-semibold text-navy-400">{initials(fallbackName)}</span>
        ) : (
          <span className="flex flex-col items-center gap-2 p-4 text-center">
            <img src={logoSmall} alt={alt || 'Navyug Medical Center'} width="40" height="40" className="h-10 w-10 opacity-40 grayscale" />
            {label && <span className="text-xs font-medium text-navy-400">{label}</span>}
          </span>
        )}
      </div>
    );
  }
  const widths = face ? [160, 240, 400] : widthsFor(width);
  const shownSizes = sizes || `min(100vw, ${width}px)`;
  const sources = modernSources(src, widths, shownSizes, { face, eco });
  const picture = (
    <img
      src={img(src, width, { face, eco })}
      srcSet={srcSet(src, widths, { face, eco })}
      sizes={shownSizes}
      alt={alt}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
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
  if (!sources) return picture;
  // display: contents, so the <picture> wrapper adds no box and every layout stays exactly as it was.
  return (
    <picture className="contents">
      {sources.map((s) => (
        <source key={s.type} {...s} />
      ))}
      {picture}
    </picture>
  );
}
