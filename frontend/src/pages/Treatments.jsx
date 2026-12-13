import { useMemo, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BedDouble, Clock, Phone, Search, X } from 'lucide-react';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import { CardSkeleton, Empty, ErrorState, SkeletonGrid } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useSite } from '../lib/site.jsx';
import { DynIcon } from '../lib/icons.jsx';
import { telHref } from '../lib/format.js';

/** "4–5 days stay" or "Day care" means admission; anything else is a visit or test. */
const needsStay = (d = '') => /stay|day care|admission/i.test(d);

function TreatmentCard({ tr, showDept }) {
  const to = `/treatments/${tr.slug}`;
  return (
    <li className="flex">
      {/* Phones: a list row with a square thumbnail; sm+: a card with a wide photo. */}
      <article className="group relative flex w-full flex-row overflow-hidden rounded-2xl border border-line bg-white transition-colors hover:border-navy-300 active:bg-mist sm:flex-col sm:rounded-[var(--radius-panel)]">
        <div className="relative w-[6.5rem] shrink-0 overflow-hidden bg-navy-50 sm:aspect-[16/9] sm:w-auto">
          <Img src={tr.image} width={640} sizes="(max-width: 640px) 120px, 400px" className="absolute inset-0 h-full w-full sm:static" label={tr.name} />
        </div>
        <div className="flex min-w-0 flex-1 flex-col p-3.5 sm:p-5">
          {showDept && tr.department?.name && <p className="mb-0.5 truncate text-[0.8rem] font-semibold text-marigold-deep sm:mb-1 sm:text-sm">{tr.department.name}</p>}
          <h3 className="text-[1.1rem] leading-snug sm:text-xl">
            <Link to={to} className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none">
              {tr.name}
            </Link>
          </h3>
          {tr.shortDescription && <p className="mt-1 line-clamp-2 text-sm text-muted sm:mt-1.5 sm:line-clamp-none sm:text-[0.95rem]">{tr.shortDescription}</p>}
          {tr.symptoms?.length > 0 && (
            <div className="mt-4 hidden sm:block">
              <p className="text-sm font-semibold text-navy-900">Helps with</p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {tr.symptoms.slice(0, 3).map((s) => (
                  <li key={s} className="rounded-full bg-mist px-2.5 py-1 text-xs font-medium text-navy-700">
                    {s}
                  </li>
                ))}
                {tr.symptoms.length > 3 && <li className="px-1 py-1 text-xs text-muted">+{tr.symptoms.length - 3} more</li>}
              </ul>
            </div>
          )}
          <div className="mt-auto flex items-center justify-between gap-3 pt-2 text-[0.8rem] sm:border-t sm:border-line sm:pt-4 sm:text-sm">
            {tr.duration ? (
              <span className="flex items-center gap-1.5 text-ink/80" title={needsStay(tr.duration) ? 'Hospital stay' : 'Time needed'}>
                {needsStay(tr.duration) ? <BedDouble className="h-4 w-4 text-navy-400" /> : <Clock className="h-4 w-4 text-navy-400" />}
                {tr.duration}
              </span>
            ) : (
              <span />
            )}
            <span className="hidden font-semibold text-navy-700 group-hover:text-marigold-deep sm:inline">Read more</span>
          </div>
        </div>
      </article>
    </li>
  );
}

