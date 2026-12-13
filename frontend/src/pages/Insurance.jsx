import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { Check, Clock, MapPin, MessageCircle, Phone, ReceiptIndianRupee } from 'lucide-react';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import { AdminHint, ErrorState, Skeleton, SkeletonGroup } from '../components/ui/States.jsx';
import { AccreditationSeal, CoverageChecker, PartnerMark, validityLine } from '../components/insurance/Coverage.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useSite } from '../lib/site.jsx';
import { safeHref, telHref, waHref } from '../lib/format.js';

const TABS = [
  { k: 'insurance', label: 'Insurance companies' },
  { k: 'tpa', label: 'TPAs' },
  { k: 'government', label: 'Government schemes' },
];

const STEPS = [
  ['Come to the insurance desk', 'Show your health card or e-card and a photo ID. For a planned surgery, come two to three days before admission.'],
  ['We ask for approval', 'Our team fills in the pre-authorisation form with your doctor and sends it to your insurer or TPA.'],
  ['Approval comes back', 'The insurer approves an amount. We tell you what is covered, and what is not, before treatment starts.'],
  ['Discharge and settlement', 'The insurer pays the hospital directly. You pay only for what your policy leaves out, such as a co-pay or non-medical items.'],
];

const BRING = [
  'Health insurance card or e-card, or a copy of the policy',
  'Photo ID of the patient: Aadhaar, PAN, voter ID or passport',
  'The doctor’s advice for admission, if you have one',
  'Earlier reports and prescriptions for this illness',
  'Employee ID card, for a policy given by your employer',
  'Scheme card for government schemes: Ayushman, CGHS, ECHS or ESIC e-Pehchan',
];

