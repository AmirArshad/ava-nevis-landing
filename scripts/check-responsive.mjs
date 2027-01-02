/**
 * Responsive check for the AvaNevis landing page.
 *
 * Serves the site on localhost, opens it in headless Chromium at five
 * widths, and fails on horizontal overflow, console errors, failed or
 * third-party requests, or broken interactions (mobile menu, download destinations,
 * SHA copy).
 *
 * Usage:
 *   node scripts/check-responsive.mjs
 *
 * The browser comes from Playwright. In CI, run
 * `npx playwright install chromium` first. To point at a local Chrome
 * binary instead, set CHROME_PATH.
 *
 * Screenshots go to tests/screenshots/ for review. That directory is
 * gitignored.
 */

import { chromium } from 'playwright';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { join, dirname, extname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { LANGUAGES, PAGES, TRANSLATIONS, pathOf } from './site.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WIDTHS = [360, 768, 1024, 1440, 1920];
const SCREENSHOT_DIR = join(ROOT, 'tests', 'screenshots');

const MIME = {
  '.html': 'text/html',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.json': 'application/json',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
  '.xml': 'application/xml'
};

function serve() {
  return new Promise((resolveServer) => {
    const server = createServer(async (req, res) => {
      try {
        const url = decodeURIComponent(new URL(req.url, 'http://localhost').pathname);
        const rel = url.endsWith('/') ? `${url.replace(/^\/+/, '')}index.html` : url.replace(/^\/+/, '');
        const path = join(ROOT, rel);
        const data = await readFile(path);
        res.writeHead(200, { 'Content-Type': MIME[extname(path)] || 'application/octet-stream' });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end('Not found');
      }
    });
    server.listen(0, '127.0.0.1', () => resolveServer(server));
  });
}

const failures = [];

function attachListeners(page, baseUrl, label, errors, failedRequests, thirdPartyRequests) {
  page.on('pageerror', (err) => errors.push(`${label}: ${err}`));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(`${label}: ${msg.text()}`);
  });
  page.on('request', (req) => {
    const url = req.url();
    if (!url.startsWith(baseUrl) && !url.startsWith('data:') && !url.startsWith('blob:')) {
      thirdPartyRequests.push(`${label}: ${url}`);
    }
  });
  page.on('requestfailed', (req) => {
    failedRequests.push(`${label}: ${req.failure()?.errorText} ${req.url()}`);
  });
  page.on('response', (res) => {
    if (res.status() >= 400) {
      failedRequests.push(`${label}: ${res.status()} ${res.url()}`);
    }
  });
}

