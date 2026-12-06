import { Router } from 'express';
import mongoose from 'mongoose';
import ExcelJS from 'exceljs';
import { protect, allow, ROLE } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { q, uploadSheet, isZipOrCsv } from '../middleware/security.js';
import { Medicine, Batch, StockMovement, Supplier, Purchase, MEDICINE_FORMS, MOVEMENT_REASONS } from '../models/inventory.js';
import { Settings } from '../models/Settings.js';
import { crudRouter } from '../utils/crud.js';
import { logActivity } from '../utils/activity.js';
import { escapeRegex } from '../utils/slugify.js';
import { sendReport } from '../utils/reports.js';
import { complianceGaps, missingPriceFilter, priceListTable } from '../utils/pharmacy.js';

const router = Router();
router.use(protect);

const num = (v, d = 0) => (Number.isFinite(Number(v)) ? Number(v) : d);
const date = (v) => {
  if (!v) return undefined;
  if (v instanceof Date) return v;
  const d = new Date(v);
  return Number.isNaN(d.getTime()) ? undefined : d;
};

/** Optional free text from a form: string or number, trimmed, length-limited. */
function text(v, max, label) {
  if (v === undefined || v === null || v === '') return '';
  if (typeof v !== 'string' && typeof v !== 'number') throw new HttpError(400, `${label} is not valid.`);
  const s = String(v).trim();
  if (s.length > max) throw new HttpError(400, `${label} must be under ${max} characters.`);
  return s;
}
function amount(v, label, max = 1e7) {
  if (v === undefined || v === null || v === '') return undefined;
  const n = Number(v);
  if (!Number.isFinite(n) || n < 0 || n > max) throw new HttpError(400, `${label} must be a number from 0 to ${max.toLocaleString('en-IN')}.`);
  return n;
}

/**
 * Check one stock-in line completely before any stock is changed, so a bad
 * line never leaves half an invoice saved.
 */
function checkStockLine(it, prefix = '') {
  const batchNo = text(it.batchNo, 50, `${prefix}Batch number`);
  if (!batchNo) throw new HttpError(400, `${prefix}Batch number is required.`);
  const qty = Math.floor(num(it.quantity));
  if (qty < 1) throw new HttpError(400, `${prefix}Quantity must be at least 1.`);
  if (qty > 1_000_000) throw new HttpError(400, `${prefix}Quantity is too large. Check the number.`);
  const exp = date(it.expiryDate);
  if (!exp) throw new HttpError(400, `${prefix}Expiry date is required.`);
  if (exp.getUTCFullYear() > 2100) throw new HttpError(400, `${prefix}Check the expiry date.`);
  const mfg = date(it.mfgDate);
  if (mfg && mfg > new Date()) throw new HttpError(400, `${prefix}Manufacturing date cannot be in the future.`);
  if (mfg && mfg >= exp) throw new HttpError(400, `${prefix}Expiry date must be after the manufacturing date.`);
  amount(it.purchasePrice, `${prefix}Purchase price`);
  amount(it.mrp, `${prefix}MRP`);
  amount(it.gst, `${prefix}GST %`, 100);
  return { batchNo, qty, exp, mfg };
}

/** Recalculate a medicine's cached total from its batches. */
async function refreshTotal(medicineId) {
  const [agg] = await Batch.aggregate([
    { $match: { medicine: new mongoose.Types.ObjectId(String(medicineId)) } },
    { $group: { _id: null, qty: { $sum: '$quantity' } } },
  ]);
  const total = agg?.qty || 0;
  await Medicine.updateOne({ _id: medicineId }, { totalStock: total });
  return total;
}

