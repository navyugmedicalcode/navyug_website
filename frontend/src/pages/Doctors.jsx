import { useEffect, useMemo, useState } from 'react';
import { useLocation, useSearchParams } from 'react-router-dom';
import { Search, SlidersHorizontal, X } from 'lucide-react';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import DoctorCard from '../components/ui/DoctorCard.jsx';
import Timetable from '../components/ui/Timetable.jsx';
import { DoctorCardSkeleton, Empty, ErrorState, SkeletonGrid } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { DAYS_FULL, istToday, weekdayOf } from '../lib/format.js';

export default function Doctors() {
  const { hash } = useLocation();
  const [params, setParams] = useSearchParams();
  const [q, setQ] = useState(params.get('q') || '');
  const dept = params.get('department') || '';
  const day = params.get('day') || '';
  const docs = useFetch('/doctors', { params: { limit: 300 } });
  const depts = useFetch('/departments', { params: { limit: 100 } });
  const today = weekdayOf(istToday());

  useEffect(() => {
    if (hash === '#timetable' && docs.data) document.getElementById('timetable')?.scrollIntoView({ behavior: 'smooth' });
  }, [hash, docs.data]);

  const set = (k, v) => {
    const p = new URLSearchParams(params);
    if (v) p.set(k, v);
    else p.delete(k);
    setParams(p, { replace: true });
  };

  const list = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (docs.data?.items || []).filter((d) => {
      if (dept && d.department?._id !== dept) return false;
      if (day !== '' && !d.schedule?.some((s) => String(s.day) === day)) return false;
      if (!term) return true;
      return [d.name, d.specialisation, d.qualification, d.department?.name, ...(d.expertise || [])].join(' ').toLowerCase().includes(term);
    });
  }, [docs.data, q, dept, day]);

  const filtered = Boolean(q || dept || day);
  // Phones: the two dropdowns fold behind a Filters button so the sticky bar stays one row tall.
  const [showFilters, setShowFilters] = useState(Boolean(dept || day));

  return (
    <>
      <Seo title="Doctors & OPD timings" description="Find a doctor at Navyug Medical Center by name, department or speciality, see weekly OPD timings and book an appointment online." />
      <PageHero crumb="Doctors" compact image="doctors" title="Doctors and OPD timings" intro="Search by name or speciality, check which days a doctor sits in OPD, and book a slot online." />

      <section className="section !pt-0 sm:!pt-10">
        <div className="container-x">
          <div className="sticky top-16 z-20 -mx-5 mb-5 border-b border-line bg-white/95 px-5 py-3 backdrop-blur sm:top-[4.5rem] sm:mx-0 sm:mb-8 sm:rounded-2xl sm:border sm:px-4 sm:py-4">
            <div className="grid grid-cols-[1fr_auto] gap-2 sm:gap-3 md:grid-cols-[1fr_15rem_12rem_auto]">
              <label className="relative">
                <span className="sr-only">Search doctors</span>
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                <input
                  value={q}
                  onChange={(e) => {
                    setQ(e.target.value);
                    set('q', e.target.value);
                  }}
                  type="search"
                  enterKeyHint="search"
                  placeholder="Doctor name, speciality or condition"
                  className="input pl-10"
                />
              </label>
              <button type="button" onClick={() => setShowFilters((v) => !v)} aria-expanded={showFilters} className={`btn-ghost relative !px-3.5 md:hidden ${showFilters ? '!border-navy-800 !bg-navy-50' : ''}`}>
                <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                <span className="sr-only sm:not-sr-only">Filters</span>
                {(dept || day) && <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-marigold ring-2 ring-white" aria-label="Filters on" />}
              </button>
              <select aria-label="Department" value={dept} onChange={(e) => set('department', e.target.value)} className={`input col-span-2 md:col-span-1 ${showFilters ? '' : 'hidden md:block'}`}>
                <option value="">All departments</option>
                {(depts.data?.items || []).map((d) => (
                  <option key={d._id} value={d._id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select aria-label="OPD day" value={day} onChange={(e) => set('day', e.target.value)} className={`input col-span-2 md:col-span-1 ${showFilters ? '' : 'hidden md:block'}`}>
                <option value="">Any day</option>
                {[1, 2, 3, 4, 5, 6, 0].map((d) => (
                  <option key={d} value={d}>
                    {DAYS_FULL[d]}
                    {d === today ? ' (today)' : ''}
                  </option>
                ))}
              </select>
              {filtered && (
                <button
                  type="button"
                  onClick={() => {
                    setQ('');
                    setParams({}, { replace: true });
                  }}
                  className={`btn-ghost col-span-2 md:col-span-1 ${showFilters ? '' : 'hidden md:inline-flex'}`}
                >
                  <X className="h-4 w-4" /> Clear
                </button>
              )}
            </div>
          </div>

          {docs.error && <ErrorState error={docs.error} onRetry={docs.reload} />}
          {docs.loading && !docs.data ? (
            <SkeletonGrid count={8} label="Loading doctors" className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
              <DoctorCardSkeleton />
            </SkeletonGrid>
          ) : list.length === 0 ? (
            (docs.data?.items || []).length === 0 ? (
              <Empty framed title="No doctors listed yet" text="Call the front desk and we will find the right specialist for you." admin={{ to: '/admin/doctors?new=1', label: 'Add a doctor' }} />
            ) : (
              <Empty filtered title="No doctor matches your search" text="Try a different name or department, or call the front desk and we’ll find the right specialist for you." />
            )
          ) : (
            <>
              <p className="mb-4 flex items-center justify-between gap-3 text-sm text-muted sm:mb-5" aria-live="polite">
                {list.length} doctor{list.length === 1 ? '' : 's'}
                <a href="#timetable" className="font-semibold text-navy-800 sm:hidden">
                  Weekly timetable
                </a>
              </p>
              <div className="grid gap-3 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
                {list.map((d) => (
                  <DoctorCard key={d._id} doctor={d} row />
                ))}
              </div>
            </>
          )}
        </div>
      </section>

      {list.length > 0 && (
        <section id="timetable" className="section scroll-mt-24 bg-mist">
          <div className="container-x">
            <h2 className="h-section">Weekly OPD timetable</h2>
            <p className="lede mt-3">Timings can change for leave or emergencies. Doctors on leave are marked; please call to confirm before you travel.</p>
            <div className="mt-6 sm:mt-8">
              <Timetable doctors={list} todayDay={today} />
            </div>
          </div>
        </section>
      )}
    </>
  );
}
