import { Suspense, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { ChevronDown, ChevronLeft, ChevronRight, Mail, Menu, Phone, Siren, X, CalendarDays, Megaphone, Search, Stethoscope, Home as HomeIcon, Info, Building2, Activity, Microscope, Pill, MapPin, Images, Newspaper, ShieldCheck, HelpCircle, Navigation, MessageSquareHeart } from 'lucide-react';
import { useSite } from '../../lib/site.jsx';
import { useT } from '../../lib/i18n.jsx';
import { useFetch } from '../../lib/useFetch.js';
import { safeHref, telHref, waHref } from '../../lib/format.js';
import { SocialIcon } from '../ui/Social.jsx';
import Footer from './Footer.jsx';
import { PageSkeleton } from '../ui/States.jsx';
import { ReleaseClock } from '../../lib/clock.js';
import { img } from '../../lib/img.js';
import logoSmall from '../../assets/logo-96.webp';
import { HeroSearch } from '../home/Hero.jsx';

function LangToggle({ dark }) {
  const { lang, setLang } = useT();
  return (
    <div role="group" aria-label="Language" className={`flex overflow-hidden rounded-full border text-xs font-semibold ${dark ? 'border-white/20' : 'border-line'}`}>
      {[
        ['en', 'EN'],
        ['hi', 'हिंदी'],
      ].map(([k, label]) => (
        <button
          key={k}
          type="button"
          onClick={() => setLang(k)}
          aria-pressed={lang === k}
          lang={k}
          // In English mode the Devanagari label uses the phone's own font, so English pages do not
          // download the site's 100 KB Devanagari font file just for this one word.
          className={`px-2.5 py-1 transition-colors ${k === 'hi' && lang !== 'hi' ? 'font-[system-ui,sans-serif]' : ''} ${lang === k ? (dark ? 'bg-white text-navy-900' : 'bg-navy-800 text-white') : dark ? 'text-white/70 hover:text-white' : 'text-navy-700 hover:bg-navy-50'}`}
        >
          {label}
        </button>
      ))}
    </div>
  );
}

function TopBar() {
  const { settings } = useSite();
  const { t } = useT();
  const c = settings.contact;
  return (
    <div className="bg-navy-950 text-[0.85rem] text-white/85">
      <div className="container-x flex h-9 items-center justify-between gap-3 sm:h-10 sm:gap-4">
        <div className="flex min-w-0 items-center gap-4">
          {c.emergency && (
            <a href={telHref(c.emergency)} className="flex min-w-0 items-center gap-2 whitespace-nowrap font-semibold text-white">
              <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-alert px-2 py-0.5 text-xs">
                <Siren className="h-3.5 w-3.5" aria-hidden="true" />
                <span className="sm:hidden">24×7</span>
                <span className="hidden sm:inline">{t('bar.emergency')}</span>
              </span>
              <span className="truncate tabular-nums">{c.emergency}</span>
            </a>
          )}
          {c.ambulance && (
            <a href={telHref(c.ambulance)} className="hidden items-center gap-1.5 whitespace-nowrap hover:text-white md:flex">
              {t('bar.ambulance')} <span className="font-semibold tabular-nums text-white">{c.ambulance}</span>
            </a>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-5">
          {settings.opdTimings?.[0] && (
            <span className="hidden items-center gap-1.5 xl:flex">
              <CalendarDays className="h-3.5 w-3.5 text-marigold" aria-hidden="true" />
              OPD {settings.opdTimings[0].label}: {settings.opdTimings[0].time}
            </span>
          )}
          {c.email && (
            <a href={`mailto:${c.email}`} className="hidden items-center gap-1.5 hover:text-white lg:flex">
              <Mail className="h-3.5 w-3.5" aria-hidden="true" />
              {c.email}
            </a>
          )}
          <LangToggle dark />
        </div>
      </div>
    </div>
  );
}

function useNav() {
  const { t } = useT();
  const { settings } = useSite();
  const primary = [
    { to: '/about', label: t('nav.about'), icon: Info },
    { to: '/departments', label: t('nav.departments'), icon: Building2 },
    { to: '/doctors', label: t('nav.doctors'), icon: Stethoscope },
    { to: '/treatments', label: t('nav.treatments'), icon: Activity },
    { to: '/equipment', label: t('nav.equipment'), icon: Microscope },
    { to: '/medicines', label: t('nav.medicines'), icon: Pill }, // always public (FSDA UP order)
    { to: '/contact', label: t('nav.contact'), icon: MapPin },
  ];
  const more = [
    { to: '/gallery', label: t('nav.gallery'), icon: Images },
    { to: '/blog', label: t('nav.blog'), icon: Newspaper },
    { to: '/insurance', label: t('nav.insurance'), icon: ShieldCheck },
    { to: '/feedback', label: t('nav.feedback'), icon: MessageSquareHeart },
    { to: '/faq', label: t('nav.faq'), icon: HelpCircle },
  ];
  return { primary, more };
}

function MoreMenu({ items, label }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const { pathname } = useLocation();
  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    const esc = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('pointerdown', close);
    document.addEventListener('keydown', esc);
    return () => {
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('keydown', esc);
    };
  }, []);
  const active = items.some((i) => pathname.startsWith(i.to));
  return (
    <div ref={ref} className="relative">
      <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)} className={`flex items-center gap-1 rounded-lg px-3 py-2 font-medium transition-colors hover:text-navy-600 ${active ? 'text-navy-900' : 'text-ink/80'}`}>
        {label} <ChevronDown className={`h-4 w-4 transition-transform ${open ? 'rotate-180' : ''}`} />
      </button>
      {open && (
        <div className="animate-fade absolute right-0 top-full z-50 mt-2 w-56 overflow-hidden rounded-2xl border border-line bg-white p-1.5 shadow-[var(--shadow-lift)]">
          {items.map((i) => (
            <NavLink key={i.to} to={i.to} className={({ isActive }) => `block rounded-xl px-3.5 py-2.5 text-[0.95rem] ${isActive ? 'bg-navy-50 font-semibold text-navy-900' : 'hover:bg-mist'}`}>
              {i.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  );
}

/** Locks page scroll while a drawer or sheet is open. */
function useScrollLock(on) {
  useEffect(() => {
    if (!on) return undefined;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [on]);
}

function useEscape(on, close) {
  useEffect(() => {
    if (!on) return undefined;
    const esc = (e) => e.key === 'Escape' && close();
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [on, close]);
}

/** Full-width search sheet for phones, opened from the header. */
function SearchSheet({ onClose }) {
  const { t } = useT();
  useScrollLock(true);
  useEscape(true, onClose);
  useEffect(() => {
    // Give the sheet a frame to mount, then bring up the keyboard.
    const id = setTimeout(() => document.getElementById('hero-search-sheet')?.focus(), 60);
    return () => clearTimeout(id);
  }, []);
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t('nav.search')}>
      <div className="animate-fade absolute inset-0 bg-navy-950/60" onClick={onClose} />
      <div className="animate-fade relative bg-navy-900 px-4 pb-5 pt-4 shadow-2xl">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-display text-xl font-semibold text-white">{t('nav.search')}</p>
          <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full text-white hover:bg-white/10" aria-label="Close search">
            <X className="h-5 w-5" />
          </button>
        </div>
        <HeroSearch inputId="hero-search-sheet" />
        <div className="mt-4 flex flex-wrap gap-2 text-sm">
          {[
            ['/doctors', t('nav.doctors')],
            ['/departments', t('nav.departments')],
            ['/treatments', t('nav.treatments')],
            ['/medicines', t('nav.medicines')],
          ].map(([to, label]) => (
            <Link key={to} to={to} onClick={onClose} className="rounded-full border border-white/20 px-3.5 py-1.5 font-medium text-white/85 hover:bg-white/10">
              {label}
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function MobileMenu({ onClose }) {
  const { settings } = useSite();
  const { t } = useT();
  const { primary, more } = useNav();
  const c = settings.contact;
  useScrollLock(true);
  useEscape(true, onClose);
  const tile = 'tap flex flex-col items-center justify-center gap-1.5 rounded-2xl px-2 py-3 text-center text-[0.8rem] font-semibold leading-tight';
  const row = ({ isActive }) => `tap flex items-center gap-3.5 rounded-xl px-3 py-2.5 text-[1.02rem] ${isActive ? 'bg-navy-50 font-semibold text-navy-900' : 'text-ink'}`;
  const Item = ({ i }) => (
    <NavLink to={i.to} end={i.to === '/'} className={row}>
      {({ isActive }) => (
        <>
          <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg ${isActive ? 'bg-navy-800 text-white' : 'bg-mist text-navy-700'}`}>
            <i.icon className="h-[1.1rem] w-[1.1rem]" aria-hidden="true" />
          </span>
          <span className="flex-1">{i.label}</span>
          <ChevronRight className="h-4 w-4 text-navy-200" aria-hidden="true" />
        </>
      )}
    </NavLink>
  );
  return (
    <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label={t('nav.menu')}>
      <div className="animate-fade absolute inset-0 bg-navy-950/55" onClick={onClose} />
      <div className="animate-drawer absolute inset-y-0 right-0 flex w-[min(24rem,92vw)] flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between gap-3 border-b border-line px-4 py-3">
          <Link to="/" onClick={onClose} className="flex items-center gap-2.5">
            <img src={settings.logo ? img(settings.logo, 96, { format: 'webp' }) : logoSmall} alt={`${settings.hospitalName} logo`} width="36" height="36" className="h-9 w-9" />
            <span className="font-display text-lg font-bold text-navy-800">Navyug</span>
          </Link>
          <div className="flex items-center gap-2">
            <LangToggle />
            <button type="button" onClick={onClose} className="grid h-10 w-10 place-items-center rounded-full bg-mist text-navy-900" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain">
          <div className="grid grid-cols-4 gap-2 p-4">
            <Link to="/appointment" onClick={onClose} className={`${tile} bg-marigold text-navy-950`}>
              <CalendarDays className="h-5 w-5" aria-hidden="true" />
              {t('cta.bookShort')}
            </Link>
            {c.phone && (
              <a href={telHref(c.phone)} className={`${tile} bg-navy-50 text-navy-800`}>
                <Phone className="h-5 w-5" aria-hidden="true" />
                {t('cta.callShort')}
              </a>
            )}
            {c.whatsapp && (
              <a href={waHref(c.whatsapp, 'Hello, I would like to know more about')} target="_blank" rel="noreferrer" className={`${tile} bg-leaf-soft text-leaf`}>
                <SocialIcon name="whatsapp" className="h-5 w-5" />
                {t('cta.whatsapp')}
              </a>
            )}
            {(c.emergency || c.ambulance) && (
              <a href={telHref(c.emergency || c.ambulance)} className={`${tile} bg-alert-soft text-alert`}>
                <Siren className="h-5 w-5" aria-hidden="true" />
                {t('cta.emergency')}
              </a>
            )}
          </div>

          <nav aria-label="Mobile" className="px-2 pb-4">
            <Item i={{ to: '/', label: t('nav.home'), icon: HomeIcon }} />
            {primary.map((i) => (
              <Item key={i.to} i={i} />
            ))}
            <p className="px-3 pb-1 pt-4 text-xs font-semibold uppercase tracking-[0.08em] text-muted">{t('nav.more')}</p>
            {more.map((i) => (
              <Item key={i.to} i={i} />
            ))}
          </nav>

          {(settings.opdTimings?.length > 0 || safeHref(c.mapLink)) && (
            <div className="mx-4 mb-4 rounded-2xl bg-mist p-4 text-sm">
              {(settings.opdTimings || []).slice(0, 3).map((o) => (
                <p key={o.label} className="py-1">
                  <span className="block font-semibold text-navy-900">{o.label}</span>
                  <span className="block text-muted">{o.time}</span>
                </p>
              ))}
              {safeHref(c.mapLink) && (
                <a href={safeHref(c.mapLink)} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 font-semibold text-navy-800">
                  <Navigation className="h-4 w-4" aria-hidden="true" /> {t('cta.directions')}
                </a>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function Header() {
  const { settings } = useSite();
  const { t } = useT();
  const { primary, more } = useNav();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { pathname } = useLocation();
  useEffect(() => {
    setOpen(false);
    setSearch(false);
  }, [pathname]);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const linkCls = ({ isActive }) => `relative rounded-lg px-3 py-2 font-medium transition-colors hover:text-navy-600 ${isActive ? 'text-navy-900 after:absolute after:inset-x-3 after:-bottom-[1.05rem] after:h-[3px] after:rounded-full after:bg-marigold' : 'text-ink/80'}`;
  const iconBtn = 'tap grid h-11 w-11 place-items-center rounded-xl border border-line text-navy-900 lg:hidden';

  return (
    <header className={`sticky top-0 z-40 border-b bg-white/95 backdrop-blur transition-shadow ${scrolled ? 'border-line shadow-[0_6px_20px_-12px_rgb(22_34_107/0.25)]' : 'border-transparent'}`}>
      <div className="container-x flex h-16 items-center justify-between gap-4 sm:h-[4.5rem] sm:gap-6">
        <Link to="/" className="flex min-w-0 shrink-0 items-center gap-2.5 sm:gap-3" aria-label={`${settings.hospitalName} home`}>
          <img src={settings.logo ? img(settings.logo, 96, { format: 'webp' }) : logoSmall} alt={`${settings.hospitalName} logo`} width="48" height="48" className="h-10 w-10 sm:h-12 sm:w-12" />
          <span className="leading-tight">
            <span className="block font-display text-[1.2rem] font-bold tracking-tight text-navy-800 sm:text-[1.35rem]">Navyug</span>
            <span className="block text-[0.68rem] font-semibold tracking-[0.08em] text-navy-500 sm:text-[0.72rem]">Medical Center</span>
          </span>
        </Link>

        <nav aria-label="Main" className="hidden items-center text-[0.95rem] lg:flex">
          {primary.map((i) => (
            <NavLink key={i.to} to={i.to} className={linkCls}>
              {i.label}
            </NavLink>
          ))}
          <MoreMenu items={more} label={t('nav.more')} />
        </nav>

        <div className="flex items-center gap-2">
          <Link to="/appointment" className="btn-book hidden sm:inline-flex">
            <CalendarDays className="h-4 w-4" aria-hidden="true" />
            {t('cta.book')}
          </Link>
          <button type="button" className={iconBtn} onClick={() => setSearch(true)} aria-label={t('nav.search')}>
            <Search className="h-5 w-5" />
          </button>
          <button type="button" className={`${iconBtn} border-navy-800 bg-navy-800 text-white`} onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open}>
            <Menu className="h-5 w-5" />
          </button>
        </div>
      </div>

      {/* Portalled: the header's backdrop blur would otherwise trap these fixed layers inside it. */}
      {open && createPortal(<MobileMenu onClose={() => setOpen(false)} />, document.body)}
      {search && createPortal(<SearchSheet onClose={() => setSearch(false)} />, document.body)}
    </header>
  );
}

function AnnouncementStrip() {
  const { data } = useFetch('/public/announcements', { cacheMs: 5 * 60_000 });
  const items = (data || []).filter((a) => a.showInTicker);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (items.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const id = setInterval(() => setI((x) => (x + 1) % items.length), 7000);
    return () => clearInterval(id);
  }, [items.length]);
  if (!items.length) return null;
  const a = items[i % items.length];
  const body = (
    <span key={a._id} className="animate-fade">
      {a.title}
    </span>
  );
  return (
    <div className="border-b border-marigold/30 bg-marigold-soft text-[0.85rem] text-navy-900 sm:text-[0.9rem]">
      <div className="container-x flex min-h-9 items-center gap-2.5 py-1 sm:min-h-10 sm:gap-3 sm:py-1.5">
        <Megaphone className="h-4 w-4 shrink-0 text-marigold-deep" aria-hidden="true" />
        <p className="line-clamp-2 min-w-0 flex-1 leading-snug sm:line-clamp-none" aria-live="polite">
          {safeHref(a.link) ? (
            safeHref(a.link).startsWith('/') ? (
              <Link to={a.link} className="hover:underline">
                {body}
              </Link>
            ) : (
              <a href={safeHref(a.link)} className="hover:underline" target="_blank" rel="noopener noreferrer">
                {body}
              </a>
            )
          ) : (
            body
          )}
        </p>
        {items.length > 1 && (
          <div className="flex shrink-0 items-center">
            <button type="button" aria-label="Previous announcement" onClick={() => setI((x) => (x - 1 + items.length) % items.length)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-marigold/20">
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="hidden text-xs tabular-nums text-navy-700 sm:inline">
              {(i % items.length) + 1}/{items.length}
            </span>
            <button type="button" aria-label="Next announcement" onClick={() => setI((x) => (x + 1) % items.length)} className="grid h-8 w-8 place-items-center rounded-full hover:bg-marigold/20">
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Always-reachable actions on phones: an app-style tab bar with booking raised in the middle. */
function MobileBar() {
  const { settings } = useSite();
  const { t } = useT();
  const c = settings.contact;
  const item = 'tap flex flex-1 flex-col items-center justify-center gap-1 pt-2 pb-1.5 text-[0.7rem] font-semibold leading-none';
  const tab = ({ isActive }) => `${item} ${isActive ? 'text-navy-900' : 'text-muted'}`;
  return (
    <nav aria-label="Quick actions" className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_24px_-14px_rgb(22_34_107/0.35)] backdrop-blur lg:hidden">
      <div className="mx-auto flex h-16 max-w-lg items-stretch">
        <NavLink to="/doctors" className={tab}>
          <Stethoscope className="h-[1.35rem] w-[1.35rem]" aria-hidden="true" /> {t('nav.doctors')}
        </NavLink>
        {c.phone && (
          <a href={telHref(c.phone)} className={`${item} text-navy-800`}>
            <Phone className="h-[1.35rem] w-[1.35rem]" aria-hidden="true" /> {t('cta.callShort')}
          </a>
        )}
        <div className="relative flex flex-1 justify-center">
          <Link to="/appointment" className="tap absolute -top-5 flex flex-col items-center gap-1 text-[0.7rem] font-bold leading-none text-navy-900" aria-label={t('cta.book')}>
            <span className="grid h-14 w-14 place-items-center rounded-full bg-marigold text-navy-950 shadow-[0_8px_20px_-6px_rgb(201_130_0/0.7)] ring-4 ring-white">
              <CalendarDays className="h-6 w-6" aria-hidden="true" />
            </span>
            {t('cta.bookShort')}
          </Link>
        </div>
        {c.whatsapp && (
          <a href={waHref(c.whatsapp, 'Hello, I would like to know more about')} target="_blank" rel="noreferrer" className={`${item} text-leaf`}>
            <SocialIcon name="whatsapp" className="h-[1.35rem] w-[1.35rem]" /> {t('cta.whatsapp')}
          </a>
        )}
        {(c.emergency || c.ambulance) && (
          <a href={telHref(c.emergency || c.ambulance)} className={`${item} text-alert`}>
            <Siren className="h-[1.35rem] w-[1.35rem]" aria-hidden="true" /> {t('cta.emergency')}
          </a>
        )}
      </div>
    </nav>
  );
}

export default function PublicLayout() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);
  const { settings } = useSite();
  return (
    <div className="flex min-h-screen flex-col pb-[calc(4rem+env(safe-area-inset-bottom))] lg:pb-0">
      {/* Proves ownership to Google Search Console (admin → Settings). React moves it into <head>. */}
      {settings.seo?.googleVerification && <meta name="google-site-verification" content={settings.seo.googleVerification} />}
      <a href="#main" className="sr-only z-[60] rounded-lg bg-navy-900 px-4 py-2 text-white focus:not-sr-only focus:fixed focus:left-3 focus:top-3">
        Skip to content
      </a>
      <TopBar />
      <Header />
      <AnnouncementStrip />
      <main id="main" className="flex-1">
        {/* Header and footer stay put; only the page area shimmers while its code loads. */}
        <Suspense fallback={<PageSkeleton />}>
          <Outlet />
          <ReleaseClock />
        </Suspense>
      </main>
      <Footer />
      <MobileBar />
    </div>
  );
}
