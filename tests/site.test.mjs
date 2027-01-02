/**
 * Site checks for the AvaNevis landing page.
 *
 * Run with: npm test
 *
 * Covers: files exist, internal links resolve, assets are valid images,
 * meta tags, the 15 section ids and the animation slots, download links
 * and SHA-256 values, copy rules (no em dashes, no banned words, no
 * placeholder text), design tokens and breakpoints, main.js syntax,
 * SEO (titles, descriptions, canonicals, social cards, structured data,
 * robots.txt, sitemap.xml, llms.txt) and the repo audit (no private info,
 * no assistant or company references).
 *
 * The responsive layout check lives in scripts/check-responsive.mjs and
 * runs in CI with a real browser.
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile, stat, readdir } from 'node:fs/promises';
import { join, dirname, resolve, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { LANGUAGES, NO_SPONSORS, PAGES, TRANSLATIONS, fileOf, pathOf } from '../scripts/site.mjs';
import { buildAll } from '../scripts/build-pages.mjs';
import { FILES, INSTALLERS, PLACEHOLDER, fill, releaseFacts } from '../scripts/fill-release.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');

async function read(rel) {
  return readFile(join(ROOT, rel), 'utf8');
}

async function exists(rel) {
  try {
    await stat(join(ROOT, rel));
    return true;
  } catch {
    return false;
  }
}

/* PNG width and height from the IHDR chunk, no dependencies. */
function pngSize(buffer) {
  assert.deepEqual(
    [...buffer.subarray(0, 8)],
    [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a],
    'PNG signature'
  );
  assert.equal(buffer.toString('ascii', 12, 16), 'IHDR', 'IHDR chunk');
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20)
  };
}

const COMPARISONS = {
  'compare/index.html': 'Compare AvaNevis with other transcription tools',
  'compare/otter.html': 'AvaNevis vs Otter.ai',
  'compare/granola.html': 'AvaNevis vs Granola',
  'compare/fireflies.html': 'AvaNevis vs Fireflies.ai',
  'compare/macwhisper.html': 'AvaNevis vs MacWhisper',
  'compare/fathom.html': 'AvaNevis vs Fathom'
};
const COMPARE_FILES = Object.keys(COMPARISONS);
const HTML_FILES = ['index.html', 'models.html', 'languages.html', 'setup.html', 'privacy.html', 'support.html', '404.html', ...COMPARE_FILES];
const SITE_FILES = [...HTML_FILES, 'styles.css', 'main.js', 'lang.js'];
/* Published date and installer facts, written by scripts/fill-release.mjs. */
const RELEASE = JSON.parse(await read('tests/release.json'));

test('site files exist', async () => {
  for (const file of [...SITE_FILES, 'README.md', '.gitignore']) {
    assert.ok(await exists(file), `${file} exists`);
  }
});

test('required assets exist and are valid images', async () => {
  const pngs = {
    'assets/logo-1024.png': { width: 1024, height: 1024 },
    'assets/logo-256.png': { width: 256, height: 256 },
    'assets/og-image.png': { width: 1200, height: 630 },
    'assets/hero-history-desktop.png': { width: 1328, height: 1096 },
    'assets/hero-history-mobile.png': { width: 1168, height: 1030 },
    'assets/record-panel-desktop.png': { width: 1328, height: 1096 },
    'assets/record-panel-mobile.png': { width: 1168, height: 1030 },
    'assets/summary-panel-desktop.png': { width: 1328, height: 1096 },
    'assets/summary-panel-mobile.png': { width: 1168, height: 1030 },
    'assets/chat-hero-desktop.png': { width: 1328, height: 1096 },
    'assets/chat-hero-mobile.png': { width: 1168, height: 1030 }
  };
  /* Translated pages show the same views with a recording in their language. */
  for (const [rel, size] of Object.entries(pngs)) {
    if (!rel.includes('logo')) for (const language of TRANSLATIONS) pngs[rel.replace('assets/', `assets/${language}/`)] = size;
  }
  for (const [rel, expected] of Object.entries(pngs)) {
    const buffer = await readFile(join(ROOT, rel));
    const size = pngSize(buffer);
    assert.deepEqual(size, expected, `${rel} is ${expected.width}x${expected.height}`);
  }
  for (const rel of ['assets/icon-16.png', 'assets/icon-24.png', 'assets/icon-32.png', 'assets/icon-48.png',
    'assets/icon-64.png', 'assets/icon-128.png', 'assets/icon-192.png', 'assets/icon-256.png',
    'assets/icon-512.png', 'assets/icon-1024.png']) {
    const buffer = await readFile(join(ROOT, rel));
    pngSize(buffer);
  }
  for (const rel of ['assets/logo-hasht.svg', 'assets/logo-hasht-compact.svg', 'assets/logo-hasht-template.svg']) {
    const svg = await read(rel);
    assert.match(svg, /^<svg\b[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, `${rel} is valid SVG`);
  }
  const manifest = JSON.parse(await read('manifest.webmanifest'));
  assert.equal(manifest.name, 'AvaNevis', 'manifest name');
  assert.ok(Array.isArray(manifest.icons) && manifest.icons.length >= 2, 'manifest icons present');
  for (const icon of manifest.icons) {
    const rel = icon.src.replace(/^\/+/, '');
    assert.ok(await exists(rel), `manifest icon exists: ${icon.src}`);
    if (icon.type === 'image/png' && /^\d+x\d+$/.test(icon.sizes)) {
      const [width, height] = icon.sizes.split('x').map(Number);
      assert.deepEqual(pngSize(await readFile(join(ROOT, rel))), { width, height }, `manifest icon size: ${icon.src}`);
    }
  }
  const ico = await readFile(join(ROOT, 'assets/favicon.ico'));
  assert.deepEqual([...ico.subarray(0, 4)], [0x00, 0x00, 0x01, 0x00], 'favicon.ico header');
});

test('self-hosted fonts exist and are valid woff2 files', async () => {
  for (const rel of ['assets/fonts/fraunces-var.woff2',
    'assets/fonts/instrument-sans-var.woff2',
    'assets/fonts/plex-mono-400.woff2',
    'assets/fonts/plex-mono-500.woff2']) {
    const buffer = await readFile(join(ROOT, rel));
    assert.equal(buffer.toString('ascii', 0, 4), 'wOF2', `${rel} is a woff2 file`);
    assert.ok(buffer.length > 10000, `${rel} is not empty`);
  }
  const css = await read('styles.css');
  assert.ok(css.includes('assets/fonts/fraunces-var.woff2'), 'Fraunces is self-hosted');
  assert.ok(css.includes('assets/fonts/instrument-sans-var.woff2'), 'Instrument Sans is self-hosted');
  assert.ok(css.includes('assets/fonts/plex-mono-400.woff2'), 'IBM Plex Mono is self-hosted');
});

test('meta tags are present', async () => {
  const html = await read('index.html');
  assert.match(html, /<title>[^<]+<\/title>/, 'title present');
  assert.match(html, /<meta name="description" content="[^"]{40,}">/, 'description present');
  assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/, 'viewport present');
  assert.match(html, /<meta name="theme-color" content="#101214">/, 'theme colour present');
  assert.match(html, /<link rel="icon" href="assets\/favicon\.ico"/, 'favicon link present');
  assert.match(html, /<link rel="icon" href="assets\/logo-hasht-compact\.svg" type="image\/svg\+xml"/, 'compact SVG favicon link present');
  assert.match(html, /<link rel="manifest" href="manifest\.webmanifest"/, 'web manifest link present');
  assert.match(html, /<meta property="og:title"/, 'Open Graph title present');
  assert.match(html, /<html lang="en">/, 'language set');
});

