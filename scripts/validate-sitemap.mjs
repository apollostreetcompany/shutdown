import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const output = fileURLToPath(new URL('../dist/', import.meta.url));
const origin = 'https://shutdownassistant.com';
const sitemap = await readFile(join(output, 'sitemap.xml'), 'utf8');
assert.match(sitemap, /^<\?xml[^>]+>\s*<urlset xmlns="http:\/\/www\.sitemaps\.org\/schemas\/sitemap\/0\.9">/);
assert.match(sitemap, /<\/urlset>\s*$/);
const locations = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(m => m[1]);
assert.equal(new Set(locations).size, locations.length, 'Duplicate sitemap URLs');
assert.ok(locations.length);
const paths = new Set(locations.map(url => new URL(url).pathname));
const analytics = [...paths].filter(path => path !== '/wizard/').sort();
const pages = new Set();
const printPaths = new Set();
const linkedPrintPaths = new Set();
const links = new Map();
let alternateCount = 0;
const errorPage = await readFile(join(output, '404.html'), 'utf8');
assert.match(errorPage, /name="robots"[^>]*noindex/);
assert.doesNotMatch(errorPage, /rel="canonical"/);

for (const filename of await readdir(output, { recursive: true })) {
  if (!filename.endsWith('.html')) continue;
  const html = await readFile(join(output, filename), 'utf8');
  const path = '/' + filename.replaceAll('\\', '/').replace(/index\.html$/, '');
  assert.doesNotMatch(path, /^\/(es\/)?growth(?:\/|\.html|$)/);
  const excluded = /<meta\b[^>]*name="robots"[^>]*content="[^"]*noindex/i.test(html);
  if (path.includes('/print/')) {
    assert.ok(excluded, path);
    printPaths.add(path);
  }
  if (excluded) {
    assert.ok(!paths.has(path), path);
    continue;
  }
  assert.ok(path.endsWith('/'), path);
  const canonical = [...html.matchAll(/<link\b[^>]*rel="canonical"[^>]*href="([^"]+)"/g)].map(m => m[1]);
  assert.deepEqual(canonical, [origin + path], path);
  pages.add(origin + path);
  const en = path.replace(/^\/es\//, '/');
  const expected = { en: origin + en, 'x-default': origin + en };
  if (!['/compare/', '/wizard/'].includes(en)) expected.es = origin + '/es' + en;
  const alternates = [...html.matchAll(/<link\b[^>]*hreflang="([^"]+)"[^>]*href="([^"]+)"/g)];
  assert.equal(alternates.length, Object.keys(expected).length, path);
  assert.deepEqual(Object.fromEntries(alternates.map(m => [m[1], m[2]])), expected, path);
  for (const url of Object.values(expected)) assert.ok(locations.includes(url), url);
  alternateCount += alternates.length;
  const allowed = html.match(/data-posthog-public-paths="([^"]*)"/)?.[1];
  assert.ok(allowed, path);
  assert.deepEqual(JSON.parse(allowed.replaceAll(/&(quot|#34);/g, '"')).sort(), analytics, path);
  const targets = new Set();
  for (const [, href] of html.matchAll(/<a\b[^>]*\bhref="([^"]+)"/g)) {
    const url = new URL(href, origin + path);
    if (url.origin !== origin) continue;
    if (url.pathname.includes('/print/')) {
      linkedPrintPaths.add(url.pathname);
      continue;
    }
    assert.ok(paths.has(url.pathname), path + ' links to ' + href);
    targets.add(url.pathname);
  }
  links.set(path, targets);
}
assert.deepEqual(linkedPrintPaths, printPaths, 'Print checklist links must resolve to noindex pages');
assert.deepEqual([...pages].sort(), locations.sort(), 'Sitemap must match all indexable pages');
const reachable = new Set(['/']);
for (const path of reachable) for (const target of links.get(path)) reachable.add(target);
assert.deepEqual([...paths].filter(path => !reachable.has(path)), [], 'Unreachable from homepage');
console.log(`Sitemap verified: ${pages.size} indexable pages, ${alternateCount} reciprocal alternates, ${analytics.length} analytics routes, no broken page links or orphans.`);
