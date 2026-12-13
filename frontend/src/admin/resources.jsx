import { Phone, Mail } from 'lucide-react';
import { Badge } from './components/ui.jsx';
import { img } from '../lib/img.js';
import { DAYS, niceDate, telHref, time12, inr } from '../lib/format.js';
import { DynIcon } from '../lib/icons.jsx';

const Thumb = ({ src, round }) => (src ? <img src={img(src, 120)} alt="" className={`h-11 w-11 object-cover ${round ? 'rounded-full' : 'rounded-lg'}`} /> : <span className={`block h-11 w-11 bg-mist ${round ? 'rounded-full' : 'rounded-lg'}`} />);
const Active = ({ doc }) => (doc.active === false ? <Badge tone="cancelled">Hidden</Badge> : <Badge tone="completed">Live</Badge>);
const Name = ({ title, sub }) => (
  <div>
    <p className="font-semibold text-navy-900">{title}</p>
    {sub && <p className="text-xs text-muted">{sub}</p>}
  </div>
);

const PARTNER_TYPES = { insurance: 'Insurance company', tpa: 'TPA', government: 'Government scheme', accreditation: 'Accreditation' };
const PARTNER_OPTIONS = Object.entries(PARTNER_TYPES).map(([value, label]) => ({ value, label }));
const activeField = { name: 'active', label: 'Show on website', type: 'boolean' };
const orderField = { name: 'order', label: 'Display order', type: 'number', help: 'Lower numbers appear first' };

/* -------- Status select used inline in request tables -------- */
const statusCell = (options) => (doc, { quickUpdate, canWrite }) =>
  canWrite ? (
    <select aria-label="Status" value={doc.status} onChange={(e) => quickUpdate(doc, { status: e.target.value })} className="rounded-lg border border-line bg-white px-2 py-1 text-sm font-semibold capitalize">
      {options.map((o) => (
        <option key={o} value={o}>
          {o}
        </option>
      ))}
    </select>
  ) : (
    <Badge tone={doc.status} />
  );

