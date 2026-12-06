import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Loading } from '../components/ui/States.jsx';
import { useAuth, ROLE } from '../lib/auth.jsx';
import AdminLayout from './AdminLayout.jsx';
import Login from './Login.jsx';
import Dashboard from './Dashboard.jsx';
import SettingsPage from './SettingsPage.jsx';
import Activity from './Activity.jsx';
import Account from './Account.jsx';
import ResourcePage from './components/ResourcePage.jsx';
import { RESOURCES } from './resources.jsx';
import Medicines from './inventory/Medicines.jsx';
import Stock from './inventory/Stock.jsx';
import Batches from './inventory/Batches.jsx';
import Suppliers from './inventory/Suppliers.jsx';
import Purchases from './inventory/Purchases.jsx';
import Reports from './inventory/Reports.jsx';
import { CounterNotice } from './inventory/Compliance.jsx';

function Guard({ roles, children }) {
  const { user, can } = useAuth();
  const loc = useLocation();
  if (!user) return <Navigate to="/admin/login" replace state={{ from: loc.pathname }} />;
  if (roles && !can(...roles))
    return (
      <div className="rounded-2xl border border-line bg-white p-10 text-center">
        <h1 className="font-display text-2xl">You don’t have access to this page</h1>
        <p className="mt-2 text-muted">Ask the hospital admin if you need it.</p>
      </div>
    );
  return children;
}

const CONTENT_PAGES = ['appointments', 'enquiries', 'doctors', 'departments', 'treatments', 'equipment', 'banners', 'testimonials', 'blog', 'announcements', 'gallery', 'partners', 'faqs'];

export default function AdminApp() {
  const { user, ready } = useAuth();
  if (!ready) return <Loading className="min-h-screen" />;
  return (
    <Routes>
      <Route path="login" element={user ? <Navigate to="/admin" replace /> : <Login />} />
      <Route
        element={
          <Guard>
            <AdminLayout />
          </Guard>
        }
      >
        <Route index element={<Dashboard />} />
        {CONTENT_PAGES.map((k) => (
          <Route
            key={k}
            path={k}
            element={
              <Guard roles={ROLE.CONTENT}>
                <ResourcePage key={k} config={RESOURCES[k]} />
              </Guard>
            }
          />
        ))}
        <Route path="inventory/medicines" element={<Medicines />} />
        <Route path="inventory/stock" element={<Stock />} />
        <Route path="inventory/batches" element={<Batches />} />
        <Route path="inventory/reports" element={<Reports />} />
        <Route path="inventory/counter-notice" element={<CounterNotice />} />
        <Route path="inventory/purchases" element={<Guard roles={ROLE.INVENTORY}><Purchases /></Guard>} />
        <Route path="inventory/suppliers" element={<Guard roles={ROLE.INVENTORY}><Suppliers /></Guard>} />
        <Route path="settings" element={<Guard roles={ROLE.ADMIN}><SettingsPage /></Guard>} />
        <Route path="users" element={<Guard roles={ROLE.ADMIN}><ResourcePage key="users" config={RESOURCES.users} /></Guard>} />
        <Route path="activity" element={<Guard roles={ROLE.ADMIN}><Activity /></Guard>} />
        <Route path="account" element={<Account />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>
    </Routes>
  );
}
