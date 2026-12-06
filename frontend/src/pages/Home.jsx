import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, MapPin, Navigation, Phone, Pill, ShieldCheck, Siren, Star, Stethoscope, Building2 } from 'lucide-react';
import Hero from '../components/home/Hero.jsx';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import Counter from '../components/ui/Counter.jsx';
import DoctorCard from '../components/ui/DoctorCard.jsx';
import { AccreditationSeal, CoverageChecker } from '../components/insurance/Coverage.jsx';
import { AdminHint, DoctorCardSkeleton, ErrorState, Skeleton, SkeletonGroup, SkeletonText } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useSite, fullAddress } from '../lib/site.jsx';
import { useT } from '../lib/i18n.jsx';
import { DynIcon } from '../lib/icons.jsx';
import { niceDate, safeEmbed, safeHref, telHref } from '../lib/format.js';

function SectionHead({ title, intro, to, linkLabel }) {
  return (
    <div className="mb-6 sm:mb-10">
      <div className="flex items-end justify-between gap-4">
        <h2 className="h-section max-w-2xl">{title}</h2>
        {to && (
          <Link to={to} className="link shrink-0 pb-1 text-[0.95rem]">
            {linkLabel}
          </Link>
        )}
      </div>
      {intro && <p className="lede mt-2 max-w-2xl sm:mt-3">{intro}</p>}
    </div>
  );
}

