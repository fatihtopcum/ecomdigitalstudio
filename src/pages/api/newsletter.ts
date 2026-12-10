import { t } from '@/i18n';
/**
 * POST /api/newsletter
 *
 * The newsletter signup under every post, with a confirmation email first
 * (double opt-in):
 *
 *   1. The form sends `email`. The address gets an email (over SMTP, see
 *      src/lib/mailer.ts) with a link to /newsletter/?t=<token>, signed with
 *      NEWSLETTER_SECRET and valid for three days (src/lib/newsletter.ts).
 *      Nothing is stored yet.
 *   2. The button on that page sends `token`. When the signature and the
 *      date hold, the address is appended to the list file on the server
 *      (src/lib/subscribers.ts), and the studio gets a short note.
 *
 * Server-rendered, like /api/contact. A form sent without JavaScript is
 * answered with a redirect to /newsletter/ instead of JSON.
 *
 * Without SMTP_HOST or NEWSLETTER_SECRET, dev logs the address and accepts
 * it; production refuses it.
 */
import type { APIRoute } from 'astro';
import { z } from 'astro/zod';
import { CONTACT_TO, NEWSLETTER_SECRET } from 'astro:env/server';
import siteConfig from '@/config/site.config';
import { normalizeEmail, signToken, verifyToken } from '@/lib/newsletter';
import { escapeHtml, mailerConfigured, sendMail } from '@/lib/mailer';
import { addSubscriber } from '@/lib/subscribers';

export const prerender = false;

const INVALID = t.newsletter.invalid;
const FAILED = t.newsletter.failed;

/** The email with the link to confirm, in the site's language. */
const MAIL = {
  subject: t.newsletter.mailSubject,
  intro: t.newsletter.mailIntro,
  button: t.newsletter.mailButton,
  ignore: t.newsletter.mailIgnore,
};

const signupSchema = z.object({
  email: z.email(INVALID).max(254),
});

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });

/** Step 1: the email with the link to confirm. */
async function sendConfirmation(email: string, link: string): Promise<void> {
  const site = siteConfig.name;
  const mail = MAIL;
  const text = [mail.intro(site), '', `${mail.button}: ${link}`, '', mail.ignore].join('\n');
  const html = `
    <p style="font-size:16px;line-height:1.5">${escapeHtml(mail.intro(site))}</p>
    <p style="margin:28px 0"><a href="${escapeHtml(link)}" style="display:inline-block;padding:14px 24px;border-radius:999px;background:#0e0e0e;color:#ffffff;text-decoration:none;font-weight:600">${escapeHtml(mail.button)}</a></p>
    <p style="font-size:14px;line-height:1.5;color:#6b7280">${escapeHtml(mail.ignore)}</p>
  `;
  await sendMail({ to: email, subject: mail.subject(site), text, html });
}

/** Step 2: the confirmed address on the list, and a note to the studio. */
async function addContact(email: string): Promise<void> {
  const added = await addSubscriber(email);
  if (!added) return;
  await sendMail({
    to: CONTACT_TO,
    subject: `New newsletter subscriber: ${email}`,
    text: `${email} confirmed their newsletter subscription.`,
  }).catch((error) => console.error('Newsletter note error:', error));
}

export const POST: APIRoute = async ({ request, site }) => {
  // A form sent without JavaScript asks for a page, not JSON.
  const wantsPage = (request.headers.get('accept') ?? '').includes('text/html');
  const reply = (body: Record<string, unknown>, status = 200) => {
    if (!wantsPage) return json(body, status);
    const state = body.state ?? (body.success ? 'sent' : 'failed');
    return Response.redirect(new URL(`/newsletter/?status=${state}`, request.url), 303);
  };

  try {
    const formData = await request.formData();
    const token = formData.get('token')?.toString();

    // --- step 2: the click on the confirmation page -------------------------
    if (token !== undefined) {
      if (!NEWSLETTER_SECRET) return reply({ success: false, state: 'failed' }, 500);
      const email = await verifyToken(token, NEWSLETTER_SECRET);
      if (!email) return reply({ success: false, state: 'expired' }, 400);
      await addContact(email);
      return reply({ success: true, state: 'done' });
    }

    // --- step 1: the signup under a post -------------------------------------
    // Honeypot: a bot filled in the hidden field. Pretend success and drop
    // it, before anything else, so the bot learns nothing.
    if (formData.get('honeypot')?.toString()) return reply({ success: true });

    // Trimmed and in lower case before the check: a pasted address often
    // carries a space.
    const result = signupSchema.safeParse({ email: normalizeEmail(formData.get('email')?.toString() ?? '') });
    if (!result.success) {
      return reply({ success: false, errors: { email: [INVALID] } }, 400);
    }

    const { email } = result.data;
    if (!mailerConfigured() || !NEWSLETTER_SECRET) {
      if (import.meta.env.DEV) {
        // eslint-disable-next-line no-console
        console.log('[newsletter] SMTP_HOST or NEWSLETTER_SECRET not set — would have sent a confirmation to:', email);
        return reply({ success: true });
      }
      throw new Error('SMTP_HOST or NEWSLETTER_SECRET is not set');
    }

    const link = new URL(`/newsletter/?t=${await signToken(email, NEWSLETTER_SECRET)}`, site ?? request.url);
    await sendConfirmation(email, link.href);
    return reply({ success: true });
  } catch (error) {
    console.error('Newsletter error:', error);
    return reply({ success: false, errors: { form: [FAILED] } }, 500);
  }
};
