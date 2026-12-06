import { env } from '../config/env.js';
import { User } from '../models/User.js';
import { Settings } from '../models/Settings.js';
import { passwordProblem } from '../utils/validators.js';

/**
 * Runs once per cold start after MongoDB connects:
 *  - creates the first admin from ADMIN_EMAIL / ADMIN_PASSWORD if there are no users
 *  - creates the staff / pharmacist logins from STAFF_* / PHARMACIST_* if they don't exist
 *  - fills an empty database with demo content when SEED_DEMO_DATA=true
 */
export async function bootstrap() {
  try {
    if (!(await User.exists({}))) {
      const problem = passwordProblem(env.admin.password, env.admin);
      if (env.admin.email && problem) console.warn(`[bootstrap] ADMIN_PASSWORD: ${problem}`);
      if (env.admin.email && !problem) {
        await User.create({ name: env.admin.name, email: env.admin.email, password: env.admin.password, role: 'admin' });
        console.log(`[bootstrap] Admin account created: ${env.admin.email}`);
      } else if (!env.admin.email) {
        console.warn('[bootstrap] No users yet. Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters with a letter and a number) in .env to create the first admin.');
      }
    }
    await ensureExtraUsers();
    if (env.seedDemo && !(await Settings.exists({}))) {
      const { seedDemo } = await import('./seed-data.js');
      await seedDemo();
      console.log('[bootstrap] Demo content added.');
    }
  } catch (err) {
    console.error('[bootstrap]', err.message);
  }
}

/** Create the optional staff and pharmacist logins from .env. Never changes an existing account. */
export async function ensureExtraUsers() {
  for (const u of env.extraUsers) {
    if (!u.email || !u.password) continue;
    if (await User.exists({ email: u.email })) continue;
    const problem = passwordProblem(u.password, u);
    if (problem) {
      console.warn(`[bootstrap] ${u.role.toUpperCase()}_PASSWORD: ${problem} ${u.email} not created.`);
      continue;
    }
    await User.create({ name: u.name, email: u.email, password: u.password, role: u.role });
    console.log(`[bootstrap] ${u.role} account created: ${u.email}`);
  }
}
