/**
 * Writes the parts that all pages share: head tags, header, phone menu, footer,
 * the table of languages on translated pages, the suggestions in lang.js and the
 * sitemap. Everything between them is written by hand and stays as it is.
 *
 *   npm run pages           write
 *   npm run pages -- --check  only say what is out of date
 *
 * The result is committed: the site has no build step on the server.
 * Words and languages are in site.mjs, the version in package.json.
 */

import { existsSync } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { LANGUAGES, NO_SPONSORS, ORIGIN, PAGES, TRANSLATIONS, fileOf, pathOf } from './site.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REPO = 'https://github.com/AmirArshad/ava-nevis';
const SPONSORS = 'https://github.com/sponsors/AmirArshad';
const NEW_TAB = 'target="_blank" rel="noopener"';
const GLOBE = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true" focusable="false"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><path d="M3 12h18"/></svg>';

/* Replaces one part of a file. A part that is missing or there twice is an error, never a silent skip. */
function swap(text, pattern, make, what) {
  const found = [...text.matchAll(new RegExp(pattern, 'g'))];
  if (found.length !== 1) throw new Error(`${what}: found ${found.length} times`);
  return text.slice(0, found[0].index) + make(found[0]) + text.slice(found[0].index + found[0][0].length);
}

export function buildPage(html, language, page, { version, sponsors }) {
  const words = LANGUAGES[language];
  const others = Object.keys(LANGUAGES).filter(code => code !== language);
  const file = fileOf(language, page);
  const here = pathOf(language, page);
  const home = pathOf(language, 'index.html');
  const url = path => ORIGIN + path.slice(1);
  const base = language === 'en' ? '../'.repeat(page.split('/').length - 1) : '/';
  const picture = url(`/assets/${language === 'en' ? '' : `${language}/`}og-image.png`);
  const part = (pattern, make, name) => { html = swap(html, pattern, make, `${file}: ${name}`); };

  part(/<html [^>]*>/, () => `<html lang="${language}"${words.dir === 'rtl' ? ' dir="rtl"' : ''}>`, 'html');
  part(/<link rel="canonical"[\s\S]*?(?=<meta name="theme-color")/, () => [
    `<link rel="canonical" href="${url(here)}">`,
    ...Object.keys(LANGUAGES).map(code => `<link rel="alternate" hreflang="${code}" href="${url(pathOf(code, page))}">`),
    `<link rel="alternate" hreflang="x-default" href="${url(pathOf('en', page))}">`,
    `<link rel="describedby" type="text/markdown" href="${url(home)}llms.txt">`, ''].join('\n'), 'canonical and alternates');
  part(/<meta property="og:locale"[\s\S]*?(?=<meta property="og:title")/, () => [
    `<meta property="og:locale" content="${words.locale}">`,
    ...others.map(code => `<meta property="og:locale:alternate" content="${LANGUAGES[code].locale}">`), ''].join('\n'), 'og:locale');
  part(/<meta property="og:url" content="[^"]*">/, () => `<meta property="og:url" content="${url(here)}">`, 'og:url');
  part(/<meta property="og:image" content="[^"]*">/, () => `<meta property="og:image" content="${picture}">`, 'og:image');
  part(/<meta name="twitter:image" content="[^"]*">/, () => `<meta name="twitter:image" content="${picture}">`, 'twitter:image');
  if (page === 'index.html') {
    part(/("@type": "WebSite",[^}]*?"inLanguage": )(?:"[^"]*"|\[[^\]]*\])/, ([, before]) =>
      `${before}[${['en-GB', ...TRANSLATIONS].map(code => `"${code}"`).join(', ')}]`, 'languages of the site');
  }
  part(/<link rel="icon" [\s\S]*?<link rel="stylesheet" href="[^"]*">/, () => `<link rel="icon" href="${base}assets/favicon.ico" sizes="any">
