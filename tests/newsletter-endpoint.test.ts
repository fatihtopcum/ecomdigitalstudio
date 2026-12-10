import { beforeEach, describe, expect, it, vi } from 'vitest';
import { signToken } from '@/lib/newsletter';

// The endpoint with SMTP and a secret set. The mailer and the list file are
// stand-ins: every email and every addition is recorded.
vi.mock('astro:env/server', async (importOriginal) => ({
  ...(await importOriginal<Record<string, unknown>>()),
  NEWSLETTER_SECRET: 'test-secret',
  CONTACT_TO: 'studio@example.com',
  CONTACT_FROM: 'Studio <hello@example.com>',
}));

type Sent = { to: string | string[]; subject: string; text: string };
const sent: Sent[] = [];
const added: string[] = [];
let mailFails = false;
let alreadyListed = false;

vi.mock('@/lib/mailer', () => ({
  mailerConfigured: () => true,
  escapeHtml: (s: string) => s,
  sendMail: async (mail: Sent) => {
    if (mailFails) throw new Error('SMTP refused');
    sent.push(mail);
  },
}));

vi.mock('@/lib/subscribers', () => ({
  addSubscriber: async (email: string) => {
    if (alreadyListed) return false;
    added.push(email);
    return true;
  },
}));

const { POST } = await import('@/pages/api/newsletter');

beforeEach(() => {
  sent.length = 0;
  added.length = 0;
  mailFails = false;
  alreadyListed = false;
});

const site = new URL('https://site.example.com');
const post = async (fields: Record<string, string>, accept = '*/*') => {
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) body.set(k, v);
  const request = new Request('https://site.example.com/api/newsletter', { method: 'POST', body, headers: { accept } });
  // The handler only reads `request` and `site` from the context.
  return POST({ request, site } as Parameters<typeof POST>[0]);
};

describe('newsletter signup', () => {
  it('mails a link to confirm, and stores nothing yet', async () => {
    const response = await post({ email: ' Reader@Example.com ', honeypot: '' });
    expect(await response.json()).toEqual({ success: true });
    expect(sent).toHaveLength(1);
    expect(sent[0].to).toBe('reader@example.com');
    expect(sent[0].text).toMatch(/https:\/\/site\.example\.com\/newsletter\/\?t=[\w-]+\.[\w-]+/);
    expect(added).toHaveLength(0);
  });

  it('drops a bot that filled in the hidden field, without a word', async () => {
    const response = await post({ email: 'bot@example.com', honeypot: 'spam' });
    expect(await response.json()).toEqual({ success: true });
    expect(sent).toHaveLength(0);
  });

  it('refuses an address that is not one', async () => {
    const response = await post({ email: 'not-an-address', honeypot: '' });
    expect(response.status).toBe(400);
    expect(sent).toHaveLength(0);
  });

  it('says so when the SMTP server refuses the email', async () => {
    mailFails = true;
    const response = await post({ email: 'reader@example.com', honeypot: '' });
    expect(response.status).toBe(500);
    expect((await response.json()).success).toBe(false);
  });
});

describe('newsletter confirmation', () => {
  it('adds a confirmed address to the list and tells the studio', async () => {
    const token = await signToken('reader@example.com', 'test-secret');
    const response = await post({ token });
    expect(await response.json()).toEqual({ success: true, state: 'done' });
    expect(added).toEqual(['reader@example.com']);
    expect(sent.map((m) => m.to)).toEqual(['studio@example.com']);
  });

  it('confirms an address already on the list without a second note', async () => {
    alreadyListed = true;
    const token = await signToken('reader@example.com', 'test-secret');
    const response = await post({ token });
    expect(await response.json()).toEqual({ success: true, state: 'done' });
    expect(sent).toHaveLength(0);
  });

  it('refuses a link that was tampered with, or signed with another key', async () => {
    const other = await signToken('reader@example.com', 'another key');
    for (const token of [other, 'abc.def', '']) {
      const response = await post({ token });
      expect(await response.json()).toEqual({ success: false, state: 'expired' });
    }
    expect(added).toHaveLength(0);
  });

  it('sends a form without JavaScript on to the page that says how it went', async () => {
    const token = await signToken('reader@example.com', 'test-secret');
    const response = await post({ token }, 'text/html,application/xhtml+xml');
    expect(response.status).toBe(303);
    expect(response.headers.get('location')).toBe('https://site.example.com/newsletter/?status=done');
  });
});
