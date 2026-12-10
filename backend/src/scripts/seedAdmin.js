import bcrypt from 'bcryptjs';
import { config } from '../config/env.js';
import { db, initSchemaAndDefaults, logActivity } from '../db/database.js';

initSchemaAndDefaults();

const onlyIfEmpty = process.argv.includes('--if-empty');
if (onlyIfEmpty) {
  const count = db.prepare('SELECT COUNT(*) AS count FROM admin_users').get().count;
  if (count > 0) {
    console.log(`Admin user already exists (${count}); skipping seed.`);
    process.exit(0);
  }
}

const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
const password = process.env.ADMIN_PASSWORD || '';
const name = (process.env.ADMIN_NAME || 'Admin User').trim();

if (!email || !password || password.length < 8) {
  console.error(
    'Error: ADMIN_EMAIL and ADMIN_PASSWORD (min 8 characters) must be set in backend/.env or environment variables.'
  );
  process.exit(1);
}

const hash = await bcrypt.hash(password, 12);
const existing = db.prepare('SELECT id FROM admin_users WHERE lower(email) = ?').get(email);

if (existing) {
  db.prepare(
    'UPDATE admin_users SET name = ?, password_hash = ?, failed_attempts = 0, locked_until = NULL, updated_at = datetime(\'now\') WHERE id = ?'
  ).run(name, hash, existing.id);
  logActivity(email, 'seed_update', 'admin_user', existing.id, 'Updated admin user via seed:admin');
  console.log(`Updated existing admin user: ${email} (db: ${config.dbPath})`);
} else {
  const info = db
    .prepare('INSERT INTO admin_users (email, name, password_hash) VALUES (?, ?, ?)')
    .run(email, name, hash);
  logActivity(email, 'seed_create', 'admin_user', info.lastInsertRowid, 'Created admin user via seed:admin');
  console.log(`Created initial admin user: ${email} (db: ${config.dbPath})`);
}
