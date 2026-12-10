import crypto from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, '../..');
dotenv.config({ path: path.join(backendRoot, '.env') });

const ephemeralSecret = crypto.randomBytes(32).toString('hex');

export const config = {
  backendRoot,
  port: Number(process.env.PORT || 4000),
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  corsOrigins: (process.env.CORS_ORIGIN || 'http://localhost:5173')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean),
  dbPath: path.resolve(backendRoot, process.env.DB_PATH || './data/recardian.db'),
  uploadsDir: path.resolve(backendRoot, './uploads'),
  jwtSecret: process.env.JWT_SECRET || ephemeralSecret,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '12h',
  smtp: {
    host: process.env.SMTP_HOST || 'smtp.hostinger.com',
    port: Number(process.env.SMTP_PORT || 465),
    secure: String(process.env.SMTP_SECURE || 'true') === 'true',
    user: process.env.SMTP_USER || '',
    pass: process.env.SMTP_PASS || '',
    from: process.env.SMTP_FROM || 'info@recardiansolutions.com',
    notifyEmail: process.env.NOTIFY_EMAIL || 'info@recardiansolutions.com'
  },
  gemini: {
    apiKey: (process.env.GEMINI_API_KEY || '').trim(),
    model: (process.env.GEMINI_MODEL || 'gemini-2.5-flash').trim(),
    maxTokens: 450,
    timeoutMs: 15000
  }
};
