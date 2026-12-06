import { useRef, useState } from 'react';
import { ImagePlus, Link2, Plus, Trash2, Upload, X, Copy } from 'lucide-react';
import { toast } from 'sonner';
import { api } from '../../lib/api.js';
import { useFetch } from '../../lib/useFetch.js';
import { img } from '../../lib/img.js';
import { DAYS_FULL } from '../../lib/format.js';
import { ICON_NAMES, DynIcon } from '../../lib/icons.jsx';
import { Spinner } from '../../components/ui/States.jsx';
import { isSafeUrl, maxLengthFor } from '../../lib/validate.js';

/* ---------- path helpers for nested fields like "contact.phone" ---------- */
export const getPath = (obj, path) => path.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
export function setPath(obj, path, value) {
  const keys = path.split('.');
  const out = Array.isArray(obj) ? [...obj] : { ...obj };
  let cur = out;
  keys.forEach((k, i) => {
    if (i === keys.length - 1) cur[k] = value;
    else {
      cur[k] = cur[k] && typeof cur[k] === 'object' ? (Array.isArray(cur[k]) ? [...cur[k]] : { ...cur[k] }) : {};
      cur = cur[k];
    }
  });
  return out;
}

const toDateInput = (v) => (v ? new Date(v).toISOString().slice(0, 10) : '');

/* ---------- Image: upload to Cloudinary or paste a URL ---------- */
export function ImageField({ value, onChange, folder = 'misc', accept = 'image/*' }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [urlMode, setUrlMode] = useState(false);
  const badUrl = Boolean(value) && !isSafeUrl(value, 'image');
  const upload = async (file) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) return toast.error('File is larger than 4 MB. Please compress it and try again.');
    if (!/^(image\/(jpeg|png|webp|gif|svg\+xml|avif)|video\/mp4|application\/pdf)$/.test(file.type))
      return toast.error('Choose a JPG, PNG, WebP, SVG, MP4 or PDF file.');
    const fd = new FormData();
    fd.append('file', file);
    setBusy(true);
    try {
      const res = await api('/admin/upload', { method: 'POST', body: fd, params: { folder } });
      onChange(res.url);
      toast.success('Uploaded');
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = '';
    }
  };
  return (
    <div className="flex items-start gap-4">
      <div className="grid h-24 w-24 shrink-0 place-items-center overflow-hidden rounded-xl border border-dashed border-navy-200 bg-mist">
        {value && !badUrl ? <img src={img(value, 200)} alt="" className="h-full w-full object-cover" /> : <ImagePlus className="h-6 w-6 text-navy-300" />}
      </div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => ref.current?.click()} disabled={busy} className="btn-ghost btn-sm">
            {busy ? <Spinner className="h-4 w-4" /> : <Upload className="h-4 w-4" />} Upload
          </button>
          <button type="button" onClick={() => setUrlMode((m) => !m)} className="btn-ghost btn-sm">
            <Link2 className="h-4 w-4" /> Use a link
          </button>
          {value && (
            <button type="button" onClick={() => onChange('')} className="btn-sm inline-flex items-center gap-1 rounded-lg px-2 font-semibold text-alert hover:bg-alert-soft">
              <X className="h-4 w-4" /> Remove
            </button>
          )}
        </div>
        {(urlMode || badUrl) && <input type="url" maxLength={2048} value={value || ''} onChange={(e) => onChange(e.target.value)} placeholder="https://…" className={`input ${badUrl ? 'input-error' : ''}`} aria-invalid={badUrl || undefined} />}
        <p className="text-xs text-muted">JPG, PNG or WebP up to 4 MB. Images are optimised automatically.</p>
        <input ref={ref} type="file" accept={accept} hidden onChange={(e) => upload(e.target.files?.[0])} />
      </div>
    </div>
  );
}

