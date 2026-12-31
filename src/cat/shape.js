// The body of a cat, sculpted as a smooth distance field and turned into a skinned mesh.
// Facing +z, y up. One "build" object describes how heavy, leggy or fluffy a cat is.
export const BUILDS = {
  // broad tomcat: deep chest, wide cheeks, short dense coat
  heavy: { girth: 1.24, belly: 1.2, leg: 1.12, head: 1.1, cheek: 1.32, neck: 1.25, ear: 1.3, earW: 0.95, round: 0.5, splay: 0.46, eye: 0.93, lid: 0.27, tail: 1.05, tailLen: 1, fur: 0.85, ruff: 0.2, snout: 1.05 },
  // medium, lithe
  sleek: { girth: 0.94, belly: 0.9, leg: 0.96, head: 1.0, cheek: 1.0, neck: 0.95, ear: 1.08, earW: 1, round: 0.3, splay: 0.26, eye: 0.97, lid: 0.18, tail: 0.9, tailLen: 1.08, fur: 0.7, ruff: 0, snout: 1 },
  // small frame under a lot of coat
  fluffy: { girth: 1.0, belly: 1.0, leg: 1.0, head: 0.98, cheek: 1.12, neck: 1.2, ear: 0.96, earW: 1, round: 0.4, splay: 0.28, eye: 0.97, lid: 0.18, tail: 1.65, tailLen: 1.0, fur: 1.9, ruff: 1, snout: 0.9 },
  // the same three as a painter would draw them: big round heads, short necks, wide calm eyes and small muzzles
  heavyP: { cute: 1, girth: 1.1, belly: 1.1, leg: 1.14, head: 1.5, cheek: 1.12, neck: 1.0, ear: 0.92, earX: 0.05, earY: 0.062, earW: 1.0, round: 0.55, splay: 0.42, eye: 1.05, lid: 0.03, low: 0.86, tail: 1.2, tailLen: 0.95, fur: 0.85, ruff: 0.25, snout: 1, tuft: 1.0 },
  sleekP: { cute: 1, girth: 0.95, belly: 0.95, leg: 1.0, head: 1.42, cheek: 1.0, neck: 0.92, ear: 0.92, earX: 0.05, earY: 0.062, earW: 0.98, round: 0.35, splay: 0.32, eye: 1.05, lid: 0.03, low: 0.86, tail: 1.05, tailLen: 1.0, fur: 0.7, ruff: 0, snout: 1, tuft: 0.85 },
  fluffyP: { cute: 1, girth: 1.0, belly: 1.0, leg: 1.06, head: 1.42, cheek: 1.12, neck: 1.05, ear: 0.84, earX: 0.05, earY: 0.062, earW: 1.0, round: 0.5, splay: 0.36, eye: 1.05, lid: 0.03, low: 0.86, tail: 1.75, tailLen: 0.95, fur: 1.6, ruff: 0.7, snout: 1, tuft: 1.45 },
};

export const BONES = ['hips', 'spine', 'chest', 'neck', 'head', 'earL', 'earR', 't0', 't1', 't2', 't3', 't4', 't5',
  'flu', 'fll', 'flp', 'fru', 'frl', 'frp', 'hlu', 'hll', 'hlm', 'hlp', 'hru', 'hrl', 'hrm', 'hrp', 'jaw'];
export const PARENT = [-1, 0, 1, 2, 3, 4, 4, 0, 7, 8, 9, 10, 11, 2, 13, 14, 2, 16, 17, 0, 19, 20, 21, 0, 23, 24, 25, 4];
export const B = Object.fromEntries(BONES.map((n, i) => [n, i]));

