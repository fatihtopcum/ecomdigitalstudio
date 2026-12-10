/**
 * Outgoing email over SMTP (nodemailer), for the contact form and the
 * newsletter's confirmation email. Server-only: imported by the API routes.
 *
 * Settings come from the server's environment (astro.config.mjs → env):
 * SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS. Without
 * SMTP_HOST, `mailerConfigured()` is false: dev logs instead of sending,
 * production refuses.
 */
import nodemailer, { type Transporter } from 'nodemailer';
import { SMTP_HOST, SMTP_PORT, SMTP_SECURE, SMTP_USER, SMTP_PASS, CONTACT_FROM } from 'astro:env/server';

export interface Mail {
  to: string | string[];
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
}

let transporter: Transporter | undefined;

export function mailerConfigured(): boolean {
  return Boolean(SMTP_HOST);
}

function transport(): Transporter {
  if (!SMTP_HOST) throw new Error('SMTP_HOST is not set');
  transporter ??= nodemailer.createTransport({
    host: SMTP_HOST,
    port: SMTP_PORT,
    // true for port 465 (implicit TLS); false for 587/25, which upgrade with STARTTLS.
    secure: SMTP_SECURE ?? SMTP_PORT === 465,
    auth: SMTP_USER ? { user: SMTP_USER, pass: SMTP_PASS ?? '' } : undefined,
  });
  return transporter;
}

export async function sendMail(mail: Mail): Promise<void> {
  await transport().sendMail({
    from: CONTACT_FROM,
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    replyTo: mail.replyTo,
  });
}

export const escapeHtml = (s: string) =>
  s.replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c
  );
