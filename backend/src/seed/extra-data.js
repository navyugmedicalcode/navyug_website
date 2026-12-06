// Extra demo records for the admin panel: a realistic week of appointments, enquiries,
// supplier purchases, medicine issues, an expired batch and an activity log.
// Safe to run more than once: it skips itself if purchases already exist.
import mongoose from 'mongoose';
import { Doctor } from '../models/content.js';
import { Appointment, Enquiry, ActivityLog } from '../models/requests.js';
import { Medicine, Batch, StockMovement, Supplier, Purchase } from '../models/inventory.js';
import { User } from '../models/User.js';
import { istDate, weekday, buildSlots } from '../utils/dates.js';

const DAY = 864e5;
const pick = (arr, i) => arr[i % arr.length];
// Set createdAt/updatedAt directly so records spread across past days (timestamps would force "now").
const backdate = (Model, id, when) => Model.collection.updateOne({ _id: id }, { $set: { createdAt: when, updatedAt: when } });

async function refreshTotal(medicineId) {
  const [agg] = await Batch.aggregate([{ $match: { medicine: new mongoose.Types.ObjectId(String(medicineId)) } }, { $group: { _id: null, qty: { $sum: '$quantity' } } }]);
  const total = agg?.qty || 0;
  await Medicine.updateOne({ _id: medicineId }, { totalStock: total });
  return total;
}

async function log(user, action, entity, entityId, summary, when) {
  const a = await ActivityLog.create({ user: user?._id, userName: user?.name || 'System', role: user?.role, action, entity, entityId: entityId ? String(entityId) : undefined, summary });
  await backdate(ActivityLog, a._id, when);
}

const PATIENTS = [
  ['Ramesh Kumar', 58, 'male', 'Follow-up for sugar and BP'],
  ['Sunita Devi', 45, 'female', 'Knee pain for two months'],
  ['Aarav Gupta', 6, 'male', 'Fever and cough since 3 days'],
  ['Priya Singh', 29, 'female', 'Routine pregnancy check-up'],
  ['Mohd. Salim', 63, 'male', 'Chest discomfort on walking'],
  ['Kavya Reddy', 34, 'female', 'Recurring headaches'],
  ['Vijay Yadav', 41, 'male', 'Ear pain and blocked nose'],
  ['Anita Sharma', 52, 'female', 'Thyroid report review'],
  ['Rahul Verma', 37, 'male', 'Lower back pain'],
  ['Meena Patel', 67, 'female', 'Breathlessness at night'],
  ['Arjun Mishra', 24, 'male', 'Sports injury, ankle swelling'],
  ['Neha Joshi', 31, 'female', 'Abdominal pain'],
  ['Suresh Chauhan', 49, 'male', 'Health check-up'],
  ['Pooja Thakur', 27, 'female', 'Skin allergy'],
  ['Deepak Saini', 55, 'male', 'Ultrasound advised by family doctor'],
  ['Lakshmi Iyer', 72, 'female', 'Cataract consultation'],
  ['Imran Khan', 39, 'male', 'Acidity and indigestion'],
  ['Ritu Bansal', 44, 'female', 'Second opinion on surgery'],
];

