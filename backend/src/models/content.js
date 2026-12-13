import './plugins.js'; // must stay first: registers validation before models compile
import mongoose from 'mongoose';
import { slugify } from '../utils/slugify.js';
import { RX } from '../utils/validators.js';

const { Schema } = mongoose;
const ref = (model) => ({ type: Schema.Types.ObjectId, ref: model });

/** Adds a unique `slug` generated from `field` when missing. */
function withSlug(schema, field = 'name') {
  schema.add({ slug: { type: String, unique: true, sparse: true, index: true } });
  schema.pre('validate', async function () {
    // Keep URLs stable: only generate when empty (admins can still edit the slug).
    const base = slugify(this.slug || this[field]) || 'item';
    if (this.slug === base && !(await this.constructor.exists({ slug: base, _id: { $ne: this._id } }))) return;
    let slug = base;
    let i = 1;
    // eslint-disable-next-line no-await-in-loop
    while (await this.constructor.exists({ slug, _id: { $ne: this._id } })) slug = `${base}-${++i}`;
    this.slug = slug;
  });
  return schema;
}

/* ---------------- Departments ---------------- */
const departmentSchema = withSlug(
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      shortDescription: String,
      description: String,
      icon: { type: String, default: 'Stethoscope' },
      image: String,
      services: [String],
      featured: { type: Boolean, default: false },
      order: { type: Number, default: 0 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);
export const Department = mongoose.model('Department', departmentSchema);

/* ---------------- Doctors ---------------- */
export const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

const scheduleSchema = new Schema(
  {
    day: { type: Number, min: 0, max: 6, required: true }, // 0 = Sunday
    start: { type: String, required: [true, 'Enter the start time.'], match: [RX.time, 'Use 24-hour time, e.g. 10:00.'] }, // "10:00"
    end: { type: String, required: [true, 'Enter the end time.'], match: [RX.time, 'Use 24-hour time, e.g. 14:00.'] }, // "14:00"
    room: { type: String, maxlength: 60 },
  },
  { _id: false }
);
scheduleSchema.path('end').validate(function (v) {
  return !this.start || !v || v > this.start;
}, 'The session must end after it starts.');

const doctorSchema = withSlug(
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      photo: String,
      department: ref('Department'),
      designation: String,
      qualification: String,
      specialisation: String,
      experience: { type: Number, default: 0, min: [0, 'Experience cannot be negative.'], max: [70, 'Enter experience in years.'] },
      languages: [String],
      about: String,
      expertise: [String],
      treatments: [ref('Treatment')],
      consultationFee: { type: Number, min: [0, 'Fee cannot be negative.'], max: [100000, 'Check the fee.'] },
      schedule: [scheduleSchema],
      slotMinutes: { type: Number, default: 15, min: [5, 'Slots must be at least 5 minutes.'], max: [120, 'Slots can be at most 120 minutes.'] },
      available: { type: Boolean, default: true },
      onLeave: { type: Boolean, default: false },
      leaveFrom: Date,
      leaveTo: Date,
      leaveNote: String,
      featured: { type: Boolean, default: false },
      order: { type: Number, default: 0 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

/** True if the doctor is on leave on the given YYYY-MM-DD date. */
doctorSchema.methods.isOnLeave = function (dateStr) {
  if (!this.onLeave) return false;
  if (!this.leaveFrom && !this.leaveTo) return true;
  // Leave dates are saved from <input type="date"> as UTC midnight, so compare as YYYY-MM-DD strings.
  const from = this.leaveFrom ? new Date(this.leaveFrom).toISOString().slice(0, 10) : '0000-00-00';
  const to = this.leaveTo ? new Date(this.leaveTo).toISOString().slice(0, 10) : '9999-12-31';
  return dateStr >= from && dateStr <= to;
};
export const Doctor = mongoose.model('Doctor', doctorSchema);

/* ---------------- Treatments ---------------- */
const treatmentSchema = withSlug(
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      department: ref('Department'),
      shortDescription: String,
      symptoms: [String],
      procedure: String,
      recovery: String,
      duration: String,
      image: String,
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);
export const Treatment = mongoose.model('Treatment', treatmentSchema);

/* ---------------- Equipment ---------------- */
const equipmentSchema = withSlug(
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      image: String,
      purpose: String,
      description: String,
      department: ref('Department'),
      treatments: [ref('Treatment')],
      active: { type: Boolean, default: true },
      order: { type: Number, default: 0 },
    },
    { timestamps: true }
  )
);
export const Equipment = mongoose.model('Equipment', equipmentSchema);

/* ---------------- Home banners ---------------- */
export const Banner = mongoose.model(
  'Banner',
  new Schema(
    {
      title: { type: String, required: true },
      subtitle: String,
      image: String,
      ctaLabel: String,
      ctaLink: String,
      order: { type: Number, default: 0 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

/* ---------------- Testimonials ---------------- */
export const Testimonial = mongoose.model(
  'Testimonial',
  new Schema(
    {
      name: { type: String, required: true },
      location: String,
      treatment: String,
      message: { type: String, required: true },
      rating: { type: Number, min: 1, max: 5, default: 5 },
      photo: String,
      // Who added it: 'admin' (typed in the admin panel) or 'patient' (sent from the website's feedback form).
      source: { type: String, enum: ['admin', 'patient'], default: 'admin', index: true },
      // Patient's mobile, for staff only. Never sent to the public site.
      phone: String,
      active: { type: Boolean, default: true },
      order: { type: Number, default: 0 },
    },
    { timestamps: true }
  )
);

/* ---------------- Blog ---------------- */
const postSchema = withSlug(
  new Schema(
    {
      title: { type: String, required: true, trim: true },
      excerpt: String,
      content: String,
      coverImage: String,
      category: { type: String, default: 'Health tips' },
      author: String,
      // The hospital doctor who wrote or medically reviewed the post: shown as the author with a short
      // bio and a link to their profile (Google weighs who stands behind health advice).
      authorDoctor: ref('Doctor'),
      tags: [String],
      active: { type: Boolean, default: true },
      publishedAt: { type: Date, default: Date.now },
    },
    { timestamps: true }
  ),
  'title'
);
export const BlogPost = mongoose.model('BlogPost', postSchema);

/* ---------------- Announcements ---------------- */
export const Announcement = mongoose.model(
  'Announcement',
  new Schema(
    {
      title: { type: String, required: true },
      message: String,
      link: String,
      showInTicker: { type: Boolean, default: true },
      active: { type: Boolean, default: true },
      startsAt: Date,
      endsAt: Date,
    },
    { timestamps: true }
  )
);

/* ---------------- Gallery ---------------- */
export const GalleryItem = mongoose.model(
  'GalleryItem',
  new Schema(
    {
      title: String,
      type: { type: String, enum: ['image', 'video'], default: 'image' },
      url: { type: String, required: true },
      thumbnail: String,
      category: { type: String, default: 'Hospital' },
      order: { type: Number, default: 0 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

/* ---------------- Partners: insurance / TPA / accreditation ---------------- */
export const Partner = mongoose.model(
  'Partner',
  new Schema(
    {
      name: { type: String, required: true },
      logo: String,
      type: { type: String, enum: ['insurance', 'tpa', 'accreditation', 'government'], default: 'insurance' },
      // Plain-language note: what a scheme covers, or what an accreditation means for patients.
      description: String,
      // false = reimbursement only (patient pays, then claims). Not used for accreditations.
      cashless: { type: Boolean, default: true },
      certificateNo: String,
      validTill: Date,
      website: String,
      order: { type: Number, default: 0 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

/* ---------------- FAQ ---------------- */
export const Faq = mongoose.model(
  'Faq',
  new Schema(
    {
      question: { type: String, required: true },
      answer: { type: String, required: true },
      category: { type: String, default: 'General' },
      order: { type: Number, default: 0 },
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

