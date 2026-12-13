import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CalendarDays, Navigation, Phone, Search, Stethoscope, Building2, Activity, ArrowUpRight } from 'lucide-react';
import Img from '../ui/Img.jsx';
import { Skeleton, SkeletonGroup, Spinner } from '../ui/States.jsx';
import { useSite } from '../../lib/site.jsx';
import { useT } from '../../lib/i18n.jsx';
import { api } from '../../lib/api.js';
import { now as clockNow } from '../../lib/clock.js';
import { DAYS_FULL, istToday, niceDate, safeHref, telHref, time12, weekdayOf } from '../../lib/format.js';

/* ---------------- Live clock in India time ---------------- */
function useIstNow() {
  const get = () => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(clockNow()));
  const [now, setNow] = useState(get);
  useEffect(() => {
    setNow(get()); // the first render may have used the server's render time (see lib/clock.js)
    const id = setInterval(() => setNow(get()), 20_000);
    return () => clearInterval(id);
  }, []);
  return now;
}

function statusOf(doc, now) {
  if (doc.status === 'leave') return 'leave';
  if (doc.sessions.some((s) => now >= s.start && now < s.end)) return 'in';
  if (doc.sessions.every((s) => now >= s.end)) return 'done';
  return 'later';
}

const ORDER = { in: 0, later: 1, done: 2, leave: 3 };

/* ---------------- The OPD board ---------------- */
export function OpdBoard({ opd }) {
  const { t } = useT();
  const now = useIstNow();
  const date = opd?.date || istToday();
  const rows = useMemo(() => {
    const list = (opd?.doctors || []).map((d) => ({ ...d, live: statusOf(d, now) }));
    return list.sort((a, b) => ORDER[a.live] - ORDER[b.live] || (a.sessions[0]?.start || '').localeCompare(b.sessions[0]?.start || ''));
  }, [opd, now]);
  const inCount = rows.filter((r) => r.live === 'in').length;

  const pill = (r) => {
    if (r.live === 'in')
      return (
        <span className="chip bg-leaf-soft text-leaf">
          <span className="live-dot h-2 w-2 rounded-full bg-leaf text-leaf" />
          {t('opd.in')}
        </span>
      );
    if (r.live === 'leave') return <span className="chip bg-alert-soft text-alert">{t('opd.leave')}</span>;
    if (r.live === 'done') return <span className="chip bg-mist text-muted">{t('opd.done')}</span>;
    const next = r.sessions.find((s) => now < s.start);
    return <span className="chip bg-navy-50 text-navy-700">{next ? `From ${time12(next.start)}` : t('opd.later')}</span>;
  };

  return (
    <aside aria-labelledby="opd-title" className="flex max-h-[30rem] flex-col sm:max-h-[34rem] overflow-hidden rounded-[var(--radius-panel)] bg-white shadow-[var(--shadow-lift)] ring-1 ring-navy-900/5">
      <div className="flex items-end justify-between gap-4 bg-navy-800 px-4 py-3.5 text-white sm:px-5 sm:py-4">
        <div>
          <h2 id="opd-title" className="font-display text-xl font-semibold text-white sm:text-2xl">
            {t('opd.title')}
          </h2>
          <p className="text-sm text-white/70">
            {DAYS_FULL[weekdayOf(date)]}, {niceDate(date, { day: 'numeric', month: 'long' })}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-xl font-semibold tabular-nums text-marigold sm:text-2xl">{time12(now)}</p>
          <p className="text-xs text-white/70">{inCount > 0 ? `${inCount} doctor${inCount > 1 ? 's' : ''} sitting now` : 'India time'}</p>
        </div>
      </div>

      {opd === undefined ? (
        <SkeletonGroup as="ol" label="Loading today’s OPD" className="divide-y divide-line">
          {Array.from({ length: 5 }, (_, i) => (
            <li key={i} className="grid grid-cols-[1fr_auto] items-center gap-3 px-4 py-3.5 sm:grid-cols-[5.6rem_1fr_auto] sm:px-5">
              <Skeleton className="hidden h-3.5 w-16 rounded-md sm:block" />
              <span className="space-y-2">
                <Skeleton className="h-4 w-3/4 rounded-md" />
                <Skeleton className="h-3 w-1/2 rounded-md" />
              </span>
              <Skeleton className="h-6 w-20 rounded-full" />
            </li>
          ))}
        </SkeletonGroup>
      ) : rows.length === 0 ? (
        <p className="px-5 py-10 text-center text-muted">{t('opd.none')}</p>
      ) : (
        <ol className="divide-y divide-line overflow-y-auto overscroll-contain">
          {rows.map((r, i) => (
            <li key={r._id} className="board-row" style={{ animationDelay: `${Math.min(i, 8) * 60}ms` }}>
              <Link to={`/doctors/${r.slug}`} className={`grid grid-cols-[1fr_auto] items-center gap-x-3 gap-y-0.5 px-4 py-3 transition-colors sm:grid-cols-[5.6rem_1fr_auto] sm:px-5 hover:bg-mist ${r.live === 'done' || r.live === 'leave' ? 'opacity-70' : ''}`}>
                <span className="order-2 col-start-1 text-[0.8rem] font-semibold leading-tight tabular-nums text-navy-700 sm:order-none sm:col-start-auto">
                  {r.sessions.map((s) => (
                    <span key={s.start} className="mr-2 inline-block sm:mr-0 sm:block">
                      {time12(s.start).replace(':00', '')}–{time12(s.end).replace(':00', '')}
                    </span>
                  ))}
                </span>
                <span className="order-1 min-w-0 sm:order-none">
                  <span className="block truncate font-semibold text-navy-900">{r.name}</span>
                  <span className="block truncate text-sm text-muted">
                    {r.department?.name || r.specialisation}
                    {r.sessions[0]?.room ? `, ${r.sessions[0].room}` : ''}
                  </span>
                </span>
                <span className="order-1 row-span-2 self-center sm:order-none sm:row-span-1">{pill(r)}</span>
              </Link>
            </li>
          ))}
        </ol>
      )}

      <div className="mt-auto flex items-center justify-between gap-3 border-t border-line bg-mist/70 px-4 py-3 text-sm sm:px-5">
        <Link to="/doctors#timetable" className="font-semibold text-navy-800 hover:text-navy-600">
          {t('opd.timetable')}
        </Link>
        <Link to="/appointment" className="inline-flex items-center gap-1 font-semibold text-marigold-deep hover:text-navy-800">
          {t('cta.book')} <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
    </aside>
  );
}

