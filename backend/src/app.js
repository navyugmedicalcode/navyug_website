import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { cloudinaryReady } from './config/cloudinary.js';
import { sanitizeBody, apiLimiter, noStoreForStaff } from './middleware/security.js';
import { notFound, errorHandler } from './middleware/error.js';
import publicRoutes from './routes/public.js';
import authRoutes from './routes/auth.js';
import contentRoutes from './routes/content.js';
import adminRoutes from './routes/admin.js';
import inventoryRoutes from './routes/inventory.js';

const app = express();

// Vercel puts one proxy in front of the app; this makes req.ip the visitor's real address for rate limits.
app.set('trust proxy', 1);
app.set('query parser', 'simple'); // ?a[b]=1 stays a plain string, never an object
app.disable('x-powered-by');
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    // The API only returns JSON and files, so nothing it sends may run scripts or be framed.
    contentSecurityPolicy: { directives: { defaultSrc: ["'none'"], frameAncestors: ["'none'"] } },
    strictTransportSecurity: { maxAge: 63072000, includeSubDomains: true },
  })
);

/**
 * Browsers may call the API only from the sites in CLIENT_URL. Vercel preview
 * URLs are accepted only for the same Vercel project (for example
 * navyug-website-git-main-team.vercel.app when CLIENT_URL has
 * navyug-website.vercel.app), never any other *.vercel.app site.
 */
const previewPrefixes = env.clientUrls
  .map((u) => {
    try {
      const host = new URL(u).hostname;
      return host.endsWith('.vercel.app') ? `${host.slice(0, -'.vercel.app'.length)}-` : null;
    } catch {
      return null;
    }
  })
  .filter(Boolean);
const allowedOrigin = (origin) => {
  if (env.clientUrls.includes(origin)) return true;
  try {
    const { protocol, hostname } = new URL(origin);
    if (!env.isProd && (hostname === 'localhost' || hostname === '127.0.0.1')) return true;
    return protocol === 'https:' && hostname.endsWith('.vercel.app') && previewPrefixes.some((p) => hostname.startsWith(p));
  } catch {
    return false;
  }
};
app.use(
  cors({
    // No Origin header = server-to-server or curl: allowed, because every private route needs a login token anyway.
    origin: (origin, cb) => cb(null, !origin || allowedOrigin(origin)),
    methods: ['GET', 'POST', 'PUT', 'DELETE'],
    allowedHeaders: ['Content-Type', 'Authorization'],
    exposedHeaders: ['Content-Disposition'],
    credentials: false, // logins use a Bearer token, not cookies
    maxAge: 600,
  })
);
// JSON only: a plain HTML form on another site cannot post to the API without a CORS check.
app.use(express.json({ limit: '1mb', strict: true }));
app.use(sanitizeBody);
app.use(noStoreForStaff);
if (!env.isProd) app.use(morgan('dev'));

app.get('/', (_req, res) => res.json({ name: 'Navyug Medical Center API', status: 'ok', docs: '/api/health' }));
app.get('/api/health', (_req, res) =>
  res.json({ status: 'ok', database: Boolean(env.mongoUri), uploads: cloudinaryReady, time: new Date().toISOString() })
);

// Make sure the database is connected before any API route runs (works for serverless too).
app.use('/api', async (_req, _res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    err.status = 503;
    err.message = `Database unavailable: ${err.message}`;
    next(err);
  }
});

app.use('/api', apiLimiter);
app.use('/api/public', publicRoutes);
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/inventory', inventoryRoutes);
app.use('/api', contentRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;