test('all 16 sections and the animation slots exist', async () => {
  const html = await read('index.html');
  const sectionIds = [
    'top', 'hero', 'proof', 'how-it-works', 'record', 'transcribe',
    'speakers', 'summaries', 'find', 'chat', 'privacy', 'download',
    'open-source', 'faq', 'closing', 'footer'
  ];
  for (const id of sectionIds) {
    assert.ok(html.includes(`id="${id}"`), `section #${id} present`);
  }
  assert.ok(html.indexOf('id="hero"') < html.indexOf('id="privacy"') && html.indexOf('id="privacy"') < html.indexOf('id="proof"'), 'privacy follows the hero before proof');
  assert.ok(html.indexOf('id="summaries"') < html.indexOf('id="find"') && html.indexOf('id="find"') < html.indexOf('id="chat"') && html.indexOf('id="chat"') < html.indexOf('id="download"'), 'chat follows find before download');
  const animSlots = [
    'hero-animation', 'flow-animation', 'record-animation',
    'transcribe-animation', 'speakers-animation', 'summaries-animation',
    'find-animation'
  ];
  for (const id of animSlots) {
    assert.ok(html.includes(`id="${id}"`), `animation slot #${id} present`);
    const tag = html.match(new RegExp(`<[^>]*id="${id}"[^>]*>`))?.[0];
    assert.ok(tag && /data-anim=/.test(tag), `animation slot #${id} is marked`);
  }
  const heroSlot = html.match(/<div id="hero-animation"[^>]*>[\s\S]*?<\/figure>\s*<\/div>/)?.[0] || '';
  assert.ok(heroSlot.includes('Sample transcript from AvaNevis'), 'hero caption is present');
  assert.ok(heroSlot.includes('share a short summary before our next meeting.') && heroSlot.includes('Robin'), 'hero includes accessible transcript text');
  for (const capture of [
    'assets/hero-history-desktop.png', 'assets/hero-history-mobile.png',
    'assets/record-panel-desktop.png', 'assets/record-panel-mobile.png',
    'assets/summary-panel-desktop.png', 'assets/summary-panel-mobile.png',
    'assets/chat-hero-desktop.png', 'assets/chat-hero-mobile.png'
  ]) {
    assert.ok(heroSlot.includes(capture), `hero carousel includes ${capture}`);
  }
});

