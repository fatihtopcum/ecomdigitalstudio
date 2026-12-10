/**
 * The newsletter list, kept on the server as a CSV file: one confirmed
 * address per line, with the date it was confirmed. Only addresses whose
 * owner clicked the confirmation link get here (double opt-in).
 *
 * The file is NEWSLETTER_FILE (default data/subscribers.csv, relative to
 * the folder the server is started in). Export it into any mailing tool.
 */
import { appendFile, mkdir, readFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { NEWSLETTER_FILE } from 'astro:env/server';

const file = () => resolve(NEWSLETTER_FILE || 'data/subscribers.csv');

/** Adds the address; false when it was already on the list. */
export async function addSubscriber(email: string, now = new Date()): Promise<boolean> {
  const path = file();
  const existing = await readFile(path, 'utf8').catch(() => '');
  const listed = existing.split(/\r?\n/).some((line) => line.split(',')[0] === email);
  if (listed) return false;
  await mkdir(dirname(path), { recursive: true });
  const header = existing ? '' : 'email,confirmed_at\n';
  await appendFile(path, `${header}${email},${now.toISOString()}\n`, 'utf8');
  return true;
}
