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

import { readFile, writeFile, mkdir, unlink } from 'node:fs/promises';
import { execFileSync } from 'node:child_process';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGUAGES, fileOf } from './site.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SPONSORS_URL = 'https://github.com/sponsors/AmirArshad';
const linkOf = (style, words) => `<a${style} href="${SPONSORS_URL}" target="_blank" rel="noopener">${words}</a>`;

/* The links outside the parts that build-pages.mjs writes. It takes its own from .github/FUNDING.yml. */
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

for (const [rel, slot, style, words] of LINKS) {
  const path = join(ROOT, rel);
  const html = await readFile(path, 'utf8');
  const marker = `<!-- sponsors:${slot} -->`;
  const link = linkOf(style, words);
  const [from, to] = enable ? [marker, link] : [link, marker];
  if (html.includes(from)) await writeFile(path, html.replace(from, to), 'utf8');
  else if (!html.includes(to)) throw new Error(`${rel}: missing expected ${slot} slot (${from})`);
}

const fundingPath = join(ROOT, '.github/FUNDING.yml');
if (enable) {
  await mkdir(dirname(fundingPath), { recursive: true });
  await writeFile(fundingPath, 'github: [AmirArshad]\n', 'utf8');
} else {
  try {
    await unlink(fundingPath);
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

execFileSync(process.execPath, [join(ROOT, 'scripts/build-pages.mjs')], { stdio: 'inherit' });
console.log(`GitHub Sponsors ${enable ? 'enabled' : 'disabled'} on every page.`);
