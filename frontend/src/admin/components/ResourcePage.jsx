import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Pencil, Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import Modal from '../../components/ui/Modal.jsx';
import { Empty, ErrorState, Spinner, TableSkeleton } from '../../components/ui/States.jsx';
import { useFetch } from '../../lib/useFetch.js';
import { useAuth } from '../../lib/auth.jsx';
import { api } from '../../lib/api.js';
import { FormFields, getPath } from './Form.jsx';
import { validateFields } from '../../lib/validate.js';
import { ConfirmDelete, PageTitle, Pagination, Table, th, td } from './ui.jsx';

/**
 * A complete list + create/edit/delete screen driven by a config object.
 * See admin/resources.jsx for the configs.
 */
export default function ResourcePage({ config }) {
  const { can } = useAuth();
  const { title, intro, endpoint, singular = 'item', columns, fields, defaults = {}, filters = [], searchable = true, pageSize = 25, extraActions, headerActions, prepare, rowActions } = config;
  const canWrite = can(...(config.write || ['admin', 'staff']));
  const canDelete = can(...(config.del || ['admin']));
  const allowCreate = config.allowCreate !== false && canWrite;

  const [page, setPage] = useState(1);
  const [q, setQ] = useState('');
  const [term, setTerm] = useState('');
  const [filterVals, setFilterVals] = useState({});
  const [editing, setEditing] = useState(null); // null | {} (new) | doc
  const [values, setValues] = useState({});
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const id = setTimeout(() => {
      setTerm(q);
      setPage(1);
    }, 300);
    return () => clearTimeout(id);
  }, [q]);

  const { data, error, loading, reload } = useFetch(endpoint, { params: { all: 1, page, limit: pageSize, q: term, ...filterVals }, cacheMs: 0 });

  const open = (doc) => {
    setErrors({});
    setEditing(doc || {});
    setValues(doc ? { ...doc } : { ...defaults });
  };

  // "Add …" links from the website's empty states arrive as ?new=1: open the form straight away.
  const [params, setParams] = useSearchParams();
  useEffect(() => {
    if (params.get('new') !== '1') return;
    if (allowCreate) open(null);
    setParams((p) => {
      p.delete('new');
      return p;
    }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const save = async (e) => {
    e.preventDefault();
    const formFields = typeof fields === 'function' ? fields(editing) : fields;
    const problems = validateFields(formFields, values, getPath);
    if (Object.keys(problems).length) {
      setErrors(problems);
      toast.error(`Please fix ${Object.keys(problems).length === 1 ? 'the highlighted field' : `${Object.keys(problems).length} highlighted fields`}.`);
      return;
    }
    setSaving(true);
    setErrors({});
    try {
      // Populated references (e.g. department: {_id, name}) are sent back as plain ids.
      const flat = Object.fromEntries(
        Object.entries(values).map(([k, v]) => [
          k,
          v && typeof v === 'object' && !Array.isArray(v) && v._id ? v._id : Array.isArray(v) && v.every((x) => x && typeof x === 'object' && x._id && Object.keys(x).length > 1 && x.name !== undefined) ? v.map((x) => x._id) : v,
        ])
      );
      const body = prepare ? prepare(flat, editing) : flat;
      if (editing?._id) await api(`${endpoint}/${editing._id}`, { method: 'PUT', body });
      else await api(endpoint, { method: 'POST', body });
      toast.success(`${singular[0].toUpperCase()}${singular.slice(1)} ${editing?._id ? 'updated' : 'added'}`);
      setEditing(null);
      reload();
    } catch (err) {
      if (err.details) setErrors(err.details);
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (doc) => {
    try {
      await api(`${endpoint}/${doc._id}`, { method: 'DELETE' });
      toast.success(`${singular[0].toUpperCase()}${singular.slice(1)} deleted`);
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const quickUpdate = async (doc, patch) => {
    try {
      await api(`${endpoint}/${doc._id}`, { method: 'PUT', body: patch });
      toast.success('Saved');
      reload();
    } catch (err) {
      toast.error(err.message);
    }
  };

  const items = data?.items || [];

  return (
    <div>
      <PageTitle
        title={title}
        intro={intro}
        actions={
          <>
            {headerActions?.({ reload })}
            {allowCreate && (
              <button type="button" onClick={() => open(null)} className="btn-primary">
                <Plus className="h-4 w-4" /> Add {singular}
              </button>
            )}
          </>
        }
      />

      {(searchable || filters.length > 0) && (
        <div className="mb-4 flex flex-wrap gap-3">
          {searchable && (
            <label className="relative min-w-[16rem] flex-1">
              <span className="sr-only">Search</span>
              <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={config.searchPlaceholder || 'Search…'} className="input pl-10" />
            </label>
          )}
          {filters.map((f) => (
            <select
              key={f.name}
              aria-label={f.label}
              value={filterVals[f.name] || ''}
              onChange={(e) => {
                setFilterVals((v) => ({ ...v, [f.name]: e.target.value }));
                setPage(1);
              }}
              className="input w-auto min-w-[10rem]"
            >
              <option value="">{f.label}: all</option>
              {f.options.map((o) => {
                const opt = typeof o === 'string' ? { value: o, label: o } : o;
                return (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                );
              })}
            </select>
          ))}
        </div>
      )}

      {error && <ErrorState error={error} onRetry={reload} />}
      {loading && !data ? (
        <TableSkeleton cols={Math.min(columns.length + 1, 6)} />
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-line bg-white">
          <Empty title={term || Object.values(filterVals).some(Boolean) ? 'Nothing matches' : `No ${title.toLowerCase()} yet`} text={allowCreate && !term ? `Add the first ${singular} to get started.` : 'Try a different search or filter.'} action={allowCreate && !term && <button type="button" onClick={() => open(null)} className="btn-primary"><Plus className="h-4 w-4" /> Add {singular}</button>} />
        </div>
      ) : (
        <>
          <Table minWidth={config.minWidth}>
            <thead className="border-b border-line bg-mist/70">
              <tr>
                {columns.map((c) => (
                  <th key={c.key} className={th}>
                    {c.label}
                  </th>
                ))}
                <th className={`${th} text-right`}>Actions</th>
              </tr>
            </thead>
            <tbody className={`divide-y divide-line ${loading ? 'opacity-60' : ''}`}>
              {items.map((doc) => (
                <tr key={doc._id} className="hover:bg-mist/40">
                  {columns.map((c) => (
                    <td key={c.key} className={td}>
                      {c.render ? c.render(doc, { quickUpdate, canWrite }) : String(doc[c.key] ?? '')}
                    </td>
                  ))}
                  <td className={`${td} whitespace-nowrap text-right`}>
                    <div className="inline-flex items-center gap-1">
                      {rowActions?.(doc, { reload })}
                      {canWrite && (
                        <button type="button" onClick={() => open(doc)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-navy-700 hover:bg-navy-50">
                          <Pencil className="h-4 w-4" /> {config.editLabel || 'Edit'}
                        </button>
                      )}
                      {canDelete && config.allowDelete !== false && <ConfirmDelete small onConfirm={() => remove(doc)} />}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
          <Pagination page={data.page} pages={data.pages} total={data.total} onPage={setPage} />
        </>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        wide
        title={editing?._id ? `Edit ${singular}` : `Add ${singular}`}
        footer={
          <>
            <button type="button" onClick={() => setEditing(null)} className="btn-ghost">
              Cancel
            </button>
            <button type="submit" form="resource-form" disabled={saving} className="btn-primary">
              {saving && <Spinner className="h-4 w-4" />} {editing?._id ? 'Save changes' : `Add ${singular}`}
            </button>
          </>
        }
      >
        {editing && (
          <form id="resource-form" onSubmit={save} noValidate>
            {extraActions?.(editing)}
            <FormFields fields={typeof fields === 'function' ? fields(editing) : fields} values={values} onChange={setValues} errors={errors} />
          </form>
        )}
      </Modal>
    </div>
  );
}
