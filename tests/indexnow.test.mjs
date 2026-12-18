import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { selectUrls, submit } from '../scripts/indexnow.mjs';

const site = 'https://avanevis.com/';
const xml = readFileSync(new URL('../sitemap.xml', import.meta.url), 'utf8');
const key = '1234567890abcdef';

test('IndexNow selects canonical URLs for initial, unrelated and HTML changes', () => {
  const all = selectUrls(null, xml);
  assert.equal(all.length, new Set(xml.match(/<loc>.*?<\/loc>/g)).size);
  assert.deepEqual(selectUrls(xml, xml, ['README.md', '404.html']), []);
  assert.deepEqual(selectUrls(xml, xml, ['index.html', 'compare/index.html', 'compare/otter.html']),
    [site, site + 'compare/', site + 'compare/otter.html']);
});

test('IndexNow includes both sides of a URL move and rejects foreign hosts', () => {
  const old = xml.replace('setup.html', 'old.html');
  assert.deepEqual(selectUrls(old, xml, []), [site + 'setup.html', site + 'old.html']);
  assert.throws(() => selectUrls(null, xml.replace(site, 'https://avanevis.com.example/')), /Invalid/);
});

test('IndexNow sends one batch with a public key location and handles accepted responses', async () => {
  for (const status of [200, 202]) {
    const result = await submit([site], key, async (endpoint, options) => {
      assert.equal(endpoint, 'https://api.indexnow.org/indexnow');
      assert.equal(options.method, 'POST');
      assert.deepEqual(JSON.parse(options.body), {
        host: 'avanevis.com', key, keyLocation: site + key + '.txt', urlList: [site],
      });
      return new Response(null, { status });
    });
    assert.equal(result, status);
  }
});

test('IndexNow skips empty batches and fails visibly on rejection', async () => {
  await submit([], key, () => assert.fail('Unexpected submission'));
  await assert.rejects(submit([site], key, async () => new Response('Invalid key', { status: 403 })), /403/);
});