export default function Treatments() {
  const { settings } = useSite();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const dept = params.get('department') || '';
  const { data, error, loading, reload } = useFetch('/treatments', { params: { limit: 300 } });
  const depts = useFetch('/departments', { params: { limit: 100 } });
  const all = useMemo(() => data?.items || [], [data]);
  const results = useRef(null);
  const pick = (s) => {
    setQ(s);
    requestAnimationFrame(() => results.current?.scrollIntoView({ block: 'start' }));
  };

  // Everyday complaints, one per treatment for variety. Emergencies are left out: those patients should call, not browse.
  const symptoms = useMemo(() => {
    const seen = new Map();
    const pool = all.filter((tr) => !/emergency|icu|critical/i.test(tr.department?.name || ''));
    for (let round = 0; round < 3 && seen.size < 8; round++)
      for (const tr of pool) {
        const s = tr.symptoms?.[round];
        if (s && s.length <= 20 && !/routine|check|age |history|full-term|position|previous/i.test(s) && !seen.has(s.toLowerCase())) seen.set(s.toLowerCase(), s);
        if (seen.size >= 8) break;
      }
    return [...seen.values()];
  }, [all]);

  const term = q.trim().toLowerCase();
  const list = all.filter((tr) => {
    if (dept && tr.department?._id !== dept) return false;
    if (!term) return true;
    return [tr.name, tr.shortDescription, tr.department?.name, ...(tr.symptoms || [])].join(' ').toLowerCase().includes(term);
  });

  // Group by speciality, in the hospital's own department order.
  const deptList = depts.data?.items || [];
  const groups = deptList
    .map((d) => ({ dept: d, items: list.filter((tr) => tr.department?._id === d._id).sort((a, b) => a.name.localeCompare(b.name)) }))
    .filter((g) => g.items.length);
  const orphans = list.filter((tr) => !deptList.some((d) => d._id === tr.department?._id));
  if (orphans.length) groups.push({ dept: { _id: 'other', name: 'Other treatments' }, items: orphans });
  const withTreatments = deptList.filter((d) => all.some((tr) => tr.department?._id === d._id));
  // Headings per speciality only help once each has a few treatments; until then one grid reads better.
  const grouped = Boolean(dept) || (groups.length > 1 && list.length >= groups.length * 3);
  const flat = [...list].sort((a, b) => a.name.localeCompare(b.name));

  const setDept = (id) => setParams((p) => {
    const next = new URLSearchParams(p);
    if (id) next.set('department', id);
    else next.delete('department');
    return next;
  }, { replace: true });

  return (
    <>
      <Seo title="Treatments & procedures" description="Treatments and procedures at Navyug Medical Center: what they treat, how they are done, how long they take and what recovery looks like." />
      <PageHero crumb="Treatments" compact image="treatments" title="Treatments and procedures" intro="Start with what you feel or the treatment your doctor mentioned. Each page explains how it is done and what recovery looks like.">
        <div className="mt-5 max-w-2xl sm:mt-8">
          <div className="relative">
            <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-navy-400 sm:left-5 sm:h-6 sm:w-6" aria-hidden="true" />
            <input
              type="search"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Symptom or treatment"
              aria-label="Search treatments by symptom or name"
              className="h-13 w-full rounded-2xl border border-transparent bg-white pl-12 pr-12 font-display text-lg sm:h-16 sm:pl-14 sm:pr-14 sm:text-xl text-navy-900 shadow-[var(--shadow-lift)] placeholder:font-sans placeholder:text-base placeholder:text-muted/70 sm:placeholder:text-lg focus:outline-none focus:ring-4 focus:ring-marigold/40 [&::-webkit-search-cancel-button]:hidden"
            />
            {q && (
              <button type="button" onClick={() => setQ('')} className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-mist hover:text-navy-900" aria-label="Clear search">
                <X className="h-5 w-5" />
              </button>
            )}
          </div>
          {symptoms.length > 0 && (
            <div className="scrollbar-none -mx-5 mt-4 flex items-center gap-2 overflow-x-auto px-5 text-sm sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0">
              <span className="shrink-0 text-white/70">Common reasons</span>
              {symptoms.map((s, i) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => pick(s)}
                  aria-pressed={q === s}
                  className={`shrink-0 rounded-full px-3 py-1 font-medium transition-colors ${i >= 5 ? 'hidden sm:inline-block' : ''} ${q === s ? 'bg-marigold text-navy-950' : 'bg-white/10 text-white hover:bg-white/20'}`}
                >
                  {s}
                </button>
              ))}
            </div>
          )}
        </div>
      </PageHero>

      <section ref={results} className="section scroll-mt-24 !pt-6 sm:!pt-10">
        <div className="container-x">
          {withTreatments.length > 1 && (
            <div role="group" aria-label="Speciality" className="scrollbar-none -mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:mb-10 sm:flex-wrap sm:px-0">
              {[{ _id: '', name: 'All specialities' }, ...withTreatments].map((d) => (
                <button
                  key={d._id || 'all'}
                  type="button"
                  aria-pressed={dept === d._id}
                  onClick={() => setDept(d._id)}
                  className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${dept === d._id ? 'border-navy-800 bg-navy-800 text-white' : 'border-line bg-white text-navy-800 hover:border-navy-300'}`}
                >
                  {d.name}
                </button>
              ))}
            </div>
          )}

          {term && !loading && (
            <p className="mb-8 text-muted" aria-live="polite">
              {list.length ? `${list.length} ${list.length === 1 ? 'treatment' : 'treatments'} for “${q.trim()}”` : null}
            </p>
          )}

          {error && <ErrorState error={error} onRetry={reload} />}
          {loading && !data ? (
            <SkeletonGrid count={6} label="Loading treatments">
              <CardSkeleton tags={3} />
            </SkeletonGrid>
          ) : all.length === 0 ? (
            <Empty framed title="No treatments listed yet" text="Book a consultation and the doctor will explain your options." admin={{ to: '/admin/treatments?new=1', label: 'Add a treatment' }} />
          ) : list.length === 0 ? (
            <div className="mx-auto max-w-xl rounded-[var(--radius-panel)] bg-mist p-8 text-center">
              <h2 className="text-2xl">Nothing matches “{q.trim()}”</h2>
              <p className="mt-2 text-muted">Try a simpler word such as “pain” or “fever”, or pick a speciality. If you are unsure, a General Medicine doctor can examine you and guide you.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <button type="button" onClick={() => { setQ(''); setDept(''); }} className="btn-ghost">
                  Show all treatments
                </button>
                <Link to="/appointment" className="btn-book">
                  Book a consultation
                </Link>
              </div>
            </div>
          ) : !grouped ? (
            <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
              {flat.map((tr) => (
                <TreatmentCard key={tr._id} tr={tr} showDept={!dept} />
              ))}
            </ul>
          ) : (
            <div className="space-y-10 sm:space-y-14">
              {groups.map((g) => (
                <section key={g.dept._id} aria-labelledby={`g-${g.dept._id}`}>
                  <div className="mb-5 flex flex-wrap items-end justify-between gap-3 border-b border-line pb-3">
                    <h2 id={`g-${g.dept._id}`} className="flex items-center gap-3 text-xl sm:text-3xl">
                      {g.dept.icon && (
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">
                          <DynIcon name={g.dept.icon} className="h-5 w-5" />
                        </span>
                      )}
                      {g.dept.name}
                      <span className="font-sans text-base font-normal text-muted">{g.items.length}</span>
                    </h2>
                    {g.dept.slug && (
                      <Link to={`/departments/${g.dept.slug}`} className="link text-sm">
                        Doctors and timings in {g.dept.name}
                      </Link>
                    )}
                  </div>
                  <ul className="grid gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
                    {g.items.map((tr) => (
                      <TreatmentCard key={tr._id} tr={tr} />
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="border-t border-line bg-mist py-10 sm:py-14">
        <div className="container-x flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl">
            <h2 className="h-section text-3xl">Not sure what you need?</h2>
            <p className="lede mt-2">Book a consultation and tell the doctor what you feel. They will examine you and explain your options before anything is decided.</p>
          </div>
          <div className="grid gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
            <Link to="/appointment" className="btn-book px-6">
              Book a consultation
            </Link>
            {settings.contact.phone && (
              <a href={telHref(settings.contact.phone)} className="btn-ghost">
                <Phone className="h-4 w-4" /> {settings.contact.phone}
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