export function joints(b) {
  const g = b.girth, w = 0.068 + 0.018 * (g - 1) * 4 * 0.6, tl = 0.094 * b.tailLen;
  const J = {
    hips: [0, 0.385, -0.2], spine: [0, 0.4, -0.05], chest: [0, 0.392, 0.12], neck: [0, 0.445, 0.235], head: [0, 0.535, 0.32], jaw: [0, 0.505, 0.36],
    earL: [0.05 * b.head, 0.6 + 0.012 * b.head, 0.315], earR: [-0.05 * b.head, 0.6 + 0.012 * b.head, 0.315],
    flu: [w, 0.335, 0.15], fll: [w + 0.006, 0.19, 0.11], flp: [w + 0.004, 0.05, 0.135],
    hlu: [w + 0.004, 0.33, -0.2], hll: [w + 0.018, 0.205, -0.115], hlm: [w + 0.012, 0.115, -0.262], hlp: [w + 0.012, 0.036, -0.225],
  };
  if (b.cute) { const s = b.head; J.neck = [0, 0.435, 0.2]; J.head = [0, 0.548 + 0.008 * (s - 1.42) * 10, 0.262]; J.jaw = [0, J.head[1] - 0.03 * s, J.head[2] + 0.04 * s]; for (const [k, d] of [['earL', 1], ['earR', -1]]) J[k] = [0.05 * s * d, J.head[1] + 0.05 * s, J.head[2] - 0.006]; }
  for (const k of ['flu', 'fll', 'flp', 'hlu', 'hll', 'hlm', 'hlp']) { const r = 'fh'.includes(k[0]) ? k[0] + 'r' + k[2] : k; J[r] = [-J[k][0], J[k][1], J[k][2]]; }
  let y = 0.425, z = -0.305; for (let i = 0; i < 7; i++) { J['t' + i] = [0, y, z]; const a = [0.1, 0.05, 0.02, 0, 0, 0, 0][i]; y += Math.sin(a) * tl; z -= Math.cos(a) * tl; }
  return J;
}

const len = Math.hypot, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// tapered capsule
function cone(p, a, b, r1, r2) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2]; const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return len(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h); }
function ell(p, c, r) { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2]; const k0 = len(x, y, z), k1 = len(x / r[0], y / r[1], z / r[2]); return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; }
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
const smax = (a, b, k) => -smin(-a, -b, k);

