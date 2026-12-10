import { t } from '@/i18n';
/**
 * POST /api/contact
 *
 * Takes a message from the contact page and mails it to the studio over
 * SMTP (src/lib/mailer.ts). Validation and the honeypot are Velocity's.
 *
 * Server-rendered (prerender = false), run by the Node server. Without
 * SMTP_HOST the message is logged in dev and accepted, so the form can be
 * worked on without sending anything; in production a missing SMTP setup is
 * a 500, not a silent success.
 */
import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { CONTACT_TO } from 'astro:env/server';
import { escapeHtml, mailerConfigured, sendMail as smtpSend } from '@/lib/mailer';

export const prerender = false;

const contactSchema = z.object({
  name: z.string().min(2, t.contact.nameShort).max(100),
  email: z.email(t.newsletter.invalid),
  subject: z.string().max(200).optional(),
  message: z.string().min(10, t.contact.messageShort).max(5000),
  /** Where it came from. Only the contact page sends messages now. */
  source: z.enum(['chat', 'contact']).optional(),
  honeypot: z.string().max(0), // Anti-spam: must be empty
});

type Contact = z.infer<typeof contactSchema>;

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

async function sendMail(data: Contact): Promise<void> {
  if (!mailerConfigured()) {
    if (import.meta.env.DEV) {
      // eslint-disable-next-line no-console
      console.log('[contact] SMTP_HOST not set — would have sent:', data);
      return;
    }
    throw new Error('SMTP_HOST is not set');
  }

  const via = data.source === 'chat' ? 'the chat sheet' : 'the contact page';
  const subject = data.subject?.trim() || `${data.name} — via ${via}`;
  const text = [`From: ${data.name} <${data.email}>`, `Via: ${via}`, '', data.message].join('\n');
  const html = `
    <p><strong>${escapeHtml(data.name)}</strong> &lt;${escapeHtml(data.email)}&gt;<br>
    <span style="color:#6b7280">via ${via}</span></p>
    <p style="white-space:pre-wrap;font-size:16px;line-height:1.5">${escapeHtml(data.message)}</p>
  `;

  await smtpSend({ to: CONTACT_TO, replyTo: data.email, subject, text, html });
}

export const POST: APIRoute = async ({ request }) => {
  try {
    const formData = await request.formData();

    const data = {
      name: formData.get('name')?.toString() || '',
      email: formData.get('email')?.toString() || '',
      subject: formData.get('subject')?.toString() || '',
      message: formData.get('message')?.toString() || '',
      source: formData.get('source')?.toString() || undefined,
      honeypot: formData.get('honeypot')?.toString() || '',
    };

    const result = contactSchema.safeParse(data);

    if (!result.success) {
      const fieldErrors: Record<string, string[]> = {};
      for (const error of result.error.issues) {
        const field = error.path[0] as string;
        (fieldErrors[field] ??= []).push(error.message);
      }
      return json({ success: false, errors: fieldErrors }, 400);
    }

    // Honeypot: a bot filled it in. Pretend success and drop it.
    if (result.data.honeypot) return json({ success: true });

    await sendMail(result.data);
    return json({ success: true });
  } catch (error) {
    console.error('Contact form error:', error);
    return json({ success: false, errors: { form: [t.contact.unexpected] } }, 500);
  }
};
