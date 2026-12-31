import { writeFileSync } from 'node:fs'; import { bakeAll } from '../src/cat/mesh.js';
const only = process.argv[2];
for (const [f, cute, dog] of [['cats.pack', 0, 0], ['cats-painted.pack', 1, 0], ['dogs.pack', 0, 1], ['dogs-painted.pack', 1, 1]]) { if (only && f !== only) continue; const t = Date.now(), out = bakeAll(cute, dog); writeFileSync(new URL('../public/' + f, import.meta.url), out); console.log(f, (out.length / 1024).toFixed(0) + ' KB', Date.now() - t + ' ms'); }
