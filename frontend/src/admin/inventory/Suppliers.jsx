import { useState } from 'react';
import { History } from 'lucide-react';
import ResourcePage from '../components/ResourcePage.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Empty, ErrorState, TableSkeleton } from '../../components/ui/States.jsx';
import { useFetch } from '../../lib/useFetch.js';
import { inr } from '../../lib/format.js';
import { RESOURCES } from '../resources.jsx';
import { Table, th, td } from '../components/ui.jsx';
import { fmtDate } from './shared.jsx';

function HistoryModal({ supplier, onClose }) {
  const { data, loading, error, reload } = useFetch(supplier ? `/inventory/suppliers/${supplier._id}/history` : null, { cacheMs: 0 });
  return (
    <Modal open={Boolean(supplier)} onClose={onClose} wide title={supplier ? `Purchase history: ${supplier.name}` : ''}>
      {error ? (
        <ErrorState error={error} onRetry={reload} className="py-8" />
      ) : loading || !data ? (
        <TableSkeleton rows={5} cols={4} />
      ) : data.purchases.length === 0 ? (
        <Empty title="No purchases from this supplier yet" text="Invoices you record against this supplier on the Purchases page will be listed here." className="py-10" />
      ) : (
        <>
          <p className="mb-4 text-sm text-muted">
            {data.purchases.length} invoices, total <strong className="text-navy-900">{inr(data.total)}</strong>
          </p>
          <Table minWidth="36rem">
            <thead className="border-b border-line bg-mist/70">
              <tr>
                {['Date', 'Invoice', 'Items', 'Total'].map((h) => (
                  <th key={h} className={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.purchases.map((p) => (
                <tr key={p._id}>
                  <td className={td}>{fmtDate(p.invoiceDate)}</td>
                  <td className={`${td} font-semibold`}>{p.invoiceNo}</td>
                  <td className={td}>
                    {p.items.length}
                    <span className="block text-xs text-muted">{p.items.slice(0, 3).map((i) => i.medicineName).join(', ')}{p.items.length > 3 ? '…' : ''}</span>
                  </td>
                  <td className={`${td} tabular-nums`}>{inr(p.total)}</td>
                </tr>
              ))}
            </tbody>
          </Table>
        </>
      )}
    </Modal>
  );
}

export default function Suppliers() {
  const [hist, setHist] = useState(null);
  const config = {
    ...RESOURCES.suppliers,
    rowActions: (s) => (
      <button type="button" onClick={() => setHist(s)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-navy-700 hover:bg-navy-50">
        <History className="h-4 w-4" /> History
      </button>
    ),
  };
  return (
    <>
      <ResourcePage config={config} />
      <HistoryModal supplier={hist} onClose={() => setHist(null)} />
    </>
  );
}