async function checkWidth(browser, baseUrl, width) {
  const page = await browser.newPage({ viewport: { width, height: 900 } });
  const errors = [];
  const failedRequests = [];
  const thirdPartyRequests = [];
  attachListeners(page, baseUrl, `${width}px`, errors, failedRequests, thirdPartyRequests);

  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.waitForTimeout(400);

  /* Load the below-fold transcript image before capturing the full page.
     Instant scrolling keeps this step independent of CSS smooth scrolling. */
  await page.evaluate(async () => {
    const height = document.body.scrollHeight;
    for (let y = 0; y < height; y += 600) {
      window.scrollTo({ top: y, behavior: 'instant' });
      await new Promise((r) => setTimeout(r, 60));
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  });
  await page.waitForTimeout(500);

  const overflow = await page.evaluate(() => {
    return {
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      overflowing: [...document.querySelectorAll('*')]
        .filter((el) => el.getBoundingClientRect().right > window.innerWidth + 1)
        .slice(0, 5)
        .map((el) => `${el.tagName}.${String(el.className).split(' ')[0]} right=${Math.round(el.getBoundingClientRect().right)}`)
    };
  });
  if (overflow.scrollWidth > overflow.innerWidth) {
    failures.push(`${width}px: horizontal overflow, scrollWidth ${overflow.scrollWidth} > ${overflow.innerWidth}: ${overflow.overflowing.join('; ')}`);
  }

  await page.screenshot({ path: join(SCREENSHOT_DIR, `home-${width}.png`), fullPage: true });

  if (width === 360) {
    /* Mobile menu opens, closes on Escape, and returns focus to toggle. */
    await page.click('.menu-toggle');
    await page.waitForTimeout(220);
    const menuOpen = await page.evaluate(() => document.getElementById('mobile-menu').classList.contains('is-open'));
    if (!menuOpen) failures.push('360px: mobile menu did not open');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(220);
    const menuState = await page.evaluate(() => ({
      open: document.getElementById('mobile-menu').classList.contains('is-open'),
      focused: document.activeElement?.classList.contains('menu-toggle')
    }));
    if (menuState.open) failures.push('360px: mobile menu did not close on Escape');
    if (!menuState.focused) failures.push('360px: Escape did not return focus to .menu-toggle');

    /* SHA copy button inside Verify download <details> copies the hash. */
    await page.click('.sha-details summary');
    await page.waitForTimeout(150);
    const copied = await page.evaluate(async () => {
      const button = document.querySelector('.sha-copy');
      button.click();
      await new Promise((r) => setTimeout(r, 300));
      return button.textContent;
    });
    if (copied !== 'Copied') failures.push(`360px: SHA copy button did not confirm, got "${copied}"`);

    /* Include below-fold tables before their scroll animations run. */
    await page.emulateMedia({ reducedMotion: 'reduce' });
    /* Models page renders cleanly with a single-row header and zero overflow at 360px. */
    await page.goto(`${baseUrl}/models.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const clippedTable = await page.locator('.table-scroll').evaluateAll(
      wrappers => wrappers.some(wrapper => wrapper.scrollWidth > wrapper.clientWidth)
    );
    if (clippedTable) failures.push('360px: model rows require horizontal scrolling');
    const modelsMetrics = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      navHeight: document.querySelector('.site-nav').getBoundingClientRect().height
    }));
    if (modelsMetrics.overflow > 0) failures.push(`360px: models.html overflows by ${modelsMetrics.overflow}px`);
    if (modelsMetrics.navHeight > 66) failures.push(`360px: models.html .site-nav height is ${modelsMetrics.navHeight}px (> 66px)`);
    await page.screenshot({ path: join(SCREENSHOT_DIR, 'models-360.png'), fullPage: true });

    /* Languages page renders cleanly with a single-row header and zero overflow at 360px. */
    await page.goto(`${baseUrl}/languages.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const languagesMetrics = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      navHeight: document.querySelector('.site-nav').getBoundingClientRect().height
    }));
    if (languagesMetrics.overflow > 0) failures.push(`360px: languages.html overflows by ${languagesMetrics.overflow}px`);
    if (languagesMetrics.navHeight > 66) failures.push(`360px: languages.html .site-nav height is ${languagesMetrics.navHeight}px (> 66px)`);
    await page.screenshot({ path: join(SCREENSHOT_DIR, 'languages-360.png'), fullPage: true });

    /* Setup page renders cleanly with a single-row header and zero overflow at 360px. */
    await page.goto(`${baseUrl}/setup.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const setupMetrics = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      navHeight: document.querySelector('.site-nav').getBoundingClientRect().height
    }));
    if (setupMetrics.overflow > 0) failures.push(`360px: setup.html overflows by ${setupMetrics.overflow}px`);
    if (setupMetrics.navHeight > 66) failures.push(`360px: setup.html .site-nav height is ${setupMetrics.navHeight}px (> 66px)`);
    await page.screenshot({ path: join(SCREENSHOT_DIR, 'setup-360.png'), fullPage: true });

    /* Privacy page renders cleanly as a single-row 64px header at mobile width. */
    await page.goto(`${baseUrl}/privacy.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const privacyMetrics = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      navHeight: document.querySelector('.site-nav').getBoundingClientRect().height
    }));
    if (privacyMetrics.overflow > 0) failures.push(`360px: privacy.html overflows by ${privacyMetrics.overflow}px`);
    if (privacyMetrics.navHeight > 66) failures.push(`360px: privacy.html .site-nav height is ${privacyMetrics.navHeight}px (> 66px)`);
    await page.screenshot({ path: join(SCREENSHOT_DIR, 'privacy-360.png'), fullPage: true });

    /* Support page renders cleanly as a single-row 64px header at mobile width. */
    await page.goto(`${baseUrl}/support.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const supportMetrics = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      navHeight: document.querySelector('.site-nav').getBoundingClientRect().height
    }));
    if (supportMetrics.overflow > 0) failures.push(`360px: support.html overflows by ${supportMetrics.overflow}px`);
    if (supportMetrics.navHeight > 66) failures.push(`360px: support.html .site-nav height is ${supportMetrics.navHeight}px (> 66px)`);
    await page.screenshot({ path: join(SCREENSHOT_DIR, 'support-360.png'), fullPage: true });
  }

  if (width === 1440) {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    /* Models page renders cleanly as a single-row 64px header at desktop width. */
    await page.goto(`${baseUrl}/models.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const modelsDesktop = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      navHeight: document.querySelector('.site-nav').getBoundingClientRect().height
    }));
    if (modelsDesktop.overflow > 0) failures.push(`1440px: models.html overflows by ${modelsDesktop.overflow}px`);
    if (modelsDesktop.navHeight > 66) failures.push(`1440px: models.html .site-nav height is ${modelsDesktop.navHeight}px (> 66px)`);
    await page.screenshot({ path: join(SCREENSHOT_DIR, 'models-1440.png'), fullPage: true });

    /* Languages page renders cleanly as a single-row 64px header at desktop width. */
    await page.goto(`${baseUrl}/languages.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const languagesDesktop = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      navHeight: document.querySelector('.site-nav').getBoundingClientRect().height
    }));
    if (languagesDesktop.overflow > 0) failures.push(`1440px: languages.html overflows by ${languagesDesktop.overflow}px`);
    if (languagesDesktop.navHeight > 66) failures.push(`1440px: languages.html .site-nav height is ${languagesDesktop.navHeight}px (> 66px)`);
    await page.screenshot({ path: join(SCREENSHOT_DIR, 'languages-1440.png'), fullPage: true });

    /* Setup page renders cleanly as a single-row 64px header at desktop width. */
    await page.goto(`${baseUrl}/setup.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const setupDesktop = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      navHeight: document.querySelector('.site-nav').getBoundingClientRect().height
    }));
    if (setupDesktop.overflow > 0) failures.push(`1440px: setup.html overflows by ${setupDesktop.overflow}px`);
    if (setupDesktop.navHeight > 66) failures.push(`1440px: setup.html .site-nav height is ${setupDesktop.navHeight}px (> 66px)`);

    /* Privacy page renders cleanly as a single-row 64px header at desktop width. */
    await page.goto(`${baseUrl}/privacy.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const privacyDesktop = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      navHeight: document.querySelector('.site-nav').getBoundingClientRect().height
    }));
    if (privacyDesktop.overflow > 0) failures.push(`1440px: privacy.html overflows by ${privacyDesktop.overflow}px`);
    if (privacyDesktop.navHeight > 66) failures.push(`1440px: privacy.html .site-nav height is ${privacyDesktop.navHeight}px (> 66px)`);

    /* Support page renders cleanly as a single-row 64px header at desktop width. */
    await page.goto(`${baseUrl}/support.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(300);
    const supportDesktop = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - window.innerWidth,
      navHeight: document.querySelector('.site-nav').getBoundingClientRect().height
    }));
    if (supportDesktop.overflow > 0) failures.push(`1440px: support.html overflows by ${supportDesktop.overflow}px`);
    if (supportDesktop.navHeight > 66) failures.push(`1440px: support.html .site-nav height is ${supportDesktop.navHeight}px (> 66px)`);

    /* 404 page loads cleanly without errors or third-party requests. */
    await page.goto(`${baseUrl}/404.html`, { waitUntil: 'networkidle' });
    await page.waitForTimeout(200);
    const notFoundOverflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    if (notFoundOverflow > 0) failures.push(`1440px: 404.html overflows by ${notFoundOverflow}px`);
  }

  for (const [slug, path] of [
    ['hub', 'compare/'],
    ['index', 'compare/index.html'],
    ['otter', 'compare/otter.html'],
    ['granola', 'compare/granola.html'],
    ['fireflies', 'compare/fireflies.html'],
    ['macwhisper', 'compare/macwhisper.html'],
    ['fathom', 'compare/fathom.html']
  ]) {
    /* Let Chromium finish fetching the favicon before the next navigation. */
    await page.goto(`${baseUrl}/${path}`, { waitUntil: 'networkidle' });
    const excess = await page.evaluate(async () => {
      await document.fonts.ready;
      return Math.max(document.documentElement.scrollWidth - window.innerWidth,
        ...[...document.querySelectorAll('th, td')].map(cell => cell.scrollWidth - cell.clientWidth));
    });
    if (excess > 0) failures.push(`${width}px: ${path} overflows by ${excess}px`);
    if (slug === 'index' || slug === 'otter') {
      await page.screenshot({ path: join(SCREENSHOT_DIR, `compare-${slug}-${width}.png`), fullPage: true });
    }
  }

  if (errors.length > 0) failures.push(`${width}px: console/page errors: ${errors.join('; ')}`);
  if (failedRequests.length > 0) failures.push(`${width}px: failed requests: ${failedRequests.join('; ')}`);
  if (thirdPartyRequests.length > 0) failures.push(`${width}px: third-party requests: ${thirdPartyRequests.join('; ')}`);

  await page.close();
  console.log(`  ${width}px: ${failures.length === 0 ? 'ok' : 'see failures below'}`);
}

