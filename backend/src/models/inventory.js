import './plugins.js'; // must stay first: registers validation before models compile
import mongoose from 'mongoose';
import { RX } from '../utils/validators.js';

const { Schema } = mongoose;
const ref = (model) => ({ type: Schema.Types.ObjectId, ref: model });

export const MEDICINE_FORMS = [
  'Tablet',
  'Capsule',
  'Syrup',
  'Suspension',
  'Injection',
  'Ointment',
  'Cream',
  'Drops',
  'Inhaler',
  'Powder',
  'Gel',
  'Solution',
  'Device',
  'Other',
];

/* ---------------- Medicine master ---------------- */
const medicineSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    genericName: { type: String, trim: true },
    brand: { type: String, trim: true },
    manufacturer: { type: String, trim: true },
    category: { type: String, trim: true, default: 'General' },
    form: { type: String, enum: MEDICINE_FORMS, default: 'Tablet' },
    strength: String,
    hsn: String,
    unit: { type: String, default: 'Strip' },
    packSize: String,
    mrp: { type: Number, default: 0 },
    purchasePrice: { type: Number, default: 0 }, // price to retailer (PTR), per stock unit
    // Price charged to the patient (price to consumer, PTC). Empty = sold at MRP. Published under the FSDA UP order.
    salePrice: { type: Number },
    pricesUpdatedAt: Date, // last change to MRP, purchase or sale price
    gst: { type: Number, default: 12, min: [0, 'GST cannot be negative.'], max: [100, 'GST is a percentage (0–100).'] },
    reorderLevel: { type: Number, default: 20 },
    rackLocation: String,
    image: String, // product photo (Cloudinary or any image URL)
    prescriptionRequired: { type: Boolean, default: false },
    showOnWebsite: { type: Boolean, default: true },
    totalStock: { type: Number, default: 0 },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);
// Drugs (Prices Control) Order 2013: nothing may be sold above its MRP.
medicineSchema.path('salePrice').validate(function (v) {
  return v == null || !this.mrp || v <= this.mrp;
}, 'Sale price cannot be more than the MRP.');
medicineSchema.pre('save', function () {
  if (this.isNew || this.isModified('mrp') || this.isModified('purchasePrice') || this.isModified('salePrice')) this.pricesUpdatedAt = new Date();
});
medicineSchema.index({ name: 'text', genericName: 'text', brand: 'text' });
medicineSchema.index({ name: 1, strength: 1, brand: 1 });
export const Medicine = mongoose.model('Medicine', medicineSchema);

/* ---------------- Batches ---------------- */
const batchSchema = new Schema(
  {
    medicine: { ...ref('Medicine'), required: true },
    batchNo: { type: String, required: true, trim: true },
    mfgDate: Date,
    expiryDate: { type: Date, required: true },
    quantity: { type: Number, default: 0, min: 0 },
    initialQuantity: { type: Number, default: 0 },
    purchasePrice: Number,
    mrp: Number,
    supplier: ref('Supplier'),
  },
  { timestamps: true }
);
batchSchema.path('expiryDate').validate(function (v) {
  return !this.mfgDate || !v || v > this.mfgDate;
}, 'Expiry date must be after the manufacturing date.');
batchSchema.index({ medicine: 1, batchNo: 1 }, { unique: true });
batchSchema.index({ expiryDate: 1 });
export const Batch = mongoose.model('Batch', batchSchema);

/* ---------------- Stock movements ---------------- */
export const MOVEMENT_REASONS = {
  in: ['purchase', 'opening', 'return', 'adjustment'],
  out: ['sale', 'issue', 'expired', 'damaged', 'return-to-supplier', 'adjustment'],
};

export const StockMovement = mongoose.model(
  'StockMovement',
  new Schema(
    {
      medicine: { ...ref('Medicine'), required: true },
      medicineName: String,
      batch: ref('Batch'),
      batchNo: String,
      type: { type: String, enum: ['in', 'out'], required: true },
      reason: String,
      quantity: { type: Number, required: true, min: 1 },
      balanceAfter: Number,
      reference: String, // invoice no / patient / ward
      note: String,
      purchase: ref('Purchase'),
      user: ref('User'),
      userName: String,
    },
    { timestamps: true }
  )
);

/* ---------------- Suppliers ---------------- */
export const Supplier = mongoose.model(
  'Supplier',
  new Schema(
    {
      name: { type: String, required: true, trim: true },
      contactPerson: String,
      phone: String,
      email: String,
      address: String,
      gstin: { type: String, uppercase: true, validate: { validator: (v) => !v || RX.gstin.test(v), message: 'GSTIN has 15 letters and digits.' } },
      drugLicenseNo: String,
      notes: String,
      active: { type: Boolean, default: true },
    },
    { timestamps: true }
  )
);

/* ---------------- Purchases (invoice = many stock-in lines) ---------------- */
export const Purchase = mongoose.model(
  'Purchase',
  new Schema(
    {
      supplier: ref('Supplier'),
      supplierName: String,
      invoiceNo: { type: String, required: true },
      invoiceDate: { type: Date, default: Date.now },
      items: [
        {
          medicine: ref('Medicine'),
          medicineName: String,
          batchNo: String,
          mfgDate: Date,
          expiryDate: Date,
          quantity: Number,
          purchasePrice: Number,
          mrp: Number,
          gst: Number,
          amount: Number,
        },
      ],
      subtotal: Number,
      gstAmount: Number,
      total: Number,
      note: String,
      user: ref('User'),
      userName: String,
    },
    { timestamps: true }
  )
);
