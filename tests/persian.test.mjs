/**
 * Checks for the Persian pages in fa/. Each one is compared with its English page:
 * same sections, links, code and numbers, translated text, Persian spelling.
 *
 *   node --test tests/persian.test.mjs
 *   node --test --test-name-pattern="fa/models.html" tests/persian.test.mjs
 */

import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { join, dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ORIGIN = 'https://avanevis.com/';
const read = rel => readFile(join(ROOT, rel), 'utf8');
const PAGES = ['index.html', 'models.html', 'languages.html', 'setup.html', 'privacy.html',
  'compare/index.html', 'compare/otter.html', 'compare/granola.html', 'compare/fireflies.html',
  'compare/macwhisper.html', 'compare/fathom.html'];
const LETTER = /[\u0621-\u06d3]/;

const all = (text, pattern) => [...text.matchAll(pattern)].map(match => match[1]);
const urlOf = page => page.replace(/index\.html$/, '');
const decode = text => text.replace(/&nbsp;/g, ' ').replace(/&rlm;/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
const body = html => html.slice(html.search(/<body[ >]/)).replace(/<script[\s\S]*?<\/script>/g, '');
const plain = html => decode(html.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim();
const latinDigits = text => text.replace(/[۰-۹]/g, digit => '۰۱۲۳۴۵۶۷۸۹'.indexOf(digit)).replace(/٫/g, '.').replace(/٬/g, ',');
const numbers = html => {
  const counts = new Map();
  for (const number of latinDigits(plain(html)).match(/\d+(?:[.,:]\d+)*/g) || []) counts.set(number, (counts.get(number) || 0) + 1);
  return counts;
};
const meta = (html, name) => decode(html.match(new RegExp(`<meta (?:name|property)="${name}" content="([^"]*)"`))?.[1] || '');
/* Where an English link should go on a Persian page. */
const localised = href => (/^\/(?:$|#|models\.html|languages\.html|setup\.html|privacy\.html|compare\/)/.test(href) ? `/fa${href}` : href);
const linksOf = html => all(body(html).replace(/<a [^>]*hreflang=[^>]*>|<nav class="letter-links"[\s\S]*?<\/nav>/g, ''), /<a [^>]*href="([^"]+)"/g);

for (const page of PAGES) {
  test(`fa/${page}: has the facts and structure of the English page`, async () => {
    const en = await read(page);
    const fa = await read(`fa/${page}`);
    assert.match(fa, /<html lang="fa" dir="rtl">/, 'language and direction');
    assert.ok(plain(body(en)).length > 1000 && plain(body(fa)).length > 1000, 'the whole page is compared');
    /* The table of languages follows the alphabet of the page, see the last test. */
    const ids = html => { const found = all(body(html), / id="([^"]+)"/g); return page === 'languages.html' ? found.sort() : found; };
    assert.deepEqual(ids(fa), ids(en), 'same ids in the same order');
    const blocks = html => all(body(html), /<(h[1-6]|p|li|tr|th|td|details|summary|section|article|picture|img|button)\b/g).join(' ');
    assert.equal(blocks(fa), blocks(en), 'same headings, paragraphs, lists and tables');
    assert.deepEqual(linksOf(fa).sort(), linksOf(en).map(localised).sort(), 'same links, to the Persian pages');
    const code = html => all(body(html), /<code[^>]*>([\s\S]*?)<\/code>/g).sort();
    assert.deepEqual(code(fa), code(en), 'same file names, model names and hashes');
    const found = numbers(body(fa));
    const missing = [...numbers(body(en))].filter(([number, count]) => (found.get(number) || 0) < count).map(([number]) => number);
    assert.deepEqual(missing, [], 'every number of the English page is there as often');
  });

  test(`fa/${page}: is written in Persian`, async () => {
    const fa = await read(`fa/${page}`);
    const visible = body(fa).replace(/<code[\s\S]*?<\/code>/g, 'X').replace(/<(\w+)[^>]* lang="(?!fa)[^"]*"[^>]*>[\s\S]*?<\/\1>/g, 'X');
    const attributes = all(fa, / (?:alt|aria-label|data-caption|data-label)="([^"]+)"/g);
    const pieces = [...visible.split(/<[^>]+>/), ...attributes, ...all(fa, /<title>([^<]+)/g),
      ...['description', 'og:title', 'og:description', 'og:image:alt', 'twitter:title', 'twitter:description', 'twitter:image:alt'].map(name => meta(fa, name))];
    const english = pieces.map(decode).filter(text => /[A-Za-z]{2,}(?: [a-z]{2,}){2,}/.test(text));
    assert.deepEqual(english, [], 'no English sentences left');
    const text = pieces.map(decode).join('\n');
    const slips = [/[يكىة]/, /[٠-٩]/, /—/, /(?:^|\s)ن?می\s+[\u0621-\u06cc]/m, /[\u0621-\u06cc] ها(?:ی|یی)?(?=[\s.,،؛:]|$)/m, /[\u0621-\u06cc],/, /[\u0621-\u06cc]\s*\?/, /[\u0621-\u06cc] [،؛؟]/]
      .flatMap(pattern => { const hit = text.match(pattern); return hit ? [`${pattern}: ${text.slice(Math.max(0, hit.index - 20), hit.index + 25)}`] : []; });
    assert.deepEqual(slips, [], 'Persian letters, digits, half-spaces and punctuation');
    /* Without a mark, two English pieces around a Persian comma swap places on the screen. */
    const swapped = body(fa).replace(/<bdi[^>]*>[\s\S]*?<\/bdi>/g, '').replace(/<[^>]+>/g, '').match(/[A-Za-z0-9)][،؛·] ?[A-Za-z0-9(].{0,20}/g) || [];
    assert.deepEqual(swapped, [], 'a comma between English words is followed by &rlm;');
  });

  test(`fa/${page}: can be found in Persian`, async () => {
    const en = await read(page);
    const fa = await read(`fa/${page}`);
    const here = `${ORIGIN}fa/${urlOf(page)}`;
    const there = ORIGIN + urlOf(page);
    assert.ok(fa.includes(`<link rel="canonical" href="${here}">`), 'canonical');
    assert.equal(meta(fa, 'og:url'), here);
    assert.equal(meta(fa, 'og:locale'), 'fa_IR');
    for (const [name, html] of [['English', en], ['Persian', fa]]) {
      for (const [language, url] of [['en', there], ['fa', here], ['x-default', there]]) {
        assert.ok(html.includes(`<link rel="alternate" hreflang="${language}" href="${url}">`), `${name} page: hreflang ${language}`);
      }
    }
    const title = decode(fa.match(/<title>([^<]+)/)[1]);
    assert.ok(title.length <= 60 && LETTER.test(title) && title.includes('AvaNevis'), `title: ${title.length} ${title}`);
    const description = meta(fa, 'description');
    assert.ok(description.length >= 100 && description.length <= 160 && LETTER.test(description), `description: ${description.length}`);
    for (const name of ['og:title', 'og:description', 'twitter:title', 'twitter:description']) assert.match(meta(fa, name), LETTER, name);
    const data = all(fa, /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g).map(text => JSON.parse(text));
    const nodes = data.flatMap(item => item['@graph'] || [item]);
    const main = nodes.find(node => ['WebPage', 'SoftwareApplication'].includes(node['@type']));
    assert.equal(main.url, here);
    assert.match(main.description, LETTER, 'structured description');
    const faq = nodes.find(node => node['@type'] === 'FAQPage');
    if (faq) {
      const section = fa.match(/<section[^>]* id="faq"[\s\S]*?<\/section>/)[0];
      const shown = [...section.matchAll(/<summary>([\s\S]*?)<\/summary>\s*<p>([\s\S]*?)<\/p>/g)].map(match => [match[1], match[2]].map(text => decode(text.replace(/<[^>]+>/g, ''))));
      assert.deepEqual(faq.mainEntity.map(item => [item.name, item.acceptedAnswer.text]), shown, 'FAQ data matches the page');
    }
  });
}

test('Persian pages have their own titles and descriptions', async () => {
  const pages = await Promise.all(PAGES.map(page => read(`fa/${page}`)));
  for (const pattern of [/<title>([^<]+)/, /<meta name="description" content="([^"]+)/]) {
    assert.equal(new Set(pages.map(html => html.match(pattern)[1])).size, PAGES.length, String(pattern));
  }
});

test('the sitemap and the crawler files list every Persian page', async () => {
  const [sitemap, english, persian] = await Promise.all(['sitemap.xml', 'llms.txt', 'fa/llms.txt'].map(read));
  for (const page of PAGES) {
    const url = `${ORIGIN}fa/${urlOf(page)}`;
    assert.ok(sitemap.includes(`<loc>${url}</loc>`), `sitemap: ${url}`);
    assert.ok(persian.includes(`](${url})`), `fa/llms.txt: ${url}`);
  }
  assert.ok(english.includes(`](${ORIGIN}fa/)`), 'llms.txt links to the Persian home page');
  assert.ok(english.includes(`](${ORIGIN}fa/llms.txt)`), 'llms.txt links to its Persian version');
});

test('the languages stand in the order of the Persian alphabet', async () => {
  const fa = await read('fa/languages.html');
  const rows = [...fa.matchAll(/<tr id="([^"]+)"><th scope="row">([^<(]+)/g)].map(match => ({ id: match[1], name: match[2].trim() }));
  assert.equal(rows.length, 70);
  assert.deepEqual(rows.map(row => row.name), rows.map(row => row.name).sort(new Intl.Collator('fa').compare), 'rows');
  const first = rows.filter((row, i) => row.name[0] !== rows[i - 1]?.name[0]).map(row => [row.id, row.name[0]]);
  const links = fa.match(/<nav class="letter-links"[\s\S]*?<\/nav>/)[0];
  assert.deepEqual([...links.matchAll(/href="#([^"]+)">([^<]+)/g)].map(match => [match[1], match[2]]), first, 'one link for each first letter');
  const data = [...fa.matchAll(/"position":(\d+),"item":\{"@type":"Language","name":"[^"]+".*?#([^"]+)"/g)].map(match => [Number(match[1]), match[2]]);
  assert.deepEqual(data, rows.map((row, i) => [i + 1, row.id]), 'structured data');
});
