import { Link } from 'react-router-dom';
import { CalendarCheck, Clock, Inbox, Stethoscope, Pill, PackageX, CalendarClock, IndianRupee, ArrowLeftRight, Plus, ReceiptText, ShieldAlert } from 'lucide-react';
import { DashboardSkeleton, ErrorState } from '../components/ui/States.jsx';
import { useFetch } from '../lib/useFetch.js';
import { useAuth, ROLE } from '../lib/auth.jsx';
import { inr, niceDate, time12 } from '../lib/format.js';
import { Badge, PageTitle, StatTile } from './components/ui.jsx';
import { daysLeft } from './inventory/shared.jsx';

function WeekChart({ days }) {
  const max = Math.max(1, ...days.map((d) => d.count));
  return (
    <div className="flex h-44 items-end gap-3" role="img" aria-label={`Appointments in the last 7 days: ${days.map((d) => `${niceDate(d.date, { weekday: 'short' })} ${d.count}`).join(', ')}`}>
      {days.map((d, i) => {
        const today = i === days.length - 1;
        return (
          <div key={d.date} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className="text-xs font-semibold tabular-nums text-navy-900">{d.count}</span>
            <div className={`w-full max-w-10 rounded-t-md ${today ? 'bg-marigold' : 'bg-navy-700'}`} style={{ height: `${Math.max(3, (d.count / max) * 100)}%` }} />
            <span className={`text-xs ${today ? 'font-semibold text-navy-900' : 'text-muted'}`}>{today ? 'Today' : niceDate(d.date, { weekday: 'short' })}</span>
          </div>
        );
      })}
    </div>
  );
}

function Panel({ title, action, children }) {
  return (
    <section className="rounded-2xl border border-line bg-white p-5">
      <div className="mb-4 flex items-center justify-between gap-3">
        <h2 className="font-sans text-base font-semibold text-navy-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export default function Dashboard() {
  const { user, can } = useAuth();
  const { data, error, loading, reload } = useFetch('/admin/dashboard', { cacheMs: 0 });
  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading && !data) return <DashboardSkeleton />;
  if (!data) return null;
  const c = data.counts;
  const content = can(...ROLE.CONTENT);
  const hour = Number(new Date().toLocaleString('en-IN', { hour: 'numeric', hour12: false, timeZone: 'Asia/Kolkata' }));
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';

  return (
    <div>
      <PageTitle
        title={`${greet}, ${user.name.split(' ')[0]}`}
        intro={niceDate(data.today, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        actions={
          <>
            {content && (
              <Link to="/admin/appointments" className="btn-ghost">
                <Plus className="h-4 w-4" /> Phone booking
              </Link>
            )}
            <Link to="/admin/inventory/stock" className="btn-ghost">
              <ArrowLeftRight className="h-4 w-4" /> Stock in / out
            </Link>
            {can(...ROLE.INVENTORY) && (
              <Link to="/admin/inventory/purchases" className="btn-primary">
                <ReceiptText className="h-4 w-4" /> New purchase
              </Link>
            )}
          </>
        }
      />

      {data.fsda?.gaps?.length > 0 && (
        <Link to="/admin/inventory/medicines" className="mb-6 flex items-start gap-3 rounded-2xl border border-marigold/40 bg-marigold-soft/60 p-4 hover:border-marigold">
          <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-marigold-deep" />
          <span className="min-w-0">
            <span className="block font-semibold text-navy-900">Medicine disclosure for the FSDA UP order is incomplete</span>
            <span className="block text-sm text-ink/80">Missing: {data.fsda.gaps.join(', ')}. Open the medicine master to fix it.</span>
          </span>
        </Link>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {content && (
          <>
            <StatTile label="Appointments today" value={c.apptToday} icon={CalendarCheck} />
            <StatTile label="Waiting for confirmation" value={c.apptPending} icon={Clock} tone={c.apptPending ? 'marigold' : 'navy'} sub="Pending requests" />
            <StatTile label="New enquiries" value={c.enquiriesNew} icon={Inbox} tone={c.enquiriesNew ? 'marigold' : 'navy'} />
            <StatTile label="Doctors on the website" value={c.doctors} icon={Stethoscope} sub={`${c.departments} departments`} />
          </>
        )}
        <StatTile label="Medicines" value={c.medicines} icon={Pill} sub="Active in medicine master" />
        <StatTile label="Low or out of stock" value={c.lowStockCount} icon={PackageX} tone={c.lowStockCount ? 'alert' : 'leaf'} />
        <StatTile label="Expiring soon" value={c.expiringCount} icon={CalendarClock} tone={c.expiringCount ? 'marigold' : 'leaf'} sub={`Next ${data.alertDays} days${c.expiredCount ? `, ${c.expiredCount} ${c.expiredCount === 1 ? 'batch' : 'batches'} already expired` : ''}`} />
        <StatTile label="Stock value (at cost)" value={inr(data.stockValue)} icon={IndianRupee} />
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        {content && (
          <Panel title="Recent appointment requests" action={<Link to="/admin/appointments" className="text-sm font-semibold text-navy-600 hover:underline">All appointments</Link>}>
            {data.recentAppointments.length === 0 ? (
              <p className="text-muted">No appointments yet.</p>
            ) : (
              <ul className="divide-y divide-line">
                {data.recentAppointments.map((a) => (
                  <li key={a._id} className="flex items-center justify-between gap-4 py-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-navy-900">{a.patientName}</p>
                      <p className="truncate text-sm text-muted">
                        {a.doctor?.name || a.department?.name || 'Any doctor'}, {niceDate(a.date, { day: 'numeric', month: 'short' })}
                        {a.slot ? ` at ${time12(a.slot)}` : ''}
                      </p>
                    </div>
                    <Badge tone={a.status} />
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        )}
        {content && (
          <Panel title="Appointments, last 7 days">
            <WeekChart days={data.appointmentsWeek} />
          </Panel>
        )}
        <Panel title="Needs reordering" action={<Link to="/admin/inventory/batches" className="text-sm font-semibold text-navy-600 hover:underline">All alerts</Link>}>
          {data.lowStock.length === 0 ? (
            <p className="text-muted">All medicines are above their reorder level.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.lowStock.map((m) => (
                <li key={m._id} className="flex items-center justify-between gap-4 py-2.5">
                  <span className="min-w-0 truncate">
                    <span className="font-semibold text-navy-900">{m.name}</span> <span className="text-sm text-muted">{m.strength}</span>
                  </span>
                  <span className={`shrink-0 text-sm font-semibold tabular-nums ${m.totalStock <= 0 ? 'text-alert' : 'text-marigold-deep'}`}>
                    {m.totalStock} / {m.reorderLevel}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title={`Expiring in the next ${data.alertDays} days`} action={<Link to="/admin/inventory/batches" className="text-sm font-semibold text-navy-600 hover:underline">Batches</Link>}>
          {data.expiring.length === 0 ? (
            <p className="text-muted">No batches expiring soon.</p>
          ) : (
            <ul className="divide-y divide-line">
              {data.expiring.map((b) => {
                const d = daysLeft(b.expiryDate);
                return (
                  <li key={b._id} className="flex items-center justify-between gap-4 py-2.5">
                    <span className="min-w-0 truncate">
                      <span className="font-semibold text-navy-900">{b.medicine?.name}</span> <span className="text-sm text-muted">batch {b.batchNo}, {b.quantity} left</span>
                    </span>
                    <Badge tone={d <= 30 ? 'empty' : 'low'}>{`${d} days`}</Badge>
                  </li>
                );
              })}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}