/** Add stock to a batch (creates the batch if new). */
async function stockIn(req, { medicine, batchNo, mfgDate, expiryDate, quantity, purchasePrice, mrp, supplier, reason = 'purchase', reference, note, purchase }) {
  if (!mongoose.isValidObjectId(medicine)) throw new HttpError(400, 'Choose a medicine.');
  const { qty, exp } = checkStockLine({ batchNo, mfgDate, expiryDate, quantity, purchasePrice, mrp });
  reference = text(reference, 200, 'Reference');
  note = text(note, 500, 'Note');
  const med = await Medicine.findById(medicine);
  if (!med) throw new HttpError(404, 'Medicine not found.');

  const batch = await Batch.findOneAndUpdate(
    { medicine: med._id, batchNo: String(batchNo).trim() },
    {
      $inc: { quantity: qty, initialQuantity: qty },
      $set: {
        expiryDate: exp,
        ...(date(mfgDate) ? { mfgDate: date(mfgDate) } : {}),
        ...(purchasePrice !== undefined && purchasePrice !== '' ? { purchasePrice: num(purchasePrice) } : {}),
        ...(mrp !== undefined && mrp !== '' ? { mrp: num(mrp) } : {}),
        ...(supplier && mongoose.isValidObjectId(supplier) ? { supplier } : {}),
      },
    },
    { upsert: true, returnDocument: "after", setDefaultsOnInsert: true }
  );
  // The website publishes the latest purchase price and MRP (FSDA UP order), so a new purchase updates them.
  const priceUpdate = {};
  if (purchasePrice !== undefined && purchasePrice !== '' && num(purchasePrice) > 0 && num(purchasePrice) !== med.purchasePrice) priceUpdate.purchasePrice = num(purchasePrice);
  if (mrp !== undefined && mrp !== '' && num(mrp) > 0 && num(mrp) !== med.mrp) priceUpdate.mrp = num(mrp);
  if (Object.keys(priceUpdate).length) {
    // A sale price above the new MRP would break DPCO 2013, so drop it back to the MRP.
    if (priceUpdate.mrp && med.salePrice != null && med.salePrice > priceUpdate.mrp) priceUpdate.salePrice = priceUpdate.mrp;
    await Medicine.updateOne({ _id: med._id }, { ...priceUpdate, pricesUpdatedAt: new Date() });
  }
  const balance = await refreshTotal(med._id);
  await StockMovement.create({
    medicine: med._id,
    medicineName: med.name,
    batch: batch._id,
    batchNo: batch.batchNo,
    type: 'in',
    reason: MOVEMENT_REASONS.in.includes(reason) ? reason : 'purchase',
    quantity: qty,
    balanceAfter: balance,
    reference,
    note,
    purchase,
    user: req.user._id,
    userName: req.user.name,
  });
  return { batch, balance, medicine: med };
}

