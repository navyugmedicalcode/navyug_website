import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Save } from 'lucide-react';
import { toast } from 'sonner';
import { ErrorState, Spinner } from '../components/ui/States.jsx';
import { useFetch, clearFetchCache } from '../lib/useFetch.js';
import { useSite } from '../lib/site.jsx';
import { api } from '../lib/api.js';
import { FormFields, getPath } from './components/Form.jsx';
import { validateFields } from '../lib/validate.js';
import { PageTitle } from './components/ui.jsx';

const TABS = {
  general: {
    label: 'Hospital',
    fields: [
      { name: 'hospitalName', label: 'Hospital name', required: true },
      { name: 'legalName', label: 'Legal name (footer copyright)' },
      { name: 'tagline', label: 'Home page headline', full: true },
      { name: 'shortDescription', label: 'Short description', type: 'textarea', rows: 2, help: 'Used in the footer and search results' },
      { name: 'established', label: 'Year established', type: 'number', min: 1800, max: 2100 },
      { section: 'Numbers shown on the home page' },
      { name: 'stats.beds', label: 'Beds', type: 'number' },
      { name: 'stats.doctors', label: 'Doctors', type: 'number' },
      { name: 'stats.departments', label: 'Departments', type: 'number' },
      { name: 'stats.patients', label: 'Patients treated', type: 'number' },
    ],
  },
  contact: {
    label: 'Contact & timings',
    fields: [
      { name: 'contact.addressLine', label: 'Address', full: true },
      { name: 'contact.city', label: 'City' },
      { name: 'contact.state', label: 'State' },
      { name: 'contact.pincode', label: 'PIN code', maxLength: 6 },
      { name: 'contact.email', label: 'Email', type: 'email' },
      { name: 'contact.phone', label: 'Front desk phone', type: 'tel' },
      { name: 'contact.phoneAlt', label: 'Second phone', type: 'tel' },
      { name: 'contact.emergency', label: 'Emergency number', type: 'tel' },
      { name: 'contact.ambulance', label: 'Ambulance number', type: 'tel' },
      { name: 'contact.whatsapp', label: 'WhatsApp number (with 91)', placeholder: '919876543210' },
      { name: 'contact.workingHours', label: 'Working hours line' },
      { name: 'contact.mapLink', label: 'Google Maps link (for Directions)', type: 'url', full: true },
      { name: 'contact.mapEmbedUrl', label: 'Google Maps embed URL', type: 'url', full: true, help: 'Google Maps → Share → Embed a map → copy the src="…" link' },
      { section: 'Insurance desk' },
      { name: 'insurance.deskPhone', label: 'Insurance desk phone', type: 'tel', help: 'Leave empty to use the front desk phone' },
      { name: 'insurance.deskHours', label: 'Desk hours' },
      { name: 'insurance.deskLocation', label: 'Where to find the desk', full: true, placeholder: 'Ground floor, next to the billing counter' },
      { section: 'OPD timings' },
      { name: 'opdTimings', label: 'Timings shown in header, footer and contact', type: 'objects', addLabel: 'Add timing', fields: [{ name: 'label', label: 'Label', placeholder: 'Mon – Sat' }, { name: 'time', label: 'Time', placeholder: '9:00 AM – 8:00 PM' }] },
      { section: 'Social media' },
      { name: 'social.facebook', label: 'Facebook', type: 'url' },
      { name: 'social.instagram', label: 'Instagram', type: 'url' },
      { name: 'social.youtube', label: 'YouTube', type: 'url' },
      { name: 'social.twitter', label: 'X (Twitter)', type: 'url' },
      { name: 'social.linkedin', label: 'LinkedIn', type: 'url' },
    ],
  },
  about: {
    label: 'About page',
    fields: [
      { name: 'about.intro', label: 'Introduction', type: 'textarea', rows: 3 },
      { name: 'about.history', label: 'Our story', type: 'longtext', rows: 6 },
      { name: 'about.vision', label: 'Vision', type: 'textarea' },
      { name: 'about.mission', label: 'Mission', type: 'textarea' },
      { name: 'about.values', label: 'Values', type: 'lines' },
      { name: 'about.image', label: 'Building photo', type: 'image', folder: 'about' },
      { section: 'Leadership' },
      { name: 'leadership', label: 'Leadership team', type: 'objects', addLabel: 'Add person', fields: [{ name: 'name', label: 'Name' }, { name: 'role', label: 'Role' }, { name: 'bio', label: 'Short bio', type: 'textarea', full: true }, { name: 'photo', label: 'Photo', type: 'image', folder: 'leadership', full: true }] },
      { section: 'Infrastructure' },
      { name: 'infrastructure', label: 'Facilities', type: 'objects', addLabel: 'Add facility', fields: [{ name: 'title', label: 'Title' }, { name: 'text', label: 'Description' }, { name: 'image', label: 'Photo', type: 'image', folder: 'about', full: true }] },
      { section: 'Awards & accreditations' },
      { name: 'awards', label: 'Awards', type: 'objects', addLabel: 'Add award', fields: [{ name: 'title', label: 'Award' }, { name: 'issuer', label: 'Given by' }, { name: 'year', label: 'Year' }] },
      { section: 'Why choose us (home page)' },
      { name: 'highlights', label: 'Highlights', type: 'objects', addLabel: 'Add highlight', fields: [{ name: 'title', label: 'Title' }, { name: 'icon', label: 'Icon', type: 'icon' }, { name: 'text', label: 'Text', type: 'textarea', full: true }] },
    ],
  },
  pharmacy: {
    label: 'Pharmacy',
    fields: [
      { section: 'Pharmacy licence (published on the Medicines page, as the FSDA UP order requires)' },
      { name: 'pharmacy.name', label: 'Pharmacy name (as on the drug licence)', placeholder: 'Navyug Medical Center Pharmacy' },
      { name: 'pharmacy.licenceHolder', label: 'Licence holder (proprietor or firm)' },
      { name: 'pharmacy.address', label: 'Licensed premises address', type: 'textarea', rows: 2, help: 'Leave empty to use the hospital address' },
      {
        name: 'pharmacy.licences',
        label: 'Drug licences',
        type: 'objects',
        addLabel: 'Add licence',
        help: 'Usually Form 20 and Form 21 for a retail pharmacy',
        fields: [
          { name: 'form', label: 'Licence form', placeholder: 'Form 20', maxLength: 30 },
          { name: 'number', label: 'Licence number', required: true, maxLength: 60 },
          { name: 'validTill', label: 'Valid till', type: 'date' },
        ],
      },
      { section: 'Appointed pharmacist' },
      {
        name: 'pharmacy.pharmacists',
        label: 'Pharmacist(s) on duty',
        type: 'objects',
        addLabel: 'Add pharmacist',
        fields: [
          { name: 'name', label: 'Full name', required: true, maxLength: 100, personName: true },
          { name: 'registrationNo', label: 'Pharmacy Council registration no.', required: true, maxLength: 60 },
          { name: 'photo', label: 'Photo', type: 'image', folder: 'pharmacy', full: true },
        ],
      },
      { section: 'Inventory alerts' },
      { name: 'inventory.expiryAlertDays', label: 'Warn about expiry this many days ahead', type: 'number', min: 1, max: 730 },
      { name: 'inventory.defaultReorderLevel', label: 'Default reorder level for new medicines', type: 'number', min: 0 },
    ],
  },
  seo: {
    label: 'SEO',
    fields: [
      { name: 'seo.metaTitle', label: 'Default page title', full: true },
      { name: 'seo.metaDescription', label: 'Default description', type: 'textarea', rows: 3 },
      {
        name: 'seo.shareImage',
        label: 'Default share image',
        type: 'image',
        folder: 'seo',
        full: true,
        help: 'Shown when a page is shared on WhatsApp, Facebook, X or LinkedIn and has no photo of its own. Best size 1200 × 630 (wide). Leave empty to use the built-in image with the logo and hospital name.',
      },
      { name: 'seo.gaId', label: 'Google Analytics ID', placeholder: 'G-XXXXXXX', help: 'Also set VITE_GA_ID in the frontend environment to load analytics' },
      {
        name: 'seo.googleVerification',
        label: 'Google Search Console verification',
        placeholder: '<meta name="google-site-verification" content="…" />',
        full: true,
        help: 'In Search Console choose "URL prefix", then the "HTML tag" method, and paste the tag (or just its code) here. Save, then press Verify in Search Console.',
      },
    ],
  },
};

