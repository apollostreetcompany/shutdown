import registry from '../../data/states/index.json';

export const SITE_ORIGIN = 'https://shutdownassistant.com';
export const CONTACT_EMAIL = 'apollostreetcompany@gmail.com';
export const EDITOR_IN_CHIEF_NAME = 'Ryan Borker';
export const FOUNDER_X_URL = 'https://x.com/borker';
export const PUBLISHER_GITHUB_URL = 'https://github.com/apollostreetcompany';

export const EDITORIAL_AUTHOR = {
  en: 'Shutdown Assistant Editorial Team',
  es: 'Equipo Editorial de Shutdown Assistant',
} as const;

export const EDITOR_TITLE = {
  en: 'Founder and editor-in-chief',
  es: 'Fundador y editor en jefe',
} as const;

const verifiedDates = Object.values(registry)
  .map((row: any) => row?.provenance?.oldestFactDate || row?.provenance?.lastVerified?.slice(0, 10))
  .filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(d))
  .sort();

/** Most recent verified registry provenance date across published v2 jurisdiction records. */
export const SITE_VERIFIED_DATE = verifiedDates[verifiedDates.length - 1] || '2026-12-20';
export const JURISDICTION_COUNT = Object.keys(registry).length;

export function absoluteUrl(pathname = '/', site = SITE_ORIGIN) {
  return new URL(pathname, site).toString();
}

export function standardsPath(locale: 'en' | 'es' = 'en') {
  return locale === 'es' ? '/es/editorial-standards/' : '/editorial-standards/';
}

/** Verification method for forms, fees and tax rules. Authorship and publishing rules live at standardsPath. */
export function editorialPath(locale: 'en' | 'es' = 'en') {
  return locale === 'es' ? '/es/editorial/' : '/editorial/';
}

export function aboutPath(locale: 'en' | 'es' = 'en') {
  return locale === 'es' ? '/es/about/' : '/about/';
}

export function organizationJsonLd(locale: 'en' | 'es' = 'en', site = SITE_ORIGIN) {
  return {
    '@type': 'Organization',
    '@id': absoluteUrl('/#organization', site),
    name: 'Shutdown Assistant',
    url: absoluteUrl('/', site),
    logo: absoluteUrl('/og-default.png', site),
    email: CONTACT_EMAIL,
    description:
      locale === 'es'
        ? 'Shutdown Assistant publica manuales estatales y trámites locales verificados con fuentes gubernamentales para cerrar negocios en Estados Unidos.'
        : 'Shutdown Assistant publishes source-verified state dissolution manuals and local closeout instructions for closing businesses in the United States.',
    founder: {
      '@type': 'Person',
      '@id': absoluteUrl('/about/#ryan-borker', site),
      name: EDITOR_IN_CHIEF_NAME,
      jobTitle: EDITOR_TITLE[locale],
      url: absoluteUrl(aboutPath(locale) + '#ryan-borker', site),
      sameAs: [FOUNDER_X_URL],
    },
    sameAs: [PUBLISHER_GITHUB_URL],
    publishingPrinciples: absoluteUrl(editorialPath(locale), site),
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'editorial corrections',
        email: CONTACT_EMAIL,
        url: absoluteUrl(standardsPath(locale), site),
      },
      {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        email: CONTACT_EMAIL,
      },
    ],
  };
}

export function websiteJsonLd(locale: 'en' | 'es' = 'en', site = SITE_ORIGIN) {
  return {
    '@type': 'WebSite',
    '@id': absoluteUrl('/#website', site),
    name: 'Shutdown Assistant',
    url: absoluteUrl('/', site),
    publisher: { '@id': absoluteUrl('/#organization', site) },
    inLanguage: locale === 'es' ? 'es-US' : 'en-US',
  };
}

export function webpageJsonLd({
  path = '/',
  title,
  description,
  locale = 'en',
  type = 'WebPage',
  dateModified = SITE_VERIFIED_DATE,
  site = SITE_ORIGIN,
}: {
  path?: string;
  title: string;
  description?: string;
  locale?: 'en' | 'es';
  type?: 'WebPage' | 'AboutPage' | 'CollectionPage';
  dateModified?: string;
  site?: string;
}) {
  return {
    '@type': type,
    '@id': `${absoluteUrl(path, site)}#webpage`,
    url: absoluteUrl(path, site),
    name: title,
    description,
    dateModified,
    inLanguage: locale === 'es' ? 'es-US' : 'en-US',
    isPartOf: { '@id': absoluteUrl('/#website', site) },
    publisher: { '@id': absoluteUrl('/#organization', site) },
    author: {
      '@type': 'Organization',
      name: EDITORIAL_AUTHOR[locale],
      url: absoluteUrl(standardsPath(locale), site),
    },
    editor: {
      '@type': 'Person',
      '@id': absoluteUrl('/about/#ryan-borker', site),
      name: EDITOR_IN_CHIEF_NAME,
      jobTitle: EDITOR_TITLE[locale],
    },
  };
}

export function articleJsonLd({
  path,
  title,
  description,
  locale = 'en',
  dateModified = SITE_VERIFIED_DATE,
  articleSection,
  keywords = [],
  site = SITE_ORIGIN,
}: {
  path: string;
  title: string;
  description?: string;
  locale?: 'en' | 'es';
  dateModified?: string;
  articleSection?: string;
  keywords?: string[];
  site?: string;
}) {
  const url = absoluteUrl(path, site);
  return {
    '@type': 'Article',
    '@id': `${url}#article`,
    url,
    headline: title,
    name: title,
    description,
    image: absoluteUrl('/og-default.png', site),
    dateModified,
    datePublished: dateModified,
    inLanguage: locale === 'es' ? 'es-US' : 'en-US',
    articleSection,
    keywords,
    mainEntityOfPage: { '@id': `${url}#webpage` },
    publisher: { '@id': absoluteUrl('/#organization', site) },
    author: {
      '@type': 'Organization',
      name: EDITORIAL_AUTHOR[locale],
      url: absoluteUrl(standardsPath(locale), site),
    },
    editor: {
      '@type': 'Person',
      '@id': absoluteUrl('/about/#ryan-borker', site),
      name: EDITOR_IN_CHIEF_NAME,
      jobTitle: EDITOR_TITLE[locale],
    },
  };
}

export interface FaqItem {
  q: string;
  /** Plain text only. The structured data repeats this answer exactly as the page shows it. */
  a: string;
  link?: { href: string; text: string };
}

export function faqJsonLd(path: string, items: FaqItem[], locale: 'en' | 'es' = 'en', site = SITE_ORIGIN) {
  return {
    '@type': 'FAQPage',
    '@id': `${absoluteUrl(path, site)}#faq`,
    inLanguage: locale === 'es' ? 'es-US' : 'en-US',
    mainEntity: items.map(({ q, a }) => ({
      '@type': 'Question',
      name: q,
      acceptedAnswer: { '@type': 'Answer', text: a },
    })),
  };
}

export function breadcrumbJsonLd(
  items: Array<{ name: string; path: string }>,
  site = SITE_ORIGIN,
) {
  return {
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, idx) => ({
      '@type': 'ListItem',
      position: idx + 1,
      name: item.name,
      item: absoluteUrl(item.path, site),
    })),
  };
}

export function jsonLdGraph(
  entries: Array<Record<string, unknown>>,
  locale: 'en' | 'es' = 'en',
  site = SITE_ORIGIN,
) {
  return {
    '@context': 'https://schema.org',
    '@graph': [organizationJsonLd(locale, site), websiteJsonLd(locale, site), ...entries],
  };
}
