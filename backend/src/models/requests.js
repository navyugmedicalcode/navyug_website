import mongoose from 'mongoose';

const { Schema } = mongoose;
const ref = (model) => ({ type: Schema.Types.ObjectId, ref: model });

/* ---------------- Appointments ---------------- */
export const APPOINTMENT_STATUS = ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'];

const appointmentSchema = new Schema(
  {
    refNo: { type: String, unique: true },
    patientName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    age: Number,
    gender: { type: String, enum: ['male', 'female', 'other', ''], default: '' },
    department: ref('Department'),
    doctor: ref('Doctor'),
    date: { type: String, required: true }, // YYYY-MM-DD (IST)
    slot: String, // "10:30"
    message: String,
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
      name: { type: String, required: true, trim: true },
      phone: { type: String, trim: true },
      email: { type: String, trim: true, lowercase: true },
      subject: String,
      message: { type: String, required: true },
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
