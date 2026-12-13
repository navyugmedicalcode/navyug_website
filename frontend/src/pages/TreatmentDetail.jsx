import { Link, useParams } from 'react-router-dom';
import { Clock, HeartPulse, Stethoscope } from 'lucide-react';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import DoctorCard from '../components/ui/DoctorCard.jsx';
import { DetailSkeleton, ErrorState } from '../components/ui/States.jsx';
import NotFound from './NotFound.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useSite } from '../lib/site.jsx';
import { useT } from '../lib/i18n.jsx';

export default function TreatmentDetail() {
  const { slug } = useParams();
  const { t } = useT();
  const { settings } = useSite();
  const { data: tr, error, loading, reload } = useFetch(`/public/treatments/${slug}`);
  if (loading && !tr) return <DetailSkeleton />;
  if (error?.status === 404) return <NotFound />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!tr) return null;

  return (
    <>
      <Seo title={tr.name} description={tr.shortDescription} more={`${tr.name} at ${settings.hospitalName}, Basti: how it is done, recovery and how to book.`} image={tr.image} jsonLd={{ '@context': 'https://schema.org', '@type': 'MedicalProcedure', name: tr.name, description: tr.shortDescription }} />
      <PageHero image={tr.image} title={tr.name} intro={tr.shortDescription} crumbs={[{ label: 'Treatments', to: '/treatments' }]}>
        <div className="mt-6 flex flex-wrap gap-3">
          {tr.department && (
            <Link to={`/departments/${tr.department.slug}`} className="chip bg-white/10 px-3 py-1.5 text-sm text-white ring-1 ring-white/25 hover:bg-white/20">
              {tr.department.name}
            </Link>
          )}
          {tr.duration && (
            <span className="chip bg-white/10 px-3 py-1.5 text-sm text-white ring-1 ring-white/25 hover:bg-white/20">
              <Clock className="h-4 w-4" /> {tr.duration}
            </span>
          )}
        </div>
      </PageHero>

      <section className="section">
        <div className="container-x grid gap-10 sm:gap-12 lg:grid-cols-[1fr_22rem]">
          <div className="space-y-10">
            {tr.symptoms?.length > 0 && (
              <div>
                <h2 className="text-2xl">When this treatment helps</h2>
                <ul className="mt-4 flex flex-wrap gap-2">
                  {tr.symptoms.map((s) => (
                    <li key={s} className="chip bg-navy-50 px-3 py-1.5 text-sm text-navy-800">
                      {s}
                    </li>
                  ))}
                </ul>
              </div>
            )}
            {tr.procedure && (
              <div className="flex gap-4">
                <Stethoscope className="mt-1 h-7 w-7 shrink-0 text-marigold-deep" />
                <div>
                  <h2 className="text-2xl">How it is done</h2>
                  <p className="mt-3 max-w-[65ch] leading-relaxed text-ink/85 sm:text-lg">{tr.procedure}</p>
                </div>
              </div>
            )}
            {tr.recovery && (
              <div className="flex gap-4">
                <HeartPulse className="mt-1 h-7 w-7 shrink-0 text-leaf" />
                <div>
                  <h2 className="text-2xl">Recovery</h2>
                  <p className="mt-3 max-w-[65ch] leading-relaxed text-ink/85 sm:text-lg">{tr.recovery}</p>
                </div>
              </div>
            )}
            <p className="rounded-xl bg-mist p-4 text-sm text-muted">This page is general information, not medical advice. Your doctor will explain what is right for you after an examination.</p>
          </div>
          <aside className="space-y-5 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-[var(--radius-panel)] bg-navy-800 p-6 text-white">
              <h2 className="font-display text-xl font-semibold !text-white">Want to discuss this treatment?</h2>
              <p className="mt-2 text-sm text-white/75">Book a consultation and the doctor will advise you after an examination.</p>
              <Link to={`/appointment${tr.department ? `?department=${tr.department._id}` : ''}`} className="btn-book mt-5 w-full">
                {t('cta.book')}
              </Link>
            </div>
          </aside>
        </div>
      </section>

      {tr.equipment?.length > 0 && (
        <section className="section border-t border-line !pt-14">
          <div className="container-x">
            <h2 className="h-section">Equipment used</h2>
            <div className="mt-6 sm:mt-8 grid grid-cols-2 gap-x-3 gap-y-5 sm:gap-6 lg:grid-cols-4">
              {tr.equipment.map((e) => (
                <div key={e._id}>
                  <Img src={e.image} alt={e.name} width={500} className="aspect-[4/3] w-full rounded-xl sm:rounded-2xl" label={e.name} />
                  <h3 className="mt-2 text-base sm:mt-3 sm:text-lg">{e.name}</h3>
                  <p className="line-clamp-2 text-[0.8rem] text-muted sm:line-clamp-none sm:text-sm">{e.purpose}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {tr.doctors?.length > 0 && (
        <section className="section bg-mist">
          <div className="container-x">
            <h2 className="h-section">Doctors who treat this</h2>
            <div className="mt-6 grid gap-3 sm:mt-8 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
              {tr.doctors.map((d) => (
                <DoctorCard key={d._id} doctor={{ ...d, department: tr.department }} compact row />
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
