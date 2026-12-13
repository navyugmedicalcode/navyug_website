import { Router } from 'express';
import mongoose from 'mongoose';
import { Settings } from '../models/Settings.js';
import {
  Department,
  Doctor,
  Treatment,
  Equipment,
  Banner,
  Testimonial,
  BlogPost,
  Announcement,
  Partner,
  Faq,
} from '../models/content.js';
import { Appointment, Enquiry } from '../models/requests.js';
import { Medicine } from '../models/inventory.js';
import { HttpError } from '../middleware/error.js';
import { formLimiter, q } from '../middleware/security.js';
import { istDate, istTime, weekday, isDateStr, buildSlots } from '../utils/dates.js';
import { escapeRegex } from '../utils/slugify.js';
import { notifyHospital, sendMail, tableEmail } from '../config/mailer.js';
import { env } from '../config/env.js';
import { RX, isEmail, isMobile, normaliseMobile } from '../utils/validators.js';
import { FSDA_ORDER, disclosureRow, lastUpdated, pharmacyInfo, priceListTable } from '../utils/pharmacy.js';
import { sendReport } from '../utils/reports.js';

const router = Router();

const PUBLIC_REVIEW = 'name location treatment message rating photo createdAt';
const DOCTOR_CARD = 'name slug photo department designation qualification specialisation experience languages schedule onLeave leaveFrom leaveTo leaveNote available consultationFee';

const nowActive = () => {
  const now = new Date();
  return {
    active: true,
    $and: [
      { $or: [{ startsAt: null }, { startsAt: { $lte: now } }] },
      { $or: [{ endsAt: null }, { endsAt: { $gte: now } }] },
    ],
  };
};

/** Doctors sitting in OPD on a date, with their session for that day. */
async function opdForDate(dateStr) {
  const day = weekday(dateStr);
  const doctors = await Doctor.find({ active: true, 'schedule.day': day })
    .select(DOCTOR_CARD)
    .populate('department', 'name slug icon')
    .sort('order name');
  const time = istTime();
  const isToday = dateStr === istDate();
  return doctors
    .map((d) => {
      const sessions = d.schedule.filter((s) => s.day === day).sort((a, b) => a.start.localeCompare(b.start));
      const onLeave = d.isOnLeave(dateStr) || !d.available;
      let status = 'later';
      if (onLeave) status = 'leave';
      else if (isToday && sessions.some((s) => time >= s.start && time < s.end)) status = 'in';
      else if (isToday && sessions.every((s) => time >= s.end)) status = 'done';
      return {
        _id: d._id,
        name: d.name,
        slug: d.slug,
        photo: d.photo,
        specialisation: d.specialisation,
        qualification: d.qualification,
        department: d.department,
        sessions: sessions.map((s) => ({ start: s.start, end: s.end, room: s.room })),
        status,
        leaveNote: onLeave ? d.leaveNote : undefined,
      };
    })
    .sort((a, b) => (a.sessions[0]?.start || '').localeCompare(b.sessions[0]?.start || ''));
}

/* Site settings (public) */
router.get('/settings', async (_req, res) => {
  res.json(await Settings.get());
});

/* Everything the home page needs in one request */
router.get('/home', async (_req, res) => {
  const today = istDate();
  const [settings, banners, departments, doctors, testimonials, partners, posts, announcements, opd] = await Promise.all([
    Settings.get(),
    Banner.find({ active: true }).sort('order').lean(),
    Department.find({ active: true }).sort('-featured order name').limit(12).lean(),
    Doctor.find({ active: true }).select(`${DOCTOR_CARD} featured`).populate('department', 'name slug').sort('-featured order name').limit(16).lean(),
    Testimonial.find({ active: true }).select(PUBLIC_REVIEW).sort('order -createdAt').limit(9).lean(),
    Partner.find({ active: true }).sort('type order').lean(),
    BlogPost.find({ active: true }).select('-content').sort('-publishedAt').limit(3).lean(),
    Announcement.find(nowActive()).sort('-createdAt').limit(5).lean(),
    opdForDate(today),
  ]);
  res.json({ settings, banners, departments, doctors, testimonials, partners, posts, announcements, opd: { date: today, time: istTime(), doctors: opd } });
});