/* ---------- Doctor weekly OPD schedule ---------- */
export function ScheduleField({ value = [], onChange }) {
  const rows = value || [];
  const update = (i, k, v) => onChange(rows.map((r, j) => (j === i ? { ...r, [k]: k === 'day' ? Number(v) : v } : r)));
  const add = () => onChange([...rows, { day: 1, start: '10:00', end: '14:00', room: '' }]);
  const copyToWeek = () => {
    const first = rows[0];
    if (!first) return;
    const others = rows.filter((r) => r.start !== first.start || r.end !== first.end);
    const week = [1, 2, 3, 4, 5, 6].map((day) => ({ ...first, day }));
    onChange([...week, ...others.filter((o) => !week.some((w) => w.day === o.day && w.start === o.start))]);
  };
  return (
    <div className="space-y-2">
      {rows.length === 0 && <p className="text-sm text-muted">No OPD sessions yet. Add one for each day the doctor sits.</p>}
      {rows.map((r, i) => (
        <div key={i} className="grid grid-cols-[1fr_auto_auto_1fr_auto] items-center gap-2">
          <select aria-label="Day" value={r.day} onChange={(e) => update(i, 'day', e.target.value)} className="input py-2">
            {[1, 2, 3, 4, 5, 6, 0].map((d) => (
              <option key={d} value={d}>
                {DAYS_FULL[d]}
              </option>
            ))}
          </select>
          <input aria-label="Start time" type="time" value={r.start} onChange={(e) => update(i, 'start', e.target.value)} className="input w-[7.5rem] py-2" />
          <input aria-label="End time" type="time" value={r.end} onChange={(e) => update(i, 'end', e.target.value)} className="input w-[7.5rem] py-2" />
          <input aria-label="Room" value={r.room || ''} onChange={(e) => update(i, 'room', e.target.value)} placeholder="Room / OPD no." maxLength={60} className="input py-2" />
          <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))} className="grid h-9 w-9 place-items-center rounded-lg text-alert hover:bg-alert-soft" aria-label="Remove session">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <div className="flex flex-wrap gap-2 pt-1">
        <button type="button" onClick={add} className="btn-ghost btn-sm">
          <Plus className="h-4 w-4" /> Add session
        </button>
        {rows.length > 0 && (
          <button type="button" onClick={copyToWeek} className="btn-ghost btn-sm">
            <Copy className="h-4 w-4" /> Copy first session to Mon–Sat
          </button>
        )}
      </div>
    </div>
  );
}

/* ---------- List of objects (e.g. OPD timings, leadership) ---------- */
export function ObjectsField({ value = [], onChange, fields, addLabel = 'Add' }) {
  const rows = value || [];
  return (
    <div className="space-y-3">
      {rows.map((r, i) => (
        <div key={i} className="relative rounded-xl border border-line bg-mist/50 p-4 pr-12">
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.name} className={f.full ? 'sm:col-span-2' : ''}>
                <label className="mb-1 block text-xs font-semibold text-muted">{f.label}</label>
                <FieldControl field={f} value={r[f.name]} onChange={(v) => onChange(rows.map((x, j) => (j === i ? { ...x, [f.name]: v } : x)))} />
              </div>
            ))}
          </div>
          <button type="button" onClick={() => onChange(rows.filter((_, j) => j !== i))} className="absolute right-3 top-3 grid h-8 w-8 place-items-center rounded-lg text-alert hover:bg-alert-soft" aria-label="Remove">
            <Trash2 className="h-4 w-4" />
          </button>
        </div>
      ))}
      <button type="button" onClick={() => onChange([...rows, {}])} className="btn-ghost btn-sm">
        <Plus className="h-4 w-4" /> {addLabel}
      </button>
    </div>
  );
}

/* ---------- Select from another collection ---------- */
function RefField({ field, value, onChange, multi }) {
  const { data } = useFetch(field.endpoint, { params: { limit: 500, all: 1 } });
  const items = data?.items || [];
  const labelOf = (o) => o[field.labelKey || 'name'] || o.title;
  const id = (v) => (v && typeof v === 'object' ? v._id : v);
  if (multi) {
    const sel = new Set((value || []).map(id));
    return (
      <div className="max-h-48 overflow-y-auto rounded-xl border border-line p-2">
        {items.length === 0 && <p className="p-2 text-sm text-muted">Nothing to choose yet.</p>}
        {items.map((o) => (
          <label key={o._id} className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-mist">
            <input
              type="checkbox"
              checked={sel.has(o._id)}
              onChange={(e) => {
                const next = new Set(sel);
                if (e.target.checked) next.add(o._id);
                else next.delete(o._id);
                onChange([...next]);
              }}
              className="h-4 w-4 accent-navy-800"
            />
            {labelOf(o)}
          </label>
        ))}
      </div>
    );
  }
  return (
    <select value={id(value) || ''} onChange={(e) => onChange(e.target.value || null)} className="input">
      <option value="">— Select —</option>
      {items.map((o) => (
        <option key={o._id} value={o._id}>
          {labelOf(o)}
        </option>
      ))}
    </select>
  );
}

