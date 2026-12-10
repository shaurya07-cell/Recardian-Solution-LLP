import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { config } from '../config/env.js';

const contentJsonPath = path.resolve(config.backendRoot, '../frontend/src/data/content.json');
const imagesJsonPath = path.resolve(config.backendRoot, '../frontend/src/data/images.json');

export function loadDefaultContent() {
  return JSON.parse(fs.readFileSync(contentJsonPath, 'utf-8'));
}

export function loadDefaultImages() {
  if (!fs.existsSync(imagesJsonPath)) return {};
  return JSON.parse(fs.readFileSync(imagesJsonPath, 'utf-8'));
}

fs.mkdirSync(path.dirname(config.dbPath), { recursive: true });
fs.mkdirSync(config.uploadsDir, { recursive: true });

export const db = new Database(config.dbPath);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

export function initSchemaAndDefaults() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS admin_users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      password_hash TEXT NOT NULL,
      failed_attempts INTEGER NOT NULL DEFAULT 0,
      locked_until TEXT,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS enquiries (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT DEFAULT '',
      phone TEXT DEFAULT '',
      service_needed TEXT NOT NULL,
      message TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Closed')),
      internal_notes TEXT DEFAULT '',
      is_spam INTEGER NOT NULL DEFAULT 0,
      source_page TEXT DEFAULT '/contact',
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS consultations (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL,
      email TEXT DEFAULT '',
      service_needed TEXT NOT NULL,
      preferred_date TEXT NOT NULL,
      preferred_time TEXT NOT NULL,
      preferred_mode TEXT NOT NULL CHECK (preferred_mode IN ('Phone call', 'Visit office')),
      message TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'New' CHECK (status IN ('New', 'Contacted', 'Closed')),
      internal_notes TEXT DEFAULT '',
      is_spam INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS content (
      key TEXT PRIMARY KEY,
      data_json TEXT NOT NULL,
      seo_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS services (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      category TEXT NOT NULL CHECK (category IN ('it', 'banking')),
      title TEXT NOT NULL,
      short_description TEXT NOT NULL,
      overview TEXT NOT NULL,
      includes_json TEXT NOT NULL,
      faqs_json TEXT NOT NULL,
      icon TEXT NOT NULL,
      image_key TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_visible INTEGER NOT NULL DEFAULT 1,
      seo_title TEXT DEFAULT '',
      seo_description TEXT DEFAULT '',
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS faqs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL DEFAULT 'General',
      question TEXT NOT NULL,
      answer TEXT NOT NULL,
      sort_order INTEGER NOT NULL DEFAULT 0,
      is_visible INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS posts (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT NOT NULL UNIQUE,
      title TEXT NOT NULL,
      category TEXT NOT NULL DEFAULT 'Guides',
      excerpt TEXT NOT NULL,
      body TEXT NOT NULL,
      cover_image TEXT DEFAULT '',
      status TEXT NOT NULL DEFAULT 'published' CHECK (status IN ('draft', 'published')),
      seo_title TEXT DEFAULT '',
      seo_description TEXT DEFAULT '',
      published_at TEXT NOT NULL DEFAULT (date('now')),
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS media (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      filename TEXT NOT NULL,
      url TEXT NOT NULL UNIQUE,
      alt_text TEXT NOT NULL,
      width INTEGER NOT NULL DEFAULT 800,
      height INTEGER NOT NULL DEFAULT 600,
      size_bytes INTEGER NOT NULL DEFAULT 0,
      used_in TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      data_json TEXT NOT NULL,
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS activity_log (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      admin_email TEXT NOT NULL,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT DEFAULT '',
      details TEXT DEFAULT '',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);

  const defaults = loadDefaultContent();
  const images = loadDefaultImages();

  // Seed content row if missing
  const contentExists = db.prepare('SELECT key FROM content WHERE key = ?').get('site');
  if (!contentExists) {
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
      legal: defaults.legal,
      assistant: defaults.assistant
    };
    db.prepare('INSERT INTO content (key, data_json, seo_json) VALUES (?, ?, ?)').run(
      'site',
      JSON.stringify(publicContent),
      JSON.stringify(defaults.seo || {})
    );
  }

  // Seed settings row if missing
  const settingsExists = db.prepare('SELECT key FROM settings WHERE key = ?').get('site');
  if (!settingsExists) {
    const defaultSettings = {
      ...defaults.company,
      assistantEnabled: true,
      web3formsAccessKey: '',
      notificationEmail: defaults.company.email,
      themeTokens: {
        green700: '#1F6B4A',
        green900: '#0F3D2E',
        green50: '#F3FAF6',
        green100: '#E6F4EC',
        brass: '#B8862B'
      }
    };
    db.prepare('INSERT INTO settings (key, data_json) VALUES (?, ?)').run(
      'site',
      JSON.stringify(defaultSettings)
    );
  }

  // Seed services if table empty
  const serviceCount = db.prepare('SELECT COUNT(*) AS count FROM services').get().count;
  if (serviceCount === 0 && Array.isArray(defaults.services)) {
    const insertService = db.prepare(`
      INSERT INTO services (
        slug, category, title, short_description, overview,
        includes_json, faqs_json, icon, image_key, sort_order, is_visible, seo_title, seo_description
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `);
    const tx = db.transaction((items) => {
      items.forEach((s, idx) => {
        insertService.run(
          s.slug,
          s.category,
          s.title,
          s.shortDescription,
          s.overview,
          JSON.stringify(s.includes || []),
          JSON.stringify(s.faqs || []),
          s.icon || 'browser-code',
          s.imageKey || 'service-it-dev',
          idx + 1,
          `${s.title} | Recardian Solutions LLP`,
          s.shortDescription.replace(' (TODO: OWNER TO CONFIRM)', '')
        );
      });
    });
    tx(defaults.services);
  }

  // Seed FAQs if table empty
  const faqCount = db.prepare('SELECT COUNT(*) AS count FROM faqs').get().count;
  if (faqCount === 0 && Array.isArray(defaults.faqs)) {
    const insertFaq = db.prepare(
      'INSERT INTO faqs (category, question, answer, sort_order, is_visible) VALUES (?, ?, ?, ?, 1)'
    );
    const tx = db.transaction((items) => {
      items.forEach((f, idx) => {
        insertFaq.run(f.category || 'General', f.question, f.answer, idx + 1);
      });
    });
    tx(defaults.faqs);
  }

  // Seed ONE clearly labelled sample post if posts table empty
  const postCount = db.prepare('SELECT COUNT(*) AS count FROM posts').get().count;
  if (postCount === 0 && Array.isArray(defaults.posts)) {
    const insertPost = db.prepare(`
      INSERT INTO posts (
        slug, title, category, excerpt, body, cover_image, status, seo_title, seo_description, published_at
      ) VALUES (?, ?, ?, ?, ?, ?, 'published', ?, ?, ?)
    `);
    defaults.posts.forEach((p) => {
      const bodyText = Array.isArray(p.body) ? p.body.join('\n\n') : String(p.body || '');
      insertPost.run(
        p.slug,
        p.title,
        p.category || 'Guides',
        p.excerpt,
        bodyText,
        p.coverImage || '/photos/resource-guide-800.webp',
        `${p.title} | Recardian Solutions LLP`,
        p.excerpt,
        p.publishedAt || '2026-12-09'
      );
    });
  }

  // Seed media catalog from images.json if empty
  const mediaCount = db.prepare('SELECT COUNT(*) AS count FROM media').get().count;
  if (mediaCount === 0) {
    const insertMedia = db.prepare(`
      INSERT OR IGNORE INTO media (filename, url, alt_text, width, height, size_bytes, used_in)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    Object.entries(images).forEach(([key, img]) => {
      insertMedia.run(
        `${key}-800.webp`,
        img.file,
        img.alt,
        img.width || 800,
        img.height || 600,
        0,
        `Stock photo (${key})`
      );
    });
  }
}

export function logActivity(adminEmail, action, entityType, entityId = '', details = '') {
  db.prepare(
    'INSERT INTO activity_log (admin_email, action, entity_type, entity_id, details) VALUES (?, ?, ?, ?, ?)'
  ).run(adminEmail, action, entityType, String(entityId), details);
}
