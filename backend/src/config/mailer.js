import nodemailer from 'nodemailer';
import { env } from './env.js';

const ready = Boolean(env.smtp.host && env.smtp.user && env.smtp.pass);

const transporter = ready
  ? nodemailer.createTransport({
      host: env.smtp.host,
      port: env.smtp.port,
      secure: env.smtp.secure,
      auth: { user: env.smtp.user, pass: env.smtp.pass },
    })
  : null;

const esc = (s) =>
  String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/** Render a simple key/value table email. */
export function tableEmail(title, rows, footer = '') {
  const body = rows
    .filter(([, v]) => v !== undefined && v !== null && v !== '')
    .map(
      ([k, v]) =>
        `<tr><td style="padding:8px 12px;color:#5b6386;border-bottom:1px solid #e6eaf4;white-space:nowrap">${esc(k)}</td><td style="padding:8px 12px;color:#1a1f36;border-bottom:1px solid #e6eaf4">${esc(v)}</td></tr>`
    )
    .join('');
  return `<div style="font-family:Arial,sans-serif;max-width:560px;margin:auto">
  <div style="background:#16226b;color:#fff;padding:16px 20px;font-size:18px;font-weight:bold">${esc(title)}</div>
  <table style="width:100%;border-collapse:collapse;font-size:14px">${body}</table>
  ${footer ? `<p style="font-size:13px;color:#5b6386;padding:12px">${esc(footer)}</p>` : ''}
</div>`;
}

/** Send mail; never throws — failures are logged so forms still succeed. */
export async function sendMail({ to, subject, html, replyTo }) {
  if (!transporter || !to) return false;
  try {
    await transporter.sendMail({ from: env.smtp.from, to, subject, html, replyTo });
    return true;
  } catch (err) {
    console.error('[mail] failed:', err.message);
    return false;
  }
}

export const notifyHospital = (subject, html, replyTo) =>
  sendMail({ to: env.smtp.notify, subject, html, replyTo });
