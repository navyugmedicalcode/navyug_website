import { useId } from 'react';

/** Label + control + error message, wired for screen readers. */
export function Field({ label, error, hint, required, children, className = '' }) {
  const id = useId();
  const control = typeof children === 'function' ? children({ id, 'aria-invalid': Boolean(error) || undefined, 'aria-describedby': error ? `${id}-err` : hint ? `${id}-hint` : undefined }) : children;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="field-label">
          {label}
          {required && <span className="text-alert"> *</span>}
        </label>
      )}
      {control}
      {hint && !error && (
        <p id={`${id}-hint`} className="mt-1 text-sm text-muted">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-err`} className="field-error">
          {error}
        </p>
      )}
    </div>
  );
}

export function Input({ label, error, hint, required, className, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(a) => <input {...a} required={required} className={`input ${error ? 'input-error' : ''}`} {...props} />}
    </Field>
  );
}

export function Textarea({ label, error, hint, required, className, rows = 4, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(a) => <textarea {...a} rows={rows} required={required} className={`input ${error ? 'input-error' : ''}`} {...props} />}
    </Field>
  );
}

export function Select({ label, error, hint, required, className, options = [], placeholder, ...props }) {
  return (
    <Field label={label} error={error} hint={hint} required={required} className={className}>
      {(a) => (
        <select {...a} required={required} className={`input ${error ? 'input-error' : ''}`} {...props}>
          {placeholder !== undefined && <option value="">{placeholder}</option>}
          {options.map((o) => (
            <option key={o.value} value={o.value} disabled={o.disabled}>
              {o.label}
            </option>
          ))}
        </select>
      )}
    </Field>
  );
}

/**
 * Spam trap: a field people never see or reach with the keyboard. Simple bots
 * fill in every input, and the server quietly ignores any submission where
 * this has a value.
 */
export function Honeypot({ value, onChange }) {
  return (
    <div aria-hidden="true" style={{ position: 'absolute', left: '-10000px', width: 1, height: 1, overflow: 'hidden' }}>
      <label>
        Leave this empty
        <input type="text" name="confirm_url" tabIndex={-1} autoComplete="off" value={value} onChange={onChange} />
      </label>
    </div>
  );
}
