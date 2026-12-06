import { Link } from 'react-router-dom';
import { Inbox, Loader2, Plus, RefreshCw, SearchX } from 'lucide-react';
import { getToken } from '../../lib/api.js';

/** True when someone from the hospital is signed in to the admin panel in this browser. */
export const isStaff = () => {
  try {
    return Boolean(getToken());
  } catch {
    return false;
  }
};

export function Spinner({ className = 'h-5 w-5' }) {
  return <Loader2 className={`animate-spin ${className}`} aria-hidden="true" />;
}

export function Loading({ label = 'Loading…', className = 'py-20' }) {
  return (
    <div className={`flex items-center justify-center gap-3 text-muted ${className}`} role="status">
      <Spinner /> {label}
    </div>
  );
}

export function ErrorState({ error, onRetry, className = 'py-16' }) {
  return (
    <div className={`mx-auto max-w-md text-center ${className}`}>
      <p className="font-display text-xl text-navy-900">This section didn’t load</p>
      <p className="mt-2 text-muted">{error?.message || 'Please try again in a moment.'}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="btn-ghost mt-5">
          <RefreshCw className="h-4 w-4" /> Try again
        </button>
      )}
    </div>
  );
}

/**
 * Nothing to show. Visitors get a plain message and, if given, a next step (`action`).
 * When hospital staff are signed in, `admin` ({ to, label }) adds a button that opens
 * the matching admin form, so an empty section is one click from being filled.
 * `filtered` switches to the "nothing matches" look for searches and filters.
 */
