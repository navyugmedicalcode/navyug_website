import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Empty, ErrorState, TableSkeleton } from '../../components/ui/States.jsx';
import { useFetch } from '../../lib/useFetch.js';
import { inr } from '../../lib/format.js';
import { PageTitle, Table, th, td, Badge } from '../components/ui.jsx';
import { StockModal, daysLeft, fmtDate } from './shared.jsx';

const TABS = [
  { id: 'alerts', label: 'Alerts' },
  { id: 'expiring', label: 'Expiring soon' },
  { id: 'expired', label: 'Expired' },
  { id: 'all', label: 'All batches in stock' },
];

function BatchTable({ items, onWriteOff }) {
  if (!items.length) return <Empty title="Nothing here" text="No batches match this view." className="py-10" />;
  return (
    <Table minWidth="54rem">
      <thead className="border-b border-line bg-mist/70">
        <tr>
          {['Medicine', 'Batch', 'Expiry', 'Qty', 'Value', 'Supplier', ''].map((h) => (
            <th key={h} className={th}>
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody className="divide-y divide-line">
        {items.map((b) => {
          const d = daysLeft(b.expiryDate);
          return (
            <tr key={b._id}>
              <td className={td}>
                <p className="font-semibold text-navy-900">
                  {b.medicine?.name} <span className="font-normal text-muted">{b.medicine?.strength}</span>
                </p>
              </td>
              <td className={`${td} text-sm`}>{b.batchNo}</td>
              <td className={td}>
                <span className="block text-sm">{fmtDate(b.expiryDate)}</span>
                {d < 0 ? <Badge tone="empty">Expired {-d} days ago</Badge> : d <= 30 ? <Badge tone="empty">{d} days left</Badge> : d <= 90 ? <Badge tone="low">{d} days left</Badge> : <span className="text-xs text-muted">{d} days left</span>}
              </td>
              <td className={`${td} tabular-nums`}>
                {b.quantity} <span className="text-xs text-muted">{b.medicine?.unit}</span>
              </td>
              <td className={`${td} text-sm tabular-nums`}>{inr(b.quantity * (b.purchasePrice || 0))}</td>
              <td className={`${td} text-sm text-muted`}>{b.supplier?.name || '—'}</td>
              <td className={`${td} text-right`}>
                {onWriteOff && (
                  <button type="button" onClick={() => onWriteOff(b)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-alert hover:bg-alert-soft">
                    <Trash2 className="h-4 w-4" /> Write off
                  </button>
                )}
              </td>
            </tr>
          );
        })}
      </tbody>
    </Table>
  );
}

export default function Batches() {
  const [tab, setTab] = useState('alerts');
  const [writeOff, setWriteOff] = useState(null);
  const alerts = useFetch('/inventory/alerts', { cacheMs: 0, enabled: tab === 'alerts' });
  const list = useFetch('/inventory/batches', { params: tab === 'all' ? { inStock: 'true' } : { status: tab }, cacheMs: 0, enabled: tab !== 'alerts' });
  const reload = () => (tab === 'alerts' ? alerts.reload() : list.reload());
  const onWriteOff = (b) => setWriteOff(b);
  const cur = tab === 'alerts' ? alerts : list;

  return (
    <div>
      <PageTitle title="Batches & expiry" intro="Track every batch by expiry date. Write off expired stock so it no longer counts as available." />
      <div className="mb-6 flex flex-wrap gap-2" role="tablist">
        {TABS.map((t) => (
          <button key={t.id} type="button" role="tab" aria-selected={tab === t.id} onClick={() => setTab(t.id)} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === t.id ? 'bg-navy-800 text-white' : 'bg-white text-navy-700 ring-1 ring-line hover:bg-navy-50'}`}>
            {t.label}
          </button>
        ))}
      </div>
      {cur.error && <ErrorState error={cur.error} onRetry={reload} />}
      {cur.loading && !cur.data ? (
        <TableSkeleton cols={6} />
      ) : tab === 'alerts' && alerts.data ? (
        <div className="space-y-10">
          <section>
            <h2 className="mb-3 flex items-center gap-2 font-sans text-lg font-semibold text-navy-900">
              Low stock <Badge tone="low">{alerts.data.lowStock.length}</Badge>
            </h2>
            {alerts.data.lowStock.length === 0 ? (
              <p className="text-muted">All medicines are above their reorder level.</p>
            ) : (
              <Table minWidth="36rem">
                <thead className="border-b border-line bg-mist/70">
                  <tr>
                    {['Medicine', 'In stock', 'Reorder level'].map((h) => (
                      <th key={h} className={th}>
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {alerts.data.lowStock.map((m) => (
                    <tr key={m._id}>
                      <td className={`${td} font-semibold text-navy-900`}>
                        {m.name} <span className="font-normal text-muted">{m.strength}</span>
                      </td>
                      <td className={`${td} font-semibold tabular-nums ${m.totalStock <= 0 ? 'text-alert' : 'text-marigold-deep'}`}>
                        {m.totalStock} {m.unit}
                      </td>
                      <td className={`${td} tabular-nums`}>{m.reorderLevel}</td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </section>
          <section>
            <h2 className="mb-3 flex items-center gap-2 font-sans text-lg font-semibold text-navy-900">
              Expired, still in stock <Badge tone="empty">{alerts.data.expired.length}</Badge>
            </h2>
            <BatchTable items={alerts.data.expired} onWriteOff={onWriteOff} />
          </section>
          <section>
            <h2 className="mb-3 flex items-center gap-2 font-sans text-lg font-semibold text-navy-900">
              Expiring in the next {alerts.data.days} days <Badge tone="low">{alerts.data.expiring.length}</Badge>
            </h2>
            <BatchTable items={alerts.data.expiring} />
          </section>
        </div>
      ) : (
        list.data && <BatchTable items={list.data.items} onWriteOff={tab === 'expired' ? onWriteOff : null} />
      )}
      <StockModal
        open={Boolean(writeOff)}
        mode="out"
        medicine={writeOff ? { ...writeOff.medicine, totalStock: writeOff.quantity } : null}
        batch={writeOff}
        onClose={() => setWriteOff(null)}
        onDone={reload}
      />
    </div>
  );
}
