import { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Search } from 'lucide-react';
import { Empty, ErrorState, TableSkeleton } from '../../components/ui/States.jsx';
import { useFetch } from '../../lib/useFetch.js';
import { useAuth, ROLE } from '../../lib/auth.jsx';
import { PageTitle, Pagination, Table, th, td, Badge } from '../components/ui.jsx';
import { StockModal } from './shared.jsx';

export default function Stock() {
  const { can } = useAuth();
  const [modal, setModal] = useState(null);
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [f, setF] = useState({ type: '', from: '', to: '' });
  const [page, setPage] = useState(1);
  useEffect(() => {
    const id = setTimeout(() => {
      setTerm(q);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [q]);
  const { data, error, loading, reload } = useFetch('/inventory/movements', { params: { q: term, page, limit: 30, ...f }, cacheMs: 0 });
  const set = (k) => (e) => {
    setF((v) => ({ ...v, [k]: e.target.value }));
    setPage(1);
  };

  return (
    <div>
      <PageTitle
        title="Stock in / out"
        intro="Every stock change is recorded here with the batch, reason and who made it. Stock out uses the earliest-expiring batch first unless you choose one."
        actions={
          <>
            {can(...ROLE.INVENTORY) && (
              <button type="button" onClick={() => setModal('in')} className="btn-primary">
                <ArrowDownToLine className="h-4 w-4" /> Stock in
              </button>
            )}
            <button type="button" onClick={() => setModal('out')} className="btn-emergency">
              <ArrowUpFromLine className="h-4 w-4" /> Stock out
            </button>
          </>
        }
      />
      <div className="mb-4 flex flex-wrap gap-3">
        <label className="relative min-w-[16rem] flex-1">
          <span className="sr-only">Search</span>
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Medicine, batch or reference" className="input pl-10" />
        </label>
        <select aria-label="Type" value={f.type} onChange={set('type')} className="input w-auto">
          <option value="">In and out</option>
          <option value="in">Stock in</option>
          <option value="out">Stock out</option>
        </select>
        <label className="flex items-center gap-2 text-sm text-muted">
          From <input type="date" value={f.from} onChange={set('from')} className="input w-auto" />
        </label>
        <label className="flex items-center gap-2 text-sm text-muted">
          To <input type="date" value={f.to} onChange={set('to')} className="input w-auto" />
        </label>
      </div>
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading && !data ? (
        <TableSkeleton cols={6} />
      ) : !data?.items.length ? (
        <div className="rounded-2xl border border-dashed border-line bg-white">
          <Empty
            title={term || Object.values(f).some(Boolean) ? 'No movements match' : 'No stock movements yet'}
            filtered={Boolean(term || Object.values(f).some(Boolean))}
            text={term || Object.values(f).some(Boolean) ? 'Try a different search or filter.' : 'Every stock in and stock out will be listed here.'}
            action={!term && !Object.values(f).some(Boolean) && can(...ROLE.INVENTORY) && (
              <button type="button" onClick={() => setModal('in')} className="btn-primary">
                <ArrowDownToLine className="h-4 w-4" /> Add stock
              </button>
            )}
          />
        </div>
      ) : (
        <>
          <Table minWidth="60rem">
            <thead className="border-b border-line bg-mist/70">
              <tr>
                {['When', 'Medicine', 'Batch', 'Movement', 'Qty', 'Balance', 'Reference', 'By'].map((h) => (
                  <th key={h} className={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((m) => (
                <tr key={m._id}>
                  <td className={`${td} whitespace-nowrap text-sm`}>{new Date(m.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' })}</td>
                  <td className={`${td} font-semibold text-navy-900`}>{m.medicineName}</td>
                  <td className={`${td} text-sm`}>{m.batchNo}</td>
                  <td className={td}>
                    <Badge tone={m.type}>{`${m.type === 'in' ? 'In' : 'Out'}: ${m.reason?.replace(/-/g, ' ')}`}</Badge>
                  </td>
                  <td className={`${td} font-semibold tabular-nums ${m.type === 'in' ? 'text-leaf' : 'text-alert'}`}>
                    {m.type === 'in' ? '+' : '−'}
                    {m.quantity}
                  </td>
                  <td className={`${td} tabular-nums`}>{m.balanceAfter}</td>
                  <td className={`${td} text-sm`}>
                    {m.reference}
                    {m.note && <span className="block text-xs text-muted">{m.note}</span>}
                  </td>
                  <td className={`${td} text-sm text-muted`}>{m.userName}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
        </>
      )}
      <StockModal open={Boolean(modal)} mode={modal} onClose={() => setModal(null)} onDone={reload} />
    </div>
  );
}
