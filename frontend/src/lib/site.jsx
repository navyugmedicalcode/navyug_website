import { createContext, useContext } from 'react';
import { useFetch } from './useFetch.js';

// Shown until the API answers (or if it can't be reached), so the site never renders blank.
export const FALLBACK = {
  hospitalName: 'Navyug Medical Center',
  legalName: 'Navyug Medical Centre Pvt. Ltd.',
  tagline: 'Care for every family, every hour of the day',
  shortDescription: 'Quality healthcare on Malviya Road, Basti: general surgery, orthopaedics, obstetrics & gynaecology, paediatrics and radiology, with MRI, CT, operation theatres and ambulance service.',
  contact: { phone: '', emergency: '', ambulance: '+91 87872 53984', email: '', addressLine: '', city: '' },
  opdTimings: [],
  stats: {},
  social: {},
  medicine: { showPublicCatalogue: true },
};

const SiteContext = createContext({ settings: FALLBACK, loading: true });

export function SiteProvider({ children }) {
  const { data, loading, reload } = useFetch('/public/settings', { cacheMs: 5 * 60_000 });
  const settings = data ? { ...FALLBACK, ...data, contact: { ...FALLBACK.contact, ...(data.contact || {}) } } : FALLBACK;
  return <SiteContext.Provider value={{ settings, loading, reload }}>{children}</SiteContext.Provider>;
}

export const useSite = () => useContext(SiteContext);

export function fullAddress(c = {}) {
  return [c.addressLine, c.city, c.state, c.pincode].filter(Boolean).join(', ');
}
