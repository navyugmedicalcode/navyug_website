import { Link, useLocation } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { useSiteOrigin } from '../../lib/ssr.js';

/**
 * "Home › Doctors › Dr. Naveen Kumar": where this page sits in the site, as links, plus the same
 * trail as structured data (BreadcrumbList), which Google can show in place of the URL in results.
 *
 * `items`: the pages between Home and this one, [{ label, to }]. `current`: this page's name.
 * `dark`: white text, for the navy page headers.
 */
export default function Breadcrumbs({ items = [], current, dark, className = '' }) {
  const origin = useSiteOrigin();
  const { pathname } = useLocation();
  const trail = [{ label: 'Home', to: '/' }, ...items];
  const ld = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [...trail, { label: current, to: pathname }].map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.label,
      item: `${origin}${c.to === '/' ? '/' : c.to.replace(/\/+$/, '')}`,
    })),
  };
  const link = dark ? 'text-white/70 hover:text-white' : 'text-navy-600 hover:text-navy-900';
  return (
    <nav aria-label="Breadcrumb" className={`text-[0.82rem] sm:text-sm ${className}`}>
      <ol className="flex min-w-0 flex-wrap items-center gap-x-1.5 gap-y-1">
        {trail.map((c) => (
          <li key={c.to} className="flex items-center gap-1.5">
            <Link to={c.to} className={`font-medium underline-offset-4 transition-colors hover:underline ${link}`}>
              {c.label}
            </Link>
            <ChevronRight className={`h-3.5 w-3.5 shrink-0 ${dark ? 'text-white/40' : 'text-navy-300'}`} aria-hidden="true" />
          </li>
        ))}
        <li aria-current="page" className={`min-w-0 max-w-full truncate font-semibold ${dark ? 'text-white' : 'text-navy-900'}`}>
          {current}
        </li>
      </ol>
      {origin && <script type="application/ld+json">{JSON.stringify(ld)}</script>}
    </nav>
  );
}