async function checkDownloadCases(browser, baseUrl) {
  const cases = [
    { name: 'Windows', platform: 'Win32', ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', target: 'windows', label: 'Windows' },
    { name: 'macOS', platform: 'MacIntel', ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0)', target: 'macos', label: 'macOS' },
    { name: 'Linux', platform: 'Linux x86_64', ua: 'Mozilla/5.0 (X11; Linux x86_64)', target: 'linux', label: 'Linux' },
    { name: 'Windows client hint', hints: { platform: 'Windows', mobile: false }, ua: 'Unknown', target: 'windows', label: 'Windows' },
    { name: 'unknown', hints: { platform: 'Chrome OS', mobile: false }, ua: 'Mozilla/5.0 (X11; CrOS x86_64; Linux)', target: '', label: 'desktop' },
    { name: 'mobile', platform: 'Linux armv8l', ua: 'Mozilla/5.0 (Linux; Android 13; Mobile)', target: '', label: 'desktop', mobile: true },
    { name: 'iPad with desktop user agent', platform: 'MacIntel', ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_0)', touches: 5, target: '', label: 'desktop', mobile: true },
    { name: 'JavaScript off', target: '', label: 'desktop', mobile: true, noJS: true },
    { name: 'reduced motion', platform: 'Win32', ua: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64)', target: 'windows', label: 'Windows', reduced: true }
  ];
  for (const item of cases) {
    const context = await browser.newContext({
      viewport: { width: item.mobile ? 390 : 1440, height: 900 },
      javaScriptEnabled: !item.noJS,
      reducedMotion: item.reduced ? 'reduce' : 'no-preference',
      ...(item.ua ? { userAgent: item.ua } : {})
    });
    if (item.platform || item.hints) await context.addInitScript(({ platform, hints, touches }) => {
      Object.defineProperty(navigator, 'platform', { get: () => platform });
      Object.defineProperty(navigator, 'userAgentData', { get: () => hints });
      if (touches) Object.defineProperty(navigator, 'maxTouchPoints', { get: () => touches });
    }, item);
    const page = await context.newPage();
    const errors = [], failedRequests = [], thirdPartyRequests = [];
    attachListeners(page, baseUrl, item.name, errors, failedRequests, thirdPartyRequests);
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    const expectedHref = item.target ? `#download-${item.target}` : '#download';
    const expectedText = `Choose a ${item.label} download`;
    const ctas = await page.locator('[data-download-cta]').all();
    if (ctas.length !== 2) failures.push(`${item.name}: expected two download CTAs, got ${ctas.length}`);
    for (const cta of ctas) {
      const href = await cta.getAttribute('href');
      const text = (await cta.innerText()).trim();
      if (href !== expectedHref || text !== expectedText) failures.push(`${item.name}: expected ${expectedText} -> ${expectedHref}, got ${text} -> ${href}`);
    }
    if (item.target && ctas.length) {
      await ctas[0].click();
      await page.waitForTimeout(1400);
      const group = page.locator(expectedHref);
      const platformDetails = group.locator('.ledger-os-head');
      const bounds = await platformDetails.boundingBox();
      const header = await page.locator('.site-nav').boundingBox();
      if (!bounds || bounds.y < header.y + header.height - 2 || bounds.y + bounds.height > 900) {
        failures.push(`${item.name}: platform requirements or warnings outside the viewport`);
      }
      const requirement = {
        windows: /Windows 10 and 11, x64/,
        macos: /macOS 15 and later, Apple Silicon/,
        linux: /Linux.*?x86_64/s
      }[item.target];
      const text = await platformDetails.innerText();
      if (!requirement.test(text)) failures.push(`${item.name}: platform requirement missing from group`);
      if (item.target === 'macos' && !text.includes('Apple notarized')) failures.push('macOS signing details missing');
      if (item.target === 'windows' && !text.includes('SmartScreen')) failures.push(`${item.name}: installer warning missing from group`);
      const releaseFile = await group.getByRole('link', { name: /^Download / }).first().getAttribute('href');
      if (!releaseFile.startsWith('https://github.com/AmirArshad/ava-nevis/releases/download/v0.5.7/')) {
        failures.push(`${item.name}: platform download does not lead to a release file`);
      }
    }
    const shaPattern = /^(?:[a-f0-9]{64}|\{\{[a-z]+\.sha256\}\})$/;
    if (item.noJS) {
      await page.locator('.sha-details summary').first().click();
      const digest = page.locator('.ledger-sha code').first();
      if (!await digest.isVisible() || !shaPattern.test((await digest.innerText()).trim())) {
        failures.push('JavaScript off: complete SHA-256 is not readable');
      }
      if (await page.locator('.sha-copy').first().isVisible()) failures.push('JavaScript off: copy button is visible');
      if (!await page.locator('#mobile-menu').isVisible()) failures.push('JavaScript off: mobile links are hidden');
    }
    if (item.reduced && await page.locator('html').evaluate((root) => getComputedStyle(root).scrollBehavior) !== 'auto') {
      failures.push('reduced motion: smooth scrolling still enabled');
    }
    if (errors.length || failedRequests.length || thirdPartyRequests.length) failures.push(`${item.name}: ${[...errors, ...failedRequests, ...thirdPartyRequests].join('; ')}`);
    await context.close();
  }
  const page = await browser.newPage();
  await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
  await page.keyboard.press('Tab');
  const focused = await page.evaluate(() => document.activeElement?.classList.contains('skip-link'));
  if (!focused) failures.push('keyboard: Tab did not focus the skip link first');
  await page.keyboard.press('Enter');
  if (!page.url().endsWith('#hero')) failures.push('keyboard: skip link did not reach the hero');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: () => Promise.reject(new Error('Clipboard denied')) }
    });
    document.execCommand = () => false;
  });
  await page.locator('.sha-details summary').first().click();
  const copy = page.locator('.sha-copy').first();
  await copy.click();
  await page.waitForFunction(() => document.querySelector('.sha-copy').textContent === 'Copy failed');
  const digest = page.locator('.ledger-sha code').first();
  const shaPattern = /^(?:[a-f0-9]{64}|\{\{[a-z]+\.sha256\}\})$/;
  if (!await digest.isVisible() || !shaPattern.test((await digest.innerText()).trim())) {
    failures.push('clipboard denied: the manual copy fallback has no complete visible digest');
  }
  await page.close();
}

