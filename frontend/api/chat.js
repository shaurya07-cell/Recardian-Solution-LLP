import fs from 'node:fs';

const ALLOWED_EMOTIONS = new Set(['idle', 'wave', 'thinking', 'talking', 'happy', 'empathy', 'point']);

// Best-effort in-memory rate limit per warm serverless instance (20 reqs / 10 min)
const rateBucket = new Map();
const WINDOW_MS = 10 * 60 * 1000;
const MAX_REQUESTS = 20;

const SYSTEM_BASE = `You are Reca, the helpful AI assistant for Recardian Solutions LLP, a service provider for IT services and banking support services based in Rohini, Delhi.

Behavior & Output Format:
- Start EVERY reply with exactly one emotion tag on the very first token, followed by a space:
  [wave] — for greetings and warm welcomes
  [happy] — for helpful, clear answers or next steps
  [empathy] — when the visitor describes a problem, blocker, or confusion
  [point] — when guiding the visitor to a page, form, or contact action
  [thinking] — when clarifying complex requirements
  [idle] — for neutral factual statements
- Keep replies concise, calm, plain-spoken, and practical (2–4 short sentences or a brief bullet list). Never use hype or buzzwords.
- Use relative site paths like /services/it, /services/banking, /contact, /book-consultation, /faq, or /how-we-work when pointing visitors to pages, or standard markdown links like [Book a consultation](/book-consultation).
- Remind visitors not to share passwords, OTPs, PINs, or card/bank account numbers if they seem about to share sensitive credentials.

Strict Boundaries:
- NEVER mention any individual owner or personal team member name. Refer only to "Recardian Solutions LLP" or "our team".
- NEVER state or imply that Recardian Solutions LLP is a bank, NBFC, payment aggregator, or regulated financial institution, or that it accepts deposits, sanctions loans, or issues financial products directly.
- NEVER invent statistics, years in business, pricing, turnaround times, business hours, client names, testimonials, certifications, or licences.
- If a question goes beyond the verified knowledge block below (or asks for a custom quote/case decision), politely suggest contacting the team directly via /contact, /book-consultation, phone (+91 9968776694), or email (info@recardiansolutions.com).`;

let cachedPrompt = null;

function getSystemPrompt() {
  if (cachedPrompt) return cachedPrompt;

  const contentUrl = new URL('../src/data/content.json', import.meta.url);
  const data = JSON.parse(fs.readFileSync(contentUrl, 'utf8'));
  const company = data.company || {};

  const lines = [
    SYSTEM_BASE,
    '',
    '=== VERIFIED KNOWLEDGE BASE (RECARDIAN SOLUTIONS LLP) ===',
    `Company: ${company.name || 'Recardian Solutions LLP'} — ${company.shortTagline || 'IT Services & Banking Services'}`,
    `Location: ${company.address || 'Plot No. 89, 3rd Floor, Block I, Pocket 6, Sector 16, Rohini, Delhi - 110085'}`,
    `Phone: ${company.phoneDisplay || '+91 9968776694'}`,
    `Email: ${company.email || 'info@recardiansolutions.com'}`,
    company.whatsappEnabled !== false ? `WhatsApp: ${company.whatsappHref || 'https://wa.me/919968776694'}` : '',
    `Disclaimer: ${data.footer?.disclaimer || ''}`,
    '',
    'Key Website Pages:',
    '- / (Home), /about (About), /who-we-are (Values: Clarity, Care, Reliability), /how-we-work (4-step process)',
    '- /services (Overview), /services/it (IT services), /services/banking (Banking services)',
    '- /contact (Enquiry form & office details), /book-consultation (Consultation request form)',
    '- /faq (FAQ), /resources (Guides), /privacy-policy, /terms, /disclaimer',
    '',
    'Services:'
  ];

  for (const s of data.services || []) {
    const inc = Array.isArray(s.includes) && s.includes.length > 0 ? ` Includes: ${s.includes.join('; ')}.` : '';
    lines.push(`- [${String(s.category || '').toUpperCase()}] ${s.title} (/services/${s.slug}): ${s.shortDescription} ${s.overview}${inc}`);
  }

  if (Array.isArray(data.faqs) && data.faqs.length > 0) {
    lines.push('', 'Frequently Asked Questions:');
    for (const f of data.faqs) {
      lines.push(`- Q (${f.category}): ${f.question} A: ${f.answer}`);
    }
  }

  if (Array.isArray(data.posts) && data.posts.length > 0) {
    lines.push('', 'Published Resources:');
    for (const p of data.posts) {
      lines.push(`- ${p.title} (/resources/${p.slug}): ${p.excerpt}`);
    }
  }

  cachedPrompt = lines.filter((l) => l !== undefined).join('\n');
  return cachedPrompt;
}

