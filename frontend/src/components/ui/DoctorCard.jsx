import { Link } from 'react-router-dom';
import { CalendarClock, GraduationCap, Languages, UserRound } from 'lucide-react';
import Img from './Img.jsx';
import { DAYS } from '../../lib/format.js';
import { nextOpd, opdLine } from '../../lib/opd.js';
import { useT } from '../../lib/i18n.jsx';

const PILL = {
  in: 'bg-leaf text-white',
  today: 'bg-white text-navy-900',
  tomorrow: 'bg-white text-navy-900',
  later: 'bg-white text-navy-900',
  leave: 'bg-white text-alert',
  off: 'bg-white text-muted',
};

/**
 * Doctor card: portrait, when they are next in OPD, credentials, and two clear actions.
 * `row`: on phones, lay out as a list row (portrait left, details right) so a page of doctors scans quickly.
 */
export default function DoctorCard({ doctor, compact, row }) {
  const { t } = useT();
  const days = new Set((doctor.schedule || []).map((s) => s.day));
  const next = nextOpd(doctor);
  const line = opdLine(next);
  const profile = `/doctors/${doctor.slug}`;
  return (
    <article className={`group relative flex h-full overflow-hidden rounded-[var(--radius-panel)] border border-line bg-white ${row ? 'flex-row sm:flex-col' : 'flex-col'}`}>
      <Link to={profile} className={`relative block overflow-hidden bg-navy-50 ${row ? 'w-[6.75rem] shrink-0 sm:aspect-square sm:w-auto' : 'aspect-square'}`} style={{ containerType: 'inline-size' }} tabIndex={-1} aria-hidden="true">
        <Img
          src={doctor.photo}
          width={360}
          sizes={row ? '(max-width: 639px) 108px, (max-width: 1023px) 45vw, 340px' : '(max-width: 639px) 75vw, (max-width: 1023px) 45vw, 340px'}
          fallbackName={doctor.name} className={`h-full w-full object-top ${row ? 'absolute inset-0 sm:static' : ''}`} />
        {line && (
          <span className={`absolute bottom-3 left-3 right-3 ${row ? 'hidden sm:flex' : 'flex'} items-center gap-2 rounded-full px-3 py-1.5 text-[0.8rem] font-semibold shadow-[0_6px_18px_-6px_rgb(16_26_82/0.35)] ${PILL[next.state]}`}>
            {next.state === 'in' ? <span className="live-dot h-2 w-2 shrink-0 rounded-full bg-white text-white" /> : <CalendarClock className="h-4 w-4 shrink-0 text-navy-400" />}
            <span className="truncate">{line}</span>
          </span>
        )}
      </Link>
      <div className={`flex min-w-0 flex-1 flex-col ${row ? 'p-3.5 sm:p-5' : 'p-5'}`}>
        <p className={`font-semibold text-marigold-deep ${row ? 'truncate text-[0.8rem] sm:text-sm' : 'text-sm'}`}>{doctor.department?.name || doctor.specialisation}</p>
        <h3 className={`mt-1 leading-tight ${row ? 'text-[1.1rem] sm:text-xl' : 'text-xl'}`}>
          <Link to={profile} className="hover:text-navy-600">
            {doctor.name}
          </Link>
        </h3>
        <p className={`mt-1 text-muted ${row ? 'truncate text-sm sm:text-[0.95rem]' : 'text-[0.95rem]'}`}>{doctor.designation || doctor.specialisation}</p>
        {line && (
          <p className={row ? `mt-1.5 flex items-center gap-1.5 text-[0.8rem] font-semibold sm:sr-only ${next.state === 'in' ? 'text-leaf' : next.state === 'leave' ? 'text-alert' : 'text-navy-700'}` : 'sr-only'}>
            {row && (next.state === 'in' ? <span className="live-dot h-2 w-2 shrink-0 rounded-full bg-leaf text-leaf sm:hidden" /> : <CalendarClock className="h-3.5 w-3.5 shrink-0 sm:hidden" />)}
            <span className="truncate">{line}</span>
          </p>
        )}
        {!compact && (
          <ul className={`mt-4 space-y-2 border-t border-line pt-4 text-sm text-ink/80 ${row ? 'hidden sm:block' : ''}`}>
            {doctor.qualification && (
              <li className="flex gap-2.5">
                <GraduationCap className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
                <span>
                  {doctor.qualification}
                  {doctor.experience ? (
                    <span className="block text-muted">
                      {doctor.experience} {t('doctor.years')}
                    </span>
                  ) : null}
                </span>
              </li>
            )}
            {doctor.languages?.length > 0 && (
              <li className="flex gap-2.5">
                <Languages className="mt-0.5 h-4 w-4 shrink-0 text-navy-400" />
                <span>{doctor.languages.join(', ')}</span>
              </li>
            )}
          </ul>
        )}
        {days.size > 0 && (
          <div className={`flex gap-1 ${row ? 'mt-2.5 sm:mt-4' : 'mt-4'}`} role="img" aria-label={`OPD days: ${[1, 2, 3, 4, 5, 6, 0].filter((d) => days.has(d)).map((d) => DAYS[d]).join(', ')}`}>
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <span key={d} title={DAYS[d]} className={`grid flex-1 place-items-center rounded text-[0.65rem] font-semibold ${row ? 'h-5 sm:h-6' : 'h-6'} ${days.has(d) ? 'bg-navy-800 text-white' : 'bg-mist text-navy-200'}`}>
                {DAYS[d].slice(0, 2)}
              </span>
            ))}
          </div>
        )}
        <div className={`mt-auto flex gap-2 ${row ? 'pt-3 sm:pt-5' : 'pt-5'}`}>
          <Link to={`/appointment?doctor=${doctor._id}`} className="btn-book btn-sm flex-1 whitespace-nowrap">
            {t('cta.book')}
          </Link>
          <Link to={profile} className="btn-ghost btn-sm !px-3" aria-label={`${t('doctor.profile')}: ${doctor.name}`} title={t('doctor.profile')}>
            <UserRound className="h-4 w-4" />
          </Link>
        </div>
      </div>
    </article>
  );
}
