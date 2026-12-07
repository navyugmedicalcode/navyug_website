import { Star } from 'lucide-react';
import { niceDate } from '../../lib/format.js';

export function Stars({ value = 0, className = 'h-4 w-4' }) {
  return (
    <span className="flex gap-0.5 text-marigold" role="img" aria-label={`${value} out of 5 stars`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} aria-hidden="true" className={`${className} ${i < Math.round(value) ? 'fill-current' : 'text-line'}`} />
      ))}
    </span>
  );
}

/** One patient review, used on the home page and the feedback page. */
export default function ReviewCard({ review: r, showDate, className = '' }) {
  return (
    <figure className={`flex flex-col rounded-[var(--radius-panel)] border border-line bg-white p-5 sm:p-6 ${className}`}>
      <Stars value={r.rating} />
      <blockquote className="mt-3 flex-1 whitespace-pre-line break-words text-[0.98rem] leading-relaxed text-ink/90 sm:mt-4 sm:text-[1.02rem]">“{r.message}”</blockquote>
      <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-4">
        <span aria-hidden="true" className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-navy-50 font-display font-semibold text-navy-700">
          {r.name?.[0]?.toUpperCase()}
        </span>
        <span className="min-w-0">
          <span className="block font-semibold text-navy-900">{r.name}</span>
          <span className="block text-sm text-muted">
            {[r.treatment, r.location].filter(Boolean).join(', ')}
            {showDate && r.createdAt && <span className="block text-xs">{niceDate(r.createdAt)}</span>}
          </span>
        </span>
      </figcaption>
    </figure>
  );
}