/** Remove stock — from a given batch, or first-expiry-first-out across batches. */
async function stockOut(req, { medicine, batch: batchId, quantity, reason = 'issue', reference, note }) {
  if (!mongoose.isValidObjectId(medicine)) throw new HttpError(400, 'Choose a medicine.');
  if (batchId && !mongoose.isValidObjectId(batchId)) throw new HttpError(400, 'Choose a valid batch.');
  reference = text(reference, 200, 'Reference');
  note = text(note, 500, 'Note');
  if (num(quantity) > 1_000_000) throw new HttpError(400, 'Quantity is too large. Check the number.');
  const med = await Medicine.findById(medicine);
  if (!med) throw new HttpError(404, 'Medicine not found.');
  let qty = Math.floor(num(quantity));
  if (qty < 1) throw new HttpError(400, 'Quantity must be at least 1.');
  const allowExpired = ['expired', 'damaged', 'return-to-supplier', 'adjustment'].includes(reason);

  let batches;
  if (batchId) {
    const b = await Batch.findOne({ _id: batchId, medicine: med._id });
    if (!b) throw new HttpError(404, 'Batch not found for this medicine.');
    batches = [b];
  } else {
    batches = await Batch.find({ medicine: med._id, quantity: { $gt: 0 }, ...(allowExpired ? {} : { expiryDate: { $gte: new Date() } }) }).sort('expiryDate');
  }
  const available = batches.reduce((s, b) => s + b.quantity, 0);
  if (available < qty) throw new HttpError(400, `Only ${available} ${med.unit || 'units'} available${batchId ? ' in this batch' : ' in unexpired batches'}.`);

  const moves = [];
  for (const b of batches) {
    if (qty <= 0) break;
    const take = Math.min(b.quantity, qty);
    // Conditional update prevents going negative under concurrent requests.
    const updated = await Batch.findOneAndUpdate({ _id: b._id, quantity: { $gte: take } }, { $inc: { quantity: -take } }, { returnDocument: "after" });
    if (!updated) throw new HttpError(409, 'Stock changed while saving. Please try again.');
    qty -= take;
    moves.push({ batch: updated, take });
  }
  const balance = await refreshTotal(med._id);
  await StockMovement.insertMany(
    moves.map((m) => ({
      medicine: med._id,
      medicineName: med.name,
      batch: m.batch._id,
      batchNo: m.batch.batchNo,
      type: 'out',
      reason: MOVEMENT_REASONS.out.includes(reason) ? reason : 'issue',
      quantity: m.take,
      balanceAfter: balance,
      reference,
      note,
      user: req.user._id,
      userName: req.user.name,
    }))
  );
  return { balance, medicine: { _id: med._id, name: med.name, unit: med.unit }, batches: moves.map((m) => ({ batchNo: m.batch.batchNo, quantity: m.take })) };
}

/* -------- Meta -------- */
router.get('/meta', async (_req, res) => {
  const [categories, manufacturers, settings] = await Promise.all([Medicine.distinct('category'), Medicine.distinct('manufacturer'), Settings.get()]);
  res.json({ forms: MEDICINE_FORMS, reasons: MOVEMENT_REASONS, categories: categories.filter(Boolean).sort(), manufacturers: manufacturers.filter(Boolean).sort(), alertDays: settings.inventory?.expiryAlertDays ?? 90 });
});

/* -------- Bulk upload (before the /medicines CRUD so /medicines/template isn't read as an id) -------- */
const COLUMNS = [
  ['name', 'Name'],
  ['genericName', 'Generic Name'],
  ['brand', 'Brand'],
  ['manufacturer', 'Manufacturer'],
  ['category', 'Category'],
  ['form', 'Form'],
  ['strength', 'Strength'],
  ['hsn', 'HSN'],
  ['unit', 'Unit'],
  ['packSize', 'Pack Size'],
  ['mrp', 'MRP'],
  ['purchasePrice', 'Purchase Price'],
  ['salePrice', 'Sale Price'],
  ['gst', 'GST %'],
  ['reorderLevel', 'Reorder Level'],
  ['rackLocation', 'Rack'],
  ['image', 'Image URL'],
  ['prescriptionRequired', 'Prescription Required (Yes/No)'],
  ['batchNo', 'Opening Batch No'],
  ['mfgDate', 'Mfg Date (YYYY-MM-DD)'],
  ['expiryDate', 'Expiry Date (YYYY-MM-DD)'],
  ['openingStock', 'Opening Stock Qty'],
];