/* ---------------- Search ---------------- */
export function HeroSearch({ className = '', inputId = 'hero-search' }) {
  const { t } = useT();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const [res, setRes] = useState(null);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const box = useRef(null);

  useEffect(() => {
    if (q.trim().length < 2) {
      setRes(null);
      setSearching(false);
      return undefined;
    }
    // Until this query answers, show "Searching…" rather than the last query's "no results".
    setSearching(true);
    setOpen(true);
    const ctrl = new AbortController();
    const id = setTimeout(() => {
      api('/public/search', { params: { q }, signal: ctrl.signal })
        .then((d) => {
          setRes(d);
          setSearching(false);
        })
        .catch((e) => {
          if (e.name === 'AbortError') return;
          setRes({});
          setSearching(false);
        });
    }, 220);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [q]);

  useEffect(() => {
    const close = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);

  const groups = res
    ? [
        { key: 'doctors', label: 'Doctors', icon: Stethoscope, items: res.doctors.map((d) => ({ to: `/doctors/${d.slug}`, title: d.name, sub: d.specialisation })) },
        { key: 'departments', label: 'Departments', icon: Building2, items: res.departments.map((d) => ({ to: `/departments/${d.slug}`, title: d.name })) },
        { key: 'treatments', label: 'Treatments', icon: Activity, items: res.treatments.map((d) => ({ to: `/treatments/${d.slug}`, title: d.name, sub: d.department?.name })) },
      ].filter((g) => g.items.length)
    : [];

  return (
    <div ref={box} className={`relative ${className}`}>
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) nav(`/doctors?q=${encodeURIComponent(q.trim())}`);
        }}
        className="flex items-center gap-2 rounded-2xl bg-white p-1.5 shadow-[var(--shadow-lift)] sm:p-2"
      >
        <Search className="ml-2 h-5 w-5 shrink-0 text-navy-400" aria-hidden="true" />
        <label htmlFor={inputId} className="sr-only">
          {t('search.placeholder')}
        </label>
        <input
          id={inputId}
          type="search"
          enterKeyHint="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onFocus={() => res && setOpen(true)}
          onKeyDown={(e) => e.key === 'Escape' && setOpen(false)}
          placeholder={t('search.placeholder')}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent py-2 text-base text-ink placeholder:text-muted focus:outline-none [&::-webkit-search-cancel-button]:hidden"
        />
        <button type="submit" className="btn-primary btn-sm !px-3 sm:!px-3.5" aria-label="Search">
          <Search className="h-4 w-4 sm:hidden" aria-hidden="true" />
          <span className="hidden sm:inline">Search</span>
        </button>
      </form>
      {open && (res || searching) && (
        <div className="animate-fade absolute inset-x-0 top-full z-30 mt-2 max-h-[min(22rem,60vh)] overflow-y-auto overscroll-contain rounded-2xl border border-line bg-white p-2 text-ink shadow-[var(--shadow-lift)]" aria-busy={searching}>
          {searching && (!res || groups.length === 0) ? (
            <p className="flex items-center gap-2 px-3 py-4 text-sm text-muted" role="status">
              <Spinner className="h-4 w-4" /> Searching…
            </p>
          ) : groups.length === 0 ? (
            <p className="px-3 py-4 text-sm text-muted">{t('search.empty')}</p>
          ) : (
            groups.map((g) => (
              <div key={g.key} className="py-1">
                <p className="px-3 pb-1 pt-2 text-xs font-semibold text-muted">{g.label}</p>
                {g.items.map((it) => (
                  <Link key={it.to} to={it.to} className="flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-mist">
                    <g.icon className="h-4 w-4 shrink-0 text-navy-400" />
                    <span className="min-w-0">
                      <span className="block truncate font-medium text-navy-900">{it.title}</span>
                      {it.sub && <span className="block truncate text-sm text-muted">{it.sub}</span>}
                    </span>
                  </Link>
                ))}
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

/* ---------------- Hero ---------------- */
export default function Hero({ banners = [], opd }) {
  const { settings } = useSite();
  const { t } = useT();
  const [idx, setIdx] = useState(0);
  const slides = banners.length ? banners : [{ _id: 'x', image: settings.about?.image, title: settings.hospitalName }];
  // Only the first slide's photo is part of the page load; the others download once the page has loaded.
  const [allSlides, setAllSlides] = useState(false);
  useEffect(() => {
    if (document.readyState === 'complete') return setAllSlides(true);
    const onLoad = () => setAllSlides(true);
    window.addEventListener('load', onLoad);
    return () => window.removeEventListener('load', onLoad);
  }, []);

  useEffect(() => {
    if (slides.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => setIdx((i) => (i + 1) % slides.length), 7000);
    return () => clearInterval(id);
  }, [slides.length]);

  const c = settings.contact;
  const current = slides[idx % slides.length];

  return (
    <section className="relative isolate overflow-hidden bg-navy-950">
      {slides.map((b, i) => (i === 0 || allSlides) && (
        <Img key={b._id} src={b.image} alt={b.title || settings.hospitalName} width={1800} sizes="100vw" eco eager={i === 0} className={`absolute inset-0 -z-10 h-full w-full transition-opacity duration-[1400ms] ${i === idx % slides.length ? 'opacity-100' : 'opacity-0'}`} />
      ))}
      <div className="absolute inset-0 -z-10 bg-[linear-gradient(100deg,rgb(11_20_66/0.96)_0%,rgb(11_20_66/0.88)_45%,rgb(11_20_66/0.55)_100%)]" />

      <div className="container-x grid items-center gap-8 pb-10 pt-8 sm:gap-10 sm:py-16 lg:grid-cols-[1.08fr_0.92fr] lg:gap-14 lg:py-20">
        <div className="text-white">
          <h1 className="h-display max-w-[14ch] !text-white">{settings.tagline}</h1>
          <p className="mt-3 max-w-xl text-base leading-relaxed text-white/80 sm:mt-5 sm:text-lg">{settings.shortDescription}</p>

          <div className="mt-6 grid grid-cols-2 gap-2.5 sm:mt-8 sm:flex sm:flex-wrap sm:gap-3">
            <Link to="/appointment" className="btn-book col-span-2 px-6 py-3.5 text-base">
              <CalendarDays className="h-5 w-5" /> {t('cta.book')}
            </Link>
            {c.phone && (
              <a href={telHref(c.phone)} className="btn-on-dark px-3 py-3 text-[0.95rem] sm:px-5 sm:py-3.5 sm:text-base">
                <Phone className="h-5 w-5" /> {t('cta.call')}
              </a>
            )}
            {safeHref(c.mapLink) && (
              <a href={safeHref(c.mapLink)} target="_blank" rel="noopener noreferrer" className="btn-on-dark px-3 py-3 text-[0.95rem] sm:px-5 sm:py-3.5 sm:text-base">
                <Navigation className="h-5 w-5" /> {t('cta.directions')}
              </a>
            )}
          </div>

          <HeroSearch className="mt-5 max-w-xl sm:mt-8" />

          {slides.length > 1 && (
            <div className="mt-6 flex items-center gap-4 text-sm text-white/75 sm:mt-8">
              <div className="flex gap-1.5" role="tablist" aria-label="Hospital photos">
                {slides.map((b, i) => (
                  <button key={b._id} type="button" role="tab" aria-selected={i === idx % slides.length} aria-label={b.title} onClick={() => setIdx(i)} className={`h-1.5 rounded-full transition-all ${i === idx % slides.length ? 'w-8 bg-marigold' : 'w-3 bg-white/35 hover:bg-white/60'}`} />
                ))}
              </div>
              {safeHref(current.ctaLink) ? (
                safeHref(current.ctaLink).startsWith('/') ? (
                  <Link key={current._id} to={current.ctaLink} className="animate-fade truncate hover:text-white">
                    {current.title}
                  </Link>
                ) : (
                  <a key={current._id} href={safeHref(current.ctaLink)} className="animate-fade truncate hover:text-white">
                    {current.title}
                  </a>
                )
              ) : (
                <span key={current._id} className="animate-fade truncate">
                  {current.title}
                </span>
              )}
            </div>
          )}
        </div>

        <OpdBoard opd={opd} />
      </div>
    </section>
  );
}
