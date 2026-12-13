import { Link } from 'react-router-dom';
import { Award, Check } from 'lucide-react';
import PageHero from '../components/ui/PageHero.jsx';
import Seo from '../components/ui/Seo.jsx';
import Img from '../components/ui/Img.jsx';
import Counter from '../components/ui/Counter.jsx';
import { useSite } from '../lib/site.jsx';
import { useT } from '../lib/i18n.jsx';
import { AdminHint, DetailSkeleton } from '../components/ui/States.jsx';

export default function About() {
  const { settings: s, loading } = useSite();
  const { t } = useT();
  const missing = [
    !s.leadership?.length && 'leadership',
    !s.infrastructure?.length && 'facilities',
    !s.awards?.length && 'awards',
  ].filter(Boolean);
  const a = s.about || {};
  const st = s.stats || {};
  const stats = [
    [st.beds, t('stats.beds'), '+'],
    [st.doctors, t('stats.doctors'), '+'],
    [st.departments, t('stats.departments'), ''],
    [st.patients, t('stats.patients'), '+'],
  ].filter(([v]) => v);

  if (loading && !s._id) return <DetailSkeleton aside={false} />;

  return (
    <>
      <Seo title="About us" description={a.intro} image={a.image} imageAlt={`${s.hospitalName} building, ${s.contact?.city || 'Basti'}`} />
      <PageHero crumb="About us" image={a.image || 'about'} title={`About ${s.hospitalName}`} intro={a.intro} />

      <section className="section">
        <div className="container-x grid gap-10 sm:gap-12 lg:grid-cols-[1.1fr_0.9fr] lg:gap-16">
          <div>
            <h2 className="h-section">Our story</h2>
            <div className="prose-body mt-5 sm:mt-6 sm:text-lg">
              {(a.history || '').split('\n').filter(Boolean).map((p) => (
                <p key={p.slice(0, 20)}>{p}</p>
              ))}
            </div>
            {stats.length > 0 && (
              <dl className="mt-8 grid grid-cols-2 gap-5 sm:mt-10 sm:grid-cols-4 sm:gap-6">
                {stats.map(([v, label, suf]) => (
                  <div key={label}>
                    <dd className="font-display text-4xl font-semibold text-navy-800">
                      <Counter value={Number(v)} suffix={suf} />
                    </dd>
                    <dt className="text-sm text-muted">{label}</dt>
                  </div>
                ))}
              </dl>
            )}
          </div>
          <Img src={a.image} alt={`${s.hospitalName} building`} width={900} className="aspect-[4/5] w-full rounded-[var(--radius-panel)]" label="Hospital photo" />
        </div>
      </section>

      <section className="section bg-navy-950 text-white">
        <div className="container-x grid gap-10 md:grid-cols-3">
          <div>
            <h2 className="font-display text-2xl font-semibold !text-white">Vision</h2>
            <p className="mt-3 text-white/75 sm:text-lg">{a.vision}</p>
          </div>
          <div>
            <h2 className="font-display text-2xl font-semibold !text-white">Mission</h2>
            <p className="mt-3 text-white/75 sm:text-lg">{a.mission}</p>
          </div>
          {a.values?.length > 0 && (
            <div>
              <h2 className="font-display text-2xl font-semibold !text-white">What we stand for</h2>
              <ul className="mt-3 space-y-2">
                {a.values.map((v) => (
                  <li key={v} className="flex items-center gap-2 text-white/80 sm:text-lg">
                    <Check className="h-5 w-5 text-marigold" /> {v}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </section>

      {s.leadership?.length > 0 && (
        <section className="section">
          <div className="container-x">
            <h2 className="h-section">Leadership</h2>
            <div className="mt-6 grid gap-6 sm:mt-10 sm:grid-cols-2 sm:gap-8 lg:grid-cols-3">
              {s.leadership.map((l) => (
                <article key={l.name} className="flex gap-4 sm:gap-5">
                  <div className="h-20 w-20 shrink-0 sm:h-24 sm:w-24 overflow-hidden rounded-2xl" style={{ containerType: 'inline-size' }}>
                    <Img src={l.photo} alt={l.name} width={240} sizes="96px" face fallbackName={l.name} className="h-full w-full object-top" />
                  </div>
                  <div>
                    <h3 className="text-xl">{l.name}</h3>
                    <p className="text-sm font-semibold text-marigold-deep">{l.role}</p>
                    <p className="mt-2 text-[0.95rem] text-muted">{l.bio}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {s.infrastructure?.length > 0 && (
        <section className="section bg-mist">
          <div className="container-x">
            <h2 className="h-section">Infrastructure</h2>
            <div className="swipe-row mt-6 sm:mx-0 sm:mt-10 sm:grid sm:grid-cols-2 sm:gap-6 sm:overflow-visible sm:px-0 lg:grid-cols-4">
              {s.infrastructure.map((i) => (
                <article key={i.title} className="w-[78%] max-w-[18rem] overflow-hidden rounded-[var(--radius-panel)] bg-white sm:w-auto sm:max-w-none">
                  <Img src={i.image} alt={i.title} width={600} className="aspect-[4/3] w-full" label={i.title} />
                  <div className="p-4 sm:p-5">
                    <h3 className="text-lg sm:text-xl">{i.title}</h3>
                    <p className="mt-2 text-[0.95rem] text-muted">{i.text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      )}

      {s.awards?.length > 0 && (
        <section className="section">
          <div className="container-x grid gap-10 lg:grid-cols-[0.8fr_1.2fr]">
            <h2 className="h-section">Certifications and awards</h2>
            <ul className="divide-y divide-line border-y border-line">
              {s.awards.map((aw) => (
                <li key={aw.title} className="flex items-start gap-4 py-5">
                  <Award className="mt-1 h-6 w-6 shrink-0 text-marigold-deep" />
                  <div className="flex-1">
                    <p className="font-semibold text-navy-900">{aw.title}</p>
                    <p className="text-sm text-muted">{aw.issuer}</p>
                  </div>
                  <span className="font-display text-xl text-navy-300">{aw.year}</span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}

      {missing.length > 0 && (
        <AdminHint
          className="mb-12"
          text={`The ${missing.join(missing.length > 2 ? ', ' : ' and ').replace(/, (?=[^,]*$)/, ' and ')} ${missing.length > 1 ? 'sections are' : 'section is'} hidden until you fill ${missing.length > 1 ? 'them' : 'it'} in under Settings.`}
          to="/admin/settings"
          label="Open settings"
        />
      )}

      <section className="border-t border-line bg-mist py-14">
        <div className="container-x flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <h2 className="font-display text-3xl font-semibold">Talk to a specialist this week.</h2>
          <div className="flex gap-3">
            <Link to="/appointment" className="btn-book">
              {t('cta.book')}
            </Link>
            <Link to="/doctors" className="btn-ghost">
              See doctors and timings
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