/* OPD board for any date */
router.get('/opd', async (req, res) => {
  const date = isDateStr(q(req, 'date')) ? q(req, 'date') : istDate();
  res.json({ date, time: istTime(), doctors: await opdForDate(date) });
});

/* Active announcements */
router.get('/announcements', async (_req, res) => {
  res.json(await Announcement.find(nowActive()).sort('-createdAt').lean());
});

/* Site-wide search: doctors, departments, treatments */
router.get('/search', async (req, res) => {
  const term = q(req, 'q', 80);
  if (term.length < 2) return res.json({ doctors: [], departments: [], treatments: [] });
  const rx = { $regex: escapeRegex(term), $options: 'i' };
  const [doctors, departments, treatments] = await Promise.all([
    Doctor.find({ active: true, $or: [{ name: rx }, { specialisation: rx }, { expertise: rx }] })
      .select('name slug photo specialisation')
      .limit(6)
      .lean(),
    Department.find({ active: true, $or: [{ name: rx }, { shortDescription: rx }, { services: rx }] })
      .select('name slug icon')
      .limit(6)
      .lean(),
    Treatment.find({ active: true, $or: [{ name: rx }, { symptoms: rx }] })
      .select('name slug department')
      .populate('department', 'name')
      .limit(6)
      .lean(),
  ]);
  res.json({ doctors, departments, treatments });
});

/* Department detail with its doctors, treatments and equipment */
router.get('/departments/:slug', async (req, res) => {
  const dept = await Department.findOne({ slug: req.params.slug, active: true }).lean();
  if (!dept) throw new HttpError(404, 'Department not found.');
  const [doctors, treatments, equipment] = await Promise.all([
    Doctor.find({ department: dept._id, active: true }).select(DOCTOR_CARD).sort('order name').lean(),
    Treatment.find({ department: dept._id, active: true }).select('name slug shortDescription symptoms').sort('name').lean(),
    Equipment.find({ department: dept._id, active: true }).select('name slug image purpose').sort('order').lean(),
  ]);
  res.json({ ...dept, doctors, treatments, equipment });
});

/* Treatment detail with doctors and equipment */
router.get('/treatments/:slug', async (req, res) => {
  const t = await Treatment.findOne({ slug: req.params.slug, active: true }).populate('department', 'name slug').lean();
  if (!t) throw new HttpError(404, 'Treatment not found.');
  const [doctors, equipment] = await Promise.all([
    Doctor.find({ active: true, $or: [{ treatments: t._id }, ...(t.department ? [{ department: t.department._id }] : [])] })
      .select(DOCTOR_CARD)
      .limit(6)
      .lean(),
    Equipment.find({ active: true, treatments: t._id }).select('name slug image purpose').lean(),
  ]);
  res.json({ ...t, doctors, equipment });
});

/* Doctor detail */
router.get('/doctors/:slug', async (req, res) => {
  const key = req.params.slug;
  const where = mongoose.isValidObjectId(key) ? { _id: key } : { slug: key };
  const doc = await Doctor.findOne({ ...where, active: true })
    .populate('department', 'name slug')
    .populate('treatments', 'name slug shortDescription')
    .lean();
  if (!doc) throw new HttpError(404, 'Doctor not found.');
  res.json(doc);
});

/* Free appointment slots for a doctor on a date */
router.get('/doctors/:id/slots', async (req, res) => {
  const date = q(req, 'date');
  if (!isDateStr(date)) throw new HttpError(400, 'Choose a valid date.');
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(400, 'Invalid doctor.');
  const doctor = await Doctor.findOne({ _id: req.params.id, active: true });
  if (!doctor) throw new HttpError(404, 'Doctor not found.');
  res.json(await slotsFor(doctor, date));
});

