import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';
import { cloudinaryReady } from './config/cloudinary.js';
import { sanitizeBody, apiLimiter } from './middleware/security.js';
import { notFound, errorHandler } from './middleware/error.js';
import publicRoutes from './routes/public.js';
import authRoutes from './routes/auth.js';
import contentRoutes from './routes/content.js';
import adminRoutes from './routes/admin.js';
import inventoryRoutes from './routes/inventory.js';

const app = express();

app.set('trust proxy', 1);
app.disable('x-powered-by');
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin(origin, cb) {
      // Allow server-to-server / curl (no origin), configured sites and Vercel preview URLs.
      if (!origin || env.clientUrls.includes(origin)) return cb(null, true);
      try {
        if (/\.vercel\.app$/.test(new URL(origin).hostname)) return cb(null, true);
      } catch {
        /* malformed origin */
      }
      return cb(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));
app.use(sanitizeBody);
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