function parseEmotionReply(rawText) {
  const text = String(rawText || '').trim();
  const match = text.match(/^\[([a-zA-Z]+)\]\s*/);
  if (!match) {
    return { emotion: 'idle', reply: text };
  }
  const tag = match[1].toLowerCase();
  return {
    emotion: ALLOWED_EMOTIONS.has(tag) ? tag : 'idle',
    reply: text.slice(match[0].length).trim()
  };
}

function isRateLimited(ip) {
  const now = Date.now();
  const entry = rateBucket.get(ip);
  if (!entry || now > entry.resetAt) {
    rateBucket.set(ip, { count: 1, resetAt: now + WINDOW_MS });
    return false;
  }
  entry.count += 1;
  return entry.count > MAX_REQUESTS;
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed.' });
  }

  const forwarded = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const clientIp = forwarded || req.socket?.remoteAddress || 'unknown';
  if (isRateLimited(clientIp)) {
    return res.status(429).json({
      error: 'Too many assistant requests from this connection. Please wait a few minutes or call our team directly.'
    });
  }

  let body = req.body;
  if (typeof body === 'string') {
    if (body.length > 32768) {
      return res.status(413).json({ error: 'Request payload too large.' });
    }
    try {
      body = JSON.parse(body);
    } catch {
      return res.status(400).json({ error: 'Invalid JSON request.' });
    }
  }

  const rawMessages = body?.messages;
  if (!Array.isArray(rawMessages) || rawMessages.length < 1 || rawMessages.length > 12) {
    return res.status(400).json({ error: 'Between 1 and 12 chat messages are required.' });
  }

  const sanitized = [];
  for (const m of rawMessages) {
    if (!m || (m.role !== 'user' && m.role !== 'assistant') || typeof m.content !== 'string') {
      return res.status(400).json({ error: 'Invalid message format.' });
    }
    const text = m.content.trim();
    if (!text || text.length > 600) {
      return res.status(400).json({ error: 'Each message must be 1 to 600 characters.' });
    }
    sanitized.push({ role: m.role, content: text });
  }

  const gotcha = String(body?._gotcha || '').trim();
  const loadedAt = typeof body?.sessionLoadedAt === 'number' ? body.sessionLoadedAt : 0;
  const elapsed = loadedAt ? Date.now() - loadedAt : 5000;
  if (gotcha !== '' || elapsed < 800) {
    return res.status(200).json({
      emotion: 'happy',
      reply: 'Please reach out via /contact or /book-consultation if you would like to speak with our team.'
    });
  }

  const apiKey = String(process.env.GEMINI_API_KEY || '').trim();
  const model = String(process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim();
  if (!apiKey) {
    return res.status(503).json({
      error: 'The AI assistant is not configured right now. Please contact our team directly via phone, WhatsApp, or email.'
    });
  }

  const normalized = [];
  for (const m of sanitized) {
    if (normalized.length === 0 && m.role === 'assistant') continue;
    const prev = normalized[normalized.length - 1];
    if (prev && prev.role === m.role) {
      prev.content = `${prev.content}\n${m.content}`.slice(0, 600);
    } else {
      normalized.push({ role: m.role, content: m.content });
    }
  }
  if (normalized.length === 0) {
    return res.status(400).json({ error: 'Please enter a question to start the chat.' });
  }

  const geminiContents = normalized.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);

  try {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;
    const response = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: getSystemPrompt() }] },
        contents: geminiContents,
        generationConfig: {
          maxOutputTokens: 450,
          temperature: 0.4
        }
      })
    });

    if (!response.ok) {
      console.error(`[vercel-chat] Gemini error status=${response.status} count=${normalized.length}`);
      return res.status(503).json({
        error: 'The AI assistant is temporarily unavailable. Please reach out via phone, WhatsApp, or email below.'
      });
    }

    const payload = await response.json();
    const parts = payload?.candidates?.[0]?.content?.parts;
    const rawReply = Array.isArray(parts)
      ? parts.filter((p) => p && typeof p.text === 'string').map((p) => p.text).join('\n')
      : '';

    if (!rawReply.trim()) {
      console.error(`[vercel-chat] Empty response count=${normalized.length}`);
      return res.status(503).json({
        error: 'No reply received from the AI assistant. Please contact our team directly below.'
      });
    }

    const { emotion, reply } = parseEmotionReply(rawReply);
    return res.status(200).json({ emotion, reply });
  } catch (err) {
    const reason = err?.name === 'AbortError' ? 'timeout' : err?.message || 'network_error';
    console.error(`[vercel-chat] Failed (${reason}) count=${normalized.length}`);
    return res.status(503).json({
      error: 'The AI assistant could not be reached right now. Please contact our team directly below.'
    });
  } finally {
    clearTimeout(timer);
  }
}
