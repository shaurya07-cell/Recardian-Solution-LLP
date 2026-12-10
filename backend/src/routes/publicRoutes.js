import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { db } from '../db/database.js';
import { sendNotificationEmail } from '../utils/mailer.js';

const router = express.Router();

const formLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Too many submissions from this connection. Please wait a few minutes or call us directly.' }
});

const enquirySchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .optional()
    .or(z.literal('')),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .or(z.literal(''))
    .refine((v) => !v || (/^[+\d\s()-]{7,25}$/.test(v) && v.replace(/\D/g, '').length >= 7), {
      message: 'Please enter a valid phone number.'
    }),
  service_needed: z.string().trim().min(2, 'Please select a service.').max(120),
  message: z.string().trim().min(10, 'Please enter at least 10 characters.').max(3000),
  source_page: z.string().trim().max(120).optional().default('/contact'),
  _gotcha: z.string().optional().default(''),
  formLoadedAt: z.number().optional()
});

const consultationSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your name.').max(120),
  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number.')
    .max(30)
    .refine((v) => /^[+\d\s()-]{7,25}$/.test(v) && v.replace(/\D/g, '').length >= 7, {
      message: 'Please enter a valid phone number.'
    }),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .optional()
    .or(z.literal('')),
  service_needed: z.string().trim().min(2, 'Please select a service.').max(120),
  preferred_date: z.string().trim().min(4, 'Please choose a preferred date.').max(30),
  preferred_time: z.string().trim().min(2, 'Please choose a preferred time slot.').max(60),
  preferred_mode: z.enum(['Phone call', 'Visit office']),
  message: z.string().trim().max(3000).optional().default(''),
  _gotcha: z.string().optional().default(''),
  formLoadedAt: z.number().optional()
});

function formatServiceRow(row) {
  return {
    id: row.id,
    slug: row.slug,
    category: row.category,
    title: row.title,
    shortDescription: row.short_description,
    overview: row.overview,
    includes: JSON.parse(row.includes_json || '[]'),
    faqs: JSON.parse(row.faqs_json || '[]'),
    icon: row.icon,
    imageKey: row.image_key,
    sortOrder: row.sort_order,
    isVisible: Boolean(row.is_visible),
    seoTitle: row.seo_title,
    seoDescription: row.seo_description
  };
}

function getNotificationEmail() {
  const row = db.prepare('SELECT data_json FROM settings WHERE key = ?').get('site');
  if (!row) return undefined;
  const parsed = JSON.parse(row.data_json || '{}');
  return parsed.notificationEmail || parsed.email;
}

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

router.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'recardian-backend' });
});

router.get('/content', (_req, res) => {
  const contentRow = db.prepare('SELECT data_json, seo_json, updated_at FROM content WHERE key = ?').get('site');
  const settingsRow = db.prepare('SELECT data_json FROM settings WHERE key = ?').get('site');
  const content = contentRow ? JSON.parse(contentRow.data_json) : {};
  const seo = contentRow ? JSON.parse(contentRow.seo_json) : {};
  const rawSettings = settingsRow ? JSON.parse(settingsRow.data_json) : {};

  // Strip internal notification email if different; expose public company details
  const company = {
    name: rawSettings.name,
    shortTagline: rawSettings.shortTagline,
    locationShort: rawSettings.locationShort,
    ownerName: rawSettings.ownerName,
    email: rawSettings.email,
    phoneDisplay: rawSettings.phoneDisplay,
    phoneHref: rawSettings.phoneHref,
    whatsappHref: rawSettings.whatsappHref,
    whatsappEnabled: rawSettings.whatsappEnabled !== false,
    assistantEnabled: rawSettings.assistantEnabled !== false,
    web3formsAccessKey: String(rawSettings.web3formsAccessKey || '').trim(),
    address: rawSettings.address,
    mapEmbedUrl: rawSettings.mapEmbedUrl,
    mapDirectionsUrl: rawSettings.mapDirectionsUrl,
    canonicalUrl: rawSettings.canonicalUrl,
    socialLinks: rawSettings.socialLinks || {},
    themeTokens: rawSettings.themeTokens || {}
  };

  res.json({ ...content, company, seo, updatedAt: contentRow?.updated_at });
});

router.get('/services', (_req, res) => {
  const rows = db
    .prepare('SELECT * FROM services WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC')
    .all();
  res.json({ services: rows.map(formatServiceRow) });
});

router.get('/faqs', (_req, res) => {
  const rows = db
    .prepare('SELECT id, category, question, answer, sort_order FROM faqs WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC')
    .all();
  res.json({ faqs: rows });
});