export const RESOURCES = {
  appointments: {
    title: 'Appointments',
    intro: 'Requests from the website and phone bookings. Call the patient, then mark the request confirmed.',
    endpoint: '/appointments',
    singular: 'appointment',
    searchPlaceholder: 'Search by patient, phone or reference',
    filters: [{ name: 'status', label: 'Status', options: ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'] }],
    minWidth: '62rem',
    editLabel: 'Open',
    columns: [
      { key: 'refNo', label: 'Reference', render: (d) => <Name title={d.refNo} sub={`Received ${niceDate(d.createdAt)}`} /> },
      {
        key: 'patientName',
        label: 'Patient',
        render: (d) => (
          <div>
            <p className="font-semibold text-navy-900">{d.patientName}</p>
            <a href={telHref(d.phone)} className="inline-flex items-center gap-1 text-sm text-navy-600 hover:underline">
              <Phone className="h-3.5 w-3.5" /> {d.phone}
            </a>
            {(d.age || d.gender) && <p className="text-xs capitalize text-muted">{[d.age && `${d.age} yrs`, d.gender].filter(Boolean).join(', ')}</p>}
          </div>
        ),
      },
      { key: 'doctor', label: 'Doctor / department', render: (d) => <Name title={d.doctor?.name || 'Any doctor'} sub={d.department?.name} /> },
      { key: 'date', label: 'When', render: (d) => <Name title={niceDate(d.date, { weekday: 'short', day: 'numeric', month: 'short' })} sub={d.slot ? time12(d.slot) : 'Time to confirm'} /> },
      { key: 'status', label: 'Status', render: statusCell(['pending', 'confirmed', 'completed', 'cancelled', 'no-show']) },
    ],
    fields: [
      { section: 'Patient' },
      { name: 'patientName', label: 'Patient name', required: true, maxLength: 100, personName: true },
      { name: 'phone', label: 'Mobile', type: 'tel', required: true },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'age', label: 'Age', type: 'number', max: 120, step: 1 },
      { name: 'gender', label: 'Gender', type: 'select', options: ['female', 'male', 'other'] },
      { section: 'Visit' },
      { name: 'department', label: 'Department', type: 'ref', endpoint: '/departments' },
      { name: 'doctor', label: 'Doctor', type: 'ref', endpoint: '/doctors' },
      { name: 'date', label: 'Date', type: 'date', required: true },
      { name: 'slot', label: 'Time (HH:MM, 24-hour)', placeholder: '10:30', maxLength: 5, pattern: /^([01]\d|2[0-3]):[0-5]\d$/, patternMessage: 'Use 24-hour time, e.g. 10:30.' },
      { name: 'message', label: 'Reason for visit', type: 'textarea' },
      { section: 'Front desk' },
      { name: 'status', label: 'Status', type: 'select', options: ['pending', 'confirmed', 'completed', 'cancelled', 'no-show'], placeholder: false },
      { name: 'adminNote', label: 'Internal note', type: 'textarea', help: 'Only staff can see this' },
    ],
    defaults: { status: 'confirmed', source: 'phone' },
    prepare: (v) => ({ ...v, date: v.date ? String(v.date).slice(0, 10) : v.date }),
  },

  enquiries: {
    title: 'Enquiries',
    intro: 'Messages sent from the contact form.',
    endpoint: '/enquiries',
    singular: 'enquiry',
    allowCreate: false,
    editLabel: 'Open',
    filters: [{ name: 'status', label: 'Status', options: ['new', 'read', 'resolved'] }],
    columns: [
      { key: 'createdAt', label: 'Received', render: (d) => <span className="whitespace-nowrap text-sm">{niceDate(d.createdAt)}</span> },
      {
        key: 'name',
        label: 'From',
        render: (d) => (
          <div>
            <p className="font-semibold text-navy-900">{d.name}</p>
            {d.phone && <a href={telHref(d.phone)} className="block text-sm text-navy-600 hover:underline">{d.phone}</a>}
            {d.email && <a href={`mailto:${d.email}`} className="block text-sm text-navy-600 hover:underline">{d.email}</a>}
          </div>
        ),
      },
      { key: 'message', label: 'Message', render: (d) => <Name title={d.subject || 'General'} sub={<span className="line-clamp-2 max-w-md">{d.message}</span>} /> },
      { key: 'status', label: 'Status', render: statusCell(['new', 'read', 'resolved']) },
    ],
    fields: [
      { name: 'name', label: 'Name' },
      { name: 'phone', label: 'Phone', type: 'tel' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'subject', label: 'Subject' },
      { name: 'message', label: 'Message', type: 'textarea', rows: 5 },
      { name: 'status', label: 'Status', type: 'select', options: ['new', 'read', 'resolved'], placeholder: false },
      { name: 'adminNote', label: 'Internal note', type: 'textarea' },
    ],
  },


  doctors: {
    title: 'Doctors & timings',
    intro: 'Profiles, weekly OPD schedule and leave. Changes appear on the website immediately.',
    endpoint: '/doctors',
    singular: 'doctor',
    searchPlaceholder: 'Search by name or speciality',
    minWidth: '60rem',
    columns: [
      { key: 'name', label: 'Doctor', render: (d) => <div className="flex items-center gap-3"><Thumb src={d.photo} round /><Name title={d.name} sub={d.specialisation} /></div> },
      { key: 'department', label: 'Department', render: (d) => d.department?.name || '—' },
      {
        key: 'schedule',
        label: 'OPD days',
        render: (d) => (
          <div className="flex gap-0.5">
            {[1, 2, 3, 4, 5, 6, 0].map((day) => (
              <span key={day} className={`grid h-6 w-6 place-items-center rounded text-[0.65rem] font-semibold ${d.schedule?.some((s) => s.day === day) ? 'bg-navy-800 text-white' : 'bg-mist text-navy-200'}`}>
                {DAYS[day][0]}
              </span>
            ))}
          </div>
        ),
      },
      {
        key: 'onLeave',
        label: 'Availability',
        render: (d, { quickUpdate, canWrite }) => (
          <div className="flex flex-col items-start gap-1">
            {d.onLeave ? <Badge tone="no-show">On leave</Badge> : d.available === false ? <Badge tone="cancelled">Unavailable</Badge> : <Badge tone="completed">Available</Badge>}
            {canWrite && (
              <button type="button" onClick={() => quickUpdate(d, { onLeave: !d.onLeave, ...(d.onLeave ? { leaveFrom: null, leaveTo: null, leaveNote: '' } : {}) })} className="text-xs font-semibold text-navy-600 hover:underline">
                {d.onLeave ? 'Mark back on duty' : 'Mark on leave'}
              </button>
            )}
          </div>
        ),
      },
      { key: 'active', label: 'Website', render: (d) => <Active doc={d} /> },
    ],
    fields: [
      { section: 'Profile' },
      { name: 'name', label: 'Full name (with Dr.)', required: true, maxLength: 100, personName: true },
      { name: 'department', label: 'Department', type: 'ref', endpoint: '/departments' },
      { name: 'designation', label: 'Designation', placeholder: 'Senior Consultant' },
      { name: 'specialisation', label: 'Specialisation', placeholder: 'Interventional Cardiology' },
      { name: 'qualification', label: 'Qualifications', placeholder: 'MBBS, MD (Medicine)' },
      { name: 'experience', label: 'Experience (years)', type: 'number', min: 0, max: 70, step: 1 },
      { name: 'languages', label: 'Languages spoken', type: 'tags', placeholder: 'Hindi, English' },
      { name: 'consultationFee', label: 'Consultation fee (₹)', type: 'number', min: 0, max: 100000, help: 'Leave empty to hide' },
      { name: 'photo', label: 'Photo', type: 'image', folder: 'doctors' },
      { name: 'about', label: 'About', type: 'longtext', rows: 5 },
      { name: 'expertise', label: 'Areas of expertise', type: 'lines' },
      { name: 'treatments', label: 'Treatments handled', type: 'refMulti', endpoint: '/treatments' },
      { section: 'Weekly OPD schedule' },
      { name: 'schedule', label: 'Sessions', type: 'schedule' },
      { name: 'slotMinutes', label: 'Minutes per appointment slot', type: 'number', min: 5, max: 120, step: 1, help: 'Used to create bookable times, e.g. 15' },
      { section: 'Leave & availability' },
      { name: 'onLeave', label: 'On leave', type: 'boolean' },
      { name: 'available', label: 'Taking appointments', type: 'boolean' },
      { name: 'leaveFrom', label: 'Leave from', type: 'date' },
      { name: 'leaveTo', label: 'Leave to', type: 'date' },
      { name: 'leaveNote', label: 'Message for patients', full: true, placeholder: 'e.g. On leave till Monday. OPD by Dr. … ' },
      { section: 'Website' },
      { name: 'featured', label: 'Show on home page', type: 'boolean' },
      activeField,
      orderField,
    ],
    defaults: { active: true, available: true, featured: false, slotMinutes: 15, schedule: [], languages: ['Hindi', 'English'] },
  },

  departments: {
    title: 'Departments',
    endpoint: '/departments',
    singular: 'department',
    columns: [
      { key: 'name', label: 'Department', render: (d) => <div className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-lg bg-navy-50 text-navy-700"><DynIcon name={d.icon} className="h-5 w-5" /></span><Name title={d.name} sub={d.shortDescription} /></div> },
      { key: 'featured', label: 'Home page', render: (d) => (d.featured ? <Badge tone="confirmed">Featured</Badge> : '—') },
      { key: 'order', label: 'Order' },
      { key: 'active', label: 'Website', render: (d) => <Active doc={d} /> },
    ],
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'icon', label: 'Icon', type: 'icon' },
      { name: 'shortDescription', label: 'Short description', type: 'textarea', rows: 2, help: 'One sentence shown on cards' },
      { name: 'description', label: 'Full description', type: 'longtext' },
      { name: 'services', label: 'Services offered', type: 'lines' },
      { name: 'image', label: 'Image', type: 'image', folder: 'departments' },
      { name: 'featured', label: 'Feature on home page', type: 'boolean' },
      activeField,
      orderField,
    ],
    defaults: { active: true, icon: 'Stethoscope' },
  },

  treatments: {
    title: 'Treatments',
    endpoint: '/treatments',
    singular: 'treatment',
    columns: [
      { key: 'name', label: 'Treatment', render: (d) => <Name title={d.name} sub={d.shortDescription} /> },
      { key: 'department', label: 'Department', render: (d) => d.department?.name || '—' },
      { key: 'active', label: 'Website', render: (d) => <Active doc={d} /> },
    ],
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'department', label: 'Department', type: 'ref', endpoint: '/departments' },
      { name: 'shortDescription', label: 'Short explanation', type: 'textarea', rows: 2 },
      { name: 'symptoms', label: 'Symptoms / conditions it treats', type: 'lines' },
      { name: 'procedure', label: 'Procedure overview', type: 'longtext', rows: 4 },
      { name: 'recovery', label: 'Recovery notes', type: 'textarea' },
      { name: 'duration', label: 'Duration / stay', placeholder: '1–2 days stay' },
      { name: 'image', label: 'Image', type: 'image', folder: 'treatments' },
      activeField,
    ],
    defaults: { active: true },
  },

  equipment: {
    title: 'Equipment',
    endpoint: '/equipment',
    singular: 'machine',
    columns: [
      { key: 'name', label: 'Machine', render: (d) => <div className="flex items-center gap-3"><Thumb src={d.image} /><Name title={d.name} sub={d.purpose} /></div> },
      { key: 'department', label: 'Department', render: (d) => d.department?.name || '—' },
      { key: 'active', label: 'Website', render: (d) => <Active doc={d} /> },
    ],
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'department', label: 'Department', type: 'ref', endpoint: '/departments' },
      { name: 'purpose', label: 'Purpose (one line)', full: true },
      { name: 'description', label: 'Description', type: 'textarea' },
      { name: 'image', label: 'Photo', type: 'image', folder: 'equipment' },
      { name: 'treatments', label: 'Treatments that use it', type: 'refMulti', endpoint: '/treatments' },
      activeField,
      orderField,
    ],
    defaults: { active: true },
  },

  banners: {
    title: 'Home page banners',
    intro: 'Photos that rotate behind the home page headline.',
    endpoint: '/banners',
    singular: 'banner',
    searchable: false,
    columns: [
      { key: 'title', label: 'Banner', render: (d) => <div className="flex items-center gap-3"><Thumb src={d.image} /><Name title={d.title} sub={d.subtitle} /></div> },
      { key: 'order', label: 'Order' },
      { key: 'active', label: 'Status', render: (d) => <Active doc={d} /> },
    ],
    fields: [
      { name: 'title', label: 'Caption', required: true },
      { name: 'subtitle', label: 'Sub-caption' },
      { name: 'image', label: 'Photo (wide, at least 1600px)', type: 'image', folder: 'banners' },
      { name: 'ctaLabel', label: 'Button text' },
      { name: 'ctaLink', label: 'Button link', type: 'link', placeholder: '/appointment or tel:+91…' },
      activeField,
      orderField,
    ],
    defaults: { active: true },
  },

  testimonials: {
    title: 'Testimonials',
    intro: 'Patient reviews. “Patient” ones were sent from the website’s feedback page and go live straight away; hide or delete any that should not be public.',
    endpoint: '/testimonials',
    singular: 'testimonial',
    searchPlaceholder: 'Search name, feedback, town or treatment',
    filters: [{ name: 'source', label: 'Added by', options: [{ value: 'patient', label: 'Patients (website)' }, { value: 'admin', label: 'Admin' }] }],
    minWidth: '58rem',
    columns: [
      {
        key: 'name',
        label: 'Patient',
        render: (d) => (
          <div>
            <Name title={d.name} sub={[d.treatment, d.location].filter(Boolean).join(', ')} />
            {d.phone && (
              <a href={telHref(d.phone)} className="mt-0.5 inline-flex items-center gap-1 text-xs text-navy-600 hover:underline">
                <Phone className="h-3 w-3" /> {d.phone}
              </a>
            )}
          </div>
        ),
      },
      { key: 'message', label: 'Feedback', render: (d) => <p className="line-clamp-2 max-w-md text-sm">{d.message}</p> },
      { key: 'rating', label: 'Rating', render: (d) => <span className="whitespace-nowrap text-marigold" aria-label={`${d.rating} out of 5`}>{'★'.repeat(d.rating || 0)}<span className="text-line">{'★'.repeat(5 - (d.rating || 0))}</span></span> },
      {
        key: 'source',
        label: 'Added by',
        render: (d) => (
          <div className="flex flex-col items-start gap-1">
            {d.source === 'patient' ? <span className="chip bg-marigold-soft text-marigold-deep">Patient</span> : <span className="chip bg-navy-50 text-navy-700">Admin</span>}
            <span className="whitespace-nowrap text-xs text-muted">
              {niceDate(d.createdAt)}
              {d.source === 'patient' && Date.now() - new Date(d.createdAt) < 7 * 864e5 && <span className="ml-1.5 font-semibold text-leaf">New</span>}
            </span>
          </div>
        ),
      },
      { key: 'active', label: 'Website', render: (d) => <Active doc={d} /> },
    ],
    fields: [
      { name: 'name', label: 'Patient name', required: true, personName: true, maxLength: 80 },
      { name: 'location', label: 'Town or village', maxLength: 80 },
      { name: 'treatment', label: 'Treatment / department', maxLength: 80 },
      { name: 'rating', label: 'Rating', type: 'select', options: ['5', '4', '3', '2', '1'], placeholder: false },
      { name: 'phone', label: 'Patient mobile (staff only, never shown on the website)', type: 'tel', showIf: (v) => v.source === 'patient' },
      { name: 'message', label: 'Feedback', type: 'textarea', rows: 4, required: true, maxLength: 1000 },
      activeField,
      orderField,
    ],
    defaults: { active: true, rating: 5 },
    prepare: (v) => ({ ...v, rating: Number(v.rating) || 5 }),
  },

  blog: {
    title: 'Blog & news',
    endpoint: '/blog',
    singular: 'post',
    del: ['admin', 'staff'],
    columns: [
      { key: 'title', label: 'Post', render: (d) => <div className="flex items-center gap-3"><Thumb src={d.coverImage} /><Name title={d.title} sub={`${d.category}, ${niceDate(d.publishedAt)}`} /></div> },
      { key: 'author', label: 'Author', render: (d) => d.authorDoctor?.name || d.author || '—' },
      { key: 'active', label: 'Status', render: (d) => (d.active ? <Badge tone="completed">Published</Badge> : <Badge tone="cancelled">Draft</Badge>) },
    ],
    fields: [
      { name: 'title', label: 'Title', required: true, full: true },
      { name: 'category', label: 'Category', type: 'select', options: ['Health tips', 'News', 'Announcements', 'Parenting', 'Events'] },
      { name: 'author', label: 'Author name', help: 'Shown when no doctor is chosen below, e.g. "Navyug Medical Center"' },
      {
        name: 'authorDoctor',
        label: 'Written or reviewed by (doctor)',
        type: 'ref',
        endpoint: '/doctors',
        help: 'The post then shows this doctor as the author, with a short bio and a link to their profile. Google gives more weight to health articles from a named doctor.',
      },
      { name: 'publishedAt', label: 'Publish date', type: 'date' },
      { name: 'tags', label: 'Tags', type: 'tags' },
      { name: 'coverImage', label: 'Cover image', type: 'image', folder: 'blog' },
      { name: 'excerpt', label: 'Summary', type: 'textarea', rows: 2 },
      { name: 'content', label: 'Article', type: 'longtext', rows: 14, help: 'Leave a blank line between paragraphs' },
      { name: 'active', label: 'Published', type: 'boolean' },
    ],
    defaults: { active: true, category: 'Health tips' },
  },

  announcements: {
    title: 'Announcements',
    intro: 'Short notices shown in the yellow strip under the header.',
    endpoint: '/announcements',
    singular: 'announcement',
    del: ['admin', 'staff'],
    searchable: false,
    columns: [
      { key: 'title', label: 'Announcement', render: (d) => <Name title={d.title} sub={d.link} /> },
      { key: 'endsAt', label: 'Runs', render: (d) => <span className="text-sm">{d.startsAt ? niceDate(d.startsAt) : 'Now'} – {d.endsAt ? niceDate(d.endsAt) : 'no end'}</span> },
      { key: 'active', label: 'Status', render: (d) => <Active doc={d} /> },
    ],
    fields: [
      { name: 'title', label: 'Text', required: true, full: true },
      { name: 'link', label: 'Link (optional)', type: 'link', placeholder: '/contact' },
      { name: 'showInTicker', label: 'Show in header strip', type: 'boolean' },
      { name: 'startsAt', label: 'Start date', type: 'date' },
      { name: 'endsAt', label: 'End date', type: 'date' },
      activeField,
    ],
    defaults: { active: true, showInTicker: true },
  },

  gallery: {
    title: 'Gallery',
    endpoint: '/gallery',
    singular: 'photo or video',
    del: ['admin', 'staff'],
    columns: [
      { key: 'title', label: 'Item', render: (d) => <div className="flex items-center gap-3"><Thumb src={d.type === 'video' ? d.thumbnail : d.url} /><Name title={d.title || 'Untitled'} sub={d.type} /></div> },
      { key: 'category', label: 'Category' },
      { key: 'active', label: 'Website', render: (d) => <Active doc={d} /> },
    ],
    fields: (doc) => [
      { name: 'title', label: 'Caption' },
      { name: 'category', label: 'Category', type: 'select', options: ['Hospital', 'Wards', 'Facilities', 'Team', 'Events', 'Videos'] },
      { name: 'type', label: 'Type', type: 'select', options: ['image', 'video'], placeholder: false },
      { name: 'url', label: 'Photo (or YouTube link for videos)', type: doc?.type === 'video' ? 'url' : 'image', folder: 'gallery', full: true },
      { name: 'thumbnail', label: 'Video thumbnail (optional)', type: 'image', folder: 'gallery' },
      activeField,
      orderField,
    ],
    defaults: { active: true, type: 'image', category: 'Hospital' },
  },

  partners: {
    title: 'Insurance, TPA & accreditations',
    endpoint: '/partners',
    singular: 'partner',
    filters: [{ name: 'type', label: 'Type', options: PARTNER_OPTIONS }],
    columns: [
      { key: 'name', label: 'Name', render: (d) => <div className="flex items-center gap-3"><Thumb src={d.logo} /><Name title={d.name} sub={d.website} /></div> },
      { key: 'type', label: 'Type', render: (d) => <Badge tone="confirmed">{PARTNER_TYPES[d.type] || d.type}</Badge> },
      { key: 'cashless', label: 'Claims', render: (d) => (d.type === 'accreditation' ? <span className="text-muted">—</span> : d.cashless === false ? 'Reimbursement only' : 'Cashless') },
      { key: 'active', label: 'Website', render: (d) => <Active doc={d} /> },
    ],
    fields: [
      { name: 'name', label: 'Name', required: true },
      { name: 'type', label: 'Type', type: 'select', options: PARTNER_OPTIONS, placeholder: false, help: 'TPA = third-party administrator, e.g. Medi Assist' },
      { name: 'logo', label: 'Logo', type: 'image', folder: 'partners', help: 'Without a logo, the website shows the initials' },
      { name: 'cashless', label: 'Cashless treatment', type: 'boolean', help: 'Turn off if patients must pay and claim later (reimbursement only)', showIf: (v) => v.type !== 'accreditation' },
      { name: 'description', label: 'Short note', type: 'textarea', rows: 2, full: true, help: 'Who a scheme is for, or what an accreditation means for patients' },
      { name: 'certificateNo', label: 'Certificate number', showIf: (v) => v.type === 'accreditation' },
      { name: 'validTill', label: 'Valid till', type: 'date', showIf: (v) => v.type === 'accreditation' },
      { name: 'website', label: 'Website', type: 'url' },
      activeField,
      orderField,
    ],
    defaults: { active: true, type: 'insurance', cashless: true },
  },

  faqs: {
    title: 'FAQs',
    endpoint: '/faqs',
    singular: 'question',
    columns: [
      { key: 'question', label: 'Question', render: (d) => <Name title={d.question} sub={<span className="line-clamp-1 max-w-lg">{d.answer}</span>} /> },
      { key: 'category', label: 'Category' },
      { key: 'active', label: 'Website', render: (d) => <Active doc={d} /> },
    ],
    fields: [
      { name: 'question', label: 'Question', required: true, full: true },
      { name: 'answer', label: 'Answer', type: 'textarea', rows: 4, required: true },
      { name: 'category', label: 'Category', type: 'select', options: ['General', 'Appointments', 'Emergency', 'Insurance & billing', 'Visitors', 'Reports'] },
      orderField,
      activeField,
    ],
    defaults: { active: true, category: 'General' },
  },


  users: {
    title: 'Staff accounts',
    intro: 'Admins manage everything. Pharmacists manage inventory. Staff manage appointments and website content, and can issue medicines.',
    endpoint: '/admin/users',
    singular: 'user',
    write: ['admin'],
    filters: [{ name: 'role', label: 'Role', options: ['admin', 'pharmacist', 'staff'] }],
    columns: [
      { key: 'name', label: 'Name', render: (d) => <Name title={d.name} sub={<a href={`mailto:${d.email}`} className="inline-flex items-center gap-1 hover:underline"><Mail className="h-3 w-3" /> {d.email}</a>} /> },
      { key: 'role', label: 'Role', render: (d) => <Badge tone={d.role} /> },
      { key: 'lastLoginAt', label: 'Last login', render: (d) => (d.lastLoginAt ? niceDate(d.lastLoginAt, { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : 'Never') },
      { key: 'active', label: 'Status', render: (d) => (d.active ? <Badge tone="completed">Active</Badge> : <Badge tone="cancelled">Disabled</Badge>) },
    ],
    fields: (doc) => [
      { name: 'name', label: 'Full name', required: true, maxLength: 100, personName: true },
      { name: 'email', label: 'Email (login)', type: 'email', required: true },
      { name: 'phone', label: 'Phone', type: 'tel' },
      { name: 'role', label: 'Role', type: 'select', options: ['admin', 'pharmacist', 'staff'], placeholder: false },
      { name: 'password', label: doc?._id ? 'New password (leave empty to keep)' : 'Password', type: 'password', required: !doc?._id, help: 'At least 8 characters, with a letter and a number' },
      { name: 'active', label: 'Account active', type: 'boolean' },
    ],
    defaults: { role: 'staff', active: true },
    prepare: (v) => {
      const out = { ...v };
      if (!out.password) delete out.password;
      delete out.lastLoginAt;
      return out;
    },
  },

  suppliers: {
    title: 'Suppliers',
    endpoint: '/inventory/suppliers',
    singular: 'supplier',
    write: ['admin', 'pharmacist'],
    columns: [
      { key: 'name', label: 'Supplier', render: (d) => <Name title={d.name} sub={d.address} /> },
      { key: 'contactPerson', label: 'Contact', render: (d) => <Name title={d.contactPerson} sub={d.phone} /> },
      { key: 'gstin', label: 'GSTIN / Drug licence', render: (d) => <Name title={d.gstin || '—'} sub={d.drugLicenseNo} /> },
    ],
    fields: [
      { name: 'name', label: 'Firm name', required: true },
      { name: 'contactPerson', label: 'Contact person' },
      { name: 'phone', label: 'Phone', type: 'tel' },
      { name: 'email', label: 'Email', type: 'email' },
      { name: 'gstin', label: 'GSTIN', maxLength: 15 },
      { name: 'drugLicenseNo', label: 'Drug licence no.' },
      { name: 'address', label: 'Address', type: 'textarea', rows: 2 },
      { name: 'notes', label: 'Notes', type: 'textarea', rows: 2 },
      { name: 'active', label: 'Active', type: 'boolean' },
    ],
    defaults: { active: true },
  },
};

export { inr };