test('header navigation is in top-to-bottom page order without duplicate download link', async () => {
  for (const page of HTML_FILES) {
    const html = await read(page);
    const prefix = page === 'index.html' ? '' : '/';
    const expected = [`${prefix}#privacy`, `${prefix}#how-it-works`, `${prefix}#faq`, '/models.html', '/languages.html', '/setup.html'];
    const footer = html.match(/<footer[^>]*>([\s\S]*?)<\/footer>/)?.[1] || '';
    assert.ok(footer.includes('href="/compare/">Compare</a>'), `${page}: comparison link in footer`);
    assert.ok(footer.includes('href="/models.html">Models</a>'), `${page}: models link in footer`);
    assert.ok(footer.includes('href="/languages.html">Languages</a>'), `${page}: languages link in footer`);
    assert.ok(footer.includes('href="/setup.html">Setup</a>'), `${page}: setup link in footer`);
    const navLinks = html.match(/<nav class="nav-links"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
    const navHrefs = [...navLinks.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    assert.deepEqual(navHrefs, expected, `${page}: .nav-links order`);
    assert.ok(!navHrefs.some((h) => h.endsWith('#download')), `${page}: no duplicate #download in .nav-links`);

    const mobileMenu = html.match(/<nav class="mobile-menu"[^>]*>([\s\S]*?)<\/nav>/)?.[1] || '';
    const mobileHrefs = [...mobileMenu.matchAll(/href="([^"]+)"/g)].map((m) => m[1]);
    const expectedMobile = [...expected, 'https://github.com/AmirArshad/ava-nevis'];
    if (mobileHrefs.includes('https://github.com/sponsors/AmirArshad')) {
      expectedMobile.push('https://github.com/sponsors/AmirArshad');
    }
    assert.deepEqual(
      mobileHrefs,
      expectedMobile,
      `${page}: #mobile-menu order`
    );

    /* The language menu names every language, marks this one and stays on the same page. */
    if (page === '404.html') continue;
    for (const current of Object.keys(LANGUAGES)) {
      const file = fileOf(current, page);
      const others = Object.keys(LANGUAGES).filter((code) => code !== current).map((code) => [code, pathOf(code, page)]);
      const source = await read(file);
      const list = source.match(/<details class="nav-lang" id="site-language">[\s\S]*?<\/details>/)?.[0] || '';
      assert.deepEqual([...list.matchAll(/<a href="([^"]+)" hreflang="([\w-]+)" lang="\2"/g)].map((m) => [m[2], m[1]]), others, `${file}: language menu`);
      assert.ok(list.includes(`<span aria-current="page" lang="${current}">`), `${file}: current language`);
      const script = current === 'en' ? '<script src="/lang.js"></script>' : '<script src="/lang.js" defer></script>';
      assert.ok(source.includes(script) && source.indexOf(script) < source.indexOf('<main'), `${file}: lang.js before the page, not holding up a translated one`);
    }
  }
});

test('internal links and asset references resolve', async () => {
  for (const page of HTML_FILES) {
    const html = await read(page);
    const localPath = href => {
      const pathname = new URL(href, `https://avanevis.com/${page}`).pathname;
      return pathname.endsWith('/') ? `${pathname.slice(1)}index.html` : pathname.slice(1);
    };
    const ids = new Set([...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));

    for (const match of html.matchAll(/href="([^"]+)"/g)) {
      const href = match[1];
      if (href.startsWith('mailto:')) {
        assert.match(href, /^mailto:[^\s@]+@[^\s@]+\.[^\s@]+$/, `${page}: valid email link: ${href}`);
        continue;
      }
      if (/^(https?:)?\/\//.test(href)) {
        assert.ok(/^https:\/\//.test(href), `${page}: external link uses https: ${href}`);
        continue;
      }
      const [filePart, fragment] = href.split('#');
      const targetPage = localPath(filePart);
      assert.ok(await exists(targetPage), `${page}: link target exists: ${href}`);
      if (fragment) {
        const targetHtml = targetPage === page ? html : await read(targetPage);
        const targetIds = targetPage === page
          ? ids
          : new Set([...targetHtml.matchAll(/id="([^"]+)"/g)].map((m) => m[1]));
        assert.ok(targetIds.has(fragment), `${page}: anchor #${fragment} exists in ${targetPage}`);
      }
    }

    for (const match of html.matchAll(/src="([^"]+)"/g)) {
      const src = match[1];
      if (/^(https?:)?\/\//.test(src)) continue;
      assert.ok(await exists(localPath(src)), `${page}: asset exists: ${src}`);
    }
  }
});

test('release facts are filled in (if this fails, run npm run release:fill after publication)', async () => {
  const left = [];
  for (const file of new Set([...SITE_FILES, ...FILES])) {
    const text = await read(file);
    for (const [match] of [...text.matchAll(PLACEHOLDER), ...text.matchAll(/\{\{|\b(?:release|exe|dmg|appimage|deb|pkg)\.\w+\}/g)]) left.push(`${file}: ${match}`);
  }
  assert.deepEqual(left, [], 'DO NOT DEPLOY: unfilled release placeholders');
});

test('download links and SHA-256 values match the v0.5.7 release facts', async () => {
  const html = await read('index.html');
  const base = 'https://github.com/AmirArshad/ava-nevis/releases/download/v0.5.7/';
  const index = await read('llms.txt');
  const full = await read('llms-full.txt');
  const { installers } = RELEASE;
  assert.deepEqual(Object.keys(installers), Object.keys(INSTALLERS));
  const entries = html.split('<div class="ledger-asset">').slice(1);
  assert.equal(entries.length, Object.keys(installers).length);
  for (const [key, [bytes, sha]] of Object.entries(installers)) {
    const file = `AvaNevis-Setup-0.5.7.${INSTALLERS[key]}`;
    assert.match(bytes, /^[1-9]\d*$/, `byte count for ${file}`);
    assert.match(sha, /^[0-9a-f]{64}$/, `SHA-256 for ${file}`);
    const size = Math.ceil(bytes / 1048576) + ' MiB';
    const entry = entries.find(row => row.includes(`<code>${file}</code>`));
    assert.ok(entry?.includes(`href="${base}${file}"`), `download link for ${file}`);
    assert.ok(entry.includes(size), `size for ${file}`);
    assert.ok(entry.includes(`data-sha="${sha}"`) && entry.includes(`>${sha}<`), `digest for ${file}`);
    for (const text of [index, full]) {
      const line = text.split('\n').find(line => line.includes(base + file));
      assert.ok(line?.includes(size), `crawler size for ${file}`);
      if (text === full) assert.ok(line.includes(sha), `crawler digest for ${file}`);
    }
  }
});

test('release facts are refused when the release or an asset is incomplete', () => {
  const name = extension => `AvaNevis-Setup-9.9.9.${extension}`;
  const asset = name => ({
    name, state: 'uploaded', size: 1048577, digest: `sha256:${'a'.repeat(64)}`,
    browser_download_url: `https://github.com/AmirArshad/ava-nevis/releases/download/v9.9.9/${name}`
  });
  const release = change => {
    const value = {
      tag_name: 'v9.9.9', draft: false, prerelease: false, published_at: '2030-01-02T23:30:00Z',
      assets: [...Object.values(INSTALLERS).map(name), 'THIRD_PARTY_NOTICES.md'].map(asset)
    };
    change?.(value);
    return value;
  };
  const facts = releaseFacts(release(), '9.9.9');
  assert.equal(facts['release.date'], '2030-01-02');
  assert.equal(facts['release.longdate'], '2 January 2030');
  assert.equal(facts['exe.size'], '2 MiB');
  assert.equal(fill('{{exe.bytes}}', facts), '1048577');
  assert.throws(() => fill('{{exe.unknown}}', facts), /unknown placeholder/);
  for (const [change, message] of [
    [r => { r.tag_name = 'v9.9.8'; }, /expected v9\.9\.9/],
    [r => { r.draft = true; }, /draft or prerelease/],
    [r => { r.prerelease = true; }, /draft or prerelease/],
    [r => { r.published_at = null; }, /no published date/],
    [r => { r.assets.pop(); }, /THIRD_PARTY_NOTICES\.md is missing/],
    [r => { r.assets.shift(); }, /\.exe is missing/],
    [r => { r.assets[1].state = 'starter'; }, /\.dmg is missing/],
    [r => { r.assets[0].digest = null; }, /no SHA-256 digest/],
    [r => { r.assets[0].size = 0; }, /no size/],
    [r => { r.assets[0].browser_download_url = 'https://example.com/a.exe'; }, /unexpected URL/]
  ]) assert.throws(() => releaseFacts(release(change), '9.9.9'), message);
});

test('download choices have stable destinations and readable digests', async () => {
  const html = await read('index.html');
  for (const platform of ['windows', 'macos', 'linux']) {
    assert.ok(html.includes(`id="download-${platform}"`), `${platform} group anchor present`);
  }
  const ctas = [...html.matchAll(/<a\b[^>]*data-download-cta[^>]*>[\s\S]*?<\/a>/g)];
  assert.equal(ctas.length, 2, 'hero and closing download CTAs present');
  for (const [cta] of ctas) {
    assert.match(cta, /href="#download"/, 'CTA defaults to all downloads without JavaScript');
    assert.match(cta, /Choose a desktop download/, 'CTA describes its fallback destination');
  }
  for (const [, sha] of html.matchAll(/data-sha="([0-9a-f]{64})"/g)) {
    assert.ok(html.includes(`>${sha}<`), `complete SHA-256 is in readable markup: ${sha.slice(0, 12)}`);
  }
  assert.ok(!html.includes('id="flow-play"'), 'retired flow player absent');
});

test('copy rules: no em dashes, no banned words, no placeholder text', async () => {
  const banned = /\b(easy|simple|quick|very|just|really|simply|supercharge|elevate|seamless|unlock|revolutioni[sz]e|next-gen|all-in-one|effortless)\b/i;
  for (const file of [...HTML_FILES, 'main.js', 'llms.txt', 'llms-full.txt']) {
    const text = await read(file);
    assert.ok(!text.includes('\u2014'), `${file}: no em dashes`);
    assert.ok(!banned.test(text), `${file}: no banned words (easy, simple, quick, very, just, really, simply, supercharge, elevate, seamless, unlock, revolutionize, next-gen, all-in-one, effortless)`);
    assert.ok(!/lorem|TODO|FIXME/i.test(text), `${file}: no placeholder text`);
  }
  for (const file of ['README.md', 'styles.css']) {
    const text = await read(file);
    assert.ok(!text.includes('\u2014'), `${file}: no em dashes`);
  }
});

test('design tokens and breakpoints are in the stylesheet', async () => {
  const css = await read('styles.css');
  assert.ok(css.includes('--bg: #101214'), 'single background token');
  assert.ok(css.includes('--accent: #b8a8c9'), 'dusty lilac accent token');
  assert.ok(css.includes('--ink: #e7e9e6'), 'primary ink token');
  assert.ok(css.includes('--font-display: "Fraunces"'), 'Fraunces display face');
  assert.ok(css.includes('--font-body: "Instrument Sans"'), 'Instrument Sans body face');
  for (const breakpoint of ['768px', '1024px', '1440px']) {
    assert.ok(css.includes(`min-width: ${breakpoint}`), `breakpoint ${breakpoint} present`);
  }
  assert.ok(css.includes('prefers-reduced-motion'), 'reduced motion handled');
  assert.ok(!css.includes('100vw'), 'no 100vw widths (overflow risk)');
});

test('anti-slop: no gradients, blur, shadows or pill radii in the stylesheet', async () => {
  const css = await read('styles.css');
  assert.ok(!css.includes('radial-gradient'), 'no radial gradients (no ambient orbs)');
  assert.ok(!css.includes('linear-gradient'), 'no linear gradients');
  assert.ok(!css.includes('backdrop-filter'), 'no glass blur');
  assert.ok(!css.includes('blur('), 'no blur anywhere');
  assert.ok(!css.includes('999px'), 'no pill radii');
  assert.ok(!css.includes('drop-shadow'), 'no drop shadows');
  /* The only box-shadow is the focus ring. */
  assert.equal((css.match(/box-shadow/g) || []).length, 1, 'one box-shadow only, the focus ring');
  assert.ok(css.includes('--focus-ring: 0 0 0 3px rgba(184, 168, 201, 0.34)'), 'focus ring token defined');
  assert.ok(css.includes('box-shadow: var(--focus-ring)'), 'that box-shadow is the focus ring');
  assert.ok(!css.includes('--accent-glow'), 'no glow token');
  assert.ok(!css.includes('--accent-soft'), 'no soft-fill token');
  assert.ok(!css.includes('--text-quaternary'), 'no failing-contrast quaternary text');
});

test('every class main.js toggles has a matching selector in the stylesheet', async () => {
  const js = await read('main.js');
  const css = await read('styles.css');
  const toggled = new Set(
    [...js.matchAll(/classList\.(?:toggle|add|remove)\('([^']+)'/g)].map((m) => m[1])
  );
  /* 'js' is added to documentElement and matched by the html.js selector. */
  toggled.delete('js');
  assert.ok(toggled.size >= 1, `main.js toggles classes: ${[...toggled].join(', ')}`);
  for (const name of toggled) {
    assert.ok(
      new RegExp(`\\.${name}(?![\\w-])`).test(css),
      `styles.css has a .${name} selector for the class main.js toggles`
    );
  }
});

test('main.js parses and makes zero third-party requests', async () => {
  const js = await read('main.js');
  new vm.Script(js, { filename: 'main.js' });
  assert.ok(js.includes('data-download-cta'), 'download CTA enhancement present');
  assert.ok(!js.includes('flow-play'), 'retired flow player removed');
  assert.ok(js.includes('sha-copy'), 'SHA copy present');
  assert.ok(!js.includes('api.github.com'), 'no api.github.com fetch in main.js');
  assert.ok(!js.includes('data-stars'), 'no data-stars in main.js');
  for (const page of HTML_FILES) {
    const html = await read(page);
    assert.ok(!html.includes('data-stars'), `${page}: no data-stars`);
  }
});

test('content is visible without reveal scripts and motion can be reduced', async () => {
  const css = await read('styles.css');
  const html = await read('index.html');
  assert.ok(!/class="[^"]*\breveal\b/.test(html), 'homepage uses no reveal classes');
  assert.ok(css.includes('@media (prefers-reduced-motion: reduce)'), 'CSS respects reduced motion');
});

test('the privacy policy and support page, which the iPhone app links to, cover that app', async () => {
  const privacy = await read('privacy.html');
  for (const id of ['desktop', 'iphone', 'iphone-data', 'iphone-deletion', 'iphone-network', 'iphone-permissions', 'website', 'email', 'contact']) {
    assert.ok(privacy.includes(` id="${id}"`), `privacy.html has #${id}`);
  }
  const support = await read('support.html');
  assert.match(support.match(/<h2 id="contact">[\s\S]*?<h2/)[0], /href="mailto:support@avanevis\.com"/);
  for (const [, page, id] of (privacy + support).matchAll(/href="\/(privacy|support)\.html#([^"]+)"/g)) {
    assert.ok((page === 'privacy' ? privacy : support).includes(` id="${id}"`), `${page}.html has #${id}`);
  }
  for (const file of HTML_FILES) {
    assert.match(await read(file), /<footer[\s\S]*href="\/support\.html"/, `${file}: support link in the footer`);
  }
  /* Not released yet: no store link. */
  assert.doesNotMatch(privacy + support, /apps\.apple\.com/);
});

test('privacy and setup pages have shared nav wrapper and link back to the home page', async () => {
  const privacy = await read('privacy.html');
  assert.ok(privacy.includes('class="site-nav-inner"'), 'privacy.html uses site-nav-inner');
  assert.ok(privacy.includes('href="/"'), 'privacy.html links back to /');
  assert.ok(privacy.includes('href="/#download"'), 'privacy.html download link back to home');
  assert.ok(privacy.includes('no account system, no telemetry'), 'privacy claim present');

  const setup = await read('setup.html');
  assert.ok(setup.includes('class="site-nav-inner"'), 'setup.html uses site-nav-inner');
  assert.ok(setup.includes('href="/"'), 'setup.html links back to /');
  assert.ok(setup.includes('href="/#download"'), 'setup.html download link back to home');
  assert.ok(setup.includes('aria-current="page"'), 'setup.html marks Setup as current page');

  const models = await read('models.html');
  assert.ok(models.includes('class="site-nav-inner"'), 'models.html uses site-nav-inner');
  assert.ok(models.includes('href="/"'), 'models.html links back to /');
  assert.ok(models.includes('href="/#download"'), 'models.html download link back to home');
  assert.ok(models.includes('aria-current="page"'), 'models.html marks Models as current page');

  /* The app links to this address. */
  const rules = models.match(/<details[^>]*id="inkling-2-mini-rules">[\s\S]*?<\/details>/)?.[0] || '';
  assert.ok(rules.includes('href="https://thinkingmachines.ai/model-acceptable-use-policy/"'), 'models.html#inkling-2-mini-rules links to the original policy');

  const languages = await read('languages.html');
  assert.ok(languages.includes('class="site-nav-inner"'), 'languages.html uses site-nav-inner');
  assert.ok(languages.includes('href="/"'), 'languages.html links back to /');
  assert.ok(languages.includes('href="/#download"'), 'languages.html download link back to home');
  for (const id of ['transcription', 'your-languages', 'summaries', 'chat', 'accuracy']) {
    assert.ok(languages.includes(`id="${id}"`), `languages.html has #${id}`);
  }
});

test('SEO: titles, descriptions, canonicals and social cards', async () => {
  const pages = {
    'index.html': { url: 'https://avanevis.com/', title: 'Offline audio, video and meeting transcription | AvaNevis' },
    'models.html': { url: 'https://avanevis.com/models.html', title: 'TinyASR, Parakeet v3 and other local models | AvaNevis' },
    'languages.html': { url: 'https://avanevis.com/languages.html', title: 'Offline transcription in 70 languages | AvaNevis' },
    'setup.html': { url: 'https://avanevis.com/setup.html', title: 'AvaNevis setup and hardware requirements' },
    'privacy.html': { url: 'https://avanevis.com/privacy.html', title: 'Privacy Policy | AvaNevis' },
    'support.html': { url: 'https://avanevis.com/support.html', title: 'Support and contact | AvaNevis' }
  };
  for (const [page, title] of Object.entries(COMPARISONS)) {
    const url = page === 'compare/index.html' ? 'https://avanevis.com/compare/' : `https://avanevis.com/${page}`;
    pages[page] = { url, title };
  }
  for (const [page, expected] of Object.entries(pages)) {
    const html = await read(page);
    const title = html.match(/<title>([^<]+)<\/title>/)[1];
    assert.equal(html.match(/rel="canonical"/g)?.length, 1, page);
    for (const field of ['og:type', 'og:title', 'og:description', 'og:image:alt', 'twitter:title', 'twitter:description', 'twitter:image:alt']) {
      assert.match(html, new RegExp(`<meta (?:name|property)="${field}" content="[^"]+">`), `${page}: ${field}`);
    }
    assert.equal(title, expected.title, `${page}: title`);
    assert.ok(title.length <= 60, `${page}: title under 60 characters (${title.length})`);
    const description = html.match(/<meta name="description" content="([^"]+)">/)[1];
    assert.ok(description.length >= 120 && description.length <= 160, `${page}: description 120-160 characters (${description.length})`);
    assert.ok(html.includes(`<link rel="canonical" href="${expected.url}">`), `${page}: self-referential canonical`);
    assert.ok(html.includes('<meta name="robots" content="index, follow, max-image-preview:large">'), `${page}: robots meta allows indexing and large previews`);
    assert.ok(html.includes('<meta property="og:site_name" content="AvaNevis">'), `${page}: og:site_name`);
    assert.ok(html.includes('<meta property="og:locale" content="en_GB">'), `${page}: og:locale`);
    assert.ok(html.includes('<meta property="og:image" content="https://avanevis.com/assets/og-image.png">'), `${page}: absolute og:image`);
    assert.ok(html.includes('<meta property="og:image:width" content="1200">'), `${page}: og:image width`);
    assert.ok(html.includes('<meta property="og:image:height" content="630">'), `${page}: og:image height`);
    assert.ok(html.includes(`<meta property="og:url" content="${expected.url}">`), `${page}: og:url matches canonical`);
    assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'), `${page}: Twitter large card`);
    assert.ok(html.includes('<meta name="twitter:image" content="https://avanevis.com/assets/og-image.png">'), `${page}: Twitter image`);
    assert.ok(html.includes('<link rel="describedby" type="text/markdown" href="https://avanevis.com/llms.txt">'), `${page}: absolute llms.txt discoverability link`);
  }
});

test('comparison pages link to each other and describe the visible breadcrumb', async () => {
  const home = 'https://avanevis.com/';
  const hub = 'compare/index.html';
  const canonicalUrl = page => home + (page === hub ? 'compare/' : page);
  for (const [page, title] of Object.entries(COMPARISONS)) {
    const html = await read(page);
    const main = html.match(/<main[^>]*>([\s\S]*?)<\/main>/)[1];
    assert.ok(main.includes(`<h1>${title}</h1>`), page);
    assert.match(main, /<table[^>]*>[\s\S]*<th scope="row">/);
    assert.match(main, /href="\/#download">Download/);
    for (const target of COMPARE_FILES) {
      if (target !== page) {
        const expectedHref = target === hub ? '/compare/' : target.split('/')[1];
        assert.ok(main.includes(`href="${expectedHref}"`), `${page} links to ${target}`);
      }
    }
    for (const asset of ['assets/favicon.ico', 'assets/icon-32.png', 'assets/icon-256.png', 'styles.css', 'main.js']) {
      assert.ok(html.includes(`="../${asset}"`), `${page}: ${asset}`);
    }
    const graph = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1])['@graph'];
    const web = graph.find(node => node['@type'] === 'WebPage');
    const crumbs = graph.find(node => node['@type'] === 'BreadcrumbList');
    assert.equal(web.name, title);
    assert.equal(web.url, canonicalUrl(page));
    assert.equal(web.datePublished, '2026-12-13');
    assert.equal(web.dateModified, RELEASE.date);
    assert.deepEqual(web.isPartOf, { '@id': home + '#website' });
    assert.deepEqual(web.about, { '@id': home + '#app' });
    assert.equal(web.breadcrumb['@id'], crumbs['@id']);
    const trail = [['Home', home], ['Compare', home + 'compare/']];
    if (page !== hub) trail.push([title, home + page]);
    assert.deepEqual(crumbs.itemListElement, trail.map(([name, item], i) => ({
      '@type': 'ListItem', position: i + 1, name, item
    })));
    const visible = main.match(/<nav[^>]+aria-label="Breadcrumb">(.+?)<\/nav>/)[1].replace(/<[^>]+>/g, '');
    assert.equal(visible, trail.map(([name]) => name).join(' / '));
  }
});

test('SEO: structured data parses and matches the visible page', async () => {
  const html = await read('index.html');
  const htmlDecoded = html.replace(/&amp;/g, '&');
  const llmsFull = await read('llms-full.txt');
  const blocks = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1]));
  assert.equal(blocks.length, 1, 'one JSON-LD block on index.html');
  const graph = blocks[0]['@graph'];
  const byType = (type) => graph.find((node) => node['@type'] === type);
  const app = byType('SoftwareApplication');
  assert.equal(app.name, 'AvaNevis', 'app name');
  assert.equal(app.offers.price, '0', 'free offer');
  assert.equal(app.isAccessibleForFree, true, 'accessible for free');
  assert.ok(app.applicationSubCategory, 'application sub-category');
  assert.ok(app.featureList.length > 50, 'feature list present');
  assert.ok(app.screenshot.startsWith('https://avanevis.com/'), 'absolute screenshot URL');
  assert.equal(app.datePublished, '2026-12-02', 'datePublished present');
  assert.equal(app.dateModified, RELEASE.date, 'dateModified present');
  assert.equal(app.softwareVersion, '0.5.7');
  assert.equal(app.releaseNotes, 'https://github.com/AmirArshad/ava-nevis/releases/tag/v0.5.7', 'releaseNotes present');
  assert.equal(app.codeRepository, 'https://github.com/AmirArshad/ava-nevis', 'codeRepository present');
  const org = byType('Organization');
  assert.deepEqual(org.sameAs, ['https://github.com/AmirArshad/ava-nevis'], 'organisation sameAs GitHub');
  const faq = byType('FAQPage');
  assert.ok(faq.mainEntity.some((item) => item.name === 'What is Summaries & Chat?'), 'FAQ covers the local AI add-on');
  const faqSection = htmlDecoded.match(/<section[^>]*id="faq"[\s\S]*?<\/section>/)?.[0] || '';
  const visibleFaq = [...faqSection.matchAll(/<summary>([^<]+)<\/summary>\s*<p>([\s\S]*?)<\/p>/g)]
    .map(([, question, answer]) => [question, answer.replace(/<[^>]+>/g, '')]);
  assert.equal(visibleFaq.length, faq.mainEntity.length, 'visible FAQ count matches structured data');
  assert.deepEqual(faq.mainEntity.map((item) => [item.name, item.acceptedAnswer.text]), visibleFaq);
  const crawlerFaq = llmsFull.split('## Frequently asked questions\n\n')[1].split('\n\n## ')[0];
  assert.equal(crawlerFaq, visibleFaq.map((entry) => entry.join('\n')).join('\n\n'));

  const setup = await read('setup.html');
  const setupBlocks = [...setup.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1]));
  assert.equal(setupBlocks.length, 1, 'one JSON-LD block on setup.html');
  assert.equal(setupBlocks[0]['@type'], 'WebPage', 'setup page type');
  assert.equal(setupBlocks[0].url, 'https://avanevis.com/setup.html', 'setup canonical URL');
  assert.equal(setupBlocks[0].dateModified, RELEASE.date, 'setup dateModified matches release date');

  const models = await read('models.html');
  const modelsBlocks = [...models.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1]));
  assert.equal(modelsBlocks.length, 1, 'one JSON-LD block on models.html');
  assert.equal(modelsBlocks[0]['@type'], 'WebPage', 'models page type');
  assert.equal(modelsBlocks[0].url, 'https://avanevis.com/models.html', 'models canonical URL');
  assert.equal(modelsBlocks[0].dateModified, RELEASE.date, 'models dateModified matches release date');

  const languages = await read('languages.html');
  const languagesBlocks = [...languages.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1]));
  assert.equal(languagesBlocks.length, 1, 'one JSON-LD block on languages.html');
  assert.equal(languagesBlocks[0]['@type'], 'WebPage', 'languages page type');
  assert.equal(languagesBlocks[0].url, 'https://avanevis.com/languages.html', 'languages canonical URL');
  assert.equal(languagesBlocks[0].dateModified, RELEASE.date, 'languages dateModified matches release date');
  /* The language counts are the same wherever the site states them. */
  for (const [file, text] of [['index.html', htmlDecoded], ['languages.html', languages], ['llms-full.txt', llmsFull]]) {
    assert.ok(text.includes('70 languages') && /40 (summary )?languages/.test(text), `${file}: 70 transcription and 40 summary languages`);
    assert.ok(!/\b(39|52) languages|Parakeet v3 only/.test(text), `${file}: no stale language facts`);
  }

  const privacy = await read('privacy.html');
  const privacyBlocks = [...privacy.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1]));
  assert.equal(privacyBlocks.length, 1, 'one JSON-LD block on privacy.html');
  assert.equal(privacyBlocks[0]['@type'], 'WebPage', 'privacy page type');
  assert.equal(privacyBlocks[0].url, 'https://avanevis.com/privacy.html', 'privacy canonical URL');
  assert.equal(privacyBlocks[0].dateModified, RELEASE.date, 'privacy dateModified matches the visible last-updated date');
  assert.ok(privacy.includes(`Last updated: ${RELEASE.longDate}. Applies to AvaNevis v0.5.7 for Windows, macOS and Linux, and to the AvaNevis app for iPhone, version 1.0.`), 'visible last-updated date and both apps');

  const support = JSON.parse((await read('support.html')).match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  assert.equal(support['@type'], 'WebPage', 'support page type');
  assert.equal(support.url, 'https://avanevis.com/support.html', 'support canonical URL');
});

