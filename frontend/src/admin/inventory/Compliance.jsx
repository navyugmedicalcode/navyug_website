import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ExternalLink, Printer, ShieldAlert } from 'lucide-react';
import { toast } from 'sonner';
import QRCode from 'qrcode';
import { Spinner } from '../../components/ui/States.jsx';
import { useFetch } from '../../lib/useFetch.js';
import { useSite } from '../../lib/site.jsx';
import { useAuth, ROLE } from '../../lib/auth.jsx';
import { api } from '../../lib/api.js';
import { niceDate } from '../../lib/format.js';

/**
 * Status of the FSDA UP disclosure (order of 1 Oct 2026) shown above the
 * medicine master: what is still missing, and the weekly "prices and stock
 * are up to date" confirmation.
 */
export function ComplianceBar() {
  const { can } = useAuth();
  const { data, reload } = useFetch('/inventory/compliance', { cacheMs: 0 });
  const [busy, setBusy] = useState(false);
  if (!data) return null;
  const ok = data.gaps.length === 0;
  const confirm = async () => {
    setBusy(true);
    try {
      await api('/inventory/compliance/reviewed', { method: 'POST' });
      toast.success('Marked as up to date. The website shows today’s date.');
      reload();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <section className={`mb-6 rounded-2xl border p-5 ${ok ? 'border-leaf/30 bg-leaf-soft/60' : 'border-marigold/40 bg-marigold-soft/60'}`} aria-label="FSDA disclosure status">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex min-w-0 gap-3">
          {ok ? <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-leaf" /> : <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-marigold-deep" />}
          <div className="min-w-0">
            <h2 className="font-sans text-base font-semibold text-navy-900">
              {ok ? 'Medicine disclosure is complete (FSDA UP order, 1 Oct 2026)' : 'Medicine disclosure needs attention (FSDA UP order, 1 Oct 2026)'}
            </h2>
            <p className="mt-1 text-sm text-ink/80">
              The website lists every active medicine with brand, generic name, manufacturer, purchase price, sale price and stock.{' '}
              {data.reviewedAt ? `Last confirmed up to date on ${niceDate(data.reviewedAt)}.` : 'Prices and stock have not been confirmed yet.'} Confirm at least once a week.
            </p>
            {!ok && (
              <ul className="mt-2 list-disc pl-5 text-sm text-ink">
                {data.gaps.map((g) => (
                  <li key={g}>{g}</li>
                ))}
              </ul>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {can(...ROLE.INVENTORY) && (
            <button type="button" onClick={confirm} disabled={busy} className="btn-primary btn-sm">
              {busy ? <Spinner className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />} Confirm prices and stock are up to date
            </button>
          )}
          <a href="/medicines" target="_blank" rel="noopener noreferrer" className="btn-ghost btn-sm">
            <ExternalLink className="h-4 w-4" /> View public list
          </a>
          <Link to="/admin/inventory/counter-notice" className="btn-ghost btn-sm">
            <Printer className="h-4 w-4" /> Counter QR notice
          </Link>
          {can(...ROLE.ADMIN) && (
            <Link to="/admin/settings?tab=pharmacy" className="btn-ghost btn-sm">
              Licence and pharmacist details
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}

/** A4 notice for the billing counter: website address and QR code to the medicine price list. */
export function CounterNotice() {
  const { settings } = useSite();
  const { data } = useFetch('/public/medicines', { params: { page: 1 }, cacheMs: 0 });
  const [qr, setQr] = useState('');
  const url = `${window.location.origin}/medicines`;
  useEffect(() => {
    QRCode.toString(url, { type: 'svg', margin: 1, errorCorrectionLevel: 'M', color: { dark: '#0f1a52', light: '#ffffff' } }).then(setQr);
  }, [url]);
  const p = data?.pharmacy;
  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div>
          <h1 className="font-display text-2xl font-semibold">Counter QR notice</h1>
          <p className="text-sm text-muted">Print this and put it up at the pharmacy billing counter, as the FSDA UP order requires.</p>
        </div>
        <button type="button" onClick={() => window.print()} className="btn-primary">
          <Printer className="h-4 w-4" /> Print
        </button>
      </div>
      <article className="counter-notice mx-auto max-w-[42rem] rounded-2xl border-2 border-navy-900 bg-white p-10 text-center print:max-w-none print:rounded-none print:border-0">
        <p className="text-lg font-semibold text-navy-900">{p?.name || `${settings.hospitalName} Pharmacy`}</p>
        <h2 className="mt-4 font-display text-4xl font-semibold leading-tight text-navy-950">Medicine prices and stock</h2>
        <p className="mx-auto mt-3 max-w-md text-lg text-ink">Scan to see the purchase price, sale price, MRP and stock of every medicine we sell.</p>
        <div className="mx-auto mt-8 w-64 [&_svg]:h-auto [&_svg]:w-full" role="img" aria-label={`QR code for ${url}`} dangerouslySetInnerHTML={{ __html: qr }} />
        <p className="mt-6 break-all font-semibold text-navy-900 text-xl">{url.replace(/^https?:\/\//, '')}</p>
        <dl className="mx-auto mt-8 max-w-md space-y-1 border-t border-line pt-6 text-left text-sm">
          {p?.licences?.length > 0 && (
            <div className="flex gap-2">
              <dt className="w-32 shrink-0 text-muted">Drug licence</dt>
              <dd className="font-semibold">{p.licences.map((l) => [l.form, l.number].filter(Boolean).join(' ')).join(', ')}</dd>
            </div>
          )}
          {p?.pharmacists?.length > 0 && (
            <div className="flex gap-2">
              <dt className="w-32 shrink-0 text-muted">Pharmacist</dt>
              <dd className="font-semibold">{p.pharmacists.map((x) => [x.name, x.registrationNo && `Reg. ${x.registrationNo}`].filter(Boolean).join(', ')).join('; ')}</dd>
            </div>
          )}
          {p?.licenceHolder && (
            <div className="flex gap-2">
              <dt className="w-32 shrink-0 text-muted">Licence holder</dt>
              <dd>{p.licenceHolder}</dd>
            </div>
          )}
        </dl>
        <p className="mt-6 text-xs text-muted">As per the order of the Commissioner, Food Safety and Drug Administration, Uttar Pradesh, dated 1 October 2026.</p>
      </article>
    </div>
  );
}
