/* eslint-disable no-await-in-loop */
// DEMO CONTENT — every name, number, address and photo here is a placeholder.
// Replace it from the admin panel (or edit this file and run `npm run seed:fresh`).
import { Settings } from '../models/Settings.js';
import {
  Department,
  Doctor,
  Treatment,
  Equipment,
  Banner,
  Testimonial,
  BlogPost,
  Announcement,
  GalleryItem,
  Partner,
  Faq,
} from '../models/content.js';
import { Medicine, Batch, StockMovement, Supplier, Purchase } from '../models/inventory.js';
import { Appointment, Enquiry, ActivityLog } from '../models/requests.js';
import { seedExtra } from './extra-data.js';
import { istDate } from '../utils/dates.js';

const U = (id, w = 1200) => `https://images.unsplash.com/photo-${id}?auto=format&fit=crop&w=${w}&q=70`;

/** Demo empanelment list. Replace with the hospital's real list before going live. */
export const DEMO_PARTNERS = [
  ...[
    'Aditya Birla Health Insurance', 'Bajaj Allianz General Insurance', 'Care Health Insurance', 'HDFC ERGO General Insurance',
    'ICICI Lombard General Insurance', 'ManipalCigna Health Insurance', 'National Insurance Company', 'New India Assurance',
    'Niva Bupa Health Insurance', 'Oriental Insurance Company', 'SBI General Insurance', 'Star Health and Allied Insurance',
    'Tata AIG General Insurance', 'United India Insurance',
  ].map((name) => ({ name, type: 'insurance' })),
  { name: 'Reliance General Insurance', type: 'insurance', cashless: false },
  ...['Ericson Insurance TPA', 'Family Health Plan (FHPL)', 'Health India Insurance TPA', 'Heritage Health TPA', 'MDIndia Health Insurance TPA', 'Medi Assist', 'Paramount Health Services', 'Raksha Health Insurance TPA', 'Vidal Health TPA'].map((name) => ({ name, type: 'tpa' })),
  { name: 'Ayushman Bharat PM-JAY', type: 'government', description: 'Free treatment up to ₹5 lakh a year per family for eligible card holders.' },
  { name: 'CGHS', type: 'government', description: 'Central Government Health Scheme, for central government employees and pensioners.' },
  { name: 'ECHS', type: 'government', description: 'Ex-Servicemen Contributory Health Scheme, for ex-servicemen and their families.' },
  { name: 'ESIC', type: 'government', description: 'Employees’ State Insurance, on referral from your ESI dispensary.' },
  { name: 'State health scheme', type: 'government', description: 'Add your state’s scheme name here.' },
  { name: 'NABH', type: 'accreditation', order: 1, description: 'National Accreditation Board for Hospitals. Checks patient safety, infection control and quality of care.' },
  { name: 'NABL', type: 'accreditation', order: 2, description: 'National Accreditation Board for Testing and Calibration Laboratories. Covers our pathology lab.' },
  { name: 'ISO 9001:2015', type: 'accreditation', order: 3, description: 'Quality management certification for hospital processes.' },
];

/** Placeholder product photo for a medicine, chosen by its form (varied so lists don't repeat one picture). */
const MED_PHOTOS = {
  Tablet: ['1584308666744-24d5c474f2ae', '1631549916768-4119b2e5f926', '1550572017-edd951b55104', '1512069772995-ec65ed45afd6', '1628771065518-0d82f1938462', '1607619056574-7b8d3ee536b2'],
  Capsule: ['1587854692152-cbe660dbde88', '1583088580009-2d947c3e90a6', '1584362917165-526a968579e8'],
  Syrup: ['1608571423902-eed4a5ad8108', '1626716493137-b67fe9501e76'],
  Suspension: ['1608571423902-eed4a5ad8108'],
  Injection: ['1579165466741-7f35e4755660', '1615631648086-325025c9e51e', '1576671081837-49000212a370'],
  Solution: ['1516574187841-cb9cc2ca948b'],
  Ointment: ['1620916566398-39f1143ab7be'],
  Cream: ['1620916566398-39f1143ab7be'],
  Gel: ['1620916566398-39f1143ab7be'],
  Drops: ['1617897903246-719242758050'],
  Inhaler: ['1576602976047-174e57a47881'],
  Powder: ['1584017911766-d451b3d0e843'],
  Device: ['1579165466741-7f35e4755660'],
  Other: ['1471864190281-a93a3070b6de'],
};
export const medicinePhoto = (form, i = 0) => {
  const list = MED_PHOTOS[form] || MED_PHOTOS.Other;
  return U(list[i % list.length], 600);
};
const IMG = {
  building: U('1586773860418-d37222d8fce3', 1600),
  reception: U('1519494026892-80bbd2d6fd0d', 1600),
  ot: U('1516549655169-df83a0774514'),
  procedure: U('1551076805-e1869033e561'),
  surgeons: U('1504813184591-01572f98c85f'),
  surgeonsTop: U('1579684385127-1ef15d508118'),
  ward: U('1538108149393-fbbd81895907'),
  lab: U('1527613426441-4da17471b66d'),
  heart: U('1530026405186-ed1f139313f8'),
  xray: U('1530497610245-94d3c16cda28'),
  scans: U('1581595219315-a187dd40c322'),
  doctorCoat: U('1532938911079-1b06ac7ceec7'),
  stethoscope: U('1505751172876-fa1923c5c528'),
  stethoscope2: U('1584982751601-97dcc096659c'),
  pills: U('1607619056574-7b8d3ee536b2'),
  pharmacy: U('1631549916768-4119b2e5f926'),
  elderly: U('1576765608535-5f04d1e3f289'),
  care: U('1584515933487-779824d29309'),
  dna: U('1628595351029-c2bf17511435'),
  dental: U('1629909613654-28e377c37b09'),
  brain: U('1559757148-5c350d0d3c56'),
  monitor: U('1666214280557-f1b5022eb634'),
};

export async function wipeDemo() {
  await Promise.all(
    [Settings, Department, Doctor, Treatment, Equipment, Banner, Testimonial, BlogPost, Announcement, GalleryItem, Partner, Faq, Medicine, Batch, StockMovement, Supplier, Purchase, Appointment, Enquiry, ActivityLog].map((M) => M.deleteMany({}))
  );
}

