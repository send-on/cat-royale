// The dogs, modelled the same way as the cats in shape.js and hung on the same bones: a husky, a Jindo and three corgis.
// All numbers are in the cats' own measure, so a dog can stand next to a cat and wear the same hats and jumpers.
import { len, clamp, cone, ell, smin, smax, polygonise } from './sdf.js';
// l: leg length against a cat's. len: length of the back. mz, mw: length and width of the muzzle. hang: how far long hair falls.
const real = {
  husky: { l: 1.16, len: 1.04, girth: 1.08, depth: 1.1, belly: 1.06, thick: 1.36, neck: 1.24, ruff: 0.8, head: 1.3, cheek: 1.06, mz: 0.068, mw: 1.08, ear: 0.98, earW: 1.0, earX: 0.043, earY: 0.052, round: 0.2, splay: 0.1, tailK: 'curl', tail: 1.2, fur: 1.55, stride: 1.12 },
  jindo: { l: 1.13, len: 0.98, girth: 0.93, depth: 1.0, belly: 0.95, thick: 1.16, neck: 1.08, ruff: 0.35, head: 1.2, cheek: 1.02, mz: 0.071, mw: 1.0, ear: 1.02, earW: 0.96, earX: 0.043, earY: 0.05, round: 0.2, splay: 0.16, tailK: 'sickle', tail: 1.0, fur: 0.95, stride: 1.1 },
  corgi: { l: 0.5, len: 1.2, girth: 1.2, depth: 1.04, belly: 1.04, thick: 1.2, neck: 1.24, ruff: 0.75, head: 1.3, cheek: 1.06, mz: 0.062, mw: 1.04, ear: 1.16, earW: 1.12, earX: 0.046, earY: 0.046, round: 0.55, splay: 0.24, tailK: 'nub', tail: 1, fur: 1.1, stride: 0.66 },
  corgiT: { l: 0.52, len: 1.24, girth: 1.12, depth: 1.02, belly: 1.0, thick: 1.16, neck: 1.18, ruff: 0.6, head: 1.27, cheek: 1.02, mz: 0.066, mw: 1.02, ear: 1.24, earW: 1.1, earX: 0.046, earY: 0.046, round: 0.5, splay: 0.3, tailK: 'fox', tail: 1, fur: 1.1, stride: 0.68 },
  corgiL: { l: 0.5, len: 1.18, girth: 1.26, depth: 1.08, belly: 1.1, thick: 1.26, neck: 1.36, ruff: 1.4, head: 1.28, cheek: 1.12, mz: 0.06, mw: 1.06, ear: 1.06, earW: 1.16, earX: 0.047, earY: 0.046, round: 0.55, splay: 0.36, tailK: 'plume', tail: 1.1, fur: 2.3, hang: 1, stride: 0.66 },
};
// as a painter would draw them: round heads, short muzzles and big calm eyes
const drawn = { cute: 1, lid: 0.03, low: 0.86, earX: 0.053, earY: 0.056 }, face = { husky: { head: 1.46, mz: 0.044, ear: 0.86, mw: 0.92 }, jindo: { head: 1.4, mz: 0.047, ear: 0.88, mw: 0.86 }, corgi: { head: 1.42, mz: 0.041, ear: 1.06, mw: 0.9 }, corgiT: { head: 1.4, mz: 0.043, ear: 1.12, mw: 0.88 }, corgiL: { head: 1.42, mz: 0.039, ear: 0.98, mw: 0.92 } };
export const DOGS = {}; for (const k in real) { DOGS[k] = { dog: 1, lid: 0.17, low: 0.5, eye: 1, snout: 1, tailLen: 1, leg: 1, ...real[k] }; } for (const k in real) DOGS[k + 'P'] = { ...DOGS[k], ...drawn, ...face[k], neck: 0.94 * real[k].neck, l: real[k].l * (real[k].l > 0.8 ? 0.94 : 1.06) };
for (const k in DOGS) { const b = DOGS[k]; b.up = (b.l - 1) * 0.3; b.hk = (0.335 + b.up) / 0.335; b.mid = 0.385 + b.up; b.hz = -0.03 + (-0.2 + 0.03) * b.len; b.nub = b.tailK === 'nub'; }
const TAIL = {
  curl: { a: [1.0, 1.45, 1.95, 2.45, 2.95, 3.5], l: 0.066, r: [0.026, 0.033, 0.038, 0.039, 0.036, 0.029, 0.015] }, sickle: { a: [0.95, 1.3, 1.7, 2.15, 2.6, 3.05], l: 0.056, r: [0.021, 0.025, 0.028, 0.0285, 0.027, 0.022, 0.012] },
  fox: { a: [-0.35, -0.5, -0.45, -0.3, -0.12, 0.05], l: 0.048, r: [0.023, 0.028, 0.032, 0.034, 0.032, 0.026, 0.012] }, nub: { a: [0.4, 0.4, 0.4, 0.4, 0.4, 0.4], l: 0.0065, r: [0.03, 0.03, 0.029, 0.028, 0.026, 0.024, 0.02] }, plume: { a: [0.9, 1.0, 0.95, 0.7, 0.35, -0.05], l: 0.056, r: [0.026, 0.034, 0.042, 0.047, 0.046, 0.037, 0.016] },
};
export function dogJoints(b) {
  const k = b.hk, u = b.up, g = b.girth, w = 0.058 + 0.016 * g, zs = (z) => (z < -0.03 ? -0.03 + (z + 0.03) * b.len : z), s = b.head, z0 = b.hz, S = 0.6 + 0.4 * k;
  const J = { hips: [0, 0.388 + u, z0], spine: [0, 0.4 + u, zs(-0.06)], chest: [0, 0.392 + u, 0.12], neck: [0, 0.45 + u, 0.215],
    flu: [w, 0.335 + u, 0.15], fll: [w + 0.004, 0.19 * k, 0.15 - 0.045 * S], flp: [w + 0.002, 0.03 + 0.022 * k, 0.137],
    hlu: [w - 0.002, 0.33 + u, z0], hll: [w + 0.01, 0.205 * k + 0.004, z0 + 0.058 * S], hlm: [w + 0.004, 0.118 * k, z0 - 0.046 * S], hlp: [w + 0.004, 0.036, z0 - 0.026 * S] };
  J.head = b.cute ? [0, 0.55 + u + 0.09 * (s - 1.4) + (b.l > 0.8 ? 0.016 : 0.004), 0.268] : [0, 0.568 + u + (b.l > 0.8 ? 0.052 : 0.04), 0.312]; J.jaw = [0, J.head[1] - 0.034 * s, J.head[2] + 0.02 * s]; for (const [n, d] of [['earL', 1], ['earR', -1]]) J[n] = [b.earX * s * d, J.head[1] + b.earY * s, J.head[2] - 0.006];
  for (const n of ['flu', 'fll', 'flp', 'hlu', 'hll', 'hlm', 'hlp']) J[n[0] + 'r' + n[2]] = [-J[n][0], J[n][1], J[n][2]];
  const T = TAIL[b.tailK]; let y = 0.432 + u, z = z0 - (b.nub ? 0.088 : 0.096); for (let i = 0; i < 7; i++) { J['t' + i] = [0, y, z]; const a = T.a[Math.min(5, i)]; y += Math.sin(a) * T.l; z -= Math.cos(a) * T.l; }
  return J;
}
// eyes: where they sit on the head, how big, how far they look outwards. m is the scale of a cat's muzzle and stays at 1
export const dogFace = (b) => (b.cute ? { x: 0.0415, y: 0.004, z: 0.0455, r: 0.0308, yaw: 0.4, m: 1 } : { x: 0.0325, y: 0.0165, z: 0.0525, r: 0.0158, yaw: 0.42, m: 1 });
// where the muzzle starts, in head units
export const MZ = (b) => (b.cute ? 0.058 : 0.054);
export function dogSdf(b) {
  const J = dogJoints(b), u = b.up, g = b.girth, H = J.head, hs = b.head, s = (v) => v * hs, h = (x, y, z) => [H[0] + s(x), H[1] + s(y), H[2] + s(z)], z0 = b.hz, k = b.hk, th = b.thick, Y = 0.385 + u, T = TAIL[b.tailK], tr = (i) => T.r[i] * b.tail, S = 0.6 + 0.4 * k;
  const F = dogFace(b), M = MZ(b), eye = [s(F.x), H[1] + s(F.y), H[2] + s(F.z)], locks = [];
  if (b.hang) { // hanging hair: belly, breeches, chest and cheeks. One list for the left side, mirrored
    for (let i = 0; i < 8; i++) { const z = 0.15 + ((z0 + 0.02 - 0.15) * i) / 7, j = i % 2; locks.push([[0.066 * g, Y - 0.03, z], [0.072 * g + j * 0.004, Y - 0.112 - j * 0.012, z - 0.026], 0.038], [[0.03, Y - 0.07, z - 0.012], [0.034, Y - 0.13 + j * 0.008, z - 0.026], 0.036]); }
    for (const [x, d] of [[0.0, 0.03], [0.03, 0.018], [0.058, 0.004]]) locks.push([[x, Y + 0.012, 0.232 - x * 0.5], [x * 1.12, Y - 0.092 - d, 0.246 - x * 0.7], 0.034]);
    for (const [x, y, z] of [[0.05, 0, 0], [0.07, -0.02, 0.03], [0.03, -0.02, -0.006]]) locks.push([[x, Y - 0.01 + y, z0 - 0.072 + z], [x * 1.12, Y - 0.115 + y, z0 - 0.108 + z], 0.03]);
  }
  const torso = (p) => {
    const q = [Math.abs(p[0]), p[1], p[2]]; let d = ell(p, [0, Y - 0.013, 0.105], [0.09 * g, 0.12 * b.depth, 0.142]); d = smin(d, ell(p, [0, Y - 0.004, (0.06 + z0) * 0.5], [0.086 * g * (0.5 + b.belly * 0.5), 0.1 * b.belly * (0.5 + b.depth * 0.5), 0.17 * b.len]), 0.08); d = smin(d, ell(p, [0, Y + 0.002, z0 + 0.008], [0.084 * g, 0.1 * (0.6 + b.depth * 0.4), 0.115]), 0.07);
    d = smin(d, ell(q, [J.flu[0] * 0.95, 0.335 + u, 0.142], [0.044 * g, 0.09 * S, 0.064]), 0.045); d = smin(d, ell(q, [J.hlu[0] * 0.98, 0.312 + u, z0 + 0.012], [0.052 * g, 0.1 * S, 0.086]), 0.045);
    if (b.nub) d = smin(d, ell(q, [0.036, Y - 0.012, z0 - 0.07], [0.056, 0.084, 0.06]), 0.03); // a corgi's famous behind
    d = smin(d, b.cute ? cone(p, [0, Y + 0.03, 0.15], [0, H[1] - 0.05, 0.245], 0.086 * b.neck, 0.07 * b.neck) : cone(p, [0, Y + 0.04, 0.15], [0, H[1] - 0.012, H[2] - 0.03 * hs], 0.077 * b.neck, 0.05 * b.neck), 0.055);
    if (b.ruff) d = smin(d, ell(p, [0, Y + 0.018, b.cute ? 0.2 : 0.218], [0.084 + 0.022 * b.ruff, 0.084 + 0.02 * b.ruff, 0.052 + 0.014 * b.ruff]), 0.05);
    for (const [a, c, r] of locks) d = smin(d, cone(q, a, c, r, 0.008), 0.034);
    return d;
  };
  const body = (p) => {
    const q = [Math.abs(p[0]), p[1], p[2]]; let d = torso(p), l = cone(q, J.flu, J.fll, 0.044 * th, 0.033 * th); l = smin(l, cone(q, J.fll, J.flp, 0.0315 * th, 0.024 * th), 0.02);
    let paw = ell(q, [J.flp[0], 0.026, 0.158], [0.032 * th, 0.027, 0.041]); for (let i = 0; i < 4; i++) paw = smin(paw, ell(q, [J.flp[0] + (i - 1.5) * 0.0152 * th, 0.019, 0.187 - Math.abs(i - 1.5) * 0.009], [0.0108 * th, 0.0168, 0.0195]), 0.005); l = smin(l, paw, 0.022);
    let h2 = cone(q, J.hlu, J.hll, 0.062 * th * (0.75 + 0.25 * k), 0.041 * th); h2 = smin(h2, cone(q, J.hll, J.hlm, 0.036 * th, 0.02 * th), 0.025); h2 = smin(h2, cone(q, J.hlm, J.hlp, 0.0205 * th, 0.021 * th), 0.014); const pz = J.hlp[2] + 0.026;
    paw = ell(q, [J.hlp[0], 0.026, pz], [0.03 * th, 0.026, 0.045]); for (let i = 0; i < 4; i++) paw = smin(paw, ell(q, [J.hlp[0] + (i - 1.5) * 0.0145 * th, 0.019, pz + 0.034 - Math.abs(i - 1.5) * 0.007], [0.0104 * th, 0.0162, 0.019]), 0.005); h2 = smin(h2, paw, 0.02); d = smin(d, smin(l, h2, 0.02), 0.035);
    let t = 1e3, t2 = 1e3; for (let i = 0; i < 6; i++) { const e = cone(p, J['t' + i], J['t' + (i + 1)], tr(i), tr(i + 1)); if (i < 1) t = e; else t2 = smin(t2, e, 0.008); } return Math.min(smin(d, t, 0.035), smin(t2, t, 0.012)); // the tail may pass close above the back without growing onto it
  };
  const mz = b.mz, mw = b.mw, C = b.cheek, c0 = b.cute;
  const head = (p) => {
    const q = [Math.abs(p[0]), p[1], p[2]]; let d = c0 ? ell(p, h(0, 0.012, -0.002), [s(0.086), s(0.073), s(0.077)]) : ell(p, h(0, 0.008, -0.004), [s(0.07), s(0.063), s(0.075)]);
    d = c0 ? smin(d, ell(q, h(0.045 * C, -0.026, 0.01), [s(0.046), s(0.042), s(0.048)]), s(0.035)) : smin(d, ell(q, h(0.04 * C, -0.02, 0.006), [s(0.037), s(0.039), s(0.047)]), s(0.034)); // cheeks
    if (!c0) { d = smin(d, ell(q, h(0.022, 0.038, 0.036), [s(0.026), s(0.019), s(0.029)]), s(0.02)); d = smin(d, ell(q, h(0.036, -0.012, 0.05), [s(0.019), s(0.015), s(0.022)]), s(0.024)); } // brow and cheekbone
    const y0 = c0 ? -0.012 : -0.009, y1 = c0 ? -0.02 : -0.015; d = smin(d, cone(p, h(0, y0, M - 0.01), h(0, y1, M + mz), s((c0 ? 0.036 : 0.0345) * mw), s((c0 ? 0.0225 : 0.0225) * mw)), s(c0 ? 0.03 : 0.026)); // muzzle
    d = smin(d, ell(q, h(0.0155 * mw, y1 - 0.0115, M + mz * 0.72), [s(0.0185 * mw), s(0.0165), s(0.028 + mz * 0.12)]), s(0.014)); // lips
    d = smin(d, ell(p, h(0, y1 + 0.0065, M + mz + 0.009), [s(0.0125), s(0.0105), s(0.0135)]), s(0.01)); // under the nose
    d = smax(d, p[2] > H[2] + s(M + 0.008) ? H[1] + s(y1 - 0.0275) - p[1] : -1, s(0.004)); // flat where the jaw closes against it
    if (b.hang) for (const [x, y, z, L, a] of [[0.07, -0.004, -0.02, 0.05, -0.5], [0.066, -0.03, -0.012, 0.058, -0.85], [0.052, -0.05, -0.004, 0.056, -1.15], [0.074, 0.022, -0.026, 0.036, -0.2]]) d = smin(d, cone(q, h(x, y, z), h(x + Math.cos(a) * L, y + Math.sin(a) * L, z - 0.022), s(0.02), s(0.002)), s(0.014));
    else if (b.fur > 1.4 || c0) for (const [x, y, z, L, a] of [[0.066, -0.016, -0.012, 0.03, -0.35], [0.066, -0.036, -0.008, 0.032, -0.75], [0.054, -0.053, -0.002, 0.028, -1.1]]) d = smin(d, cone(q, h(x, y, z), h(x + Math.cos(a) * L, y + Math.sin(a) * L, z - 0.014), s(0.018), s(0.0025)), s(0.014));
    if (!c0) d = smax(d, -(len(q[0] - eye[0], q[1] - eye[1], q[2] - eye[2] - s(0.005)) - s(0.0152)), s(0.008)); // sockets
    return d;
  };
  // the lower jaw is a piece of its own, so the mouth can really open
  const jy = (c0 ? -0.02 : -0.015) - 0.029, jaw = (p) => { const q = [Math.abs(p[0]), p[1], p[2]]; let d = cone(p, h(0, jy + 0.002, M - 0.022), h(0, jy - 0.001, M + mz * 0.86), s(0.021 * mw), s(0.0125 * mw)); d = smin(d, ell(q, h(0.007, jy - 0.002, M + mz * 0.84), [s(0.011), s(0.0095), s(0.013)]), s(0.008)); return smax(d, p[1] - (H[1] + s(jy + 0.0045)), s(0.005)); };
  return { J, eye, body, torso, head, jaw, all: (p) => smin(body(p), head(p), c0 ? 0.024 : 0.045) };
}
export const dogTail = (b) => ({ T: TAIL[b.tailK], tr: (i) => TAIL[b.tailK].r[i] * b.tail });
// skin, bones and hair for one dog, in the same shape as buildCat
export function buildDog(b, fine, B, BONES) {
  const S = dogSdf(b), J = S.J, axis = (pts) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const [a, st] = pts[i], e = pts[i + 1][0], n = Math.max(1, Math.round((e - a) / (st * fine))); for (let k = 0; k < n; k++) o.push(a + ((e - a) * k) / n); } o.push(pts[pts.length - 1][0]); return o; }, s = b.head, H = J.head, T = dogTail(b);
  let zl = J.hlp[2] - 0.05, yt = H[1] + 0.12 * s; for (let i = 0; i < 7; i++) { zl = Math.min(zl, J['t' + i][2] - T.tr(i) - 0.02); yt = Math.max(yt, J['t' + i][1] + T.tr(i) + 0.02); } const top = H[1] - 0.07 * s, zn = H[2] + (MZ(b) + b.mz + 0.03) * s;
  const X = axis([[-0.2, 0.015], [-0.1, 0.0092], [0.1, 0.015], [0.2, 0]]), Y = axis([[-0.012, 0.0088], [0.06, 0.0125], [top, 0.0086], [H[1] + 0.085 * s, 0.014], [yt + 0.01, 0]]), Z = axis([[zl, 0.0145], [0.2, 0.0086], [zn, 0]]);
  const A = polygonise(S.all, X, Y, Z), jz = [H[2] + (MZ(b) - 0.05) * s, zn], jj = polygonise(S.jaw, axis([[-0.032 * s, 0.0062], [0.032 * s, 0]]), axis([[H[1] - 0.08 * s, 0.0058], [H[1] - 0.012 * s, 0]]), axis([[jz[0], 0.0075], [jz[1], 0]])), n0 = A.pos.length / 3, pos = A.pos.concat(jj.pos), idx = A.idx.concat(jj.idx.map((i) => i + n0)), n = pos.length / 3, nrm = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), fur = new Float32Array(n * 4);
  const seg = [], add = (nme, a, c, r) => seg.push([B[nme], a, c, r]), Y0 = b.mid, z0 = b.hz, k = b.hk, F = 0.55 + 0.45 * k;
  add('hips', [0, Y0, z0 - 0.06], [0, Y0 + 0.005, z0 + 0.06], 0.12); add('spine', [0, Y0 + 0.005, z0 + 0.09], [0, Y0 + 0.005, 0.02], 0.12); add('chest', [0, Y0 - 0.005, 0.05], [0, Y0 + 0.005, 0.17], 0.12); add('neck', [0, Y0 + 0.05, 0.19], [0, H[1] - 0.055 * s, 0.245], 0.075); add('head', H, [0, H[1] - 0.012 * s, H[2] + (MZ(b) + b.mz) * s], 0.088 * s);
  if (b.nub) add('t0', J.t0, J.t3, 0.045); else for (let i = 0; i < 6; i++) add('t' + i, J['t' + i], J['t' + (i + 1)], 0.05);
  for (const r of ['l', 'r']) { const f = 'f' + r, q = 'h' + r; add(f + 'u', J[f + 'u'], J[f + 'l'], 0.055 * F); add(f + 'l', J[f + 'l'], J[f + 'p'], 0.04 * F); add(f + 'p', [J[f + 'p'][0], 0.026, 0.142], [J[f + 'p'][0], 0.02, 0.19], 0.034); add(q + 'u', J[q + 'u'], J[q + 'l'], 0.066 * F); add(q + 'l', J[q + 'l'], J[q + 'm'], 0.042 * F); add(q + 'm', J[q + 'm'], J[q + 'p'], 0.034 * F); add(q + 'p', [J[q + 'p'][0], 0.024, J[q + 'p'][2] + 0.01], [J[q + 'p'][0], 0.02, J[q + 'p'][2] + 0.06], 0.034); }
  const e = 0.0015, legTop = 0.335 + b.up;
  for (let i = 0; i < n; i++) {
    const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], jaw = i >= n0, f = jaw ? S.jaw : S.all; let gx = f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), gy = f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), gz = f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e]); const gl = len(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl; nrm.set([gx, gy, gz], i * 3);
    if (jaw) { si[i * 4] = B.jaw; sw[i * 4] = 255; fur.set([0, -0.2, -0.98, 0.0016], i * 4); continue; }
    const inBody = S.torso(p) < 0.01, isHead = S.head(p) < 0.004, c = seg.map(([bi, a, c2, r]) => { let d = Math.max(0, cone(p, a, c2, 0, 0)) / r; const nm = BONES[bi]; if ('fh'.includes(nm[0]) && nm.length === 3) { const side = nm[1] === 'l' ? 1 : -1; if (p[0] * side < 0) d += 3; if (nm[2] === 'u') d += 0.12 + Math.max(0, (p[1] - legTop + 0.005) * 5); } if (nm[0] === 't' && inBody && nm !== 't0') d += 3; if (nm[0] !== 't' && !inBody && !isHead && p[1] > Y0 + 0.13 && p[2] < 0.08) d += 3; if (nm === 'head') { const lo = H[1] - 0.075 * s; if (p[1] < lo) d += (lo - p[1]) * 12; if (isHead) d *= 0.3; } return [bi, Math.exp(-d * d * 3.2)]; }).sort((x, y) => y[1] - x[1]).slice(0, 4), tot = c.reduce((q, x) => q + x[1], 0) || 1; let left = 255; c.forEach(([bi, w], q) => { const v = q === 3 ? left : Math.min(left, Math.round((w / tot) * 255)); si[i * 4 + q] = bi; sw[i * 4 + q] = v; left -= v; });
    // hair: how long, then which way it lies
    const hp = [(p[0] - H[0]) / s, (p[1] - H[1]) / s, (p[2] - H[2]) / s], M = MZ(b), hd = len(hp[0], hp[1], hp[2] - clamp(hp[2], 0, M + b.mz)), isH = hd < 0.12, fc = isH ? clamp((hp[2] - 0.005) / 0.05, 0, 1) : 0, muz = isH ? clamp((hp[2] - 0.045) / 0.02, 0, 1) : 0, tailT = !inBody && !isHead && (p[2] < z0 - 0.09 || p[1] > Y0 + 0.13) ? 1 : 0, low = clamp((legTop - 0.1 * k - p[1]) / (0.12 * k), 0, 1) * (1 - tailT);
    let L = (b.cute ? 0.0125 : 0.0185) * (1 - fc * 0.72) * (1 - muz * 0.55) * (1 - low * 0.62); L *= 0.55 + 0.45 * b.fur; L += tailT * 0.009 * b.fur * (b.nub ? 0.4 : 1); L += b.ruff * 0.012 * clamp(1 - len(p[1] - Y0 - 0.03, p[2] - 0.22) / 0.13, 0, 1) * (1 - fc); if (b.hang && !isH) L += 0.006 * (1 - low); if (p[2] < z0 - 0.02 && !tailT && p[1] < Y0) L += 0.005 * b.fur * (1 - low); L = Math.min(L, 0.042);
    let cx = p[0] * 1.5, cy = -0.45 - low - (b.hang || 0) * 0.5, cz = -1; if (isH) { cx = hp[0] * 6; cy = hp[1] * 6 + 0.1; cz = -0.9 - muz; } if (low > 0.5) { cx = 0; cy = -1; cz = -0.1; } if (tailT) { let bi2 = 0, bd = 9; for (let q = 0; q < 6; q++) { const d = cone(p, J['t' + q], J['t' + (q + 1)], 0, 0); if (d < bd) { bd = d; bi2 = q; } } const a = J['t' + bi2], c2 = J['t' + (bi2 + 1)]; cx = 0; cy = (c2[1] - a[1]) * 12; cz = (c2[2] - a[2]) * 12; }
    const dn = cx * gx + cy * gy + cz * gz; cx -= gx * dn; cy -= gy * dn; cz -= gz * dn; const cl = len(cx, cy, cz) || 1; fur.set([cx / cl, cy / cl, cz / cl, L], i * 4);
  }
  return { pos: new Float32Array(pos), nrm, si, sw, fur, idx: n < 65536 ? new Uint16Array(idx) : new Uint32Array(idx), jaw: n0 };
}
