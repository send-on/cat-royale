// Turns the 3D house into the plain list of solid boxes and spots the match server needs, so the server never loads three.js models.
import { mkdirSync, writeFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { simVersion } from './version.mjs';
globalThis.document = globalThis.document || { createElement: () => ({}) };
const here = dirname(fileURLToPath(import.meta.url)), { buildHouse } = await import('../src/world/house.js');
const num = (v) => Math.round(v * 1e6) / 1e6, plain = (v, deep = 0) => (typeof v === 'number' ? num(v) : v == null || ['string', 'boolean'].includes(typeof v) ? v : deep > 4 ? undefined : Array.isArray(v) ? v.map((x) => plain(x, deep + 1)) : Object.getPrototypeOf(v) === Object.prototype ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x, deep + 1)]).filter(([, x]) => x !== undefined)) : undefined);
function bake(H) {
  // the same walls and shelves stop a rival's eyes as in solo play (see Rig3)
  const boxes = H.world.boxes.map((b) => { const { s, on, color, ...o } = b; o.cam = !!(b.wall || b.floor || b.stair || b.glass || (b.y1 - b.y0 > 1.95 && b.cam !== false && b.x1 - b.x0 > 0.3 && b.z1 - b.z0 > 0.3)) && b.cam !== false; for (const [k, d] of [['soft', 0], ['oneway', false], ['cam', true], ['nav', true]]) if (o[k] === d) delete o[k]; return plain(o); });
  const H2 = { boxes }; for (const k of ['spawns', 'presents', 'loot', 'props', 'bells']) if (H[k]) H2[k] = plain(H[k]); return H2;
}
const out = { house: bake(buildHouse(0.4)) }; mkdirSync(join(here, 'gen'), { recursive: true });
writeFileSync(join(here, 'gen/maps.js'), `export const VERSION = ${JSON.stringify(simVersion())};\nexport const MAPS = ${JSON.stringify(out)};\n`); console.log('baked', Object.entries(out).map(([k, v]) => `${k}: ${v.boxes.length} boxes`).join(', '), 'version', simVersion());
