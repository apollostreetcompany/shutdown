// Build-time only. Never use a metro boundary as the reach of a local rule.
import local from '../../../data/local-closeout.json';
import { states, type Locale } from './state-view';

const topics = {
  'business-license': ['Business license', 'Licencia comercial'],
  'local-tax': ['Local tax', 'Impuesto local'],
  dba: ['Business name', 'Nombre comercial'],
  permit: ['Permit or license', 'Permiso o licencia'],
  payroll: ['Payroll', 'Nómina'],
  'property-tax': ['Property tax', 'Impuesto sobre bienes'],
  utilities: ['Utility service', 'Servicios públicos'],
  premises: ['Business premises', 'Local comercial'],
  waste: ['Waste disposal', 'Gestión de residuos'],
  other: ['Local requirements', 'Trámites locales'],
};

export const locations = local.places.map(place => ({
  ...place,
  anchor: place.city.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f']/g, '')
    .replace(/[^a-z0-9]+/g, '-') + '-' + place.state.toLowerCase(),
  region: states.find(s => s.code === place.state),
}));

export function localDirectory(locale: Locale) {
  const es = locale === 'es';
  const dates = new Intl.DateTimeFormat(es ? 'es-US' : 'en-US', {
    day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC',
  });
  return locations.map(({ city, state, region, anchor, actions }) => {
    const entries = actions.map(a => ({
      ...a[locale], jurisdiction: a.jurisdiction, agency: a.agency,
      topic: topics[a.category as keyof typeof topics][es ? 1 : 0],
      title: a.source.title, url: a.source.url, date: a.source.retrievedAt.slice(0, 10),
      dateLabel: dates.format(new Date(a.source.retrievedAt)),
      support: ('support' in a ? a.support as { url: string } | undefined : undefined)?.url,
    }));
    const name = region?.name ?? (es ? 'Distrito de Columbia' : 'District of Columbia');
    return {
      city, state, name, anchor, entries,
      topics: Array.from(new Set(entries.map(e => e.topic))).join(' · '),
      guide: region ? `${es ? '/es' : ''}/states/${region.slug}/` : null,
    };
  });
}