/* ---------- Single control by type ---------- */
export function FieldControl({ field: f, value, onChange, invalid }) {
  const max = maxLengthFor(f);
  const cls = `input ${invalid ? 'input-error' : ''}`;
  const aria = { 'aria-invalid': invalid || undefined, 'aria-label': f.label };
  switch (f.type) {
    case 'textarea':
      return <textarea {...aria} rows={f.rows || 3} maxLength={max} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={cls} placeholder={f.placeholder} />;
    case 'longtext':
      return <textarea {...aria} rows={f.rows || 8} maxLength={max} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={`${cls} font-[inherit] leading-relaxed`} placeholder={f.placeholder} />;
    case 'number':
      return <input {...aria} type="number" step={f.step || 'any'} min={f.min ?? 0} max={f.max} value={value ?? ''} onChange={(e) => onChange(e.target.value === '' ? null : Number(e.target.value))} className={cls} placeholder={f.placeholder} />;
    case 'select':
      return (
        <select value={value ?? ''} onChange={(e) => onChange(e.target.value)} className="input">
          {f.placeholder !== false && <option value="">{f.placeholder || '— Select —'}</option>}
          {(f.options || []).map((o) => {
            const opt = typeof o === 'string' ? { value: o, label: o } : o;
            return (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            );
          })}
        </select>
      );
    case 'boolean':
      return (
        <label className="inline-flex cursor-pointer items-center gap-3">
          <span className="relative">
            <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="peer sr-only" />
            <span className="block h-6 w-11 rounded-full bg-navy-100 transition-colors peer-checked:bg-leaf peer-focus-visible:ring-4 peer-focus-visible:ring-navy-100" />
            <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform peer-checked:translate-x-5" />
          </span>
          <span className="text-sm text-ink">{f.toggleLabel || (value ? 'Yes' : 'No')}</span>
        </label>
      );
    case 'date':
      return <input type="date" value={toDateInput(value)} onChange={(e) => onChange(e.target.value || null)} className="input" />;
    case 'tags':
      return <input value={Array.isArray(value) ? value.join(', ') : value || ''} onChange={(e) => onChange(e.target.value.split(',').map((s) => s.trimStart()).filter((s, i, a) => s || i === a.length - 1))} onBlur={(e) => onChange(e.target.value.split(',').map((s) => s.trim()).filter(Boolean))} className="input" placeholder={f.placeholder || 'Separate with commas'} />;
    case 'lines':
      return <textarea rows={f.rows || 4} value={Array.isArray(value) ? value.join('\n') : value || ''} onChange={(e) => onChange(e.target.value.split('\n'))} onBlur={(e) => onChange(e.target.value.split('\n').map((s) => s.trim()).filter(Boolean))} className="input" placeholder={f.placeholder || 'One per line'} />;
    case 'image':
      return <ImageField value={value} onChange={onChange} folder={f.folder} />;
    case 'schedule':
      return <ScheduleField value={value} onChange={onChange} />;
    case 'objects':
      return <ObjectsField value={value} onChange={onChange} fields={f.fields} addLabel={f.addLabel} />;
    case 'ref':
      return <RefField field={f} value={value} onChange={onChange} />;
    case 'refMulti':
      return <RefField field={f} value={value} onChange={onChange} multi />;
    case 'icon':
      return (
        <div className="flex items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-navy-50 text-navy-700">
            <DynIcon name={value} className="h-5 w-5" />
          </span>
          <select value={value || ''} onChange={(e) => onChange(e.target.value)} className="input">
            {ICON_NAMES.map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      );
    case 'password':
      return <input {...aria} type="password" autoComplete="new-password" maxLength={max} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={cls} placeholder={f.placeholder} />;
    case 'link':
      return <input {...aria} type="text" inputMode="url" autoCapitalize="off" spellCheck={false} maxLength={max} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={cls} placeholder={f.placeholder} />;
    case 'tel':
      return <input {...aria} type="tel" inputMode="tel" maxLength={max} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={cls} placeholder={f.placeholder} />;
    default:
      return <input {...aria} type={f.type || 'text'} maxLength={max} value={value ?? ''} onChange={(e) => onChange(e.target.value)} className={cls} placeholder={f.placeholder} />;
  }
}

/** Renders a config-driven form. `fields` may include { section: 'Title' } separators. */
export function FormFields({ fields, values, onChange, errors = {} }) {
  return (
    <div className="grid gap-x-5 gap-y-5 sm:grid-cols-2">
      {fields.map((f, i) => {
        if (f.section)
          return (
            <h3 key={`s${i}`} className="border-b border-line pb-2 pt-3 font-sans text-sm font-semibold text-navy-900 sm:col-span-2">
              {f.section}
            </h3>
          );
        // Optional: hide a field that doesn't apply, e.g. certificate number on an insurance company.
        if (f.showIf && !f.showIf(values)) return null;
        const full = f.full || ['textarea', 'longtext', 'image', 'schedule', 'objects', 'refMulti', 'lines'].includes(f.type);
        const err = errors[f.name];
        return (
          <div key={f.name} className={full ? 'sm:col-span-2' : ''}>
            <label className="field-label">
              {f.label}
              {f.required && <span className="text-alert"> *</span>}
            </label>
            <FieldControl field={f} value={getPath(values, f.name)} onChange={(v) => onChange(setPath(values, f.name, v))} invalid={Boolean(err)} />
            {f.help && !err && <p className="mt-1 text-xs text-muted">{f.help}</p>}
            {err && <p className="field-error">{err}</p>}
          </div>
        );
      })}
    </div>
  );
}
