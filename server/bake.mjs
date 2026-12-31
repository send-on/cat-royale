// Turns each 3D level into the plain list of solid boxes and spots the match server needs, so the server never loads three.js models.
import { mkdirSync, writeFileSync } from 'node:fs'; import { dirname, join } from 'node:path'; import { fileURLToPath } from 'node:url'; import { simVersion } from './version.mjs';
globalThis.document = globalThis.document || { createElement: () => ({}) };
const here = dirname(fileURLToPath(import.meta.url)), { load } = await import('../src/world/places/load.js'), { setPlace } = await import('../src/world/place.js');
const num = (v) => Math.round(v * 1e6) / 1e6, plain = (v, deep = 0) => (typeof v === 'number' ? num(v) : v == null || ['string', 'boolean'].includes(typeof v) ? v : deep > 4 ? undefined : Array.isArray(v) ? v.map((x) => plain(x, deep + 1)) : Object.getPrototypeOf(v) === Object.prototype ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x, deep + 1)]).filter(([, x]) => x !== undefined)) : undefined);
function bake(H) {
  // the same walls and shelves stop a rival's eyes as in solo play (see Rig3)
  const boxes = H.world.boxes.map((b) => { const { s, on, color, ...o } = b; o.cam = !!(b.wall || b.floor || b.stair || b.glass || (b.y1 - b.y0 > 1.95 && b.cam !== false && b.x1 - b.x0 > 0.3 && b.z1 - b.z0 > 0.3)) && b.cam !== false; for (const [k, d] of [['soft', 0], ['oneway', false], ['cam', true], ['nav', true]]) if (o[k] === d) delete o[k]; return plain(o); });
  const H2 = { boxes }; for (const k of ['spawns', 'presents', 'loot', 'props', 'bells', 'piano']) if (H[k]) H2[k] = plain(H[k]);
  // the plan of the level: rooms, floors, where the last warm spot may be, and the lie of the land
  const p = H.place, land = p.land; H2.place = plain({ id: p.id, f2: p.f2, rooms: p.rooms, ext: p.ext, notLast: p.notLast, vac: p.vac, vacs: p.vacs, tree: p.tree, mid: p.mid }); if (H.world.hf) { const { h, nx, nz, x0, z0, step } = land; H2.land = { h, nx, nz, x0, z0, step }; } return H2;
}
const out = {}; for (const k in load) { const { place } = await load[k](); setPlace(place); const H = place.build(0.4); H.place = place; out[k] = bake(H); } mkdirSync(join(here, 'gen'), { recursive: true });
writeFileSync(join(here, 'gen/maps.js'), `export const VERSION = ${JSON.stringify(simVersion())};\nexport const MAPS = ${JSON.stringify(out)};\n`); console.log('baked', Object.entries(out).map(([k, v]) => `${k}: ${v.boxes.length} boxes`).join(', '), 'version', simVersion());
