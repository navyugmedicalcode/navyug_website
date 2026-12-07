import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import {
  LayoutDashboard, CalendarCheck, Inbox, Stethoscope, Building2, HeartPulse, Microscope, Images, Quote, Newspaper, Megaphone,
  Camera, ShieldCheck, CircleHelp, Pill, ArrowLeftRight, CalendarClock, Truck, ReceiptText, FileBarChart, Settings, Users, History,
  LogOut, Menu, X, ExternalLink, KeyRound,
} from 'lucide-react';
import { useAuth, ROLE } from '../lib/auth.jsx';
import { useFetch } from '../lib/useFetch.js';
import { Badge } from './components/ui.jsx';

export const NAV = [
  { group: null, items: [{ to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true, roles: ROLE.ALL }] },
  {
    group: 'Patients',
    items: [
      { to: '/admin/appointments', label: 'Appointments', icon: CalendarCheck, roles: ROLE.CONTENT, count: 'apptPending' },
      { to: '/admin/enquiries', label: 'Enquiries', icon: Inbox, roles: ROLE.CONTENT, count: 'enquiriesNew' },
    ],
  },
  {
    group: 'Hospital',
    items: [
      { to: '/admin/doctors', label: 'Doctors & timings', icon: Stethoscope, roles: ROLE.CONTENT },
      { to: '/admin/departments', label: 'Departments', icon: Building2, roles: ROLE.CONTENT },
      { to: '/admin/treatments', label: 'Treatments', icon: HeartPulse, roles: ROLE.CONTENT },
      { to: '/admin/equipment', label: 'Equipment', icon: Microscope, roles: ROLE.CONTENT },
    ],
  },
  {
    group: 'Website',
    items: [
      { to: '/admin/banners', label: 'Banners', icon: Images, roles: ROLE.CONTENT },
      { to: '/admin/announcements', label: 'Announcements', icon: Megaphone, roles: ROLE.CONTENT },
      { to: '/admin/blog', label: 'Blog & news', icon: Newspaper, roles: ROLE.CONTENT },
      { to: '/admin/gallery', label: 'Gallery', icon: Camera, roles: ROLE.CONTENT },
      { to: '/admin/testimonials', label: 'Testimonials', icon: Quote, roles: ROLE.CONTENT, count: 'feedbackNew' },
      { to: '/admin/partners', label: 'Insurance & TPA', icon: ShieldCheck, roles: ROLE.CONTENT },
      { to: '/admin/faqs', label: 'FAQs', icon: CircleHelp, roles: ROLE.CONTENT },
    ],
  },
  {
    group: 'Pharmacy inventory',
    items: [
      { to: '/admin/inventory/medicines', label: 'Medicines', icon: Pill, roles: ROLE.ALL },
      { to: '/admin/inventory/stock', label: 'Stock in / out', icon: ArrowLeftRight, roles: ROLE.ALL },
      { to: '/admin/inventory/batches', label: 'Batches & expiry', icon: CalendarClock, roles: ROLE.ALL, count: 'inventoryAlerts' },
      { to: '/admin/inventory/purchases', label: 'Purchases', icon: ReceiptText, roles: ROLE.INVENTORY },
      { to: '/admin/inventory/suppliers', label: 'Suppliers', icon: Truck, roles: ROLE.INVENTORY },
      { to: '/admin/inventory/reports', label: 'Reports', icon: FileBarChart, roles: ROLE.ALL },
    ],
  },
  {
    group: 'Admin',
    items: [
      { to: '/admin/settings', label: 'Site settings', icon: Settings, roles: ROLE.ADMIN },
      { to: '/admin/users', label: 'Staff accounts', icon: Users, roles: ROLE.ADMIN },
      { to: '/admin/activity', label: 'Activity log', icon: History, roles: ROLE.ADMIN },
    ],
  },
];

