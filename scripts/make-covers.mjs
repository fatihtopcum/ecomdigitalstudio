// Generates the brand cover pictures for the work collection (apps and
// projects) until real screenshots exist. Run: node scripts/make-covers.mjs
// Each entry gets src/assets/work/<slug>/{laptop-card,laptop-hero,laptop-hero-mobile}.webp
// Only some: node scripts/make-covers.mjs squareright
import sharp from 'sharp';
import { mkdirSync, readFileSync } from 'node:fs';

const lucide = JSON.parse(readFileSync('node_modules/@iconify-json/lucide/icons.json', 'utf8'));

const covers = [
  // SquareRight's own logo (an L of five tiles) in its own orange.
  { slug: 'squareright', mark: 'squareright', hue: '#ff6b2c', word: 'm²' },
  { slug: 'shopify-app-2', icon: 'truck', hue: '#14b8a6', word: 'APP 02' },
  { slug: 'shopify-app-3', icon: 'receipt', hue: '#22c55e', word: 'APP 03' },
  { slug: 'shopify-app-4', icon: 'bot', hue: '#06b6d4', word: 'APP 04' },
  { slug: 'geo-ai-search-visibility', icon: 'sparkles', hue: '#84cc16', word: 'GEO' },
  { slug: 'global-ecommerce-consulting', icon: 'globe', hue: '#0ea5e9', word: 'GLOBAL' },
];

const sizes = {
  'laptop-card': [2400, 1040],
  'laptop-hero': [2400, 1500],
  'laptop-hero-mobile': [1200, 940],
};

// SquareRight's L of tiles, in a 24×24 box like the Lucide icons.
const squareRight = (hue) =>
  [[2, 2], [2, 9], [9, 16], [16, 16]]
    .map(([x, y]) => `<rect x="${x}" y="${y}" width="6" height="6" fill="#f4f1ea"/>`)
    .join('') + `<rect x="2" y="16" width="6" height="6" fill="${hue}"/>`;

function svg({ icon, mark, hue, word }, w, h) {
  const body = mark === 'squareright' ? squareRight(hue) : lucide.icons[icon].body.replaceAll('currentColor', hue);
  const s = Math.min(w, h);
  const iconSize = s * 0.42;
  const cx = w * 0.68;
  const cy = h * 0.46;
  const grid = Math.round(s / 12);
  let lines = '';
  for (let x = 0; x <= w; x += grid) lines += `<line x1="${x}" y1="0" x2="${x}" y2="${h}"/>`;
  for (let y = 0; y <= h; y += grid) lines += `<line x1="0" y1="${y}" x2="${w}" y2="${y}"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
  <defs>
    <radialGradient id="g" cx="${cx / w}" cy="${cy / h}" r="0.7">
      <stop offset="0" stop-color="${hue}" stop-opacity="0.55"/>
      <stop offset="0.45" stop-color="${hue}" stop-opacity="0.12"/>
      <stop offset="1" stop-color="#05080c" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0.55" stop-color="#05080c" stop-opacity="0"/>
      <stop offset="1" stop-color="#05080c" stop-opacity="0.85"/>
    </linearGradient>
  </defs>
  <rect width="${w}" height="${h}" fill="#070b10"/>
  <g stroke="#ffffff" stroke-opacity="0.05" stroke-width="2">${lines}</g>
  <rect width="${w}" height="${h}" fill="url(#g)"/>
  <circle cx="${cx}" cy="${cy}" r="${iconSize * 0.95}" fill="none" stroke="${hue}" stroke-opacity="0.35" stroke-width="3"/>
  <circle cx="${cx}" cy="${cy}" r="${iconSize * 1.35}" fill="none" stroke="${hue}" stroke-opacity="0.15" stroke-width="2" stroke-dasharray="12 18"/>
  <rect x="${cx - iconSize * 0.75}" y="${cy - iconSize * 0.75}" width="${iconSize * 1.5}" height="${iconSize * 1.5}" rx="${iconSize * 0.3}" fill="#0b1218" stroke="${hue}" stroke-opacity="0.6" stroke-width="3"/>
  <svg x="${cx - iconSize / 2}" y="${cy - iconSize / 2}" width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24">${body}</svg>
  <text x="${w * 0.07}" y="${h * 0.2}" fill="#ffffff" fill-opacity="0.07" font-family="Segoe UI, Arial, sans-serif" font-weight="800" font-size="${s * 0.22}">${word}</text>
  <rect width="${w}" height="${h}" fill="url(#fade)"/>
</svg>`;
}

const only = process.argv.slice(2);
for (const c of covers.filter((c) => !only.length || only.includes(c.slug))) {
  const dir = `src/assets/work/${c.slug}`;
  mkdirSync(dir, { recursive: true });
  for (const [name, [w, h]] of Object.entries(sizes)) {
    await sharp(Buffer.from(svg(c, w, h))).webp({ quality: 82 }).toFile(`${dir}/${name}.webp`);
  }
  process.stdout.write(`cover ${c.slug}\n`);
}