router.get('/posts', (_req, res) => {
  const rows = db
    .prepare(
      `SELECT id, slug, title, category, excerpt, body, cover_image, published_at, seo_title, seo_description
       FROM posts WHERE status = 'published' ORDER BY published_at DESC, id DESC`
    )
    .all();
  const posts = rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    title: r.title,
    category: r.category,
    excerpt: r.excerpt,
    body: r.body.split(/\n{2,}/).filter(Boolean),
    coverImage: r.cover_image,
    publishedAt: r.published_at,
    seoTitle: r.seo_title,
    seoDescription: r.seo_description
  }));
  res.json({ posts });
});

router.get('/posts/:slug', (req, res) => {
  const r = db
    .prepare(
      `SELECT id, slug, title, category, excerpt, body, cover_image, published_at, seo_title, seo_description
       FROM posts WHERE slug = ? AND status = 'published'`
    )
    .get(req.params.slug);
  if (!r) {
    return res.status(404).json({ error: 'Article not found.' });
  }
  return res.json({
    post: {
      id: r.id,
      slug: r.slug,
      title: r.title,
      category: r.category,
      excerpt: r.excerpt,
      body: r.body.split(/\n{2,}/).filter(Boolean),
      coverImage: r.cover_image,
      publishedAt: r.published_at,
      seoTitle: r.seo_title,
      seoDescription: r.seo_description
    }
  });
});

router.post('/enquiries', formLimiter, async (req, res) => {
  const parsed = enquirySchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid enquiry input.',
      issues: parsed.error.issues
    });
  }

  const data = parsed.data;
  const elapsed = data.formLoadedAt ? Date.now() - data.formLoadedAt : 5000;

  // Honeypot or impossible instant submit (< 1.2s)
  if ((data._gotcha && data._gotcha.trim() !== '') || elapsed < 1200) {
    return res.status(201).json({ ok: true, emailSent: false });
  }

  const result = db
    .prepare(
      `INSERT INTO enquiries (name, email, phone, service_needed, message, source_page)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .run(data.name, data.email || '', data.phone || '', data.service_needed, data.message, data.source_page);

  let emailSent = false;
  try {
    const mailRes = await sendNotificationEmail({
      to: getNotificationEmail(),
      fromName: `${data.name} (Website Enquiry)`,
      replyTo: data.email || undefined,
      replyToName: data.name,
      subject: `New Enquiry (${data.service_needed}) from ${data.name} — Recardian Solutions LLP`,
      text: [
        `New website enquiry #${result.lastInsertRowid}`,
        `Name: ${data.name}`,
        `Service Needed: ${data.service_needed}`,
        `Phone: ${data.phone || 'Not provided'}`,
        `Email: ${data.email || 'Not provided'}`,
        `Source Page: ${data.source_page}`,
        '',
        'Message:',
        data.message
      ].join('\n'),
      html: `
        <div style="font-family:sans-serif;max-width:600px;color:#14272A;line-height:1.5;">
          <h2 style="color:#0F3D2E;margin:0 0 12px;">New Website Enquiry #${result.lastInsertRowid}</h2>
          <table style="border-collapse:collapse;width:100%;margin-bottom:16px;">
            <tr><td style="padding:6px 10px;font-weight:600;border-bottom:1px solid #E6F4EC;">Customer Name</td><td style="padding:6px 10px;border-bottom:1px solid #E6F4EC;">${escapeHtml(data.name)}</td></tr>
            <tr><td style="padding:6px 10px;font-weight:600;border-bottom:1px solid #E6F4EC;">Customer Email</td><td style="padding:6px 10px;border-bottom:1px solid #E6F4EC;">${escapeHtml(data.email || 'Not provided')}</td></tr>
            <tr><td style="padding:6px 10px;font-weight:600;border-bottom:1px solid #E6F4EC;">Phone</td><td style="padding:6px 10px;border-bottom:1px solid #E6F4EC;">${escapeHtml(data.phone || 'Not provided')}</td></tr>
            <tr><td style="padding:6px 10px;font-weight:600;border-bottom:1px solid #E6F4EC;">Service Needed</td><td style="padding:6px 10px;border-bottom:1px solid #E6F4EC;">${escapeHtml(data.service_needed)}</td></tr>
            <tr><td style="padding:6px 10px;font-weight:600;border-bottom:1px solid #E6F4EC;">Source Page</td><td style="padding:6px 10px;border-bottom:1px solid #E6F4EC;">${escapeHtml(data.source_page)}</td></tr>
          </table>
          <p style="font-weight:600;margin:0 0 6px;">Message:</p>
          <div style="padding:12px;background:#F3FAF6;border:1px solid #CFE9DA;border-radius:8px;white-space:pre-wrap;">${escapeHtml(data.message)}</div>
        </div>
      `
    });
    emailSent = mailRes.sent;
  } catch (err) {
    console.error('[mail] Enquiry notification failed:', err?.message || 'Unknown SMTP error');
    emailSent = false;
  }

  return res.status(201).json({
    ok: true,
    id: result.lastInsertRowid,
    emailSent
  });
});

