import { useEffect, useState } from 'react';
import { BadgeCheck, CalendarClock, FileDown, FileSpreadsheet, Pill, Search, Store, UserRound } from 'lucide-react';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import { CardSkeleton, Empty, ErrorState, SkeletonGrid } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useSite } from '../lib/site.jsx';
import { API_URL } from '../lib/api.js';
import { inr, niceDate } from '../lib/format.js';

/*
 * Hospital pharmacy disclosure, as required by the order of the Commissioner,
 * Food Safety and Drug Administration (FSDA), Uttar Pradesh, dated 1 October 2026:
 * licence details, appointed pharmacist, and every medicine's brand, generic
 * name, manufacturer, purchase price, sale price and stock.
 */

const AVAIL = {
  in: ['In stock', 'bg-leaf-soft text-leaf'],
  low: ['Limited stock', 'bg-marigold-soft text-marigold-deep'],
  out: ['Out of stock', 'bg-alert-soft text-alert'],
};

const money = (n) => (typeof n === 'number' ? inr(n) : '—');

function Fact({ label, children }) {
  return (
    <div className="grid grid-cols-[9.5rem_1fr] gap-3 py-2.5 sm:grid-cols-[11rem_1fr]">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="min-w-0 break-words font-semibold text-navy-900">{children || <span className="font-normal text-muted">Being updated</span>}</dd>
    </div>
  );
}

