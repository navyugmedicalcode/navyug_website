import 'dotenv/config';

const list = (v) => (v || '').split(',').map((s) => s.trim()).filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  mongoUri: process.env.MONGODB_URI,
  jwtSecret: process.env.JWT_SECRET || 'dev-only-secret-change-me',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '1d',
  clientUrls: list(process.env.CLIENT_URL || 'http://localhost:5173'),
  siteUrl: (process.env.SITE_URL || 'http://localhost:5173').replace(/\/$/, ''),
  // Optional shared secret: the website's server-side renderer sends it so its API calls are not
  // rate-limited (they all come from Vercel's few addresses). Same value as SSR_API_KEY on the frontend.
  ssrApiKey: process.env.SSR_API_KEY || '',
  admin: {
    name: process.env.ADMIN_NAME || 'Hospital Admin',
    email: (process.env.ADMIN_EMAIL || '').toLowerCase(),
    password: process.env.ADMIN_PASSWORD || '',
  },
  // Optional extra logins created on first start (only if no user with that email exists yet).
  extraUsers: [
    { role: 'staff', name: process.env.STAFF_NAME || 'Front Desk Staff', email: (process.env.STAFF_EMAIL || '').toLowerCase(), password: process.env.STAFF_PASSWORD || '' },
    { role: 'pharmacist', name: process.env.PHARMACIST_NAME || 'Pharmacist', email: (process.env.PHARMACIST_EMAIL || '').toLowerCase(), password: process.env.PHARMACIST_PASSWORD || '' },
  ],
  seedDemo: String(process.env.SEED_DEMO_DATA || 'true') === 'true',
  cloudinary: {
    cloudName: process.env.CLOUDINARY_CLOUD_NAME,
    apiKey: process.env.CLOUDINARY_API_KEY,
    apiSecret: process.env.CLOUDINARY_API_SECRET,
    folder: process.env.CLOUDINARY_FOLDER || 'navyug',
  },
  smtp: {
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT) || 465,
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    user: process.env.SMTP_USER,
    pass: process.env.SMTP_PASS,
    from: process.env.MAIL_FROM || 'Navyug Medical Center <no-reply@navyugmedicalcenter.in>',
    notify: process.env.HOSPITAL_NOTIFY_EMAIL,
  },
};

// In production a missing or short JWT_SECRET would let anyone forge an admin login,
// so staff login is switched off until a strong one is set (the public site keeps working).
env.jwtReady = !env.isProd || (env.jwtSecret !== 'dev-only-secret-change-me' && env.jwtSecret.length >= 32);
if (!env.jwtReady) {
  console.error('[env] JWT_SECRET is missing or shorter than 32 characters. Staff login is disabled until you set one (openssl rand -hex 32).');
}
