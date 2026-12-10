import fs from 'node:fs';
import path from 'node:path';
import { config } from '../config/env.js';
import { db, loadDefaultContent } from '../db/database.js';

const SYSTEM_PROMPT_PATH = path.join(config.backendRoot, 'src', 'assistant', 'systemPrompt.txt');

export function readBaseSystemPrompt() {
  if (fs.existsSync(SYSTEM_PROMPT_PATH)) {
    return fs.readFileSync(SYSTEM_PROMPT_PATH, 'utf-8').trim();
  }
  return 'You are Reca, the AI assistant for Recardian Solutions LLP. Start replies with [happy] or [idle] and never share unverified claims or personal owner details.';
}

/**
 * Generates the verified knowledge block from live SQLite tables with fallback to content.json.
 * Intentionally excludes ownerName and internal admin fields.
 */
export function buildKnowledgeBlock() {
  const defaults = loadDefaultContent();

  let siteContent = defaults;
  let company = { ...(defaults.company || {}) };
  let services = defaults.services || [];
  let faqs = defaults.faqs || [];
  let posts = defaults.posts || [];

  try {
    const contentRow = db.prepare('SELECT data_json FROM content WHERE key = ?').get('site');
    if (contentRow?.data_json) {
      siteContent = { ...defaults, ...JSON.parse(contentRow.data_json) };
    }

    const settingsRow = db.prepare('SELECT data_json FROM settings WHERE key = ?').get('site');
    if (settingsRow?.data_json) {
      company = { ...company, ...JSON.parse(settingsRow.data_json) };
    }

    const svcRows = db
      .prepare('SELECT slug, category, title, short_description, overview, includes_json FROM services WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC')
      .all();
    if (svcRows.length > 0) {
      services = svcRows.map((s) => ({
        slug: s.slug,
        category: s.category,
        title: s.title,
        shortDescription: s.short_description,
        overview: s.overview,
        includes: JSON.parse(s.includes_json || '[]')
      }));
    }

    const faqRows = db
      .prepare('SELECT category, question, answer FROM faqs WHERE is_visible = 1 ORDER BY sort_order ASC, id ASC')
      .all();
    if (faqRows.length > 0) {
      faqs = faqRows;
    }

    const postRows = db
      .prepare("SELECT slug, title, category, excerpt FROM posts WHERE status = 'published' ORDER BY published_at DESC, id DESC LIMIT 10")
      .all();
    if (postRows.length > 0) {
      posts = postRows;
    }
  } catch {
    // Fallback cleanly to bundled content.json values
  }

  const lines = [
    '=== VERIFIED KNOWLEDGE BASE (RECARDIAN SOLUTIONS LLP) ===',
    `Company: ${company.name || 'Recardian Solutions LLP'} — ${company.shortTagline || 'IT Services & Banking Services'}`,
    `Location: ${company.address || 'Plot No. 89, 3rd Floor, Block I, Pocket 6, Sector 16, Rohini, Delhi - 110085'}`,
    `Phone: ${company.phoneDisplay || '+91 9968776694'}`,
    `Email: ${company.email || 'info@recardiansolutions.com'}`,
    company.whatsappEnabled !== false ? `WhatsApp: ${company.whatsappHref || 'https://wa.me/919968776694'}` : '',
    `Disclaimer: ${siteContent.footer?.disclaimer || ''}`,
    '',
    'Key Website Pages:',
    '- / (Home), /about (About), /who-we-are (Values: Clarity, Care, Reliability), /how-we-work (4-step process)',
    '- /services (Overview), /services/it (IT services), /services/banking (Banking services)',
    '- /contact (Enquiry form & office details), /book-consultation (Consultation request form)',
    '- /faq (FAQ), /resources (Guides), /privacy-policy, /terms, /disclaimer',
    '',
    'Services:'
  ];

  for (const s of services) {
    const inc = Array.isArray(s.includes) && s.includes.length > 0 ? ` Includes: ${s.includes.join('; ')}.` : '';
    lines.push(`- [${s.category.toUpperCase()}] ${s.title} (/services/${s.slug}): ${s.shortDescription} ${s.overview}${inc}`);
  }

  if (faqs.length > 0) {
    lines.push('', 'Frequently Asked Questions:');
    for (const f of faqs) {
      lines.push(`- Q (${f.category}): ${f.question} A: ${f.answer}`);
    }
  }

  if (posts.length > 0) {
    lines.push('', 'Published Resources:');
    for (const p of posts) {
      lines.push(`- ${p.title} (/resources/${p.slug}): ${p.excerpt}`);
    }
  }

  return lines.filter((line) => line !== undefined).join('\n');
}

export function buildAssistantSystemPrompt() {
  return `${readBaseSystemPrompt()}\n\n${buildKnowledgeBlock()}`;
}
