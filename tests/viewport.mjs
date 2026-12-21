// SA-14. Run against a local Pages preview with Playwright available on NODE_PATH.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';

const { chromium } = createRequire(import.meta.url)('playwright');
const origin = new URL(process.argv[2] || 'http://localhost:4198').origin;
assert.equal(new URL(origin).hostname, 'localhost');
const rows = JSON.parse(readFileSync('data/states/index.json'));
const codes = Object.keys(rows);
const routes = ['', 'states/', 'cities/', 'pricing/', 'shutdown-agent/',
  ...codes.flatMap(code => ['states/', 'guides/'].map(dir => dir + rows[code].slug + '/')),
  ...Object.values(rows).filter(row => row.schemaVersion === 2).map(row => 'print/' + row.slug + '/')];
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
let checks = 0;
try {
  for (const route of ['/growth', '/zzz-not-a-page']) {
    const result = await fetch(origin + route, { redirect: 'manual' });
    assert.equal(result.status, 404, route);
    assert.match(await result.text(), /Page not found/);
  }
  for (const prefix of ['/', '/es/']) {
    const page = await browser.newPage({ javaScriptEnabled: false });
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    await page.goto(origin + prefix);
    const district = prefix + 'states/district-of-columbia/';
    const mapped = await page.locator('main svg a[href*="/states/"]').evaluateAll(
      links => links.map(link => link.getAttribute('href')));
    assert.deepEqual(new Set(mapped), new Set(Object.values(rows).map(row => prefix + 'states/' + row.slug + '/')));
    const name = prefix === '/' ? rows.DC.name : rows.DC.es.name;
    const shape = page.locator(`main svg a[href="${district}"]`);
    assert.ok((await shape.getAttribute('aria-label')).startsWith(name + ':'));
    const dc = page.locator(`main a[href="${district}"]`).filter({ hasText: /^DC\s*\$5$/ });
    assert.ok(await dc.isVisible(), 'DC callout should link to a filing guide and show the domestic LLC fee');
    await page.locator(`a[href="${prefix}states/california/"]`).first().click();
    await page.locator(`a[href="${prefix}guides/california/"]`).first().click();
    const expected = 'https://buy.stripe.com/14A00jdmt51r6xFfh2co007?client_reference_id=CA-' + (prefix === '/' ? 'en' : 'es');
    const buy = page.locator('header a[href^="https://buy.stripe.com/"]');
    assert.ok(await buy.isVisible());
    assert.equal(await buy.getAttribute('href'), expected);
    await page.close();
  }
  console.log('Verified both 404 responses and English/Spanish home → California → guide → Stripe href with JS disabled.');
  for (const width of [390, 1280]) {
    const page = await browser.newPage({ viewport: { width, height: 844 } });
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
    for (const prefix of ['/', '/es/']) {
      for (const route of prefix === '/' ? [...routes, 'wizard/', 'compare/'] : routes) {
        const path = prefix + route;
        const result = await page.goto(origin + path);
        assert.equal(result.status(), 200, path);
        assert.equal(page.url(), origin + path);
        if (route.startsWith('guides/') || route === 'compare/' || route === 'wizard/') {
          await page.waitForSelector('astro-island:not([ssr])');
        }
        if (route === 'compare/') {
          const search = page.getByPlaceholder('Search states...');
          for (const state of ['Utah', 'Idaho']) {
            await search.fill(state);
            await page.getByRole('button', { name: new RegExp(' - ' + state + '$') }).click();
          }
          const fees = await page.locator('main table tr').filter({ hasText: 'LLC Dissolution Fee' }).innerText();
          assert.match(fees, /\$0\s+Domestic LLC, fiscal year 2026 schedule/);
          assert.match(fees, /Paper forms incur an additional \$20/);
        }
        if (route === 'wizard/') {
          await page.locator('main select').selectOption('UT');
          const next = page.getByRole('button', { name: 'Continue', exact: true });
          await next.click();
          await page.locator('input[value="llc"]').check();
          await next.click();
          await page.getByRole('button', { name: 'Generate Plan' }).click();
          const plan = page.locator('main');
          await plan.getByText(/File On An Existing Business/).waitFor();
          assert.match(await plan.innerText(), /fiscal year 2026 schedule/);
          assert.equal(await plan.getByRole('link', { name: 'Open official filing instructions' }).getAttribute('href'),
            'https://businessregistration.utah.gov/');
        }
        if (route.startsWith('states/') && route !== 'states/') {
          await page.locator('main details').evaluateAll(items => items.forEach(item => { item.open = true; }));
        }
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        if (overflow) errors.push(`${width} ${path} overflow ${overflow}px`);
        if (process.env.SCREENSHOTS && width === 1280 && route.startsWith('print/')) {
          await page.pdf({ path: process.env.SCREENSHOTS + path.replaceAll('/', '-') + '.pdf', preferCSSPageSize: true });
        }
        if (process.env.SCREENSHOTS && ['states/california/', 'states/washington/', 'states/delaware/', 'guides/missouri/', 'pricing/'].includes(route)) {
          await page.screenshot({ path: process.env.SCREENSHOTS + '/' + width + path.replaceAll('/', '-') + '.png' });
        }
        checks++;
      }
    }
    await page.close();
  }
  console.log(`${checks} viewport checks at 390 and 1280px`);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
