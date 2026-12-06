import './plugins.js'; // must stay first: registers validation before models compile
import mongoose from 'mongoose';
import { RX } from '../utils/validators.js';

const { Schema } = mongoose;
const ref = (model) => ({ type: Schema.Types.ObjectId, ref: model });

/* ---------------- Appointments ---------------- */
export const APPOINTMENT_STATUS = ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'];

const appointmentSchema = new Schema(
  {
    refNo: { type: String, unique: true },
    patientName: { type: String, required: [true, 'Enter the patient name.'], trim: true, maxlength: [100, 'Keep the name under 100 characters.'] },
    phone: { type: String, required: [true, 'Enter a phone number.'], trim: true },
    email: { type: String, trim: true, lowercase: true },
    age: { type: Number, min: [0, 'Age cannot be negative.'], max: [120, 'Enter a real age.'] },
    gender: { type: String, enum: ['male', 'female', 'other', ''], default: '' },
    department: ref('Department'),
    doctor: ref('Doctor'),
    date: { type: String, required: [true, 'Choose a date.'], match: [RX.date, 'Use the date format YYYY-MM-DD.'] }, // YYYY-MM-DD (IST)
    slot: { type: String, validate: { validator: (v) => !v || RX.time.test(v), message: 'Use 24-hour time, e.g. 10:30.' } }, // "10:30"
    message: { type: String, maxlength: [2000, 'Keep the message under 2,000 characters.'] },
    status: { type: String, enum: APPOINTMENT_STATUS, default: 'pending' },
    adminNote: String,
    source: { type: String, default: 'website' },
  },
  { timestamps: true }
);
appointmentSchema.index({ doctor: 1, date: 1, slot: 1 });
appointmentSchema.pre('validate', function () {
  if (this.refNo) return;
  const d = new Date();
  const ymd = `${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
  this.refNo = `NMC-${ymd}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;
});
export const Appointment = mongoose.model('Appointment', appointmentSchema);

/* ---------------- Enquiries ---------------- */
export const Enquiry = mongoose.model(
  'Enquiry',
  new Schema(
    {
      name: { type: String, required: [true, 'Enter a name.'], trim: true, maxlength: [100, 'Keep the name under 100 characters.'] },
      phone: { type: String, trim: true },
      email: { type: String, trim: true, lowercase: true },
      subject: { type: String, maxlength: 150 },
      message: { type: String, required: [true, 'Write a message.'], maxlength: [5000, 'Keep the message under 5,000 characters.'] },
      status: { type: String, enum: ['new', 'read', 'resolved'], default: 'new' },
      adminNote: String,
    },
    { timestamps: true }
  )
);

/* ---------------- Activity log ---------------- */
export const ActivityLog = mongoose.model(
  'ActivityLog',
  new Schema(
    {
      user: ref('User'),
      userName: String,
      role: String,
      action: { type: String, required: true }, // create | update | delete | stock-in | ...
      entity: String,
      entityId: String,
      summary: String,
      ip: String,
    },
    { timestamps: { createdAt: true, updatedAt: false } }
  )
);