test('the language table, its structured data and the crawler file list the same 70 languages', async () => {
  const html = await read('languages.html');
  const full = (await read('llms-full.txt')).split('\n## Languages\n')[1].split('\n## ')[0];
  const rows = [...html.matchAll(/<tr id="([^"]+)"><th scope="row">(.+?)<\/th><td>(.+?)<\/td><td>(.+?)<\/td><\/tr>/g)].map(([, id, cell, model, speakers]) => ({
    id, model, speakers,
    name: cell.split(/ ?<(?:span|small)/)[0],
    own: [...cell.matchAll(/<span lang="[^"]+"(?: dir="rtl")?>([^<]+)<\/span>/g)].map(m => m[1]),
    weak: cell.includes('Expect more mistakes')
  }));
  assert.equal(rows.length, 70);
  assert.equal(new Set(rows.map(row => row.id)).size, 70);
  const count = model => rows.filter(row => row.model === model).length;
  assert.deepEqual([count('Parakeet v3'), count('TinyASR'), count('Qwen3-ASR')], [16, 51, 3]);
  assert.equal(rows.filter(row => row.weak).length, 8);
  for (const id of ['arabic', 'central-kurdish', 'hebrew', 'persian', 'urdu']) {
    assert.match(html, new RegExp(`<tr id="${id}">.*dir="rtl"`), `${id} reads right to left`);
  }
  const data = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]).mainEntity;
  assert.equal(data.numberOfItems, rows.length);
  assert.deepEqual(
    data.itemListElement.map(({ position, item }) => [position, item.name, item.url, item.alternateName.slice(0, -1)]),
    rows.map((row, i) => [i + 1, row.name, `https://avanevis.com/languages.html#${row.id}`, row.own])
  );
  for (const row of rows) {
    const line = full.split('\n').find(line => line.startsWith(`- ${row.name}`) && line.includes(`: ${row.model}`));
    assert.ok(line && row.own.every(own => line.includes(own)), `llms-full.txt: ${row.name}`);
    assert.equal(line.includes('expect more mistakes'), row.weak, `llms-full.txt: ${row.name} warning`);
  }
});