async function slotsFor(doctor, date) {
  const day = weekday(date);
  const sessions = doctor.schedule.filter((s) => s.day === day);
  if (!doctor.available || doctor.isOnLeave(date))
    return { date, onLeave: true, note: doctor.leaveNote || 'Doctor is not available on this date.', slots: [] };
  if (!sessions.length) return { date, onLeave: false, note: 'No OPD on this day.', slots: [] };

  const booked = await Appointment.find({ doctor: doctor._id, date, status: { $nin: ['cancelled'] } }).select('slot').lean();
  const taken = new Set(booked.map((b) => b.slot));
  const isToday = date === istDate();
  const now = istTime();
  const slots = sessions
    .sort((a, b) => a.start.localeCompare(b.start))
    .flatMap((s) => buildSlots(s.start, s.end, doctor.slotMinutes || 15))
    .map((time) => ({ time, available: !taken.has(time) && !(isToday && time <= now) }));
  return { date, onLeave: false, slots };
}

/* Book an appointment */
const emailOk = (e) => !e || isEmail(e);
const nameOk = (n) => RX.personName.test(n);
const str = (v, max = 500) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const ENQUIRY_SUBJECTS = ['Appointment', 'Health check-up packages', 'Reports', 'Insurance / cashless', 'Billing', 'Feedback', 'Other'];
const LINKS = /(https?:\/\/|www\.)/gi;

/**
 * Hidden "confirm_url" field: people never see it, simple bots fill every field.
 * When it is filled we answer as if it worked but save nothing.
 */
const isBot = (b) => typeof b?.confirm_url === 'string' && b.confirm_url.trim() !== '';

router.post('/appointments', formLimiter, async (req, res) => {
  const b = req.body || {};
  if (isBot(b)) return res.status(201).json({ refNo: `NMC-${Date.now().toString(36).toUpperCase()}`, date: str(b.date, 10), slot: str(b.slot, 5) });
  const ageRaw = b.age === '' || b.age === null || b.age === undefined ? undefined : Number(b.age);
  const data = {
    patientName: str(b.patientName, 100).replace(/\s+/g, ' '),
    phone: str(b.phone, 20),
    email: str(b.email, 120).toLowerCase(),
    age: ageRaw,
    gender: ['male', 'female', 'other'].includes(b.gender) ? b.gender : '',
    date: str(b.date, 20),
    slot: str(b.slot, 20), // checked against HH:MM below, never silently cut down
    message: str(b.message, 1000),
  };
  const errors = {};
  if (data.patientName.length < 2) errors.patientName = 'Enter the patient name.';
  else if (!nameOk(data.patientName)) errors.patientName = 'Use letters, spaces and dots only.';
  if (!isMobile(data.phone)) errors.phone = 'Enter a valid 10-digit mobile number.';
  if (!emailOk(data.email)) errors.email = 'Enter a valid email or leave it blank.';
  if (data.age !== undefined && (!Number.isInteger(data.age) || data.age < 0 || data.age > 120)) errors.age = 'Enter age in years (0–120).';
  if (data.slot && !RX.time.test(data.slot)) errors.slot = 'Choose a time slot from the list.';
  if ((data.message.match(LINKS) || []).length > 1) errors.message = 'Please remove the web links from your message.';
  const today = istDate();
  const max = istDate(new Date(Date.now() + 60 * 864e5));
  if (!isDateStr(data.date) || data.date < today || data.date > max) errors.date = 'Choose a date within the next 60 days.';

  let doctor = null;
  let department = null;
  if (b.doctor && mongoose.isValidObjectId(b.doctor)) doctor = await Doctor.findOne({ _id: b.doctor, active: true });
  if (b.department && mongoose.isValidObjectId(b.department)) department = await Department.findOne({ _id: b.department, active: true });
  if (doctor && !department && doctor.department) department = await Department.findById(doctor.department);
  if (!doctor && !department) errors.department = 'Choose a department or doctor.';

  if (doctor && !errors.date) {
    const { slots, onLeave, note } = await slotsFor(doctor, data.date);
    if (onLeave || !slots.length) errors.date = note || 'Doctor is not available on this date.';
    else if (!data.slot) errors.slot = 'Choose a time slot.';
    else if (!slots.find((s) => s.time === data.slot && s.available)) errors.slot = 'That slot was just taken. Please choose another.';
  }
  if (Object.keys(errors).length) throw new HttpError(400, 'Please check the highlighted fields.', errors);

  // Stop the same number flooding the front desk: one open request per day, five upcoming in total.
  const mobile = normaliseMobile(data.phone);
  data.phone = mobile; // saved as 10 digits so repeat requests are easy to spot
  const phoneMatch = { phone: { $regex: `${mobile.slice(-10)}$` }, status: { $in: ['pending', 'confirmed'] } };
  const [sameDay, upcoming] = await Promise.all([
    Appointment.countDocuments({ ...phoneMatch, date: data.date, ...(doctor ? { doctor: doctor._id } : { department: department?._id }) }),
    Appointment.countDocuments({ ...phoneMatch, date: { $gte: today } }),
  ]);
  if (sameDay) throw new HttpError(409, 'We already have a request from this mobile number for that day. Our front desk will call you to confirm.');
  if (upcoming >= 5) throw new HttpError(429, 'This mobile number already has several upcoming requests. Please call the front desk to book more.');

  const appt = await Appointment.create({ ...data, doctor: doctor?._id, department: department?._id });
  const rows = [
    ['Reference', appt.refNo],
    ['Patient', data.patientName],
    ['Phone', data.phone],
    ['Email', data.email],
    ['Age / Gender', [data.age, data.gender].filter(Boolean).join(' / ')],
    ['Department', department?.name],
    ['Doctor', doctor?.name],
    ['Date', data.date],
    ['Time', data.slot],
    ['Message', data.message],
  ];
  notifyHospital(`New appointment request ${appt.refNo}`, tableEmail('New appointment request', rows, `Manage it in the admin panel: ${env.siteUrl}/admin/appointments`), data.email || undefined);
  if (data.email)
    sendMail({
      to: data.email,
      subject: `Appointment request received — ${appt.refNo}`,
      html: tableEmail('We have received your appointment request', rows, 'Our front desk will call you to confirm. For emergencies call our 24×7 number.'),
    });
  res.status(201).json({ refNo: appt.refNo, date: appt.date, slot: appt.slot, doctor: doctor?.name, department: department?.name });
});

