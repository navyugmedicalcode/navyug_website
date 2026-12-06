import { useState } from 'react';
import { toast } from 'sonner';
import { Spinner } from '../components/ui/States.jsx';
import { useAuth } from '../lib/auth.jsx';
import { api, setToken } from '../lib/api.js';
import { passwordProblem, passwordScore, PASSWORD_MAX } from '../lib/validate.js';
import { PageTitle, Badge } from './components/ui.jsx';

const STRENGTH = [
  { label: 'Too weak', tone: 'bg-alert' },
  { label: 'Weak', tone: 'bg-alert' },
  { label: 'Fair', tone: 'bg-marigold' },
  { label: 'Good', tone: 'bg-leaf' },
  { label: 'Strong', tone: 'bg-leaf' },
];

export default function Account() {
  const { user } = useAuth();
  const [f, setF] = useState({ currentPassword: '', newPassword: '', confirm: '' });
  const [busy, setBusy] = useState(false);
  const [errors, setErrors] = useState({});
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const score = passwordScore(f.newPassword);
  const problem = f.newPassword ? passwordProblem(f.newPassword, { email: user.email }) : '';

  const submit = async (e) => {
    e.preventDefault();
    const errs = {};
    if (!f.currentPassword) errs.currentPassword = 'Enter your current password.';
    const p = passwordProblem(f.newPassword, { email: user.email });
    if (p) errs.newPassword = p;
    else if (f.newPassword === f.currentPassword) errs.newPassword = 'Choose a password different from the current one.';
    if (!errs.newPassword && f.newPassword !== f.confirm) errs.confirm = 'The two new passwords don’t match.';
    setErrors(errs);
    if (Object.keys(errs).length) return;
    setBusy(true);
    try {
      const res = await api('/auth/password', { method: 'PUT', body: { currentPassword: f.currentPassword, newPassword: f.newPassword } });
      // Changing the password signs out every other device; this one gets a fresh token.
      if (res?.token) setToken(res.token);
      toast.success('Password changed. Other devices have been signed out.');
      setF({ currentPassword: '', newPassword: '', confirm: '' });
    } catch (e2) {
      setErrors(e2.details || { form: e2.message });
    } finally {
      setBusy(false);
    }
  };

  const err = (k) =>
    errors[k] && (
      <p id={`${k}-err`} className="field-error">
        {errors[k]}
      </p>
    );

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
      <form onSubmit={submit} noValidate className="rounded-2xl border border-line bg-white p-6">
        <h2 className="font-sans text-lg font-semibold text-navy-900">Change password</h2>
        {errors.form && (
          <p role="alert" className="mt-4 rounded-xl bg-alert-soft px-4 py-3 text-sm text-alert">
            {errors.form}
          </p>
        )}
        <label className="field-label mt-5" htmlFor="cur">
          Current password
        </label>
        <input id="cur" type="password" required maxLength={128} autoComplete="current-password" value={f.currentPassword} onChange={set('currentPassword')} aria-invalid={Boolean(errors.currentPassword) || undefined} aria-describedby={errors.currentPassword ? 'currentPassword-err' : undefined} className={`input ${errors.currentPassword ? 'input-error' : ''}`} />
        {err('currentPassword')}
        <label className="field-label mt-4" htmlFor="np">
          New password
        </label>
        <input id="np" type="password" required maxLength={PASSWORD_MAX} autoComplete="new-password" value={f.newPassword} onChange={set('newPassword')} aria-invalid={Boolean(errors.newPassword) || undefined} aria-describedby="np-help" className={`input ${errors.newPassword ? 'input-error' : ''}`} />
        {f.newPassword && (
          <div className="mt-2 flex items-center gap-3" aria-live="polite">
            <div className="flex flex-1 gap-1">
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={`h-1.5 flex-1 rounded-full ${i < Math.max(1, score) ? STRENGTH[problem ? 0 : score].tone : 'bg-navy-100'}`} />
              ))}
            </div>
            <span className="w-16 text-right text-xs font-semibold text-muted">{problem ? STRENGTH[0].label : STRENGTH[score].label}</span>
          </div>
        )}
        {err('newPassword') || (
          <p id="np-help" className="mt-1 text-xs text-muted">
            At least 8 characters with a letter and a number. Longer is stronger; a short sentence works well.
          </p>
        )}
        <label className="field-label mt-4" htmlFor="cp">
          Repeat new password
        </label>
        <input id="cp" type="password" required maxLength={PASSWORD_MAX} autoComplete="new-password" value={f.confirm} onChange={set('confirm')} aria-invalid={Boolean(errors.confirm) || undefined} aria-describedby={errors.confirm ? 'confirm-err' : undefined} className={`input ${errors.confirm ? 'input-error' : ''}`} />
        {err('confirm')}
        <button type="submit" disabled={busy} className="btn-primary mt-6">
          {busy && <Spinner className="h-4 w-4" />} Change password
        </button>
      </form>
    </div>
  );
}
