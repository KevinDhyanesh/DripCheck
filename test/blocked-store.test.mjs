import test from 'node:test';
import assert from 'node:assert/strict';
import { productPage } from '../server.mjs';
import { importProduct } from '../public/api-client.mjs';

const product = 'https://shop.example/products/tee';
const sizing = '<table><tr><th>Size</th><th>Chest (cm)</th></tr><tr><td>S</td><td>100</td></tr><tr><td>M</td><td>106</td></tr></table>';

test('a product page the browser fetched is read without fetching it again', async () => {
  const p = await productPage(product, {}, async url => { throw new Error('server fetched ' + url); }, `<title>Tee</title>${sizing}`);
  assert.deepEqual(p.chart, [{ size: 'S', chest: '100' }, { size: 'M', chest: '106' }]);
});

test('a supplied page must still come with a public HTTPS link', async () => {
  await assert.rejects(productPage('http://shop.example/products/tee', {}, undefined, sizing), /HTTPS/);
});

test('when the store refuses the server, the browser fetches the page and sends its HTML', async () => {
  const calls = [];
  const fetcher = async (url, options = {}) => {
    calls.push(url);
    if (url === '/api/import') {
      const body = JSON.parse(options.body);
      if (typeof body.html !== 'string') return new Response(JSON.stringify({ error: 'The store blocked access', fetchInBrowser: true }), { status: 400 });
      return new Response(JSON.stringify({ title: 'Tee', got: body.html.length, url: body.url }), { status: 200 });
    }
    return new Response(`<title>Tee</title>${sizing}`, { status: 200, headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  };
  const result = await importProduct({ url: product }, fetcher);
  assert.deepEqual(calls, ['/api/import', product, '/api/import']);
  assert.equal(result.title, 'Tee');
  assert.ok(result.got > 0);
});

test('other import errors are shown as they are, with no browser fetch', async () => {
  const calls = [];
  const fetcher = async url => { calls.push(url); return new Response(JSON.stringify({ error: 'This link does not point to a product webpage.' }), { status: 400 }); };
  await assert.rejects(importProduct({ url: product }, fetcher), /product webpage/);
  assert.deepEqual(calls, ['/api/import']);
});

test('if the browser cannot fetch the page either, the store error stays', async () => {
  const fetcher = async url => url === '/api/import'
    ? new Response(JSON.stringify({ error: 'The store blocked access', fetchInBrowser: true }), { status: 400 })
    : Promise.reject(new TypeError('Failed to fetch'));
  await assert.rejects(importProduct({ url: product }, fetcher), /blocked access/);
});
