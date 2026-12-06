// Manual seeding: `npm run seed` (adds demo data to an empty DB)
//                 `npm run seed:extra` (adds demo appointments, purchases, stock movements etc. if missing)
//                 `npm run seed:fresh` (DELETES all content + inventory, keeps users, then re-seeds)
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { seedDemo, wipeDemo } from './seed-data.js';
import { seedExtra } from './extra-data.js';

const fresh = process.argv.includes('--fresh');
const extraOnly = process.argv.includes('--extra');

async function run() {
  if (!env.mongoUri) throw new Error('MONGODB_URI is missing in backend/.env');
  await mongoose.connect(env.mongoUri);
  if (fresh) {
    await wipeDemo();
    console.log('Cleared content and inventory collections (users kept).');
  }
  if (extraOnly) await seedExtra();
  else await seedDemo();
  if (!(await User.exists({})) && env.admin.email && env.admin.password.length >= 8) {
    await User.create({ name: env.admin.name, email: env.admin.email, password: env.admin.password, role: 'admin' });
    console.log(`Admin created: ${env.admin.email}`);
  }
  console.log('Seed complete.');
  await mongoose.disconnect();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
