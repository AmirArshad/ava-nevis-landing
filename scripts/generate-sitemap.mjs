/**
 * Generate sitemap.xml from indexable HTML pages in the repository.
 *
 *   npm run sitemap:generate
 *
 * Scans the repository for .html files, skips pages marked with robots noindex
 * (such as 404.html), reads each page's canonical URL, and derives <lastmod>
 * from JSON-LD dateModified (falling back to the file's last git commit date).
 */

import { execFileSync } from 'node:child_process';
import { readdir, readFile, stat, writeFile } from 'node:fs/promises';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const SITE_ORIGIN = 'https://avanevis.com';
const SKIP_DIRS = new Set([
  '.agents',
  '.browser',
  '.claude',
  '.git',
  '.github',
  'archive',
  'assets',
  'node_modules',
  'scripts',
  'tests'
]);

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const PLACEHOLDER_DATE = /^\{\{release\.date\}\}$/;

function isNoIndex(html) {
  const match = html.match(/<meta\s+name="robots"\s+content="([^"]+)"/i);
  return Boolean(match && /\bnoindex\b/i.test(match[1]));
}

function extractCanonical(html, relPath) {
  const matches = [...html.matchAll(/<link\s+rel="canonical"\s+href="([^"]+)"/gi)];
  if (matches.length !== 1) {
    throw new Error(`${relPath}: expected 1 canonical link, found ${matches.length}`);
  }
  const url = matches[0][1];
  if (!url.startsWith(`${SITE_ORIGIN}/`)) {
    throw new Error(`${relPath}: canonical URL must start with ${SITE_ORIGIN}/ (got ${url})`);
  }
  return url;
}

function extractJsonLdDateModified(html) {
  for (const match of html.matchAll(/<script\s+type="application\/ld\+json">([\s\S]*?)<\/script>/gi)) {
    let data;
    try {
      data = JSON.parse(match[1]);
    } catch {
      continue;
    }
    const nodes = Array.isArray(data['@graph']) ? data['@graph'] : [data];
    for (const node of nodes) {
      const value = node?.dateModified;
      if (typeof value === 'string' && (ISO_DATE.test(value) || PLACEHOLDER_DATE.test(value))) {
        return value;
      }
    }
  }
  return null;
}

function gitLastMod(relPath, root = ROOT) {
  try {
    const out = execFileSync('git', ['log', '-1', '--format=%cs', '--', relPath], {
      cwd: root,
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore']
    }).trim();
    if (ISO_DATE.test(out)) return out;
  } catch {
    /* Fall back to file mtime when git history is unavailable. */
  }
  return null;
}

async function resolveLastMod(html, relPath, root = ROOT) {
  const jsonLdDate = extractJsonLdDateModified(html);
  if (jsonLdDate) return jsonLdDate;
  const gitDate = gitLastMod(relPath, root);
  if (gitDate) return gitDate;
  const info = await stat(join(root, relPath));
  return info.mtime.toISOString().slice(0, 10);
}

function comparePagePaths(a, b) {
  const aParts = a.split('/');
  const bParts = b.split('/');
  if (aParts.length !== bParts.length) return aParts.length - bParts.length;
  const aDir = aParts.slice(0, -1).join('/');
  const bDir = bParts.slice(0, -1).join('/');
  if (aDir !== bDir) return aDir.localeCompare(bDir);
  const aFile = aParts.at(-1);
  const bFile = bParts.at(-1);
  if (aFile === 'index.html' && bFile !== 'index.html') return -1;
  if (bFile === 'index.html' && aFile !== 'index.html') return 1;
  return aFile.localeCompare(bFile);
}

async function walkHtmlFiles(dir = '', root = ROOT) {
  const results = [];
  for (const entry of await readdir(join(root, dir), { withFileTypes: true })) {
    const rel = dir ? `${dir}/${entry.name}` : entry.name;
    if (entry.isDirectory()) {
      if (!SKIP_DIRS.has(entry.name)) {
        results.push(...(await walkHtmlFiles(rel, root)));
      }
    } else if (entry.isFile() && extname(entry.name) === '.html') {
      results.push(rel);
    }
  }
  return results.sort(comparePagePaths);
}

export async function discoverIndexablePages(root = ROOT) {
  const files = await walkHtmlFiles('', root);
  const pages = [];
  const seenUrls = new Set();
  for (const file of files) {
    const html = await readFile(join(root, file), 'utf8');
    if (isNoIndex(html)) continue;
    const loc = extractCanonical(html, file);
    if (seenUrls.has(loc)) {
      throw new Error(`${file}: duplicate canonical URL ${loc}`);
    }
    seenUrls.add(loc);
    const lastmod = await resolveLastMod(html, file, root);
    pages.push({ file, loc, lastmod });
  }
  return pages;
}

export function buildSitemap(pages) {
  const entries = pages.map(
    ({ loc, lastmod }) => `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${lastmod}</lastmod>\n  </url>`
  );
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...entries,
    '</urlset>',
    ''
  ].join('\n');
}

async function main() {
  const pages = await discoverIndexablePages(ROOT);
  const xml = buildSitemap(pages);
  await writeFile(join(ROOT, 'sitemap.xml'), xml, 'utf8');
  console.log(`Wrote sitemap.xml with ${pages.length} indexable URLs.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => {
    console.error(`Failed to generate sitemap.xml: ${error.message}`);
    process.exit(1);
  });
}
