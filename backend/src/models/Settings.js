import './plugins.js'; // must stay first: registers validation before models compile
import mongoose from 'mongoose';
import { RX, verificationCode } from '../utils/validators.js';

const { Schema } = mongoose;

const settingsSchema = new Schema(
  {
    key: { type: String, default: 'site', unique: true },
    hospitalName: { type: String, default: 'Navyug Medical Center' },
    legalName: { type: String, default: 'Navyug Medical Center Pvt. Ltd.' },
    tagline: String,
    shortDescription: String,
    logo: String,
    established: { type: Number, min: [1800, 'Enter a real year.'], max: [2100, 'Enter a real year.'] },
    about: {
      intro: String,
      history: String,
      vision: String,
      mission: String,
      values: [String],
      image: String,
    },
    contact: {
      addressLine: String,
      city: String,
      state: String,
      pincode: String,
      phone: String,
      phoneAlt: String,
      emergency: String,
      ambulance: String,
      whatsapp: String,
      email: String,
      mapEmbedUrl: String,
      mapLink: String,
      workingHours: String,
    },
    insurance: {
      deskPhone: String,
      deskHours: String,
      deskLocation: String,
    },
    opdTimings: [{ label: String, time: String }],
    stats: {
      beds: Number,
      doctors: Number,
      departments: Number,
      patients: Number,
    },
    highlights: [{ title: String, text: String, icon: String }],
    leadership: [{ name: String, role: String, photo: String, bio: String }],
    awards: [{ title: String, issuer: String, year: String }],
    infrastructure: [{ title: String, text: String, image: String }],
    social: {
      facebook: String,
      instagram: String,
      youtube: String,
      twitter: String,
      linkedin: String,
    },
    // Hospital pharmacy details the FSDA UP order (Commissioner, 1 Oct 2026) requires on the website.
    pharmacy: {
      name: String, // name on the drug licence
      licenceHolder: String, // proprietor / firm that holds the licence
      address: String, // licensed premises
      licences: [{ form: String, number: String, validTill: Date }], // e.g. Form 20 / Form 21
      pharmacists: [{ name: String, registrationNo: String, photo: String }],
      reviewedAt: Date, // when staff last confirmed the published prices and stock
    },
    // Kept for older data. The medicine list, prices and stock are always public now (FSDA UP order).
    medicine: {
      showPublicCatalogue: { type: Boolean, default: true },
      showPrice: { type: Boolean, default: false },
      showStock: { type: Boolean, default: true },
    },
    inventory: {
      expiryAlertDays: { type: Number, default: 90, min: [1, 'Use at least 1 day.'], max: [730, 'Use at most 730 days.'] },
      defaultReorderLevel: { type: Number, default: 20 },
    },
    seo: {
      metaTitle: String,
      metaDescription: String,
      // Picture shown when a page without its own photo is shared on WhatsApp, Facebook, X or LinkedIn.
      shareImage: String,
      gaId: { type: String, validate: { validator: (v) => !v || RX.gaId.test(v), message: 'Google Analytics ID looks like G-XXXXXXXXXX.' } },
      // Google Search Console ownership check; the website puts it in every public page's <head>.
      googleVerification: {
        type: String,
        set: verificationCode,
        validate: { validator: (v) => !v || RX.googleVerification.test(v), message: 'Paste the code from Google Search Console (the HTML tag option).' },
      },
    },
  },
  { timestamps: true }
);

settingsSchema.statics.get = async function () {
  let doc = await this.findOne({ key: 'site' });
  if (!doc) doc = await this.create({ key: 'site' });
  return doc;
};

export const Settings = mongoose.model('Settings', settingsSchema);
