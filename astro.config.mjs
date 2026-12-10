import { defineConfig, envField } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import react from '@astrojs/react';
import icon from 'astro-icon';
import tailwindcss from '@tailwindcss/vite';
import { readdirSync, readFileSync } from 'node:fs';
import { resolveDeployTarget } from './integrations/deploy-target.mjs';

// The host: Vercel, Netlify or Cloudflare when the build runs there, a Node
// server otherwise; DEPLOY_TARGET overrides it (integrations/deploy-target.mjs).
const target = await resolveDeployTarget();

// Projects still on a placeholder (no picture of their own yet) stay out of
// the sitemap, and their pages carry noindex ([...slug].astro), so search
// engines and AI assistants index only real projects.
const placeholderProjects = readdirSync('./src/content/work')
  .filter((file) => file.endsWith('.md') || file.endsWith('.mdx'))
  .filter((file) => !/^(pageHero|feature|cover):/m.test(readFileSync(`./src/content/work/${file}`, 'utf8')))
  .map((file) => `/projects/${file.replace(/\.mdx?$/, '')}/`);

export default defineConfig({
  site: process.env.SITE_URL || 'https://ecomdigitalstudio.com',

  // Old addresses keep working: the about page used to be the studio page,
  // and the projects used to live under /work.
  redirects: {
    '/studio': '/about',
    '/work': '/projects',
    '/work/[...slug]': '/projects/[...slug]',
  },

  // Static by default; only /api/contact and /api/newsletter opt out
  // (prerender = false). The adapter turns them into a function on the host
  // and leaves the rest as files.
  adapter: target.adapter,

  // Every page's CSS goes into the page itself (about 33 KiB, compressed far
  // smaller). Five separate stylesheets were blocking the first paint for
  // 450-600ms each on a phone; inline, the page can paint as soon as the
  // HTML arrives.
  build: {
    inlineStylesheets: 'always',
  },

  env: {
    schema: {
      SITE_URL: envField.string({ context: 'server', access: 'public', optional: true }),
      // Outgoing mail (contact form, newsletter confirmation) goes over SMTP
      // (src/lib/mailer.ts). Without SMTP_HOST, dev logs the message and
      // accepts it; production refuses it.
      SMTP_HOST: envField.string({ context: 'server', access: 'secret', optional: true }),
      SMTP_PORT: envField.number({ context: 'server', access: 'secret', optional: true, default: 587 }),
      // true = implicit TLS (port 465). Unset: true only for port 465.
      SMTP_SECURE: envField.boolean({ context: 'server', access: 'secret', optional: true }),
      SMTP_USER: envField.string({ context: 'server', access: 'secret', optional: true }),
      SMTP_PASS: envField.string({ context: 'server', access: 'secret', optional: true }),
      CONTACT_TO: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
        default: 'support@ecomdigitalstudio.com',
      }),
      // The sender: an address the SMTP account may send as.
      CONTACT_FROM: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
        default: 'Ecom Digital Studio <support@ecomdigitalstudio.com>',
      }),
      PUBLIC_GA_MEASUREMENT_ID: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
      }),
      PUBLIC_GTM_ID: envField.string({ context: 'client', access: 'public', optional: true }),
      CONTACT_FORM_ENDPOINT: envField.string({
        context: 'server',
        access: 'secret',
        optional: true,
      }),
      // The newsletter's confirmation links are signed with this secret (any
      // long random string). Confirmed addresses are appended to
      // NEWSLETTER_FILE (default data/subscribers.csv).
      NEWSLETTER_SECRET: envField.string({ context: 'server', access: 'secret', optional: true }),
      NEWSLETTER_FILE: envField.string({ context: 'server', access: 'secret', optional: true }),
      GOOGLE_SITE_VERIFICATION: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
      }),
      BING_SITE_VERIFICATION: envField.string({
        context: 'server',
        access: 'public',
        optional: true,
      }),
      PUBLIC_GOOGLE_MAPS_API_KEY: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
        default: '',
      }),
      PUBLIC_CONSENT_ENABLED: envField.boolean({
        context: 'client',
        access: 'public',
        optional: true,
        default: false,
      }),
      PUBLIC_PRIVACY_POLICY_URL: envField.string({
        context: 'client',
        access: 'public',
        optional: true,
        default: '',
      }),
    },
  },

  image: {
    layout: 'constrained',
  },

  // ClientRouter swaps pages client-side; without prefetch every swap is a
  // cold fetch while the old page stays painted. Prefetch on hover by default,
  // for every internal link.
  prefetch: {
    prefetchAll: true,
    defaultStrategy: 'hover',
  },

  integrations: [
    react(),
    mdx(),
    sitemap({ filter: (page) => !placeholderProjects.some((path) => page.endsWith(path)) }),
    // Iconify sets, inlined as SVG at build time - only the icons actually
    // referenced end up in the output, and none of it ships JavaScript.
    // Lucide for UI glyphs; Font Awesome brands for real logos (LinkedIn,
    // GitHub), which Lucide only approximates; Font Awesome solid for the
    // handset in the nav.
    icon({
      include: {
        lucide: ['*'],
        'fa6-brands': ['linkedin-in', 'github', 'whatsapp'],
        // The arrows, envelope and pin in the menu; the chat bubble in the
        // sign-off's first button (WhatsApp, its second, is a brand mark).
        'fa6-solid': ['arrow-right-long', 'envelope', 'location-dot', 'comment'],
      },
    }),
  ],

  vite: {
    plugins: [tailwindcss()],
  },

  security: {
    checkOrigin: true,
  },

  markdown: {
    shikiConfig: {
      theme: 'github-dark',
      wrap: true,
    },
  },
});
