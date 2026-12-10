import fs from 'node:fs';
import path from 'node:path';
import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import express from 'express';
import rateLimit from 'express-rate-limit';
import multer from 'multer';
import sharp from 'sharp';
import { z } from 'zod';
import { config } from '../config/env.js';
import { db, loadDefaultContent, logActivity } from '../db/database.js';
import { ADMIN_COOKIE_NAME, requireAdminAuth, signAdminToken } from '../middleware/auth.js';
import { toCsv } from '../utils/csv.js';
import { verifySmtpConnection } from '../utils/mailer.js';

const router = express.Router();

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 12,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many login attempts. Please wait 15 minutes before trying again.' }
});

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/avif'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WebP, or AVIF image files are allowed.'));
    }
  }
});

// ---------------------------------------------------------------------------
// Auth Routes
// ---------------------------------------------------------------------------
router.post('/login', loginLimiter, async (req, res) => {
  const schema = z.object({
    email: z.string().trim().email(),
    password: z.string().min(1)
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Please enter a valid email and password.' });
  }

  const email = parsed.data.email.toLowerCase();
  const user = db.prepare('SELECT * FROM admin_users WHERE lower(email) = ?').get(email);
  if (!user) {
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  if (user.locked_until && new Date(user.locked_until).getTime() > Date.now()) {
    return res.status(429).json({
      error: 'Account temporarily locked after repeated failed attempts. Please try again later.'
    });
  }

  const ok = await bcrypt.compare(parsed.data.password, user.password_hash);
  if (!ok) {
    const attempts = (user.failed_attempts || 0) + 1;
    const lockedUntil = attempts >= 5 ? new Date(Date.now() + 15 * 60 * 1000).toISOString() : null;
    db.prepare('UPDATE admin_users SET failed_attempts = ?, locked_until = ?, updated_at = datetime(\'now\') WHERE id = ?')
      .run(attempts, lockedUntil, user.id);
    return res.status(401).json({ error: 'Invalid email or password.' });
  }

  db.prepare('UPDATE admin_users SET failed_attempts = 0, locked_until = NULL, updated_at = datetime(\'now\') WHERE id = ?')
    .run(user.id);

  const token = signAdminToken(user);
  res.cookie(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: config.cookieSameSite,
    secure: config.cookieSecure,
    maxAge: 12 * 60 * 60 * 1000
  });

  logActivity(user.email, 'login', 'admin_user', user.id, 'Signed in to admin dashboard');
  return res.json({
    user: { id: user.id, email: user.email, name: user.name }
  });
});

router.post('/logout', (req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    sameSite: config.cookieSameSite,
    secure: config.cookieSecure
  });
  res.json({ ok: true });
});

router.get('/session', (req, res) => {
  const token = req.cookies && req.cookies[ADMIN_COOKIE_NAME];
  if (!token) return res.json({ authenticated: false, user: null });
  try {
    const payload = jwt.verify(token, config.jwtSecret);
    const admin = db.prepare('SELECT id, email, name FROM admin_users WHERE id = ?').get(payload.sub);
    if (!admin) return res.json({ authenticated: false, user: null });
    return res.json({ authenticated: true, user: admin });
  } catch {
    return res.json({ authenticated: false, user: null });
  }
});

// Require auth for all routes below
router.use(requireAdminAuth);

router.get('/me', (req, res) => {
  res.json({ user: req.admin });
});

