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
- Pharmacy disclosure page (`/medicines`), as required by the FSDA Uttar Pradesh order of 1 October 2026 (see section 7).
- Patient feedback page (`/feedback`): average rating, all reviews, and a form where patients post a star rating and review. Reviews are saved as testimonials marked **Patient** and go live straight away; staff can hide or delete them in **Admin → Testimonials**, filter by *Added by* (Patients / Admin), and see the patient's mobile (never shown publicly). The hospital gets an email for each new review when SMTP is set.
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
| `JWT_SECRET` | ✓ | Long random string: `openssl rand -hex 32`. In production staff login stays switched off until this is at least 32 characters |
| `JWT_EXPIRES_IN` | | How long a login lasts. Default `1d` |
| `CLIENT_URL` | ✓ | Frontend URL(s), comma separated. Preview URLs of the same Vercel project are also allowed (e.g. `navyug-website-git-main-….vercel.app` when `navyug-website.vercel.app` is listed); other sites are blocked |
| `SITE_URL` | ✓ | Public website URL, used in emails and the sitemap |
| `ADMIN_NAME`, `ADMIN_EMAIL`, `ADMIN_PASSWORD` | ✓ | First admin. Password: 8–72 characters with at least one letter and one number, not containing the email name. **Change it after first login** (sidebar → Change password) |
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

The frontend's `vercel.json` sends a Content-Security-Policy that only lets the site call its own API on `*.vercel.app` or `navyugmedicalcenter.in`. **If the API lives on any other domain, add it to `connect-src` in `frontend/vercel.json`**, otherwise the site loads with no data.

---

## 6. Security

**Validation.** Every form is checked in the browser for quick feedback, then checked again by the server, which is what actually enforces the rules:
- Names, phone numbers, emails, PIN codes, times, dates, prices, quantities and text lengths are all validated. Each database model has rules, and the server refuses anything that breaks them.
- Links typed in the admin panel (banner buttons, announcements, social media, insurer websites, images) must be `https://`, a page on the site (`/contact`), `tel:` or `mailto:`. `javascript:` and `data:` links are refused, and the website ignores them again when showing a page.
- The map can only be a Google Maps embed, so nobody can frame another site inside yours.

**Logins**
- Passwords must be 8–72 characters with a letter and a number. They are stored as bcrypt hashes.
- 5 wrong passwords in a row lock the account for 15 minutes. Each device is also limited to 10 login tries per 15 minutes.
- Wrong-password attempts are recorded in the activity log.
- A login lasts 1 day. Changing a password, role or "active" switch signs that person out on every device.
- Login tokens are signed with `JWT_SECRET` and accepted only with the expected algorithm, issuer and audience, so a forged or edited token does not work.

**API**
- Rate limits: 300 requests per minute per device, and 8 form submissions per 10 minutes.
- Request bodies are JSON only and limited to 1 MB.
- Database operators (`$gt`, `$where`) and prototype-pollution keys are removed from every request.
- Responses to logged-in staff are never cached.
- Errors in production don't reveal internal details.

**Spam.** The appointment and contact forms have a hidden trap field that bots fill and people never see. The forms also reject messages full of links. One mobile number can have only one open request per doctor per day, and at most 5 upcoming requests.

**Uploads.** The server checks a file's actual contents, not just its name. A file pretending to be an image is refused, and so is an SVG that contains scripts.

**Headers**
- The website sends a strict Content-Security-Policy: no inline or third-party scripts except Google Analytics, and no framing by other sites.
- It also sends HSTS, `X-Frame-Options`, `nosniff`, a referrer policy and a permissions policy.
- The API sends its own locked-down headers through Helmet.
- CORS allows only your own sites.

**Your part**
- Use a long random `JWT_SECRET`.
- Keep `.env` out of Git (it already is).
- Give each person their own account with the smallest role they need.
- Disable accounts when people leave.
- Check the activity log now and then.

## 7. FSDA Uttar Pradesh medicine disclosure

On 1 October 2026 the Commissioner, Food Safety and Drug Administration (FSDA), Uttar Pradesh, ordered hospital pharmacies to publish their medicine details on a public website. Hospital pharmacies in Lucknow have had their licences suspended for not complying. The **Medicines** page (`/medicines`) is built for this order. It needs no login and shows:
- **Pharmacy licence details:** pharmacy name, licence holder, licensed premises, and drug licence numbers (e.g. Form 20 / Form 21) with validity.
- **Appointed pharmacist:** name, Pharmacy Council registration number and photo.
- **Every active medicine:** brand, generic name, manufacturer, strength and pack, purchase price (price to retailer), sale price (price to the patient), MRP, and stock.
- **The date prices and stock were last updated.**
- **A downloadable price list (PDF / Excel)** for the counter display and inspections.

**What staff must do**
1. **Site settings → Pharmacy:** enter the pharmacy name, licence holder, drug licence numbers and the appointed pharmacist. Until then the dashboard and the medicine master show what is missing.
2. **Medicine master:** every medicine needs an MRP and a purchase price. Sale price is optional and defaults to MRP. It can never be above the MRP (DPCO 2013), and the server refuses it if it is.
   - Purchase price and MRP update automatically from each stock-in or purchase entry.
3. **Once a week** (the order asks for weekly updates), click **Confirm prices and stock are up to date** on the medicine master. The website shows that date, and the dashboard warns after 7 days.
4. **Admin → Medicines → Counter QR notice:** print the notice (website address + QR code) and put it at the billing counter.
5. **Reports → Medicine price list:** print the full price list and display it at the pharmacy.

**Notes**
- All active medicines are published; there is no switch to hide prices or the list any more. To take a medicine off the list, mark it inactive.
- The 30 medicines now in the database are demo data. Replace them with the pharmacy's real list (Medicines → Bulk upload) before going live, because their purchase prices are published.
- The pharmacy is run by an outside firm (per the hospital's details), so the licence holder may be that firm, not the hospital company. Enter exactly what is printed on the drug licence.
- These requirements come from news reports of the order. Ask the local Drug Inspector (Basti) for the official copy and check that nothing else is required.

## 8. Before going live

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