router.get('/medicines/template', allow(...ROLE.INVENTORY), async (_req, res) => {
  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet('Medicines');
  ws.columns = COLUMNS.map(([key, header]) => ({ header, key, width: Math.max(14, header.length + 2) }));
  ws.getRow(1).font = { bold: true, color: { argb: 'FFFFFFFF' } };
  ws.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FF16226B' } };
  ws.addRow({ name: 'Paracetamol 650', genericName: 'Paracetamol', brand: 'Dolo', manufacturer: 'Micro Labs', category: 'Analgesic', form: 'Tablet', strength: '650 mg', hsn: '30049099', unit: 'Strip', packSize: '15 tablets', mrp: 33.6, purchasePrice: 24, salePrice: 30.24, gst: 12, reorderLevel: 50, rackLocation: 'A1', image: '', prescriptionRequired: 'No', batchNo: 'DL2401', mfgDate: '2026-01-10', expiryDate: '2028-12-31', openingStock: 200 });
  const help = wb.addWorksheet('Help');
  help.addRow(['Allowed forms:', MEDICINE_FORMS.join(', ')]);
  help.addRow(['Matching:', 'Rows with the same Name + Strength + Brand update the existing medicine instead of creating a new one.']);
  help.addRow(['Opening stock:', 'Fill Batch No, Expiry Date and Opening Stock Qty to add stock in the same upload.']);
  help.addRow(['Prices:', 'Purchase Price and Sale Price are per stock unit and are published on the website (FSDA UP order, 1 Oct 2026). Leave Sale Price empty to sell at MRP. Sale Price cannot be above MRP.']);
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="medicine-upload-template.xlsx"');
  await wb.xlsx.write(res);
  res.end();
});

const cellValue = (c) => {
  if (c === null || c === undefined) return '';
  if (c instanceof Date) return c;
  if (typeof c === 'object') return c.text ?? c.result ?? (c.richText ? c.richText.map((r) => r.text).join('') : '');
  return c;
};