// where the eyes sit on the head, how wide the ball is, and how far the muzzle is drawn in
export const FACE = (b) => (b.cute ? { x: 0.0405, y: -0.001, z: 0.0425, r: 0.0325, yaw: 0.38, m: 0.72 } : { x: 0.0365, y: 0.014, z: 0.066, r: 0.0262, yaw: 0.34, m: 1 });
export function sdf(b) {
  const J = joints(b), g = b.girth, H = J.head, hs = b.head, s = (v) => v * hs;
  const h = (x, y, z) => [H[0] + s(x), H[1] + s(y), H[2] + s(z)];
  const eye = [s(0.0365), H[1] + s(0.014), H[2] + s(0.066)];
  const body = (p) => {
    const q = [Math.abs(p[0]), p[1], p[2]];
    // torso
    let d = b.cute ? ell(p, [0, 0.368, 0.1], [0.094 * g, 0.112 * (0.5 + g * 0.5), 0.132]) : ell(p, [0, 0.372, 0.115], [0.098 * g, 0.122 * (0.5 + g * 0.5), 0.15]);
    d = smin(d, ell(p, [0, 0.366, -0.03], [0.094 * g * (0.6 + b.belly * 0.4), 0.105 * b.belly, 0.17]), 0.08);
    d = smin(d, ell(p, [0, 0.375, -0.195], [0.09 * g, 0.108 * (0.6 + g * 0.4), 0.13]), 0.07);
    // shoulders and haunches
    d = smin(d, ell(q, [J.flu[0] * 0.95, 0.335, 0.145], [0.046 * g, 0.092, 0.07]), 0.045);
    d = smin(d, ell(q, [J.hlu[0] * 0.98, 0.3, -0.19], [0.052 * g, 0.1, 0.09]), 0.045);
    // neck and ruff
    d = b.cute ? smin(d, cone(p, [0, 0.41, 0.15], [0, 0.5, 0.24], 0.084 * b.neck, 0.072 * b.neck), 0.06) : smin(d, cone(p, [0, 0.42, 0.17], [0, 0.515, 0.29], 0.08 * b.neck, 0.066 * b.neck), 0.06);
    if (b.ruff) d = smin(d, ell(p, [0, 0.4, b.cute ? 0.195 : 0.225], [0.09 * (0.8 + b.ruff * 0.25), b.cute ? 0.085 : 0.105, b.cute ? 0.062 : 0.075]), 0.05);
    // legs
    const L = b.leg;
    let l = cone(q, J.flu, J.fll, 0.047 * L, 0.034 * L); l = smin(l, cone(q, J.fll, J.flp, 0.0335 * L, 0.0255 * L), 0.02);
    let paw = ell(q, [J.flp[0], 0.026, 0.158], [0.034 * L, 0.027, 0.043]);
    for (let i = 0; i < 4; i++) paw = smin(paw, ell(q, [J.flp[0] + (i - 1.5) * 0.0165 * L, 0.019, 0.186 - Math.abs(i - 1.5) * 0.008], [0.0115 * L, 0.0165, 0.0195]), 0.006);
    l = smin(l, paw, 0.022);
    let k = cone(q, J.hlu, J.hll, 0.064 * L, 0.044 * L); k = smin(k, cone(q, J.hll, J.hlm, 0.038 * L, 0.0215 * L), 0.025); k = smin(k, cone(q, J.hlm, J.hlp, 0.0215 * L, 0.022 * L), 0.014);
    paw = ell(q, [J.hlp[0], 0.026, -0.195], [0.032 * L, 0.026, 0.048]);
    for (let i = 0; i < 4; i++) paw = smin(paw, ell(q, [J.hlp[0] + (i - 1.5) * 0.0155 * L, 0.019, -0.161 - Math.abs(i - 1.5) * 0.007], [0.011 * L, 0.016, 0.019]), 0.006);
    k = smin(k, paw, 0.02);
    d = smin(d, smin(l, k, 0.02), 0.035);
    // tail
    let t = 1e3; for (let i = 0; i < 6; i++) { const r0 = tailR(b, i / 6), r1 = tailR(b, (i + 1) / 6); t = Math.min(t, cone(p, J['t' + i], J['t' + (i + 1)], r0, r1)); }
    return smin(d, t, 0.04);
  };
  const head = (p) => {
    const q = [Math.abs(p[0]), p[1], p[2]];
    let d = ell(p, h(0, 0.012, 0), [s(0.079), s(0.07), s(0.077)]);
    d = smin(d, ell(q, h(0.041 * b.cheek, -0.022, 0.022), [s(0.043), s(0.04), s(0.045)]), s(0.03)); // cheeks
    d = smin(d, ell(q, h(0.034, 0.043, 0.048), [s(0.027), s(0.0145), s(0.024)]), s(0.024)); // brow
    d = smin(d, cone(p, h(0, 0.02, 0.055), h(0, -0.012, 0.089), s(0.0205), s(0.0145)), s(0.022)); // bridge
    d = smin(d, ell(q, h(0.0168, -0.0335, 0.079 * b.snout), [s(0.0225), s(0.0185), s(0.0215)]), s(0.012)); // whisker pads
    d = smin(d, ell(p, h(0, -0.053, 0.064), [s(0.02), s(0.0135), s(0.021)]), s(0.012)); // chin
    d = smin(d, ell(p, h(0, -0.0145, 0.099 * b.snout), [s(0.0098), s(0.0068), s(0.0072)]), s(0.006)); // nose
    // eye sockets
    d = smax(d, -(len(q[0] - eye[0], q[1] - eye[1], q[2] - eye[2] - s(0.004)) - s(0.0262)), s(0.008));
    return d;
  };
  if (!b.cute) return { J, eye, body, head, all: (p) => smin(body(p), head(p), 0.045) };
  const e = FACE(b), mz = (x, y, z) => h(x * e.m, -0.02 + (y + 0.02) * e.m, 0.0615 + (z - 0.0615) * e.m), m = (v) => s(v) * e.m, T = b.tuft;
  const round = (p) => {
    const q = [Math.abs(p[0]), p[1], p[2]];
    let d = ell(p, h(0, 0.012, 0), [s(0.0875), s(0.0745), s(0.0775)]);
    d = smin(d, ell(q, h(0.044 * b.cheek, -0.027, 0.014), [s(0.046), s(0.0405), s(0.046)]), s(0.035)); // full cheeks
    d = smin(d, cone(p, mz(0, 0.012, 0.06), mz(0, -0.014, 0.088), m(0.019), m(0.014)), s(0.026)); // a short bridge
    d = smin(d, ell(q, mz(0.0168, -0.0335, 0.079), [m(0.0235), m(0.019), m(0.0215)]), s(0.012));
    d = smin(d, ell(p, mz(0, -0.053, 0.066), [m(0.021), m(0.0145), m(0.021)]), s(0.012));
    d = smin(d, ell(p, mz(0, -0.0145, 0.099), [m(0.0115), m(0.0078), m(0.0072)]), s(0.004));
    // tufts of cheek fur, swept out and down
    for (const [x, y, z, L, a] of [[0.074, -0.016, -0.004, 0.03, -0.25], [0.074, -0.034, 0.0, 0.034, -0.55], [0.062, -0.051, 0.004, 0.03, -0.95]]) d = smin(d, cone(q, h(x, y, z), h(x + Math.cos(a) * L * T, y + Math.sin(a) * L * T, z - 0.012), s(0.0155), s(0.0022)), s(0.012));
    return d; // the eyes are laid on top, so nothing is cut for them
  };
  return { J, eye, body, head: round, all: (p) => smin(body(p), round(p), 0.022) };
}
export const tailR = (b, t) => (0.0275 * (1 - t * 0.35) + (b.tail - 1) * 0.024 * Math.sin(Math.min(1, t * 1.25 + 0.12) * Math.PI * 0.62)) * (0.75 + 0.25 * b.tail) * (t > 0.95 ? 0.72 : 1);