function Directory({ items }) {
  const [tab, setTab] = useState('insurance');
  const refs = useRef({});
  const tabs = TABS.map((t) => ({ ...t, list: items.filter((p) => p.type === t.k).sort((a, b) => a.name.localeCompare(b.name)) })).filter((t) => t.list.length);
  const current = tabs.find((t) => t.k === tab) || tabs[0];
  if (!current) return null;

  const onKey = (e, i) => {
    const d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0;
    if (!d) return;
    const next = tabs[(i + d + tabs.length) % tabs.length];
    setTab(next.k);
    refs.current[next.k]?.focus();
  };

  // Letter groups only help once a list is long enough to scan; short lists read better as one grid.
  const byLetter = current.list.length > 30;
  const groups = byLetter
    ? Object.entries(current.list.reduce((acc, p) => ((acc[p.name[0].toUpperCase()] ||= []).push(p), acc), {}))
    : [[null, current.list]];

  return (
    <div>
      <div role="tablist" aria-label="Type of cover" className="scrollbar-none -mx-5 flex gap-5 overflow-x-auto border-b border-line px-5 sm:mx-0 sm:px-0">
        {tabs.map((t, i) => {
          const on = t.k === current.k;
          return (
            <button
              key={t.k}
              ref={(el) => (refs.current[t.k] = el)}
              role="tab"
              id={`tab-${t.k}`}
              aria-selected={on}
              aria-controls="panel-cover"
              tabIndex={on ? 0 : -1}
              onClick={() => setTab(t.k)}
              onKeyDown={(e) => onKey(e, i)}
              className={`-mb-px flex shrink-0 items-center gap-2 whitespace-nowrap border-b-[3px] px-1 pb-3 pt-1 text-base font-semibold transition-colors sm:mr-1 ${on ? 'border-marigold text-navy-900' : 'border-transparent text-muted hover:text-navy-800'}`}
            >
              {t.label}
              <span className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${on ? 'bg-navy-800 text-white' : 'bg-mist text-muted'}`}>{t.list.length}</span>
            </button>
          );
        })}
      </div>

      <div id="panel-cover" role="tabpanel" aria-labelledby={`tab-${current.k}`} className={`mt-6 ${byLetter ? 'gap-x-12 sm:columns-2 lg:columns-3' : 'grid gap-x-12 sm:grid-cols-2 lg:grid-cols-3'}`}>
        {groups.map(([letter, list]) => (
          <section key={letter || 'all'} className={byLetter ? 'mb-7 break-inside-avoid' : 'contents'}>
            {letter && <h3 className="border-b border-line pb-1 font-display text-2xl font-semibold text-marigold-deep">{letter}</h3>}
            <ul className={byLetter ? '' : 'contents'}>
              {list.map((p) => (
                <li key={p._id} className="flex items-start gap-3 border-b border-line/70 py-3">
                  <PartnerMark partner={p} size="sm" />
                  <div className="min-w-0 flex-1 pt-1">
                    <p className="font-semibold leading-snug text-navy-900">{safeHref(p.website) ? <a href={safeHref(p.website)} target="_blank" rel="noopener noreferrer" className="hover:underline">{p.name}</a> : p.name}</p>
                    {p.description && <p className="mt-0.5 text-sm text-muted">{p.description}</p>}
                    {p.cashless === false && (
                      <p className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-marigold-deep">
                        <ReceiptIndianRupee className="h-3.5 w-3.5" /> Reimbursement only
                      </p>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </div>
  );
}

function DeskPanel({ settings }) {
  const desk = settings.insurance || {};
  const phone = desk.deskPhone || settings.contact.phone;
  return (
    <div className="rounded-[var(--radius-panel)] bg-navy-800 p-7 text-white sm:p-8">
      <h2 className="font-display text-2xl font-semibold !text-white">Insurance desk</h2>
      <p className="mt-2 text-white/75">Talk to us before a planned admission. We check your policy and explain the paperwork.</p>
      <dl className="mt-6 space-y-3 text-white/85">
        {desk.deskLocation && (
          <div className="flex gap-3">
            <dt className="sr-only">Where</dt>
            <MapPin className="mt-0.5 h-5 w-5 shrink-0 text-marigold" />
            <dd>{desk.deskLocation}</dd>
          </div>
        )}
        {desk.deskHours && (
          <div className="flex gap-3">
            <dt className="sr-only">Hours</dt>
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-marigold" />
            <dd>{desk.deskHours}</dd>
          </div>
        )}
      </dl>
      {phone && (
        <a href={telHref(phone)} className="mt-6 block font-display text-3xl font-semibold tabular-nums text-white hover:text-marigold">
          {phone}
        </a>
      )}
      <div className="mt-6 flex flex-wrap gap-3">
        {phone && (
          <a href={telHref(phone)} className="btn-book">
            <Phone className="h-4 w-4" /> Call the desk
          </a>
        )}
        {settings.contact.whatsapp && (
          <a href={waHref(settings.contact.whatsapp, 'Hello, I want to check my health insurance for treatment at the hospital.')} target="_blank" rel="noreferrer" className="btn-on-dark">
            <MessageCircle className="h-4 w-4" /> Send your card on WhatsApp
          </a>
        )}
      </div>
    </div>
  );
}

export default function Insurance() {
  const { settings } = useSite();
  const { data, error, loading, reload } = useFetch('/partners', { params: { limit: 300 } });
  const items = useMemo(() => data?.items || [], [data]);
  const accreditations = items.filter((p) => p.type === 'accreditation');
  const deskPhone = settings.insurance?.deskPhone || settings.contact.phone;

  return (
    <>
      <Seo
        title="Insurance, TPA and cashless treatment"
        description="Check if your health insurance, TPA or government scheme is accepted at Navyug Medical Center, how cashless admission works and what documents to bring."
      />
      <PageHero crumb="Insurance & TPA" image="insurance"
        title="Is my insurance accepted here?"
        intro="Type the name on your health card. Cashless treatment is available with every insurer, TPA and scheme on this page unless it says otherwise."
       
      >
        <div className="mt-8 max-w-2xl">
          {error ? <ErrorState error={error} onRetry={reload} /> : loading && !data ? (
            <SkeletonGroup label="Loading insurers">
              <Skeleton dark className="h-14 w-full rounded-2xl" />
              <div className="mt-4 flex flex-wrap gap-2">
                {['w-24', 'w-28', 'w-16', 'w-40', 'w-16'].map((w, i) => (
                  <Skeleton key={i} dark className={`h-7 rounded-full ${w}`} />
                ))}
              </div>
            </SkeletonGroup>
          ) : items.length === 0 ? (
            <p className="rounded-2xl bg-white/10 px-5 py-4 text-white/85 ring-1 ring-white/15">
              The list of insurers and TPAs is being updated. {deskPhone ? <>Call the insurance desk on <a href={telHref(deskPhone)} className="font-semibold text-white underline underline-offset-4">{deskPhone}</a> to check your policy.</> : 'Please call the front desk to check your policy.'}
            </p>
          ) : <CoverageChecker items={items} phone={deskPhone} tone="dark" />}
        </div>
      </PageHero>

      {!loading && !error && data && items.length === 0 && <AdminHint className="mt-10" text="The insurer directory is empty, so visitors only see the desk phone number." to="/admin/partners?new=1" label="Add an insurer" />}

      {items.length > 0 && (
        <section className="section">
          <div className="container-x">
            <div className="mb-8 max-w-2xl">
              <h2 className="h-section">Who we work with</h2>
              <p className="lede mt-3">What is covered depends on your policy. If a name says reimbursement only, you pay at discharge and claim the amount later. We give you every bill and report you need for the claim.</p>
            </div>
            <Directory items={items} />
          </div>
        </section>
      )}

      <section className="section border-y border-line bg-mist">
        <div className="container-x">
          <h2 className="h-section max-w-2xl">How cashless admission works</h2>
          <p className="lede mt-3">In an emergency we admit and treat first. The insurance desk sends the request while care is under way.</p>
          <ol className="mt-12 grid gap-8 lg:grid-cols-4 lg:gap-6">
            {STEPS.map(([title, text], i) => (
              <li key={title} className="relative flex gap-4 lg:block">
                {i < STEPS.length - 1 && <span aria-hidden="true" className="absolute left-5 top-12 bottom-[-2rem] w-px bg-navy-200 lg:left-14 lg:right-[-1.5rem] lg:top-5 lg:bottom-auto lg:h-px lg:w-auto" />}
                <span className="relative grid h-10 w-10 shrink-0 place-items-center rounded-full bg-marigold font-display text-lg font-semibold text-navy-950">{i + 1}</span>
                <div className="lg:mt-5">
                  <h3 className="font-sans text-lg font-semibold text-navy-900">{title}</h3>
                  <p className="mt-1.5 max-w-[34ch] text-ink/80">{text}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="section">
        <div className="container-x grid gap-12 lg:grid-cols-[1fr_28rem] lg:items-start">
          <div>
            <h2 className="h-section">What to bring</h2>
            <p className="lede mt-3">Originals and one photocopy of each. If something is missing, come anyway; the desk will tell you what can follow later.</p>
            <ul className="mt-8 grid gap-x-10 sm:grid-cols-2">
              {BRING.map((b) => (
                <li key={b} className="flex gap-3 border-b border-line py-3.5">
                  <Check className="mt-1 h-5 w-5 shrink-0 text-leaf" />
                  <span>{b}</span>
                </li>
              ))}
            </ul>
          </div>
          <DeskPanel settings={settings} />
        </div>
      </section>

      {accreditations.length > 0 && (
        <section className="section border-t border-line bg-mist">
          <div className="container-x">
            <h2 className="h-section max-w-2xl">Accreditations</h2>
            <p className="lede mt-3">Outside bodies inspect how we work and certify us against national standards.</p>
            <ul className="mt-12 grid gap-10 md:grid-cols-2 lg:grid-cols-3">
              {accreditations.map((a) => (
                <li key={a._id} className="flex items-start gap-5">
                  <AccreditationSeal partner={a} />
                  <div className="pt-2">
                    <h3 className="font-sans text-lg font-semibold text-navy-900">{a.name}</h3>
                    {a.description && <p className="mt-1 text-ink/80">{a.description}</p>}
                    {validityLine(a) && <p className="mt-2 text-sm text-muted">{validityLine(a)}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      <section className="py-12">
        <p className="container-x text-center text-muted">
          More questions about billing, package rates or visiting hours?{' '}
          <Link to="/faq" className="link">
            Read the FAQ
          </Link>
        </p>
      </section>
    </>
  );
}
