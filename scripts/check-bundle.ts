import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

const javascriptBudget = 215 * 1024;
const basePath = process.env.PAGES_BASE_PATH ?? '';
const html = readFileSync('out/index.html', 'utf8');
const scripts = new Set(
  Array.from(html.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g), match => match[1]),
);
assert.ok(scripts.size > 0, 'No homepage scripts found in the production export.');

let javascriptBytes = 0;
for (const script of scripts) {
  const prefix = basePath + '/_next/';
  assert.ok(script.startsWith(prefix), `Unexpected homepage script URL: ${script}`);
  const asset = script.slice(prefix.length);
  assert.match(asset, /^static\/[\w./-]+\.js$/);
  assert.ok(!asset.split('/').includes('..'), `Invalid script path: ${script}`);
  javascriptBytes += gzipSync(readFileSync(join('out', '_next', asset))).byteLength;
}

const kib = (bytes: number) => (bytes / 1024).toFixed(1);
console.log(`Homepage JavaScript: ${kib(javascriptBytes)} KiB gzip across ${scripts.size} files (budget: ${kib(javascriptBudget)} KiB).`);
console.log(`Homepage HTML: ${kib(gzipSync(html).byteLength)} KiB gzip, including inline data and scripts.`);
if (javascriptBytes > javascriptBudget) {
  console.warn(`::warning::Homepage JavaScript exceeds the gzip budget by ${kib(javascriptBytes - javascriptBudget)} KiB.`);
}
