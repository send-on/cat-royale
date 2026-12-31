// The small set of shapes every animal is modelled from, and the step that turns the result into triangles.
export const len = Math.hypot, clamp = (x, a, b) => (x < a ? a : x > b ? b : x);
// tapered capsule
export function cone(p, a, b, r1, r2) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2]; const h = clamp((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz), 0, 1); return len(px - bx * h, py - by * h, pz - bz * h) - (r1 + (r2 - r1) * h); }
export function ell(p, c, r) { const x = (p[0] - c[0]) / r[0], y = (p[1] - c[1]) / r[1], z = (p[2] - c[2]) / r[2]; const k0 = len(x, y, z), k1 = len(x / r[0], y / r[1], z / r[2]); return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1; }
export const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
export const smax = (a, b, k) => -smin(-a, -b, k);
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