router.post('/medicines/bulk', allow(...ROLE.INVENTORY), uploadSheet.single('file'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose an Excel file to upload.');
  if (!isZipOrCsv(req.file)) throw new HttpError(400, 'This is not a real Excel (.xlsx) or CSV file. Download the template and fill that in.');
  const wb = new ExcelJS.Workbook();
  if (/\.csv$/i.test(req.file.originalname) || /csv/.test(req.file.mimetype)) {
    const { Readable } = await import('node:stream');
    await wb.csv.read(Readable.from(req.file.buffer));
  } else {
    await wb.xlsx.load(req.file.buffer);
  }
  const ws = wb.worksheets[0];
  if (!ws) throw new HttpError(400, 'The file has no sheets.');

  // Map header text -> field key (tolerant to case and extra words).
  const headerMap = {};
  ws.getRow(1).eachCell((cell, col) => {
    const h = String(cellValue(cell.value)).toLowerCase().replace(/[^a-z%]/g, '');
    const match = COLUMNS.find(([key, label]) => label.toLowerCase().replace(/[^a-z%]/g, '').startsWith(h) || h.startsWith(label.toLowerCase().replace(/\(.*$/, '').replace(/[^a-z%]/g, '')) || h === key.toLowerCase());
    if (match) headerMap[col] = match[0];
  });
  if (!Object.values(headerMap).includes('name')) throw new HttpError(400, 'Could not find a "Name" column. Download the template and use the same headings.');

  const result = { created: 0, updated: 0, stockAdded: 0, errors: [] };
  const rows = [];
  ws.eachRow((row, i) => {
    if (i === 1) return;
    const r = {};
    row.eachCell((cell, col) => {
      if (headerMap[col]) r[headerMap[col]] = cellValue(cell.value);
    });
    if (String(r.name || '').trim()) rows.push({ i, r });
  });
  if (rows.length > 2000) throw new HttpError(400, 'Upload at most 2000 rows at a time.');

  for (const { i, r } of rows) {
    try {
      const form = MEDICINE_FORMS.find((f) => f.toLowerCase() === String(r.form || '').toLowerCase().trim()) || 'Other';
      const data = {
        name: String(r.name).trim(),
        genericName: String(r.genericName || '').trim(),
        brand: String(r.brand || '').trim(),
        manufacturer: String(r.manufacturer || '').trim(),
        category: String(r.category || 'General').trim(),
        form: r.form ? form : 'Tablet',
        strength: String(r.strength || '').trim(),
        hsn: String(r.hsn || '').trim(),
        unit: String(r.unit || 'Strip').trim(),
        packSize: String(r.packSize || '').trim(),
        mrp: num(r.mrp),
        purchasePrice: num(r.purchasePrice),
        ...(r.salePrice !== undefined && r.salePrice !== '' ? { salePrice: num(r.salePrice) } : {}),
        gst: num(r.gst, 12),
        reorderLevel: num(r.reorderLevel, 20),
        rackLocation: String(r.rackLocation || '').trim(),
        prescriptionRequired: /^(y|yes|true|1)$/i.test(String(r.prescriptionRequired || '')),
        // Only overwrite the photo when the sheet gives a link.
        ...(/^https?:\/\//i.test(String(r.image || '').trim()) ? { image: String(r.image).trim() } : {}),
      };
      const match = { name: data.name, strength: data.strength, brand: data.brand };
      let med = await Medicine.findOne(match);
      if (med) {
        med.set(data);
        await med.save();
        result.updated++;
      } else {
        med = await Medicine.create(data);
        result.created++;
      }
      const qty = num(r.openingStock);
      if (qty > 0) {
        if (!r.batchNo || !date(r.expiryDate)) throw new Error('Opening stock needs Batch No and Expiry Date');
        await stockIn(req, { medicine: med._id, batchNo: String(r.batchNo), mfgDate: r.mfgDate, expiryDate: r.expiryDate, quantity: qty, purchasePrice: data.purchasePrice, mrp: data.mrp, reason: 'opening', reference: 'Bulk upload' });
        result.stockAdded++;
      }
    } catch (err) {
      result.errors.push({ row: i, message: err.message });
    }
  }
  logActivity(req, 'bulk-upload', 'Medicine', null, `Bulk upload: ${result.created} created, ${result.updated} updated, ${result.errors.length} errors`);
  res.json(result);
});

/* -------- Medicine master -------- */
router.use(
  '/medicines',
  crudRouter(Medicine, {
    publicRead: false,
    readRoles: ROLE.ALL,
    writeRoles: ROLE.INVENTORY,
    deleteRoles: ROLE.INVENTORY,
    searchFields: ['name', 'genericName', 'brand', 'manufacturer', 'hsn'],
    filters: ['category', 'form', 'showOnWebsite'],
    sort: 'name',
    protectedFields: ['totalStock'],
    extend: (r) => {
      // Block deleting medicines that still have stock or history.
      r.delete('/:id', allow(...ROLE.INVENTORY), async (req, _res, next) => {
        const has = await StockMovement.exists({ medicine: req.params.id });
        if (has) throw new HttpError(400, 'This medicine has stock history. Mark it inactive instead of deleting.');
        next();
      });
    },
  })
);

/* -------- Suppliers -------- */
router.use(
  '/suppliers',
  crudRouter(Supplier, {
    publicRead: false,
    readRoles: ROLE.ALL,
    writeRoles: ROLE.INVENTORY,
    deleteRoles: ROLE.ADMIN,
    searchFields: ['name', 'contactPerson', 'phone', 'gstin'],
    sort: 'name',
    extend: (r) => {
      r.get('/:id/history', async (req, res) => {
        const purchases = await Purchase.find({ supplier: req.params.id }).sort('-invoiceDate').lean();
        const total = purchases.reduce((s, p) => s + (p.total || 0), 0);
        res.json({ purchases, total });
      });
    },
  })
);

/* -------- Batches -------- */
router.get('/batches', async (req, res) => {
  const filter = {};
  if (q(req, 'medicine') && mongoose.isValidObjectId(q(req, 'medicine'))) filter.medicine = q(req, 'medicine');
  if (q(req, 'inStock') === 'true') filter.quantity = { $gt: 0 };
  const status = q(req, 'status');
  const settings = await Settings.get();
  const days = parseInt(q(req, 'days'), 10) || settings.inventory?.expiryAlertDays || 90;
  if (status === 'expired') Object.assign(filter, { quantity: { $gt: 0 }, expiryDate: { $lt: new Date() } });
  if (status === 'expiring') Object.assign(filter, { quantity: { $gt: 0 }, expiryDate: { $gte: new Date(), $lte: new Date(Date.now() + days * 864e5) } });
  const items = await Batch.find(filter).populate('medicine', 'name strength unit form').populate('supplier', 'name').sort('expiryDate').limit(1000).lean();
  res.json({ items, total: items.length });
});

/* -------- Stock in / out -------- */
router.post('/stock-in', allow(...ROLE.INVENTORY), async (req, res) => {
  const out = await stockIn(req, req.body || {});
  logActivity(req, 'stock-in', 'Medicine', out.medicine._id, `Stock in: ${req.body.quantity} × ${out.medicine.name} (batch ${out.batch.batchNo})`);
  res.status(201).json({ balance: out.balance, batch: out.batch });
});

router.post('/stock-out', allow(...ROLE.ALL), async (req, res) => {
  const out = await stockOut(req, req.body || {});
  logActivity(req, 'stock-out', 'Medicine', out.medicine._id, `Stock out (${req.body.reason || 'issue'}): ${req.body.quantity} × ${out.medicine.name}`);
  res.status(201).json(out);
});

router.get('/movements', async (req, res) => {
  const filter = {};
  if (q(req, 'medicine') && mongoose.isValidObjectId(q(req, 'medicine'))) filter.medicine = q(req, 'medicine');
  if (['in', 'out'].includes(q(req, 'type'))) filter.type = q(req, 'type');
  if (q(req, 'reason')) filter.reason = q(req, 'reason');
  const from = date(q(req, 'from'));
  const to = date(q(req, 'to'));
  if (from || to) filter.createdAt = { ...(from ? { $gte: from } : {}), ...(to ? { $lte: new Date(to.getTime() + 864e5 - 1) } : {}) };
  if (q(req, 'q')) filter.$or = [{ medicineName: { $regex: escapeRegex(q(req, 'q')), $options: 'i' } }, { reference: { $regex: escapeRegex(q(req, 'q')), $options: 'i' } }, { batchNo: { $regex: escapeRegex(q(req, 'q')), $options: 'i' } }];
  const page = Math.max(1, parseInt(q(req, 'page'), 10) || 1);
  const limit = 50;
  const [items, total] = await Promise.all([StockMovement.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).lean(), StockMovement.countDocuments(filter)]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
});

/* -------- Purchases (one invoice -> many stock-in lines) -------- */
router.get('/purchases', async (req, res) => {
  const filter = {};
  if (q(req, 'supplier') && mongoose.isValidObjectId(q(req, 'supplier'))) filter.supplier = q(req, 'supplier');
  if (q(req, 'q')) filter.invoiceNo = { $regex: escapeRegex(q(req, 'q')), $options: 'i' };
  const items = await Purchase.find(filter).sort('-invoiceDate').limit(300).lean();
  res.json({ items, total: items.length });
});

router.get('/purchases/:id', async (req, res) => {
  const p = await Purchase.findById(req.params.id).populate('supplier').lean();
  if (!p) throw new HttpError(404, 'Purchase not found.');
  res.json(p);
});

router.post('/purchases', allow(...ROLE.INVENTORY), async (req, res) => {
  const { supplier, invoiceDate, items = [] } = req.body || {};
  const invoiceNo = text(req.body?.invoiceNo, 60, 'Invoice number');
  const note = text(req.body?.note, 500, 'Note');
  if (!invoiceNo) throw new HttpError(400, 'Invoice number is required.');
  if (!Array.isArray(items) || !items.length) throw new HttpError(400, 'Add at least one medicine to the purchase.');
  if (items.length > 200) throw new HttpError(400, 'Add at most 200 lines to one purchase.');
  if (invoiceDate && (!date(invoiceDate) || date(invoiceDate) > new Date(Date.now() + 864e5))) throw new HttpError(400, 'Invoice date cannot be in the future.');
  const sup = supplier && mongoose.isValidObjectId(supplier) ? await Supplier.findById(supplier) : null;

  // Validate every line before touching stock.
  for (const [i, it] of items.entries()) {
    if (!it || typeof it !== 'object') throw new HttpError(400, `Line ${i + 1}: is empty.`);
    if (!it.medicine || !mongoose.isValidObjectId(it.medicine)) throw new HttpError(400, `Line ${i + 1}: choose a medicine.`);
    checkStockLine(it, `Line ${i + 1}: `);
  }

  const purchase = new Purchase({ supplier: sup?._id, supplierName: sup?.name, invoiceNo, invoiceDate: date(invoiceDate) || new Date(), note, user: req.user._id, userName: req.user.name, items: [] });
  let subtotal = 0;
  let gstAmount = 0;
  for (const it of items) {
    const { medicine } = await stockIn(req, { ...it, supplier: sup?._id, reason: 'purchase', reference: `Invoice ${invoiceNo}`, purchase: purchase._id });
    const amount = num(it.quantity) * num(it.purchasePrice);
    const gst = num(it.gst, medicine.gst ?? 0);
    subtotal += amount;
    gstAmount += (amount * gst) / 100;
    purchase.items.push({ medicine: medicine._id, medicineName: medicine.name, batchNo: it.batchNo, mfgDate: date(it.mfgDate), expiryDate: date(it.expiryDate), quantity: num(it.quantity), purchasePrice: num(it.purchasePrice), mrp: num(it.mrp), gst, amount });
  }
  purchase.subtotal = Math.round(subtotal * 100) / 100;
  purchase.gstAmount = Math.round(gstAmount * 100) / 100;
  purchase.total = Math.round((subtotal + gstAmount) * 100) / 100;
  await purchase.save();
  logActivity(req, 'purchase', 'Purchase', purchase._id, `Purchase ${invoiceNo} from ${sup?.name || 'supplier'}: ${items.length} items, ₹${purchase.total}`);
  res.status(201).json(purchase);
});

/* -------- FSDA disclosure status and weekly confirmation -------- */
router.get('/compliance', async (_req, res) => {
  const settings = await Settings.get();
  const [medicines, missingPrices] = await Promise.all([Medicine.countDocuments({ active: true }), Medicine.countDocuments(missingPriceFilter)]);
  res.json({ ...complianceGaps(settings, { medicines, missingPrices }), reviewedAt: settings.pharmacy?.reviewedAt || null, medicines, missingPrices });
});

router.post('/compliance/reviewed', allow(...ROLE.INVENTORY), async (req, res) => {
  const settings = await Settings.get();
  settings.set('pharmacy.reviewedAt', new Date());
  await settings.save();
  logActivity(req, 'update', 'Settings', settings._id, 'Confirmed published medicine prices and stock are up to date');
  res.json({ reviewedAt: settings.pharmacy.reviewedAt });
});

/* -------- Alerts -------- */
router.get('/alerts', async (_req, res) => {
  const settings = await Settings.get();
  const days = settings.inventory?.expiryAlertDays ?? 90;
  const [lowStock, expiring, expired] = await Promise.all([
    Medicine.find({ active: true, $expr: { $lte: ['$totalStock', '$reorderLevel'] } }).sort('totalStock').lean(),
    Batch.find({ quantity: { $gt: 0 }, expiryDate: { $gte: new Date(), $lte: new Date(Date.now() + days * 864e5) } }).populate('medicine', 'name strength unit').sort('expiryDate').lean(),
    Batch.find({ quantity: { $gt: 0 }, expiryDate: { $lt: new Date() } }).populate('medicine', 'name strength unit').sort('expiryDate').lean(),
  ]);
  res.json({ days, lowStock, expiring, expired });
});

/* -------- Reports: ?format=json|xlsx|pdf -------- */
router.get('/reports/:type', async (req, res) => {
  const type = req.params.type;
  const from = date(q(req, 'from'));
  const to = date(q(req, 'to'));
  const range = from || to ? { ...(from ? { $gte: from } : {}), ...(to ? { $lte: new Date(to.getTime() + 864e5 - 1) } : {}) } : null;
  const fmtDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');
  const settings = await Settings.get();
  let title;
  let columns;
  let rows;

  if (type === 'stock') {
    title = 'Current stock report';
    const meds = await Medicine.find({ active: true }).sort('name').lean();
    columns = [['Medicine', 26], ['Generic', 20], ['Category', 14], ['Form', 10], ['Strength', 10], ['Stock', 8], ['Reorder', 8], ['MRP', 8], ['Value (₹)', 12], ['Status', 10]];
    rows = meds.map((m) => [m.name, m.genericName, m.category, m.form, m.strength, m.totalStock, m.reorderLevel, m.mrp, Math.round(m.totalStock * (m.purchasePrice || 0)), m.totalStock <= 0 ? 'Out' : m.totalStock <= m.reorderLevel ? 'Low' : 'OK']);
  } else if (type === 'movement') {
    title = 'Stock movement report';
    const moves = await StockMovement.find(range ? { createdAt: range } : {}).sort('-createdAt').limit(5000).lean();
    columns = [['Date', 12], ['Medicine', 26], ['Batch', 12], ['Type', 6], ['Reason', 14], ['Qty', 8], ['Balance', 9], ['Reference', 18], ['By', 14]];
    rows = moves.map((m) => [fmtDate(m.createdAt), m.medicineName, m.batchNo, m.type.toUpperCase(), m.reason, m.quantity, m.balanceAfter, m.reference, m.userName]);
  } else if (type === 'expiry') {
    const days = parseInt(q(req, 'days'), 10) || settings.inventory?.expiryAlertDays || 90;
    title = `Expiry report (expired + next ${days} days)`;
    const batches = await Batch.find({ quantity: { $gt: 0 }, expiryDate: { $lte: new Date(Date.now() + days * 864e5) } }).populate('medicine', 'name strength').populate('supplier', 'name').sort('expiryDate').lean();
    columns = [['Medicine', 26], ['Strength', 10], ['Batch', 12], ['Expiry', 12], ['Days left', 10], ['Qty', 8], ['Value (₹)', 12], ['Supplier', 18]];
    rows = batches.map((b) => [b.medicine?.name, b.medicine?.strength, b.batchNo, fmtDate(b.expiryDate), Math.ceil((new Date(b.expiryDate) - Date.now()) / 864e5), b.quantity, Math.round(b.quantity * (b.purchasePrice || 0)), b.supplier?.name]);
  } else if (type === 'purchase') {
    title = 'Purchase report';
    const purchases = await Purchase.find(range ? { invoiceDate: range } : {}).sort('-invoiceDate').lean();
    columns = [['Date', 12], ['Invoice', 14], ['Supplier', 22], ['Items', 8], ['Subtotal (₹)', 12], ['GST (₹)', 10], ['Total (₹)', 12], ['Entered by', 14]];
    rows = purchases.map((p) => [fmtDate(p.invoiceDate), p.invoiceNo, p.supplierName, p.items.length, p.subtotal, p.gstAmount, p.total, p.userName]);
  } else if (type === 'price-list') {
    title = 'Medicine price list (FSDA UP order, 1 Oct 2026)';
    ({ columns, rows } = priceListTable(await Medicine.find({ active: true }).sort('name').lean()));
  } else {
    throw new HttpError(404, 'Unknown report. Use stock, movement, expiry, purchase or price-list.');
  }

  const subtitle = [settings.hospitalName, from || to ? `${fmtDate(from) || '…'} to ${fmtDate(to) || 'today'}` : null, `Generated ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}`].filter(Boolean).join('   |   ');
  await sendReport(res, q(req, 'format') || 'json', { title, subtitle, columns, rows, filename: `${type}-report-${fmtDate(new Date())}` });
});

export default router;
