import { Router } from 'express';
import { protect, allow, ROLE } from '../middleware/auth.js';
import { HttpError } from '../middleware/error.js';
import { q, uploadImage, checkUploadedFile } from '../middleware/security.js';
import { Settings } from '../models/Settings.js';
import { User, ROLES, USER_SYSTEM_FIELDS } from '../models/User.js';
import { Doctor, Department, Testimonial } from '../models/content.js';
import { Appointment, Enquiry, ActivityLog } from '../models/requests.js';
import { Medicine, Batch } from '../models/inventory.js';
import { uploadBuffer, cloudinaryReady } from '../config/cloudinary.js';
import { logActivity } from '../utils/activity.js';
import { crudRouter } from '../utils/crud.js';
import { istDate } from '../utils/dates.js';
import { complianceGaps, missingPriceFilter } from '../utils/pharmacy.js';

const router = Router();
router.use(protect);

/* Dashboard summary */
router.get('/dashboard', async (req, res) => {
  const today = istDate();
  const settings = await Settings.get();
  const alertDays = settings.inventory?.expiryAlertDays ?? 90;
  const soon = new Date(Date.now() + alertDays * 864e5);
  const canContent = ROLE.CONTENT.includes(req.user.role);

  const week = [...Array(7)].map((_, i) => istDate(new Date(Date.now() - (6 - i) * 864e5)));
  const [
    apptToday,
    apptPending,
    enquiriesNew,
    doctors,
    departments,
    medicines,
    lowStock,
    lowStockCount,
    expiring,
    expiringCount,
    expiredCount,
    recentAppointments,
    perDay,
    stockValue,
    missingPrices,
    feedbackNew,
  ] = await Promise.all([
    Appointment.countDocuments({ date: today, status: { $ne: 'cancelled' } }),
    Appointment.countDocuments({ status: 'pending' }),
    Enquiry.countDocuments({ status: 'new' }),
    Doctor.countDocuments({ active: true }),
    Department.countDocuments({ active: true }),
    Medicine.countDocuments({ active: true }),
    Medicine.find({ active: true, $expr: { $lte: ['$totalStock', '$reorderLevel'] } }).select('name strength totalStock reorderLevel unit').sort('totalStock').limit(8).lean(),
    Medicine.countDocuments({ active: true, $expr: { $lte: ['$totalStock', '$reorderLevel'] } }),
    Batch.find({ quantity: { $gt: 0 }, expiryDate: { $gte: new Date(), $lte: soon } }).populate('medicine', 'name strength').sort('expiryDate').limit(8).lean(),
    Batch.countDocuments({ quantity: { $gt: 0 }, expiryDate: { $gte: new Date(), $lte: soon } }),
    Batch.countDocuments({ quantity: { $gt: 0 }, expiryDate: { $lt: new Date() } }),
    canContent
      ? Appointment.find().sort('-createdAt').limit(6).populate('doctor', 'name').populate('department', 'name').lean()
      : [],
    Appointment.aggregate([{ $match: { date: { $in: week } } }, { $group: { _id: '$date', count: { $sum: 1 } } }]),
    Batch.aggregate([
      { $match: { quantity: { $gt: 0 } } },
      { $group: { _id: null, value: { $sum: { $multiply: ['$quantity', { $ifNull: ['$purchasePrice', 0] }] } } } },
    ]),
    Medicine.countDocuments(missingPriceFilter),
    Testimonial.countDocuments({ source: 'patient', createdAt: { $gte: new Date(Date.now() - 7 * 864e5) } }),
  ]);
  const map = Object.fromEntries(perDay.map((p) => [p._id, p.count]));
  res.json({
    today,
    counts: { apptToday, apptPending, enquiriesNew, feedbackNew, doctors, departments, medicines, lowStockCount, expiringCount, expiredCount },
    stockValue: stockValue[0]?.value || 0,
    alertDays,
    lowStock,
    expiring,
    recentAppointments,
    appointmentsWeek: week.map((d) => ({ date: d, count: map[d] || 0 })),
    fsda: complianceGaps(settings, { medicines, missingPrices }),
  });
});

/* Settings */
router.put('/settings', allow(...ROLE.ADMIN), async (req, res) => {
  const doc = await Settings.get();
  const body = { ...req.body };
  delete body._id;
  delete body.key;
  delete body.createdAt;
  delete body.updatedAt;
  delete body.__v;
  delete body.id;
  doc.set(body);
  await doc.save();
  logActivity(req, 'update', 'Settings', doc._id, 'Updated site settings');
  res.json(doc);
});

/* File upload -> Cloudinary */
router.get('/upload/status', (_req, res) => res.json({ ready: cloudinaryReady }));
router.post('/upload', uploadImage.single('file'), async (req, res) => {
  if (!req.file) throw new HttpError(400, 'Choose a file to upload.');
  checkUploadedFile(req.file);
  const folder = /^[a-z-]{1,30}$/.test(q(req, 'folder')) ? q(req, 'folder') : 'misc';
  const result = await uploadBuffer(req.file.buffer, { folder });
  logActivity(req, 'upload', 'File', result.public_id, `Uploaded ${req.file.originalname}`);
  res.status(201).json({ url: result.secure_url, publicId: result.public_id, width: result.width, height: result.height, type: result.resource_type });
});

/* Activity log */
router.get('/activity', allow(...ROLE.ADMIN), async (req, res) => {
  const page = Math.max(1, parseInt(q(req, 'page'), 10) || 1);
  const limit = 50;
  const filter = {};
  if (q(req, 'entity')) filter.entity = q(req, 'entity');
  if (q(req, 'action')) filter.action = q(req, 'action');
  const [items, total] = await Promise.all([
    ActivityLog.find(filter).sort('-createdAt').skip((page - 1) * limit).limit(limit).lean(),
    ActivityLog.countDocuments(filter),
  ]);
  res.json({ items, total, page, pages: Math.ceil(total / limit) || 1 });
});

/* Staff accounts (admin only) */
router.use(
  '/users',
  allow(...ROLE.ADMIN),
  crudRouter(User, {
    publicRead: false,
    readRoles: ROLE.ADMIN,
    writeRoles: ROLE.ADMIN,
    searchFields: ['name', 'email'],
    filters: ['role'],
    sort: 'name',
    activeField: null,
    protectedFields: USER_SYSTEM_FIELDS,
    select: '-tokenVersion',
    label: (d) => d.email,
    extend: (r) => {
      r.get('/roles', (_req, res) => res.json(ROLES));
      // Never allow an admin to lock themselves out.
      r.use('/:id', (req, _res, next) => {
        if (String(req.params.id) === String(req.user._id) && (req.method === 'DELETE' || (req.method === 'PUT' && (req.body?.role && req.body.role !== 'admin' || req.body?.active === false))))
          return next(new HttpError(400, 'You cannot remove, disable or demote your own account.'));
        if (req.method === 'PUT' && !req.body?.password) delete req.body.password;
        next();
      });
    },
  })
);

export default router;
