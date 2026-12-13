import { Link, useParams } from 'react-router-dom';
import { Check, Phone, Siren } from 'lucide-react';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import DoctorCard from '../components/ui/DoctorCard.jsx';
import { DetailSkeleton, Empty, ErrorState } from '../components/ui/States.jsx';
import NotFound from './NotFound.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useSite } from '../lib/site.jsx';
import { useT } from '../lib/i18n.jsx';
import { telHref } from '../lib/format.js';
import { DynIcon } from '../lib/icons.jsx';

export default function DepartmentDetail() {
  const { slug } = useParams();
  const { t } = useT();
  const { settings } = useSite();
  const { data: d, error, loading, reload } = useFetch(`/public/departments/${slug}`);
  if (loading && !d) return <DetailSkeleton />;
  if (error?.status === 404) return <NotFound />;
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (!d) return null;

  return (
    <>
      <Seo title={d.name} description={d.shortDescription} more={`${d.name} doctors, treatments and OPD timings at ${settings.hospitalName}, Malviya Road, Basti.`} image={d.image} jsonLd={{ '@context': 'https://schema.org', '@type': 'MedicalSpecialty', name: d.name, description: d.shortDescription }} />
      <PageHero image={d.image}
        crumbs={[{ label: 'Departments', to: '/departments' }]}
        title={d.name}
        intro={d.shortDescription}
       
        aside={
          <span className="hidden h-20 w-20 place-items-center rounded-2xl bg-white text-navy-700 shadow-[var(--shadow-lift)] lg:grid">
            <DynIcon name={d.icon} className="h-10 w-10" strokeWidth={1.5} />
          </span>
        }
      />

      <section className="section">
        <div className="container-x grid gap-10 sm:gap-12 lg:grid-cols-[1fr_20rem]">
          <div>
            <div className="prose-body sm:text-lg">
              {(d.description || '').split('\n').filter(Boolean).map((p) => (
                <p key={p.slice(0, 24)}>{p}</p>
              ))}
            </div>
            {d.services?.length > 0 && (
              <>
                <h2 className="mt-10 text-2xl">Services</h2>
                <ul className="mt-4 grid gap-x-8 gap-y-3 sm:grid-cols-2">
                  {d.services.map((s) => (
                    <li key={s} className="flex items-start gap-2">
                      <Check className="mt-1 h-5 w-5 shrink-0 text-leaf" /> {s}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>

          <aside className="space-y-4 lg:sticky lg:top-28 lg:self-start">
            <div className="rounded-[var(--radius-panel)] bg-navy-800 p-6 text-white">
              <h2 className="font-display text-xl font-semibold !text-white">Consult a {d.name.toLowerCase()} specialist</h2>
              <p className="mt-2 text-sm text-white/75">Choose a doctor and a time that suits you. We confirm every request by phone.</p>
              <Link to={`/appointment?department=${d._id}`} className="btn-book mt-5 w-full">
                {t('cta.book')}
              </Link>
              {settings.contact.phone && (
                <a href={telHref(settings.contact.phone)} className="btn-on-dark mt-2 w-full">
                  <Phone className="h-4 w-4" /> {settings.contact.phone}
                </a>
              )}
            </div>
            {settings.contact.emergency && (
              <a href={telHref(settings.contact.emergency)} className="flex items-center gap-3 rounded-[var(--radius-panel)] border border-alert/30 bg-alert-soft p-5 text-alert">
                <Siren className="h-6 w-6 shrink-0" />
                <span>
                  <span className="block text-sm font-semibold">Emergency 24×7</span>
                  <span className="block text-lg font-bold tabular-nums">{settings.contact.emergency}</span>
                </span>
              </a>
            )}
          </aside>
        </div>
      </section>

      <section className="section bg-mist">
        <div className="container-x">
          <h2 className="h-section">Doctors in {d.name}</h2>
          {d.doctors?.length > 0 ? (
            <div className="mt-6 grid gap-3 sm:mt-10 sm:grid-cols-2 sm:gap-6 lg:grid-cols-4">
              {d.doctors.map((doc) => (
                <DoctorCard key={doc._id} doctor={{ ...doc, department: { name: d.name } }} row />
              ))}
            </div>
          ) : (
            <Empty
              className="py-10"
              title={`No ${d.name} doctors listed yet`}
              text="Call the front desk to check which consultant is available and book a visit."
              action={settings.contact.phone && <a href={telHref(settings.contact.phone)} className="btn-ghost"><Phone className="h-4 w-4" /> {settings.contact.phone}</a>}
              admin={{ to: '/admin/doctors?new=1', label: 'Add a doctor' }}
            />
          )}
        </div>
      </section>

      {d.treatments?.length > 0 && (
        <section className="section">
          <div className="container-x">
            <h2 className="h-section">Treatments and procedures</h2>
            <div className="hairline-grid mt-6 sm:mt-10 sm:grid-cols-2 lg:grid-cols-3">
              {d.treatments.map((tr) => (
                <Link key={tr._id} to={`/treatments/${tr.slug}`} className="block p-6 hover:!bg-mist">
                  <h3 className="text-xl">{tr.name}</h3>
                  <p className="mt-2 text-[0.95rem] text-muted">{tr.shortDescription}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      {d.equipment?.length > 0 && (
        <section className="section border-t border-line">
          <div className="container-x">
            <h2 className="h-section">Equipment used</h2>
            <div className="mt-6 grid grid-cols-2 sm:mt-10 gap-x-3 gap-y-5 sm:gap-6 lg:grid-cols-4">
              {d.equipment.map((e) => (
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
    </>
  );
}
