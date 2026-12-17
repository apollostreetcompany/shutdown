import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import worker from '../public/_worker.js';

for (const [path, expected] of Object.entries({
  '_worker.js': '055cdf8a6610912bd49f03b205d200ce1b6162c713f96878f8d660cca25e9b13',
  'browser-analytics.js': '6a332e09c65731278e633eb77a1e4c08fca5fa975017986c2b7eac3fe46e26ae',
})) {
  assert.equal(createHash('sha256').update(readFileSync('public/' + path)).digest('hex'), expected, path);
}

const blocked = [
  'ClaudeBot', 'Amazonbot', 'ChatGPT-User', 'ByteSpider', 'CCBot', 'Perplexity-User',
  'MistralAI-User', 'GPTBot', 'Google-CloudVertexBot', 'Claude-User', 'Anchor Browser',
  'archive.org_bot', 'Arquivo-Web-Crawler', 'FacebookBot', 'Manus-User', 'Meta-ExternalAgent',
  'Meta-ExternalFetcher', 'Novellum', 'TikTokSpider',
];
const apex = 'https://shutdownassistant.com';
const spanish = 'https://es.shutdownassistant.com';
const discovery = ['/robots.txt', '/sitemap.xml'];
let reads = 0;
const env = { ASSETS: { fetch(req) {
  reads++;
  const path = new URL(req.url).pathname;
  return new Response(path, { headers: { 'Content-Type': path === '/' ? 'text/html' : 'text/plain' } });
} } };
const get = (url, agent = 'Browser', method = 'GET') =>
  worker.fetch(new Request(url, { headers: { 'User-Agent': 'test/' + agent }, method }), env);

const log = console.log;
const visits = [];
console.log = line => visits.push(JSON.parse(line));
try {
  for (const name of blocked) {
    const before = reads;
    for (const method of ['GET', 'HEAD']) {
      const response = await get(apex + '/states/', name.toUpperCase(), method);
      assert.equal(response.status, 403, name);
      assert.equal(response.headers.get('vary'), 'User-Agent');
      if (method === 'HEAD') assert.equal(await response.text(), '');
    }
    assert.equal(reads, before);
    for (const path of discovery) {
      const result = await get(apex + path + '?a=b', name);
      assert.equal(result.status, 200);
      assert.equal(await result.text(), path);
    }
  }
  assert.equal((await get(apex + '/robots.txt/', 'GPTBot')).status, 403);
  assert.equal((await get(apex + '/', 'OAI-SearchBot')).status, 200);
  for (const [path, target] of [
    ['/', '/es/'], ['/states/', '/es/states/'], ['/es/about/', '/es/about/'],
    ['/robots.txt/', '/es/robots.txt/'], ...discovery.map(path => [path, path]),
  ]) {
    const result = await get(spanish + path + '?x=1', discovery.includes(path) ? 'GPTBot' : 'Browser');
    assert.equal(result.status, 301);
    assert.equal(result.headers.get('location'), apex + target + '?x=1');
    assert.equal(result.headers.get('cache-control'), discovery.includes(path) ? 'no-store' : null);
  }
  // Observe the Worker-to-rewriter call without providing an actual Cloudflare runtime.
  const scripts = [];
  globalThis.HTMLRewriter = class {
    on(selector, handler) {
      assert.equal(selector, 'head');
      handler.element({ append: html => scripts.push(html) });
      return this;
    }
    transform(response) { return response; }
  };
  env.DATAFAST_WEBSITE_ID = 'test-id';
  await get(apex + '/');
  await get(apex + discovery[0]);
  assert.equal(scripts.length, 1);
  assert.match(scripts[0], /data-website-id="test-id".*https:\/\/datafa\.st\/js\/script\.js/);
  assert.ok(visits.some(v => v.event === 'edge_visit' && v.request.path === '/'));
} finally {
  delete globalThis.HTMLRewriter;
  console.log = log;
}

// Exercise the real preference gate before SDK initialization and after a reload.
const storage = new Map();
globalThis.window = {
  location: new URL(apex + '/'), navigator: {}, clearTimeout,
  localStorage: { getItem: k => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, v), removeItem: k => storage.delete(k) },
};
globalThis.document = {
  documentElement: { lang: 'en' }, readyState: 'loading', addEventListener() {},
  querySelector: key => key === '[data-posthog-public-paths]' ? { dataset: { posthogPublicPaths: '["/"]' } } : null,
};
const analytics = await import('../public/browser-analytics.js');
const event = { event: '$pageview', properties: {} };
assert.ok(analytics.sanitizePostHogEvent(event));
analytics.optOutPostHog();
assert.equal((await import('../public/browser-analytics.js?reload')).sanitizePostHogEvent(event), null);
console.log('Worker verified: 2 hashes, 19 GET + HEAD blocks, 38 discovery passes, 6 Spanish redirects, search, DataFast, edge logging and saved PostHog opt-out.');
