import mongoose from 'mongoose';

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
    purchasePrice: { type: Number, default: 0 },
    gst: { type: Number, default: 12 },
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
      gstin: String,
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
