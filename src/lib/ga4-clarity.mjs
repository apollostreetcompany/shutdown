const GA4_ID = 'G-VZFSJZYBSH';
const CLARITY_ID = 'ztdz8k4e8r';
const OPT_OUT_KEY = 'shutdown-assistant-posthog-opt-out';
let optedOutInMemory = false;
let controlsBound = false;

function publicPaths() {
  try {
    return new Set(
      JSON.parse(document.querySelector('[data-posthog-public-paths]')?.dataset.posthogPublicPaths || '[]'),
    );
  } catch {
    return new Set();
  }
}

function preferenceAllowsTracking() {
  if (optedOutInMemory) return false;
  try {
    const stored = window.localStorage.getItem(OPT_OUT_KEY);
    if (stored !== null && stored !== '0') return false;
    const probe = `${OPT_OUT_KEY}-ga4-clarity-check`;
    window.localStorage.setItem(probe, '1');
    const writable = window.localStorage.getItem(probe) === '1';
    window.localStorage.removeItem(probe);
    return writable;
  } catch {
    return false;
  }
}

function allowed(location = window.location) {
  const doNotTrack = [
    window.navigator.doNotTrack,
    window.doNotTrack,
    window.navigator.msDoNotTrack,
  ].some((value) => {
    const normalized = typeof value === 'string' ? value.trim().toLowerCase() : '';
    return normalized === '1' || normalized === 'yes';
  });
  return (
    location.protocol === 'https:' &&
    location.host === 'shutdownassistant.com' &&
    publicPaths().has(location.pathname) &&
    preferenceAllowsTracking() &&
    !doNotTrack &&
    window.navigator.globalPrivacyControl !== true &&
    !window.navigator.webdriver
  );
}

function disable() {
  optedOutInMemory = true;
  window[`ga-disable-${GA4_ID}`] = true;
  if (typeof window.clarity === 'function') {
    try {
      window.clarity('consent', false);
      window.clarity('stop');
    } catch {
      // Ignore third-party queue errors when shutting down.
    }
  }
}

export function initGa4Clarity() {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  if (!controlsBound) {
    controlsBound = true;
    document.addEventListener(
      'click',
      (event) => {
        if (event.target?.closest?.('[data-posthog-opt-out]')) disable();
      },
      true,
    );
    window.addEventListener?.('storage', (event) => {
      if ((event.key === OPT_OUT_KEY || event.key === null) && !preferenceAllowsTracking()) disable();
    });
  }
  if (!allowed()) {
    window[`ga-disable-${GA4_ID}`] = true;
    return false;
  }

  window[`ga-disable-${GA4_ID}`] = false;

  if (!window.__shutdownGa4Loaded) {
    window.__shutdownGa4Loaded = true;
    window.dataLayer = window.dataLayer || [];
    function gtag() {
      window.dataLayer.push(arguments);
    }
    window.gtag = window.gtag || gtag;
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID);
    const gaScript = document.createElement('script');
    gaScript.async = true;
    gaScript.src = `https://www.googletagmanager.com/gtag/js?id=${GA4_ID}`;
    document.head.appendChild(gaScript);
  }

  if (!window.__shutdownClarityLoaded) {
    window.__shutdownClarityLoaded = true;
    window.clarity =
      window.clarity ||
      function clarityStub() {
        (window.clarity.q = window.clarity.q || []).push(arguments);
      };
    const clarityScript = document.createElement('script');
    clarityScript.async = true;
    clarityScript.src = `https://www.clarity.ms/tag/${CLARITY_ID}`;
    document.head.appendChild(clarityScript);
  }

  return true;
}
