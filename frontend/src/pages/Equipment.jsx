import { Link } from 'react-router-dom';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import { Empty, ErrorState, Skeleton, SkeletonText } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';

export default function Equipment() {
  const { data, error, loading, reload } = useFetch('/equipment', { params: { limit: 200 } });
  const items = data?.items || [];
  return (
    <>
      <Seo title="Medical equipment" description="Diagnostic and treatment equipment at Navyug Medical Center: MRI, CT scan, X-ray, ultrasound, ECG and C-arm." />
      <PageHero crumb="Equipment" compact image="equipment" title="Medical equipment and machines" intro="The machines we use for diagnosis and treatment, what each one does, and which treatments rely on it." />
      <section className="section">
        <div className="container-x">
          {error && <ErrorState error={error} onRetry={reload} />}
          {!loading && !error && data && items.length === 0 && (
            <Empty framed title="No equipment listed yet" text="Details of our machines and diagnostic equipment will appear here." admin={{ to: '/admin/equipment?new=1', label: 'Add equipment' }} />
          )}
          <div className="grid gap-x-8 gap-y-8 sm:gap-y-14 md:grid-cols-2">
            {loading && !data
              ? Array.from({ length: 4 }, (_, i) => (
                  <div key={i} className="grid grid-cols-[5.5rem_1fr] gap-4 sm:grid-cols-[14rem_1fr] sm:gap-6" role={i ? undefined : 'status'} aria-busy="true">
                    {i === 0 && <span className="sr-only">Loading equipment…</span>}
                    <Skeleton className="aspect-square w-full rounded-[var(--radius-panel)]" />
                    <div>
                      <Skeleton className="h-3 w-24 rounded-md" />
                      <Skeleton className="mt-3 h-6 w-3/4 rounded-md" />
                      <SkeletonText lines={3} className="mt-4" />
                      <div className="mt-5 flex gap-2">
                        <Skeleton className="h-7 w-28 rounded-full" />
                        <Skeleton className="h-7 w-24 rounded-full" />
                      </div>
                    </div>
                  </div>
                ))
              : items.map((e) => (
                  <article key={e._id} className="grid grid-cols-[5.5rem_1fr] items-start gap-4 sm:grid-cols-[14rem_1fr] sm:gap-6">
                    <Img src={e.image} alt={e.name} width={500} className="aspect-square w-full rounded-xl sm:rounded-[var(--radius-panel)]" label={e.name} />
                    <div className="min-w-0">
                      {e.department && (
                        <Link to={`/departments/${e.department.slug}`} className="text-[0.8rem] font-semibold text-marigold-deep hover:underline sm:text-sm">
                          {e.department.name}
                        </Link>
                      )}
                      <h2 className="mt-0.5 text-lg sm:mt-1 sm:text-2xl">{e.name}</h2>
                      <p className="mt-1 text-[0.95rem] text-ink/85 sm:mt-2 sm:text-base">{e.purpose}</p>
                      {e.description && e.description !== e.purpose && <p className="mt-2 hidden text-sm text-muted sm:block">{e.description}</p>}
                      {e.treatments?.length > 0 && (
                        <div className="mt-3 sm:mt-4">
                          <p className="text-[0.8rem] font-semibold text-navy-900 sm:text-sm">Used for</p>
                          <ul className="mt-2 flex flex-wrap gap-2">
                            {e.treatments.map((tr) => (
                              <li key={tr._id}>
                                <Link to={`/treatments/${tr.slug}`} className="chip bg-mist text-sm font-medium text-navy-700 hover:bg-navy-50">
                                  {tr.name}
                                </Link>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </article>
                ))}
          </div>
        </div>
      </section>
    </>
  );
}
