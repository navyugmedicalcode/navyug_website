import app from './app.js';
import { env } from './config/env.js';
import { connectDB } from './config/db.js';

app.listen(env.port, async () => {
  console.log(`Navyug API running on http://localhost:${env.port}`);
  try {
    await connectDB();
    console.log('MongoDB connected');
  } catch (err) {
    console.error('MongoDB connection failed:', err.message);
  }
});
