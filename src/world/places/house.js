import { SE } from '../season.js'; import { Kit } from '../kit.js'; import { World } from '../collide.js'; import { rng } from '../../core/math.js'; import * as F from '../furniture.js'; import * as X from '../christmas.js'; import { builder } from '../builder.js'; import { aloft } from '../../gfx/decor.js';
// The plan. x runs west to east, z north to south, metres. Ground floor at 0, upper floor at 3.5.
// Ground: living room (double height), dining room, hall with the stairs, kitchen, playroom.
// Upper:  gallery and landing round the void, main bedroom, kids' room, bathroom, wrapping room.
const F2 = 3.5, C1 = 3.2, C2 = 6.6;
const ROOMS = [
  { id: 'Living room', x0: -10, x1: -1.5, z0: -7, z1: 2, f: 0 }, { id: 'Dining room', x0: -10, x1: -1.5, z0: 2, z1: 7, f: 0 }, { id: 'Hall', x0: -1.5, x1: 2.5, z0: -7, z1: 7, f: 0 }, { id: 'Kitchen', x0: 2.5, x1: 10, z0: -7, z1: 0.6, f: 0 }, { id: 'Playroom', x0: 2.5, x1: 10, z0: 0.6, z1: 7, f: 0 },
  { id: 'Gallery', x0: -10, x1: -1.5, z0: -7, z1: 2, f: 1 }, { id: 'Main bedroom', x0: -10, x1: -1.5, z0: 2, z1: 7, f: 1 }, { id: 'Landing', x0: -1.5, x1: 2.5, z0: -7, z1: 7, f: 1 }, { id: "Kids' room", x0: 2.5, x1: 10, z0: -7, z1: 0, f: 1 }, { id: 'Bathroom', x0: 2.5, x1: 10, z0: 0, z1: 3.4, f: 1 }, { id: 'Wrapping room', x0: 2.5, x1: 10, z0: 3.4, z1: 7, f: 1 },
];
const VOID = { x0: -10, x1: -4.2, z0: -7, z1: 0.2 };