// surface nets on a grid whose spacing can vary along each axis
export function polygonise(f, X, Y, Z) {
  const nx = X.length, ny = Y.length, nz = Z.length, D = new Float32Array(nx * ny * nz), id = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) D[id(i, j, k)] = f([X[i], Y[j], Z[k]]);
  const V = new Int32Array(nx * ny * nz).fill(-1), pos = [], idx = [];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    let m = 0; const c = []; for (let n = 0; n < 8; n++) { const v = D[id(i + (n & 1), j + ((n >> 1) & 1), k + (n >> 2))]; c.push(v); if (v < 0) m |= 1 << n; }
    if (m === 0 || m === 255) continue;
    let x = 0, y = 0, z = 0, w = 0;
    for (let a = 0; a < 8; a++) for (const e of [1, 2, 4]) { if (a & e) continue; const o = a | e; if (c[a] < 0 === c[o] < 0) continue; const t = c[a] / (c[a] - c[o]); x += (a & 1) + (e === 1 ? t : 0); y += ((a >> 1) & 1) + (e === 2 ? t : 0); z += (a >> 2) + (e === 4 ? t : 0); w++; }
    x /= w; y /= w; z /= w; V[id(i, j, k)] = pos.length / 3;
    pos.push(X[i] + x * (X[i + 1] - X[i]), Y[j] + y * (Y[j + 1] - Y[j]), Z[k] + z * (Z[k + 1] - Z[k]));
  }
  const quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const s = D[id(i, j, k)] < 0;
    if (s !== D[id(i + 1, j, k)] < 0) quad(V[id(i, j - 1, k - 1)], V[id(i, j, k - 1)], V[id(i, j, k)], V[id(i, j - 1, k)], !s);
    if (s !== D[id(i, j + 1, k)] < 0) quad(V[id(i - 1, j, k - 1)], V[id(i - 1, j, k)], V[id(i, j, k)], V[id(i, j, k - 1)], !s);
    if (s !== D[id(i, j, k + 1)] < 0) quad(V[id(i - 1, j - 1, k)], V[id(i, j - 1, k)], V[id(i, j, k)], V[id(i - 1, j, k)], !s);
  }
  return { pos, idx };
}

