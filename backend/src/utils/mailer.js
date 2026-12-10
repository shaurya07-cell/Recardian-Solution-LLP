import nodemailer from 'nodemailer';
import { config } from '../config/env.js';

function createTransporter() {
  if (!config.smtp.user || !config.smtp.pass) {
    return null;
  }
  return nodemailer.createTransport({
    host: config.smtp.host,
    port: config.smtp.port,
    secure: config.smtp.secure,
    auth: {
      user: config.smtp.user,
      pass: config.smtp.pass
    }
  });
}

function sanitizeHeaderName(name) {
  return String(name || '')
    .replace(/[\r\n"<>]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 80);
}

export async function sendNotificationEmail({ to, subject, text, html, replyTo, replyToName, fromName }) {
  const transporter = createTransporter();
  if (!transporter) {
    return { sent: false, reason: 'SMTP not configured' };
  }

  const fromEmail = config.smtp.from || config.smtp.user;
  const safeFromName = sanitizeHeaderName(fromName);
  const from = safeFromName ? `"${safeFromName}" <${fromEmail}>` : fromEmail;

  const safeReplyName = sanitizeHeaderName(replyToName);
  const formattedReplyTo = replyTo
    ? safeReplyName
      ? `"${safeReplyName}" <${replyTo}>`
      : replyTo
    : undefined;

  await transporter.sendMail({
    from,
    to: to || config.smtp.notifyEmail,
    replyTo: formattedReplyTo,
    subject,
    text,
    ...(html ? { html } : {})
  });
  return { sent: true };
}

export async function verifySmtpConnection() {
  const transporter = createTransporter();
  if (!transporter) {
    return { ok: false, configured: false, message: 'SMTP_USER and SMTP_PASS are not configured in backend/.env.' };
  }
  await transporter.verify();
  return { ok: true, configured: true, message: `Connected successfully to ${config.smtp.host}:${config.smtp.port}.` };
}
