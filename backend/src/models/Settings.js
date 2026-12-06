import mongoose from 'mongoose';

const { Schema } = mongoose;

const settingsSchema = new Schema(
  {
    key: { type: String, default: 'site', unique: true },
    hospitalName: { type: String, default: 'Navyug Medical Center' },
    legalName: { type: String, default: 'Navyug Medical Center Pvt. Ltd.' },
    tagline: String,
    shortDescription: String,
    logo: String,
    established: Number,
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
    medicine: {
      showPublicCatalogue: { type: Boolean, default: true },
      showPrice: { type: Boolean, default: false },
      showStock: { type: Boolean, default: true },
    },
    inventory: {
      expiryAlertDays: { type: Number, default: 90 },
      defaultReorderLevel: { type: Number, default: 20 },
    },
    seo: {
      metaTitle: String,
      metaDescription: String,
      gaId: String,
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
