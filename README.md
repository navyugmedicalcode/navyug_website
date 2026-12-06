# Navyug Medical Center: website, admin panel and pharmacy inventory

```
Navyug_Medical_Center/
├── backend/    Node + Express + MongoDB API (Cloudinary uploads, SMTP email, Excel/PDF reports)
└── frontend/   React + Vite + Tailwind CSS (public website + /admin panel)
```

Each folder is its own Vercel project.

---

## 1. What's included

**Public website**
- Home page:
  - Banner slider with Book, Call and Directions buttons.
  - A live "Doctors in OPD today" board and site search.
  - Quick links, about, counters and departments.
  - Doctors carousel, why choose us, testimonials, insurance/TPA/accreditations, health tips, map, and an emergency band.
- Departments list and detail pages, each with its doctors, treatments and equipment.
- Doctor directory:
  - Filters by department, day and name.
  - Profile pages with OPD timings and leave notice.
  - A weekly OPD timetable.
- Treatments with search and department filter, plus a detail page for each.
- Equipment showcase.
- Online appointment booking:
  - Pick a doctor, then a date, then a time slot. Slots come from the doctor's real schedule and leave, and double-booking is blocked.
  - The patient gets a reference number.
  - The hospital is emailed.
- Medicine catalogue. Admin settings control whether it shows at all, and whether it shows price and stock.
- About, Contact (enquiry form plus map), Gallery (photos and YouTube videos), Blog, FAQ & insurance.
- Privacy, Terms and Disclaimer pages.
- English/हिन्दी toggle, mobile call/WhatsApp bar, SEO meta tags, JSON-LD, sitemap.

**Admin panel** (`/admin`):
- Dashboard.
- Appointments (including phone bookings) and enquiries.
- Doctors with weekly schedule and leave.
- Departments, treatments, equipment, banners, announcements, blog, gallery, testimonials, insurance/TPA and FAQs.
- Site settings, staff accounts and the activity log.

**Pharmacy inventory:**
- Medicine master.
- Stock in/out with batch tracking. Stock out takes the earliest-expiring batch first (FEFO).
- Batch and expiry tracking, with low-stock and near-expiry alerts.
- Suppliers with their purchase history.
- Purchase invoices.
- Excel bulk upload, with a downloadable template.
- Reports in Excel or PDF: stock, expiry, movements and purchases.

**Roles**

| Area | Admin | Pharmacist | Staff |
|---|:-:|:-:|:-:|
| Dashboard | ✓ | ✓ | ✓ |
| Appointments and enquiries | ✓ | — | ✓ |
| Doctors, departments, website content | ✓ | — | ✓ |
| View medicines, stock, batches, reports | ✓ | ✓ | ✓ |
| Stock out (issue / sale) | ✓ | ✓ | ✓ |
| Add/edit medicines, stock in, purchases, suppliers, bulk upload | ✓ | ✓ | — |
| Site settings, staff accounts, activity log | ✓ | — | — |

Every create, update, delete and stock change is written to the activity log.

---

## 2. Accounts you need (all have free tiers)

