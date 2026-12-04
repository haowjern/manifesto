import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const basePath = process.env.PAGES_BASE_PATH ?? '';
const origin = process.env.SITE_ORIGIN;
assert.ok(origin, 'Set SITE_ORIGIN to the HTTPS origin used for the build.');
const home = new URL(basePath + '/', origin).href;

const html = readFileSync('out/index.html', 'utf8');
assert.match(html, /<html lang="en">/);
assert.match(html, /<title>[^<]+<\/title>/);
assert.match(html, /<meta name="description" content="[^"]+"/);
assert.ok(html.includes(`<link rel="canonical" href="${home}"`));
assert.ok(html.includes(`<meta property="og:url" content="${home}"`));
const imageUrl = new URL('social-card.png', home).href;
assert.ok(html.includes(`<meta property="og:image" content="${imageUrl}"`));
assert.ok(html.includes(`<meta name="twitter:image" content="${imageUrl}"`));
assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image"'));
const image = readFileSync('out/social-card.png');
assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
assert.equal(image.readUInt32BE(16), 1200);
assert.equal(image.readUInt32BE(20), 630);
assert.doesNotMatch(html, /<meta name="robots" content="[^"]*noindex/);
assert.match(html, /<h1>[^<]+<\/h1>/);
assert.match(html, /<details id="ge\d+-[^"]+"/, 'Pledges should be rendered in the exported HTML.');

const repository = process.env.TRACKER_REPOSITORY ?? process.env.GITHUB_REPOSITORY;
const projectRepository = JSON.parse(readFileSync('package.json', 'utf8')).repository.url as string;
const githubUrl = repository ? `https://github.com/${repository}` : projectRepository.replace(/\.git$/, '');
assert.ok(html.includes(`href="${githubUrl}">View on GitHub</a>`));
assert.ok(html.includes(`href="${githubUrl}/issues/new?template=evidence.yml">Submit evidence</a>`));

const alias = readFileSync('out/en/index.html', 'utf8');
assert.match(alias, /<meta name="robots" content="noindex, follow"/);
assert.ok(alias.includes(`<link rel="canonical" href="${home}"`));

const notFound = readFileSync('out/404.html', 'utf8');
assert.match(notFound, /<meta name="robots" content="noindex/);
assert.ok(notFound.includes(`href="${basePath}/">Back to the pledge tracker</a>`));

const sitemap = readFileSync('out/sitemap.xml', 'utf8');
const methodology = new URL('methodology/', home).href;
const methodologyHtml = readFileSync('out/methodology/index.html', 'utf8');
assert.ok(html.includes(`href="${basePath}/methodology/"`));
assert.ok(methodologyHtml.includes(`<link rel="canonical" href="${methodology}"`));
assert.ok(sitemap.includes(`<loc>${methodology}</loc>`));
const updates = new URL('updates/', home).href;
const updatesHtml = readFileSync('out/updates/index.html', 'utf8');
assert.ok(updatesHtml.includes(`<link rel="canonical" href="${updates}"`));
assert.ok(sitemap.includes(`<loc>${updates}</loc>`));
assert.ok(!sitemap.includes(`<loc>${home}en/updates/</loc>`));
assert.ok(sitemap.includes(`<loc>${home}</loc>`));
assert.ok(!sitemap.includes(`<loc>${home}en/`));
assert.ok(readFileSync('out/robots.txt', 'utf8').includes(`Sitemap: ${home}sitemap.xml`));

console.log('Verified indexable HTML, canonical URL, social card, sitemap, and English alias.');
