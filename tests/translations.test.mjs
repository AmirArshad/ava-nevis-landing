/**
 * Checks for the translated pages. Each one is compared with its English page:
 * same sections, links, code and numbers, translated text, right spelling.
 * A new language needs its spelling rules in RULES.
 *
 *   node --test tests/translations.test.mjs
 *   node --test --test-name-pattern="fa/models.html" tests/translations.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Script, runInNewContext } from 'node:vm';
import { buildAll, buildPage, buildSuggestions, startPage } from '../scripts/build-pages.mjs';
import { LANGUAGES, ORIGIN, PAGES, TRANSLATIONS, fileOf, pathOf } from '../scripts/site.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const read = rel => readFile(join(ROOT, rel), 'utf8');

/* letter: a letter of its script, left out for languages in Latin letters.
   digits: its numbers written as in English. slips: spelling that is always wrong. */
const RULES = {
  fa: {
    letter: /[\u0621-\u06d3]/,
    digits: text => text.replace(/[۰-۹]/g, digit => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)).replace(/٫/g, '.').replace(/٬/g, ','),
    slips: [/[يكىة]/, /[٠-٩]/, /—/, /(?:^|\s)ن?می\s+[\u0621-\u06cc]/m, /[\u0621-\u06cc] ها(?:ی|یی)?(?=[\s.,،؛:]|$)/m, /[\u0621-\u06cc],/, /[\u0621-\u06cc]\s*\?/, /[\u0621-\u06cc] [،؛؟]/]
  }
};

