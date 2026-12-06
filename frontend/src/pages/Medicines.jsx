import { useEffect, useState } from 'react';
import { Pill, Search } from 'lucide-react';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import { CardSkeleton, Empty, ErrorState, SkeletonGrid } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useSite } from '../lib/site.jsx';
import { inr, telHref } from '../lib/format.js';

const AVAIL = {
  in: ['In stock', 'bg-leaf-soft text-leaf'],
  low: ['Limited stock', 'bg-marigold-soft text-marigold-deep'],
  out: ['Out of stock', 'bg-alert-soft text-alert'],
};

export default function Medicines() {
  const { settings } = useSite();
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [category, setCategory] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => {
      setTerm(q);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [q]);

  const { data, error, loading, reload } = useFetch('/public/medicines', { params: { q: term, category, page }, cacheMs: 20_000 });

  return (
    <>
      <Seo title="Pharmacy & medicines" description="Medicines available at the Navyug Medical Center pharmacy. Search by brand or generic name and check availability." />
      <PageHero image="medicines" title="Pharmacy and medicines" intro="Search the medicines stocked at our 24×7 hospital pharmacy by brand or generic name. Prescription medicines are dispensed only against a valid prescription." />
      <section className="section !pt-10">
        <div className="container-x">
          {data && !data.enabled ? (
            <Empty title="The medicine list isn’t published yet" text="Please call the pharmacy to check if a medicine is available." action={settings.contact.phone && <a href={telHref(settings.contact.phone)} className="btn-primary">Call {settings.contact.phone}</a>} />
          ) : (
            <>
              <div className="mb-6 grid gap-3 md:grid-cols-[1fr_16rem]">
                <label className="relative">
                  <span className="sr-only">Search medicines</span>
                  <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
                  <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Brand or generic name, e.g. paracetamol" className="input pl-10" />
                </label>
                <select
                  aria-label="Category"
                  value={category}
                  onChange={(e) => {
                    setCategory(e.target.value);
                    setPage(1);
                  }}
                  className="input"
                >
                  <option value="">All categories</option>
                  {(data?.categories || []).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              {error && <ErrorState error={error} onRetry={reload} />}
              {loading && !data ? (
                <SkeletonGrid count={10} label="Loading medicines" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  <CardSkeleton media="aspect-[4/3]" label={false} lines={1} />
                </SkeletonGrid>
              ) : data?.items?.length === 0 ? (
                <Empty title="No medicine found" text="Check the spelling or try the generic name. You can also call the pharmacy." />
              ) : (
                <>
                  <ul className={`grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 ${loading ? 'opacity-60' : ''}`}>
                    {data?.items?.map((m) => (
                      <li key={m._id} className="flex flex-col overflow-hidden rounded-[var(--radius-panel)] border border-line bg-white">
                        <div className="relative aspect-[4/3] overflow-hidden bg-mist">
                          {m.image ? (
                            <Img src={m.image} alt={`${m.name} ${m.strength || ''}`.trim()} width={400} sizes="(max-width: 640px) 50vw, 240px" className="absolute inset-0 h-full w-full" label={m.form} />
                          ) : (
                            <span className="grid h-full w-full place-items-center text-navy-200">
                              <Pill className="h-10 w-10" />
                            </span>
                          )}
                          {m.prescriptionRequired && <span className="chip absolute left-2.5 top-2.5 bg-white/95 text-alert shadow-sm">Rx</span>}
                        </div>
                        <div className="flex flex-1 flex-col p-4">
                          <h2 className="font-sans text-base font-semibold leading-snug text-navy-900">
                            {m.name} {m.strength && <span className="font-normal text-muted">{m.strength}</span>}
                          </h2>
                          {m.genericName && <p className="mt-0.5 text-sm text-ink/80">{m.genericName}</p>}
                          <p className="mt-1 text-xs text-muted">
                            {[m.form, m.category].filter(Boolean).join(', ')}
                            {m.manufacturer && <span className="block">by {m.manufacturer}</span>}
                          </p>
                          {(data.showPrice || data.showStock) && (
                            <div className="mt-auto flex flex-wrap items-center justify-between gap-2 pt-3">
                              {data.showPrice && (
                                <span className="text-sm font-semibold tabular-nums text-navy-900">
                                  {inr(m.mrp)} <span className="text-xs font-normal text-muted">/ {m.unit}</span>
                                </span>
                              )}
                              {data.showStock && <span className={`chip ${AVAIL[m.availability]?.[1]}`}>{AVAIL[m.availability]?.[0]}</span>}
                            </div>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                  {data?.pages > 1 && (
                    <div className="mt-6 flex items-center justify-center gap-3">
                      <button type="button" className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                        Previous
                      </button>
                      <span className="text-sm text-muted">
                        Page {data.page} of {data.pages}
                      </span>
                      <button type="button" className="btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>
                        Next
                      </button>
                    </div>
                  )}
                  <p className="mt-6 text-sm text-muted">Availability is updated from the pharmacy stock register and may change during the day. Rx = prescription required. Photos are for identification only; the pack you receive may look different.</p>
                </>
              )}
            </>
          )}
        </div>
      </section>
    </>
  );
}