export default function SettingsPage() {
  const { data, error, loading, reload } = useFetch('/public/settings', { cacheMs: 0 });
  const site = useSite();
  const [params] = useSearchParams();
  const [tab, setTab] = useState(() => (TABS[params.get('tab')] ? params.get('tab') : 'general'));
  const [values, setValues] = useState(null);
  const [saving, setSaving] = useState(false);
  const [errors, setErrors] = useState({});
  useEffect(() => {
    if (data) setValues(data);
  }, [data]);

  const save = async (e) => {
    e.preventDefault();
    // Settings are spread over tabs: check them all and open the first tab with a problem.
    const problems = {};
    let firstTab = null;
    for (const [key, t] of Object.entries(TABS)) {
      const found = validateFields(t.fields, values, getPath);
      if (Object.keys(found).length && !firstTab) firstTab = key;
      Object.assign(problems, found);
    }
    setErrors(problems);
    if (firstTab) {
      setTab(firstTab);
      toast.error(`Please fix the highlighted field${Object.keys(problems).length > 1 ? 's' : ''} on the ${TABS[firstTab].label} tab.`);
      return;
    }
    setSaving(true);
    try {
      const saved = await api('/admin/settings', { method: 'PUT', body: values });
      setValues(saved);
      clearFetchCache();
      site.reload?.();
      toast.success('Settings saved. The website now shows the new details.');
    } catch (err) {
      if (err.details) {
        setErrors(err.details);
        const tabWithError = Object.keys(TABS).find((k) => TABS[k].fields.some((f) => err.details[f.name]));
        if (tabWithError) setTab(tabWithError);
      }
      toast.error(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (error) return <ErrorState error={error} onRetry={reload} />;
  if (loading || !values)
    return (
      <div role="status" aria-busy="true" className="space-y-6">
        <span className="sr-only">Loading settings…</span>
        {[4, 3, 3].map((n, i) => (
          <div key={i} className="rounded-2xl border border-line bg-white p-6">
            <div className="shimmer mb-5 h-5 w-48 rounded-md" />
            <div className="grid gap-5 sm:grid-cols-2">
              {Array.from({ length: n }, (_, j) => (
                <div key={j} className="space-y-2">
                  <div className="shimmer h-3 w-28 rounded-md" />
                  <div className="shimmer h-11 rounded-xl" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    );

  return (
    <form onSubmit={save}>
      <PageTitle
        title="Site settings"
        intro="Hospital details used across the website: contact numbers, timings, about page, and pharmacy licence details."
        actions={
          <button type="submit" disabled={saving} className="btn-primary">
            {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save settings
          </button>
        }
      />
      <div className="mb-5 flex flex-wrap gap-2" role="tablist">
        {Object.entries(TABS).map(([k, t]) => (
          <button key={k} type="button" role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`rounded-full px-4 py-2 text-sm font-semibold ${tab === k ? 'bg-navy-800 text-white' : 'bg-white text-navy-700 ring-1 ring-line hover:bg-navy-50'}`}>
            {t.label}
          </button>
        ))}
      </div>
      <div className="rounded-2xl border border-line bg-white p-6">
        <FormFields fields={TABS[tab].fields} values={values} onChange={setValues} errors={errors} />
      </div>
      <div className="mt-5 flex justify-end">
        <button type="submit" disabled={saving} className="btn-primary">
          {saving ? <Spinner className="h-4 w-4" /> : <Save className="h-4 w-4" />} Save settings
        </button>
      </div>
    </form>
  );
}