router.post('/change-password', async (req, res) => {
  const schema = z.object({
    currentPassword: z.string().min(1),
    newPassword: z.string().min(8, 'New password must be at least 8 characters.')
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid password payload.' });
  }

  const user = db.prepare('SELECT * FROM admin_users WHERE id = ?').get(req.admin.id);
  const valid = await bcrypt.compare(parsed.data.currentPassword, user.password_hash);
  if (!valid) {
    return res.status(400).json({ error: 'Current password is incorrect.' });
  }

  const nextHash = await bcrypt.hash(parsed.data.newPassword, 12);
  db.prepare('UPDATE admin_users SET password_hash = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .run(nextHash, req.admin.id);
  logActivity(req.admin.email, 'update_password', 'admin_user', req.admin.id, 'Updated admin password');
  return res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Overview & Analytics
// ---------------------------------------------------------------------------
router.get('/overview', (_req, res) => {
  const enqCounts = db
    .prepare('SELECT status, COUNT(*) AS cnt FROM enquiries WHERE is_spam = 0 GROUP BY status')
    .all();
  const conCounts = db
    .prepare('SELECT status, COUNT(*) AS cnt FROM consultations WHERE is_spam = 0 GROUP BY status')
    .all();

  const toMap = (rows) => {
    const out = { New: 0, Contacted: 0, Closed: 0, total: 0 };
    rows.forEach((r) => {
      out[r.status] = r.cnt;
      out.total += r.cnt;
    });
    return out;
  };

  const recentEnquiries = db
    .prepare('SELECT id, name, service_needed, status, created_at FROM enquiries WHERE is_spam = 0 ORDER BY id DESC LIMIT 5')
    .all();
  const recentConsultations = db
    .prepare('SELECT id, name, service_needed, preferred_date, preferred_mode, status, created_at FROM consultations WHERE is_spam = 0 ORDER BY id DESC LIMIT 5')
    .all();

  // 14-day series for overview chart
  const dailySeries = db
    .prepare(`
      WITH RECURSIVE dates(d) AS (
        SELECT date('now', '-13 days')
        UNION ALL
        SELECT date(d, '+1 day') FROM dates WHERE d < date('now')
      )
      SELECT
        dates.d AS date,
        (SELECT COUNT(*) FROM enquiries e WHERE date(e.created_at) = dates.d AND e.is_spam = 0) AS enquiries,
        (SELECT COUNT(*) FROM consultations c WHERE date(c.created_at) = dates.d AND c.is_spam = 0) AS consultations
      FROM dates
    `)
    .all();

  res.json({
    enquiries: toMap(enqCounts),
    consultations: toMap(conCounts),
    recentEnquiries,
    recentConsultations,
    dailySeries
  });
});

// ---------------------------------------------------------------------------
// Enquiries Management & CSV Export
// ---------------------------------------------------------------------------
router.get('/enquiries', (req, res) => {
  const { search = '', status = '', service = '', spam = '0', from = '', to = '' } = req.query;
  const clauses = ['is_spam = ?'];
  const params = [spam === '1' ? 1 : 0];

  if (status) {
    clauses.push('status = ?');
    params.push(status);
  }
  if (service) {
    clauses.push('service_needed = ?');
    params.push(service);
  }
  if (from) {
    clauses.push('date(created_at) >= date(?)');
    params.push(from);
  }
  if (to) {
    clauses.push('date(created_at) <= date(?)');
    params.push(to);
  }
  if (search) {
    clauses.push('(name LIKE ? OR email LIKE ? OR phone LIKE ? OR message LIKE ?)');
    const q = `%${search}%`;
    params.push(q, q, q, q);
  }

  const rows = db
    .prepare(`SELECT * FROM enquiries WHERE ${clauses.join(' AND ')} ORDER BY id DESC`)
    .all(...params);
  res.json({ enquiries: rows });
});

router.patch('/enquiries/:id', (req, res) => {
  const schema = z.object({
    status: z.enum(['New', 'Contacted', 'Closed']).optional(),
    internal_notes: z.string().max(3000).optional(),
    is_spam: z.boolean().optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Invalid update payload.' });
  }

  const existing = db.prepare('SELECT * FROM enquiries WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Enquiry not found.' });

  const nextStatus = parsed.data.status ?? existing.status;
  const nextNotes = parsed.data.internal_notes ?? existing.internal_notes;
  const nextSpam = parsed.data.is_spam === undefined ? existing.is_spam : (parsed.data.is_spam ? 1 : 0);

  db.prepare('UPDATE enquiries SET status = ?, internal_notes = ?, is_spam = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .run(nextStatus, nextNotes, nextSpam, existing.id);

  logActivity(req.admin.email, 'update', 'enquiry', existing.id, `Status: ${nextStatus}${nextSpam ? ' (spam)' : ''}`);
  return res.json({ enquiry: db.prepare('SELECT * FROM enquiries WHERE id = ?').get(existing.id) });
});

router.delete('/enquiries/:id', (req, res) => {
  const info = db.prepare('DELETE FROM enquiries WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Enquiry not found.' });
  logActivity(req.admin.email, 'delete', 'enquiry', req.params.id, 'Deleted enquiry');
  return res.json({ ok: true });
});

router.get('/enquiries/export.csv', (_req, res) => {
  const rows = db.prepare('SELECT * FROM enquiries WHERE is_spam = 0 ORDER BY id DESC').all();
  const csv = toCsv(
    [
      { key: 'id', label: 'ID' },
      { key: 'created_at', label: 'Submitted At' },
      { key: 'name', label: 'Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'service_needed', label: 'Service Needed' },
      { key: 'status', label: 'Status' },
      { key: 'message', label: 'Message' },
      { key: 'internal_notes', label: 'Internal Notes' }
    ],
    rows
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="recardian-enquiries.csv"');
  res.send(csv);
});

// ---------------------------------------------------------------------------
// Consultations Management & CSV Export
// ---------------------------------------------------------------------------
router.get('/consultations', (req, res) => {
  const { search = '', status = '', service = '', spam = '0', from = '', to = '' } = req.query;
  const clauses = ['is_spam = ?'];
  const params = [spam === '1' ? 1 : 0];

  if (status) {
    clauses.push('status = ?');
    params.push(status);
  }
  if (service) {
    clauses.push('service_needed = ?');
    params.push(service);
  }
  if (from) {
    clauses.push('date(created_at) >= date(?)');
    params.push(from);
  }
  if (to) {
    clauses.push('date(created_at) <= date(?)');
    params.push(to);
  }
  if (search) {
    clauses.push('(name LIKE ? OR email LIKE ? OR phone LIKE ? OR message LIKE ?)');
    const q = `%${search}%`;
    params.push(q, q, q, q);
  }

  const rows = db
    .prepare(`SELECT * FROM consultations WHERE ${clauses.join(' AND ')} ORDER BY id DESC`)
    .all(...params);
  res.json({ consultations: rows });
});

router.patch('/consultations/:id', (req, res) => {
  const schema = z.object({
    status: z.enum(['New', 'Contacted', 'Closed']).optional(),
    internal_notes: z.string().max(3000).optional(),
    is_spam: z.boolean().optional()
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid update payload.' });

  const existing = db.prepare('SELECT * FROM consultations WHERE id = ?').get(req.params.id);
  if (!existing) return res.status(404).json({ error: 'Consultation request not found.' });

  const nextStatus = parsed.data.status ?? existing.status;
  const nextNotes = parsed.data.internal_notes ?? existing.internal_notes;
  const nextSpam = parsed.data.is_spam === undefined ? existing.is_spam : (parsed.data.is_spam ? 1 : 0);

  db.prepare('UPDATE consultations SET status = ?, internal_notes = ?, is_spam = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .run(nextStatus, nextNotes, nextSpam, existing.id);

  logActivity(req.admin.email, 'update', 'consultation', existing.id, `Status: ${nextStatus}${nextSpam ? ' (spam)' : ''}`);
  return res.json({ consultation: db.prepare('SELECT * FROM consultations WHERE id = ?').get(existing.id) });
});

router.delete('/consultations/:id', (req, res) => {
  const info = db.prepare('DELETE FROM consultations WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Consultation request not found.' });
  logActivity(req.admin.email, 'delete', 'consultation', req.params.id, 'Deleted consultation request');
  return res.json({ ok: true });
});

router.get('/consultations/export.csv', (_req, res) => {
  const rows = db.prepare('SELECT * FROM consultations WHERE is_spam = 0 ORDER BY id DESC').all();
  const csv = toCsv(
    [
      { key: 'id', label: 'ID' },
      { key: 'created_at', label: 'Submitted At' },
      { key: 'name', label: 'Name' },
      { key: 'phone', label: 'Phone' },
      { key: 'email', label: 'Email' },
      { key: 'service_needed', label: 'Service Needed' },
      { key: 'preferred_date', label: 'Preferred Date' },
      { key: 'preferred_time', label: 'Preferred Time' },
      { key: 'preferred_mode', label: 'Preferred Mode' },
      { key: 'status', label: 'Status' },
      { key: 'message', label: 'Message' },
      { key: 'internal_notes', label: 'Internal Notes' }
    ],
    rows
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="recardian-consultations.csv"');
  res.send(csv);
});

// ---------------------------------------------------------------------------
// Content & SEO Management
// ---------------------------------------------------------------------------
router.get('/content', (_req, res) => {
  const row = db.prepare('SELECT data_json, seo_json, updated_at FROM content WHERE key = ?').get('site');
  res.json({
    data: row ? JSON.parse(row.data_json) : {},
    seo: row ? JSON.parse(row.seo_json) : {},
    updatedAt: row?.updated_at
  });
});

router.put('/content', (req, res) => {
  const schema = z.object({
    data: z.record(z.any()),
    seo: z.record(z.any())
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid content payload.' });

  db.prepare('UPDATE content SET data_json = ?, seo_json = ?, updated_at = datetime(\'now\') WHERE key = ?')
    .run(JSON.stringify(parsed.data.data), JSON.stringify(parsed.data.seo), 'site');

  logActivity(req.admin.email, 'publish', 'content', 'site', 'Updated site content and SEO fields');
  return res.json({ ok: true });
});

router.post('/content/revert', (req, res) => {
  const defaults = loadDefaultContent();
  const publicContent = {
    header: defaults.header,
    hero: defaults.hero,
    quickFinder: defaults.quickFinder,
    about: defaults.about,
    whoWeAre: defaults.whoWeAre,
    howWeWork: defaults.howWeWork,
    ctaBand: defaults.ctaBand,
    contact: defaults.contact,
    consultation: defaults.consultation,
    footer: defaults.footer,
    legal: defaults.legal
  };
  db.prepare('UPDATE content SET data_json = ?, seo_json = ?, updated_at = datetime(\'now\') WHERE key = ?')
    .run(JSON.stringify(publicContent), JSON.stringify(defaults.seo || {}), 'site');
  logActivity(req.admin.email, 'revert', 'content', 'site', 'Reverted site content to defaults');
  res.json({ data: publicContent, seo: defaults.seo || {} });
});

// ---------------------------------------------------------------------------
// Services Manager
// ---------------------------------------------------------------------------
router.get('/services', (_req, res) => {
  const rows = db.prepare('SELECT * FROM services ORDER BY sort_order ASC, id ASC').all();
  res.json({
    services: rows.map((r) => ({
      id: r.id,
      slug: r.slug,
      category: r.category,
      title: r.title,
      shortDescription: r.short_description,
      overview: r.overview,
      includes: JSON.parse(r.includes_json || '[]'),
      faqs: JSON.parse(r.faqs_json || '[]'),
      icon: r.icon,
      imageKey: r.image_key,
      sortOrder: r.sort_order,
      isVisible: Boolean(r.is_visible),
      seoTitle: r.seo_title,
      seoDescription: r.seo_description
    }))
  });
});

const serviceSchema = z.object({
  slug: z.string().trim().min(2).max(120).regex(/^[a-z0-9-]+$/),
  category: z.enum(['it', 'banking']),
  title: z.string().trim().min(2).max(160),
  shortDescription: z.string().trim().min(5).max(500),
  overview: z.string().trim().min(5).max(2000),
  includes: z.array(z.string().trim().min(1)).default([]),
  faqs: z.array(z.object({ q: z.string().trim(), a: z.string().trim() })).default([]),
  icon: z.string().trim().min(2).max(60),
  imageKey: z.string().trim().min(2).max(200),
  isVisible: z.boolean().default(true),
  seoTitle: z.string().trim().max(160).optional().default(''),
  seoDescription: z.string().trim().max(320).optional().default('')
});

router.post('/services', (req, res) => {
  const parsed = serviceSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service data.' });
  const d = parsed.data;
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM services').get().m;
  const info = db.prepare(`
    INSERT INTO services (
      slug, category, title, short_description, overview, includes_json, faqs_json,
      icon, image_key, sort_order, is_visible, seo_title, seo_description
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    d.slug, d.category, d.title, d.shortDescription, d.overview,
    JSON.stringify(d.includes), JSON.stringify(d.faqs),
    d.icon, d.imageKey, maxOrder + 1, d.isVisible ? 1 : 0, d.seoTitle, d.seoDescription
  );
  logActivity(req.admin.email, 'create', 'service', info.lastInsertRowid, d.title);
  res.status(201).json({ id: info.lastInsertRowid });
});

router.put('/services/:id', (req, res) => {
  const parsed = serviceSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid service data.' });
  const d = parsed.data;
  const info = db.prepare(`
    UPDATE services SET
      slug = ?, category = ?, title = ?, short_description = ?, overview = ?,
      includes_json = ?, faqs_json = ?, icon = ?, image_key = ?, is_visible = ?,
      seo_title = ?, seo_description = ?, updated_at = datetime('now')
    WHERE id = ?
  `).run(
    d.slug, d.category, d.title, d.shortDescription, d.overview,
    JSON.stringify(d.includes), JSON.stringify(d.faqs),
    d.icon, d.imageKey, d.isVisible ? 1 : 0, d.seoTitle, d.seoDescription, req.params.id
  );
  if (!info.changes) return res.status(404).json({ error: 'Service not found.' });
  logActivity(req.admin.email, 'update', 'service', req.params.id, d.title);
  res.json({ ok: true });
});

router.delete('/services/:id', (req, res) => {
  const info = db.prepare('DELETE FROM services WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Service not found.' });
  logActivity(req.admin.email, 'delete', 'service', req.params.id, 'Deleted service');
  res.json({ ok: true });
});

router.post('/services/reorder', (req, res) => {
  const schema = z.object({ ids: z.array(z.number().int()) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid order array.' });
  const stmt = db.prepare('UPDATE services SET sort_order = ? WHERE id = ?');
  db.transaction((ids) => {
    ids.forEach((id, idx) => stmt.run(idx + 1, id));
  })(parsed.data.ids);
  logActivity(req.admin.email, 'reorder', 'service', '', 'Reordered services');
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// FAQs Manager
// ---------------------------------------------------------------------------
router.get('/faqs', (_req, res) => {
  const rows = db.prepare('SELECT * FROM faqs ORDER BY sort_order ASC, id ASC').all();
  res.json({ faqs: rows.map((r) => ({ ...r, isVisible: Boolean(r.is_visible) })) });
});

const faqSchema = z.object({
  category: z.string().trim().min(2).max(60),
  question: z.string().trim().min(5).max(300),
  answer: z.string().trim().min(5).max(2000),
  isVisible: z.boolean().default(true)
});

router.post('/faqs', (req, res) => {
  const parsed = faqSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid FAQ.' });
  const maxOrder = db.prepare('SELECT COALESCE(MAX(sort_order), 0) AS m FROM faqs').get().m;
  const info = db
    .prepare('INSERT INTO faqs (category, question, answer, sort_order, is_visible) VALUES (?, ?, ?, ?, ?)')
    .run(parsed.data.category, parsed.data.question, parsed.data.answer, maxOrder + 1, parsed.data.isVisible ? 1 : 0);
  logActivity(req.admin.email, 'create', 'faq', info.lastInsertRowid, parsed.data.question);
  res.status(201).json({ id: info.lastInsertRowid });
});

router.put('/faqs/:id', (req, res) => {
  const parsed = faqSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid FAQ.' });
  const info = db
    .prepare('UPDATE faqs SET category = ?, question = ?, answer = ?, is_visible = ?, updated_at = datetime(\'now\') WHERE id = ?')
    .run(parsed.data.category, parsed.data.question, parsed.data.answer, parsed.data.isVisible ? 1 : 0, req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'FAQ not found.' });
  logActivity(req.admin.email, 'update', 'faq', req.params.id, parsed.data.question);
  res.json({ ok: true });
});

router.delete('/faqs/:id', (req, res) => {
  const info = db.prepare('DELETE FROM faqs WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'FAQ not found.' });
  logActivity(req.admin.email, 'delete', 'faq', req.params.id, 'Deleted FAQ');
  res.json({ ok: true });
});

router.post('/faqs/reorder', (req, res) => {
  const schema = z.object({ ids: z.array(z.number().int()) });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid order array.' });
  const stmt = db.prepare('UPDATE faqs SET sort_order = ? WHERE id = ?');
  db.transaction((ids) => {
    ids.forEach((id, idx) => stmt.run(idx + 1, id));
  })(parsed.data.ids);
  logActivity(req.admin.email, 'reorder', 'faq', '', 'Reordered FAQs');
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Resources / Posts Manager
// ---------------------------------------------------------------------------
router.get('/posts', (_req, res) => {
  const rows = db.prepare('SELECT * FROM posts ORDER BY id DESC').all();
  res.json({ posts: rows });
});

const postSchema = z.object({
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9-]+$/),
  title: z.string().trim().min(3).max(220),
  category: z.string().trim().min(2).max(80),
  excerpt: z.string().trim().min(10).max(500),
  body: z.string().trim().min(10).max(20000),
  coverImage: z.string().trim().max(300).optional().default(''),
  status: z.enum(['draft', 'published']),
  seoTitle: z.string().trim().max(180).optional().default(''),
  seoDescription: z.string().trim().max(320).optional().default(''),
  publishedAt: z.string().trim().max(30).optional().default('')
});

router.post('/posts', (req, res) => {
  const parsed = postSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid post.' });
  const d = parsed.data;
  const info = db.prepare(`
    INSERT INTO posts (slug, title, category, excerpt, body, cover_image, status, seo_title, seo_description, published_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, COALESCE(NULLIF(?, ''), date('now')))
  `).run(d.slug, d.title, d.category, d.excerpt, d.body, d.coverImage, d.status, d.seoTitle, d.seoDescription, d.publishedAt);
  logActivity(req.admin.email, 'create', 'post', info.lastInsertRowid, d.title);
  res.status(201).json({ id: info.lastInsertRowid });
});

router.put('/posts/:id', (req, res) => {
  const parsed = postSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid post.' });
  const d = parsed.data;
  const info = db.prepare(`
    UPDATE posts SET
      slug = ?, title = ?, category = ?, excerpt = ?, body = ?, cover_image = ?,
      status = ?, seo_title = ?, seo_description = ?,
      published_at = COALESCE(NULLIF(?, ''), published_at), updated_at = datetime('now')
    WHERE id = ?
  `).run(d.slug, d.title, d.category, d.excerpt, d.body, d.coverImage, d.status, d.seoTitle, d.seoDescription, d.publishedAt, req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Article not found.' });
  logActivity(req.admin.email, 'update', 'post', req.params.id, d.title);
  res.json({ ok: true });
});

router.delete('/posts/:id', (req, res) => {
  const info = db.prepare('DELETE FROM posts WHERE id = ?').run(req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Article not found.' });
  logActivity(req.admin.email, 'delete', 'post', req.params.id, 'Deleted article');
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Media Library (Upload images max 5MB -> sharp WebP, alt text required)
// ---------------------------------------------------------------------------
router.get('/media', (_req, res) => {
  const rows = db.prepare('SELECT * FROM media ORDER BY id DESC').all();
  res.json({ media: rows });
});

router.post('/media', upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'Please select an image file (max 5MB).' });
    }
    const altText = String(req.body.altText || '').trim();
    if (altText.length < 3) {
      return res.status(400).json({ error: 'Alt text is required (at least 3 characters).' });
    }
    const usedIn = String(req.body.usedIn || '').trim();

    const safeBase = path
      .basename(req.file.originalname, path.extname(req.file.originalname))
      .toLowerCase()
      .replace(/[^a-z0-9-]+/g, '-')
      .replace(/^-|-$/g, '') || 'upload';
    const filename = `${safeBase}-${Date.now()}.webp`;
    const outPath = path.join(config.uploadsDir, filename);

    const processed = await sharp(req.file.buffer)
      .rotate()
      .resize({ width: 1400, withoutEnlargement: true })
      .webp({ quality: 82 })
      .toFile(outPath);

    const url = `/uploads/${filename}`;
    const info = db
      .prepare('INSERT INTO media (filename, url, alt_text, width, height, size_bytes, used_in) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(filename, url, altText, processed.width || 800, processed.height || 600, processed.size || 0, usedIn);

    logActivity(req.admin.email, 'upload', 'media', info.lastInsertRowid, filename);
    return res.status(201).json({
      media: db.prepare('SELECT * FROM media WHERE id = ?').get(info.lastInsertRowid)
    });
  } catch (err) {
    return res.status(400).json({ error: err.message || 'Image processing failed.' });
  }
});

router.put('/media/:id', (req, res) => {
  const schema = z.object({
    alt_text: z.string().trim().min(3, 'Alt text is required.').max(240),
    used_in: z.string().trim().max(240).optional().default('')
  });
  const parsed = schema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid media update.' });
  const info = db
    .prepare('UPDATE media SET alt_text = ?, used_in = ? WHERE id = ?')
    .run(parsed.data.alt_text, parsed.data.used_in, req.params.id);
  if (!info.changes) return res.status(404).json({ error: 'Media item not found.' });
  logActivity(req.admin.email, 'update', 'media', req.params.id, parsed.data.alt_text);
  res.json({ ok: true });
});

router.delete('/media/:id', (req, res) => {
  const item = db.prepare('SELECT * FROM media WHERE id = ?').get(req.params.id);
  if (!item) return res.status(404).json({ error: 'Media item not found.' });
  if (item.url.startsWith('/uploads/')) {
    const filePath = path.join(config.uploadsDir, path.basename(item.url));
    if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
  }
  db.prepare('DELETE FROM media WHERE id = ?').run(item.id);
  logActivity(req.admin.email, 'delete', 'media', item.id, item.filename);
  res.json({ ok: true });
});

// ---------------------------------------------------------------------------
// Settings & SMTP Test
// ---------------------------------------------------------------------------
router.get('/settings', (_req, res) => {
  const row = db.prepare('SELECT data_json, updated_at FROM settings WHERE key = ?').get('site');
  res.json({
    settings: row ? JSON.parse(row.data_json) : {},
    smtpConfigured: Boolean(config.smtp.user && config.smtp.pass),
    updatedAt: row?.updated_at
  });
});

router.put('/settings', (req, res) => {
  const parsed = z.record(z.any()).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Invalid settings.' });
  db.prepare('UPDATE settings SET data_json = ?, updated_at = datetime(\'now\') WHERE key = ?')
    .run(JSON.stringify(parsed.data), 'site');
  logActivity(req.admin.email, 'update', 'settings', 'site', 'Updated site settings');
  res.json({ ok: true });
});

router.post('/settings/test-smtp', async (req, res) => {
  try {
    const result = await verifySmtpConnection();
    logActivity(req.admin.email, 'test_smtp', 'settings', 'smtp', result.message);
    res.json(result);
  } catch (err) {
    res.status(400).json({ ok: false, configured: true, message: err.message || 'SMTP verification failed.' });
  }
});

// ---------------------------------------------------------------------------
// Activity Log
// ---------------------------------------------------------------------------
router.get('/activity', (_req, res) => {
  const rows = db.prepare('SELECT * FROM activity_log ORDER BY id DESC LIMIT 100').all();
  res.json({ activity: rows });
});

export default router;
