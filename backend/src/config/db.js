import mongoose from 'mongoose';
import { env } from './env.js';
import { bootstrap } from '../seed/bootstrap.js';

// Cached across serverless invocations (Vercel reuses warm instances).
let cached = globalThis.__navyugMongo;
if (!cached) cached = globalThis.__navyugMongo = { conn: null, promise: null };

export async function connectDB() {
  if (cached.conn) return cached.conn;
  if (!env.mongoUri) throw new Error('MONGODB_URI is not set. Add it to backend/.env');
  if (!cached.promise) {
    mongoose.set('strictQuery', true);
    cached.promise = mongoose
      .connect(env.mongoUri, { serverSelectionTimeoutMS: 10000, maxPoolSize: 10 })
      .then(async (m) => {
        await bootstrap();
        return m;
      })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }
  cached.conn = await cached.promise;
  return cached.conn;
}