| Service | What it's for | What you copy into `.env` |
|---|---|---|
| [MongoDB Atlas](https://www.mongodb.com/atlas) | Database | Connection string → `MONGODB_URI` |
| [Cloudinary](https://cloudinary.com) | Photos uploaded from the admin panel | Cloud name, API key, API secret |
| Gmail or any SMTP provider | Appointment and enquiry emails | SMTP host, user, password (for Gmail use an **App Password**) |
| [Vercel](https://vercel.com) | Hosting both projects | — |

In MongoDB Atlas → **Network Access**, allow `0.0.0.0/0`. Vercel's servers don't have fixed IP addresses, so a narrower rule will block them.

---

## 3. Run on your computer

```bash
# Backend
cd backend
cp .env.example .env        # fill in the values (see section 4)
npm install
npm run dev                 # http://localhost:5000

# Frontend (new terminal)
cd frontend
cp .env.example .env.local  # VITE_API_URL=http://localhost:5000
npm install
npm run dev                 # http://localhost:5173
```

The first time the API connects to an empty database it:
1. Creates the admin account from `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
2. Fills in demo content when `SEED_DEMO_DATA=true`: the hospital's real departments, doctors, treatments and diagnostics (from the client's WEBSITES.docx), plus demo 30 medicines with batches, suppliers, blog posts and so on.

Log in at **http://localhost:5173/admin/login**.

Useful commands (in `backend/`):

```bash
npm run seed          # add demo data if the database is empty
npm run seed:extra    # add demo appointments, enquiries, purchases and stock movements if missing
npm run seed:fresh    # wipe all content (keeps user accounts) and reload demo data
```

---

## 4. Environment variables

### backend/.env

| Variable | Required | Notes |
|---|:-:|---|
| `MONGODB_URI` | ✓ | Atlas connection string; the database name goes before `?`, e.g. `/navyug?` |
| `JWT_SECRET` | ✓ | Long random string: `openssl rand -hex 32` |
| `JWT_EXPIRES_IN` | | Default `7d` |
| `CLIENT_URL` | ✓ | Frontend URL(s), comma separated. Any `*.vercel.app` preview URL is also allowed |
| `SITE_URL` | ✓ | Public website URL, used in emails and the sitemap |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | ✓ | First admin. Password must be 8+ characters. **Change it after first login** (sidebar → Change password) |
| `SEED_DEMO_DATA` | | `true` loads demo content into an empty database |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` | ✓ for uploads | Without these the admin can still paste image links, but the Upload button returns an error |
| `CLOUDINARY_FOLDER` | | Default `navyug` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | for email | Gmail: `smtp.gmail.com`, `465`, `true`. If left empty, forms still save to the admin panel; emails are skipped |
| `MAIL_FROM` | | Sender shown in emails |
| `HOSPITAL_NOTIFY_EMAIL` | | Inbox that receives new appointment and enquiry notifications |

### frontend/.env.local (on Vercel: Project → Settings → Environment Variables)

| Variable | Required | Notes |
|---|:-:|---|
| `VITE_API_URL` | ✓ | Backend URL, **no trailing slash**, e.g. `https://navyug-api.vercel.app` |
| `VITE_GA_ID` | | Google Analytics 4 ID (`G-XXXXXXX`) |

---

## 5. Deploy to Vercel

Push the repository to GitHub, then create **two** Vercel projects from it:

**Backend project**
1. Vercel → Add New → Project → import the repo.
2. **Root Directory: `backend`**. Framework preset: *Other*. Leave the build command empty.
3. Add every variable from `backend/.env` (set `NODE_ENV=production`).
4. Deploy, then open `https://<backend>.vercel.app/api/health`. It should return `{"status":"ok","database":true,...}` (`uploads: true` once Cloudinary keys are set).

**Frontend project**
1. Import the same repo again.
2. **Root Directory: `frontend`**. Framework preset: *Vite*.
3. Add `VITE_API_URL=https://<backend>.vercel.app`.
4. Deploy.

Then:
- Put the frontend's final URL (and your custom domain) into the backend's `CLIENT_URL` and `SITE_URL`, and redeploy the backend.
- Custom domain: add `navyugmedicalcenter.in` to the **frontend** project (and optionally `api.navyugmedicalcenter.in` to the backend).
- Update `frontend/public/sitemap.xml` and `robots.txt` if the domain differs. The API also serves a live sitemap at `/api/public/sitemap.xml`.

Uploads are limited to 4 MB per file because of a Vercel limit.

---

## 6. Before going live

1. Log in as admin and **change the password**.
2. **Site settings** (all tabs):
   - Address (Malviya Road, Basti), about text, vision, mission and core values are already real. Check the pincode (272001).
   - Phone numbers, WhatsApp and email are still placeholders.
   - Year established, beds and patients served in the stats are still placeholders.
   - OPD timings, social links, leadership and awards.
3. Replace the remaining demo content with real data:
   - Departments, doctors, treatments and diagnostics are real. Add doctor photos, confirm each doctor's OPD days and hours (seeded as Mon–Sat 10 AM – 2 PM; radiology 9 AM – 5 PM) and add consultation fees.
   - Banners, gallery, testimonials and blog posts.
   - If the database was seeded before the real data was added, run `npm run seed:fresh` once to load it (this wipes content, inventory and requests; user accounts are kept).
   - The insurance/TPA list currently holds placeholder names.
   - To start with an empty database instead, set `SEED_DEMO_DATA=false` *before* the first deploy. To clear demo data later, delete records from the admin panel or run `npm run seed:fresh` and then delete.
4. **Pharmacy:**
   - Download the Excel template (Medicines → Bulk upload) and fill it with the real medicine list and opening stock.
   - Choose in Site settings → Pharmacy whether the public list shows availability and price.
5. Create staff accounts (Staff accounts) with the right role for each person.
6. Have the hospital's legal advisor review the Privacy, Terms and Disclaimer text (`frontend/src/pages/Legal.jsx`).
7. Demo photos come from Unsplash. Replace them with the hospital's own photos.
