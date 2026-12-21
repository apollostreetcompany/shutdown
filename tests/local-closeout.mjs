// Run against a local Pages preview, with the same Playwright setup as viewport.mjs.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';

const { chromium } = createRequire(import.meta.url)('playwright');
const origin = new URL(process.argv[2] || 'http://localhost:4198').origin;
assert.equal(new URL(origin).hostname, 'localhost');
const { places } = JSON.parse(readFileSync('data/local-closeout.json', 'utf8'));
const browser = await chromium.launch({ channel: 'chrome' });
const errors = [];

async function localPage(width, javaScriptEnabled = true) {
  const page = await browser.newPage({ viewport: { width, height: 844 }, javaScriptEnabled });
  page.on('pageerror', error => errors.push(error.message));
  await page.route('**/*', route =>
    new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  return page;
}

async function expectCities(page, expected) {
  const actual = await page.locator('#city-directory details:not([hidden])').evaluateAll(rows => rows.map(row => row.id));
  assert.deepEqual(actual, expected);
  assert.equal(await page.locator('#local-count').innerText(), String(expected.length));
}

try {
  for (const [locale, prefix] of [['en', '/'], ['es', '/es/']]) {
    const directory = origin + prefix + 'cities/';
    const seattle = places.find(p => p.city === 'Seattle' && p.state === 'WA');
    const noJS = await localPage(390, false);
    await noJS.goto(origin + prefix);
    const localLink = noJS.locator('main header a[href="' + prefix + 'cities/"]');
    assert.ok(await localLink.evaluate(el => {
      const rect = el.getBoundingClientRect();
      return rect.top >= 0 && rect.bottom <= window.innerHeight;
    }), 'City directory link should be visible on a phone');
    await localLink.click();
    await noJS.waitForURL(directory, { waitUntil: 'domcontentloaded' });
    assert.equal(noJS.url(), directory);
    assert.equal(await noJS.locator('#local-query').count(), 1);
    assert.equal(await noJS.locator('#local-query').isVisible(), false);
    assert.equal(await noJS.locator('#city-directory details').count(), places.length);
    await noJS.locator('#seattle-wa summary').click();
    const panel = noJS.locator('#seattle-wa');
    for (const item of seattle.actions) {
      assert.ok((await panel.innerText()).includes(item[locale].action));
    }
    assert.ok(await panel.locator('.references a').first().isVisible());
    const districtName = locale === 'es' ? 'Distrito de Columbia' : 'District of Columbia';
    await noJS.locator('#washington-dc summary').click();
    const manual = noJS.locator('#washington-dc a.state');
    const districtPhrase = locale === 'es' ? 'del Distrito de Columbia' : 'for the District of Columbia';
    assert.ok((await manual.innerText()).includes(districtPhrase));
    await manual.click();
    assert.equal(noJS.url(), origin + prefix + 'states/district-of-columbia/');
    assert.ok((await noJS.locator('h1').innerText()).includes(districtName));
    assert.equal(await noJS.locator('#local a').getAttribute('href'), prefix + 'cities/#washington-dc');
    await noJS.close();

    for (const width of [390, 768, 1280]) {
      const page = await localPage(width);
      await page.goto(origin + prefix + 'states/washington/');
      const cities = page.locator('#local details');
      if (!await cities.evaluate(el => el.open)) await cities.locator('summary').click();
      await page.locator('#local a[href$="#seattle-wa"]').click();
      await page.waitForURL(directory + '#seattle-wa');
      await page.locator('#seattle-wa[open]').waitFor();
      await expectCities(page, ['seattle-wa']);
      assert.equal(await page.locator('#local-region').inputValue(), 'WA');
      assert.ok((await page.locator('#seattle-wa').innerText()).includes(seattle.actions[0][locale].action));
      const reset = page.locator('#local-reset');
      // A deep link must never leave the only way to reset hidden behind the sticky nav.
      await page.evaluate(() => document.fonts.ready);
      assert.ok(await reset.evaluate(el => {
        const r = el.getBoundingClientRect();
        return el.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2));
      }), 'Clear filters obscured');
      await reset.click();
      assert.equal(page.url(), directory);
      assert.equal(await page.locator('#city-directory details[open]').count(), 0);
      assert.equal(await page.locator('nav a[href$="#seattle-wa"]').count(), 0);
      const search = page.locator('#local-query');
      assert.equal(await search.evaluate(el => document.activeElement === el), true);
      assert.equal(await page.locator('#local-count').innerText(), String(places.length));
      await search.fill('Washington, D.C.');
      await expectCities(page, ['washington-dc']);
      await search.fill(locale === 'es' ? 'Ciudad de Seattle' : 'City of Seattle');
      await expectCities(page, ['seattle-wa']);
      await search.fill('Los Angeles County');
      const county = await page.locator('details:not([hidden])').evaluateAll(rows => rows.map(row => row.id));
      assert.ok(county.includes('los-angeles-ca') && county.includes('santa-monica-ca'));
      await search.fill('Condado de Los Ángeles');
      await expectCities(page, county);
      await search.fill('Albany');
      await expectCities(page, ['albany-ga', 'albany-ny', 'albany-or']);
      await page.locator('#local-region').selectOption('OR');
      await expectCities(page, ['albany-or']);
      await page.locator('#local-region').selectOption('');
      await search.fill('Albany, NY');
      await expectCities(page, ['albany-ny']);
      await search.fill('NotARealLocation');
      await expectCities(page, []);
      assert.ok(await page.locator('#local-empty a').isVisible());
      await search.fill('SAN JOSÉ');
      await expectCities(page, ['san-jose-ca']);
      await page.locator('#san-jose-ca summary').press('Enter');
      await page.waitForURL(directory + '#san-jose-ca');
      assert.ok(await page.locator('#san-jose-ca .references a').first().isVisible());
      const other = locale === 'en' ? '/es/cities/' : '/cities/';
      await page.locator('nav a[href$="' + other + '#san-jose-ca"]:not([aria-current]):visible').first().click();
      await page.waitForURL(origin + other + '#san-jose-ca');
      await page.locator('#san-jose-ca[open]').waitFor();
      await expectCities(page, ['san-jose-ca']);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), 0);
      await page.locator('#san-jose-ca summary').press('Space');
      await page.waitForURL(origin + other);
      assert.equal(await page.locator('#city-directory details[open]').count(), 0);
      await page.close();
      console.log(locale, width, 'state links, search, keyboard and language switch passed');
    }
  }
  assert.deepEqual(errors, []);
  console.log('Both languages also work with JavaScript disabled.');
} finally {
  await browser.close();
}