test('robots.txt allows search and AI crawlers and declares the sitemap', async () => {
  const robots = await read('robots.txt');
  assert.ok(robots.includes('Sitemap: https://avanevis.com/sitemap.xml'), 'sitemap declared');
  assert.ok(!robots.includes('Disallow: /'), 'nothing disallowed');
  for (const bot of ['*', 'Googlebot', 'Bingbot', 'DuckDuckBot', 'Applebot',
    'Meta-ExternalAgent', 'Meta-WebIndexer', 'Meta-ExternalFetcher', 'FacebookBot', 'facebookexternalhit',
    'GPTBot', 'OAI-SearchBot', 'ChatGPT-User', 'ClaudeBot', 'Claude-Web',
    'anthropic-ai', 'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'CCBot',
    'cohere-ai', 'Applebot-Extended']) {
    assert.ok(robots.includes(`User-agent: ${bot}\nAllow: /`), `crawler allowed: ${bot}`);
  }
});

test('sitemap.xml lists the canonical pages', async () => {
  const sitemap = await read('sitemap.xml');
  assert.ok(sitemap.includes('<loc>https://avanevis.com/</loc>'), 'home URL listed');
  assert.ok(sitemap.includes('<loc>https://avanevis.com/models.html</loc>'), 'models URL listed');
  assert.ok(sitemap.includes('<loc>https://avanevis.com/languages.html</loc>'), 'languages URL listed');
  assert.ok(sitemap.includes('<loc>https://avanevis.com/setup.html</loc>'), 'setup URL listed');
  assert.ok(sitemap.includes('<loc>https://avanevis.com/privacy.html</loc>'), 'privacy URL listed');
  assert.ok(sitemap.includes('<loc>https://avanevis.com/support.html</loc>'), 'support URL listed');
  for (const page of COMPARE_FILES) {
    const url = page === 'compare/index.html' ? 'https://avanevis.com/compare/' : `https://avanevis.com/${page}`;
    assert.ok(sitemap.includes(`<loc>${url}</loc>\n    <lastmod>${RELEASE.date}</lastmod>`), page);
  }
  /* The translated pages are checked in translations.test.mjs. */
  assert.deepEqual([...PAGES].sort(), HTML_FILES.filter((page) => page !== '404.html').sort(), 'page list in site.mjs');
  assert.equal(sitemap.split('<loc>').length - 1, Object.keys(LANGUAGES).length * PAGES.length);
  assert.ok(!/<loc>\//.test(sitemap), 'no relative URLs in the sitemap');
});

test('llms.txt and llms-full.txt are curated and clean', async () => {
  const llms = await read('llms.txt');
  assert.ok(llms.includes('https://avanevis.com/llms-full.txt'), 'llms.txt links to llms-full.txt');
  for (const file of ['llms.txt', 'llms-full.txt']) {
    const text = await read(file);
    assert.ok(text.includes('https://avanevis.com/models.html'), `${file}: links to models.html`);
    assert.ok(text.includes('https://avanevis.com/languages.html'), `${file}: links to languages.html`);
    assert.ok(text.includes('https://avanevis.com/setup.html'), `${file}: links to setup.html`);
    const comparisons = text.split('## Comparisons\n\n')[1].split('\n## ')[0];
    for (const page of COMPARE_FILES) {
      const url = page === 'compare/index.html' ? 'https://avanevis.com/compare/' : `https://avanevis.com/${page}`;
      assert.ok(comparisons.includes(`](${url})`), `${file}: ${page}`);
    }
    assert.ok(text.startsWith('# AvaNevis\n'), `${file}: H1 is the product name`);
    assert.ok(text.includes('> AvaNevis is a free, open-source audio recorder'), `${file}: blockquote summary`);
    for (const match of text.matchAll(/\]\(([^)]+)\)/g)) {
      const url = match[1];
      assert.ok(
        url.startsWith('https://avanevis.com/') || url.startsWith('https://github.com/AmirArshad/ava-nevis'),
        `${file}: absolute link: ${url}`
      );
    }
  }
});

