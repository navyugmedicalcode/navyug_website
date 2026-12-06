import { useEffect, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { toast } from 'sonner';
import Modal from '../../components/ui/Modal.jsx';
import { Spinner } from '../../components/ui/States.jsx';
import { api } from '../../lib/api.js';
import { useFetch } from '../../lib/useFetch.js';
import { stockLineProblem } from '../../lib/validate.js';

/** Searchable medicine picker. */
export function MedicinePicker({ value, onChange, autoFocus }) {
  const [q, setQ] = useState(value ? `${value.name}${value.strength ? ` ${value.strength}` : ''}` : '');
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [finding, setFinding] = useState(false);
  const box = useRef(null);
  useEffect(() => {
    if (value) setQ(`${value.name}${value.strength ? ` ${value.strength}` : ''}`);
  }, [value]);
  useEffect(() => {
    if (!open) return undefined;
    const ctrl = new AbortController();
    setFinding(true);
    const id = setTimeout(() => {
      api('/inventory/medicines', { params: { q, limit: 15, all: 1 }, signal: ctrl.signal })
        .then((d) => setItems(d.items))
        .catch((e) => e.name !== 'AbortError' && setItems([]))
        .finally(() => !ctrl.signal.aborted && setFinding(false));
    }, 200);
    return () => {
      clearTimeout(id);
      ctrl.abort();
    };
  }, [q, open]);
  useEffect(() => {
    const close = (e) => !box.current?.contains(e.target) && setOpen(false);
    document.addEventListener('pointerdown', close);
    return () => document.removeEventListener('pointerdown', close);
  }, []);
  return (
    <div ref={box} className="relative">
      <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
      <input
        autoFocus={autoFocus}
        value={q}
        onChange={(e) => {
          setQ(e.target.value);
          setOpen(true);
          if (value) onChange(null);
        }}
        onFocus={() => setOpen(true)}
        placeholder="Type a medicine name"
        className="input pl-10"
        aria-label="Medicine"
      />
      {open && items.length > 0 && (
        <ul className="absolute inset-x-0 top-full z-30 mt-1 max-h-64 overflow-y-auto rounded-xl border border-line bg-white p-1 shadow-[var(--shadow-lift)]">
          {items.map((m) => (
            <li key={m._id}>
              <button
                type="button"
                onClick={() => {
                  onChange(m);
                  setOpen(false);
                }}
                className="flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left hover:bg-mist"
              >
                <span>
                  <span className="block font-semibold text-navy-900">
                    {m.name} <span className="font-normal text-muted">{m.strength}</span>
                  </span>
                  <span className="block text-xs text-muted">
                    {m.genericName} {m.form && `(${m.form})`}
                  </span>
                </span>
                <span className={`text-sm font-semibold tabular-nums ${m.totalStock <= m.reorderLevel ? 'text-alert' : 'text-leaf'}`}>{m.totalStock}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {open && items.length === 0 && (
        <p className="absolute inset-x-0 top-full z-30 mt-1 flex items-center gap-2 rounded-xl border border-line bg-white px-4 py-3 text-sm text-muted shadow-[var(--shadow-lift)]" role="status">
          {finding ? (
            <>
              <Spinner className="h-4 w-4" /> Searching…
            </>
          ) : q.trim() ? (
            <>No medicine matches “{q.trim()}”. Add it on the Medicines page first.</>
          ) : (
            <>No medicines yet. Add them on the Medicines page first.</>
          )}
        </p>
      )}
    </div>
  );
}

/** Stock in / stock out dialog. */
export function StockModal({ mode, medicine: initialMed, batch: initialBatch, open, onClose, onDone }) {
  const [med, setMed] = useState(initialMed || null);
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);
  const { data: meta } = useFetch('/inventory/meta', { cacheMs: 60_000 });
  const suppliers = useFetch('/inventory/suppliers', { params: { limit: 200 }, enabled: mode === 'in' });
  const batches = useFetch(med ? '/inventory/batches' : null, { params: { medicine: med?._id, inStock: 'true' }, cacheMs: 0 });

  useEffect(() => {
    if (open) {
      setMed(initialMed || null);
      setForm(mode === 'in' ? { reason: 'purchase' } : { reason: initialBatch ? 'expired' : 'issue', batch: initialBatch?._id || '' });
    }
  }, [open, initialMed, initialBatch, mode]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));
  const submit = async (e) => {
    e.preventDefault();
    if (!med) return toast.error('Choose a medicine.');
    const problem = mode === 'in' ? stockLineProblem(form) : Number(form.quantity) >= 1 ? '' : 'Quantity must be at least 1.';
    if (problem) return toast.error(problem);
    setSaving(true);
    try {
      const res = await api(`/inventory/stock-${mode}`, { method: 'POST', body: { ...form, medicine: med._id } });
      toast.success(`${mode === 'in' ? 'Stock added' : 'Stock issued'}. ${med.name} balance: ${res.balance}`);
      onDone?.();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const reasons = meta?.reasons?.[mode] || [];
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={mode === 'in' ? 'Stock in (receive medicine)' : 'Stock out (issue / sale / write-off)'}
      footer={
        <>
          <button type="button" onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button type="submit" form="stock-form" disabled={saving} className={mode === 'in' ? 'btn-primary' : 'btn-emergency'}>
            {saving && <Spinner className="h-4 w-4" />} {mode === 'in' ? 'Add stock' : 'Remove stock'}
          </button>
        </>
      }
    >
      <form id="stock-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label className="field-label">Medicine *</label>
          <MedicinePicker value={med} onChange={setMed} autoFocus={!initialMed} />
          {med && (
            <p className="mt-1 text-sm text-muted">
              Current stock: <strong className="text-navy-900">{med.totalStock}</strong> {med.unit}
            </p>
          )}
        </div>
        {mode === 'in' ? (
          <>
            <div>
              <label className="field-label">Batch number *</label>
              <input required maxLength={50} value={form.batchNo || ''} onChange={set('batchNo')} className="input" />
            </div>
            <div>
              <label className="field-label">Quantity *</label>
              <input required type="number" min="1" value={form.quantity || ''} onChange={set('quantity')} className="input" />
            </div>
            <div>
              <label className="field-label">Manufacture date</label>
              <input type="date" value={form.mfgDate || ''} onChange={set('mfgDate')} className="input" />
            </div>
            <div>
              <label className="field-label">Expiry date *</label>
              <input required type="date" value={form.expiryDate || ''} onChange={set('expiryDate')} className="input" />
            </div>
            <div>
              <label className="field-label">Purchase price (per unit)</label>
              <input type="number" step="0.01" min="0" value={form.purchasePrice ?? med?.purchasePrice ?? ''} onChange={set('purchasePrice')} className="input" />
            </div>
            <div>
              <label className="field-label">MRP (per unit)</label>
              <input type="number" step="0.01" min="0" value={form.mrp ?? med?.mrp ?? ''} onChange={set('mrp')} className="input" />
            </div>
            <div>
              <label className="field-label">Supplier</label>
              <select value={form.supplier || ''} onChange={set('supplier')} className="input">
                <option value="">— Select —</option>
                {(suppliers.data?.items || []).map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </select>
            </div>
          </>
        ) : (
          <>
            <div>
              <label className="field-label">Quantity *</label>
              <input required type="number" min="1" value={form.quantity || ''} onChange={set('quantity')} className="input" />
            </div>
            <div>
              <label className="field-label">Batch</label>
              <select value={form.batch || ''} onChange={set('batch')} className="input">
                <option value="">Auto — earliest expiry first</option>
                {(batches.data?.items || []).map((b) => (
                  <option key={b._id} value={b._id}>
                    {b.batchNo} ({b.quantity} left, exp {new Date(b.expiryDate).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' })})
                  </option>
                ))}
              </select>
            </div>
          </>
        )}
        <div>
          <label className="field-label">Reason</label>
          <select value={form.reason || ''} onChange={set('reason')} className="input capitalize">
            {reasons.map((r) => (
              <option key={r} value={r}>
                {r.replace(/-/g, ' ')}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label">Reference</label>
          <input maxLength={200} value={form.reference || ''} onChange={set('reference')} placeholder={mode === 'in' ? 'Invoice no.' : 'Patient / ward / bill no.'} className="input" />
        </div>
        <div className="sm:col-span-2">
          <label className="field-label">Note</label>
          <input maxLength={500} value={form.note || ''} onChange={set('note')} className="input" />
        </div>
      </form>
    </Modal>
  );
}

export const daysLeft = (d) => Math.ceil((new Date(d) - Date.now()) / 864e5);
export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—');
