import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Readable } from 'node:stream';

// Hosted mode is decided when the server module loads, so set it first. Each test file runs in its own process.
process.env.PUBLIC_HOSTS = 'dripcheck.example.com';
const { handleRequest } = await import('../server.mjs');

async function get(url, headers = {}) {
  const req = Readable.from([]);
  Object.assign(req, { url, method: 'GET', headers: { host: 'dripcheck.example.com', ...headers }, socket: { remoteAddress: '203.0.113.9' } });
  let status, sent;
  await handleRequest(req, { writeHead(code, h) { status = code; sent = h; }, end() {} });
  return { status, headers: sent };
}

test('hosted pages and scripts are revalidated every time, so a deploy never mixes old and new files', async () => {
  for (const path of ['/', '/style.css', '/studio.js', '/app.js']) {
    const first = await get(path);
    assert.equal(first.status, 200, path);
    assert.equal(first.headers['Cache-Control'], 'no-cache', path);
    assert.match(first.headers.ETag, /^"[\w-]{16}"$/, path);
    const again = await get(path, { 'if-none-match': first.headers.ETag });
    assert.equal(again.status, 304, `${path} unchanged answers 304`);
    const stale = await get(path, { 'if-none-match': '"an-older-version"' });
    assert.equal(stale.status, 200, `${path} changed answers in full`);
  }
});