export function Empty({ title, text, action, admin, icon: Icon, filtered, className = 'py-16', framed }) {
  const Glyph = Icon || (filtered ? SearchX : Inbox);
  const showAdmin = admin && !filtered && isStaff();
  return (
    <div className={`mx-auto text-center ${framed ? 'max-w-xl rounded-[var(--radius-panel)] border border-dashed border-line bg-mist/60 px-6' : 'max-w-md'} ${className}`}>
      <span className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-navy-50 text-navy-400" aria-hidden="true">
        <Glyph className="h-7 w-7" strokeWidth={1.6} />
      </span>
      <p className="mt-4 font-display text-xl text-navy-900">{title}</p>
      {text && <p className="mt-2 text-muted">{text}</p>}
      {(action || showAdmin) && (
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          {action}
          {showAdmin && (
            <Link to={admin.to} className="btn-primary">
              <Plus className="h-4 w-4" /> {admin.label}
            </Link>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Shown only to signed-in staff where a section is hidden from visitors because it has
 * no content yet (e.g. the home page's doctors strip).
 */
export function AdminHint({ text, to, label, className = '' }) {
  if (!isStaff()) return null;
  return (
    <div className={`container-x ${className}`}>
      <div className="flex flex-col gap-3 rounded-[var(--radius-panel)] border border-dashed border-navy-200 bg-navy-50/50 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-sm text-navy-800">
          <span className="font-semibold">Only you can see this.</span> {text}
        </p>
        <Link to={to} className="btn-primary btn-sm shrink-0">
          <Plus className="h-4 w-4" /> {label}
        </Link>
      </div>
    </div>
  );
}

/** A detail page whose record does not exist (deleted, unpublished or a wrong link). */
export function NotFoundState({ title, text, back }) {
  return (
    <div className="container-x py-24">
      <Empty icon={SearchX} title={title} text={text} className="py-0" action={back && <Link to={back.to} className="btn-primary">{back.label}</Link>} />
    </div>
  );
}

/* ---------------- Loading skeletons ----------------
 * Placeholders shaped like the content that is on its way, so the page keeps its
 * layout and nothing jumps when the data arrives. Each group announces itself
 * once to screen readers; the blocks themselves are hidden from them.
 */

/** One shimmering block. */
export function Skeleton({ className = '', dark }) {
  return <div aria-hidden="true" className={`${dark ? 'shimmer-dark' : 'shimmer'} rounded-xl ${className}`} />;
}

/** A few lines of text; the last one is shorter, like a real paragraph. */
export function SkeletonText({ lines = 3, className = '', dark, line = 'h-3.5' }) {
  return (
    <div aria-hidden="true" className={`space-y-2.5 ${className}`}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} dark={dark} className={`${line} rounded-md ${i === lines - 1 && lines > 1 ? 'w-3/5' : 'w-full'}`} />
      ))}
    </div>
  );
}

/** Wraps a group of skeletons: one "Loading" for assistive tech. */
export function SkeletonGroup({ label = 'Loading', className = '', children, as: Tag = 'div' }) {
  return (
    <Tag role="status" aria-busy="true" className={className}>
      <span className="sr-only">{label}…</span>
      {children}
    </Tag>
  );
}

/** Photo card: image, small label, title, description, optional tags and footer. */
export function CardSkeleton({ media = 'aspect-[16/9]', label = true, lines = 2, tags = 0, footer = true, className = '' }) {
  return (
    <div aria-hidden="true" className={`flex flex-col overflow-hidden rounded-[var(--radius-panel)] border border-line bg-white ${className}`}>
      {media && <Skeleton className={`${media} w-full !rounded-none`} />}
      <div className="flex flex-1 flex-col p-5">
        {label && <Skeleton className="mb-2.5 h-3 w-24 rounded-md" />}
        <Skeleton className="h-5 w-4/5 rounded-md" />
        {lines > 0 && <SkeletonText lines={lines} className="mt-3" />}
        {tags > 0 && (
          <div className="mt-4 flex flex-wrap gap-1.5">
            {Array.from({ length: tags }, (_, i) => (
              <Skeleton key={i} className={`h-6 rounded-full ${['w-20', 'w-24', 'w-16'][i % 3]}`} />
            ))}
          </div>
        )}
        {footer && (
          <div className="mt-5 flex items-center justify-between border-t border-line pt-4">
            <Skeleton className="h-3.5 w-24 rounded-md" />
            <Skeleton className="h-3.5 w-16 rounded-md" />
          </div>
        )}
      </div>
    </div>
  );
}

/** Same shape as DoctorCard: square portrait, name, credentials, OPD days, buttons. */
export function DoctorCardSkeleton({ compact }) {
  return (
    <div aria-hidden="true" className="flex h-full flex-col overflow-hidden rounded-[var(--radius-panel)] border border-line bg-white">
      <Skeleton className="aspect-square w-full !rounded-none" />
      <div className="flex flex-1 flex-col p-5">
        <Skeleton className="h-3 w-24 rounded-md" />
        <Skeleton className="mt-2.5 h-5 w-3/4 rounded-md" />
        <Skeleton className="mt-2 h-3.5 w-1/2 rounded-md" />
        {!compact && <SkeletonText lines={2} className="mt-4 border-t border-line pt-4" />}
        <div className="mt-4 flex gap-1">
          {Array.from({ length: 7 }, (_, i) => (
            <Skeleton key={i} className="h-6 flex-1 rounded" />
          ))}
        </div>
        <div className="mt-auto flex gap-2 pt-5">
          <Skeleton className="h-10 flex-1 rounded-xl" />
          <Skeleton className="h-10 w-11 rounded-xl" />
        </div>
      </div>
    </div>
  );
}

/** A grid of any skeleton, sized like the real grid. */
export function SkeletonGrid({ count = 6, className = 'grid gap-5 sm:grid-cols-2 lg:grid-cols-3', label, children }) {
  return (
    <SkeletonGroup label={label} className={className}>
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="flex">
          <div className="w-full">{typeof children === 'function' ? children(i) : children}</div>
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Rows for a list of questions, links or entries. */
export function ListSkeleton({ rows = 5, className = '' }) {
  return (
    <SkeletonGroup className={`divide-y divide-line border-y border-line ${className}`}>
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center justify-between gap-6 py-5">
          <Skeleton className={`h-4 rounded-md ${['w-3/4', 'w-2/3', 'w-4/5', 'w-1/2', 'w-3/5'][i % 5]}`} />
          <Skeleton className="h-5 w-5 shrink-0 rounded-full" />
        </div>
      ))}
    </SkeletonGroup>
  );
}

/**
 * Whole detail page (doctor, department, treatment, article) while it loads:
 * the navy banner with a title shape, then text and a sidebar card.
 */
export function DetailSkeleton({ portrait, aside = true }) {
  return (
    <SkeletonGroup label="Loading page">
      <div className="bg-navy-950">
        <div className={`container-x py-14 sm:py-20 ${portrait ? 'grid items-center gap-10 md:grid-cols-[18rem_1fr]' : ''}`}>
          {portrait && <Skeleton dark className="aspect-[4/4.6] w-full max-w-72 rounded-[var(--radius-panel)]" />}
          <div className="max-w-3xl">
            <Skeleton dark className="h-10 w-3/4 rounded-lg sm:h-12" />
            <SkeletonText dark lines={2} line="h-4" className="mt-5 max-w-xl" />
            {portrait && (
              <div className="mt-8 grid max-w-xl grid-cols-2 gap-5">
                {Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="space-y-2">
                    <Skeleton dark className="h-3 w-20 rounded-md" />
                    <Skeleton dark className="h-4 w-32 rounded-md" />
                  </div>
                ))}
              </div>
            )}
            {portrait && (
              <div className="mt-8 flex gap-3">
                <Skeleton dark className="h-12 w-44 rounded-xl" />
                <Skeleton dark className="h-12 w-32 rounded-xl" />
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="container-x grid gap-12 py-14 lg:grid-cols-[1fr_22rem]">
        <div className="max-w-3xl">
          <SkeletonText lines={4} line="h-4" />
          <Skeleton className="mt-10 h-6 w-48 rounded-md" />
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-4 w-4/5 rounded-md" />
            ))}
          </div>
          <Skeleton className="mt-10 h-6 w-40 rounded-md" />
          <SkeletonText lines={3} line="h-4" className="mt-5" />
        </div>
        {aside && (
          <div className="space-y-5">
            <Skeleton className="h-52 rounded-[var(--radius-panel)]" />
            <Skeleton className="h-24 rounded-[var(--radius-panel)]" />
          </div>
        )}
      </div>
    </SkeletonGroup>
  );
}

