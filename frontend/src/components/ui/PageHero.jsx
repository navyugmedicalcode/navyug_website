import { useState } from 'react';
import { img, modernSources, srcSet } from '../../lib/img.js';
import Breadcrumbs from './Breadcrumbs.jsx';

const U = (id) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=1600&q=70`;

/** A photo of each page's subject. Pages pass a key; detail pages pass their own image URL. */
export const HERO_IMAGES = {
  about: U('1586773860418-d37222d8fce3'),
  contact: U('1586773860418-d37222d8fce3'),
  departments: U('1551076805-e1869033e561'),
  doctors: U('1532938911079-1b06ac7ceec7'),
  treatments: U('1516549655169-df83a0774514'),
  equipment: U('1581595219315-a187dd40c322'),
  medicines: U('1631549916768-4119b2e5f926'),
  gallery: U('1538108149393-fbbd81895907'),
  blog: U('1505751172876-fa1923c5c528'),
  faq: U('1584515933487-779824d29309'),
  insurance: U('1631815588090-d4bfec5b1ccb'),
  appointment: U('1584982751601-97dcc096659c'),
};

/**
 * Inner-page banner: the page's photograph under a navy wash that is solid where
 * the text sits and clears towards the right, with the title and intro in white.
 */
/**
 * `crumbs`: pages between Home and this one for the breadcrumb trail ([{ label, to }]); `crumb`: this
 * page's short name in the trail (defaults to the title).
 */
export default function PageHero({ title, intro, children, aside, compact, image, crumbs = [], crumb }) {
  const src = HERO_IMAGES[image] || image;
  const [broken, setBroken] = useState(false);
  const photo = src && !broken;
  return (
    <header className="relative isolate overflow-hidden bg-navy-950 text-white">
      {photo ? (
        <picture className="contents">
          {modernSources(src, [480, 640, 800, 1200, 1600, 2000], '(max-width: 767px) 60vw, 100vw', { eco: true })?.map((s) => (
            <source key={s.type} {...s} />
          ))}
        <img
          // Under the navy wash, phones (85% solid) get a smaller, more compressed copy.
          src={img(src, 1600, { eco: true })}
          srcSet={srcSet(src, [480, 640, 800, 1200, 1600, 2000], { eco: true })}
          sizes="(max-width: 767px) 60vw, 100vw"
          alt={title}
          fetchPriority="high"
          decoding="async"
          onError={() => setBroken(true)}
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        </picture>
      ) : (
        <Rays className="pointer-events-none absolute -bottom-24 -right-16 -z-20 h-[30rem] w-[30rem] text-white/[0.06]" />
      )}
      {photo && (
        <div
          aria-hidden="true"
          className="absolute inset-0 -z-10 bg-navy-950/85 md:bg-transparent md:bg-[linear-gradient(90deg,rgb(11_20_66)_0%,rgb(11_20_66/0.94)_34%,rgb(11_20_66/0.62)_64%,rgb(11_20_66/0.3)_100%)]"
        />
      )}
      <div className={`container-x relative ${compact ? 'py-7 sm:py-12' : 'py-9 sm:py-20'}`}>
        <div className="flex flex-col gap-6 sm:gap-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-3xl">
            <Breadcrumbs dark items={crumbs} current={crumb || title} className={compact ? 'mb-2 sm:mb-3' : 'mb-3 sm:mb-5'} />
            <h1 className={`h-section !text-white ${compact ? '' : 'sm:text-5xl'}`}>{title}</h1>
            {intro && <p className={`max-w-[60ch] text-[0.95rem] text-white/80 sm:text-lg ${compact ? 'mt-2' : 'mt-2 sm:mt-4'}`}>{intro}</p>}
            {children}
          </div>
          {aside}
        </div>
      </div>
    </header>
  );
}

/** The sunrise rays from the logo, used as a quiet background motif. */
export function Rays({ className = '' }) {
  const rays = Array.from({ length: 19 }, (_, i) => -90 + i * 10);
  return (
    <svg viewBox="-100 -100 200 200" className={className} aria-hidden="true">
      {rays.map((a) => (
        <line key={a} x1="0" y1="0" x2={95 * Math.cos(((a - 90) * Math.PI) / 180)} y2={95 * Math.sin(((a - 90) * Math.PI) / 180)} stroke="currentColor" strokeWidth={a % 20 === 0 ? 2.4 : 1.2} strokeLinecap="round" transform="translate(0 40)" />
      ))}
      <circle cx="0" cy="40" r="26" fill="none" stroke="currentColor" strokeWidth="2" />
    </svg>
  );
}