/* Every translated page at every width. Then Persian, which reads from right to
   left: everything that moves has to follow the reading direction. */
async function checkPersian(browser, baseUrl) {
  const label = 'Persian';
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await context.newPage();
  const errors = [];
  const failedRequests = [];
  const thirdPartyRequests = [];
  attachListeners(page, baseUrl, label, errors, failedRequests, thirdPartyRequests);
  const expect = (ok, message) => { if (!ok) failures.push(`${label}: ${message}`); };

  for (const path of TRANSLATIONS.flatMap(language => PAGES.map(name => pathOf(language, name).slice(1)))) {
    await page.goto(`${baseUrl}/${path}`, { waitUntil: 'networkidle' });
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 900 });
      const found = await page.evaluate(async () => {
        await document.fonts.ready;
        await new Promise(done => requestAnimationFrame(() => requestAnimationFrame(done)));
        const root = document.documentElement;
        return {
          excess: root.scrollWidth - root.clientWidth,
          cells: Math.max(0, ...[...document.querySelectorAll('th, td')].map(cell => cell.scrollWidth - cell.clientWidth)),
          nav: document.querySelector('.site-nav').getBoundingClientRect().height,
          wrapped: [...document.querySelectorAll('.nav-links a, .nav-actions a')].some(link => link.getClientRects().length && link.getBoundingClientRect().height > 46)
        };
      });
      expect(found.excess <= 0 && found.cells <= 0, `${path} overflows at ${width}px (page ${found.excess}, cells ${found.cells})`);
      expect(found.nav <= 66 && !found.wrapped, `${path}: the menu wraps at ${width}px`);
      if (width === 360 || width === 1440) {
        await page.screenshot({ path: join(SCREENSHOT_DIR, `${path.replace(/\/$/, '-home').replace(/\W/g, '-')}-${width}.png`), fullPage: true });
      }
    }
  }

  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${baseUrl}/fa/`, { waitUntil: 'networkidle' });
  const fonts = await page.evaluate(() => [...document.fonts].filter(font => font.status === 'loaded').map(font => font.family.replace(/"/g, '')));
  for (const name of ['Markazi Text', 'Vazirmatn']) expect(fonts.includes(name), `${name} did not load`);

  const layout = await page.evaluate(() => {
    const box = selector => document.querySelector(selector).getBoundingClientRect();
    const buttons = [...document.querySelectorAll('.stage-controls button')].map(button => button.getBoundingClientRect().left);
    return {
      brand: box('.brand').left > box('.nav-actions').left,
      hero: box('.hero-copy').left > box('.hero-specimen').left,
      controls: buttons.every((left, index) => index === 0 || left < buttons[index - 1])
    };
  });
  for (const [name, ok] of Object.entries(layout)) expect(ok, `${name} is not laid out from right to left`);

  /* Picture switcher: the bar fills from the right, and the next picture waits on the left. */
  const stage = await page.evaluate(() => {
    const bar = document.querySelector('.stage-controls i');
    bar.getAnimations().forEach(animation => { animation.pause(); animation.currentTime = 2500; });
    const button = bar.parentElement.getBoundingClientRect();
    const half = bar.getBoundingClientRect();
    return { right: Math.abs(half.right - button.right) < 1, half: half.width < button.width * 0.6 && half.width > button.width * 0.4,
      waiting: new DOMMatrix(getComputedStyle(document.querySelector('.stage-frame [aria-hidden="true"]')).transform).m41 };
  });
  expect(stage.right && stage.half, 'the picture timer does not fill from the right');
  expect(stage.waiting < 0, 'the next picture does not come from the left');
  await page.locator('.stage-controls button').nth(2).click();
  await page.waitForTimeout(500);
  const shown = await page.evaluate(() => {
    const frames = [...document.querySelectorAll('.stage-frame [data-caption]')];
    return { index: frames.findIndex(frame => frame.getAttribute('aria-hidden') === 'false'),
      caption: document.querySelector('.hero-specimen figcaption').textContent === frames[2].dataset.caption };
  });
  expect(shown.index === 2 && shown.caption, 'the third button does not show the third picture');

  /* Tabs: the left arrow goes on, the line sits under the chosen tab. */
  const tabs = page.locator('.outputs [role="tab"]');
  await tabs.first().focus();
  for (const [key, index] of [['ArrowLeft', 1], ['ArrowLeft', 2], ['ArrowRight', 1], ['End', 3], ['ArrowLeft', 0]]) {
    await page.keyboard.press(key);
    expect(await tabs.nth(index).getAttribute('aria-selected') === 'true', `${key} does not lead to tab ${index + 1}`);
    const line = await page.evaluate(() => {
      const list = document.querySelector('[role="tablist"]');
      const tab = list.querySelector('[aria-selected="true"]').getBoundingClientRect();
      const matrix = new DOMMatrix(getComputedStyle(list, '::after').transform);
      return Math.abs(list.getBoundingClientRect().left + matrix.m41 - tab.left) + Math.abs(matrix.a - tab.width);
    });
    expect(line < 3, `the line is ${line}px away from tab ${index + 1}`);
  }

  /* Reading bar: grows from the right. */
  await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight / 2, behavior: 'instant' }));
  await page.waitForTimeout(100);
  const origin = await page.evaluate(() => {
    const style = getComputedStyle(document.querySelector('.site-nav'), '::after');
    return parseFloat(style.transformOrigin) / parseFloat(style.width);
  });
  expect(origin > 0.99, 'the reading bar does not grow from the right');

  await page.locator('.sha-details summary').first().click();
  const digest = await page.locator('.ledger-sha code').first().evaluate(code => getComputedStyle(code).direction);
  expect(digest === 'ltr', 'the SHA-256 value does not read from left to right');
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('Clipboard denied')) } });
  });
  const copy = page.locator('.sha-copy').first();
  const before = await copy.textContent();
  await copy.click();
  await page.waitForFunction(text => document.querySelector('.sha-copy').textContent !== text, before);
  expect(/^[^A-Za-z]+$/.test(await copy.textContent()), 'the copy button answers in English');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), 'copying makes the page wider');

  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto(`${baseUrl}/fa/models.html`, { waitUntil: 'networkidle' });
  await page.locator('.menu-toggle').click();
  await page.waitForTimeout(350);
  const menu = await page.evaluate(() => [...document.querySelectorAll('#mobile-menu a')].map(link => {
    const range = document.createRange();
    range.selectNodeContents(link);
    return Math.round(link.getBoundingClientRect().right - range.getBoundingClientRect().right);
  }));
  expect(menu.every(gap => gap <= 1), `phone menu does not start on the right: ${menu}`);

  if (errors.length || failedRequests.length || thirdPartyRequests.length) failures.push(`${label}: ${[...errors, ...failedRequests, ...thirdPartyRequests].join('; ')}`);
  await context.close();
}

/* The language menu, and the suggestion for visitors whose browser prefers another language. */
async function checkLanguages(browser, baseUrl) {
  const expect = (ok, message) => { if (!ok) failures.push(`languages: ${message}`); };
  const context = await browser.newContext({ locale: 'en-US' });
  const page = await context.newPage();
  const errors = [];
  attachListeners(page, baseUrl, 'languages', errors, errors, errors);
  const summary = page.locator('#site-language summary');
  const isOpen = () => page.locator('#site-language').evaluate(menu => menu.open);

  for (const path of Object.keys(LANGUAGES).map(language => pathOf(language, 'index.html').slice(1))) {
    await page.goto(`${baseUrl}/${path}`, { waitUntil: 'networkidle' });
    for (const width of [320, ...WIDTHS]) {
      await page.setViewportSize({ width, height: 800 });
      await summary.click();
      const found = await page.evaluate(async () => {
        await document.fonts.ready;
        const box = element => element.getBoundingClientRect();
        const list = box(document.querySelector('.lang-list'));
        const header = [...document.querySelectorAll('.brand, .nav-links a, .nav-actions > *')].filter(item => item.getClientRects().length);
        return {
          inside: header.every(item => box(item).left >= 0 && box(item).right <= window.innerWidth) && list.left >= 0 && list.right <= window.innerWidth && list.top >= box(document.querySelector('#site-language summary')).bottom - 1,
          small: [...document.querySelectorAll('#site-language summary, .lang-list > *')].some(item => box(item).height < 44 || box(item).width < 44),
          wrapped: header.some(item => box(item).height > 48),
          overlap: header.some((item, index) => header.some((other, second) => second > index && box(item).left < box(other).right - 1 && box(other).left < box(item).right - 1)),
          excess: document.documentElement.scrollWidth - document.documentElement.clientWidth
        };
      });
      expect(found.inside && !found.small && !found.wrapped && !found.overlap && found.excess <= 0, `/${path} header at ${width}px: ${JSON.stringify(found)}`);
      if (width === 360 || width === 1440) await page.screenshot({ path: join(SCREENSHOT_DIR, `language-menu-${path.slice(0, -1) || 'en'}-${width}.png`) });
      await page.keyboard.press('Escape');
      expect(!await isOpen() && await summary.evaluate(item => item === document.activeElement), `/${path} Escape at ${width}px does not close the menu and return the focus`);
    }
  }
  await summary.click();
  await page.mouse.click(700, 600);
  expect(!await isOpen(), 'a click beside the menu does not close it');
  await page.setViewportSize({ width: 360, height: 800 });
  await summary.click();
  await page.locator('.menu-toggle').click();
  expect(!await isOpen(), 'the phone menu opens over the language menu');
  await summary.click();
  expect(!await page.locator('#mobile-menu').evaluate(menu => menu.classList.contains('is-open')), 'the language menu opens over the phone menu');

  await page.goto(`${baseUrl}/models.html#speakers`, { waitUntil: 'networkidle' });
  await summary.click();
  await page.locator('.lang-list a[hreflang="fa"]').click();
  await page.waitForURL(`${baseUrl}/fa/models.html#speakers`);
  await page.waitForLoadState('networkidle');
  await summary.click();
  await page.locator('.lang-list a[hreflang="en"]').click();
  await page.waitForURL(`${baseUrl}/models.html#speakers`);
  await page.waitForLoadState('networkidle');
  expect(errors.length === 0, errors.join('; '));
  await context.close();

  const plain = await browser.newContext({ javaScriptEnabled: false, viewport: { width: 360, height: 800 } });
  const still = await plain.newPage();
  await still.goto(`${baseUrl}/`);
  await still.locator('#site-language summary').click();
  await still.locator('.lang-list a[hreflang="fa"]').click();
  await still.waitForURL(`${baseUrl}/fa/`);
  await plain.close();

  for (const [languages, path, shown] of [
    [['fa'], '', true], [['fa-IR', 'en'], 'models.html', true], [['de', 'fa'], '', true],
    [['en', 'fa'], '', false], [['en-GB'], '', false], [['de'], '', false],
    [['fa'], '#faq', false], [['fa'], 'fa/', false], [['en'], 'fa/', false]
  ]) {
    const visitor = await browser.newContext({ viewport: { width: 360, height: 800 } });
    await visitor.addInitScript(list => Object.defineProperty(navigator, 'languages', { get: () => list }), languages);
    const visit = await visitor.newPage();
    await visit.goto(`${baseUrl}/${path}`, { waitUntil: 'networkidle' });
    const hint = visit.locator('.lang-hint');
    expect(await hint.count() === (shown ? 1 : 0), `suggestion for ${languages} on /${path}: expected ${shown}`);
    expect(new URL(visit.url()).pathname === `/${path.replace(/#.*/, '')}`, `${languages}: the page redirects`);
    if (shown && path === '') {
      const layout = await visit.evaluate(() => {
        const box = selector => document.querySelector(selector).getBoundingClientRect();
        return { clear: box('.lang-hint').top >= box('.site-nav').bottom - 1 && box('.lang-hint').bottom <= box('h1').top,
          excess: document.documentElement.scrollWidth - document.documentElement.clientWidth };
      });
      expect(layout.clear && layout.excess <= 0, `the suggestion is hidden or too wide: ${JSON.stringify(layout)}`);
      await visit.screenshot({ path: join(SCREENSHOT_DIR, 'language-suggestion-360.png') });
      /* Playwright cannot follow a page out of the back/forward cache, so send its event. */
      await visit.evaluate(() => {
        localStorage.setItem('avanevis.language', 'fa');
        window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }));
      });
      expect(await hint.count() === 0, 'an accepted suggestion is still there after Back');
      await visit.evaluate(() => localStorage.clear());
      await visit.reload({ waitUntil: 'networkidle' });
      await hint.locator('button').click();
      expect(await hint.count() === 0, 'the suggestion does not close');
      await visit.goto(`${baseUrl}/setup.html`, { waitUntil: 'networkidle' });
      expect(await hint.count() === 0, 'a closed suggestion comes back');
    }
    await visitor.close();
  }
}

