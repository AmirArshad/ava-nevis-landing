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
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SPONSORS_URL = 'https://github.com/sponsors/AmirArshad';
const SPONSORS_LABEL = 'Support AvaNevis';
const NAV_LABEL = 'Sponsor';

const ALL_PAGES = [
  'index.html',
  'privacy.html',
  '404.html',
  'compare/index.html',
  'compare/otter.html',
  'compare/granola.html',
  'compare/fireflies.html',
  'compare/macwhisper.html',
  'compare/fathom.html'
];

const SLOTS = {
  nav: {
    marker: '<!-- sponsors:nav -->',
    active: `<a class="nav-sponsor" href="${SPONSORS_URL}" target="_blank" rel="noopener">${NAV_LABEL}</a>`
  },
  mobileNav: {
    marker: '<!-- sponsors:mobile-nav -->',
    active: `<a href="${SPONSORS_URL}" target="_blank" rel="noopener">${SPONSORS_LABEL}</a>`
  },
  openSource: {
    marker: '<!-- sponsors:open-source -->',
    active: `<p class="os-sponsors">Sponsorship is optional. <a class="text-link" href="${SPONSORS_URL}" target="_blank" rel="noopener">${SPONSORS_LABEL}</a> on GitHub Sponsors.</p>`
  },
  footer: {
    marker: '<!-- sponsors:footer -->',
    active: `<a class="text-link" href="${SPONSORS_URL}" target="_blank" rel="noopener">${SPONSORS_LABEL}</a>`
  }
};

const mode = process.argv[2];
if (mode !== 'enable' && mode !== 'disable') {
  console.error('Usage: node scripts/toggle-sponsors.mjs <enable|disable>');
  process.exit(1);
}

const enable = mode === 'enable';

for (const rel of ALL_PAGES) {
  const fullPath = join(ROOT, rel);
  let html = await readFile(fullPath, 'utf8');
  const expectedSlots = rel === 'index.html'
    ? ['nav', 'mobileNav', 'openSource', 'footer']
    : ['nav', 'mobileNav', 'footer'];

  for (const key of expectedSlots) {
    const { marker, active } = SLOTS[key];
    const from = enable ? marker : active;
    const to = enable ? active : marker;
    if (html.includes(from)) {
      html = html.replace(from, to);
    } else if (!html.includes(to)) {
      throw new Error(`${rel}: missing expected ${key} slot (${from})`);
    }
  }
  await writeFile(fullPath, html, 'utf8');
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

console.log(`GitHub Sponsors ${enable ? 'enabled' : 'disabled'} across ${ALL_PAGES.length} pages.`);
