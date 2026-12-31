import { defineConfig } from 'vite'; import { simVersion } from './server/version.mjs';
// Link previews need absolute addresses; Vercel tells the build which one it will be served from.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || 'localhost:4173';
export default defineConfig({ base: '/', define: { __SIM__: JSON.stringify(simVersion()) }, build: { target: 'es2022', chunkSizeWarningLimit: 1500, assetsInlineLimit: 0 }, plugins: [{ name: 'site-host', transformIndexHtml: (h) => h.replaceAll('SITE_HOST', host) }] });