/* Contact enquiry */
router.post('/enquiries', formLimiter, async (req, res) => {
  const b = req.body || {};
  if (isBot(b)) return res.status(201).json({ ok: true });
  const data = { name: str(b.name, 100).replace(/\s+/g, ' '), phone: str(b.phone, 20), email: str(b.email, 120).toLowerCase(), subject: str(b.subject, 150), message: str(b.message, 2000) };
  const errors = {};
  if (data.name.length < 2) errors.name = 'Enter your name.';
  else if (!nameOk(data.name)) errors.name = 'Use letters, spaces and dots only.';
  if (!data.phone && !data.email) errors.phone = 'Give a phone number or email so we can reply.';
  if (data.phone && !isMobile(data.phone)) errors.phone = 'Enter a valid 10-digit mobile number.';
  if (!emailOk(data.email)) errors.email = 'Enter a valid email.';
  if (data.subject && !ENQUIRY_SUBJECTS.includes(data.subject)) data.subject = 'Other';
  if (data.message.length < 5) errors.message = 'Write a short message.';
  else if ((data.message.match(LINKS) || []).length > 2) errors.message = 'Please remove the web links from your message.';
  if (Object.keys(errors).length) throw new HttpError(400, 'Please check the highlighted fields.', errors);
  const enq = await Enquiry.create(data);
  notifyHospital(`Website enquiry: ${data.subject || data.name}`, tableEmail('New website enquiry', Object.entries(data)), data.email || undefined);
  res.status(201).json({ ok: true, id: enq._id });
});

/*
 * Patient feedback. Reviews sent here are saved as testimonials marked
 * source: 'patient' and appear on the website straight away (the client's
 * requirement); staff can hide or delete any of them in Admin → Testimonials.
 */
