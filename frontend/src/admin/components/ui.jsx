import { useState } from 'react';
import { ChevronLeft, ChevronRight, Trash2 } from 'lucide-react';

export function PageTitle({ title, intro, actions }) {
  return (
    <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="font-display text-3xl font-semibold text-navy-900">{title}</h1>
        {intro && <p className="mt-1 max-w-2xl text-[0.95rem] text-muted">{intro}</p>}
      </div>
      {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
    </div>
  );
}

const TONES = {
  pending: 'bg-marigold-soft text-marigold-deep',
  new: 'bg-marigold-soft text-marigold-deep',
  confirmed: 'bg-navy-50 text-navy-700',
  shortlisted: 'bg-navy-50 text-navy-700',
  read: 'bg-navy-50 text-navy-700',
  completed: 'bg-leaf-soft text-leaf',
  resolved: 'bg-leaf-soft text-leaf',
  hired: 'bg-leaf-soft text-leaf',
  cancelled: 'bg-mist text-muted',
  rejected: 'bg-mist text-muted',
  'no-show': 'bg-alert-soft text-alert',
  in: 'bg-leaf-soft text-leaf',
  out: 'bg-alert-soft text-alert',
  ok: 'bg-leaf-soft text-leaf',
  low: 'bg-marigold-soft text-marigold-deep',
  empty: 'bg-alert-soft text-alert',
  admin: 'bg-navy-800 text-white',
  pharmacist: 'bg-leaf-soft text-leaf',
  staff: 'bg-navy-50 text-navy-700',
};

export function Badge({ tone, children }) {
  return <span className={`chip capitalize ${TONES[tone] || 'bg-mist text-navy-700'}`}>{children ?? tone}</span>;
}

export function ConfirmDelete({ onConfirm, label = 'Delete', small }) {
  const [ask, setAsk] = useState(false);
  const [busy, setBusy] = useState(false);
  if (!ask)
    return (
      <button type="button" onClick={() => setAsk(true)} className={`inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-alert hover:bg-alert-soft ${small ? '' : ''}`} aria-label={label}>
        <Trash2 className="h-4 w-4" />
        {!small && label}
      </button>
    );
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <button
        type="button"
        disabled={busy}
        onClick={async () => {
          setBusy(true);
          try {
            await onConfirm();
          } finally {
            setBusy(false);
            setAsk(false);
          }
        }}
        className="rounded-lg bg-alert px-2.5 py-1.5 font-semibold text-white"
      >
        {busy ? 'Deleting…' : 'Yes, delete'}
      </button>
      <button type="button" onClick={() => setAsk(false)} className="rounded-lg px-2 py-1.5 font-semibold text-muted hover:bg-mist">
        Keep
      </button>
    </span>
  );
}

export function Pagination({ page, pages, total, onPage }) {
  if (!pages || pages <= 1) return total ? <p className="mt-4 text-sm text-muted">{total} records</p> : null;
  return (
    <div className="mt-4 flex items-center justify-between gap-4 text-sm text-muted">
      <span>{total} records</span>
      <div className="flex items-center gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-line disabled:opacity-40" aria-label="Previous page">
          <ChevronLeft className="h-4 w-4" />
        </button>
        <span>
          Page {page} of {pages}
        </span>
        <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className="grid h-9 w-9 place-items-center rounded-lg border border-line disabled:opacity-40" aria-label="Next page">
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function Table({ children, minWidth = '48rem' }) {
  return (
    <div className="overflow-x-auto rounded-2xl border border-line bg-white">
      <table className="w-full text-left text-[0.92rem]" style={{ minWidth }}>
        {children}
      </table>
    </div>
  );
}

export const th = 'px-4 py-3 text-xs font-semibold text-muted';
export const td = 'px-4 py-3 align-top';

export function StatTile({ label, value, tone = 'navy', icon: Icon, to, sub }) {
  const tones = {
    navy: 'text-navy-800 bg-navy-50',
    marigold: 'text-marigold-deep bg-marigold-soft',
    alert: 'text-alert bg-alert-soft',
    leaf: 'text-leaf bg-leaf-soft',
  };
  const Body = (
    <>
      <div className="flex items-center justify-between">
        <p className="text-sm font-medium text-muted">{label}</p>
        {Icon && (
          <span className={`grid h-9 w-9 place-items-center rounded-xl ${tones[tone]}`}>
            <Icon className="h-4.5 w-4.5" />
          </span>
        )}
      </div>
      <p className="mt-2 font-display text-3xl font-semibold tabular-nums text-navy-900">{value}</p>
      {sub && <p className="mt-0.5 text-xs text-muted">{sub}</p>}
    </>
  );
  return to ? (
    <a href={to} className="block rounded-2xl border border-line bg-white p-5 transition-colors hover:border-navy-300">
      {Body}
    </a>
  ) : (
    <div className="rounded-2xl border border-line bg-white p-5">{Body}</div>
  );
}
