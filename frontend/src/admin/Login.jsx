import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Lock } from 'lucide-react';
import { toast } from 'sonner';
import Seo from '../components/ui/Seo.jsx';
import { Spinner } from '../components/ui/States.jsx';
import { useAuth } from '../lib/auth.jsx';
import { isEmail } from '../lib/validate.js';

export default function Login() {
  const { login } = useAuth();
  const nav = useNavigate();
  const loc = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (!isEmail(email.trim())) return setError('Enter the email address your admin gave you.');
    if (!password) return setError('Enter your password.');
    setBusy(true);
    try {
      const u = await login(email.trim(), password);
      toast.success(`Welcome, ${u.name.split(' ')[0]}`);
      nav(loc.state?.from || '/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen bg-navy-900 lg:grid-cols-[1fr_32rem]">
      <Seo title="Staff login" noindex />
      <div className="relative hidden overflow-hidden lg:block">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_20%_30%,var(--color-navy-700),transparent_60%)]" />
        <div className="relative flex h-full flex-col justify-between p-12 text-white">
          <Link to="/" className="flex items-center gap-3">
            <img src="/logo-192.png" alt="" className="h-12 w-12" />
            <span className="font-display text-xl font-semibold">Navyug Medical Center</span>
          </Link>
          <div className="max-w-md">
            <h1 className="font-display text-4xl font-semibold leading-tight !text-white">Hospital admin and pharmacy inventory</h1>
            <p className="mt-4 text-lg text-white/70">Manage appointments, doctors and timings, website content, medicine stock, batches and reports in one place.</p>
          </div>
          <p className="text-sm text-white/50">For hospital staff only. Every action is logged.</p>
        </div>
      </div>
      <div className="flex items-center justify-center bg-white p-6 sm:p-12">
        <form onSubmit={submit} noValidate className="w-full max-w-sm">
          <Link to="/" className="mb-10 flex items-center gap-3 lg:hidden">
            <img src="/logo-192.png" alt="" className="h-11 w-11" />
            <span className="font-display text-lg font-semibold text-navy-900">Navyug Medical Center</span>
          </Link>
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-navy-50 text-navy-700">
            <Lock className="h-5 w-5" />
          </span>
          <h2 className="mt-5 font-display text-3xl font-semibold">Staff login</h2>
          <p className="mt-1 text-muted">Sign in with the email and password your admin gave you.</p>
          {error && (
            <p role="alert" className="mt-5 rounded-xl bg-alert-soft px-4 py-3 text-sm text-alert">
              {error}
            </p>
          )}
          <label className="field-label mt-6" htmlFor="email">
            Email
          </label>
          <input id="email" type="email" required maxLength={254} autoCapitalize="off" spellCheck={false} autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="input" />
          <label className="field-label mt-4" htmlFor="password">
            Password
          </label>
          <input id="password" type="password" required maxLength={128} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="input" />
          <button type="submit" disabled={busy} className="btn-primary mt-6 w-full">
            {busy && <Spinner className="h-4 w-4" />} Sign in
          </button>
          <p className="mt-6 text-sm text-muted">Forgot your password? Ask the hospital admin to set a new one from Staff accounts. After 5 wrong passwords the account is locked for 15 minutes.</p>
        </form>
      </div>
    </div>
  );
}
