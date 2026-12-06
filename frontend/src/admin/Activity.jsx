import { useState } from 'react';
import { Empty, ErrorState, TableSkeleton } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { PageTitle, Pagination, Table, th, td, Badge } from './components/ui.jsx';

const ACTION_TONE = { create: 'completed', update: 'confirmed', delete: 'no-show', 'stock-in': 'in', 'stock-out': 'out', purchase: 'in', login: 'staff', 'bulk-upload': 'confirmed' };

export default function Activity() {
  const [page, setPage] = useState(1);
  const [entity, setEntity] = useState('');
  const { data, error, loading, reload } = useFetch('/admin/activity', { params: { page, entity }, cacheMs: 0 });
  return (
    <div>
      <PageTitle title="Activity log" intro="Who changed what, and when. Entries cannot be edited or deleted." />
      <select aria-label="Filter by record type" value={entity} onChange={(e) => (setEntity(e.target.value), setPage(1))} className="input mb-4 w-auto">
        <option value="">All records</option>
        {['Appointment', 'Doctor', 'Department', 'Medicine', 'Batch', 'Purchase', 'Supplier', 'User', 'Settings', 'BlogPost', 'Enquiry'].map((e) => (
          <option key={e} value={e}>
            {e}
          </option>
        ))}
      </select>
      {error && <ErrorState error={error} onRetry={reload} />}
      {loading && !data ? (
        <TableSkeleton cols={4} />
      ) : !data?.items.length ? (
        <div className="rounded-2xl border border-dashed border-line bg-white">
          <Empty title="No activity yet" />
        </div>
      ) : (
        <>
          <Table minWidth="50rem">
            <thead className="border-b border-line bg-mist/70">
              <tr>
                {['When', 'Who', 'Action', 'Details'].map((h) => (
                  <th key={h} className={th}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {data.items.map((a) => (
                <tr key={a._id}>
                  <td className={`${td} whitespace-nowrap text-sm`}>{new Date(a.createdAt).toLocaleString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', hour: 'numeric', minute: '2-digit' })}</td>
                  <td className={`${td} text-sm`}>
                    <span className="font-semibold text-navy-900">{a.userName || 'System'}</span>
                    {a.role && <span className="block text-xs capitalize text-muted">{a.role}</span>}
                  </td>
                  <td className={td}>
                    <Badge tone={ACTION_TONE[a.action] || 'confirmed'}>{a.action}</Badge>
                    <span className="mt-1 block text-xs text-muted">{a.entity}</span>
                  </td>
                  <td className={`${td} text-sm`}>{a.summary}</td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
        </>
      )}
    </div>
  );
}
