import { Link, useParams } from 'react-router-dom';
import { CalendarDays, Check, GraduationCap, IndianRupee, Languages, Briefcase, AlertTriangle } from 'lucide-react';
import Seo from '../components/ui/Seo.jsx';
import Breadcrumbs from '../components/ui/Breadcrumbs.jsx';
import Img from '../components/ui/Img.jsx';
import Timetable from '../components/ui/Timetable.jsx';
import { DetailSkeleton, ErrorState } from '../components/ui/States.jsx';
import { Rays } from '../components/ui/PageHero.jsx';
import NotFound from './NotFound.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useT } from '../lib/i18n.jsx';
import { inr, istToday, niceDate, weekdayOf } from '../lib/format.js';

export default function DoctorDetail() {
  const { slug } = useParams();
  const { t } = useT();
  const { data: d, error, loading, reload } = useFetch(`/public/doctors/${slug}`);
  // Health articles this doctor wrote or reviewed (blog posts link back here from their author box).
  const posts = useFetch(d?._id ? '/blog' : null, { params: { authorDoctor: d?._id, limit: 3 } });
  if (loading && !d) return <DetailSkeleton portrait />;
  if (error?.status === 404) return <NotFound />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!d) return null;

  const facts = [
    [GraduationCap, 'Qualification', d.qualification],
    [Briefcase, 'Experience', d.experience ? `${d.experience} years` : null],
    [Languages, t('doctor.speaks'), d.languages?.join(', ')],
    [IndianRupee, 'Consultation fee', d.consultationFee ? inr(d.consultationFee) : null],
  ].filter(([, , v]) => v);

  return (
    <>
      <Seo
        title={`${d.name}, ${d.specialisation || d.department?.name || 'Doctor'}`}
        description={[
          `${d.name}${d.qualification ? ` (${d.qualification})` : ''}`,
          [d.designation, d.specialisation || d.department?.name].filter(Boolean).join(', '),
          d.experience ? `${d.experience} years of experience` : '',
        ]
          .filter(Boolean)
          .join(', ')
          .concat('. See OPD timings and book an appointment at Navyug Medical Center, Basti.')}
        image={d.photo}
        face
        imageAlt={`${d.name}, ${d.specialisation || d.department?.name || 'doctor'} at Navyug Medical Center`}
        type="profile"
        jsonLd={{ '@context': 'https://schema.org', '@type': 'Physician', name: d.name, medicalSpecialty: d.specialisation, image: d.photo }}
      />
      <section className="relative isolate overflow-hidden bg-navy-950 text-white">
        <Rays className="pointer-events-none absolute -bottom-24 -right-16 -z-10 h-[30rem] w-[30rem] text-white/[0.06]" />
        <div className="container-x relative pt-5 sm:pt-7">
          <Breadcrumbs dark items={[{ label: 'Doctors', to: '/doctors' }]} current={d.name} />
        </div>
        {/* Phones: small portrait beside the name, like a profile screen. md+: tall portrait on the left. */}
        <div className="container-x relative grid grid-cols-[6.5rem_1fr] items-center gap-x-4 gap-y-6 pb-8 pt-5 md:grid-cols-[18rem_1fr] md:grid-rows-[1fr_auto] md:gap-x-10 md:gap-y-0 md:pb-12 md:pt-8 lg:pb-16 lg:pt-10">
          <div className="aspect-[4/4.6] overflow-hidden rounded-2xl bg-navy-800 ring-1 ring-white/10 md:row-span-2 md:self-end md:rounded-[var(--radius-panel)]" style={{ containerType: 'inline-size' }}>
            <Img src={d.photo} alt={d.name} width={600} eager fallbackName={d.name} className="h-full w-full object-top" />
          </div>
          <div className="min-w-0 md:self-end">
            {d.department?.name && <p className="text-sm font-semibold text-marigold">{d.department.name}</p>}
            <h1 className="font-display text-[1.6rem] font-semibold leading-tight !text-white sm:text-5xl">{d.name}</h1>
            <p className="mt-1 text-[0.95rem] text-white/75 sm:mt-2 sm:text-lg">
              {[d.designation, d.specialisation].filter(Boolean).join(', ')}
            </p>
          </div>
          <div className="col-span-2 md:col-span-1 md:col-start-2">
            {d.onLeave && (
              <p className="mt-4 inline-flex items-start gap-2 rounded-xl bg-alert-soft px-4 py-2.5 text-alert">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
                <span>
                  On leave{d.leaveFrom ? ` from ${niceDate(d.leaveFrom)}` : ''}
                  {d.leaveTo ? ` to ${niceDate(d.leaveTo)}` : ''}. {d.leaveNote}
                </span>
              </p>
            )}
            <dl className="grid grid-cols-2 gap-x-4 gap-y-4 rounded-2xl bg-white/[0.06] p-4 md:mt-6 md:bg-transparent md:p-0">
              {facts.map(([Icon, label, value]) => (
                <div key={label} className="flex min-w-0 gap-2.5 sm:gap-3">
                  <Icon className="mt-0.5 h-4 w-4 shrink-0 text-marigold sm:h-5 sm:w-5" />
                  <div className="min-w-0">
                    <dt className="text-[0.8rem] text-white/60 sm:text-sm">{label}</dt>
                    <dd className="text-[0.95rem] font-semibold leading-snug text-white sm:text-base">{value}</dd>
                  </div>
                </div>
              ))}
            </dl>
            <div className="mt-5 grid grid-cols-[1.4fr_1fr] gap-2.5 sm:mt-7 sm:flex sm:flex-wrap sm:gap-3">
              <Link to={`/appointment?doctor=${d._id}`} className="btn-book px-4 py-3.5 text-base sm:px-6">
                <CalendarDays className="h-5 w-5" /> {t('cta.book')}
              </Link>
              <a href="#opd" className="btn-on-dark px-4 py-3.5 text-base sm:px-5">
                OPD timings
              </a>
            </div>
          </div>
        </div>
      </section>

      <section className="section">
        <div className="container-x grid gap-10 sm:gap-12 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <h2 className="text-2xl">About</h2>
            <div className="prose-body mt-4 sm:text-lg">
              {(d.about || '').split('\n').filter(Boolean).map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
            {d.treatments?.length > 0 && (
              <>
                <h2 className="mt-10 text-2xl">Treatments handled</h2>
                <ul className="mt-4 divide-y divide-line border-y border-line">
                  {d.treatments.map((tr) => (
                    <li key={tr._id}>
                      <Link to={`/treatments/${tr.slug}`} className="block py-4 hover:bg-mist/60">
                        <span className="font-semibold text-navy-900">{tr.name}</span>
                        <span className="block text-sm text-muted">{tr.shortDescription}</span>
                      </Link>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          {d.expertise?.length > 0 && (
            <div>
              <h2 className="text-2xl">Areas of expertise</h2>
              <ul className="mt-4 space-y-3">
                {d.expertise.map((e) => (
                  <li key={e} className="flex items-start gap-2 sm:text-lg">
                    <Check className="mt-1 h-5 w-5 shrink-0 text-leaf" /> {e}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section id="opd" className="section scroll-mt-24 bg-mist">
        <div className="container-x">
          <h2 className="h-section">Weekly OPD timings</h2>
          <p className="lede mt-3">Times are in India Standard Time. Please arrive 15 minutes early for registration.</p>
          <div className="mt-6 sm:mt-8">
            {d.schedule?.length ? <Timetable doctors={[d]} todayDay={weekdayOf(istToday())} single /> : <p className="text-muted">OPD timings will be updated soon. Please call the front desk.</p>}
          </div>
        </div>
      </section>

      {posts.data?.items?.length > 0 && (
        <section aria-labelledby="doctor-posts" className="section">
          <div className="container-x">
            <h2 id="doctor-posts" className="h-section">
              Articles by {d.name}
            </h2>
            <ul className="mt-6 grid gap-4 sm:mt-8 sm:grid-cols-3">
              {posts.data.items.map((x) => (
                <li key={x._id}>
                  <Link to={`/blog/${x.slug}`} className="block h-full rounded-[var(--radius-panel)] border border-line bg-white p-5 hover:border-navy-300">
                    <span className="block text-sm font-semibold text-marigold-deep">{x.category}</span>
                    <span className="mt-1 block font-display text-lg font-semibold leading-snug text-navy-900">{x.title}</span>
                    <span className="mt-2 block text-sm text-muted">{niceDate(x.publishedAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </>
  );
}
