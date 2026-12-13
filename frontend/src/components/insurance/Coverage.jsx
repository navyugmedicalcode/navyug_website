import { useId, useMemo, useState } from 'react';
import { BadgeCheck, CircleHelp, ReceiptIndianRupee, Search, X } from 'lucide-react';
import Img from '../ui/Img.jsx';
import { telHref } from '../../lib/format.js';

export const TYPE_LABEL = { insurance: 'Insurance company', tpa: 'TPA', government: 'Government scheme', accreditation: 'Accreditation' };

const norm = (s = '') => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const FILLER = new Set(['and', 'the', 'of', 'general', 'insurance', 'health', 'company', 'limited', 'ltd', 'tpa', 'services', 'co']);

/** Two-letter mark for a name with no logo: "HDFC ERGO General Insurance" → HE, "CGHS" → CGHS. */
export function markFor(name = '') {
  const acronym = /\(([A-Z]{2,5})\)/.exec(name);
  if (acronym) return acronym[1];
  const words = name.replace(/[()]/g, ' ').split(/[\s-]+/).filter(Boolean);
  if (words.length === 1 && words[0].length <= 5) return words[0].toUpperCase();
  const strong = words.filter((w) => !FILLER.has(w.toLowerCase()));
  if (strong[0] && /^[A-Z]{2,4}$/.test(strong[0])) return strong[0];
  const pick = strong.length >= 2 ? strong : words;
  return pick.slice(0, 2).map((w) => w[0]).join('').toUpperCase();
}

const MARK_TONE = {
  insurance: 'bg-navy-50 text-navy-700',
  tpa: 'bg-white text-navy-700 ring-1 ring-inset ring-line',
  government: 'bg-marigold-soft text-marigold-deep',
};

/** Logo if uploaded, otherwise a quiet lettermark. */
export function PartnerMark({ partner, size = 'md' }) {
  const box = size === 'sm' ? 'h-9 w-9 text-[0.7rem]' : 'h-11 w-11 text-xs';
  if (partner.logo)
    return (
      <span className={`grid shrink-0 place-items-center overflow-hidden rounded-lg bg-white ring-1 ring-inset ring-line ${box}`}>
        <Img src={partner.logo} alt={`${partner.name} logo`} width={120} className="h-full w-full !object-contain p-1" />
      </span>
    );
  return <span className={`grid shrink-0 place-items-center rounded-lg font-semibold tracking-wide ${box} ${MARK_TONE[partner.type] || MARK_TONE.insurance}`}>{markFor(partner.name)}</span>;
}

function Answer({ p }) {
  const cashless = p.cashless !== false;
  return (
    <li className="flex items-start gap-3 py-3">
      <PartnerMark partner={p} size="sm" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug text-navy-900">{p.name}</p>
        <p className="text-sm text-muted">{TYPE_LABEL[p.type]}</p>
      </div>
      {cashless ? (
        <span className="chip shrink-0 bg-leaf-soft text-leaf">
          <BadgeCheck className="h-3.5 w-3.5" /> Cashless
        </span>
      ) : (
        <span className="chip shrink-0 bg-marigold-soft text-marigold-deep">
          <ReceiptIndianRupee className="h-3.5 w-3.5" /> Reimbursement
        </span>
      )}
    </li>
  );
}

/**
 * "Is my insurance accepted here?" — the one question every patient asks the
 * insurance desk, answered as they type.
 */