test('repo audit: no private info and no assistant or company references', async (t) => {
  const forbidden = [
    /\bMuse\b/,
    /\bMeta\b/,
    /hotmail|gmail|yahoo\.com/,
    /facebook\.com|instagram\.com|whatsapp/
  ];
  /* More words that must not appear, one pattern a line. The list is private, so git
     ignores it and only a computer that has the file checks them. */
  if (await exists('tests/private-words.txt')) {
    const words = (await read('tests/private-words.txt')).split('\n').map(line => line.trim()).filter(Boolean);
    assert.ok(words.length > 0, 'tests/private-words.txt is empty');
    forbidden.push(...words.map(word => new RegExp(word)));
  } else {
    t.diagnostic('tests/private-words.txt is missing: private words were not checked');
  }
  const skipDirs = new Set(['.git', 'node_modules', 'tests', '.browser']);
  const skipExts = new Set(['.png', '.ico', '.woff2']);
  async function walk(dir) {
    for (const entry of await readdir(join(ROOT, dir), { withFileTypes: true })) {
      const rel = dir ? `${dir}/${entry.name}` : entry.name;
      if (entry.isDirectory()) {
        if (!skipDirs.has(entry.name)) await walk(rel);
      } else if (entry.isFile() && !skipExts.has(extname(entry.name))) {
        let text = await read(rel);
        if (rel === 'robots.txt') {
          text = text.replace(/^User-agent: Meta-(?:ExternalAgent|WebIndexer|ExternalFetcher)$/gm, '');
        }
        for (const pattern of forbidden) {
          assert.ok(!pattern.test(text), `${rel}: no ${pattern}`);
        }
      }
    }
  }
  await walk('');
  /* The landing page itself carries no personal name at all. */
  const index = await read('index.html');
  assert.ok(!/\bAmir\b/.test(index), 'index.html: no personal name in the page copy');
});