router.post('/consultations', formLimiter, async (req, res) => {
  const parsed = consultationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid consultation request input.',
      issues: parsed.error.issues
    });
  }

  const data = parsed.data;
  const elapsed = data.formLoadedAt ? Date.now() - data.formLoadedAt : 5000;

  if ((data._gotcha && data._gotcha.trim() !== '') || elapsed < 1200) {
    return res.status(201).json({ ok: true, emailSent: false });
  }

  const result = db
    .prepare(
      `INSERT INTO consultations (name, phone, email, service_needed, preferred_date, preferred_time, preferred_mode, message)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .run(
      data.name,
      data.phone,
      data.email || '',
      data.service_needed,
      data.preferred_date,
      data.preferred_time,
      data.preferred_mode,
      data.message || ''
    );

  let emailSent = false;
  try {
    const mailRes = await sendNotificationEmail({
      to: getNotificationEmail(),
      fromName: `${data.name} (Consultation Request)`,
      replyTo: data.email || undefined,
      replyToName: data.name,
      subject: `Consultation Request (${data.service_needed}) from ${data.name} — Recardian Solutions LLP`,
      text: [
        `New consultation request #${result.lastInsertRowid}`,
        `Name: ${data.name}`,
        `Phone: ${data.phone}`,
        `Email: ${data.email || 'Not provided'}`,
        `Service: ${data.service_needed}`,
        `Preferred Date: ${data.preferred_date}`,
        `Preferred Time Slot: ${data.preferred_time}`,
        `Preferred Mode: ${data.preferred_mode}`,
        '',
        'Message:',
        data.message || 'None provided'
      ].join('\n'),
      html: `
        <div style="font-family:sans-serif;max-width:600px;color:#14272A;line-height:1.5;">
          <h2 style="color:#0F3D2E;margin:0 0 12px;">New Consultation Request #${result.lastInsertRowid}</h2>
          <table style="border-collapse:collapse;width:100%;margin-bottom:16px;">
            <tr><td style="padding:6px 10px;font-weight:600;border-bottom:1px solid #E6F4EC;">Customer Name</td><td style="padding:6px 10px;border-bottom:1px solid #E6F4EC;">${escapeHtml(data.name)}</td></tr>
            <tr><td style="padding:6px 10px;font-weight:600;border-bottom:1px solid #E6F4EC;">Phone</td><td style="padding:6px 10px;border-bottom:1px solid #E6F4EC;">${escapeHtml(data.phone)}</td></tr>
            <tr><td style="padding:6px 10px;font-weight:600;border-bottom:1px solid #E6F4EC;">Customer Email</td><td style="padding:6px 10px;border-bottom:1px solid #E6F4EC;">${escapeHtml(data.email || 'Not provided')}</td></tr>
            <tr><td style="padding:6px 10px;font-weight:600;border-bottom:1px solid #E6F4EC;">Service</td><td style="padding:6px 10px;border-bottom:1px solid #E6F4EC;">${escapeHtml(data.service_needed)}</td></tr>
            <tr><td style="padding:6px 10px;font-weight:600;border-bottom:1px solid #E6F4EC;">Preferred Date</td><td style="padding:6px 10px;border-bottom:1px solid #E6F4EC;">${escapeHtml(data.preferred_date)}</td></tr>
            <tr><td style="padding:6px 10px;font-weight:600;border-bottom:1px solid #E6F4EC;">Preferred Time Slot</td><td style="padding:6px 10px;border-bottom:1px solid #E6F4EC;">${escapeHtml(data.preferred_time)}</td></tr>
            <tr><td style="padding:6px 10px;font-weight:600;border-bottom:1px solid #E6F4EC;">Preferred Mode</td><td style="padding:6px 10px;border-bottom:1px solid #E6F4EC;">${escapeHtml(data.preferred_mode)}</td></tr>
          </table>
          <p style="font-weight:600;margin:0 0 6px;">Message:</p>
          <div style="padding:12px;background:#F3FAF6;border:1px solid #CFE9DA;border-radius:8px;white-space:pre-wrap;">${escapeHtml(data.message || 'None provided')}</div>
        </div>
      `
    });
    emailSent = mailRes.sent;
  } catch (err) {
    console.error('[mail] Consultation notification failed:', err?.message || 'Unknown SMTP error');
    emailSent = false;
  }

  return res.status(201).json({
    ok: true,
    id: result.lastInsertRowid,
    emailSent
  });
});

export default router;