async function checkSectionMotion(browser, baseUrl) {
  const slots = ['flow', 'record', 'transcribe', 'speakers', 'summaries', 'find'];
  const content = {
    flow: '.flow-number', record: 'h3', transcribe: 'h3',
    speakers: 'h3', summaries: 'h3', find: 'h3'
  };
  for (const mode of ['normal', 'reduced', 'no-js']) {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 700 },
      javaScriptEnabled: mode !== 'no-js',
      reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference'
    });
    if (mode !== 'no-js') await context.addInitScript(() => {
      window.sectionAnimationCalls = [];
      document.addEventListener('animationstart', (event) => {
        const matched = new Set();
        const outer = event.target.closest('[data-anim]');
        if (outer) matched.add(outer);
        const inner = event.target.querySelector?.(':scope > [data-anim]');
        if (inner) matched.add(inner);
        for (const slot of matched) {
          window.sectionAnimationCalls.push({
            slot: slot.dataset.anim,
            name: event.animationName,
            pseudo: event.pseudoElement,
            element: [...slot.querySelectorAll('*')].indexOf(event.target)
          });
        }
      });
    });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    for (const slot of slots) {
      const element = page.locator(`[data-anim="${slot}"]`);
      if (await element.count() !== 1) {
        failures.push(`${mode} motion: expected one ${slot} slot`);
        continue;
      }
      await element.scrollIntoViewIfNeeded();
      if (mode !== 'no-js') await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      if (mode === 'normal') {
        try {
          await page.waitForFunction((name) => window.sectionAnimationCalls.some((call) => call.slot === name), slot, { timeout: 2000 });
        } catch {
          failures.push(`normal motion: ${slot} did not animate on entry`);
        }
      }
      if (!await element.isVisible()) failures.push(`${mode} motion: ${slot} content is hidden`);
      const child = element.locator(content[slot]).first();
      if (!await child.isVisible()) failures.push(`${mode} motion: ${slot} animated content is hidden`);
      if (mode === 'no-js' && await child.evaluate((el) => getComputedStyle(el).opacity) !== '1') {
        failures.push(`JavaScript off: ${slot} animated content is not fully opaque`);
      }
    }
    if (mode !== 'no-js') {
      const firstPass = await page.evaluate(() => [...window.sectionAnimationCalls]);
      if (mode === 'normal') {
        for (const slot of [...slots].reverse()) {
          await page.locator(`[data-anim="${slot}"]`).scrollIntoViewIfNeeded();
          await page.waitForTimeout(150);
        }
        const secondPass = await page.evaluate(() => [...window.sectionAnimationCalls]);
        const keys = secondPass.map(({ slot, name, pseudo, element }) => `${slot}:${name}:${pseudo}:${element}`);
        if (new Set(keys).size !== keys.length) failures.push('normal motion: animation replayed on an element');
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
        await page.emulateMedia({ reducedMotion: 'no-preference' });
        await page.waitForTimeout(300);
        const afterPreferenceChange = await page.evaluate(() => window.sectionAnimationCalls.length);
        if (afterPreferenceChange !== secondPass.length) failures.push('normal motion: animation replayed after changing motion preference');
      } else if (firstPass.length) {
        failures.push(`reduced motion: section animations ran for ${firstPass.map((call) => call.slot).join(', ')}`);
      }
    }
    await context.close();
  }
}

