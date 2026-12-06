import { useState } from 'react';
import { toast } from 'sonner';
import { Spinner } from '../components/ui/States.jsx';
import { useAuth } from '../lib/auth.jsx';
import { api } from '../lib/api.js';
import { PageTitle, Badge } from './components/ui.jsx';

export default function Account() {
  const { user } = useAuth();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setErr('');
    if (f.newPassword.length < 8) return setErr('New password must be at least 8 characters.');
    if (f.newPassword !== f.confirm) return setErr('The two new passwords don’t match.');
    setBusy(true);
    try {
      await api('/auth/password', { method: 'PUT', body: { currentPassword: f.currentPassword, newPassword: f.newPassword } });
      toast.success('Password changed');
      setF({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-xl">
      <PageTitle title="Your account" />
      <div className="mb-6 rounded-2xl border border-line bg-white p-5">
        <p className="font-semibold text-navy-900">{user.name}</p>
        <p className="text-sm text-muted">{user.email}</p>
        <div className="mt-2">
          <Badge tone={user.role} />
        </div>
      </div>
      <form onSubmit={submit} className="rounded-2xl border border-line bg-white p-6">
        <h2 className="font-sans text-lg font-semibold text-navy-900">Change password</h2>
        {err && (
          <p role="alert" className="mt-4 rounded-xl bg-alert-soft px-4 py-3 text-sm text-alert">
            {err}
          </p>
        )}
        <label className="field-label mt-5" htmlFor="cur">
          Current password
        </label>
        <input id="cur" type="password" required autoComplete="current-password" value={f.currentPassword} onChange={set('currentPassword')} className="input" />
        <label className="field-label mt-4" htmlFor="np">
          New password
        </label>
        <input id="np" type="password" required autoComplete="new-password" value={f.newPassword} onChange={set('newPassword')} className="input" />
        <p className="mt-1 text-xs text-muted">At least 8 characters.</p>
        <label className="field-label mt-4" htmlFor="cp">
          Repeat new password
        </label>
        <input id="cp" type="password" required autoComplete="new-password" value={f.confirm} onChange={set('confirm')} className="input" />
        <button type="submit" disabled={busy} className="btn-primary mt-6">
          {busy && <Spinner className="h-4 w-4" />} Change password
        </button>
      </form>
    </div>
  );
}
