/**
 * Fill the {{...}} release placeholders from the published GitHub release.
 *
 *   npm run release:fill
 *
 * The tag comes from the version in package.json. Nothing is written unless the
 * release is public and every installer has a size and a SHA-256 digest.
 * Needs the GitHub CLI (`gh`).
 */

import { execFileSync } from 'node:child_process';
import { readFile, writeFile } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'AmirArshad/ava-nevis';

export const FILES = ['index.html', 'models.html', 'languages.html', 'setup.html', 'privacy.html', 'main.js', 'llms.txt', 'llms-full.txt', 'sitemap.xml',
  'compare/index.html', 'compare/otter.html', 'compare/granola.html', 'compare/fireflies.html',
  'compare/macwhisper.html', 'compare/fathom.html',
  'fa/index.html', 'fa/models.html', 'fa/languages.html', 'fa/setup.html', 'fa/privacy.html', 'fa/llms.txt',
  'fa/compare/index.html', 'fa/compare/otter.html', 'fa/compare/granola.html', 'fa/compare/fireflies.html',
  'fa/compare/macwhisper.html', 'fa/compare/fathom.html', 'tests/release.json'];
export const PLACEHOLDER = /\{\{([^{}]*)\}\}/g;
export const INSTALLERS = { exe: 'exe', dmg: 'dmg', appimage: 'AppImage', deb: 'deb', pkg: 'pkg.tar.zst' };

/* Placeholder values for a release API response. Throws on anything missing. */
export function releaseFacts(release, version) {
  const tag = `v${version}`;
  if (release.tag_name !== tag) throw new Error(`expected ${tag}, got ${release.tag_name}`);
  if (release.draft !== false || release.prerelease !== false) throw new Error(`${tag} is a draft or prerelease`);
  const published = new Date(release.published_at ?? NaN);
  if (Number.isNaN(published.getTime())) throw new Error(`${tag} has no published date`);
  const asset = name => {
    const found = release.assets?.find(item => item.name === name);
    const url = `https://github.com/${REPO}/releases/download/${tag}/${name}`;
    if (found?.state !== 'uploaded') throw new Error(`${name} is missing from ${tag}`);
    if (found.browser_download_url !== url) throw new Error(`${name} has an unexpected URL: ${found.browser_download_url}`);
    return found;
  };
  const facts = {
    'release.date': published.toISOString().slice(0, 10),
    'release.longdate': published.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  };
  for (const [key, extension] of Object.entries(INSTALLERS)) {
    const { name, size, digest } = asset(`AvaNevis-Setup-${version}.${extension}`);
    const sha = /^sha256:([0-9a-f]{64})$/.exec(digest)?.[1];
    if (!Number.isSafeInteger(size) || size <= 0) throw new Error(`${name} has no size`);
    if (!sha) throw new Error(`${name} has no SHA-256 digest. Hash the downloaded file instead`);
    facts[`${key}.bytes`] = String(size);
    facts[`${key}.size`] = `${Math.ceil(size / 1048576)} MiB`;
    facts[`${key}.sha256`] = sha;
  }
  asset('THIRD_PARTY_NOTICES.md');
  return facts;
}

export function fill(text, facts) {
  return text.replace(PLACEHOLDER, (match, key) => {
    if (!Object.hasOwn(facts, key)) throw new Error(`unknown placeholder ${match}`);
    return facts[key];
  });
}

async function main() {
  const { version } = JSON.parse(await readFile(join(ROOT, 'package.json'), 'utf8'));
  const release = JSON.parse(execFileSync('gh', ['api', `repos/${REPO}/releases/tags/v${version}`], { encoding: 'utf8' }));
  const facts = releaseFacts(release, version);
  const changed = [];
  for (const file of FILES) {
    const before = await readFile(join(ROOT, file), 'utf8');
    const after = fill(before, facts);
    if (after !== before) changed.push([file, after]);
  }
  if (!changed.length) throw new Error('no release placeholders found');
  for (const [file, text] of changed) await writeFile(join(ROOT, file), text);
  console.log(`Filled v${version} release facts in ${changed.map(([file]) => file).join(', ')}. Run npm test next.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(`Nothing was filled: ${error.message}`);
    process.exit(1);
  });
}