async function checkCopyMotion(browser, baseUrl) {
  for (const mode of ['normal', 'reduced', 'no-js']) {
    const context = await browser.newContext({
      viewport: { width: 1024, height: 700 },
      javaScriptEnabled: mode !== 'no-js',
      reducedMotion: mode === 'reduced' ? 'reduce' : 'no-preference'
    });
    if (mode !== 'no-js') await context.addInitScript(() => {
      window.copyAnimationCalls = [];
      document.addEventListener('animationstart', (event) => {
        if (event.animationName !== 'copy-arrive' || !event.target.matches('[data-motion-copy]')) return;
        const animation = event.target.getAnimations().find((item) => item.animationName === event.animationName);
        window.copyAnimationCalls.push({
          index: [...document.querySelectorAll('[data-motion-copy]')].indexOf(event.target),
          frames: animation?.effect.getKeyframes() || []
        });
      });
    });
    const page = await context.newPage();
    await page.goto(`${baseUrl}/`, { waitUntil: 'networkidle' });
    const blocks = page.locator('[data-motion-copy]');
    const count = await blocks.count();
    if (!count) failures.push(`${mode} copy motion: no copy blocks found`);
    for (let index = 0; index < count; index++) {
      const block = blocks.nth(index);
      await block.scrollIntoViewIfNeeded();
      if (mode === 'normal') {
        try {
          await page.waitForFunction((number) => window.copyAnimationCalls.some((call) => call.index === number), index, { timeout: 2000 });
        } catch {
          failures.push(`normal copy motion: block ${index} did not animate on entry`);
        }
      } else if (mode === 'reduced') {
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      }
      if (!await block.isVisible()) failures.push(`${mode} copy motion: block ${index} is hidden`);
      if (mode === 'no-js' && await block.evaluate((el) => getComputedStyle(el).opacity) !== '1') {
        failures.push(`JavaScript off: copy block ${index} is not fully opaque`);
      }
    }
    if (mode === 'normal') {
      const hasMotion = await page.evaluate(() => {
        const call = window.copyAnimationCalls[0];
        const frames = call?.frames || [];
        const probe = document.createElement('span');
        document.querySelectorAll('[data-motion-copy]')[call?.index]?.appendChild(probe);
        const horizontal = frames.some((frame) => {
          try {
            probe.style.transform = frame.transform || 'none';
            return new DOMMatrixReadOnly(getComputedStyle(probe).transform).m41 !== 0;
          } catch { return false; }
        });
        probe.remove();
        return horizontal && frames.some((frame) => frame.opacity !== undefined && Number(frame.opacity) < 1);
      });
      if (!hasMotion) {
        failures.push('normal copy motion: keyframes must include horizontal movement and an opacity change');
      }
      for (let index = count - 1; index >= 0; index--) {
        await blocks.nth(index).scrollIntoViewIfNeeded();
        await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      }
      await page.emulateMedia({ reducedMotion: 'reduce' });
      await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
      await page.emulateMedia({ reducedMotion: 'no-preference' });
      await page.waitForTimeout(300);
      const indices = await page.evaluate(() => window.copyAnimationCalls.map((call) => call.index));
      if (new Set(indices).size !== indices.length) failures.push('normal copy motion: a block animated more than once');
    } else if (mode === 'reduced') {
      const calls = await page.evaluate(() => window.copyAnimationCalls.length);
      if (calls) failures.push(`reduced motion: ${calls} copy animations ran`);
    }
    await context.close();
  }
}

const server = await serve();
const port = server.address().port;
const baseUrl = `http://127.0.0.1:${port}`;
await mkdir(SCREENSHOT_DIR, { recursive: true });

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  /* Container flags: no user namespaces or D-Bus here, and /dev/shm is small. */
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
});

console.log(`Serving ${ROOT} at ${baseUrl}`);
/* Independent parts side by side, three at a time so that timers stay reliable. */
await Promise.all([
  (async () => { for (const width of WIDTHS) await checkWidth(browser, baseUrl, width); })(),
  (async () => {
    await checkDownloadCases(browser, baseUrl);
    await checkSectionMotion(browser, baseUrl);
    await checkCopyMotion(browser, baseUrl);
  })(),
  (async () => { await checkPersian(browser, baseUrl); await checkLanguages(browser, baseUrl); })()
]);

await browser.close();
server.close();

if (failures.length > 0) {
  console.error('\nResponsive check FAILED:');
  for (const failure of failures) console.error(`  - ${failure}`);
  process.exit(1);
}
console.log('\nResponsive check passed at 360, 768, 1024, 1440 and 1920px.');
