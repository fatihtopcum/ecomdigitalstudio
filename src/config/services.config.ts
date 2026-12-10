/**
 * What I do
 *
 * The rows on the homepage (Services.astro), one open at a time: the
 * owner's services, or anything else in a few parts. A closed row shows its
 * number, title and first paragraph; the open row adds the icon, the tags,
 * the other paragraphs and the link. Set show to false to leave the section
 * off the homepage.
 */

export interface ServiceCard {
  num: string;
  /** The title, in one or two parts; the row shows them on one line. */
  title: [string] | [string, string];
  /** A Lucide icon (lucide.dev/icons), shown in the open row. */
  icon: string;
  tags: string[];
  /** One or more paragraphs. A paragraph may hold a link written as
   *  [text](url), Markdown style; everything else is plain text. */
  desc: string | string[];
  /** Optional: a link under the text, e.g. to a blog post on the subject. */
  link?: { href: string; label: string };
}

export const services = {
  // false leaves the section off the homepage.
  show: true,
  title: 'Services',
  blurb: 'Four ways we help e-commerce brands grow, from code to customers.',
  cards: [
    {
      num: '01',
      title: ['Shopify', 'Apps'],
      icon: 'blocks',
      tags: ['Public apps', 'Custom apps', 'Shopify Functions', 'Integrations'],
      desc: [
        'Shopify apps that solve real store problems: checkout rules, operations, automation and integrations with the systems you already use.',
        'We publish our own apps and build custom ones for merchants and agencies — from a single Shopify Function to a full embedded app with its own admin, billing and support. Every app is built for speed, follows Shopify’s app requirements and is maintained after launch.',
      ],
      link: { href: '/projects', label: 'See our apps' },
    },
    {
      num: '02',
      title: ['SEO &', 'GEO'],
      icon: 'sparkles',
      tags: ['Technical SEO', 'GEO / AI search', 'Structured data', 'Content'],
      desc: [
        'Get found in Google and in AI answers. SEO brings shoppers from search results; GEO (generative engine optimization) makes your brand the one ChatGPT, Perplexity, Gemini and Google AI Overviews recommend.',
        'We audit crawlability, product and collection pages, structured data and site speed, then build the content and entity signals that AI assistants cite. Progress is tracked in Search Console and in AI visibility reports.',
      ],
    },
    {
      num: '03',
      title: ['Performance', 'Ads'],
      icon: 'chart-no-axes-combined',
      tags: ['Google Ads', 'Shopping & PMax', 'Meta Ads', 'Tracking'],
      desc: [
        'Paid campaigns that are measured on profit, not clicks: Google Search, Shopping and Performance Max, Meta and other channels.',
        'We start with clean tracking — conversions, server-side events and product feeds — then build campaigns, test creatives and move budget to what returns the most. You get a plain-language report every month.',
      ],
    },
    {
      num: '04',
      title: ['Global', 'E-commerce'],
      icon: 'globe',
      tags: ['Consulting', 'Store builds', 'Cross-border', 'Marketplaces'],
      desc: [
        'Consulting for brands that want to sell in new markets: which countries first, which platform, how to price, ship, pay and get paid.',
        'We help with Shopify Markets, localisation, international SEO, cross-border logistics and B2B wholesale stores — and we can build the store end to end. We have taken brands from Türkiye to the US and beyond.',
      ],
      link: { href: '/contact', label: 'Book a consultation' },
    },
  ] as ServiceCard[],
};
