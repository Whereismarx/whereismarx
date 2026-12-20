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
  build: { format: 'directory' },
  devToolbar: { enabled: false },
  // the writing backend (/keystatic) is a large app; its size is expected
  vite: { build: { chunkSizeWarningLimit: 4000 } },
  // old addresses from the first version of the site
  redirects: {
    '/zh': '/',
    '/en': '/',
    '/zh/about': '/about',
    '/en/about': '/about',
    '/zh/blog': '/',
    '/en/blog': '/',
    '/zh/blog/20260413': '/',
    '/en/blog/20260413': '/',
  },
});
