import { defineConfig } from 'vite'; import { createHash } from 'node:crypto'; import { readFileSync, readdirSync } from 'node:fs'; import { simVersion } from './server/version.mjs';
// Link previews need absolute addresses; Vercel tells the build which one it will be served from.
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL || 'localhost:4173';
// a short stamp of what is in each data file, added to its address
const stamp = Object.fromEntries(readdirSync('public').filter((f) => /\.(pack|webp)$/.test(f)).map((f) => [f, createHash('sha1').update(readFileSync('public/' + f)).digest('hex').slice(0, 10)]));
export default defineConfig({ base: '/', define: { __STAMP__: JSON.stringify(stamp), __SIM__: JSON.stringify(simVersion()) }, build: { target: 'es2022', chunkSizeWarningLimit: 1500, assetsInlineLimit: 0 }, plugins: [{ name: 'site-host', transformIndexHtml: (h) => h.replaceAll('SITE_HOST', host) }] });