router.get('/feedback', async (req, res) => {
  const page = Math.max(1, Math.min(500, parseInt(q(req, 'page'), 10) || 1));
  const limit = 12;
  const filter = { active: true };
  const [items, total, stats] = await Promise.all([
    Testimonial.find(filter).select(PUBLIC_REVIEW).sort('-createdAt').skip((page - 1) * limit).limit(limit).lean(),
    Testimonial.countDocuments(filter),
    Testimonial.aggregate([{ $match: filter }, { $group: { _id: '$rating', count: { $sum: 1 } } }]),
  ]);
  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  for (const s of stats) if (breakdown[s._id] !== undefined) breakdown[s._id] = s.count;
  const count = Object.values(breakdown).reduce((a, b) => a + b, 0);
  const average = count ? Math.round((Object.entries(breakdown).reduce((a, [r, n]) => a + r * n, 0) / count) * 10) / 10 : 0;
  res.json({ items, total, page, pages: Math.max(1, Math.ceil(total / limit)), summary: { average, count, breakdown } });
});

router.post('/feedback', formLimiter, async (req, res) => {
  const b = req.body || {};
  if (isBot(b)) return res.status(201).json({ ok: true });
  const rating = Number(b.rating);
  const data = {
    name: str(b.name, 80).replace(/\s+/g, ' '),
    phone: str(b.phone, 20),
    location: str(b.location, 80).replace(/\s+/g, ' '),
    treatment: str(b.treatment, 80).replace(/\s+/g, ' '),
    message: str(b.message, 1000).replace(/\n{3,}/g, '\n\n'),
    rating,
  };
  const errors = {};
  if (data.name.length < 2) errors.name = 'Enter your name.';
  else if (!nameOk(data.name)) errors.name = 'Use letters, spaces and dots only.';
  if (data.phone && !isMobile(data.phone)) errors.phone = 'Enter a valid 10-digit mobile number, or leave it empty.';
  if (data.location && !/^[\p{L}\p{M}\d .,'()-]{2,80}$/u.test(data.location)) errors.location = 'Use letters and numbers only.';
  if (data.treatment && !/^[\p{L}\p{M}\d .,'&()/+-]{2,80}$/u.test(data.treatment)) errors.treatment = 'Use letters and numbers only.';
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) errors.rating = 'Choose a rating from 1 to 5 stars.';
  if (data.message.length < 10) errors.message = 'Write at least a line about your experience.';
  else if (LINKS.test(data.message)) errors.message = 'Please remove web links from your feedback.';
  LINKS.lastIndex = 0;
  if (b.consent !== true) errors.consent = 'Please agree to show your feedback on the website.';
  if (Object.keys(errors).length) throw new HttpError(400, 'Please check the highlighted fields.', errors);
  if (data.phone) data.phone = normaliseMobile(data.phone);
  const review = await Testimonial.create({ ...data, source: 'patient', active: true, order: 0 });
  notifyHospital(
    `New patient feedback: ${'★'.repeat(rating)} from ${data.name}`,
    tableEmail('New feedback from the website', [['Name', data.name], ['Rating', `${rating} / 5`], ['Mobile', data.phone || '—'], ['Town', data.location || '—'], ['Treatment', data.treatment || '—'], ['Feedback', data.message]])
  );
  res.status(201).json({ ok: true, id: review._id });
});

/*
 * Hospital pharmacy disclosure (FSDA UP order, 1 October 2026).
 * Every active medicine is listed with brand, generic name, manufacturer,
 * purchase price, sale price, MRP and stock. Public, no login.
 */
const SORTS = { name: 'name', generic: 'genericName name', manufacturer: 'manufacturer name' };

router.get('/medicines', async (req, res) => {
  const settings = await Settings.get();
  const filter = { active: true };
  const term = q(req, 'q', 80);
  if (term) {
    const rx = { $regex: escapeRegex(term), $options: 'i' };
    filter.$or = [{ name: rx }, { genericName: rx }, { brand: rx }, { manufacturer: rx }];
  }
  if (q(req, 'category', 80)) filter.category = q(req, 'category', 80);
  if (q(req, 'form', 40)) filter.form = q(req, 'form', 40);
  const page = Math.max(1, Math.min(1000, parseInt(q(req, 'page'), 10) || 1));
  const limit = 50;
  const [docs, total, categories, updated] = await Promise.all([
    Medicine.find(filter).sort(SORTS[q(req, 'sort')] || 'name').skip((page - 1) * limit).limit(limit).lean(),
    Medicine.countDocuments(filter),
    Medicine.distinct('category', { active: true }),
    lastUpdated(settings),
  ]);
  res.json({
    enabled: true,
    order: FSDA_ORDER,
    pharmacy: pharmacyInfo(settings),
    lastUpdated: updated,
    items: docs.map(disclosureRow),
    total,
    page,
    pages: Math.ceil(total / limit) || 1,
    categories: categories.filter(Boolean).sort(),
  });
});

/* The same list as a printable PDF or Excel file (for the counter display and inspections). */
router.get('/medicines/price-list', async (req, res) => {
  const format = q(req, 'format') === 'xlsx' ? 'xlsx' : 'pdf';
  const settings = await Settings.get();
  const info = pharmacyInfo(settings);
  const [meds, updated] = await Promise.all([Medicine.find({ active: true }).sort('name').limit(5000).lean(), lastUpdated(settings)]);
  const { columns, rows } = priceListTable(meds);
  const fmt = (d) => (d ? new Date(d).toLocaleDateString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'short', year: 'numeric' }) : '—');
  const subtitle = [
    info.name,
    info.licences.length ? `Drug licence: ${info.licences.map((l) => [l.form, l.number].filter(Boolean).join(' ')).join(', ')}` : null,
    info.pharmacists.length ? `Pharmacist: ${info.pharmacists.map((x) => [x.name, x.registrationNo && `Reg. ${x.registrationNo}`].filter(Boolean).join(', ')).join('; ')}` : null,
    `Updated ${fmt(updated)}`,
  ].filter(Boolean).join('   |   ');
  await sendReport(res, format, { title: 'Medicine price list (FSDA Uttar Pradesh order dated 1 Oct 2026)', subtitle, columns, rows, filename: `medicine-price-list-${istDate()}` });
});

/* FAQ grouped */
router.get('/faqs', async (_req, res) => {
  res.json(await Faq.find({ active: true }).sort('category order').lean());
});

/* Pages for the sitemap */

// Records with their own public page: when each last changed, plus the name, one-line summary and
// photo the website uses for image entries in /sitemap.xml and the notes in /llms.txt.
async function sitemapRecords() {
  const pick = (Model, fields, sort = 'order name') =>
    Model.find({ active: true }).select(`slug updatedAt ${fields} -_id`).sort(sort).lean();
  const dept = { path: 'department', select: 'name -_id' };
  const [departments, doctors, treatments, posts] = await Promise.all([
    pick(Department, 'name shortDescription image'),
    pick(Doctor, 'name photo designation qualification specialisation experience department').populate(dept),
    pick(Treatment, 'name shortDescription image department').populate(dept),
    pick(BlogPost, 'title excerpt coverImage category publishedAt', '-publishedAt'),
  ]);
  return { departments, doctors, treatments, posts };
}

// The website builds /sitemap.xml and /llms.txt from this (frontend/src/seo-files.js), with its own address.
router.get('/sitemap', async (_req, res) => {
  res.json(await sitemapRecords());
});

// Older XML version on the API's own address; the website's /sitemap.xml is the one to give Google.
router.get('/sitemap.xml', async (_req, res) => {
  const base = env.siteUrl;
  const statics = ['', 'about', 'departments', 'treatments', 'equipment', 'doctors', 'appointment', 'medicines', 'gallery', 'blog', 'insurance', 'feedback', 'faq', 'contact', 'privacy-policy', 'terms', 'disclaimer'];
  const { departments, doctors, treatments, posts } = await sitemapRecords();
  const url = (loc, d) => `<url><loc>${base}/${loc}</loc>${d ? `<lastmod>${new Date(d).toISOString().slice(0, 10)}</lastmod>` : ''}</url>`;
  const xml = `<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${[
    ...statics.map((s) => url(s)),
    ...departments.map((d) => url(`departments/${d.slug}`, d.updatedAt)),
    ...doctors.map((d) => url(`doctors/${d.slug}`, d.updatedAt)),
    ...treatments.map((d) => url(`treatments/${d.slug}`, d.updatedAt)),
    ...posts.map((d) => url(`blog/${d.slug}`, d.updatedAt)),
  ].join('')}</urlset>`;
  res.type('application/xml').send(xml);
});

export default router;
