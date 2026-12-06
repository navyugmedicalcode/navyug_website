import { Medicine, StockMovement } from '../models/inventory.js';

/**
 * Hospital pharmacy disclosure required by the order of the Commissioner,
 * Food Safety and Drug Administration (FSDA), Uttar Pradesh, dated 1 October 2026:
 *   - pharmacy name, drug licence number(s), licence holder, licensed premises
 *   - the appointed pharmacist (name, registration number, photo)
 *   - every medicine: brand, generic name, manufacturer, purchase price (PTR), sale price (PTC)
 *   - stock position, updated at least weekly
 */
export const FSDA_ORDER = {
  authority: 'Food Safety and Drug Administration (FSDA), Uttar Pradesh',
  date: '2026-10-01',
  summary:
    'Hospital pharmacies must publish their licence details, appointed pharmacist, and the manufacturer, brand name, generic name, purchase price and sale price of every medicine, with stock updated every week.',
};

export const REVIEW_DAYS = 7;

const round2 = (n) => (typeof n === 'number' && Number.isFinite(n) ? Math.round(n * 100) / 100 : null);

export const availability = (m) => (m.totalStock <= 0 ? 'out' : m.totalStock <= m.reorderLevel ? 'low' : 'in');

/** One medicine as it appears in the public disclosure. */
export function disclosureRow(m) {
  const sale = m.salePrice != null ? m.salePrice : m.mrp;
  return {
    _id: m._id,
    name: m.name,
    brand: m.brand || '',
    genericName: m.genericName || '',
    manufacturer: m.manufacturer || '',
    category: m.category || '',
    form: m.form || '',
    strength: m.strength || '',
    packSize: m.packSize || '',
    unit: m.unit || '',
    image: m.image || '',
    prescriptionRequired: Boolean(m.prescriptionRequired),
    purchasePrice: round2(m.purchasePrice),
    salePrice: round2(sale),
    mrp: round2(m.mrp),
    stock: Math.max(0, m.totalStock || 0),
    availability: availability(m),
  };
}

/** Public pharmacy details, falling back to the hospital's own name and address. */
export function pharmacyInfo(settings) {
  const p = settings.pharmacy || {};
  const c = settings.contact || {};
  const hospitalAddress = [c.addressLine, c.city, c.state, c.pincode].filter(Boolean).join(', ');
  return {
    name: p.name || `${settings.hospitalName || 'Hospital'} Pharmacy`,
    licenceHolder: p.licenceHolder || settings.legalName || '',
    address: p.address || hospitalAddress,
    licences: (p.licences || []).filter((l) => l.number).map((l) => ({ form: l.form || '', number: l.number, validTill: l.validTill || null })),
    pharmacists: (p.pharmacists || []).filter((x) => x.name).map((x) => ({ name: x.name, registrationNo: x.registrationNo || '', photo: x.photo || '' })),
    reviewedAt: p.reviewedAt || null,
  };
}

/** Newest of: staff review, any medicine change, any stock movement. */
export async function lastUpdated(settings) {
  const [med, move] = await Promise.all([
    Medicine.findOne({ active: true }).sort('-updatedAt').select('updatedAt').lean(),
    StockMovement.findOne().sort('-createdAt').select('createdAt').lean(),
  ]);
  const dates = [settings.pharmacy?.reviewedAt, med?.updatedAt, move?.createdAt].filter(Boolean).map((d) => new Date(d));
  return dates.length ? new Date(Math.max(...dates)) : null;
}

/** What is still missing before the website meets the order (shown to staff, never to the public). */
export function complianceGaps(settings, { medicines = 0, missingPrices = 0 } = {}) {
  const p = settings.pharmacy || {};
  const gaps = [];
  if (!p.name) gaps.push('Pharmacy name (as on the drug licence)');
  if (!p.licenceHolder) gaps.push('Licence holder');
  if (!(p.licences || []).some((l) => l.number)) gaps.push('Drug licence number(s)');
  if (!(p.pharmacists || []).some((x) => x.name && x.registrationNo)) gaps.push('Appointed pharmacist with registration number');
  if (!medicines) gaps.push('Medicine list');
  if (missingPrices) gaps.push(`Purchase or sale price for ${missingPrices} medicine${missingPrices === 1 ? '' : 's'}`);
  const reviewed = p.reviewedAt ? new Date(p.reviewedAt) : null;
  const daysSinceReview = reviewed ? Math.floor((Date.now() - reviewed) / 864e5) : null;
  if (daysSinceReview === null || daysSinceReview >= REVIEW_DAYS) gaps.push('Weekly confirmation that prices and stock are up to date');
  return { gaps, daysSinceReview };
}

export const missingPriceFilter = { active: true, $or: [{ purchasePrice: { $in: [null, 0] } }, { $and: [{ salePrice: null }, { mrp: { $in: [null, 0] } }] }] };

/** Rows for the printable price list (counter display, PDF, Excel). */
export function priceListTable(meds) {
  const columns = [['Brand / medicine', 24], ['Generic name', 22], ['Manufacturer', 18], ['Strength', 9], ['Pack / unit', 12], ['Purchase price (₹)', 11], ['Sale price (₹)', 10], ['MRP (₹)', 8], ['Stock', 7]];
  const rows = meds.map((m) => {
    const r = disclosureRow(m);
    return [r.brand ? `${r.name} (${r.brand})` : r.name, r.genericName, r.manufacturer, r.strength, r.packSize || r.unit, r.purchasePrice ?? '', r.salePrice ?? '', r.mrp ?? '', r.stock];
  });
  return { columns, rows };
}
