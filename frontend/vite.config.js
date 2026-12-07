import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { siteUrl } from './scripts/site-url.mjs';

// index.html ichidagi __SITE_URL__ (canonical, Open Graph, JSON-LD) haqiqiy manzilga almashtiriladi
const siteUrlPlugin = () => ({ name: 'site-url', transformIndexHtml: (html) => html.replaceAll('__SITE_URL__', siteUrl()) });

export default defineConfig({
  plugins: [react(), siteUrlPlugin()],
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000', '/uploads': 'http://localhost:3000' },
  },
});
