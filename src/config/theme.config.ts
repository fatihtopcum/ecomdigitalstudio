/**
 * Ecom Digital Studio: the site owner's texts, in one file.
 *
 * Everything a visitor reads that is about the studio is here: the homepage,
 * the About page, the contact page, the page intros, the sign-off and the
 * newsletter. Name, email, location and links are in site.config.ts.
 *
 * In the longer texts, `[text](url)` becomes a link and `**text**` bold
 * (see lib/rich.ts).
 */

/** The site's language (src/i18n/<code>.ts). English only. */
export const language = 'en';

/**
 * The brand colour, as a hex code. The site works out the lighter and darker
 * shades from it (src/lib/brand.ts) and checks their contrast.
 */
export const brandColor: string = '#10b981';

/** Dark by default, with a light-mode switch. */
export const darkOnly: boolean = false;

/** The /components showcase page: only in `pnpm dev`. */
export const showcase: boolean = false;

/** Homepage. */
export const home = {
  /** The page title in the browser tab and in search results. */
  title: 'Shopify Apps, SEO, GEO & Global E-commerce Studio',
  hero: {
    line1: 'Shopify apps and growth',
    line2: { before: 'for brands that', accent: 'sell', after: 'globally.' },
    intro:
      'Ecom Digital Studio builds Shopify apps, ranks stores in Google and AI search, runs performance ads and helps brands sell across borders — strategy and code from one team.',
  },
  /** The section the droplet lands in. */
  reel: {
    title: 'Apps, search and ads that move revenue.',
    blurb:
      'We ship the tools your store runs on and the growth work that brings buyers to it, from the first audit to the first international order.',
  },
  /** The card the droplet opens into; its words light up as you scroll. */
  statement: {
    label: 'What we believe',
    phrases: [
      { text: 'Growth comes from' },
      { text: 'products that work', accent: true },
      { text: 'and' },
      { text: 'being found everywhere', accent: true },
      { text: '— in Google, in AI answers and in every market you sell to.' },
    ],
    button: 'About the studio',
  },
  projects: {
    title: 'Apps & projects',
    blurb: 'Our Shopify apps and the growth projects we run for e-commerce brands.',
  },
  blog: {
    title: 'E-commerce insights',
    blurb: 'Notes on Shopify, SEO, GEO, ads and selling across borders.',
  },
};

/** The About page. */
export const about = {
  description:
    'About Ecom Digital Studio: a Shopify app, SEO, GEO, ads and global e-commerce studio founded by Fatih Topçu.',
  hero: {
    title: 'Ecom Digital Studio',
    intro:
      'We are a small e-commerce studio founded by Fatih Topçu. We build Shopify apps and full stores, and we run the SEO, GEO and ads work that makes them grow — for brands selling in their home market and far beyond it.',
    /** The facts in the strip at the foot of the hero, up to four. */
    facts: [
      { label: 'Focus', value: 'Shopify & global e-commerce' },
      { label: 'Shopify apps', value: '4' },
      { label: 'Search', value: 'SEO + GEO (AI search)' },
      { label: 'Markets', value: 'Worldwide' },
    ],
    photoAlt: '',
  },
  /** How we work, step by step. */
  timeline: {
    label: 'How we work',
    title: 'From audit to growth',
    items: [
      {
        year: '01 Audit',
        text: 'We look at your store, your data and your markets: technical SEO, AI visibility, ad accounts, checkout and operations.',
      },
      {
        year: '02 Plan',
        text: 'A clear roadmap with priorities, owners and expected impact — no 80-page report nobody reads.',
      },
      {
        year: '03 Build',
        text: 'We ship the fixes, the content, the campaigns or the custom app, and we measure every change.',
      },
      {
        year: '04 Grow',
        text: 'Monthly iterations on what works, new markets when you are ready, and support when you need it.',
      },
    ],
  },
  craft: {
    title: 'Strategy and code,',
    accent: 'in one team',
    lead: 'We don’t just advise — we build.',
    text: 'The same team that plans your SEO, GEO and ad strategy also writes the Shopify app, the theme change or the integration that makes it happen. Nothing gets lost between a slide deck and a developer’s backlog.',
  },
  work: {
    label: 'Recent work',
    title: 'Apps & projects',
  },
  tools: {
    label: 'Tools',
    title: 'What we work with',
    text: 'Shopify, Shopify Functions and the Admin API, Google Search Console, Google Ads, Meta Ads and AI search platforms — built and automated with Claude Code.',
  },
};

/** The page intros. */
export const pages = {
  projects: {
    description:
      'Shopify apps and e-commerce growth projects by Ecom Digital Studio: apps, GEO (AI search) SEO and global e-commerce consulting.',
    blurb: 'Our Shopify apps and the SEO, GEO and e-commerce projects we run for brands.',
    /** Under "Client" for work without a client: our own products. */
    noClient: 'Ecom Digital Studio',
  },
  blog: {
    description: 'Notes on Shopify, SEO, GEO (AI search), paid ads and global e-commerce, by Ecom Digital Studio.',
    blurb: 'Practical notes on Shopify, SEO, GEO, ads and selling across borders.',
  },
  contact: {
    description:
      'Contact Ecom Digital Studio about Shopify apps, SEO, GEO, ads or global e-commerce consulting.',
    title: 'Let’s grow your store',
    accent: 'grow',
    blurb:
      'A question about one of our Shopify apps, an SEO or GEO audit, ad campaigns or selling in a new market? Send us a message and we’ll get back to you within one business day.',
  },
};

/** The sign-off above the footer on most pages. */
export const signOff = {
  title: ['Let’s grow', 'your store.'],
  text: 'Shopify apps, SEO, GEO, ads or global expansion — tell us where you want to go.',
  contactLabel: 'Book a free consultation',
  /** Shown only when site.config.ts has a WhatsApp link. */
  whatsappLabel: 'WhatsApp us',
};

/** The signup under every post. `show: false` removes it. */
export const newsletter = {
  // Off: the site is static (no server to keep a list). Turn on again
  // together with a mailing service's signup form.
  show: false,
  title: 'E-commerce insights by email',
  text: 'Get an email when we publish a new note on Shopify, SEO, GEO or global e-commerce.',
};

/** The line beside the copyright in the footer. */
export const footer = {
  tagline: 'Shopify apps · SEO & GEO · Ads · Global e-commerce',
  /** The playful credit line at the very end of the footer. */
  credit: 'Made with ♥ (and an alarming amount of Turkish tea) by F.Topcu in Ankara',
};
