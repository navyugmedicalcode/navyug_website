import { useRef, useState } from 'react';
import { ArrowDownToLine, ArrowUpFromLine, Download, FileSpreadsheet, Pill, Upload } from 'lucide-react';
import { toast } from 'sonner';
import ResourcePage from '../components/ResourcePage.jsx';
import Modal from '../../components/ui/Modal.jsx';
import { Spinner } from '../../components/ui/States.jsx';
import { Badge } from '../components/ui.jsx';
import { StockModal } from './shared.jsx';
import { ComplianceBar } from './Compliance.jsx';
import { api, download } from '../../lib/api.js';
import { useAuth, ROLE } from '../../lib/auth.jsx';
import { inr } from '../../lib/format.js';
import { img } from '../../lib/img.js';

const FORMS = ['Tablet', 'Capsule', 'Syrup', 'Suspension', 'Injection', 'Ointment', 'Cream', 'Drops', 'Inhaler', 'Powder', 'Gel', 'Solution', 'Device', 'Other'];

function BulkUpload({ open, onClose, onDone }) {
  const ref = useRef(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);
  const upload = async (file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('file', file);
    setBusy(true);
    setResult(null);
    try {
      const r = await api('/inventory/medicines/bulk', { method: 'POST', body: fd });
      setResult(r);
      toast.success(`Upload finished: ${r.created} added, ${r.updated} updated`);
      onDone();
    } catch (err) {
      toast.error(err.message);
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = '';
    }
  };
  return (
    <Modal open={open} onClose={onClose} title="Bulk upload medicines from Excel">
      <ol className="list-decimal space-y-2 pl-5 text-[0.95rem] text-ink/85">
        <li>Download the template and fill one medicine per row.</li>
        <li>To add opening stock at the same time, fill Batch No, Expiry Date and Opening Stock Qty.</li>
        <li>Rows with the same name, strength and brand update the existing medicine.</li>
      </ol>
      <div className="mt-6 flex flex-wrap gap-3">
        <button type="button" onClick={() => download('/inventory/medicines/template', null, 'medicine-template.xlsx').catch((e) => toast.error(e.message))} className="btn-ghost">
          <Download className="h-4 w-4" /> Download template
        </button>
        <button type="button" disabled={busy} onClick={() => ref.current?.click()} className="btn-primary">
          {busy ? <Spinner className="h-4 w-4" /> : <Upload className="h-4 w-4" />} Choose Excel / CSV file
        </button>
        <input ref={ref} type="file" hidden accept=".xlsx,.csv" onChange={(e) => upload(e.target.files?.[0])} />
      </div>
      {result && (
        <div className="mt-6 rounded-xl bg-mist p-4 text-sm">
          <p>
            <strong>{result.created}</strong> added, <strong>{result.updated}</strong> updated, <strong>{result.stockAdded}</strong> with opening stock.
          </p>
          {result.errors.length > 0 && (
            <div className="mt-3">
              <p className="font-semibold text-alert">{result.errors.length} rows skipped:</p>
              <ul className="mt-1 max-h-40 list-disc overflow-y-auto pl-5 text-alert">
                {result.errors.map((e) => (
                  <li key={e.row}>
                    Row {e.row}: {e.message}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </Modal>
  );
}

export default function Medicines() {
  const { can } = useAuth();
  const [stock, setStock] = useState(null); // {mode, medicine}
  const [bulk, setBulk] = useState(false);
  const reloadRef = useRef(() => {});
  const inv = can(...ROLE.INVENTORY);

  const config = {
    title: 'Medicine master',
    intro: 'Every medicine stocked by the pharmacy. Stock levels update automatically from stock in/out entries.',
    endpoint: '/inventory/medicines',
    singular: 'medicine',
    write: ROLE.INVENTORY,
    del: ROLE.INVENTORY,
    searchPlaceholder: 'Search by name, generic, brand or HSN',
    filters: [{ name: 'form', label: 'Form', options: FORMS }],
    minWidth: '64rem',
    columns: [
      {
        key: 'name',
        label: 'Medicine',
        render: (m) => (
          <div className="flex items-center gap-3">
            {m.image ? <img src={img(m.image, 120)} alt="" className="h-11 w-11 shrink-0 rounded-lg object-cover" /> : <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-mist text-navy-300"><Pill className="h-5 w-5" /></span>}
            <div>
              <p className="font-semibold text-navy-900">
                {m.name} <span className="font-normal text-muted">{m.strength}</span>
              </p>
              <p className="text-xs text-muted">
                {m.genericName}
                {m.prescriptionRequired && <span className="ml-1 font-semibold text-alert">Rx</span>}
              </p>
            </div>
          </div>
        ),
      },
      { key: 'category', label: 'Category', render: (m) => <span className="text-sm">{m.category}<span className="block text-xs text-muted">{m.form}</span></span> },
      {
        key: 'totalStock',
        label: 'Stock',
        render: (m) => (
          <div>
            <span className="font-display text-lg font-semibold tabular-nums">{m.totalStock}</span> <span className="text-xs text-muted">{m.unit}</span>
            <div>{m.totalStock <= 0 ? <Badge tone="empty">Out</Badge> : m.totalStock <= m.reorderLevel ? <Badge tone="low">Reorder</Badge> : <Badge tone="ok">OK</Badge>}</div>
          </div>
        ),
      },
      {
        key: 'mrp',
        label: 'Sale price / Purchase',
        render: (m) => (
          <span className="text-sm tabular-nums">
            {inr(m.salePrice ?? m.mrp)}
            {m.salePrice != null && m.salePrice < m.mrp && <span className="text-xs text-muted"> (MRP {inr(m.mrp)})</span>}
            <span className="block text-xs text-muted">{m.purchasePrice ? `${inr(m.purchasePrice)} + ${m.gst}% GST` : <span className="font-semibold text-alert">Purchase price missing</span>}</span>
          </span>
        ),
      },
      { key: 'rackLocation', label: 'Rack', render: (m) => m.rackLocation || '—' },
      { key: 'active', label: 'Status', render: (m) => (m.active ? <Badge tone="completed">Listed</Badge> : <Badge tone="cancelled">Inactive</Badge>) },
    ],
    rowActions: (m) => (
      <>
        {inv && (
          <button type="button" onClick={() => setStock({ mode: 'in', medicine: m })} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-leaf hover:bg-leaf-soft" title="Stock in">
            <ArrowDownToLine className="h-4 w-4" /> In
          </button>
        )}
        <button type="button" onClick={() => setStock({ mode: 'out', medicine: m })} className="inline-flex items-center gap-1 rounded-lg px-2 py-1.5 text-sm font-semibold text-alert hover:bg-alert-soft" title="Stock out">
          <ArrowUpFromLine className="h-4 w-4" /> Out
        </button>
      </>
    ),
    headerActions: ({ reload }) => {
      reloadRef.current = reload;
      return inv ? (
        <button type="button" onClick={() => setBulk(true)} className="btn-ghost">
          <FileSpreadsheet className="h-4 w-4" /> Bulk upload
        </button>
      ) : null;
    },
    fields: [
      { section: 'Medicine' },
      { name: 'name', label: 'Name', required: true },
      { name: 'genericName', label: 'Generic name' },
      { name: 'brand', label: 'Brand' },
      { name: 'manufacturer', label: 'Manufacturer' },
      { name: 'category', label: 'Category', placeholder: 'Antibiotic' },
      { name: 'form', label: 'Form', type: 'select', options: FORMS, placeholder: false },
      { name: 'strength', label: 'Strength', placeholder: '500 mg' },
      { name: 'packSize', label: 'Pack size', placeholder: '10 tablets' },
      { name: 'unit', label: 'Stock unit', placeholder: 'Strip / Bottle / Vial' },
      { name: 'rackLocation', label: 'Rack / shelf' },
      { name: 'image', label: 'Photo', type: 'image', folder: 'medicines', help: 'Shown in the public medicine list' },
      { section: 'Prices (published on the website under the FSDA UP order)' },
      { name: 'mrp', label: 'MRP (₹ per unit)', type: 'number', min: 0, required: true },
      { name: 'purchasePrice', label: 'Purchase price (₹ per unit)', type: 'number', min: 0, required: true, help: 'Price to retailer. Updated automatically from the latest stock-in' },
      {
        name: 'salePrice',
        label: 'Sale price to patient (₹ per unit)',
        type: 'number',
        min: 0,
        help: 'Leave empty to sell at MRP',
        validate: (v, values) => (values.mrp && Number(v) > Number(values.mrp) ? 'Sale price cannot be more than the MRP.' : ''),
      },
      { name: 'gst', label: 'GST %', type: 'number', min: 0, max: 100 },
      { name: 'hsn', label: 'HSN code' },
      { section: 'Stock' },
      { name: 'reorderLevel', label: 'Reorder level', type: 'number', min: 0, help: 'Low-stock alert at or below this quantity' },
      { name: 'prescriptionRequired', label: 'Prescription required', type: 'boolean' },
      { name: 'active', label: 'Active (stocked and listed on the website)', type: 'boolean', help: 'Every active medicine is published with its prices and stock, as the FSDA order requires' },
    ],
    defaults: { form: 'Tablet', unit: 'Strip', gst: 12, reorderLevel: 20, active: true, category: 'General' },
  };

  return (
    <>
      <ComplianceBar />
      <ResourcePage config={config} />
      <StockModal open={Boolean(stock)} mode={stock?.mode} medicine={stock?.medicine} onClose={() => setStock(null)} onDone={() => reloadRef.current()} />
      <BulkUpload open={bulk} onClose={() => setBulk(false)} onDone={() => reloadRef.current()} />
    </>
  );
}
