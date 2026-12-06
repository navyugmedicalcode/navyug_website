import { useState } from 'react';
import { FileSpreadsheet, FileText, Eye } from 'lucide-react';
import { toast } from 'sonner';
import { Empty, ErrorState, TableSkeleton } from '../../components/ui/States.jsx';
import { useFetch } from '../../lib/useFetch.js';
import { download } from '../../lib/api.js';
import { PageTitle, Table, th, td } from '../components/ui.jsx';

const REPORTS = [
  { id: 'price-list', title: 'Medicine price list (FSDA)', text: 'Brand, generic, manufacturer, purchase price, sale price, MRP and stock of every active medicine. Print it for the counter.', range: false },
  { id: 'stock', title: 'Current stock', text: 'Every active medicine with stock, reorder level, value and status.', range: false },
  { id: 'expiry', title: 'Expiry', text: 'Batches that have expired or expire within the alert window.', range: false },
  { id: 'movement', title: 'Stock movements', text: 'All stock in and out entries with reason, reference and user.', range: true },
  { id: 'purchase', title: 'Purchases', text: 'Supplier invoices with subtotal, GST and total.', range: true },
];

export default function Reports() {
  const [range, setRange] = useState({ from: '', to: '' });
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState('');
  const params = (r) => (r.range ? Object.fromEntries(Object.entries(range).filter(([, v]) => v)) : {});
  const pv = useFetch(preview ? `/inventory/reports/${preview.id}` : null, { params: preview ? { format: 'json', ...params(preview) } : {}, cacheMs: 0 });

  const get = async (r, format) => {
    setBusy(r.id + format);
    try {
      await download(`/inventory/reports/${r.id}`, { format, ...params(r) }, `${r.id}-report.${format}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy('');
    }
  };

  return (
    <div>
      <PageTitle title="Reports" intro="Download inventory reports as Excel or PDF. Movement and purchase reports use the date range below." />
      <div className="mb-6 flex flex-wrap items-center gap-3 rounded-2xl border border-line bg-white p-4">
        <span className="text-sm font-semibold text-navy-900">Date range</span>
        <label className="flex items-center gap-2 text-sm text-muted">
          From <input type="date" value={range.from} onChange={(e) => setRange({ ...range, from: e.target.value })} className="input w-auto" />
        </label>
        <label className="flex items-center gap-2 text-sm text-muted">
          To <input type="date" value={range.to} onChange={(e) => setRange({ ...range, to: e.target.value })} className="input w-auto" />
        </label>
        {(range.from || range.to) && (
          <button type="button" onClick={() => setRange({ from: '', to: '' })} className="text-sm font-semibold text-navy-600 hover:underline">
            Clear
          </button>
        )}
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {REPORTS.map((r) => (
          <div key={r.id} className="flex flex-col rounded-2xl border border-line bg-white p-5">
            <h2 className="font-display text-xl">{r.title}</h2>
            <p className="mt-1 flex-1 text-sm text-muted">{r.text}</p>
            <div className="mt-4 flex flex-wrap gap-2">
              <button type="button" disabled={Boolean(busy)} onClick={() => get(r, 'xlsx')} className="btn-ghost btn-sm">
                <FileSpreadsheet className="h-4 w-4 text-leaf" /> {busy === `${r.id}xlsx` ? 'Preparing…' : 'Excel'}
              </button>
              <button type="button" disabled={Boolean(busy)} onClick={() => get(r, 'pdf')} className="btn-ghost btn-sm">
                <FileText className="h-4 w-4 text-alert" /> {busy === `${r.id}pdf` ? 'Preparing…' : 'PDF'}
              </button>
              <button type="button" onClick={() => setPreview(preview?.id === r.id ? null : r)} className="btn-ghost btn-sm">
                <Eye className="h-4 w-4" /> {preview?.id === r.id ? 'Hide preview' : 'Preview'}
              </button>
            </div>
          </div>
        ))}
      </div>
      {preview && (
        <section className="mt-8">
          <h2 className="mb-3 font-sans text-lg font-semibold text-navy-900">{pv.data?.title || preview.title}</h2>
          {pv.error && <ErrorState error={pv.error} onRetry={pv.reload} />}
          {pv.error ? null : pv.loading || !pv.data ? (
            <TableSkeleton rows={6} cols={5} />
          ) : pv.data.rows.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-line bg-white">
              <Empty title="No rows for this report" text="Nothing was recorded for the dates and options you picked. Try a wider date range." className="py-12" />
            </div>
          ) : (
            <>
              <p className="mb-2 text-sm text-muted">
                {pv.data.rows.length} rows{pv.data.rows.length > 100 ? ', showing the first 100' : ''}
              </p>
              <Table minWidth="60rem">
                <thead className="border-b border-line bg-mist/70">
                  <tr>
                    {pv.data.columns.map((c) => (
                      <th key={c} className={th}>
                        {c}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {pv.data.rows.slice(0, 100).map((row, i) => (
                    <tr key={i}>
                      {row.map((cell, j) => (
                        <td key={j} className={`${td} text-sm`}>
                          {cell ?? ''}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </Table>
            </>
          )}
        </section>
      )}
    </div>
  );
}
