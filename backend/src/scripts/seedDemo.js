import { db, initSchemaAndDefaults } from '../db/database.js';

initSchemaAndDefaults();

const existing = db.prepare('SELECT COUNT(*) AS cnt FROM enquiries WHERE name LIKE ?').get('[DEMO]%').cnt;
if (existing > 0) {
  console.log('DEMO records already present. Skipping.');
  process.exit(0);
}

db.prepare(
  'INSERT INTO enquiries (name, email, phone, service_needed, message, status, internal_notes, source_page) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
).run(
  '[DEMO] Sample Enquiry Visitor',
  'demo-visitor@example.com',
  '+91 9800000001',
  'IT services',
  '[DEMO] Sample enquiry created by seed:demo for testing the dashboard.',
  'New',
  'DEMO item — delete before going live.',
  '/contact'
);

db.prepare(
  'INSERT INTO consultations (name, phone, email, service_needed, preferred_date, preferred_time, preferred_mode, message, status, internal_notes) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
).run(
  '[DEMO] Sample Consultation Visitor',
  '+91 9800000002',
  'demo-consult@example.com',
  'Banking services',
  '2026-12-15',
  '11:00 AM - 12:30 PM',
  'Phone call',
  '[DEMO] Sample consultation request created by seed:demo.',
  'New',
  'DEMO item — delete before going live.'
);

console.log('Inserted clearly labelled [DEMO] enquiry and consultation records.');