export async function seedDemo() {
  if (await Settings.exists({})) {
    console.log('[seed] Settings already exist — skipping demo content.');
    return;
  }

  /* ---------- Settings ---------- */
  await Settings.create({
    key: 'site',
    hospitalName: 'Navyug Medical Center',
    legalName: 'Navyug Medical Centre Pvt. Ltd.',
    tagline: 'Care for every family, every hour of the day',
    shortDescription:
      'Quality healthcare on Malviya Road, Basti: general surgery, orthopaedics, obstetrics & gynaecology, paediatrics and radiology, with MRI, CT, operation theatres and ambulance service.',
    established: 2012,
    about: {
      intro:
        'Navyug Medical Centre Pvt. Ltd., located on Malviya Road, Basti, Uttar Pradesh, is committed to providing quality healthcare services with a focus on patient safety, comfort, and well-being.',
      history:
        'Our hospital aims to deliver comprehensive healthcare through modern medical facilities, qualified healthcare professionals, and dedicated support staff. We strive to create a patient-friendly environment where every individual receives compassionate care, proper attention, and timely medical assistance.\nWe believe that healthcare is not just about treating illness but also about promoting health, improving quality of life, and building trust with patients and their families.',
      vision: 'To become a trusted healthcare destination by providing accessible, reliable, and quality medical services.',
      mission: 'To deliver patient-centred healthcare with compassion, professionalism, safety, and continuous improvement.',
      values: ['Patient-Centred Care', 'Compassion and Respect', 'Patient Safety', 'Professional Ethics', 'Quality and Excellence', 'Transparency and Trust'],
      image: IMG.building,
    },
    contact: {
      addressLine: 'Malviya Road',
      city: 'Basti',
      state: 'Uttar Pradesh',
      pincode: '272001',
      phone: '+91 91989 16147',
      phoneAlt: '+91 73880 37152',
      emergency: '+91 91989 16147',
      ambulance: '+91 87872 53984',
      whatsapp: '919214414151',
      email: 'navyugmedicalcentre1@gmail.com',
      mapEmbedUrl: 'https://www.google.com/maps?q=Navyug+Medical+Centre,+Malviya+Road,+Basti,+Uttar+Pradesh&output=embed',
      mapLink: 'https://www.google.com/maps/search/?api=1&query=Navyug+Medical+Centre+Malviya+Road+Basti',
      workingHours: 'Emergency and ambulance service available 24×7',
    },
    insurance: { deskPhone: '+91 98765 43212', deskHours: 'Mon – Sat, 8 AM – 8 PM. Emergency admissions 24×7.', deskLocation: 'Ground floor, next to the billing counter' },
    opdTimings: [
      { label: 'Monday – Saturday', time: '9:00 AM – 2:00 PM, 5:00 PM – 8:00 PM' },
      { label: 'Sunday', time: '10:00 AM – 1:00 PM (selected doctors)' },
      { label: 'Emergency & pharmacy', time: 'Open 24×7' },
    ],
    stats: { beds: 100, doctors: 8, departments: 5, patients: 150000 },
    highlights: [
      { title: 'Ambulance service', text: 'Our own ambulance for emergencies and patient transfers.', icon: 'Ambulance' },
      { title: 'Advanced diagnostics', text: 'MRI, CT scan, X-ray, ultrasound and ECG under one roof.', icon: 'ScanLine' },
      { title: 'Major & minor OT', text: 'Fully equipped major and minor operation theatres, with C-arm imaging for precise surgery.', icon: 'Scissors' },
      { title: 'Labour room', text: 'A dedicated labour room for safe deliveries, with our gynaecologist and paediatrician close at hand.', icon: 'Baby' },
      { title: 'Blood bank & pharmacy', text: 'Blood bank and pharmacy services through trusted outsourced partners.', icon: 'Droplet' },
      { title: 'Canteen', text: 'An on-site canteen for patients, families and attendants.', icon: 'UtensilsCrossed' },
    ],
    leadership: [
      { name: 'Dr. Shashi Srivastava', role: 'Senior Obstetrician & Gynaecologist', photo: '', bio: 'MBBS, DFW, DGO (NARCHI, Kolkata). Over 45 years of experience in pregnancy care, normal and caesarean deliveries, and gynaecological surgery.' },
      { name: 'Dr. Abhijat Kumar', role: 'General & Laparoscopic Surgeon', photo: '', bio: 'MBBS, MS (Surgery), FMAS. 14 years of experience in laparoscopic, hernia, gallbladder, thyroid and breast surgery.' },
      { name: 'Dr. Divyjat Kumar', role: 'Radiologist', photo: '', bio: 'MBBS, MD (Radio Diagnosis). Reports MRI, CT scan, ultrasound and X-ray at the hospital’s diagnostics centre.' },
    ],
    awards: [
      { title: 'Best Community Hospital (placeholder)', issuer: 'State Health Awards', year: '2024' },
      { title: 'Excellence in Emergency Care (placeholder)', issuer: 'Regional Medical Association', year: '2023' },
      { title: 'Clean Hospital Certificate (placeholder)', issuer: 'District Health Department', year: '2022' },
    ],
    infrastructure: [
      { title: 'Major operation theatre', text: 'For laparoscopic, general, gynaecological, urological and orthopaedic surgery, with C-arm imaging.', image: IMG.ot },
      { title: 'Minor operation theatre', text: 'For biopsies, small procedures and day-care surgery.', image: IMG.procedure },
      { title: 'Labour room', text: 'A dedicated labour room for safe normal and assisted deliveries.', image: IMG.care },
      { title: 'Advanced diagnostics', text: 'MRI, CT scan, X-ray, ultrasound and ECG, reported by our radiologists.', image: IMG.scans },
    ],
    social: { facebook: 'https://facebook.com/', instagram: 'https://instagram.com/', youtube: 'https://youtube.com/', twitter: '', linkedin: '' },
    medicine: { showPublicCatalogue: true, showPrice: true, showStock: true },
    // FSDA UP order (1 Oct 2026): fill in the real licence numbers and pharmacist in Site settings → Pharmacy.
    pharmacy: { name: 'Navyug Medical Center Pharmacy', licenceHolder: '', address: '', licences: [], pharmacists: [] },
    inventory: { expiryAlertDays: 90, defaultReorderLevel: 20 },
    seo: {
      metaTitle: 'Navyug Medical Center, Basti — Surgery, Maternity, Child Care & Diagnostics',
      metaDescription: 'Navyug Medical Center, Malviya Road, Basti: general surgery, orthopaedics, obstetrics & gynaecology, paediatrics, MRI, CT, X-ray, ultrasound, ambulance and online appointment booking.',
    },
  });

  /* ---------- Departments ---------- */
  const deptData = [
    ['General Surgery', 'Scissors', 'Planned and emergency surgery, including laparoscopic (keyhole), thyroid, breast, colon and urological operations.', IMG.surgeons, ['Laparoscopic gallbladder and appendix surgery', 'Hernia repair', 'Thyroid surgery', 'Colon surgery', 'Mastectomy and biopsies', 'Kidney, prostate and bladder procedures (PCNL, URSL, TURP, TURBT, RIRS)']],
    ['Orthopaedics', 'Bone', 'Fractures, joint pain, back and neck problems, and bone and joint surgery.', IMG.xray, ['Fracture treatment and fixation', 'C-arm guided bone surgery', 'Joint pain', 'Back and neck pain', 'Sports injuries']],
    ['Obstetrics & Gynaecology', 'HeartHandshake', 'Pregnancy care, safe delivery and women’s health at every age.', IMG.care, ['Antenatal care', 'Normal and caesarean delivery', 'Dedicated labour room', 'Laparoscopic hysterectomy', 'Menstrual and gynaecological problems']],
    ['Paediatrics', 'Baby', 'Care for newborns, children and teenagers, including vaccinations.', IMG.elderly, ['Newborn care', 'Vaccination', 'Childhood illnesses and infections', 'Growth and nutrition']],
    ['Radiology', 'ScanLine', 'MRI, CT scan, X-ray, ultrasound and ECG, reported by experienced radiologists.', IMG.scans, ['MRI', 'CT scan', 'X-ray', 'Ultrasound', 'ECG']],
  ];
  const departments = {};
  for (const [i, [name, icon, shortDescription, image, services]] of deptData.entries()) {
    departments[name] = await Department.create({
      name,
      icon,
      shortDescription,
      image,
      services,
      description: `${shortDescription} The ${name} department at Navyug Medical Center is led by experienced consultants and supported by trained nurses and modern equipment. We explain every step of the diagnosis and treatment, so you and your family can make decisions with confidence.\n\nOPD runs six days a week. For urgent problems, our emergency department is open 24×7.`,
      featured: i < 8,
      order: i,
    });
  }
  const D = (n) => departments[n]._id;

  /* ---------- Treatments ---------- */
  // Kidney, ureter, prostate and bladder procedures sit under General Surgery: the hospital has no separate urology department.
  const tData = [
    ['Laparoscopic Cholecystectomy', 'General Surgery', 'Keyhole surgery to remove a gallbladder with stones.', ['Pain in the upper right abdomen', 'Pain or nausea after fatty meals', 'Bloating and indigestion', 'Jaundice'], 'Done under general anaesthesia through three or four small cuts. A camera guides the surgeon, and the gallbladder is removed through one of the cuts.', 'Most patients go home in 1–2 days and return to normal work in about a week.', '1–2 days stay', IMG.surgeonsTop],
    ['Laparoscopic Appendectomy', 'General Surgery', 'Keyhole surgery to remove an inflamed appendix.', ['Pain that starts around the navel and moves to the lower right abdomen', 'Fever', 'Nausea and vomiting', 'Loss of appetite'], 'Under general anaesthesia, the appendix is removed through two or three small cuts with the help of a camera. It is often done as an emergency.', 'Most patients go home in 1–2 days and return to normal activity within 1–2 weeks.', '1–2 days stay', IMG.ot],
    ['Hernia Repair', 'General Surgery', 'Open or laparoscopic repair of a hernia, usually with a mesh.', ['Bulge in the groin or belly', 'Pain while lifting or coughing', 'Heaviness in the abdomen'], 'The bulging tissue is pushed back into place and the weak area is strengthened with a mesh, either through small keyhole cuts or one open cut.', 'Walk the same day; avoid lifting heavy weights for 4–6 weeks.', 'Day care / 1 day', IMG.surgeons],
    ['Thyroid Surgery', 'General Surgery', 'Removal of part or all of the thyroid gland for goitre, nodules or cancer.', ['Swelling in the front of the neck', 'Difficulty swallowing or breathing', 'Change in voice', 'Thyroid nodule found on a scan'], 'Done under general anaesthesia through a small cut in a natural skin crease of the neck. Part of the gland or the whole gland is removed, depending on the condition.', 'Usually 2–3 days in hospital. Some patients need thyroid hormone tablets afterwards; your surgeon will advise you.', '2–3 days stay', IMG.surgeonsTop],
    ['Colon Surgery', 'General Surgery', 'Surgery for diseases of the large bowel, such as tumours, blockage or perforation.', ['Change in bowel habits', 'Blood in stool', 'Abdominal pain or swelling', 'Unexplained weight loss'], 'Under general anaesthesia, the diseased part of the colon is removed and the healthy ends are joined. It is done by open or laparoscopic surgery, depending on the case.', 'Hospital stay is usually 5–7 days, with a gradual return to normal diet. Full recovery takes a few weeks.', '5–7 days stay', IMG.ot],
    ['Biopsies', 'General Surgery', 'Taking a small sample of tissue to find the exact cause of a lump or abnormal area.', ['Lump or swelling', 'Enlarged lymph nodes', 'Abnormal finding on a scan', 'Non-healing ulcer'], 'A small piece of tissue is removed with a needle or a minor surgical cut, usually under local anaesthesia, and sent to the laboratory for examination.', 'Most patients go home the same day. Results are usually ready within a few days.', 'Day care', IMG.lab],
    ['Mastectomy', 'General Surgery', 'Surgery to remove the breast, most often as treatment for breast cancer.', ['Breast lump', 'Change in the shape or skin of the breast', 'Nipple discharge or a pulled-in nipple', 'Breast cancer confirmed on biopsy'], 'Done under general anaesthesia. The breast tissue, and when needed the lymph nodes in the armpit, are removed. The surgeon explains the extent of surgery in advance.', 'Usually 2–4 days in hospital. A drain may stay for a few days, and arm exercises help recovery.', '2–4 days stay', IMG.surgeons],
    ['Laparoscopic Hysterectomy', 'Obstetrics & Gynaecology', 'Keyhole surgery to remove the uterus.', ['Heavy or prolonged periods', 'Fibroids', 'Persistent pelvic pain', 'Uterine prolapse'], 'Under general anaesthesia, the uterus is removed through small cuts in the abdomen with the help of a camera, so there is no large scar.', 'Most patients go home in 2–3 days and return to light work in 2–3 weeks.', '2–3 days stay', IMG.ot],
    ['PCNL (Percutaneous Nephrolithotomy)', 'General Surgery', 'Keyhole removal of large kidney stones through a small cut in the back.', ['Severe pain in the back or side', 'Blood in urine', 'Repeated urine infections', 'Large kidney stone on a scan'], 'Under anaesthesia, a thin tube is passed into the kidney through a small cut in the back, guided by X-ray (C-arm). The stone is broken up and removed.', 'Hospital stay is usually 2–3 days. A small tube may stay in the kidney for a short time.', '2–3 days stay', IMG.procedure],
    ['URSL (Ureteroscopic Lithotripsy)', 'General Surgery', 'Removal of stones in the ureter with a thin telescope — no cuts.', ['Sudden severe pain from the side to the groin', 'Blood in urine', 'Nausea and vomiting', 'Burning while passing urine'], 'A thin telescope is passed through the urinary passage into the ureter. The stone is broken into small pieces and removed.', 'Most patients go home in a day. A temporary stent may be placed and removed later.', '1 day stay', IMG.procedure],
    ['TURP (Transurethral Resection of the Prostate)', 'General Surgery', 'Telescopic surgery for an enlarged prostate — no outside cuts.', ['Weak urine stream', 'Frequent urination at night', 'Difficulty starting urination', 'Feeling that the bladder is not empty'], 'Under spinal anaesthesia, a telescope is passed through the urinary passage and the excess prostate tissue blocking the flow of urine is removed.', 'A catheter is usually kept for 2–3 days. Most patients go home in 2–3 days.', '2–3 days stay', IMG.procedure],
    ['TURBT (Transurethral Resection of Bladder Tumour)', 'General Surgery', 'Telescopic removal of a tumour from the bladder.', ['Blood in urine', 'Burning or frequent urination', 'Bladder growth seen on a scan'], 'Under anaesthesia, a telescope is passed into the bladder and the tumour is removed. The tissue is sent for examination to plan further treatment.', 'Usually 1–2 days in hospital with a catheter. Regular check-ups follow.', '1–2 days stay', IMG.procedure],
    ['OIU (Optical Internal Urethrotomy)', 'General Surgery', 'Telescopic treatment of a narrowing (stricture) in the urinary passage.', ['Thin or weak urine stream', 'Straining to pass urine', 'Spraying of urine', 'Repeated urine infections'], 'Under anaesthesia, a telescope is passed into the urethra and the narrowed part is opened with a fine blade.', 'A catheter is kept for a few days. Most patients go home in 1–2 days.', '1–2 days stay', IMG.procedure],
    ['Laparoscopic Nephrectomy', 'General Surgery', 'Keyhole surgery to remove a kidney that is diseased or no longer working.', ['Non-functioning kidney', 'Kidney tumour', 'Severe kidney damage from stones or infection'], 'Under general anaesthesia, the kidney is removed through small cuts with the help of a camera, which means less pain and a smaller scar than open surgery.', 'Hospital stay is usually 3–4 days; normal activity in 3–4 weeks.', '3–4 days stay', IMG.surgeonsTop],
    ['CLT (Cystolithotripsy)', 'General Surgery', 'Telescopic breaking and removal of bladder stones — no cuts.', ['Pain in the lower abdomen', 'Interrupted urine stream', 'Blood in urine', 'Frequent urination'], 'Under anaesthesia, a telescope is passed into the bladder; the stone is broken into small pieces and washed out.', 'Most patients go home in a day.', '1 day stay', IMG.procedure],
    ['RIRS (Retrograde Intrarenal Surgery)', 'General Surgery', 'Laser removal of kidney stones with a flexible telescope through the natural urinary passage — no cuts.', ['Kidney stones', 'Pain in the side or back', 'Blood in urine'], 'Under anaesthesia, a flexible telescope is passed up to the kidney through the urinary passage and the stone is broken into fine dust with a laser.', 'Most patients go home in a day. A temporary stent may be placed.', '1 day stay', IMG.procedure],
  ];
  // A free Unsplash photo that matches each procedure (Biopsies keeps its own uploaded photo).
  const TREATMENT_PHOTOS = {
    'Laparoscopic Cholecystectomy': U('1619901399360-9c8a7d4e68ec'),
    'Laparoscopic Appendectomy': U('1514416309827-bfb0cf433a2d'),
    'Laparoscopic Hysterectomy': U('1758206523711-f20bb01033a5'),
    'Laparoscopic Nephrectomy': U('1559757175-053139280de2'),
    'Colon Surgery': U('1743767587738-ef68817838cf'),
    'Hernia Repair': U('1769029174021-b305fa92f0ae'),
    Mastectomy: U('1598885159329-9377168ac375'),
    'Thyroid Surgery': U('1769029174099-30d43d3e86b1'),
    'PCNL (Percutaneous Nephrolithotomy)': U('1715527498501-4eb81f7ce451'),
    'RIRS (Retrograde Intrarenal Surgery)': U('1784864535284-fc27093e5863'),
    'URSL (Ureteroscopic Lithotripsy)': U('1788851039430-97719f9a8376'),
    'TURBT (Transurethral Resection of Bladder Tumour)': U('1784864144666-a2bffcc20a6f'),
    'TURP (Transurethral Resection of the Prostate)': U('1784864144665-b1458bafa4c4'),
    'OIU (Optical Internal Urethrotomy)': U('1784864624101-611116d9a0ae'),
    'CLT (Cystolithotripsy)': U('1784256066763-465082ea6dc8'),
  };
  const treatments = {};
  for (const [name, dept, shortDescription, symptoms, procedure, recovery, duration, image] of tData) {
    treatments[name] = await Treatment.create({ name, department: D(dept), shortDescription, symptoms, procedure, recovery, duration, image: TREATMENT_PHOTOS[name] || image });
  }
  const T = (...names) => names.map((n) => treatments[n]._id);

  /* ---------- Doctors ---------- */
  // day: 0 Sun … 6 Sat
  const mornings = (days, start = '09:30', end = '13:30', room) => days.map((day) => ({ day, start, end, room }));
  // OPD days and hours below are a starting point: confirm each doctor's real timings and set them in admin → Doctors.
  // Fees are left out until the hospital confirms them. Photos are empty so the site shows initials, not a stock face.
  const opd = mornings([1, 2, 3, 4, 5, 6], '10:00', '14:00');
  const doctorData = [
    { name: 'Dr. Naveen Kumar', dept: 'Radiology', designation: 'Radiologist', qualification: 'MBBS, DCH (IMA, Delhi)', specialisation: 'Radiology & Imaging', experience: 45, expertise: ['X-ray', 'Ultrasound', 'CT scan', 'MRI'], schedule: mornings([1, 2, 3, 4, 5, 6], '09:00', '17:00', 'Radiology') },
    { name: 'Dr. Shashi Srivastava', dept: 'Obstetrics & Gynaecology', designation: 'Obstetrician & Gynaecologist', qualification: 'MBBS, DFW, DGO (NARCHI, Kolkata)', specialisation: 'Obstetrics & Gynaecology', experience: 45, expertise: ['Pregnancy care', 'Normal and caesarean delivery', 'Gynaecological problems', 'Laparoscopic hysterectomy'], treatments: T('Laparoscopic Hysterectomy'), schedule: opd },
    { name: 'Dr. Abhijat Kumar', dept: 'General Surgery', designation: 'General Surgeon', qualification: 'MBBS, MS (Surgery), FMAS', specialisation: 'General & Laparoscopic Surgery', experience: 14, expertise: ['Laparoscopic surgery', 'Gallbladder and appendix', 'Hernia', 'Thyroid and breast surgery'], treatments: T('Laparoscopic Cholecystectomy', 'Laparoscopic Appendectomy', 'Hernia Repair', 'Thyroid Surgery', 'Colon Surgery', 'Biopsies', 'Mastectomy'), schedule: opd },
    { name: 'Dr. Divyjat Kumar', dept: 'Radiology', designation: 'Radiologist', qualification: 'MBBS, MD (Radio Diagnosis)', specialisation: 'Radio Diagnosis', experience: 2, expertise: ['MRI', 'CT scan', 'Ultrasound', 'X-ray'], schedule: mornings([1, 2, 3, 4, 5, 6], '09:00', '17:00', 'Radiology') },
    { name: 'Dr. Mohammad Amir', dept: 'Paediatrics', designation: 'Paediatrician', qualification: 'MBBS', specialisation: 'Child Health', experience: 3, expertise: ['Newborn care', 'Vaccination', 'Childhood illnesses'], schedule: opd },
    { name: 'Dr. Pradeep Kumar Srivastava', dept: 'Orthopaedics', designation: 'Orthopaedic Surgeon', qualification: 'MBBS, MS (Orthopaedics)', specialisation: 'Orthopaedics', experience: 3, expertise: ['Fractures', 'Joint pain', 'Back and neck pain', 'Sports injuries'], schedule: opd },
    { name: 'Dr. Pravin Kumar Srivastava', dept: null, designation: 'Pathologist', qualification: 'MBBS, DCP', specialisation: 'Pathology', experience: 39, expertise: ['Blood tests', 'Biopsy reporting', 'Laboratory quality'], schedule: [] },
    { name: 'Dr. Sarvesh Pathak', dept: null, designation: 'Anaesthesiologist', qualification: 'MBBS, MD (Anaesthesia), FIPM (Pain Physician)', specialisation: 'Anaesthesia & Pain Medicine', experience: 3, expertise: ['Anaesthesia for surgery', 'Pain management'], schedule: [] },
  ];
  const doctors = [];
  for (const [i, d] of doctorData.entries()) {
    doctors.push(
      await Doctor.create({
        name: d.name,
        photo: '',
        department: d.dept ? D(d.dept) : undefined,
        designation: d.designation,
        qualification: d.qualification,
        specialisation: d.specialisation,
        experience: d.experience,
        languages: ['Hindi', 'English'],
        expertise: d.expertise,
        treatments: d.treatments || [],
        schedule: d.schedule,
        about: `${d.name} is a ${d.designation.toLowerCase()} at Navyug Medical Center with ${d.experience} years of experience. Qualifications: ${d.qualification}.`,
        featured: true,
        order: i,
      })
    );
  }

  /* ---------- Equipment / advanced diagnostics ---------- */
  const eqData = [
    ['MRI', IMG.brain, 'Detailed, radiation-free images of the brain, spine, joints and soft tissues.', 'Radiology', []],
    ['CT Scan', IMG.scans, 'Fast cross-section imaging for head injury, stroke, chest, abdomen and kidney stones.', 'Radiology', []],
    ['X-Ray', IMG.xray, 'Quick images of bones, chest and abdomen for fractures, infections and more.', 'Radiology', []],
    ['Ultrasound', IMG.monitor, 'Radiation-free imaging for the abdomen, pregnancy and soft tissues.', 'Radiology', []],
    ['ECG', IMG.heart, 'A quick, painless check of the heart’s rhythm and electrical activity.', 'Radiology', []],
    ['C-Arm', IMG.ot, 'Live X-ray imaging in the operation theatre to guide bone, kidney-stone and other procedures.', 'Orthopaedics', T('PCNL (Percutaneous Nephrolithotomy)')],
  ];
  for (const [i, [name, image, purpose, dept, tr]] of eqData.entries()) {
    await Equipment.create({ name, image, purpose, description: `${purpose} Operated by trained technicians and reviewed by our specialists. (Placeholder — replace with the actual make and model.)`, department: D(dept), treatments: tr, order: i });
  }

  /* ---------- Banners ---------- */
  await Banner.insertMany([
    { title: 'Specialist care, close to home', subtitle: 'Experienced doctors in general surgery, orthopaedics, obstetrics & gynaecology, paediatrics and radiology, on Malviya Road, Basti.', image: IMG.building, ctaLabel: 'Book appointment', ctaLink: '/appointment', order: 0 },
    { title: 'Emergency open 24×7', subtitle: 'Ambulance service, operation theatres and labour room, ready when you need them.', image: IMG.reception, ctaLabel: 'Call emergency', ctaLink: 'tel:+919198916147', order: 1 },
    { title: 'Advanced diagnostics under one roof', subtitle: 'MRI, CT scan, X-ray, ultrasound and ECG.', image: IMG.scans, ctaLabel: 'See equipment', ctaLink: '/equipment', order: 2 },
  ]);

  /* ---------- Testimonials ---------- */
  await Testimonial.insertMany([
    { name: 'Ramesh Yadav', location: 'Local resident', treatment: 'Gallbladder surgery', rating: 5, message: 'The surgery was done with keyhole method and I was home in two days. The doctor explained everything to my family before and after. Very clean hospital.' },
    { name: 'Priya Saxena', location: 'Local resident', treatment: 'Delivery', rating: 5, message: 'The doctor and the nursing staff took care of me like family through my whole pregnancy. My baby and I were in safe hands.' },
    { name: 'Mohd. Salim', location: 'Nearby village', treatment: 'Emergency', rating: 5, message: 'My father had chest pain at 2 AM. The emergency team was ready, did the ECG within minutes and started treatment. We are very grateful.' },
    { name: 'Sunil Kumar', location: 'Local resident', treatment: 'Fracture', rating: 4, message: 'Fracture treated quickly, with X-ray and plaster done in one visit. The billing was clear and there were no surprises.' },
    { name: 'Anita Devi', location: 'Local resident', treatment: 'MRI scan', rating: 5, message: 'The MRI was done the same day and the report came quickly. The staff guided us at every step.' },
    { name: 'Rahul Mishra', location: 'Local resident', treatment: 'Child care', rating: 5, message: 'The paediatrician is very patient with children. Our son is no longer scared of hospital visits!' },
  ].map((t, i) => ({ ...t, order: i })));

  /* ---------- Blog ---------- */
  await BlogPost.insertMany([
    { title: 'Dengue season: warning signs you should not ignore', slug: 'dengue-warning-signs', category: 'Health tips', author: 'Navyug Medical Center', coverImage: IMG.stethoscope2, excerpt: 'High fever with body ache is common in monsoon. Here is when you should see a doctor immediately.', content: 'Dengue cases rise every monsoon. Most patients recover with rest and fluids, but some develop serious complications.\n\nSee a doctor immediately if you notice: severe stomach pain, repeated vomiting, bleeding from gums or nose, blood in vomit or stool, extreme tiredness or restlessness.\n\nDrink plenty of fluids — water, ORS, coconut water and soups. Take paracetamol for fever, and avoid painkillers like ibuprofen or aspirin unless your doctor advises them.\n\nPrevent mosquito breeding: empty coolers, flower pots and any standing water every week, and use nets and repellents.', tags: ['dengue', 'monsoon', 'fever'], publishedAt: new Date(Date.now() - 3 * 864e5) },
    { title: 'Simple daily habits for a healthy heart', slug: 'healthy-heart-habits', category: 'Health tips', author: 'Navyug Medical Center', coverImage: IMG.heart, excerpt: 'Heart disease is the leading cause of death in India — and most of it can be prevented.', content: 'Walk at least 30 minutes, five days a week. Cut down on salt, fried food and sugar. Stop smoking — the benefit starts within weeks.\n\nCheck your blood pressure, sugar and cholesterol every year after the age of 30, or earlier if heart disease runs in your family.\n\nChest pain, breathlessness or sweating on exertion are warning signs. Do not wait — come to the emergency immediately.', tags: ['heart', 'lifestyle'], publishedAt: new Date(Date.now() - 10 * 864e5) },
    { title: 'Your child’s vaccination schedule, explained', slug: 'child-vaccination-schedule', category: 'Parenting', author: 'Navyug Medical Center', coverImage: IMG.care, excerpt: 'Which vaccines your child needs and when — a simple guide for parents.', content: 'Vaccines protect children from serious diseases like measles, polio, whooping cough and hepatitis.\n\nAt birth: BCG, OPV-0, Hepatitis B. At 6, 10 and 14 weeks: DTP, IPV, Hib, Hepatitis B, Rotavirus, PCV. At 9 months: MMR. Boosters follow at 15–18 months and 4–6 years.\n\nKeep your vaccination card safe and bring it to every visit. A mild fever after a vaccine is normal and settles in a day.', tags: ['children', 'vaccination'], publishedAt: new Date(Date.now() - 20 * 864e5) },
    { title: 'MRI, CT, X-ray, ultrasound and ECG under one roof', slug: 'advanced-diagnostics', category: 'News', author: 'Navyug Medical Center', coverImage: IMG.scans, excerpt: 'Patients no longer need to travel elsewhere for advanced scans — our radiology department covers them all.', content: 'Our radiology department offers MRI, CT scan, X-ray, ultrasound and ECG, so patients can get their tests done in one place.\n\nScans are reported by our radiologists, and the results go straight to your treating doctor.', tags: ['news', 'radiology'], publishedAt: new Date(Date.now() - 35 * 864e5) },
  ]);

  /* ---------- Announcements ---------- */
  await Announcement.insertMany([
    { title: 'Free health check-up camp on the first Sunday of every month, 9 AM – 1 PM', link: '/contact', showInTicker: true },
    { title: 'Cashless treatment available with major insurance companies and TPAs', link: '/insurance', showInTicker: true },
  ]);

  /* ---------- Gallery ---------- */
  await GalleryItem.insertMany([
    { title: 'Hospital building', url: IMG.building, category: 'Hospital' },
    { title: 'Reception', url: IMG.reception, category: 'Hospital' },
    { title: 'General ward', url: IMG.ward, category: 'Wards' },
    { title: 'Operation theatre', url: IMG.ot, category: 'Facilities' },
    { title: 'Minor operation theatre', url: IMG.procedure, category: 'Facilities' },
    { title: 'Laboratory', url: IMG.lab, category: 'Facilities' },
    { title: 'Radiology', url: IMG.scans, category: 'Facilities' },
    { title: 'Pharmacy', url: IMG.pharmacy, category: 'Facilities' },
    { title: 'Our surgical team', url: IMG.surgeons, category: 'Team' },
    { title: 'Hospital tour (sample video)', type: 'video', url: 'https://www.youtube.com/watch?v=ysz5S6PUM-U', thumbnail: IMG.reception, category: 'Videos' },
  ].map((g, i) => ({ ...g, order: i })));

  /* ---------- Partners (placeholders) ---------- */
  await Partner.insertMany([
    ...DEMO_PARTNERS,
  ]);

  /* ---------- FAQs ---------- */
  await Faq.insertMany([
    ['How do I book an appointment?', 'Use the “Book appointment” page on this website, call our front desk, or walk in during OPD hours. Online requests are confirmed by phone.', 'Appointments'],
    ['Can I choose a specific doctor?', 'Yes. Pick the doctor while booking — you will only see dates and times when that doctor sits in OPD.', 'Appointments'],
    ['What should I bring for my visit?', 'A photo ID, old prescriptions and reports, the list of medicines you take, and your insurance card if you have one.', 'Appointments'],
    ['Is the emergency department open at night?', 'Yes. Emergency care and our ambulance service are available 24 hours a day, 7 days a week.', 'Emergency'],
    ['Do you have an ambulance?', 'Yes. Call +91 87872 53984 for the hospital ambulance, or dial 108 for the government ambulance service.', 'Emergency'],
    ['Do you offer cashless insurance treatment?', 'Yes, with the insurance companies and TPAs listed on our website. Bring your policy card and photo ID to the insurance desk at admission.', 'Insurance & billing'],
    ['What is the process for cashless admission?', 'Our insurance desk sends a pre-authorisation request to your insurer or TPA. Planned admissions need 2–3 days; emergencies are processed immediately.', 'Insurance & billing'],
    ['Are package rates available?', 'Yes, for common surgeries and deliveries. Ask the billing desk for a written estimate before admission.', 'Insurance & billing'],
    ['What are the visiting hours?', 'General wards: 11 AM – 1 PM and 5 PM – 7 PM.', 'Visitors'],
    ['How do I get my reports?', 'Laboratory reports are given at the reception counter and can also be shared on WhatsApp. Radiology reports are usually ready the same day.', 'Reports'],
  ].map(([question, answer, category], i) => ({ question, answer, category, order: i })));

  /* ---------- Inventory: suppliers, medicines, batches ---------- */
  const suppliers = await Supplier.insertMany([
    { name: 'Shree Ganesh Pharma Distributors', contactPerson: 'Mahesh Agarwal', phone: '+91 90000 11111', email: 'orders@example.com', address: 'Medicine Market, Your City', gstin: '00AAAAA0000A1Z5', drugLicenseNo: 'DL-0000/20B' },
    { name: 'City Medical Agencies', contactPerson: 'Rajeev Jain', phone: '+91 90000 22222', email: 'sales@example.com', address: 'Station Road, Your City', gstin: '00BBBBB0000B1Z5', drugLicenseNo: 'DL-1111/21B' },
    { name: 'Surgicare Supplies', contactPerson: 'Neeraj Singh', phone: '+91 90000 33333', email: 'info@example.com', address: 'Industrial Area, Your City', gstin: '00CCCCC0000C1Z5', drugLicenseNo: 'DL-2222/20B' },
  ]);

  // [name, generic, brand, manufacturer, category, form, strength, unit, mrp, purchase, gst, reorder, stock, monthsToExpiry, rx]
  const meds = [
    ['Dolo 650', 'Paracetamol', 'Dolo', 'Micro Labs', 'Analgesic & antipyretic', 'Tablet', '650 mg', 'Strip of 15', 33.6, 24, 12, 50, 420, 26, false],
    ['Crocin Advance', 'Paracetamol', 'Crocin', 'GSK', 'Analgesic & antipyretic', 'Tablet', '500 mg', 'Strip of 20', 30, 21, 12, 40, 180, 20, false],
    ['Augmentin 625 Duo', 'Amoxicillin + Clavulanic acid', 'Augmentin', 'GSK', 'Antibiotic', 'Tablet', '625 mg', 'Strip of 10', 223.4, 165, 12, 30, 95, 14, true],
    ['Azithral 500', 'Azithromycin', 'Azithral', 'Alembic', 'Antibiotic', 'Tablet', '500 mg', 'Strip of 5', 119.5, 85, 12, 30, 18, 18, true],
    ['Pan 40', 'Pantoprazole', 'Pan', 'Alkem', 'Antacid & anti-ulcer', 'Tablet', '40 mg', 'Strip of 15', 155, 110, 12, 40, 260, 22, true],
    ['Pan-D', 'Pantoprazole + Domperidone', 'Pan-D', 'Alkem', 'Antacid & anti-ulcer', 'Capsule', '40/30 mg', 'Strip of 15', 199, 140, 12, 40, 150, 2, true],
    ['Glycomet 500', 'Metformin', 'Glycomet', 'USV', 'Antidiabetic', 'Tablet', '500 mg', 'Strip of 20', 34, 24, 12, 60, 540, 24, true],
    ['Amlong 5', 'Amlodipine', 'Amlong', 'Micro Labs', 'Antihypertensive', 'Tablet', '5 mg', 'Strip of 15', 42, 30, 12, 50, 310, 30, true],
    ['Telma 40', 'Telmisartan', 'Telma', 'Glenmark', 'Antihypertensive', 'Tablet', '40 mg', 'Strip of 15', 218, 155, 12, 40, 12, 19, true],
    ['Ecosprin 75', 'Aspirin', 'Ecosprin', 'USV', 'Antiplatelet', 'Tablet', '75 mg', 'Strip of 14', 6, 4, 12, 60, 600, 28, true],
    ['Atorva 10', 'Atorvastatin', 'Atorva', 'Zydus', 'Cholesterol', 'Tablet', '10 mg', 'Strip of 15', 98, 70, 12, 40, 210, 3, true],
    ['Thyronorm 50', 'Levothyroxine', 'Thyronorm', 'Abbott', 'Thyroid', 'Tablet', '50 mcg', 'Bottle of 100', 175, 125, 12, 20, 64, 16, true],
    ['Montair LC', 'Montelukast + Levocetirizine', 'Montair', 'Cipla', 'Anti-allergic', 'Tablet', '10/5 mg', 'Strip of 10', 182, 130, 12, 30, 140, 21, true],
    ['Cetzine', 'Cetirizine', 'Cetzine', 'Dr. Reddy’s', 'Anti-allergic', 'Tablet', '10 mg', 'Strip of 10', 19, 13, 12, 40, 330, 25, false],
    ['Calpol Syrup', 'Paracetamol', 'Calpol', 'GSK', 'Paediatric', 'Syrup', '120 mg/5 ml', 'Bottle 60 ml', 38, 27, 12, 25, 85, 12, false],
    ['Ondem Syrup', 'Ondansetron', 'Ondem', 'Alkem', 'Antiemetic', 'Syrup', '2 mg/5 ml', 'Bottle 30 ml', 49, 35, 12, 20, 8, 15, true],
    ['Benadryl Cough Syrup', 'Diphenhydramine', 'Benadryl', 'Johnson & Johnson', 'Cough & cold', 'Syrup', '100 ml', 'Bottle 100 ml', 142, 100, 12, 20, 46, 1, false],
    ['ORS Electral', 'Oral rehydration salts', 'Electral', 'FDC', 'Rehydration', 'Powder', '21.8 g', 'Sachet', 22, 15, 12, 100, 380, 30, false],
    ['Ceftriaxone 1g Injection', 'Ceftriaxone', 'Monocef', 'Aristo', 'Antibiotic', 'Injection', '1 g', 'Vial', 62, 40, 12, 50, 120, 18, true],
    ['Pantop IV', 'Pantoprazole', 'Pantop', 'Aristo', 'Antacid & anti-ulcer', 'Injection', '40 mg', 'Vial', 58, 38, 12, 40, 90, 13, true],
    ['Normal Saline 500 ml', 'Sodium chloride 0.9%', 'NS', 'Baxter', 'IV fluids', 'Solution', '500 ml', 'Bottle', 32, 22, 12, 100, 450, 20, true],
    ['Ringer Lactate 500 ml', 'Compound sodium lactate', 'RL', 'Baxter', 'IV fluids', 'Solution', '500 ml', 'Bottle', 36, 25, 12, 80, 60, 17, true],
    ['Insulin Actrapid', 'Human insulin (regular)', 'Actrapid', 'Novo Nordisk', 'Antidiabetic', 'Injection', '40 IU/ml', 'Vial 10 ml', 158, 120, 5, 15, 22, 2, true],
    ['Betadine Ointment', 'Povidone iodine', 'Betadine', 'Win-Medicare', 'Antiseptic', 'Ointment', '5%', 'Tube 20 g', 110, 78, 12, 20, 75, 24, false],
    ['Soframycin Cream', 'Framycetin', 'Soframycin', 'Sanofi', 'Antibiotic (topical)', 'Cream', '1%', 'Tube 30 g', 74, 52, 12, 20, 38, 20, false],
    ['Moxif Eye Drops', 'Moxifloxacin', 'Moxif', 'Sun Pharma', 'Eye care', 'Drops', '0.5%', 'Bottle 5 ml', 95, 66, 12, 15, 30, 11, true],
    ['Asthalin Inhaler', 'Salbutamol', 'Asthalin', 'Cipla', 'Respiratory', 'Inhaler', '100 mcg', 'Inhaler 200 doses', 152, 110, 12, 15, 26, 22, true],
    ['Shelcal 500', 'Calcium + Vitamin D3', 'Shelcal', 'Torrent', 'Supplement', 'Tablet', '500 mg', 'Strip of 15', 128, 90, 12, 40, 190, 26, false],
    ['Becosules', 'Vitamin B-complex', 'Becosules', 'Pfizer', 'Supplement', 'Capsule', '—', 'Strip of 20', 46, 32, 12, 40, 0, 0, false],
    ['Disposable Syringe 5 ml', 'Syringe', 'Dispovan', 'HMD', 'Surgical', 'Device', '5 ml', 'Piece', 9, 5, 12, 200, 1500, 48, false],
  ];

  const sup = (i) => suppliers[i % suppliers.length];
  const months = (n) => {
    const d = new Date();
    d.setMonth(d.getMonth() + n);
    return d;
  };
  for (const [i, m] of meds.entries()) {
    const [name, genericName, brand, manufacturer, category, form, strength, unit, mrp, purchasePrice, gst, reorderLevel, stock, expM, rx] = m;
    const med = await Medicine.create({ name, genericName, brand, manufacturer, category, form, strength, unit, mrp, purchasePrice, gst, reorderLevel, prescriptionRequired: rx, image: medicinePhoto(form, i), hsn: '30049099', rackLocation: `${String.fromCharCode(65 + (i % 6))}${(i % 4) + 1}` });
    if (stock > 0) {
      const batchNo = `${brand.replace(/[^A-Z]/gi, '').slice(0, 3).toUpperCase()}${2600 + i}`;
      const batch = await Batch.create({ medicine: med._id, batchNo, mfgDate: months(expM - 24), expiryDate: months(expM), quantity: stock, initialQuantity: stock, purchasePrice, mrp, supplier: sup(i)._id });
      await StockMovement.create({ medicine: med._id, medicineName: name, batch: batch._id, batchNo, type: 'in', reason: 'opening', quantity: stock, balanceAfter: stock, reference: 'Opening stock (demo)', userName: 'System' });
      med.totalStock = stock;
      await med.save();
    }
  }

  /* ---------- A couple of sample requests so the admin panel isn't empty ---------- */
  const today = istDate();
  await Appointment.create({ patientName: 'Sample Patient', phone: '9876500000', email: '', age: 34, gender: 'female', department: D('General Surgery'), doctor: doctors[2]._id, date: today, slot: '10:00', message: 'Demo appointment — delete me.', status: 'pending' });
  await Enquiry.create({ name: 'Sample Visitor', phone: '9876500001', subject: 'Health check-up packages', message: 'Demo enquiry — please share the price of the full body check-up.' });

  /* ---------- A full week of admin data: appointments, purchases, stock movements… ---------- */
  await seedExtra();
}