export function CoverageChecker({ items, phone, tone = 'light', suggestions = 5 }) {
  const [query, setQuery] = useState('');
  const id = useId();
  const list = useMemo(
    () => items.filter((p) => p.type !== 'accreditation').sort((a, b) => (a.order || 0) - (b.order || 0) || a.name.localeCompare(b.name)),
    [items]
  );
  const q = norm(query);
  const matches = q.length < 2 ? [] : list.filter((p) => norm(p.name).includes(q) || norm(p.description).includes(q));
  const popular = useMemo(() => {
    const pick = (type, n) => list.filter((p) => p.type === type).slice(0, n);
    return [...pick('insurance', suggestions - 2), ...pick('government', 2)];
  }, [list, suggestions]);
  const dark = tone === 'dark';

  return (
    <div>
      <label htmlFor={id} className="sr-only">
        Insurance company, TPA or government scheme
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-5 top-1/2 h-6 w-6 -translate-y-1/2 text-navy-400" aria-hidden="true" />
        <input
          id={id}
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Insurer, TPA or scheme"
          autoComplete="off"
          className="h-16 w-full rounded-2xl border border-line bg-white pl-14 pr-14 font-display text-xl text-navy-900 shadow-[var(--shadow-lift)] placeholder:font-sans placeholder:text-lg placeholder:text-muted/70 focus:border-navy-500 focus:outline-none focus:ring-4 focus:ring-navy-100 sm:text-2xl [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button type="button" onClick={() => setQuery('')} className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full text-muted hover:bg-mist hover:text-navy-900" aria-label="Clear search">
            <X className="h-5 w-5" />
          </button>
        )}
      </div>

      <div aria-live="polite" className="mt-3">
        {q.length < 2 ? (
          popular.length > 0 && (
            <div className={`flex flex-wrap items-center gap-2 text-sm ${dark ? 'text-white/70' : 'text-muted'}`}>
              <span>Try</span>
              {popular.map((p) => (
                <button
                  key={p._id}
                  type="button"
                  onClick={() => setQuery(p.name)}
                  className={`rounded-full px-3 py-1 font-medium transition-colors ${dark ? 'bg-white/10 text-white hover:bg-white/20' : 'border border-line bg-white text-navy-800 hover:border-navy-300'}`}
                >
                  {p.name.replace(/ (General |Health |and Allied )?Insurance( Company)?$/, '')}
                </button>
              ))}
            </div>
          )
        ) : matches.length ? (
          <div className="rounded-2xl border border-line bg-white px-5 py-2 text-left">
            <p className={`border-b border-line py-2 text-sm font-semibold ${matches.length === 1 && matches[0].cashless === false ? 'text-marigold-deep' : matches.length === 1 ? 'text-leaf' : 'text-navy-800'}`}>
              {matches.length > 1
                ? `${matches.length} matches. Pick the name printed on your card.`
                : matches[0].cashless === false
                  ? 'Accepted for reimbursement. You pay at discharge, then claim from your insurer.'
                  : 'Yes, cashless treatment is available.'}
            </p>
            <ul className="divide-y divide-line">
              {matches.slice(0, 6).map((p) => (
                <Answer key={p._id} p={p} />
              ))}
            </ul>
            {matches.length > 6 && <p className="pb-2 text-sm text-muted">Keep typing to narrow down {matches.length - 6} more.</p>}
          </div>
        ) : (
          <div className="flex gap-3 rounded-2xl border border-line bg-white p-5 text-left">
            <CircleHelp className="mt-0.5 h-5 w-5 shrink-0 text-marigold-deep" />
            <div>
              <p className="font-semibold text-navy-900">“{query.trim()}” is not on our list yet.</p>
              <p className="mt-1 text-sm text-muted">
                Your policy may still be handled by one of our TPAs. Check the TPA name on your health card, or ask the insurance desk before a planned admission.
              </p>
              {phone && (
                <a href={telHref(phone)} className="link mt-2 inline-block text-sm">
                  Call {phone}
                </a>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** A certificate seal: dotted rim, the hospital's sunrise rays, the body's name in the middle. */
export function AccreditationSeal({ partner, size = 'md' }) {
  const dim = size === 'sm' ? 'h-20 w-20' : 'h-28 w-28';
  const first = partner.name.split(/[\s:]/)[0];
  const label = first.length <= 6 ? first.toUpperCase() : markFor(partner.name);
  return (
    <span className={`relative grid shrink-0 place-items-center rounded-full bg-white ${dim}`}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 h-full w-full text-marigold" aria-hidden="true">
        <circle cx="50" cy="50" r="47" fill="none" stroke="currentColor" strokeWidth="1.5" />
        <circle cx="50" cy="50" r="42" fill="none" stroke="currentColor" strokeWidth="1" strokeDasharray="1 3.2" strokeLinecap="round" />
        {Array.from({ length: 24 }, (_, i) => {
          const a = (i * 15 * Math.PI) / 180;
          return <line key={i} x1={50 + 34 * Math.cos(a)} y1={50 + 34 * Math.sin(a)} x2={50 + 38 * Math.cos(a)} y2={50 + 38 * Math.sin(a)} stroke="currentColor" strokeWidth="1.2" className="text-navy-200" />;
        })}
      </svg>
      {partner.logo ? (
        <Img src={partner.logo} alt={`${partner.name} logo`} width={160} className="relative h-[58%] w-[58%] !object-contain" />
      ) : (
        <span className={`relative text-center font-display font-semibold leading-none text-navy-800 ${size === 'sm' ? 'text-base' : label.length > 4 ? 'text-xl' : 'text-2xl'}`}>{label}</span>
      )}
    </span>
  );
}

export function validityLine(p) {
  const bits = [];
  if (p.certificateNo) bits.push(`Certificate ${p.certificateNo}`);
  if (p.validTill) bits.push(`valid till ${new Date(p.validTill).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })}`);
  return bits.join(', ');
}
