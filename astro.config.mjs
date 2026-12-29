// @ts-check
import { defineConfig } from 'astro/config';
import react from '@astrojs/react';
import keystatic from '@keystatic/astro';
import vercel from '@astrojs/vercel';

export default defineConfig({
  site: 'https://whereismarx.com',
  adapter: vercel(),
  integrations: [react(), keystatic()],
  trailingSlash: 'ignore',
  // Styles are written into each page. As separate files, one failed download during a
  // deployment was cached by the browser for a year and left the page without any styles.
  build: { format: 'directory', inlineStylesheets: 'always' },
  devToolbar: { enabled: false },
  // the writing backend (/keystatic) is a large app; its size is expected
  vite: { build: { chunkSizeWarningLimit: 4000 } },
  // old addresses from the first version of the site
  redirects: {
    // before links were written as year and short title (2026-12)
    '/essays/at-whose-cost': '/2026/at-whose-cost',
    '/en': '/',
    '/en/about': '/about',
    '/zh/blog': '/zh',
    '/en/blog': '/',
    '/zh/blog/20260413': '/zh',
    '/en/blog/20260413': '/',
  },
});