function Sidebar({ onNavigate }) {
  const { user, can, logout } = useAuth();
  const { data } = useFetch('/admin/dashboard', { cacheMs: 30_000 });
  const counts = data ? { ...data.counts, inventoryAlerts: data.counts.lowStockCount + data.counts.expiredCount } : {};
  return (
    <div className="flex h-full flex-col">
      <Link to="/admin" onClick={onNavigate} className="flex items-center gap-3 px-5 py-5">
        <img src="/logo-192.png" alt="" className="h-10 w-10" />
        <span className="leading-tight">
          <span className="block font-display text-lg font-semibold text-white">Navyug</span>
          <span className="block text-xs text-white/60">Hospital admin</span>
        </span>
      </Link>
      <nav className="scrollbar-none flex-1 overflow-y-auto px-3 pb-4" aria-label="Admin">
        {NAV.map((g) => {
          const items = g.items.filter((i) => can(...i.roles));
          if (!items.length) return null;
          return (
            <div key={g.group || 'main'} className="mt-4 first:mt-0">
              {g.group && <p className="px-3 pb-1 text-xs font-semibold text-white/45">{g.group}</p>}
              {items.map((i) => (
                <NavLink
                  key={i.to}
                  to={i.to}
                  end={i.end}
                  onClick={onNavigate}
                  className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2 text-[0.92rem] font-medium transition-colors ${isActive ? 'bg-white text-navy-900' : 'text-white/80 hover:bg-white/10 hover:text-white'}`}
                >
                  <i.icon className="h-4.5 w-4.5 shrink-0" />
                  <span className="flex-1">{i.label}</span>
                  {i.count && counts[i.count] > 0 && <span className="rounded-full bg-marigold px-1.5 text-xs font-bold tabular-nums text-navy-950">{counts[i.count]}</span>}
                </NavLink>
              ))}
            </div>
          );
        })}
      </nav>
      <div className="border-t border-white/10 p-4">
        <div className="flex items-center justify-between gap-2">
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold text-white">{user?.name}</p>
            <Badge tone={user?.role} />
          </div>
          <button type="button" onClick={logout} className="grid h-9 w-9 shrink-0 place-items-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white" aria-label="Log out" title="Log out">
            <LogOut className="h-4.5 w-4.5" />
          </button>
        </div>
        <div className="mt-3 flex gap-3 text-xs">
          <Link to="/admin/account" onClick={onNavigate} className="inline-flex items-center gap-1 text-white/60 hover:text-white">
            <KeyRound className="h-3.5 w-3.5" /> Change password
          </Link>
          <a href="/" target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-white/60 hover:text-white">
            <ExternalLink className="h-3.5 w-3.5" /> View website
          </a>
        </div>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  useEffect(() => setOpen(false), [loc.pathname]);
  return (
    <div className="min-h-screen bg-mist">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-navy-900 lg:block">
        <Sidebar />
      </aside>
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-line bg-white px-4 py-3 lg:hidden">
        <Link to="/admin" className="flex items-center gap-2">
          <img src="/logo-192.png" alt="" className="h-9 w-9" />
          <span className="font-display font-semibold text-navy-900">Navyug admin</span>
        </Link>
        <button type="button" onClick={() => setOpen(true)} className="grid h-10 w-10 place-items-center rounded-lg hover:bg-mist" aria-label="Open menu">
          <Menu className="h-5 w-5" />
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-navy-950/50" onClick={() => setOpen(false)} />
          <aside className="animate-fade absolute inset-y-0 left-0 w-72 bg-navy-900">
            <button type="button" onClick={() => setOpen(false)} className="absolute right-3 top-5 grid h-9 w-9 place-items-center rounded-lg text-white/80 hover:bg-white/10" aria-label="Close menu">
              <X className="h-5 w-5" />
            </button>
            <Sidebar onNavigate={() => setOpen(false)} />
          </aside>
        </div>
      )}
      <main className="lg:pl-64">
        <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
