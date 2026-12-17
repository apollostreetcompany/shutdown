import type { APIRoute } from 'astro';
import { routes } from '../lib/data/routes';

function escapeXml(value: string): string {
  return value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
}

export const GET: APIRoute = ({ site }) => {
  if (!site) throw new Error('A configured site URL is required for the sitemap.');

  const entries = routes.map(r => r.path).sort().map((path) => {
    return `  <url><loc>${escapeXml(new URL(path, site).href)}</loc></url>`;
  });
  const body = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries.join('\n')}\n</urlset>\n`;

  return new Response(body, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
