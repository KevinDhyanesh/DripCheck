// Vercel build: copy the chart reader's runtime and models, three.js and the fonts to static files at the
// same paths server.mjs serves them on. Vercel's CDN then serves them directly; a function response is
// capped at 4.5 MB, and the reader's WebAssembly runtime alone is about 15 MB.
import { copyFileSync, mkdirSync, readdirSync, rmSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { ASSETS, VENDOR } from '../server.mjs';

const out = fileURLToPath(new URL('../static/', import.meta.url));
const fonts = fileURLToPath(new URL('../public/fonts/', import.meta.url));
rmSync(out, { recursive: true, force: true });
const copy = (from, path) => { mkdirSync(dirname(join(out, path)), { recursive: true }); copyFileSync(from, join(out, path)); };
for (const [path, [file]] of Object.entries(ASSETS)) copy(file, path);
for (const [path, file] of Object.entries(VENDOR)) copy(file, path);
for (const name of readdirSync(fonts)) if (/^[a-z0-9-]+\.woff2$/.test(name)) copy(join(fonts, name), `/fonts/${name}`);
console.log(`Static files ready in ${out}`);