export function build(detail = 1) {
  const W = new World(), K = new Kit(W, detail), H = { world: W, kit: K, spawns: [], presents: [], loot: [], props: [], tree: null, emit: [], anims: [], windows: [], warm: [] }; K.H = H; K.turf = SE.n > 1; const r = (K.r = rng(2024));
  const { wall, slab, win, door } = builder(K, W, H);
  const pL = ['paperLiving', 0xffffff, 0x33493c, 'panel'], pD = ['paperDining', 0xffffff, 0x6a3a38, 'panel'], pH = ['paperHall', 0xffffff, 0xb8aa90, 'panel'], pK = ['paint', 0xdfe3d2, 0xc4c8b6, 'bare2'], pP = ['paint', 0xe7c98f, 0xc9ac78, 'panel'], pM = ['paperMaster', 0xffffff, 0x46506c, 'panel'], pC = ['paperKids', 0xffffff, 0x8aa2b0, 'panel'], pB = ['subway', 0xffffff, 0xd8d4c8, 'bare2'], pW = ['paperWrap', 0xffffff, 0xb99a80, 'panel'];
  // ---------- ground floor
  K.zone = 'g'; slab(-10, -7, -1.5, 7, 0, 0.4, 'floor'); slab(-1.5, -7, 2.5, 7, 0, 0.4, 'floor'); slab(2.5, -7, 10, 0.6, 0, 0.4, 'tile', 0xffffff, null, 0.5); slab(2.5, 0.6, 10, 7, 0, 0.4, 'floorUp');
  K.zone = 'gw'; wall('x', -7, -10, -1.5, 0, C2, null, pL, [win(-3.9, -2.3)]); wall('z', -10, -7, 2, 0, C2, null, pL, [win(-1.7, 0.3), { ...win(-1.7, 0.3), y0: 4.35, y1: 5.95, a: -1.7, b: 0.3, skip: 1 }].slice(0, 1));
  wall('z', -10, 2, 7, 0, C1, null, pD, [win(3.4, 5.6)]); wall('x', 7, -10, -1.5, 0, C1, pD, null, [win(-7.6, -5.8), win(-4.6, -2.8)]);
  wall('x', 2, -10, -1.5, 0, C1, pL, pD, [door(-7.4, -3.9, 2.6)]); K.zone = 'gm'; wall('z', -1.5, -7, 7, 0, C1, pL, pH, [door(-3.7, -0.7, 2.6), door(3.9, 5.5)]);
  wall('x', -7, -1.5, 2.5, 0, C1, null, pH, [win(-0.4, 1.4)]); wall('x', 7, -1.5, 2.5, 0, C1, pH, null, [{ a: -0.7, b: 0.7, y0: 0, y1: 2.35, front: 1 }]); wall('z', 2.5, -7, 0.6, 0, C1, pH, pK, [door(-5.5, -3.9)]); wall('z', 2.5, 0.6, 7, 0, C1, pH, pP, [door(4.9, 6.4)]);
  K.zone = 'ge'; wall('x', -7, 2.5, 10, 0, C1, null, pK, [win(5.4, 7.6, { y0: 1.15 })]); wall('z', 10, -7, 0.6, 0, C1, pK, null, [win(-3.6, -1.8, { y0: 1.15 })]); wall('x', 0.6, 2.5, 10, 0, C1, pK, pP, [door(5.0, 6.7)]); wall('z', 10, 0.6, 7, 0, C1, pP, null, [win(2.8, 4.8)]); wall('x', 7, 2.5, 10, 0, C1, pP, null, [win(5.2, 7.2)]);
  // ceilings of the ground floor are the slabs of the upper one
  K.zone = 'uf'; const cw = 0xf0eadc; slab(-10, 0.2, -4.2, 2, F2, 0.3, 'floorUp', 0xffffff, cw); slab(-4.2, -7, -1.5, 2, F2, 0.3, 'floorUp', 0xffffff, cw); slab(-10, 2, -1.5, 7, F2, 0.3, 'floorUp', 0xe9d9c4, cw); slab(-1.5, -7, 1.1, 7, F2, 0.3, 'floorUp', 0xffffff, cw); slab(1.1, -7, 2.5, -1.4, F2, 0.3, 'floorUp', 0xffffff, cw); slab(1.1, 4.2, 2.5, 7, F2, 0.3, 'floorUp', 0xffffff, cw); slab(2.5, -7, 10, 0, F2, 0.3, 'floorUp', 0xf2e6d4, cw); slab(2.5, 0, 10, 3.4, F2, 0.3, 'hex', 0xffffff, cw, 0.9); slab(2.5, 3.4, 10, 7, F2, 0.3, 'floorUp', 0xffffff, cw);
  // void edge fascia
  K.box('trim', 0xe9e0cf, 5.8, 0.34, 0.05, -7.1, F2 - 0.32, 0.19, { b: 0.01 }); K.box('trim', 0xe9e0cf, 0.05, 0.34, 7.2, -4.21, F2 - 0.32, -3.4, { b: 0.01 }); K.box('trim', 0xe9e0cf, 0.05, 0.34, 5.6, 1.09, F2 - 0.32, 1.4, { b: 0.01 });
  // ---------- upper walls
  K.zone = 'uw'; wall('z', -10, 2, 7, F2, C2, null, pM, [win(3.5, 5.5)]); wall('x', 7, -10, -1.5, F2, C2, pM, null, [win(-9, -7.6), win(-3.9, -2.5)]); wall('x', 2, -10, -1.5, F2, C2, pL, pM, [door(-9.2, -7.7), door(-3.6, -2.2)]); wall('z', -1.5, 2, 7, F2, C2, pM, pH, [door(4.4, 5.9)]);
  K.zone = 'um'; wall('x', -7, -1.5, 2.5, F2, C2, null, pH, [win(-0.4, 1.4)]); wall('x', 7, -1.5, 2.5, F2, C2, pH, null, [win(-0.4, 1.4)]); wall('z', 2.5, -7, 0, F2, C2, pH, pC, [door(-4.6, -3.1)]); wall('z', 2.5, 0, 3.4, F2, C2, pH, pB, []); wall('z', 2.5, 3.4, 7, F2, C2, pH, pW, [door(5, 6.5)]);
  K.zone = 'ue'; wall('x', -7, 2.5, 10, F2, C2, null, pC, [win(4.6, 6.4)]); wall('z', 10, -7, 0, F2, C2, pC, null, [win(-4.6, -2.6)]); wall('x', 0, 2.5, 10, F2, C2, pC, pB, [door(3.2, 4.7)]); wall('z', 10, 0, 3.4, F2, C2, pB, null, [win(1.1, 2.3, { y0: 1.3 })]); wall('x', 3.4, 2.5, 10, F2, C2, pB, pW, [door(7.6, 9.1)]); wall('z', 10, 3.4, 7, F2, C2, pW, null, [win(4.4, 6)]); wall('x', 7, 2.5, 10, F2, C2, pW, null, [win(4.4, 6.4)]);
  K.zone = 'roof'; K.box('paint', 0xe9e4d8, 20.2, 0.1, 14.2, 0, C2, 0, { b: 0 }); W.add(-10.2, C2, -7.2, 10.2, C2 + 0.4, 7.2, { color: [0.6, 0.58, 0.53] }); for (let i = 0; i < 4; i++) K.box('wood', 0x6b452a, 5.9, 0.2, 0.2, -7.05, C2 - 0.2, -6 + i * 1.95, { b: 0.02 });
  // ---------- stairs: twenty steps climbing north along the hall's east wall
  K.zone = 'st'; const N = 20, rise = F2 / N, run = 0.28; for (let i = 0; i < N; i++) { const z = 4.2 - (i + 0.5) * run, y = (i + 1) * rise, th = i > 12 ? 0.3 : y; K.box('wood', 0x7a4d2c, 1.4, 0.045, run + 0.045, 1.8, y - 0.045, z + 0.012, { b: 0.012, uv: 0.9 }); K.box('trim', 0xeae2d2, 1.38, rise - 0.03, 0.02, 1.8, y - rise, z + run / 2 - 0.012, { b: 0 }); K.box('carpet', 0x8f2530, 0.86, 0.012, run + 0.05, 1.8, y - 0.002, z + 0.014, { b: 0.004, uv: 2 }); K.box('carpet', 0x8f2530, 0.86, rise - 0.03, 0.012, 1.8, y - rise + 0.005, z + run / 2 + 0.002, { b: 0, uv: 2 }); K.ring('gold', 0xd8a94c, 0.006, 0.004, 1.8, y - rise + 0.02, z + run / 2 + 0.01, [0, Math.PI / 2, 0], 6); W.add(1.1, y - th, z - run / 2, 2.5, y, z + run / 2, { color: [0.3, 0.1, 0.08], stair: i + 1 }); if (i <= 12) K.box('trim', 0xe6ddcb, 0.03, y - 0.05, run, 1.105, 0, z, { b: 0 }); else K.box('trim', 0xe6ddcb, 0.03, 0.28, run, 1.105, y - 0.32, z, { b: 0 }); }
  K.box('trim', 0xe6ddcb, 1.4, 2.3, 0.05, 1.8, 0, 0.55, { b: 0, solid: 1 }); K.box('paint', 0xdcd2c0, 1.4, 0.03, 2.1, 1.8, 2.2, -0.45, { b: 0, rot: [0.32, 0, 0] });
  F.stairRail(K, N, rise, run); X.banisters(K, F2);
  H.windowsDone = true; const area = (z, fn) => { K.zone = z; fn(); };
  area('living', () => F.living(K)); area('dining', () => F.dining(K)); area('hall', () => F.hall(K)); area('kitchen', () => F.kitchen(K)); area('play', () => F.playroom(K)); area('gallery', () => F.gallery(K, F2)); area('master', () => F.master(K, F2)); area('kids', () => F.kids(K, F2)); area('bath', () => F.bath(K, F2)); area('wrapping', () => F.wrapping(K, F2));
  X.tree(K, H); X.dress(K, F2); K.zone = 'tree'; aloft(K, [[-9.5, 4.55, -0.7], [-8.5, 4.9, -1.5], [-7.4, 4.45, -0.9], [-6.3, 4.85, -1.7], [-5.0, 4.5, -1.1]], { s: 0.9 }); return H;
}

