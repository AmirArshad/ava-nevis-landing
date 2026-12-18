import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

const origin = 'https://avanevis.com';
const key = 'b7d4e390a52c47d98f6e120c3a84b5fd';
const keyPath = `${key}.txt`;

function sitemapUrls(xml) {
  if (!xml) return [];
  return Array.from(xml.matchAll(/<loc\b[^>]*>\s*([^<]+?)\s*<\/loc>/gi), ([, value]) => {
    const decoded = value.replace(/&(amp|lt|gt|quot|apos);/g, (_, entity) => ({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'" })[entity]);
    const url = new URL(decoded);
    if (url.origin !== origin || url.username || url.password || url.hash) throw new Error(`Invalid sitemap URL: ${decoded}`);
    return url.href;
  });
}

function htmlPath(url) {
  const pathname = decodeURIComponent(new URL(url).pathname);
  return pathname.endsWith('/') ? `${pathname.slice(1)}index.html` : pathname.slice(1);
}

export function selectUrls(beforeXml, afterXml, changedPaths = []) {
  const before = sitemapUrls(beforeXml);
  const after = sitemapUrls(afterXml);
  if (beforeXml == null) return [...new Set(after)];
  const oldSet = new Set(before);
  const newSet = new Set(after);
  const changed = new Set(changedPaths);
  return [...new Set([...after, ...before].filter(url => !oldSet.has(url) || !newSet.has(url) || changed.has(htmlPath(url))))];
}

export async function submit(urls, key, fetchImpl = fetch) {
  if (!urls.length) return;
  for (const url of urls) {
    const parsed = new URL(url);
    if (parsed.origin !== origin || parsed.username || parsed.password || parsed.hash) throw new Error(`Invalid URL: ${url}`);
  }
  const response = await fetchImpl('https://api.indexnow.org/indexnow', {
    method: 'POST', signal: AbortSignal.timeout(30000),
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ host: 'avanevis.com', key, keyLocation: `${origin}/${key}.txt`, urlList: urls }),
  });
  if (response.status !== 200 && response.status !== 202) throw new Error(`IndexNow returned ${response.status}: ${await response.text()}`);
  return response.status;
}

function git(...args) { return execFileSync('git', args, { encoding: 'utf8' }); }
function existsAt(revision, path) {
  try {
    execFileSync('git', ['cat-file', '-e', `${revision}:${path}`], { stdio: 'ignore' });
    return true;
  } catch { return false; }
}

async function verifyPublished(urls, afterXml) {
  const current = new Set(sitemapUrls(afterXml));
  const expected = new Map(urls.filter(url => current.has(url)).map(url => [url, git('show', `HEAD:${htmlPath(url)}`)]));
  let lastError;
  for (let attempt = 0; attempt < 30; attempt++) {
    try {
      const keyResponse = await fetch(`${origin}/${keyPath}`, { signal: AbortSignal.timeout(15000), cache: 'no-store', redirect: 'manual' });
      if (keyResponse.status !== 200 || (await keyResponse.text()).trim() !== key) throw new Error('Published IndexNow key does not match');
      for (const url of urls) {
        const response = await fetch(url, { signal: AbortSignal.timeout(15000), cache: 'no-store', redirect: 'manual' });
        if (current.has(url)) {
          if (response.status !== 200 || await response.text() !== expected.get(url)) throw new Error(`Published page differs from HEAD: ${url}`);
        } else if (response.status !== 404 && !(response.status >= 300 && response.status < 400)) {
          throw new Error(`Removed URL still responds with ${response.status}: ${url}`);
        }
      }
      return;
    } catch (error) {
      lastError = error;
      console.log(`Waiting for Pages (${attempt + 1}/30): ${error.message}`);
    }
    if (attempt < 29) await new Promise(resolve => setTimeout(resolve, 10000));
  }
  throw lastError;
}

async function main() {
  const base = process.argv[2];
  if (process.argv.length > 3) throw new Error('Usage: node scripts/indexnow.mjs [base-sha]');
  const after = git('show', 'HEAD:sitemap.xml');
  const before = base && existsAt(base, keyPath) ? git('show', `${base}:sitemap.xml`) : null;
  const changed = before ? git('diff', '--name-only', '-z', base, 'HEAD', '--').split('\0').filter(Boolean) : [];
  const urls = selectUrls(before, after, changed);
  if (!urls.length) { console.log('No URLs to submit.'); return; }
  await verifyPublished(urls, after);
  const status = await submit(urls, key);
  console.log(`Submitted ${urls.length} URL(s) to IndexNow (HTTP ${status}).`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