const segD = (p, a, b) => cone(p, a, b, 0, 0);
export function buildCat(b, fine = 1) {
  const S = sdf(b), J = S.J, axis = (pts) => { const o = []; for (let i = 0; i < pts.length - 1; i++) { const [a, st] = pts[i], e = pts[i + 1][0], n = Math.max(1, Math.round((e - a) / (st * fine))); for (let k = 0; k < n; k++) o.push(a + ((e - a) * k) / n); } o.push(pts[pts.length - 1][0]); return o; };
  const tz = J.t6[2] - 0.05, X = axis([[-0.2, 0.014], [-0.11, 0.0085], [0.11, 0.014], [0.2, 0]]), Y = axis([[-0.012, 0.0085], [0.06, 0.013], [0.44, 0.0078], [b.cute ? 0.7 : 0.68, 0]]), Z = axis([[tz, 0.02], [-0.3, 0.0135], [0.24, 0.0078], [0.47, 0]]);
  const { pos, idx } = polygonise(S.all, X, Y, Z), n = pos.length / 3, nrm = new Float32Array(n * 3), si = new Uint8Array(n * 4), sw = new Uint8Array(n * 4), fur = new Float32Array(n * 4);
  // bones as segments with a reach
  const seg = [], add = (nme, a, c, r) => seg.push([B[nme], a, c, r]);
  add('hips', [0, 0.38, -0.27], [0, 0.39, -0.14], 0.12); add('spine', [0, 0.39, -0.12], [0, 0.39, 0.02], 0.12); add('chest', [0, 0.38, 0.05], [0, 0.39, 0.17], 0.12); b.cute ? add('neck', [0, 0.42, 0.17], [0, 0.46, 0.215], 0.07) : add('neck', [0, 0.43, 0.2], [0, 0.49, 0.265], 0.075); add('head', b.cute ? J.head : [0, 0.54, 0.315], b.cute ? [0, J.head[1] - 0.02, J.head[2] + 0.05] : [0, 0.52, 0.37], 0.088 * b.head); const hy = b.cute ? J.head[1] - 0.082 * b.head * 0.95 : 0.47, hz = b.cute ? 0.2 : 0.3, hR = b.cute ? 0.125 : 0.13;
  for (let i = 0; i < 6; i++) add('t' + i, J['t' + i], J['t' + (i + 1)], 0.045 * Math.max(1, b.tail * 0.8));
  for (const r of ['l', 'r']) { add('f' + r + 'u', J['f' + r + 'u'], J['f' + r + 'l'], 0.055); add('f' + r + 'l', J['f' + r + 'l'], J['f' + r + 'p'], 0.04); add('f' + r + 'p', [J['f' + r + 'p'][0], 0.03, 0.14], [J['f' + r + 'p'][0], 0.02, 0.19], 0.036); add('h' + r + 'u', J['h' + r + 'u'], J['h' + r + 'l'], 0.066); add('h' + r + 'l', J['h' + r + 'l'], J['h' + r + 'm'], 0.042); add('h' + r + 'm', J['h' + r + 'm'], J['h' + r + 'p'], 0.034); add('h' + r + 'p', [J['h' + r + 'p'][0], 0.028, -0.215], [J['h' + r + 'p'][0], 0.02, -0.16], 0.036); }
  const e = 0.0015, f = S.all;
  for (let i = 0; i < n; i++) {
    const p = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]];
    let gx = f([p[0] + e, p[1], p[2]]) - f([p[0] - e, p[1], p[2]]), gy = f([p[0], p[1] + e, p[2]]) - f([p[0], p[1] - e, p[2]]), gz = f([p[0], p[1], p[2] + e]) - f([p[0], p[1], p[2] - e]); const gl = len(gx, gy, gz) || 1; gx /= gl; gy /= gl; gz /= gl; nrm.set([gx, gy, gz], i * 3);
    const c = seg.map(([bi, a, bb, r]) => { let d = Math.max(0, segD(p, a, bb)) / r; const nm = BONES[bi]; if ('fh'.includes(nm[0]) && nm.length === 3 && nm !== 'hips') { const side = nm[1] === 'l' ? 1 : -1; if (p[0] * side < 0) d += 3; if (nm[2] === 'u') d += 0.12 + Math.max(0, (p[1] - 0.33) * 5); } if (nm === 'head') { if (p[1] < hy) d += (hy - p[1]) * 12; if (p[2] > hz && p[1] > hy || b.cute && S.head(p) < 0.004) d *= 0.3; } return [bi, Math.exp(-d * d * 3.2)]; }).sort((x, y) => y[1] - x[1]).slice(0, 4);
    const tot = c.reduce((s, x) => s + x[1], 0) || 1; let left = 255; c.forEach(([bi, w], k) => { const v = k === 3 ? left : Math.min(left, Math.round((w / tot) * 255)); si[i * 4 + k] = bi; sw[i * 4 + k] = v; left -= v; }); if (left > 0 && c.length === 4) sw[i * 4] += 0;
    // fur: length, then the way it lies
    const hp = [(p[0] - J.head[0]) / b.head, (p[1] - J.head[1]) / b.head, (p[2] - J.head[2]) / b.head], hd = len(...hp), face = clamp((hp[2] - 0.01) / 0.05, 0, 1) * clamp((0.13 - hd) / 0.03, 0, 1), tailT = clamp((-0.3 - p[2]) / 0.12, 0, 1), low = clamp((0.2 - p[1]) / 0.12, 0, 1);
    let L = 0.0125 * (1 - face * 0.78) * (1 - low * 0.6 * (1 - tailT)); L *= 0.55 + 0.45 * b.fur; L += tailT * 0.012 * (b.tail - 0.8); L += b.ruff * 0.012 * clamp(1 - len(p[1] - 0.42, p[2] - 0.24) / 0.12, 0, 1); if (p[1] < 0.3 && p[1] > 0.2 && Math.abs(p[2]) < 0.16) L += 0.006 * b.fur;
    let cx = p[0] * 1.5, cy = -0.35 - low, cz = -1; if (hd < 0.13) { cx = hp[0] * 6; cy = hp[1] * 6 + 0.1; cz = -0.7; } if (p[1] < 0.24 && !tailT) { cx = 0; cy = -1; cz = -0.1; } const dn = cx * gx + cy * gy + cz * gz; cx -= gx * dn; cy -= gy * dn; cz -= gz * dn; const cl = len(cx, cy, cz) || 1; fur.set([cx / cl, cy / cl, cz / cl, L], i * 4);
  }
  return { pos: new Float32Array(pos), nrm, si, sw, fur, idx: n < 65536 ? new Uint16Array(idx) : new Uint32Array(idx) };
}