const DOWN = ['g', 'gw', 'gm', 'ge', 'uf', 'st', 'living', 'dining', 'hall', 'kitchen', 'play', 'tree', 'dress'], UP = ['uf', 'uw', 'um', 'ue', 'roof', 'gallery', 'dress', 'st'];
const SEES = {
  'Living room': ['g', 'gw', 'gm', 'uf', 'uw', 'um', 'roof', 'st', 'living', 'dining', 'hall', 'kitchen', 'gallery', 'tree', 'dress'], 'Dining room': ['g', 'gw', 'gm', 'uf', 'uw', 'roof', 'st', 'living', 'dining', 'hall', 'play', 'tree', 'dress'], Hall: [...DOWN, 'um', 'uw', 'roof', 'gallery'], Kitchen: ['g', 'gm', 'ge', 'uf', 'st', 'hall', 'kitchen', 'play', 'living', 'tree', 'dress', 'gw'], Playroom: ['g', 'gm', 'ge', 'uf', 'st', 'hall', 'kitchen', 'play', 'dining', 'dress', 'gw'],
  Gallery: [...UP, 'g', 'gw', 'gm', 'living', 'hall', 'dining', 'tree', 'master', 'kids', 'wrapping'], Landing: [...UP, 'g', 'gw', 'gm', 'living', 'hall', 'tree', 'master', 'kids', 'wrapping'], 'Main bedroom': ['uf', 'uw', 'um', 'roof', 'gallery', 'dress', 'st', 'master', 'gw', 'tree', 'living', 'wrapping', 'ue'], "Kids' room": [...UP, 'kids', 'bath', 'gw', 'tree', 'living'], Bathroom: ['uf', 'um', 'ue', 'roof', 'kids', 'bath', 'wrapping', 'dress'], 'Wrapping room': [...UP, 'bath', 'wrapping', 'master'],
};

const IN = (e, T) => { const [x, y, z] = [e.elements[12], e.elements[13], e.elements[14]]; return Math.hypot(x - T.x, z - T.z) < 1.8 && y > 0.3 ? 'tree' : (y > 3.3 ? 'u' : 'g') + (x < -1.5 ? 'w' : x < 2.5 ? 'm' : 'e'); };
const tree = { x: -6.1, z: -5.0, h: 5.7, r: 1.55 };
export const place = { id: 'house', f2: F2, rooms: ROOMS, void: VOID, sees: SEES, tree, ext: { x0: -10, x1: 10, z0: -7, z1: 7 }, top: 6.42, h: 6.6, zone: (m) => IN(m, tree), menu: { x: -6.6, y: 0.44, z: -1.7 }, vacs: [{ x: 0.2, z: 1.2, y: 0 }, { x: 5.6, z: -2, y: F2 }], notLast: ['Hall'], stairs: [1.1, 2.4, -1.2, 4.2], first: ['Living room', 'Hall', 'Kitchen', 'Gallery', 'Main bedroom'], outside: 'yard', build };
