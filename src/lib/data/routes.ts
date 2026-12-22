import registry from '../../../data/states/index.json';

const bilingual = [
  '/', '/about/', '/editorial/', '/editorial-standards/', '/pricing/', '/states/', '/cities/', '/shutdown-agent/', '/terms/', '/privacy/', '/disclaimer/',
  ...Object.values(registry).flatMap(({ slug }) => [`/states/${slug}/`, `/guides/${slug}/`]),
];

export const routes = [
  ...bilingual.flatMap(en => {
    const es = '/es' + en;
    return [en, es].map(path => ({ path, en, es, analytics: true }));
  }),
  { path: '/compare/', en: '/compare/', es: null, enOnly: true, analytics: true },
  { path: '/wizard/', en: '/wizard/', es: null, enOnly: true, analytics: false },
];

export const publicPaths = routes.filter(r => r.analytics).map(r => r.path);

export function routeFor(pathname: string) {
  const route = routes.find(r => r.path === pathname.replace(/\/?$/, '/'));
  if (!route) throw new Error('Undeclared public route ' + pathname);
  return route;
}