/** Generic page while its code loads: banner, then a card grid. */
export function PageSkeleton() {
  return (
    <SkeletonGroup label="Loading page">
      <div className="bg-navy-950">
        <div className="container-x py-14 sm:py-20">
          <Skeleton dark className="h-10 w-2/3 max-w-lg rounded-lg sm:h-12" />
          <SkeletonText dark lines={2} line="h-4" className="mt-5 max-w-xl" />
        </div>
      </div>
      <div className="container-x grid gap-5 py-12 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <CardSkeleton key={i} />
        ))}
      </div>
    </SkeletonGroup>
  );
}

/** Admin tables: header row and body rows in the bordered table shell. */
export function TableSkeleton({ rows = 8, cols = 5 }) {
  const widths = ['w-2/3', 'w-1/2', 'w-3/4', 'w-1/3', 'w-2/5'];
  return (
    <SkeletonGroup className="overflow-hidden rounded-2xl border border-line bg-white">
      <div className="flex gap-6 border-b border-line bg-mist px-4 py-3.5">
        {Array.from({ length: cols }, (_, c) => (
          <Skeleton key={c} className={`h-3 flex-1 rounded-md ${c ? 'max-w-24' : 'max-w-32'}`} />
        ))}
      </div>
      {Array.from({ length: rows }, (_, r) => (
        <div key={r} className="flex items-center gap-6 border-b border-line px-4 py-4 last:border-0">
          {Array.from({ length: cols }, (_, c) => (
            <div key={c} className="flex flex-1 items-center gap-3">
              {c === 0 && <Skeleton className="h-9 w-9 shrink-0 rounded-lg" />}
              <Skeleton className={`h-3.5 rounded-md ${widths[(r + c) % widths.length]}`} />
            </div>
          ))}
        </div>
      ))}
    </SkeletonGroup>
  );
}

/** Admin dashboard: stat tiles, then two panels. */
export function DashboardSkeleton() {
  return (
    <SkeletonGroup label="Loading dashboard" className="space-y-6">
      <Skeleton className="h-8 w-64 rounded-lg" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="rounded-2xl border border-line bg-white p-5">
            <Skeleton className="h-3 w-24 rounded-md" />
            <Skeleton className="mt-3 h-8 w-16 rounded-lg" />
          </div>
        ))}
      </div>
      <div className="grid gap-6 lg:grid-cols-2">
        <Skeleton className="h-72 rounded-2xl" />
        <Skeleton className="h-72 rounded-2xl" />
      </div>
    </SkeletonGroup>
  );
}
