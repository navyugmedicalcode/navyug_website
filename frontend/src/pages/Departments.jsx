import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import { Empty, ErrorState, Skeleton, SkeletonText } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useT } from '../lib/i18n.jsx';
import { DynIcon } from '../lib/icons.jsx';

export default function Departments() {
  const { t } = useT();
  const { data, error, loading, reload } = useFetch('/departments', { params: { limit: 100 } });
  const items = data?.items || [];
  return (
    <>
      <Seo title="Departments & services" description="All departments at Navyug Medical Center: general surgery, orthopaedics, obstetrics & gynaecology, paediatrics and radiology." />
      <PageHero crumb="Departments" compact image="departments" title={t('home.departments')} intro="Each department is led by experienced consultants and supported by our laboratory, radiology and 24×7 emergency teams." />
      <section className="section">
        <div className="container-x">
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && data && items.length === 0 && (
            <Empty framed title="No departments listed yet" text="Call the front desk and we will guide you to the right doctor." admin={{ to: '/admin/departments?new=1', label: 'Add a department' }} />
          )}
          <div className="grid gap-3 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-3">
            {loading && !data
              ? Array.from({ length: 6 }, (_, i) => (
                  <div key={i} role={i ? undefined : 'status'} aria-busy="true">
                    {i === 0 && <span className="sr-only">Loading departments…</span>}
                    <Skeleton className="aspect-[16/10] w-full rounded-[var(--radius-panel)]" />
                    <Skeleton className="mt-5 h-6 w-1/2 rounded-md" />
                    <SkeletonText lines={2} className="mt-3" />
                    <div className="mt-4 flex gap-2">
                      <Skeleton className="h-6 w-20 rounded-full" />
                      <Skeleton className="h-6 w-24 rounded-full" />
                      <Skeleton className="h-6 w-16 rounded-full" />
                    </div>
                  </div>
                ))
              : items.map((d) => (
                  <article key={d._id} className="group relative grid grid-cols-[5.5rem_1fr] items-start gap-x-4 rounded-2xl border border-line p-3 active:bg-mist sm:block sm:rounded-none sm:border-0 sm:p-0 sm:active:bg-transparent">
                    <Link to={`/departments/${d.slug}`} className="relative row-span-3 block overflow-hidden rounded-xl sm:rounded-[var(--radius-panel)]" tabIndex={-1} aria-hidden="true">
                      <Img src={d.image} width={700} className="aspect-square w-full transition-transform duration-500 group-hover:scale-[1.03] sm:aspect-[16/10]" label={d.name} />
                      <span className="absolute bottom-1.5 left-1.5 grid h-8 w-8 place-items-center rounded-lg bg-white text-navy-700 shadow sm:bottom-3 sm:left-3 sm:h-12 sm:w-12 sm:rounded-xl">
                        <DynIcon name={d.icon} className="h-4 w-4 sm:h-6 sm:w-6" strokeWidth={1.7} />
                      </span>
                    </Link>
                    <h2 className="mt-0.5 text-lg sm:mt-5 sm:text-2xl">
                      {/* On phones the whole row is the tap target. */}
                      <Link to={`/departments/${d.slug}`} className="after:absolute after:inset-0 hover:text-navy-600 sm:after:hidden">
                        {d.name}
                      </Link>
                    </h2>
                    <p className="mt-1 line-clamp-2 text-sm text-muted sm:mt-2 sm:line-clamp-none sm:text-base">{d.shortDescription}</p>
                    {d.services?.length > 0 && (
                      <ul className="mt-4 hidden flex-wrap gap-2 sm:flex">
                        {d.services.slice(0, 4).map((s) => (
                          <li key={s} className="chip bg-mist font-medium text-navy-700">
                            {s}
                          </li>
                        ))}
                      </ul>
                    )}
                    <Link to={`/departments/${d.slug}`} className="mt-5 hidden items-center gap-1 font-semibold text-navy-800 hover:text-marigold-deep sm:inline-flex">
                      Doctors, treatments and timings <ArrowUpRight className="h-4 w-4" />
                    </Link>
                  </article>
                ))}
          </div>
        </div>
      </section>
    </>
  );
}
