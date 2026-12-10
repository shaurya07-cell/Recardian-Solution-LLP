import express from 'express';
import rateLimit from 'express-rate-limit';
import { z } from 'zod';
import { buildAssistantSystemPrompt } from '../assistant/knowledge.js';
import { config } from '../config/env.js';
import { db } from '../db/database.js';

const router = express.Router();

const ALLOWED_EMOTIONS = new Set(['idle', 'wave', 'thinking', 'talking', 'happy', 'empathy', 'point']);

const chatLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    error: 'Too many assistant requests from this connection. Please wait a few minutes or call our team directly.'
  }
});

const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1, 'Message cannot be empty.').max(600, 'Message must be 600 characters or fewer.')
      })
    )
    .min(1, 'At least one message is required.')
    .max(12, 'Conversation context is limited to 12 messages.'),
  _gotcha: z.string().optional().default(''),
  sessionLoadedAt: z.number().optional()
});

function isAssistantEnabled() {
  try {
    const row = db.prepare('SELECT data_json FROM settings WHERE key = ?').get('site');
    if (!row?.data_json) return true;
    const parsed = JSON.parse(row.data_json);
    return parsed.assistantEnabled !== false;
  } catch {
    return true;
  }
}

export function parseEmotionReply(rawText) {
  const text = String(rawText || '').trim();
  const match = text.match(/^\[([a-zA-Z]+)\]\s*/);
  if (!match) {
    return { emotion: 'idle', reply: text };
  }
  const tag = match[1].toLowerCase();
  const emotion = ALLOWED_EMOTIONS.has(tag) ? tag : 'idle';
  return {
    emotion,
    reply: text.slice(match[0].length).trim()
  };
}

router.post('/', chatLimiter, express.json({ limit: '32kb' }), async (req, res) => {
  if (!isAssistantEnabled()) {
    return res.status(503).json({
      error: 'The AI assistant is currently disabled. Please contact our team by phone, email, or the enquiry form.'
    });
  }

  const parsed = chatSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({
      error: parsed.error.issues[0]?.message || 'Invalid chat request.',
      issues: parsed.error.issues
    });
  }

  const { messages, _gotcha, sessionLoadedAt } = parsed.data;
  const elapsed = sessionLoadedAt ? Date.now() - sessionLoadedAt : 5000;

  // Honeypot or impossible instant submit (< 800ms)
  if ((_gotcha && _gotcha.trim() !== '') || elapsed < 800) {
    return res.json({
      emotion: 'happy',
      reply: 'Please reach out via /contact or /book-consultation if you would like to speak with our team.'
    });
  }

  if (!config.gemini.apiKey) {
    return res.status(503).json({
      error: 'The AI assistant is not configured right now. Please contact our team directly via phone, WhatsApp, or email.'
    });
  }

  // Ensure the sequence starts with a user message and alternates cleanly
  const normalizedMessages = [];
  for (const m of messages) {
    if (normalizedMessages.length === 0 && m.role === 'assistant') continue;
    const prev = normalizedMessages[normalizedMessages.length - 1];
    if (prev && prev.role === m.role) {
      prev.content = `${prev.content}\n${m.content}`.slice(0, 600);
    } else {
      normalizedMessages.push({ role: m.role, content: m.content });
    }
  }

  if (normalizedMessages.length === 0) {
    return res.status(400).json({ error: 'Please enter a question to start the chat.' });
  }

  const geminiContents = normalizedMessages.map((m) => ({
    role: m.role === 'assistant' ? 'model' : 'user',
    parts: [{ text: m.content }]
  }));

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.gemini.timeoutMs);

  try {
    const systemPrompt = buildAssistantSystemPrompt();
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.gemini.model)}:generateContent`;
    const response = await fetch(endpoint, {
      method: 'POST',
      signal: controller.signal,
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': config.gemini.apiKey
      },
      body: JSON.stringify({
        systemInstruction: {
          parts: [{ text: systemPrompt }]
        },
        contents: geminiContents,
        generationConfig: {
          maxOutputTokens: config.gemini.maxTokens,
          temperature: 0.4
        }
      })
    });

    if (!response.ok) {
      console.error(`[chat] Gemini API error status=${response.status} count=${normalizedMessages.length}`);
      return res.status(503).json({
        error: 'The AI assistant is temporarily unavailable. Please reach out via phone, WhatsApp, or email below.'
      });
    }

    const payload = await response.json();
    const parts = payload?.candidates?.[0]?.content?.parts;
    const rawReply = Array.isArray(parts)
      ? parts
          .filter((p) => p && typeof p.text === 'string')
          .map((p) => p.text)
          .join('\n')
      : '';

    if (!rawReply.trim()) {
      console.error(`[chat] Empty response from Gemini count=${normalizedMessages.length}`);
      return res.status(503).json({
        error: 'No reply received from the AI assistant. Please contact our team directly below.'
      });
    }

    const { emotion, reply } = parseEmotionReply(rawReply);
    return res.json({ emotion, reply });
  } catch (err) {
    const reason = err?.name === 'AbortError' ? 'timeout' : err?.message || 'network_error';
    console.error(`[chat] Request failed (${reason}) count=${normalizedMessages.length}`);
    return res.status(503).json({
      error: 'The AI assistant could not be reached right now. Please contact our team directly below.'
    });
  } finally {
    clearTimeout(timer);
  }
});

export default router;
