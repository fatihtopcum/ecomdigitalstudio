/**
 * The blog's search index (Pagefind), built after `astro build`.
 *
 * Where the pages are depends on the adapter: dist/client for Vercel,
 * Cloudflare and Node, dist itself for Netlify. Vercel then publishes
 * .vercel/output/static, not dist/client, so the index is also copied there:
 * an index made only in dist/client never went live, and the search field
 * stayed hidden.
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync } from 'node:fs';

const source = ['dist/client', 'dist'].find((dir) => existsSync(`${dir}/index.html`));
if (!source) throw new Error('[pagefind] No built pages found in dist/client or dist. Run astro build first.');

execFileSync('pagefind', ['--site', source, '--glob', 'blog/**/*.html'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

for (const target of ['.vercel/output/static']) {
  if (existsSync(target)) {
    cpSync(`${source}/pagefind`, `${target}/pagefind`, { recursive: true });
    // eslint-disable-next-line no-console -- build output, as pagefind's own
    console.log(`[pagefind] index copied to ${target}/pagefind`);
  }
}
