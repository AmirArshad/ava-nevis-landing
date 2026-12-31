/**
 * Toggle GitHub Sponsors placements across the AvaNevis landing page.
 *
 * Usage:
 *   npm run sponsors:enable
 *   npm run sponsors:disable
 *
 * Keep disabled until https://github.com/sponsors/AmirArshad is publicly live
 * while signed out.
 */

import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildAll } from './build-pages.mjs';
import { LANGUAGES, fileOf } from './site.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SPONSORS_URL = 'https://github.com/sponsors/AmirArshad';
const linkOf = (style, words) => `<a${style} href="${SPONSORS_URL}" target="_blank" rel="noopener">${words}</a>`;

/* The links outside the parts that build-pages.mjs writes. It takes its own from .github/FUNDING.yml and keeps NO_SPONSORS pages free of them. */
const LINKS = [
  ...Object.keys(LANGUAGES).map(language => [fileOf(language, 'index.html'), 'open-source', ' class="text-link os-sponsor-link"', LANGUAGES[language].support]),
  ['404.html', 'nav', ' class="nav-sponsor"', LANGUAGES.en.sponsor],
  ['404.html', 'mobile-nav', '', LANGUAGES.en.support],
  ['404.html', 'footer', ' class="text-link"', LANGUAGES.en.support]
];

const mode = process.argv[2];
if (mode !== 'enable' && mode !== 'disable') {
  console.error('Usage: node scripts/toggle-sponsors.mjs <enable|disable>');
  process.exit(1);
}

const enable = mode === 'enable';

/* Work everything out first: nothing is written when a slot is missing. */
const edits = new Map();
for (const [rel, slot, style, words] of LINKS) {
  const html = edits.get(rel) ?? await readFile(join(ROOT, rel), 'utf8');
  const marker = `<!-- sponsors:${slot} -->`;
  const link = linkOf(style, words);
  const [from, to] = enable ? [marker, link] : [link, marker];
  if (!html.includes(from) && !html.includes(to)) throw new Error(`${rel}: missing expected ${slot} slot (${from}). Nothing was changed`);
  edits.set(rel, html.replace(from, to));
}
for (const { file, after } of await buildAll(ROOT, { edits, sponsors: enable })) edits.set(file, after);

for (const [rel, text] of edits) await writeFile(join(ROOT, rel), text, 'utf8');
const fundingPath = join(ROOT, '.github/FUNDING.yml');
if (enable) {
  await mkdir(dirname(fundingPath), { recursive: true });
  await writeFile(fundingPath, 'github: [AmirArshad]\n', 'utf8');
} else {
  await rm(fundingPath, { force: true });
}
console.log(`GitHub Sponsors ${enable ? 'enabled' : 'disabled'} on every page.`);
