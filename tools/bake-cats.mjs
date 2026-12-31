import { writeFileSync } from 'node:fs'; import { bakeAll } from '../src/cat/mesh.js';
const t = Date.now(), out = bakeAll(); writeFileSync(new URL('../public/cats.pack', import.meta.url), out); console.log('cats.pack', (out.length / 1024).toFixed(0) + ' KB', Date.now() - t + ' ms');
