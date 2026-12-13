import { Link } from 'react-router-dom';
import { ChevronDown, Mail, MapPin, Phone, Siren, Navigation } from 'lucide-react';
import { useSite, fullAddress } from '../../lib/site.jsx';
import { useT } from '../../lib/i18n.jsx';
import { safeHref, telHref } from '../../lib/format.js';
import { SocialLinks } from '../ui/Social.jsx';
import logoSmall from '../../assets/logo-96.webp';
import { Rays } from '../ui/PageHero.jsx';

/** A titled group: folds into a tap-to-open row on phones, plain heading and list from md up. */
function Group({ title, children, className = '' }) {
  return (
    <div className={className}>
      <details className="group border-b border-white/10 md:hidden">
        <summary className="flex cursor-pointer items-center justify-between py-4 font-semibold text-white">
          {title}
          <ChevronDown className="h-5 w-5 text-white/60 transition-transform group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="pb-5">{children}</div>
      </details>
      <div className="hidden md:block">
        <h2 className="font-sans text-base font-semibold text-white">{title}</h2>
        <div className="mt-4">{children}</div>
      </div>
    </div>
  );
}

export default function Footer() {
  const { settings } = useSite();
  const { t } = useT();
  const c = settings.contact;
  const quick = [
    ['/', t('nav.home')],
    ['/about', t('nav.about')],
    ['/departments', t('nav.departments')],
    ['/doctors', t('nav.doctors')],
    ['/treatments', t('nav.treatments')],
    ['/medicines', t('nav.medicines')],
    ['/appointment', t('nav.appointment')],
    ['/contact', t('nav.contact')],
  ];
  const more = [
    ['/equipment', t('nav.equipment')],
    ['/gallery', t('nav.gallery')],
    ['/blog', t('nav.blog')],
    ['/insurance', t('nav.insurance')],
    ['/feedback', t('nav.feedback')],
    ['/faq', t('nav.faq')],
  ];

  return (
    <footer className="relative overflow-hidden bg-navy-950 text-white/75">
      <Rays className="pointer-events-none absolute -bottom-40 -left-32 h-[36rem] w-[36rem] text-white/[0.04]" />
      <div className="container-x relative grid gap-y-0 py-10 md:grid-cols-2 md:gap-12 md:py-16 lg:grid-cols-12">
        <div className="pb-6 md:pb-0 lg:col-span-4">
          <Link to="/" className="flex items-center gap-3">
            <img src={logoSmall} alt={`${settings.hospitalName} logo`} width="56" height="56" className="h-14 w-14" />
            <span>
              <span className="block font-display text-2xl font-bold text-white">Navyug</span>
              <span className="block text-sm font-semibold tracking-[0.08em] text-white/70">Medical Center</span>
            </span>
          </Link>
          <p className="mt-4 max-w-sm text-[0.95rem] leading-relaxed sm:mt-5 sm:text-base">{settings.shortDescription}</p>
          <SocialLinks social={settings.social} className="mt-5 sm:mt-6" />
        </div>

        <div className="border-y border-white/10 py-6 md:border-0 md:py-0 lg:col-span-3">
          <h2 className="font-sans text-base font-semibold text-white">{t('footer.contact')}</h2>
          <ul className="mt-4 space-y-3.5 text-[0.95rem]">
            {fullAddress(c) && (
              <li className="flex gap-3">
                <MapPin className="mt-1 h-4 w-4 shrink-0 text-marigold" />
                <span>{fullAddress(c)}</span>
              </li>
            )}
            {c.phone && (
              <li className="flex gap-3">
                <Phone className="mt-1 h-4 w-4 shrink-0 text-marigold" />
                <span>
                  <a href={telHref(c.phone)} className="hover:text-white">
                    {c.phone}
                  </a>
                  {c.phoneAlt && (
                    <>
                      <br />
                      <a href={telHref(c.phoneAlt)} className="hover:text-white">
                        {c.phoneAlt}
                      </a>
                    </>
                  )}
                </span>
              </li>
            )}
            {c.emergency && (
              <li className="flex gap-3">
                <Siren className="mt-1 h-4 w-4 shrink-0 text-[#ff6b7f]" />
                <a href={telHref(c.emergency)} className="font-semibold text-white">
                  {t('bar.emergency')}: {c.emergency}
                </a>
              </li>
            )}
            {c.email && (
              <li className="flex gap-3">
                <Mail className="mt-1 h-4 w-4 shrink-0 text-marigold" />
                <a href={`mailto:${c.email}`} className="break-all hover:text-white">
                  {c.email}
                </a>
              </li>
            )}
            {safeHref(c.mapLink) && (
              <li className="flex gap-3">
                <Navigation className="mt-1 h-4 w-4 shrink-0 text-marigold" />
                <a href={safeHref(c.mapLink)} target="_blank" rel="noopener noreferrer" className="hover:text-white">
                  {t('cta.directions')}
                </a>
              </li>
            )}
          </ul>
        </div>

        <div className="md:grid md:grid-cols-2 md:gap-8 lg:col-span-3">
          <Group title={t('footer.quick')}>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-3 text-[0.95rem] md:block md:space-y-2.5">
              {quick.map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="hover:text-white">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </Group>
          <Group title={t('nav.more')}>
            <ul className="grid grid-cols-2 gap-x-4 gap-y-3 text-[0.95rem] md:block md:space-y-2.5">
              {more.map(([to, label]) => (
                <li key={to}>
                  <Link to={to} className="hover:text-white">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </Group>
        </div>

        <Group title={t('footer.opd')} className="lg:col-span-2">
          <dl className="space-y-3 text-[0.95rem]">
            {(settings.opdTimings || []).map((o) => (
              <div key={o.label}>
                <dt className="font-semibold text-white">{o.label}</dt>
                <dd>{o.time}</dd>
              </div>
            ))}
          </dl>
        </Group>
      </div>

      <div className="relative border-t border-white/10">
        <div className="container-x flex flex-col-reverse gap-4 py-6 text-sm sm:flex-row sm:items-center sm:justify-between">
          <p>
            © {new Date().getFullYear()} {(settings.legalName || settings.hospitalName).replace(/\.$/, '')}. All rights reserved.
          </p>
          <nav aria-label="Legal" className="flex flex-wrap gap-x-5 gap-y-2">
            <Link to="/privacy-policy" className="hover:text-white">
              Privacy policy
            </Link>
            <Link to="/terms" className="hover:text-white">
              Terms & conditions
            </Link>
            <Link to="/disclaimer" className="hover:text-white">
              Disclaimer
            </Link>
            <Link to="/admin" className="hover:text-white">
              Staff login
            </Link>
          </nav>
        </div>
        <p className="container-x pb-5 text-center text-xs text-white/40 sm:-mt-2">
          <a href="https://winntrix.com/" target="_blank" rel="noopener" className="transition-colors hover:text-white/80">
            Designed by Winntrix Pvt. Ltd.
          </a>
        </p>
      </div>
    </footer>
  );
}