export async function seedExtra() {
  if (await Purchase.exists({})) {
    console.log('[seed:extra] Purchases already exist — skipping extra demo records.');
    return false;
  }
  const admin = (await User.findOne({ role: 'admin' }).lean()) || { name: 'Hospital Admin', role: 'admin' };
  const now = Date.now();

  // Opening stock is older than this week's activity.
  await StockMovement.collection.updateMany({ reason: 'opening', reference: 'Opening stock (demo)' }, { $set: { createdAt: new Date(now - 30 * DAY), updatedAt: new Date(now - 30 * DAY) } });

  /* ---------- Appointments: last 6 days to next 6 days ---------- */
  const doctors = await Doctor.find({ active: true }).lean();
  let p = 0;
  for (let offset = -6; offset <= 6; offset++) {
    const date = istDate(new Date(now + offset * DAY));
    const wd = weekday(date);
    const sitting = doctors.filter((d) => !d.onLeave && d.schedule?.some((s) => s.day === wd));
    const perDay = offset === 0 ? 4 : offset < 0 ? 2 : 1;
    for (let k = 0; k < Math.min(perDay, sitting.length); k++) {
      const doc = pick(sitting, k + offset + 6);
      const sess = doc.schedule.find((s) => s.day === wd);
      const slots = buildSlots(sess.start, sess.end, doc.slotMinutes || 15);
      const [name, age, gender, msg] = pick(PATIENTS, p++);
      const status = offset < 0 ? pick(['completed', 'completed', 'completed', 'no-show', 'cancelled'], p) : offset === 0 ? pick(['confirmed', 'pending', 'completed'], k) : pick(['pending', 'confirmed'], p);
      const a = await Appointment.create({
        patientName: name,
        phone: `98${String(76500100 + p).padStart(8, '0')}`,
        email: k % 2 ? `${name.split(' ')[0].toLowerCase()}@example.com` : '',
        age,
        gender,
        department: doc.department,
        doctor: doc._id,
        date,
        slot: pick(slots, k * 3 + 1),
        message: msg,
        status,
        source: p % 4 === 0 ? 'phone' : 'website',
        adminNote: status === 'cancelled' ? 'Patient called to cancel.' : status === 'no-show' ? 'Did not arrive. Called, no answer.' : '',
      });
      await backdate(Appointment, a._id, new Date(now + Math.min(offset, 0) * DAY - (2 + k) * 3600e3));
    }
  }

  /* ---------- Enquiries ---------- */
  const enquiries = [
    ['Manish Agarwal', '9876501201', 'Insurance / cashless', 'Is cashless treatment available with Star Health? My father needs knee replacement.', 'new', 0],
    ['Shalini Rao', '9876501202', 'Health check-up packages', 'Please share the full body check-up packages for women above 40 and the price.', 'new', 1],
    ['Gaurav Jain', '9876501203', 'Reports', 'I gave a blood sample yesterday. When will the thyroid report be ready, and can I get it on WhatsApp?', 'read', 1],
    ['Farah Naaz', '9876501204', 'Appointment', 'Does Dr. Shashi Srivastava see patients on Sunday? I need an evening appointment.', 'resolved', 2],
    ['Harish Pandey', '9876501205', 'Billing', 'Need a duplicate bill for my mother’s admission last month for insurance reimbursement.', 'resolved', 4],
    ['Kiran Desai', '9876501206', 'Feedback', 'Very good care in the ward. Nursing staff were kind and helpful. Thank you to the whole team.', 'read', 5],
  ];
  for (const [name, phone, subject, message, status, daysAgo] of enquiries) {
    const e = await Enquiry.create({ name, phone, email: `${name.split(' ')[0].toLowerCase()}@example.com`, subject, message, status, adminNote: status === 'resolved' ? 'Called back and resolved.' : '' });
    await backdate(Enquiry, e._id, new Date(now - daysAgo * DAY - 3 * 3600e3));
  }

  /* ---------- Supplier purchases (each line is a stock-in) ---------- */
  const suppliers = await Supplier.find().lean();
  const meds = await Medicine.find({ active: true }).sort('name').lean();
  const byName = (n) => meds.find((m) => m.name === n);
  const invoices = [
    { inv: 'MS/2026/1182', daysAgo: 24, lines: [['Dolo 650', 200], ['Pan-D', 120], ['Azithral 500', 60], ['Cetzine', 150]] },
    { inv: 'PH-44871', daysAgo: 12, lines: [['Normal Saline 500 ml', 200], ['Ceftriaxone 1g Injection', 80], ['Disposable Syringe 5 ml', 500]] },
    { inv: 'INV-90315', daysAgo: 3, lines: [['Telma 40', 60], ['Ondem Syrup', 40], ['Glycomet 500', 150], ['Shelcal 500', 80]] },
  ];
  for (const [n, inv] of invoices.entries()) {
    const sup = pick(suppliers, n);
    const when = new Date(now - inv.daysAgo * DAY);
    const purchase = new Purchase({ supplier: sup?._id, supplierName: sup?.name, invoiceNo: inv.inv, invoiceDate: when, user: admin._id, userName: admin.name, items: [] });
    let subtotal = 0;
    let gstAmount = 0;
    for (const [i, [medName, qty]] of inv.lines.entries()) {
      const med = byName(medName);
      if (!med) continue;
      const batchNo = `${med.name.replace(/[^A-Z]/gi, '').slice(0, 3).toUpperCase()}${2700 + n * 10 + i}`;
      const expiryDate = new Date(now + (18 + i * 4) * 30 * DAY);
      const batch = await Batch.create({ medicine: med._id, batchNo, mfgDate: new Date(now - 60 * DAY), expiryDate, quantity: qty, initialQuantity: qty, purchasePrice: med.purchasePrice, mrp: med.mrp, supplier: sup?._id });
      const balance = await refreshTotal(med._id);
      const mv = await StockMovement.create({ medicine: med._id, medicineName: med.name, batch: batch._id, batchNo, type: 'in', reason: 'purchase', quantity: qty, balanceAfter: balance, reference: `Invoice ${inv.inv}`, purchase: purchase._id, user: admin._id, userName: admin.name });
      await backdate(StockMovement, mv._id, when);
      const amount = qty * (med.purchasePrice || 0);
      subtotal += amount;
      gstAmount += (amount * (med.gst || 0)) / 100;
      purchase.items.push({ medicine: med._id, medicineName: med.name, batchNo, mfgDate: batch.mfgDate, expiryDate, quantity: qty, purchasePrice: med.purchasePrice, mrp: med.mrp, gst: med.gst, amount });
    }
    purchase.subtotal = Math.round(subtotal * 100) / 100;
    purchase.gstAmount = Math.round(gstAmount * 100) / 100;
    purchase.total = Math.round((subtotal + gstAmount) * 100) / 100;
    await purchase.save();
    await backdate(Purchase, purchase._id, when);
    await log(admin, 'purchase', 'Purchase', purchase._id, `Purchase ${inv.inv} from ${sup?.name}: ${purchase.items.length} items, ₹${purchase.total}`, when);
  }

  /* ---------- Medicine issues and sales (FEFO) ---------- */
  const issues = [
    ['Dolo 650', 20, 'sale', 'Bill #OP-2231', 6],
    ['Pan-D', 10, 'sale', 'Bill #OP-2240', 6],
    ['Normal Saline 500 ml', 24, 'issue', 'Ward 2 (General)', 5],
    ['Ceftriaxone 1g Injection', 12, 'issue', 'Ward', 5],
    ['Disposable Syringe 5 ml', 100, 'issue', 'Emergency', 4],
    ['Azithral 500', 6, 'sale', 'Bill #OP-2288', 4],
    ['Calpol Syrup', 5, 'sale', 'Bill #OP-2301', 3],
    ['Insulin Actrapid', 4, 'issue', 'Ward', 3],
    ['ORS Electral', 30, 'issue', 'Paediatric ward', 2],
    ['Amlong 5', 12, 'sale', 'Bill #OP-2342', 2],
    ['Asthalin Inhaler', 2, 'sale', 'Bill #OP-2350', 1],
    ['Ringer Lactate 500 ml', 10, 'issue', 'OT', 1],
    ['Cetzine', 15, 'sale', 'Bill #OP-2377', 0],
    ['Dolo 650', 30, 'issue', 'Ward 1 (Female)', 0],
  ];
  for (const [medName, want, reason, reference, daysAgo] of issues) {
    const med = byName(medName);
    if (!med) continue;
    const when = new Date(now - daysAgo * DAY - 5 * 3600e3);
    const batches = await Batch.find({ medicine: med._id, quantity: { $gt: 0 }, expiryDate: { $gte: new Date() } }).sort('expiryDate');
    let qty = Math.min(want, batches.reduce((s, b) => s + b.quantity, 0));
    if (qty < 1) continue;
    const moves = [];
    for (const b of batches) {
      if (qty <= 0) break;
      const take = Math.min(b.quantity, qty);
      await Batch.updateOne({ _id: b._id }, { $inc: { quantity: -take } });
      qty -= take;
      moves.push({ b, take });
    }
    const balance = await refreshTotal(med._id);
    for (const m of moves) {
      const mv = await StockMovement.create({ medicine: med._id, medicineName: med.name, batch: m.b._id, batchNo: m.b.batchNo, type: 'out', reason, quantity: m.take, balanceAfter: balance, reference, user: admin._id, userName: admin.name });
      await backdate(StockMovement, mv._id, when);
    }
    await log(admin, 'stock-out', 'Medicine', med._id, `${reason === 'sale' ? 'Sold' : 'Issued'} ${want} ${med.unit} of ${med.name} (${reference})`, when);
  }

  /* ---------- One expired batch still on the shelf (shows in expiry alerts) ---------- */
  const old = byName('Montair LC') || meds[0];
  if (old) {
    const batch = await Batch.create({ medicine: old._id, batchNo: 'MON2519', mfgDate: new Date(now - 750 * DAY), expiryDate: new Date(now - 20 * DAY), quantity: 14, initialQuantity: 50, purchasePrice: old.purchasePrice, mrp: old.mrp, supplier: suppliers[0]?._id });
    const balance = await refreshTotal(old._id);
    const mv = await StockMovement.create({ medicine: old._id, medicineName: old.name, batch: batch._id, batchNo: batch.batchNo, type: 'in', reason: 'opening', quantity: 14, balanceAfter: balance, reference: 'Old stock (demo)', userName: 'System' });
    await backdate(StockMovement, mv._id, new Date(now - 30 * DAY));
  }

  /* ---------- A few content edits in the activity log ---------- */
  const edited = doctors.find((d) => d.schedule?.length) || doctors[0];
  const entries = [
    ['login', 'User', admin._id, `${admin.name} logged in`, 7],
    ['update', 'Settings', null, 'Updated site settings', 7],
    ['create', 'BlogPost', null, 'Created blog post “Dengue season: warning signs you should not ignore”', 3],
    ['update', 'Doctor', edited?._id, `Updated OPD timings for ${edited?.name || 'a doctor'}`, 2],
    ['update', 'Appointment', null, 'Confirmed 3 appointments for tomorrow', 1],
    ['create', 'Announcement', null, 'Created announcement “Free health check-up camp”', 1],
  ];
  for (const [action, entity, id, summary, daysAgo] of entries) await log(admin, action, entity, id, summary, new Date(now - daysAgo * DAY));

  console.log('[seed:extra] Added appointments, enquiries, purchases, stock movements, an expired batch and activity log entries.');
  return true;
}