const all = (text, pattern) => [...text.matchAll(pattern)].map(match => match[1]);
const urlOf = (language, page) => ORIGIN + pathOf(language, page).slice(1);
const decode = text => text.replace(/&nbsp;/g, ' ').replace(/&rlm;/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const body = html => html.slice(html.search(/<body[ >]/)).replace(/<script[\s\S]*?<\/script>/g, '');
const plain = html => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const numbers = (html, digits = text => text) => {
  const counts = new Map();
  for (const number of digits(plain(html)).match(/\d+(?:[.,:]\d+)*/g) || []) counts.set(number, (counts.get(number) || 0) + 1);
  return counts;
};
const meta = (html, name) => decode(html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`))?.[1] || '');
/* Where an English link should go on a translated page. */
const localised = language => href => (/^\/(?:$|#|models\.html|languages\.html|setup\.html|privacy\.html|support\.html|compare\/)/.test(href) ? `/${language}${href}` : href);
/* What belongs together in each installer row: file, link, size and both copies of the digest. */
const installersOf = html => html.split('<div class="ledger-asset">').slice(1).map(row =>
  [/<code>([^<]+)/, /href="([^"]+)"/, /(\d+ MiB)/, /<code title="SHA-256">([^<]+)/, /data-sha="([^"]+)"/].map(pattern => row.match(pattern)?.[1]));
const nodesOf = html => all(html, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).flatMap(text => { const item = JSON.parse(text); return item['@graph'] || [item]; });
const linksOf = html => all(body(html).replace(/<a [^>]*hreflang=[^>]*>|<nav class="letter-links"[\s\S]*?<\/nav>/g, ''), /<a [^>]*href="([^"]+)"/g);

for (const language of TRANSLATIONS) for (const page of PAGES) {
  const file = fileOf(language, page);
  const { dir, locale } = LANGUAGES[language];
  const rules = RULES[language];
  const inLanguage = (text, english) => (rules.letter ? rules.letter.test(text) : Boolean(text) && text !== english);
  test(`${file}: has the facts and structure of the English page`, async () => {
    const en = await read(page);
    const html = await read(file);
    assert.ok(html.includes(`<html lang="${language}"${dir === 'rtl' ? ' dir="rtl"' : ''}>`), 'language and direction');
    assert.ok(plain(body(en)).length > 1000 && plain(body(html)).length > 1000, 'the whole page is compared');
    /* The table of languages follows the alphabet of the page, see the last test. */
    const ids = source => { const found = all(body(source), / id="([^"]+)"/g); return page === 'languages.html' ? found.sort() : found; };
    assert.deepEqual(ids(html), ids(en), 'same ids in the same order');
    const blocks = source => all(body(source), /<(h[1-6]|p|li|tr|th|td|details|summary|section|article|picture|img|button)\b/g).join(' ');
    assert.equal(blocks(html), blocks(en), 'same headings, paragraphs, lists and tables');
    assert.deepEqual(linksOf(html).sort(), linksOf(en).map(localised(language)).sort(), 'same links, to the pages of this language');
    assert.deepEqual(installersOf(html), installersOf(en), 'each installer keeps its own link, size and digest');
    if (page === 'index.html') assert.equal(installersOf(en).flat().filter(Boolean).length, 25, 'five complete installer rows');
    const code = source => all(body(source), /<code[^>]*>([\s\S]*?)<\/code>/g).sort();
    assert.deepEqual(code(html), code(en), 'same file names, model names and hashes');
    const found = numbers(body(html), rules.digits);
    const missing = [...numbers(body(en))].filter(([number, count]) => (found.get(number) || 0) < count).map(([number]) => number);
    assert.deepEqual(missing, [], 'every number of the English page is there as often');
  });

  test(`${file}: is written in its language`, async () => {
    const html = await read(file);
    const visible = body(html).replace(/<code[\s\S]*?<\/code>/g, 'X').replace(/<(\w+)[^>]* lang="([^"]*)"[^>]*>[\s\S]*?<\/\1>/g, (match, tag, lang) => (lang === language ? match : 'X'));
    const piecesOf = (source, text) => [...text.split(/<[^>]+>/), ...all(source, / (?:alt|aria-label|data-caption|data-label)="([^"]+)"/g), ...all(source, /<title>([^<]+)/g),
      ...['description', 'og:title', 'og:description', 'og:image:alt', 'twitter:title', 'twitter:description', 'twitter:image:alt'].map(name => meta(source, name))].map(decode);
    const pieces = piecesOf(html, visible);
    const en = await read(page);
    const originals = new Set(piecesOf(en, body(en)).map(text => text.trim()));
    /* In Latin letters an English sentence can only be told by finding it on the English page. */
    const english = pieces.filter(text => /[A-Za-z]{2,}(?: [a-z]{2,}){2,}/.test(text) && (rules.letter || originals.has(text.trim())));
    assert.deepEqual(english, [], 'no English sentences left');
    const text = pieces.join('\n');
    const slips = rules.slips.flatMap(pattern => { const hit = text.match(pattern); return hit ? [`${pattern}: ${text.slice(Math.max(0, hit.index - 20), hit.index + 25)}`] : []; });
    assert.deepEqual(slips, [], 'letters, digits, spaces and punctuation');
    if (dir !== 'rtl') return;
    /* Without a mark, two English pieces around a comma of the page swap places on the screen. */
    const swapped = body(html).replace(/<bdi[^>]*>[\s\S]*?<\/bdi>/g, '').replace(/<[^>]+>/g, '').match(/[A-Za-z0-9)][،؛·] ?[A-Za-z0-9(].{0,20}/g) || [];
    assert.deepEqual(swapped, [], 'a comma between English words is followed by &rlm;');
  });

  test(`${file}: can be found in its language`, async () => {
    const en = await read(page);
    const html = await read(file);
    const here = urlOf(language, page);
    const there = urlOf('en', page);
    assert.ok(html.includes(`<link rel="canonical" href="${here}">`), 'canonical');
    assert.equal(meta(html, 'og:url'), here);
    assert.equal(meta(html, 'og:locale'), locale);
    for (const [name, source] of [['English', en], ['translated', html]]) {
      for (const [code, url] of [['en', there], [language, here], ['x-default', there]]) {
        assert.ok(source.includes(`<link rel="alternate" hreflang="${code}" href="${url}">`), `${name} page: hreflang ${code}`);
      }
    }
    const title = decode(html.match(/<title>([^<]+)/)[1]);
    assert.ok(title.length <= 60 && inLanguage(title, decode(en.match(/<title>([^<]+)/)[1])) && title.includes('AvaNevis'), `title: ${title.length} ${title}`);
    const description = meta(html, 'description');
    assert.ok(description.length >= 100 && description.length <= 160 && inLanguage(description, meta(en, 'description')), `description: ${description.length}`);
    for (const name of ['og:title', 'og:description', 'twitter:title', 'twitter:description']) assert.ok(inLanguage(meta(html, name), meta(en, name)), name);
    const nodes = nodesOf(html);
    const facts = (list, code) => list.map(node => [node['@type'], node['@id'], node.url, node.datePublished, node.dateModified, node.softwareVersion, node.downloadUrl, node.screenshot,
      node['@type'] === 'WebPage' ? node.inLanguage.replace('en-GB', 'en') === code : node.inLanguage]);
    assert.deepEqual(facts(nodes, language), facts(nodesOf(startPage(en, language)).map(node => (node['@type'] === 'WebSite' ? { ...node, inLanguage: ['en-GB', ...TRANSLATIONS] } : node)), language), 'structured data has the parts, dates and addresses of the English page');
    const main = nodes.find(node => ['WebPage', 'SoftwareApplication'].includes(node['@type']));
    assert.equal(main.url, here);
    assert.ok(inLanguage(main.description, meta(en, 'description')), 'structured description');
    const faq = nodes.find(node => node['@type'] === 'FAQPage');
    if (faq) {
      const section = html.match(/<section[^>]* id="faq"[\s\S]*?<\/section>/)[0];
      const shown = [...section.matchAll(/<summary>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>/g)].map(match => [match[1], match[2]].map(text => decode(text.replace(/<[^>]+>/g, ''))));
      assert.deepEqual(faq.mainEntity.map(item => [item.name, item.acceptedAnswer.text]), shown, 'FAQ data matches the page');
    }
  });
}

for (const language of TRANSLATIONS) {
  test(`${language}: pages have their own titles and descriptions`, async () => {
    const pages = await Promise.all(PAGES.map(page => read(fileOf(language, page))));
    for (const pattern of [/<title>([^<]+)/, /<meta name="description" content="([^"]+)/]) {
      assert.equal(new Set(pages.map(html => html.match(pattern)[1])).size, PAGES.length, String(pattern));
    }
  });

  test(`${language}: the sitemap and the crawler files list every page`, async () => {
    const [sitemap, english, translated] = await Promise.all(['sitemap.xml', 'llms.txt', fileOf(language, 'llms.txt')].map(read));
    for (const page of PAGES) {
      const url = urlOf(language, page);
      assert.ok(sitemap.includes(`<loc>${url}</loc>`), `sitemap: ${url}`);
      assert.ok(translated.includes(`](${url})`), `${language}/llms.txt: ${url}`);
    }
    assert.ok(english.includes(`](${ORIGIN}${language}/)`), 'llms.txt links to the home page');
    assert.ok(english.includes(`](${ORIGIN}${language}/llms.txt)`), 'llms.txt links to the translated one');
  });

  test(`${language}: the list of languages follows the alphabet of the page`, async () => {
    const html = await read(fileOf(language, 'languages.html'));
    const rows = [...html.matchAll(/<tr id="([^"]+)"><th scope="row">([^<(]+)/g)].map(match => ({ id: match[1], name: match[2].trim() }));
    assert.equal(rows.length, 70);
    assert.deepEqual(rows.map(row => row.name), rows.map(row => row.name).sort(new Intl.Collator(language).compare), 'rows');
    const first = rows.filter((row, i) => row.name[0] !== rows[i - 1]?.name[0]).map(row => [row.id, row.name[0]]);
    const links = html.match(/<nav class="letter-links"[\s\S]*?<\/nav>/)[0];
    assert.deepEqual([...links.matchAll(/href="#([^"]+)">([^<]+)/g)].map(match => [match[1], match[2]]), first, 'one link for each first letter');
    const data = [...html.matchAll(/"position":(\d+),"item":\{"@type":"Language","name":"[^"]+".*?#([^"]+)"/g)].map(match => [Number(match[1]), match[2]]);
    assert.deepEqual(data, rows.map((row, i) => [i + 1, row.id]), 'structured data');
  });
}

test('the shared parts are up to date (if this fails, run npm run pages)', async () => {
  const files = await buildAll();
  assert.equal(files.length, Object.keys(LANGUAGES).length * PAGES.length + 2);
  assert.deepEqual(files.filter(({ before, after }) => before !== after).map(({ file }) => file), []);
});

test('every language has all shared words and the text that main.js writes', async () => {
  const source = (await read('main.js')).match(/var TEXT = (\{[\s\S]*?\n  \});/)[1];
  const texts = JSON.parse(JSON.stringify(runInNewContext(`(${source})`)));
  const shape = value => (typeof value === 'string' ? value.length > 0 : Object.fromEntries(Object.entries(value).map(([key, item]) => [key, shape(item)])));
  const facts = text => text.match(/v[\d.]+|\d+ MiB/g);
  assert.deepEqual(Object.keys(texts), Object.keys(LANGUAGES));
  for (const language of TRANSLATIONS) {
    assert.ok(RULES[language], `${language}: spelling rules in this file`);
    assert.deepEqual(shape(texts[language]), shape(texts.en), `${language}: main.js`);
    for (const [os, { note }] of Object.entries(texts.en.downloads)) {
      assert.deepEqual(facts(texts[language].downloads[os].note), facts(note), `${language}: version and size for ${os}`);
    }
    const { offer, dismiss, ...words } = LANGUAGES[language];
    assert.ok(offer && dismiss, `${language}: words of the suggestion`);
    assert.deepEqual(shape(words), shape(LANGUAGES.en), `${language}: words in site.mjs`);
  }
});

test('the suggestions in lang.js survive quotes and region codes', async () => {
  const words = { offer: "l'offre \"x\"", dismiss: 'x', dir: 'ltr' };
  LANGUAGES['pt-BR'] = words;
  TRANSLATIONS.push('pt-BR');
  try {
    const script = buildSuggestions(await read('lang.js'));
    new Script(script);
    const made = runInNewContext(`(${script.match(/var SUGGESTION = (\{[\s\S]*?\n  \});/)[1]})`);
    assert.equal(made['pt-BR'].text, words.offer);
  } finally {
    TRANSLATIONS.pop();
    delete LANGUAGES['pt-BR'];
  }
});

test('a new language starts with its own addresses, links and pictures', async () => {
  const sponsors = (await read('index.html')).includes('github.com/sponsors/');
  LANGUAGES.xx = { ...LANGUAGES.en, locale: 'xx_XX', name: 'Trial' };
  try {
    for (const page of PAGES) {
      const en = await read(page);
      const html = buildPage(startPage(en, 'xx'), 'xx', page, { version: '1.0.0', sponsors });
      const home = page === 'index.html' ? '' : '/xx/';
      const wanted = linksOf(en).map(localised('xx')).map(href => href.replace(/\/v[\d.]+(?=\/docs|$)/, '/v1.0.0'));
      assert.deepEqual(linksOf(html).map(href => href.replace(/\/v[\d.]+(?=\/docs|$)/, '/v1.0.0')).sort(), wanted.sort(), `${page}: links`);
      assert.ok(html.includes(`href="${home}#download"`), `${page}: download link`);
      assert.deepEqual(all(html, /(?:src|srcset)="([^"]+)"/g).filter(path => !path.startsWith('/')), [], `${page}: paths from the root`);
      assert.deepEqual(all(html, /(?:src|srcset)="([^"]+-(?:desktop|mobile)\.png)"/g).filter(path => !path.startsWith('/assets/xx/')), [], `${page}: pictures`);
      const nodes = nodesOf(html);
      for (const node of nodes.filter(item => ['WebSite', 'Organization'].includes(item['@type']))) assert.equal(node.url, ORIGIN, `${page}: ${node['@type']}`);
      const main = nodes.find(node => ['WebPage', 'SoftwareApplication'].includes(node['@type']));
      assert.equal(main.url, urlOf('xx', page), `${page}: structured data`);
      assert.ok(html.includes(`<link rel="canonical" href="${main.url}">`), `${page}: canonical`);
      if (page === 'index.html') assert.deepEqual([main.downloadUrl, main.screenshot], [`${ORIGIN}xx/#download`, `${ORIGIN}assets/xx/hero-history-desktop.png`]);
      /* Text between the shared parts is never touched, whatever it holds. */
      const own = source => source.slice(source.search(/<main[ >]/), source.lastIndexOf('</main>'));
      const odd = en.replace(/<main[^>]*>/, '$&<!-- </main> --><p>KEEP</p>');
      assert.equal(own(buildPage(odd, 'en', page, { version: '1.0.0', sponsors })), own(odd), `${page}: own text`);
    }
  } finally {
    delete LANGUAGES.xx;
  }
});