test('Project planning outputs have visible fallback headings and transcript links', async () => {
  const html = await read('index.html');
  const panels = [...html.matchAll(/<div class="output-panel" id="output-([a-z]+)">([\s\S]*?)<\/div>/g)];
  assert.deepEqual(panels.map(m => m[1]), ['transcript', 'speakers', 'summary', 'chat']);
  for (const [, , body] of panels) {
    assert.match(body, /<h3>.+<\/h3>/);
    assert.doesNotMatch(body, /\bhidden\b/);
  }
  assert.match(panels[1][2], /Speaker 2 → Alex[\s\S]*Speaker 1 → Robin/);
  // Times in an app summary are plain text. Only Chat citations are links.
  assert.equal((panels[2][2].match(/\d\d:\d\d/g) || []).length, 4);
  assert.doesNotMatch(panels[2][2], /href=/);
  assert.match(panels[3][2], /href="#turn-feedback">\[Project planning, 00:32\]/);
  assert.match(panels[0][2], /id="turn-feedback".*00:32.*Robin/);
});

test('0.5.7 describes local processing and the active model tiers', async () => {
  const html = await read('index.html');
  const setup = await read('setup.html');
  const models = await read('models.html');
  const table = models.match(/<h2 id="summary-models">[\s\S]*?<tbody>([\s\S]*?)<\/tbody>/)[1];
  assert.equal(new Set([...table.matchAll(/<th scope="row">.*?<code>(.*?)<\/code>/g)].map(m => m[1])).size, 7);
  assert.match(table, /Compact[\s\S]*Balanced[\s\S]*High-Capability.*qwen4-35b-a3b/);
  assert.ok(setup.includes('href="/models.html#summary-models"'), 'setup links to the model table');
  assert.ok(html.includes('href="/models.html#transcription-models"') && models.includes('666.7 MB'), 'the download section links to the model sizes');
  for (const file of ['index.html', 'setup.html', 'llms-full.txt', 'privacy.html']) {
    const text = await read(file);
    assert.doesNotMatch(text, /Pyannote|Tokens you provide|token-free|without a token|bonsai-2-27b-q2-0|Parakeet v2/i);
    for (const fact of ['Speakrs 0.8.1', 'Portable ZIP64 Export', 'Parakeet v3']) {
      assert.ok(text.includes(fact), file + ' includes ' + fact);
    }
  }
  for (const file of ['privacy.html', 'llms-full.txt']) {
    const text = await read(file);
    assert.ok(text.includes('spellcheck and background dictionary downloads'), file + ' includes spellcheck disclosure');
  }
  assert.match(html, /"featureList": ".*Parakeet v3.*25 European languages/);
  assert.match(html, /Developer ID signed and Apple notarized/);
  assert.doesNotMatch(html, /releases\/download\/v0\.4\.|\bWhisper\b|v0\.5\.0 preview/i);
  assert.match(setup, /Mute mic.*Mute desktop/);
  assert.match(setup, /Developer ID signed and Apple notarized/);
});

test('v0.5.7 setup and upgrade steps are on setup.html and in llms-full.txt', async () => {
  const html = await read('index.html');
  const setup = await read('setup.html');
  const full = await read('llms-full.txt');
  const plain = text => text.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&');
  assert.ok(html.includes('href="/setup.html#first-launch"'), 'index.html links to setup.html#first-launch');
  assert.ok(html.includes('href="/setup.html#upgrade"'), 'index.html links to setup.html#upgrade');
  for (const id of ['requirements', 'install', 'first-launch', 'transcription', 'speakers', 'models', 'history', 'upgrade', 'exports']) {
    assert.ok(setup.includes(`id="${id}"`), `setup.html has #${id}`);
  }
  for (const text of ['Record audio only', 'llama.cpp b13368', 'CUDA 13',
    '527.41', '525.60.13', '580.00', '580.65.06',
    'v0.5.1 upgrade notes', 'Update your models', 'Retranscribe']) {
    assert.ok(plain(setup).includes(text) && full.includes(text), text);
  }
  for (const stale of ['656 MB', 'transcribed a second time', 'Retry transcription']) {
    assert.ok(!plain(setup).includes(stale) && !full.includes(stale), `no stale ${stale}`);
  }
  assert.ok((await read('llms.txt')).includes('https://avanevis.com/setup.html#upgrade'));
});

test('GitHub Sponsors placements are either cleanly inactive or cleanly active', async () => {
  const sponsorsUrl = 'https://github.com/sponsors/AmirArshad';
  const allPages = HTML_FILES.filter(page => !NO_SPONSORS.has(page));
  const indexHtml = await read('index.html');
  const active = indexHtml.includes(sponsorsUrl);
  for (const language of TRANSLATIONS) {
    const html = await read(fileOf(language, 'index.html'));
    assert.equal(html.split(sponsorsUrl).length, indexHtml.split(sponsorsUrl).length, `${language}: as many sponsor links as in English`);
    assert.equal(html.split('<!-- sponsors:').length, indexHtml.split('<!-- sponsors:').length, `${language}: as many empty slots as in English`);
  }

  for (const page of allPages) {
    const html = await read(page);
    const expectedMarkers = page === 'index.html'
      ? ['<!-- sponsors:nav -->', '<!-- sponsors:mobile-nav -->', '<!-- sponsors:open-source -->', '<!-- sponsors:footer -->']
      : ['<!-- sponsors:nav -->', '<!-- sponsors:mobile-nav -->', '<!-- sponsors:footer -->'];
    const sponsorMatches = html.match(new RegExp(sponsorsUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'g')) || [];

    if (active) {
      for (const marker of expectedMarkers) {
        assert.ok(!html.includes(marker), `${page}: no leftover ${marker} when active`);
      }
      assert.equal(sponsorMatches.length, expectedMarkers.length, `${page}: exact sponsor link count when active`);
      assert.ok(html.includes(`class="nav-sponsor" href="${sponsorsUrl}" target="_blank" rel="noopener">Sponsor</a>`), `${page}: nav sponsor link`);
      assert.ok(html.includes(`href="${sponsorsUrl}" target="_blank" rel="noopener">Support AvaNevis</a>`), `${page}: canonical Support AvaNevis label`);
    } else {
      assert.equal(sponsorMatches.length, 0, `${page}: zero sponsor links while inactive`);
      for (const marker of expectedMarkers) {
        assert.ok(html.includes(marker), `${page}: marker present (${marker})`);
      }
    }
  }
});

test('sponsor links are hidden on privacy and support pages and kept on all other pages', async () => {
  const sponsorsUrl = 'https://github.com/sponsors/AmirArshad';
  const hidden = ['privacy.html', 'support.html', 'fa/privacy.html', 'fa/support.html'];
  assert.deepEqual(
    Object.keys(LANGUAGES).flatMap(language => [...NO_SPONSORS].map(page => fileOf(language, page))).sort(),
    [...hidden].sort(),
    'exactly these four pages hide sponsor links'
  );
  const allSiteHtml = [
    ...HTML_FILES,
    ...TRANSLATIONS.flatMap(language => PAGES.map(page => fileOf(language, page)))
  ];
  const hiddenSet = new Set(hidden);
  const active = (await read('index.html')).includes(sponsorsUrl);

  for (const file of allSiteHtml) {
    const html = await read(file);
    const count = html.split(sponsorsUrl).length - 1;
    if (hiddenSet.has(file)) {
      assert.equal(count, 0, `${file}: no sponsor links anywhere`);
      assert.ok(!html.includes('nav-sponsor'), `${file}: no nav-sponsor link`);
      assert.ok(!html.includes('<!-- sponsors:'), `${file}: no sponsor slot markers`);
    } else if (active) {
      const expected = file === 'index.html' || file.endsWith('/index.html') && !file.includes('compare/') ? 4 : 3;
      assert.equal(count, expected, `${file}: sponsor links kept`);
    }
  }

  /* Neither the page builder nor toggling sponsors brings them back on the four pages. */
  for (const sponsors of [true, false]) {
    for (const { file, after } of await buildAll(ROOT, { sponsors })) {
      if (hiddenSet.has(file)) {
        assert.ok(!after.includes(sponsorsUrl), `${file} (sponsors=${sponsors}): no sponsor links`);
        assert.ok(!after.includes('<!-- sponsors:'), `${file} (sponsors=${sponsors}): no sponsor markers`);
      } else if (sponsors && !file.endsWith('.js') && !file.endsWith('.xml')) {
        assert.ok(after.includes(sponsorsUrl), `${file} (sponsors=true): sponsor links present`);
      }
    }
  }
});