/* Quick routes, right under the hero */
function QuickRoutes() {
  const { t } = useT();
  const items = [
    { to: '/doctors', icon: Stethoscope, title: 'Find a doctor', short: 'Find doctor', text: 'Search by name or speciality' },
    { to: '/departments', icon: Building2, title: t('nav.departments'), short: t('nav.departments'), text: 'Surgery, maternity, child care, scans' },
    { to: '/medicines', icon: Pill, title: 'Pharmacy', short: 'Pharmacy', text: 'Check if a medicine is in stock' },
    { to: '/insurance', icon: ShieldCheck, title: 'Insurance & cashless', short: 'Insurance', text: 'Check if your insurer is accepted' },
  ];
  return (
    <div className="container-x relative z-10 -mt-5 sm:-mt-px lg:-mt-8">
      {/* Phones: four icon tiles in one row, like a hospital app's home screen. */}
      <div className="grid grid-cols-4 gap-1 rounded-[var(--radius-panel)] bg-white p-2 shadow-[var(--shadow-lift)] ring-1 ring-navy-900/5 sm:hidden">
        {items.map((i) => (
          <Link key={i.to} to={i.to} className="tap flex flex-col items-center gap-1.5 rounded-xl px-1 py-2.5 text-center active:bg-mist">
            <span className="grid h-11 w-11 place-items-center rounded-2xl bg-navy-50 text-navy-700">
              <i.icon className="h-5 w-5" aria-hidden="true" />
            </span>
            <span className="text-[0.72rem] font-semibold leading-tight text-navy-900">{i.short}</span>
          </Link>
        ))}
      </div>
      <div className="hairline-grid hidden grid-cols-2 shadow-[var(--shadow-lift)] sm:grid lg:grid-cols-4">
        {items.map((i) => (
          <Link key={i.to} to={i.to} className="group flex items-start gap-3 p-6 transition-colors hover:!bg-mist">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700 transition-colors group-hover:bg-navy-800 group-hover:text-white">
              <i.icon className="h-5 w-5" />
            </span>
            <span>
              <span className="block font-semibold text-navy-900">{i.title}</span>
              <span className="mt-0.5 block text-sm text-muted">{i.text}</span>
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

const LG_COLS = { 1: 'lg:grid-cols-1', 2: 'lg:grid-cols-2', 3: 'lg:grid-cols-3', 4: 'lg:grid-cols-4', 5: 'lg:grid-cols-5' };

function AboutBrief({ settings }) {
  const { t } = useT();
  const s = settings.stats || {};
  const years = settings.established ? new Date().getFullYear() - settings.established : null;
  const stats = [
    [s.beds, t('stats.beds'), '+'],
    [s.doctors, t('stats.doctors'), '+'],
    [s.departments, t('stats.departments'), ''],
    [s.patients, t('stats.patients'), '+'],
    [years, t('stats.years'), ''],
  ].filter(([v]) => v);

  return (
    <section className="section">
      <div className="container-x grid items-center gap-10 sm:gap-12 lg:grid-cols-2 lg:gap-16">
        <div className="relative">
          <Img src={settings.about?.image} alt={`${settings.hospitalName} building`} width={900} className="aspect-[16/10] w-full rounded-[var(--radius-panel)] sm:aspect-[4/3.2]" label="Hospital photo" />
          {settings.established && (
            <div className="absolute -bottom-5 left-4 rounded-2xl bg-marigold px-4 py-3 text-navy-950 shadow-[var(--shadow-lift)] sm:-bottom-6 sm:left-6 sm:px-5 sm:py-4">
              <p className="font-display text-2xl font-bold leading-none sm:text-3xl">{settings.established}</p>
              <p className="mt-1 text-sm font-semibold">Serving since</p>
            </div>
          )}
        </div>
        <div>
          <h2 className="h-section">About {settings.hospitalName}</h2>
          <p className="mt-4 text-base leading-relaxed text-ink/85 sm:mt-5 sm:text-lg">{settings.about?.intro}</p>
          <dl className="mt-6 grid gap-5 sm:mt-8 sm:grid-cols-2 sm:gap-6">
            {settings.about?.vision && (
              <div className="border-l-[3px] border-marigold pl-4">
                <dt className="font-display text-lg font-semibold text-navy-900">Our vision</dt>
                <dd className="mt-1 text-[0.95rem] text-muted">{settings.about.vision}</dd>
              </div>
            )}
            {settings.about?.mission && (
              <div className="border-l-[3px] border-navy-300 pl-4">
                <dt className="font-display text-lg font-semibold text-navy-900">Our mission</dt>
                <dd className="mt-1 text-[0.95rem] text-muted">{settings.about.mission}</dd>
              </div>
            )}
          </dl>
          <Link to="/about" className="btn-ghost mt-6 w-full sm:mt-8 sm:w-auto">
            Our story and leadership
          </Link>
        </div>
      </div>

      {stats.length > 0 && (
        <div className="container-x mt-12 sm:mt-20">
          <dl className={`hairline-grid grid-cols-2 sm:grid-cols-3 ${LG_COLS[stats.length] || 'lg:grid-cols-5'}`}>
            {stats.map(([v, label, suf], i) => (
              <div key={label} className={`px-4 py-5 sm:px-6 sm:py-7 ${i === stats.length - 1 && stats.length % 2 ? 'col-span-2 sm:col-span-1' : ''}`}>
                <dt className="text-[0.8rem] font-medium text-muted sm:text-sm">{label}</dt>
                <dd className="mt-1 font-display text-[1.75rem] font-semibold leading-tight tabular-nums text-navy-800 sm:text-5xl">
                  <Counter value={Number(v)} suffix={suf} />
                </dd>
              </div>
            ))}
          </dl>
        </div>
      )}
    </section>
  );
}

function Departments({ items }) {
  const { t } = useT();
  if (!items.length) return <AdminHint className="my-10" text="The departments section is hidden because no departments have been added." to="/admin/departments?new=1" label="Add a department" />;
  return (
    <section className="section bg-mist">
      <div className="container-x">
        <SectionHead title={t('home.departments')} intro="Consultants, diagnostics and treatment for the whole family, with emergency care that never closes." to="/departments" linkLabel={t('common.viewAll')} />
        <ul className="grid grid-cols-2 gap-2.5 sm:hidden">
          {items.slice(0, 8).map((d) => (
            <li key={d._id}>
              <Link to={`/departments/${d.slug}`} className="tap flex h-full flex-col gap-2.5 rounded-2xl border border-line bg-white p-3.5 active:bg-navy-50">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy-50 text-navy-700">
                  <DynIcon name={d.icon} className="h-5 w-5" strokeWidth={1.7} />
                </span>
                <span className="text-[0.95rem] font-semibold leading-snug text-navy-900">{d.name}</span>
              </Link>
            </li>
          ))}
        </ul>
        {items.length > 8 && (
          <Link to="/departments" className="btn-ghost mt-4 w-full sm:hidden">
            All {items.length} departments
          </Link>
        )}
        <div className="hairline-grid hidden sm:grid sm:grid-cols-2 lg:grid-cols-4">
          {items.map((d) => (
            <Link key={d._id} to={`/departments/${d.slug}`} className="group flex flex-col p-6 transition-colors hover:!bg-navy-800">
              <DynIcon name={d.icon} className="h-8 w-8 text-navy-600 transition-colors group-hover:text-marigold" strokeWidth={1.6} />
              <h3 className="mt-5 text-xl transition-colors group-hover:text-white">{d.name}</h3>
              <p className="mt-2 flex-1 text-[0.95rem] text-muted transition-colors group-hover:text-white/75">{d.shortDescription}</p>
              <ArrowUpRight className="mt-4 h-5 w-5 text-navy-300 transition-colors group-hover:text-marigold" />
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}

function Doctors({ items }) {
  const { t } = useT();
  const [dept, setDept] = useState('');
  if (!items.length) return <AdminHint className="my-10" text="The doctors section is hidden because no doctors have been added." to="/admin/doctors?new=1" label="Add a doctor" />;
  const depts = [...new Map(items.filter((d) => d.department).map((d) => [d.department._id, d.department])).values()];
  const shown = dept ? items.filter((d) => d.department?._id === dept) : items.filter((d) => d.featured).concat(items.filter((d) => !d.featured)).slice(0, 8);
  const current = depts.find((d) => d._id === dept);
  return (
    <section className="section">
      <div className="container-x">
        <div className="mb-6 sm:mb-8">
          <div className="flex items-end justify-between gap-4">
            <h2 className="h-section max-w-2xl">{t('home.doctors')}</h2>
            <Link to="/doctors" className="link shrink-0 pb-1 text-[0.95rem]">
              <span className="sm:hidden">{t('common.viewAll')}</span>
              <span className="hidden sm:inline">All doctors and timings</span>
            </Link>
          </div>
          <p className="lede mt-2 max-w-2xl sm:mt-3">Choose a speciality to see who treats it, and when they are next in OPD.</p>
        </div>

        {depts.length > 1 && (
          <div role="group" aria-label="Filter by speciality" className="scrollbar-none -mx-5 mb-6 flex gap-2 overflow-x-auto px-5 pb-1 sm:mx-0 sm:mb-8 sm:flex-wrap sm:px-0">
            {[{ _id: '', name: 'All specialities' }, ...depts].map((d) => {
              const on = d._id === dept;
              return (
                <button
                  key={d._id || 'all'}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setDept(d._id)}
                  className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${on ? 'border-navy-800 bg-navy-800 text-white' : 'border-line bg-white text-navy-800 hover:border-navy-300'}`}
                >
                  {d.name}
                </button>
              );
            })}
          </div>
        )}

        <ul className="scrollbar-none -mx-5 flex snap-x snap-mandatory gap-4 overflow-x-auto scroll-px-5 px-5 pb-2 sm:gap-5 sm:mx-0 sm:grid sm:grid-cols-2 sm:overflow-visible sm:px-0 lg:grid-cols-4" aria-live="polite">
          {shown.map((d) => (
            <li key={d._id} className="w-[74%] max-w-[17rem] shrink-0 snap-start sm:w-auto sm:max-w-none">
              <DoctorCard doctor={d} />
            </li>
          ))}
        </ul>

        {current?.slug && (
          <p className="mt-8 text-muted">
            {current.name} has more on treatments, equipment and timings.{' '}
            <Link to={`/departments/${current.slug}`} className="link">
              Visit {current.name}
            </Link>
          </p>
        )}
      </div>
    </section>
  );
}

function WhyUs({ settings }) {
  const { t } = useT();
  const items = settings.highlights || [];
  if (!items.length) return <AdminHint className="my-10" text="The “Why patients choose us” section is hidden until you add highlights in Settings." to="/admin/settings" label="Open settings" />;
  return (
    <section className="section bg-navy-950 text-white">
      <div className="container-x grid gap-8 sm:gap-12 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
        <div className="lg:sticky lg:top-28 lg:self-start">
          <h2 className="h-section !text-white">{t('home.why')}</h2>
          <p className="mt-3 text-base text-white/70 sm:mt-4 sm:text-lg">Good treatment starts with honest advice. Here is what you can expect every time you walk in.</p>
          <Link to="/about" className="btn-on-dark mt-6 hidden sm:mt-8 sm:inline-flex">
            Facilities and infrastructure
          </Link>
        </div>
        <ul className="grid gap-x-10 sm:grid-cols-2">
          {items.map((h) => (
            <li key={h.title} className="grid grid-cols-[2.75rem_1fr] gap-x-4 border-t border-white/12 py-5 sm:block sm:py-7">
              <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/[0.07] sm:block sm:h-auto sm:w-auto sm:bg-transparent">
                <DynIcon name={h.icon} className="h-6 w-6 text-marigold sm:h-7 sm:w-7" strokeWidth={1.6} />
              </span>
              <div>
                <h3 className="text-lg !text-white sm:mt-4 sm:text-xl">{h.title}</h3>
                <p className="mt-1 text-[0.95rem] text-white/70 sm:mt-2 sm:text-base">{h.text}</p>
              </div>
            </li>
          ))}
        </ul>
        <Link to="/about" className="btn-on-dark w-full sm:hidden">
          Facilities and infrastructure
        </Link>
      </div>
    </section>
  );
}

function Testimonials({ items }) {
  const { t } = useT();
  if (!items.length) return <AdminHint className="my-10" text="The patient stories section is hidden because there are no testimonials yet." to="/admin/testimonials?new=1" label="Add a testimonial" />;
  return (
    <section className="section">
      <div className="container-x">
        <SectionHead title={t('home.stories')} />
        <div className="scrollbar-none -mx-5 flex snap-x snap-mandatory scroll-px-5 gap-4 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-3">
          {items.slice(0, 6).map((r) => (
            <figure key={r._id} className="flex w-[85%] shrink-0 snap-start flex-col rounded-[var(--radius-panel)] border border-line p-5 sm:w-auto sm:p-6">
              <div className="flex gap-0.5 text-marigold" aria-label={`${r.rating} out of 5`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className={`h-4 w-4 ${i < r.rating ? 'fill-current' : 'text-line'}`} />
                ))}
              </div>
              <blockquote className="mt-3 flex-1 text-[0.98rem] leading-relaxed text-ink/90 sm:mt-4 sm:text-[1.02rem]">“{r.message}”</blockquote>
              <figcaption className="mt-6 flex items-center gap-3 border-t border-line pt-4">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-navy-50 font-display font-semibold text-navy-700">{r.name[0]}</span>
                <span>
                  <span className="block font-semibold text-navy-900">{r.name}</span>
                  <span className="block text-sm text-muted">{[r.treatment, r.location].filter(Boolean).join(', ')}</span>
                </span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

function Partners({ items }) {
  const { t } = useT();
  const { settings } = useSite();
  if (!items.length) return <AdminHint className="my-10" text="The insurance section is hidden because no insurers, TPAs or accreditations have been added." to="/admin/partners?new=1" label="Add an insurer" />;
  const accreditations = items.filter((p) => p.type === 'accreditation');
  const count = (type) => items.filter((p) => p.type === type).length;
  const parts = [
    [count('insurance'), 'insurance company', 'insurance companies'],
    [count('tpa'), 'TPA', 'TPAs'],
    [count('government'), 'government scheme', 'government schemes'],
  ].filter(([n]) => n).map(([n, one, many]) => `${n} ${n === 1 ? one : many}`);
  const summary = parts.length > 1 ? `${parts.slice(0, -1).join(', ')} and ${parts.at(-1)}` : parts[0];
  return (
    <section className="section border-y border-line bg-mist">
      <div className={`container-x grid gap-10 sm:gap-14 ${accreditations.length ? 'lg:grid-cols-[1.3fr_1fr] lg:gap-20' : ''}`}>
        <div className="max-w-2xl">
          <h2 className="h-section">{t('home.partners')}</h2>
          {summary && <p className="lede mt-3">We work with {summary}. Search for the name on your health card to see if your treatment can be cashless.</p>}
          <div className="mt-6 sm:mt-8">
            <CoverageChecker items={items} phone={settings.insurance?.deskPhone || settings.contact.phone} />
          </div>
          <Link to="/insurance" className="link mt-7 inline-block">
            Full list, cashless steps and documents to bring
          </Link>
        </div>
        {accreditations.length > 0 && (
          <div className="lg:border-l lg:border-line lg:pl-14">
            <h3 className="font-display text-2xl font-semibold text-navy-900">Accreditations</h3>
            <ul className="mt-6 space-y-6">
              {accreditations.map((a) => (
                <li key={a._id} className="flex items-center gap-5">
                  <AccreditationSeal partner={a} size="sm" />
                  <div>
                    <p className="font-semibold text-navy-900">{a.name}</p>
                    {a.description && <p className="mt-0.5 text-sm text-muted">{a.description}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </section>
  );
}

/* Category colour carries meaning: marigold for health advice, navy for hospital news. */
function PostMeta({ post, className = '' }) {
  const news = /news|announce/i.test(post.category || '');
  return (
    <p className={`flex flex-wrap items-center gap-x-3 gap-y-1 text-[0.82rem] sm:text-sm ${className}`}>
      {post.category && (
        <span className={`inline-flex items-center gap-1.5 font-semibold ${news ? 'text-navy-600' : 'text-marigold-deep'}`}>
          <span aria-hidden="true" className={`h-2 w-2 rounded-[3px] ${news ? 'bg-navy-500' : 'bg-marigold'}`} />
          {post.category}
        </span>
      )}
      <time dateTime={post.publishedAt} className="text-muted">
        {niceDate(post.publishedAt)}
      </time>
    </p>
  );
}

function Blog({ items }) {
  const { t } = useT();
  if (!items.length) return <AdminHint className="my-10" text="The articles section is hidden because nothing has been published yet." to="/admin/blog?new=1" label="Write an article" />;
  const [lead, ...rest] = items;
  return (
    <section className="section">
      <div className="container-x">
        <SectionHead title={t('home.blog')} intro="Plain advice from our doctors, and what is new at the hospital." to="/blog" linkLabel={t('common.viewAll')} />
        <div>
          <article className="group relative md:grid md:grid-cols-[1.25fr_1fr] md:items-center md:gap-10 lg:gap-14">
            <div className="overflow-hidden rounded-[var(--radius-panel)] bg-navy-50">
              <Img src={lead.coverImage} alt="" width={1000} sizes="(max-width: 1024px) 100vw, 720px" className="aspect-[16/10] w-full" label={lead.title} />
            </div>
            <div className="mt-5 md:mt-0">
              <PostMeta post={lead} />
              <h3 className="mt-2 text-[1.6rem] leading-[1.1] sm:text-[2.1rem] lg:text-[2.5rem]">
                <Link to={`/blog/${lead.slug}`} className="decoration-marigold decoration-2 underline-offset-[6px] after:absolute after:inset-0 after:rounded-[var(--radius-panel)] group-hover:underline">
                  {lead.title}
                </Link>
              </h3>
              {lead.excerpt && <p className="mt-3 max-w-[60ch] text-[0.98rem] leading-relaxed text-muted sm:text-[1.05rem]">{lead.excerpt}</p>}
              <p className="mt-4 text-[0.95rem] font-semibold text-navy-700">Read the article</p>
            </div>
          </article>

          {rest.length > 0 && (
            <ul className="mt-8 border-t border-line sm:mt-12 md:grid md:grid-cols-2 md:border-b">
              {rest.map((p) => (
                <li key={p._id} className="border-b border-line md:border-b-0 md:even:border-l md:even:pl-8 md:odd:pr-8">
                  <article className="group relative grid grid-cols-[5.5rem_1fr] items-start gap-4 py-5 sm:grid-cols-[8rem_1fr] sm:gap-5 sm:py-6">
                    <div className="overflow-hidden rounded-xl bg-navy-50">
                      <Img src={p.coverImage} alt="" width={300} sizes="8rem" className="aspect-square w-full" label={p.category} />
                    </div>
                    <div className="min-w-0">
                      <PostMeta post={p} />
                      <h3 className="mt-1.5 text-[1.08rem] leading-snug sm:text-[1.3rem]">
                        <Link to={`/blog/${p.slug}`} className="decoration-marigold decoration-2 underline-offset-4 after:absolute after:inset-0 group-hover:underline">
                          {p.title}
                        </Link>
                      </h3>
                      {p.excerpt && <p className="mt-1.5 hidden text-[0.95rem] text-muted sm:block"><span className="line-clamp-2">{p.excerpt}</span></p>}
                    </div>
                  </article>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </section>
  );
}

function Visit({ settings }) {
  const { t } = useT();
  const c = settings.contact;
  return (
    <section className="section bg-mist">
      <div className="container-x grid gap-4 sm:gap-8 lg:grid-cols-[0.9fr_1.1fr]">
        <div className="flex flex-col rounded-[var(--radius-panel)] bg-white p-5 sm:p-9">
          <h2 className="h-section">{t('home.visit')}</h2>
          <p className="mt-3 flex gap-3 text-base text-ink/85 sm:mt-4 sm:text-lg">
            <MapPin className="mt-1.5 h-5 w-5 shrink-0 text-marigold-deep" />
            {fullAddress(c)}
          </p>
          <dl className="mt-6 divide-y divide-line border-y border-line">
            {(settings.opdTimings || []).map((o) => (
              <div key={o.label} className="flex flex-col gap-1 py-3 sm:flex-row sm:justify-between sm:gap-6">
                <dt className="font-semibold text-navy-900">{o.label}</dt>
                <dd className="text-muted sm:text-right">{o.time}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-auto grid gap-2.5 pt-6 sm:flex sm:flex-wrap sm:gap-3 sm:pt-8">
            {safeHref(c.mapLink) && (
              <a href={safeHref(c.mapLink)} target="_blank" rel="noopener noreferrer" className="btn-primary">
                <Navigation className="h-4 w-4" /> {t('cta.directions')}
              </a>
            )}
            {c.phone && (
              <a href={telHref(c.phone)} className="btn-ghost">
                <Phone className="h-4 w-4" /> {c.phone}
              </a>
            )}
          </div>
        </div>
        <div className="min-h-[16rem] overflow-hidden rounded-[var(--radius-panel)] border border-line bg-white sm:min-h-[22rem]">
          {safeEmbed(c.mapEmbedUrl) ? <iframe title="Hospital location map" src={safeEmbed(c.mapEmbedUrl)} className="h-full min-h-[16rem] w-full sm:min-h-[22rem]" loading="lazy" referrerPolicy="no-referrer-when-downgrade" /> : <div className="grid h-full place-items-center text-muted">Map will appear here</div>}
        </div>
      </div>
    </section>
  );
}

function EmergencyBand({ settings }) {
  const c = settings.contact;
  if (!c.emergency) return null;
  return (
    <section className="bg-alert text-white">
      <div className="container-x flex flex-col items-stretch justify-between gap-5 py-8 sm:py-10 md:flex-row md:items-center">
        <div className="flex items-start gap-4">
          <Siren className="mt-1 h-8 w-8 shrink-0 sm:h-9 sm:w-9" />
          <div>
            <h2 className="font-display text-2xl font-semibold !text-white sm:text-3xl">In an emergency, don’t wait.</h2>
            <p className="mt-1 text-white/85">Our emergency team and ambulance are ready 24 hours a day. Call us or come straight in.</p>
          </div>
        </div>
        <div className="grid gap-2.5 sm:flex sm:flex-wrap sm:gap-3">
          <a href={telHref(c.emergency)} className="btn bg-white px-6 py-4 text-lg text-alert hover:bg-alert-soft">
            <Phone className="h-5 w-5" /> {c.emergency}
          </a>
          {c.ambulance && (
            <a href={telHref(c.ambulance)} className="btn border border-white/40 px-6 py-4 text-lg text-white hover:bg-white/10">
              Ambulance {c.ambulance}
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

/** Departments and doctors sections, shaped as they will appear, while the home data loads. */
function HomeSkeleton() {
  const head = (
    <div className="mb-6 flex flex-col gap-4 sm:mb-10 sm:flex-row sm:items-end sm:justify-between">
      <div className="w-full max-w-2xl">
        <Skeleton className="h-9 w-2/3 rounded-lg sm:h-11" />
        <SkeletonText lines={2} line="h-4" className="mt-4" />
      </div>
      <Skeleton className="h-4 w-20 shrink-0 rounded-md" />
    </div>
  );
  return (
    <SkeletonGroup label="Loading departments and doctors">
      <section className="section bg-mist">
        <div className="container-x">
          {head}
          <div className="hairline-grid grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="p-4 sm:p-6">
                <Skeleton className="h-8 w-8 rounded-lg" />
                <Skeleton className="mt-5 h-5 w-2/3 rounded-md" />
                <SkeletonText lines={2} className="mt-3" />
              </div>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container-x">
          {head}
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {Array.from({ length: 4 }, (_, i) => (
              <div key={i} className={i > 1 ? 'hidden lg:block' : i > 0 ? 'hidden sm:block' : ''}>
                <DoctorCardSkeleton />
              </div>
            ))}
          </div>
        </div>
      </section>
    </SkeletonGroup>
  );
}

export default function Home() {
  const { settings } = useSite();
  const { data, error, loading, reload } = useFetch('/public/home', { cacheMs: 30_000 });
  const s = data?.settings ? { ...settings, ...data.settings } : settings;
  const c = s.contact || {};

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Hospital',
    name: s.hospitalName,
    description: s.shortDescription,
    telephone: c.phone,
    email: c.email,
    address: { '@type': 'PostalAddress', streetAddress: c.addressLine, addressLocality: c.city, addressRegion: c.state, postalCode: c.pincode, addressCountry: 'IN' },
    openingHours: 'Mo-Su 00:00-23:59',
    medicalSpecialty: (data?.departments || []).map((d) => d.name),
  };

  return (
    <>
      <Seo jsonLd={jsonLd} />
      <Hero banners={data?.banners || []} opd={data?.opd} />
      <QuickRoutes />
      {error && <ErrorState error={error} onRetry={reload} />}
      <AboutBrief settings={s} />
      {loading && !data ? (
        <HomeSkeleton />
      ) : (
        <>
          <Departments items={data?.departments || []} />
          <Doctors items={data?.doctors || []} />
          <WhyUs settings={s} />
          <Testimonials items={data?.testimonials || []} />
          <Partners items={data?.partners || []} />
          <Blog items={data?.posts || []} />
        </>
      )}
      <Visit settings={s} />
      <EmergencyBand settings={s} />
    </>
  );
}
