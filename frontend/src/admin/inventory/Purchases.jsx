import { useState } from 'react';
import { Eye, Plus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import Modal from '../../components/ui/Modal.jsx';
import { Empty, ErrorState, Spinner, TableSkeleton } from '../../components/ui/States.jsx';
import { useFetch } from '../../lib/useFetch.js';
import { useAuth, ROLE } from '../../lib/auth.jsx';
import { api } from '../../lib/api.js';
import { inr, istToday } from '../../lib/format.js';
import { PageTitle, Table, th, td } from '../components/ui.jsx';
import { MedicinePicker, fmtDate } from './shared.jsx';
import { stockLineProblem } from '../../lib/validate.js';

const blankLine = () => ({ key: Math.random().toString(36).slice(2), medicine: null, batchNo: '', expiryDate: '', quantity: '', purchasePrice: '', mrp: '', gst: '' });

function NewPurchase({ open, onClose, onDone }) {
  const suppliers = useFetch('/inventory/suppliers', { params: { limit: 200 } });
  const [head, setHead] = useState({ supplier: '', invoiceNo: '', invoiceDate: istToday(), note: '' });
  const [lines, setLines] = useState([blankLine()]);
  const [saving, setSaving] = useState(false);
  const upd = (i, patch) => setLines((ls) => ls.map((l, j) => (j === i ? { ...l, ...patch } : l)));
  const amount = (l) => (Number(l.quantity) || 0) * (Number(l.purchasePrice) || 0);
  const subtotal = lines.reduce((s, l) => s + amount(l), 0);
  const gst = lines.reduce((s, l) => s + (amount(l) * (Number(l.gst) || 0)) / 100, 0);

  const submit = async (e) => {
    e.preventDefault();
    const filled = lines.filter((l) => l.medicine);
    if (!head.invoiceNo.trim()) return toast.error('Enter the invoice number.');
    if (!filled.length) return toast.error('Add at least one medicine to the purchase.');
    if (head.invoiceDate > istToday()) return toast.error('Invoice date cannot be in the future.');
    for (const [i, l] of filled.entries()) {
      const problem = stockLineProblem(l, `Line ${i + 1}: `);
      if (problem) return toast.error(problem);
    }
    setSaving(true);
    try {
      const body = { ...head, items: lines.filter((l) => l.medicine).map(({ key, medicine, ...l }) => ({ ...l, medicine: medicine._id })) };
      const p = await api('/inventory/purchases', { method: 'POST', body });
      toast.success(`Purchase saved: ${p.items.length} items, ${inr(p.total)}. Stock updated.`);
      setHead({ supplier: '', invoiceNo: '', invoiceDate: istToday(), note: '' });
      setLines([blankLine()]);
      onDone();
      onClose();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title="New purchase invoice"
      footer={
        <>
          <span className="mr-auto self-center text-sm text-muted">
            Subtotal {inr(subtotal)} + GST {inr(gst)} = <strong className="text-navy-900">{inr(subtotal + gst)}</strong>
          </span>
          <button type="button" onClick={onClose} className="btn-ghost">
            Cancel
          </button>
          <button type="submit" form="purchase-form" disabled={saving} className="btn-primary">
            {saving && <Spinner className="h-4 w-4" />} Save and add stock
          </button>
        </>
      }
    >
      <form id="purchase-form" onSubmit={submit}>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="field-label">Supplier</label>
            <select value={head.supplier} onChange={(e) => setHead({ ...head, supplier: e.target.value })} className="input">
              <option value="">— Select —</option>
              {(suppliers.data?.items || []).map((s) => (
                <option key={s._id} value={s._id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="field-label">Invoice number *</label>
            <input required maxLength={60} value={head.invoiceNo} onChange={(e) => setHead({ ...head, invoiceNo: e.target.value })} className="input" />
          </div>
          <div>
            <label className="field-label">Invoice date</label>
            <input type="date" value={head.invoiceDate} onChange={(e) => setHead({ ...head, invoiceDate: e.target.value })} className="input" />
          </div>
        </div>

        <h3 className="mb-3 mt-6 font-sans text-sm font-semibold text-navy-900">Medicines on this invoice</h3>
        <div className="space-y-3">
          {lines.map((l, i) => (
            <div key={l.key} className="relative rounded-xl border border-line bg-mist/50 p-4 pr-12">
              <div className="grid gap-3 sm:grid-cols-6">
                <div className="sm:col-span-3">
                  <label className="mb-1 block text-xs font-semibold text-muted">Medicine</label>
                  <MedicinePicker value={l.medicine} onChange={(m) => upd(i, { medicine: m, purchasePrice: m?.purchasePrice ?? '', mrp: m?.mrp ?? '', gst: m?.gst ?? '' })} />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-muted">Batch</label>
                  <input required maxLength={50} value={l.batchNo} onChange={(e) => upd(i, { batchNo: e.target.value })} className="input" />
                </div>
                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-semibold text-muted">Expiry</label>
                  <input required type="date" value={l.expiryDate} onChange={(e) => upd(i, { expiryDate: e.target.value })} className="input" />
                </div>
                {[
                  ['quantity', 'Qty', '1'],
                  ['purchasePrice', 'Rate (₹)', '0.01'],
                  ['mrp', 'MRP (₹)', '0.01'],
                  ['gst', 'GST %', '0.01'],
                ].map(([k, label, step]) => (
                  <div key={k}>
                    <label className="mb-1 block text-xs font-semibold text-muted">{label}</label>
                    <input type="number" min="0" step={step} required={k === 'quantity'} value={l[k]} onChange={(e) => upd(i, { [k]: e.target.value })} className="input" />
                  </div>
                ))}
                <div className="flex items-end sm:col-span-2">
                  <p className="pb-2.5 text-sm text-muted">
                    Amount <strong className="tabular-nums text-navy-900">{inr(amount(l))}</strong>
                  </p>
                </div>
              </div>
              {lines.length > 1 && (
                <button type="button" onClick={() => setLines((ls) => ls.filter((_, j) => j !== i))} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-alert hover:bg-alert-soft" aria-label="Remove line">
                  <Trash2 className="h-4 w-4" />
                </button>
              )}
            </div>
          ))}
        </div>
        <button type="button" onClick={() => setLines((ls) => [...ls, blankLine()])} className="btn-ghost btn-sm mt-3">
          <Plus className="h-4 w-4" /> Add another medicine
        </button>
        <div className="mt-5">
          <label className="field-label">Note</label>
          <input maxLength={500} value={head.note} onChange={(e) => setHead({ ...head, note: e.target.value })} className="input" />
        </div>
      </form>
    </Modal>
  );
}

function ViewPurchase({ id, onClose }) {
  const { data: p, loading, error, reload } = useFetch(id ? `/inventory/purchases/${id}` : null);
  return (
    <Modal open={Boolean(id)} onClose={onClose} wide title={p ? `Invoice ${p.invoiceNo}` : 'Invoice'}>
      {error ? (
        <ErrorState error={error} onRetry={reload} className="py-8" />
      ) : loading || !p ? (
        <TableSkeleton rows={5} cols={5} />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">
            {p.supplierName || 'Supplier not set'}, {fmtDate(p.invoiceDate)}. Entered by {p.userName}.
          </p>
          <Table minWidth="40rem">
            <thead className="border-b border-line bg-mist/70">
              <tr>
                {['Medicine', 'Batch', 'Expiry', 'Qty', 'Rate', 'GST', 'Amount'].map((h) => (
                  <th key={h} className={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {p.items.map((it, i) => (
                <tr key={i}>
                  <td className={`${td} font-semibold`}>{it.medicineName}</td>
                  <td className={td}>{it.batchNo}</td>
                  <td className={td}>{fmtDate(it.expiryDate)}</td>
                  <td className={`${td} tabular-nums`}>{it.quantity}</td>
                  <td className={`${td} tabular-nums`}>{inr(it.purchasePrice)}</td>
                  <td className={`${td} tabular-nums`}>{it.gst}%</td>
                  <td className={`${td} tabular-nums`}>{inr(it.amount)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          <p className="mt-4 text-right">
            Subtotal {inr(p.subtotal)} + GST {inr(p.gstAmount)} = <strong className="text-lg text-navy-900">{inr(p.total)}</strong>
          </p>
          {p.note && <p className="mt-2 text-sm text-muted">Note: {p.note}</p>}
        </>
      )}
    </Modal>
  );
}

export default function Purchases() {
  const { can } = useAuth();
  const [adding, setAdding] = useState(false);
  const [view, setView] = useState(null);
  const { data, error, loading, reload } = useFetch('/inventory/purchases', { cacheMs: 0 });

  return (
    <div>
      <PageTitle
        title="Purchases"
        intro="Enter a supplier invoice once: every line becomes a stock-in with its batch and expiry."
        actions={
          can(...ROLE.INVENTORY) && (
            <button type="button" onClick={() => setAdding(true)} className="btn-primary">
              <Plus className="h-4 w-4" /> New purchase
            </button>
          )
        }
      />
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading && !data ? (
        <TableSkeleton cols={6} />
      ) : !data?.items.length ? (
        <div className="rounded-2xl border border-dashed border-line bg-white">
          <Empty
            title="No purchases yet"
            text="Record your first supplier invoice to add stock."
            action={can(...ROLE.INVENTORY) && (
              <button type="button" onClick={() => setAdding(true)} className="btn-primary">
                <Plus className="h-4 w-4" /> New purchase
              </button>
            )}
          />
        </div>
      ) : (
        <Table minWidth="48rem">
          <thead className="border-b border-line bg-mist/70">
            <tr>
              {['Date', 'Invoice', 'Supplier', 'Items', 'Total', ''].map((h) => (
                <th key={h} className={th}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-line">
            {data.items.map((p) => (
              <tr key={p._id}>
                <td className={`${td} whitespace-nowrap`}>{fmtDate(p.invoiceDate)}</td>
                <td className={`${td} font-semibold text-navy-900`}>{p.invoiceNo}</td>
                <td className={td}>{p.supplierName || '—'}</td>
                <td className={`${td} tabular-nums`}>{p.items.length}</td>
                <td className={`${td} tabular-nums font-semibold`}>{inr(p.total)}</td>
                <td className={`${td} text-right`}>
                  <button type="button" onClick={() => setView(p._id)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-navy-700 hover:bg-navy-50">
                    <Eye className="h-4 w-4" /> View
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}
      <NewPurchase open={adding} onClose={() => setAdding(false)} onDone={reload} />
      <ViewPurchase id={view} onClose={() => setView(null)} />
    </div>
  );
}