<link rel="icon" href="${base}assets/logo-hasht-compact.svg" type="image/svg+xml">
<link rel="icon" href="${base}assets/icon-32.png" type="image/png" sizes="32x32">
<link rel="icon" href="${base}assets/icon-16.png" type="image/png" sizes="16x16">
<link rel="apple-touch-icon" href="${base}assets/icon-256.png">
<link rel="manifest" href="${base}manifest.webmanifest">
<link rel="stylesheet" href="${base}styles.css">`, 'icons and stylesheet');

  const start = page === 'index.html' ? '' : home;
  const menu = [[`${start}#privacy`, words.privacy], [`${start}#how-it-works`, words.how], [`${start}#faq`, words.faq],
    ...['models', 'languages', 'setup'].map(name => [pathOf(language, `${name}.html`), words[name]])]
    .map(([href, text]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ''}>${text}</a>`);
  const sponsor = (slot, link) => (NO_SPONSORS.has(page) ? null : (sponsors ? link : `<!-- sponsors:${slot} -->`));
  part(/<a class="skip-link" href="(#[^"]+)">[\s\S]*?(?=<main[ >])/, ([, target]) => `<a class="skip-link" href="${target}">${words.skip}</a>

<header class="site-nav" id="top">
  <div class="site-nav-inner">
    <a class="brand" href="${start || '#top'}">
      <img src="${base}assets/logo-hasht.svg" alt="" width="48" height="48">
      AvaNevis
    </a>
    <nav class="nav-links" aria-label="${words.primary}">
      ${menu.join('\n      ')}
    </nav>
    <div class="nav-actions">
      <details class="nav-lang" id="site-language">
        <summary aria-label="${words.language}${words.separator}${words.name}">${GLOBE}<span>${words.name}</span></summary>
        <nav class="lang-list" aria-label="${words.language}">
          ${Object.entries(LANGUAGES).map(([code, { name }]) => (code === language
    ? `<span aria-current="page" lang="${code}">${name}</span>`
    : `<a href="${pathOf(code, page)}" hreflang="${code}" lang="${code}">${name}</a>`)).join('\n          ')}
        </nav>
      </details>
      ${[sponsor('nav', `<a class="nav-sponsor" href="${SPONSORS}" ${NEW_TAB}>${words.sponsor}</a>`),
    `<a class="nav-github" href="${REPO}" ${NEW_TAB}>GitHub</a>`,
    `<a class="btn btn-ghost btn-small nav-download" href="${start}#download">${words.download}</a>`].filter(Boolean).join('\n      ')}
      <button class="menu-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="${words.menu}">
        <span></span><span></span><span></span>
      </button>
    </div>
  </div>
</header>
<nav class="mobile-menu" id="mobile-menu" aria-label="${words.mobile}">
  ${[...menu,
    `<a href="${REPO}" ${NEW_TAB}>GitHub</a>`,
    sponsor('mobile-nav', `<a href="${SPONSORS}" ${NEW_TAB}>${words.support}</a>`)].filter(Boolean).join('\n  ')}
</nav>
<script src="/lang.js"${language === 'en' ? '' : ' defer'}></script>

`, 'header');

  const link = (href, text, more = '') => `<a class="text-link" href="${href}"${more}>${text}</a>`;
  const outside = (href, text) => link(href, text, ` ${NEW_TAB}`);
  part(/<\/main>\s*<footer class="site-footer"[\s\S]*$/, () => `</main>

<footer class="site-footer" id="footer">
  <div class="wrap">
    <nav class="footer-links" aria-label="${words.footer}">
      ${[outside(REPO, 'GitHub'), outside(`${REPO}/releases`, words.releases), sponsor('footer', outside(SPONSORS, words.support)),
    ...[['models'], ['languages'], ['setup'], ['privacy'], ['support', 'help']].map(([name, word = name]) => link(pathOf(language, `${name}.html`), words[word])),
    link(pathOf(language, 'compare/index.html'), words.compare),
    outside(`${REPO}/tree/v${version}/docs`, words.docs), outside(`${REPO}/releases/tag/v${version}`, words.changelog),
    ...others.map(code => link(pathOf(code, page), LANGUAGES[code].name, ` hreflang="${code}" lang="${code}"`)),
    link('mailto:support@avanevis.com', 'support@avanevis.com')].filter(Boolean).join('\n      ')}
    </nav>
    ${page === 'index.html' ? `<p>${words.licence} ${words.cookies}</p>` : `<p>${words.licence}</p>\n    <p>${words.cookies}</p>`}
  </div>
</footer>

<script src="${base}main.js"></script>
</body>
</html>
`, 'footer');
  return html;
}

const ROW = /<tr id="([^"]+)"><th scope="row">(.*?)(?: <small>([^<]*)<\/small>)?<\/th><td>([^<]*)<\/td><td>([^<]*)<\/td><\/tr>/g;
const ITEM = /\{"@type":"ListItem","position":\d+,"item":\{"@type":"Language","name":"[^"]*",("alternateName":\[[^\]]*\]),"url":"[^"#]*#([^"]+)"\}\}/g;

/* Names come from the translated page; model, speaker labels and warnings from the English one; the order from the alphabet. */
export function buildLanguageTable(html, english, language) {
  const words = LANGUAGES[language];
  const file = fileOf(language, 'languages.html');
  const names = new Map([...html.matchAll(ROW)].map(([, id, name]) => [id, name]));
  const other = new Map([...html.matchAll(ITEM)].map(([, alternate, id]) => [id, alternate]));
  /* A new page still has the English warning. */
  for (const [, id, , note] of html.matchAll(ROW)) {
    if (note && ![words.mistakes, LANGUAGES.en.mistakes].includes(note)) throw new Error(`${file}: unknown note for ${id}: ${note}`);
  }
  const plain = name => name.replace(/ ?<[\s\S]*$/, '');
  const rows = [...english.matchAll(ROW)].map(([source, id, , , model, speakers]) => {
    const kind = Object.entries(LANGUAGES.en.speakers).find(([, text]) => text === speakers)?.[0];
    if (!names.has(id) || !other.has(id)) throw new Error(`${file}: add a row and a list item for ${id}`);
    if (!kind) throw new Error(`languages.html: unknown value for speaker names: ${speakers}`);
    return { id, name: names.get(id), model, speakers: words.speakers[kind], weak: source.includes(LANGUAGES.en.mistakes) };
  });
  if (!rows.length || rows.length !== names.size || rows.length !== other.size) throw new Error(`${file}: ${names.size} rows and ${other.size} list items for ${rows.length} languages`);
  const { compare } = new Intl.Collator(language);
  rows.sort((a, b) => compare(plain(a.name), plain(b.name)));

  const first = new Map();
  for (const { id, name } of rows) {
    const letter = [...name][0];
    if (!first.has(letter)) first.set(letter, id);
  }
  html = swap(html, /(<table [^>]*language-table">[\s\S]*?<tbody>\n)[\s\S]*?(\n *<\/tbody>)/, ([, before, after]) => before + rows.map(row =>
    `        <tr id="${row.id}"><th scope="row">${row.name}${row.weak ? ` <small>${words.mistakes}</small>` : ''}</th><td>${row.model}</td><td>${row.speakers}</td></tr>`).join('\n') + after, `${file}: table`);
  html = swap(html, /("itemListElement": \[\n)[\s\S]*?(\n *\]\n)/, ([, before, after]) => before + rows.map((row, i) =>
    `      {"@type":"ListItem","position":${i + 1},"item":{"@type":"Language","name":"${plain(row.name)}",${other.get(row.id)},"url":"${ORIGIN}${file}#${row.id}"}}`).join(',\n') + after, `${file}: list`);
  return swap(html, /(<nav class="letter-links"[^>]*>)[\s\S]*?(<\/nav>)/, ([, before, after]) =>
    before + [...first].map(([letter, id]) => `<a href="#${id}">${letter}</a>`).join(' ') + after, `${file}: letters`);
}

/* A new translation starts as the English page with the links, addresses and pictures of its language. */
export function startPage(html, language) {
  return html
    .replace(/href="(\/(?:#[^"]*|(?:models|languages|setup|privacy|support)\.html[^"]*|compare\/[^"]*)?)"/g, `href="/${language}$1"`)
    .replace(/((?:src|srcset)=")(?:\.\.\/)?assets\/(?=[^"]*-(?:desktop|mobile)\.png)/g, `$1/assets/${language}/`)
    .replace(/((?:src|srcset|href)=")(?:\.\.\/)?assets\//g, '$1/assets/')
    .replace(/"inLanguage": "en-GB"/g, `"inLanguage": "${language}"`)
    .replace(/"(@id|url|item)": ?"https:\/\/avanevis\.com\/((?:models|languages|setup|privacy|support)\.html|compare\/[^"#]*)?(#(?:page|breadcrumb|faq)|)"/g,
      (match, key, path = '', id) => `"${key}": "${ORIGIN}${language}/${path}${id}"`)
    /* The site and its maker are the same in every language. */
    .replace(/("@id": "https:\/\/avanevis\.com\/#(?:website|org)",\s*"name": "[^"]*",\s*"url": ")[^"]*/g, `$1${ORIGIN}`)
    .replace(/("downloadUrl": "https:\/\/avanevis\.com\/)(?=#)/, `$1${language}/`)
    .replace(/("screenshot": "https:\/\/avanevis\.com\/assets\/)/, `$1${language}/`);
}

export function buildSitemap(sitemap) {
  const dates = new Map([...sitemap.matchAll(/<loc>([^<]+)<\/loc>\s*<lastmod>([^<]+)</g)].map(match => [match[1], match[2]]));
  const entries = Object.keys(LANGUAGES).flatMap(language => PAGES.map(page => {
    const loc = ORIGIN + pathOf(language, page).slice(1);
    const date = dates.get(loc) || dates.get(ORIGIN + pathOf('en', page).slice(1));
    if (!date) throw new Error(`sitemap.xml: no date for ${loc}`);
    return `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${date}</lastmod>\n  </url>`;
  }));
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;
}

export function buildSuggestions(script) {
  return swap(script, /  var SUGGESTION = \{\n[\s\S]*?\n  \};/, () => `  var SUGGESTION = {\n${TRANSLATIONS.map(code => {
    const { offer, dismiss, dir } = LANGUAGES[code];
    return `    ${JSON.stringify(code)}: ${JSON.stringify({ text: offer, close: dismiss, dir })}`;
  }).join(',\n')}\n  };`, 'lang.js: suggestions');
}

/* Every generated file with its present and its right content. edits: files changed but not yet written. */
export async function buildAll(root = ROOT, { edits = new Map(), sponsors = existsSync(join(root, '.github/FUNDING.yml')) } = {}) {
  const read = async rel => edits.get(rel) ?? readFile(join(root, rel), 'utf8');
  const { version } = JSON.parse(await read('package.json'));
  const facts = { version, sponsors };
  const files = [];
  for (const language of Object.keys(LANGUAGES)) {
    for (const page of PAGES) {
      const file = fileOf(language, page);
      const english = await read(page);
      const before = existsSync(join(root, file)) ? await read(file) : null;
      let after = buildPage(before ?? startPage(english, language), language, page, facts);
      if (page === 'languages.html' && language !== 'en') after = buildLanguageTable(after, english, language);
      files.push({ file, before, after });
    }
  }
  for (const [file, build] of [['lang.js', buildSuggestions], ['sitemap.xml', buildSitemap]]) {
    const before = await read(file);
    files.push({ file, before, after: build(before) });
  }
  return files;
}

async function main() {
  const stale = (await buildAll()).filter(({ before, after }) => before !== after);
  if (process.argv.includes('--check')) {
    if (stale.length) throw new Error(`out of date: ${stale.map(({ file }) => file).join(', ')}. Run npm run pages`);
    return;
  }
  for (const { file, after } of stale) {
    await mkdir(dirname(join(ROOT, file)), { recursive: true });
    await writeFile(join(ROOT, file), after);
  }
  console.log(stale.length ? `Wrote ${stale.map(({ file, before }) => file + (before === null ? ' (new, still in English)' : '')).join(', ')}` : 'Every page is up to date.');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch(error => { console.error(error.message); process.exitCode = 1; });
}