function PharmacyDetails({ pharmacy, order, lastUpdated }) {
  const priceList = (format) => `${API_URL}/public/medicines/price-list?format=${format}`;
  return (
    <section aria-labelledby="pharmacy-details" className="grid gap-4 lg:grid-cols-[1.35fr_1fr]">
      <div className="rounded-[var(--radius-panel)] border border-line bg-white p-5 sm:p-6">
        <h2 id="pharmacy-details" className="flex items-center gap-2 font-sans text-lg font-semibold text-navy-900">
          <Store className="h-5 w-5 text-navy-600" /> Pharmacy licence details
        </h2>
        <dl className="mt-3 divide-y divide-line">
          <Fact label="Pharmacy">{pharmacy.name}</Fact>
          <Fact label="Licence holder">{pharmacy.licenceHolder}</Fact>
          <Fact label="Licensed premises">{pharmacy.address}</Fact>
          <Fact label="Drug licence no.">
            {pharmacy.licences.length > 0 && (
              <ul className="space-y-1">
                {pharmacy.licences.map((l) => (
                  <li key={`${l.form}${l.number}`}>
                    {l.form && <span className="font-normal text-muted">{l.form}: </span>}
                    <span className="tabular-nums">{l.number}</span>
                    {l.validTill && <span className="block text-xs font-normal text-muted">Valid till {niceDate(l.validTill)}</span>}
                  </li>
                ))}
              </ul>
            )}
          </Fact>
        </dl>
      </div>

      <div className="flex flex-col gap-4">
        <div className="rounded-[var(--radius-panel)] border border-line bg-white p-5 sm:p-6">
          <h2 className="flex items-center gap-2 font-sans text-lg font-semibold text-navy-900">
            <BadgeCheck className="h-5 w-5 text-navy-600" /> Appointed pharmacist
          </h2>
          {pharmacy.pharmacists.length === 0 ? (
            <p className="mt-3 text-sm text-muted">Pharmacist details are being updated.</p>
          ) : (
            <ul className="mt-4 space-y-4">
              {pharmacy.pharmacists.map((p) => (
                <li key={p.name} className="flex items-center gap-4">
                  <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-mist">
                    {p.photo ? <Img src={p.photo} alt={`Photo of ${p.name}`} width={128} className="absolute inset-0 h-full w-full" /> : <UserRound className="absolute inset-0 m-auto h-7 w-7 text-navy-300" />}
                  </span>
                  <span className="min-w-0">
                    <span className="block font-semibold text-navy-900">{p.name}</span>
                    {p.registrationNo && <span className="block text-sm text-muted">Registration no. <span className="tabular-nums text-ink">{p.registrationNo}</span></span>}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="rounded-[var(--radius-panel)] bg-navy-900 p-5 text-white sm:p-6">
          <p className="flex items-center gap-2 font-semibold">
            <CalendarClock className="h-5 w-5 text-marigold" /> Prices and stock updated {lastUpdated ? niceDate(lastUpdated) : 'weekly'}
          </p>
          <p className="mt-2 text-sm text-white/75">Published under the order of the Commissioner, {order.authority}, dated {niceDate(order.date)}.</p>
          <div className="mt-4 flex flex-wrap gap-2">
            <a href={priceList('pdf')} className="btn-on-dark btn-sm" download>
              <FileDown className="h-4 w-4" /> Price list (PDF)
            </a>
            <a href={priceList('xlsx')} className="btn-on-dark btn-sm" download>
              <FileSpreadsheet className="h-4 w-4" /> Excel
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}

function StockChip({ m }) {
  const [label, tone] = AVAIL[m.availability] || AVAIL.out;
  return (
    <span className={`chip whitespace-nowrap ${tone}`}>
      {label}
      {m.stock > 0 && <span className="font-normal tabular-nums">&nbsp;({m.stock})</span>}
    </span>
  );
}

/** One medicine, in the same card style as the rest of the site, with the prices the FSDA order requires. */
function MedicineCard({ m }) {
  const discounted = typeof m.salePrice === 'number' && typeof m.mrp === 'number' && m.salePrice < m.mrp;
  return (
    <li className="flex flex-col overflow-hidden rounded-[var(--radius-panel)] border border-line bg-white">
      <div className="relative aspect-[4/3] overflow-hidden bg-mist">
        {m.image ? (
          <Img src={m.image} alt={`${m.name} ${m.strength || ''}`.trim()} width={400} sizes="(max-width: 640px) 50vw, 240px" className="absolute inset-0 h-full w-full" label={m.form} />
        ) : (
          <span className="grid h-full w-full place-items-center text-navy-200">
            <Pill className="h-10 w-10" />
          </span>
        )}
        {m.prescriptionRequired && (
          <abbr title="Prescription required" className="chip absolute left-2.5 top-2.5 bg-white/95 text-alert no-underline shadow-sm">
            Rx
          </abbr>
        )}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <h3 className="font-sans text-base font-semibold leading-snug text-navy-900">
          {m.name} {m.strength && <span className="font-normal text-muted">{m.strength}</span>}
        </h3>
        {m.genericName && <p className="mt-0.5 text-sm text-ink/80">{m.genericName}</p>}
        <p className="mt-1 text-xs text-muted">
          {[m.form, m.category].filter(Boolean).join(', ')}
          {m.manufacturer && <span className="block">by {m.manufacturer}</span>}
          {(m.packSize || m.unit) && <span className="block">{m.packSize || m.unit}</span>}
        </p>
        <div className="mt-auto pt-3">
          <dl className="space-y-1 border-t border-line pt-2.5 text-xs">
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-muted">Sale price</dt>
              <dd className="text-sm font-semibold tabular-nums text-navy-900">{money(m.salePrice)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-muted">Purchase price</dt>
              <dd className="tabular-nums text-ink">{money(m.purchasePrice)}</dd>
            </div>
            <div className="flex items-baseline justify-between gap-2">
              <dt className="text-muted">MRP</dt>
              <dd className={`tabular-nums ${discounted ? 'text-muted line-through' : 'text-ink'}`}>{money(m.mrp)}</dd>
            </div>
          </dl>
          <div className="mt-3">
            <StockChip m={m} />
          </div>
        </div>
      </div>
    </li>
  );
}

export default function Medicines() {
  const { settings } = useSite();
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [category, setCategory] = useState('');
  const [sort, setSort] = useState('name');
  const [page, setPage] = useState(1);

  useEffect(() => {
    const id = setTimeout(() => {
      setTerm(q);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [q]);

  const { data, error, loading, reload } = useFetch('/public/medicines', { params: { q: term, category, sort, page }, cacheMs: 20_000 });

  return (
    <>
      <Seo
        title="Pharmacy: medicine prices and stock"
        description={`${settings.hospitalName} pharmacy: drug licence, appointed pharmacist, and the brand, generic name, manufacturer, purchase price, sale price and stock of every medicine, as required by FSDA Uttar Pradesh.`}
      />
      <PageHero crumb="Medicines"
        image="medicines"
        title="Pharmacy: medicine prices and stock"
        intro="Every medicine sold at our hospital pharmacy, with its manufacturer, purchase price and the price you pay. Prescription medicines are given only against a valid prescription."
      />
      <section className="section !pt-8 sm:!pt-10">
        <div className="container-x">
          {error && <ErrorState error={error} onRetry={reload} />}
          {data?.pharmacy && <PharmacyDetails pharmacy={data.pharmacy} order={data.order} lastUpdated={data.lastUpdated} />}

          <h2 className="h-section mt-10 sm:mt-14">Medicine price list</h2>
          <p className="mt-1 text-muted">
            {data ? `${data.total} medicine${data.total === 1 ? '' : 's'}. ` : ''}Prices are in rupees for the pack or unit shown.
          </p>

          <div className="mt-5 grid gap-3 md:grid-cols-[1fr_14rem_13rem]">
            <label className="relative">
              <span className="sr-only">Search medicines</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={q} maxLength={80} onChange={(e) => setQ(e.target.value)} placeholder="Brand, generic name or manufacturer" className="input pl-10" />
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
            <select aria-label="Sort by" value={sort} onChange={(e) => setSort(e.target.value)} className="input">
              <option value="name">Sort by medicine name</option>
              <option value="generic">Sort by generic name</option>
              <option value="manufacturer">Sort by manufacturer</option>
            </select>
          </div>

          <div className="mt-5">
            {loading && !data ? (
              <SkeletonGrid count={10} label="Loading medicines" className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                <CardSkeleton media="aspect-[4/3]" label={false} lines={2} />
              </SkeletonGrid>
            ) : data?.items?.length === 0 ? (
              <Empty title="No medicine found" text="Check the spelling or try the generic name. You can also call the pharmacy." />
            ) : (
              <div className={loading ? 'opacity-60' : ''}>
                <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
                  {data?.items?.map((m) => (
                    <MedicineCard key={m._id} m={m} />
                  ))}
                </ul>

                {data?.pages > 1 && (
                  <nav aria-label="Pages" className="mt-6 flex items-center justify-center gap-3">
                    <button type="button" className="btn-ghost btn-sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                      Previous
                    </button>
                    <span className="text-sm text-muted">
                      Page {data.page} of {data.pages}
                    </span>
                    <button type="button" className="btn-ghost btn-sm" disabled={page >= data.pages} onClick={() => setPage((p) => p + 1)}>
                      Next
                    </button>
                  </nav>
                )}
              </div>
            )}
          </div>

          <div className="mt-8 grid gap-3 rounded-[var(--radius-panel)] bg-mist p-5 text-sm text-ink/85 sm:grid-cols-2 sm:p-6">
            <p>
              <span className="font-semibold text-navy-900">Purchase price</span> is what the pharmacy pays the supplier. <span className="font-semibold text-navy-900">Sale price</span> is what you pay. No medicine is sold above its MRP.
            </p>
            <p>
              <span className="font-semibold text-navy-900">Rx</span> means a prescription from a registered doctor is needed. Medicines are sold only at the hospital pharmacy counter; there is no online sale or home delivery.
            </p>
            <p className="sm:col-span-2">Stock changes during the day; the number shown is from the pharmacy stock register. Ask for a printed bill for every purchase.</p>
          </div>
        </div>
      </section>
    </>
  );
}
