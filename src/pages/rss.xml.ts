import type { APIRoute } from 'astro';
import { getEssays } from '../lib/content';

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export const GET: APIRoute = async ({ site }) => {
  const list = (await getEssays()).filter((a) => a.status === 'published');
  const items = list
    .map((a) => {
      const url = new URL(a.path, site).href;
      const id = new URL('/essays/' + a.slug, site).href; // stays the same whatever becomes of the address, so readers never see an essay twice
      return `<item><title>${esc(a.title)}</title><link>${url}</link><guid isPermaLink="false">${id}</guid>${a.date ? `<pubDate>${new Date(a.date + 'T12:00:00Z').toUTCString()}</pubDate>` : ''}<description>${esc(a.question)}</description></item>`;
    })
    .join('');
  const xml = `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>Whereismarx</title><link>${site}</link><description>An observatory archive of essays.</description><language>en</language>${items}</channel></rss>`;
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
};
