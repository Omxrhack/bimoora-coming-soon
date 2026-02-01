// @ts-check
import { defineConfig } from 'astro/config';

import tailwindcss from '@tailwindcss/vite';
import vercel from '@astrojs/vercel';
import react from '@astrojs/react';
import sitemap from '@astrojs/sitemap';

// https://astro.build/config
export default defineConfig({
  site: 'https://www.bimoora.com',
  output: 'server',
  adapter: vercel(),
  integrations: [
    react(),
    sitemap({
      filter: (page) => 
        !page.includes('/api/') && 
        !page.includes('/dashboard/') && 
        !page.includes('/espacio/') && 
        !page.includes('/onboarding/') &&
        !page.includes('/auth/callback'),
      changefreq: 'weekly',
      priority: 0.7,
      lastmod: new Date(),
    })
  ],
  vite: {
    plugins: [tailwindcss()]
  },
  experimental: {
    clientPrerender: true,
  },
});