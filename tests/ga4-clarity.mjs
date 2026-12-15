import assert from 'node:assert/strict';

const listeners = new Map();
const values = new Map();
const scripts = [];
const window = {
  location: new URL('https://shutdownassistant.com/pricing'),
  navigator: { doNotTrack: null, globalPrivacyControl: false, webdriver: false },
  localStorage: {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: (key) => values.delete(key),
  },
  addEventListener(name, fn) {
    const callbacks = listeners.get(name) ?? [];
    callbacks.push(fn);
    listeners.set(name, callbacks);
  },
};
const document = {
  querySelector: () => ({ dataset: { posthogPublicPaths: JSON.stringify(['/', '/pricing', '/es/pricing']) } }),
  addEventListener(name, fn) {
    listeners.set(`document:${name}`, [fn]);
  },
  createElement: () => ({}),
  head: { appendChild: (el) => scripts.push(el) },
};
Object.assign(globalThis, { window, document });

const { initGa4Clarity } = await import('../src/lib/ga4-clarity.mjs');

window.navigator.doNotTrack = 'yes';
assert.equal(initGa4Clarity(), false);
window.navigator.doNotTrack = null;

window.navigator.globalPrivacyControl = true;
assert.equal(initGa4Clarity(), false);
window.navigator.globalPrivacyControl = false;

window.location = new URL('https://preview.pages.dev/pricing');
assert.equal(initGa4Clarity(), false);

window.location = new URL('https://shutdownassistant.com/wizard');
assert.equal(initGa4Clarity(), false);

window.location = new URL('https://shutdownassistant.com/pricing');
values.set('shutdown-assistant-posthog-opt-out', '1');
assert.equal(initGa4Clarity(), false);
values.set('shutdown-assistant-posthog-opt-out', 'unexpected');
assert.equal(initGa4Clarity(), false);
values.delete('shutdown-assistant-posthog-opt-out');

assert.equal(scripts.length, 0);
assert.equal(window.dataLayer, undefined);
assert.equal(window.clarity, undefined);

assert.equal(initGa4Clarity(), true);
assert.equal(initGa4Clarity(), true);
assert.equal(scripts.length, 2);
assert.equal(scripts[0].src, 'https://www.googletagmanager.com/gtag/js?id=G-VZFSJZYBSH');
assert.equal(scripts[1].src, 'https://www.clarity.ms/tag/ztdz8k4e8r');

listeners.get('document:click')[0]({ target: { closest: () => ({}) } });
assert.equal(window['ga-disable-G-VZFSJZYBSH'], true);
console.log('PASS: GA4/Clarity privacy and allowlist checks');
