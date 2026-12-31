// The solid world: axis-aligned boxes in a grid. Fast enough for ten cats, a dozen flying mugs and a camera.
const CS = 1;
export class World {
  constructor() { this.boxes = []; this.g = new Map(); this.stamp = 0; this.hf = null; this.land = { soft: 0, ground: 1, y1: 0 }; }
  add(x0, y0, z0, x1, y1, z1, o = {}) { const b = { x0, y0, z0, x1, y1, z1, s: 0, soft: 0, oneway: false, cam: true, nav: true, on: true, color: [0.5, 0.5, 0.5], ...o }; this.boxes.push(b); for (let i = Math.floor(x0 / CS); i <= Math.floor(x1 / CS); i++) for (let k = Math.floor(z0 / CS); k <= Math.floor(z1 / CS); k++) { const key = i * 4096 + k; if (!this.g.has(key)) this.g.set(key, []); this.g.get(key).push(b); } return b; }
  // moves a box somewhere else, corner first
  shift(b, x, y, z) { const each = (f) => { for (let i = Math.floor(b.x0 / CS); i <= Math.floor(b.x1 / CS); i++) for (let k = Math.floor(b.z0 / CS); k <= Math.floor(b.z1 / CS); k++) f(i * 4096 + k); }; each((k) => { const c = this.g.get(k), j = c ? c.indexOf(b) : -1; if (j >= 0) c.splice(j, 1); }); b.x1 += x - b.x0; b.x0 = x; b.y1 += y - b.y0; b.y0 = y; b.z1 += z - b.z0; b.z0 = z; each((k) => { if (!this.g.has(k)) this.g.set(k, []); this.g.get(k).push(b); }); }
  // which boxes stop a look, and a ghost: walls, floors and anything as tall as a room
  sight() { for (const b of this.boxes) b.cam = !!(b.wall || b.floor || b.stair || b.glass || (b.y1 - b.y0 > 1.95 && b.cam !== false && b.x1 - b.x0 > 0.3 && b.z1 - b.z0 > 0.3)) && b.cam !== false; }
  query(x0, z0, x1, z1, out) { out.length = 0; const s = ++this.stamp; for (let i = Math.floor(x0 / CS); i <= Math.floor(x1 / CS); i++) for (let k = Math.floor(z0 / CS); k <= Math.floor(z1 / CS); k++) { const c = this.g.get(i * 4096 + k); if (c) for (const b of c) if (b.s !== s && b.on) { b.s = s; if (b.x1 > x0 && b.x0 < x1 && b.z1 > z0 && b.z0 < z1) out.push(b); } } return out; }
  // moves an upright cylinder and slides along what it meets. e: {x,y,z,vx,vy,vz,r,h,grounded}
  move(e, dt, step = 0.26) {
    const L = this.tmp || (this.tmp = []), n = Math.max(1, Math.ceil((Math.hypot(e.vx, e.vz) * dt) / (e.r * 0.7)), Math.ceil((Math.abs(e.vy) * dt) / 0.2)), h = dt / n; e.wall = null; let land = null;
    for (let s = 0; s < n; s++) {
      e.x += e.vx * h; e.z += e.vz * h; this.query(e.x - e.r - 0.05, e.z - e.r - 0.05, e.x + e.r + 0.05, e.z + e.r + 0.05, L); const st = e.grounded ? step : 0.1;
      for (let it = 0; it < 2; it++) for (const b of L) { if (b.oneway || (e.thru && !b.cam) || e.y + st >= b.y1 || e.y + e.h <= b.y0) continue; const cx = Math.max(b.x0, Math.min(e.x, b.x1)), cz = Math.max(b.z0, Math.min(e.z, b.z1)); let dx = e.x - cx, dz = e.z - cz, d = dx * dx + dz * dz; if (d >= e.r * e.r) continue; if (d > 1e-8) { d = Math.sqrt(d); const p = e.r - d; dx /= d; dz /= d; e.x += dx * p; e.z += dz * p; } else { const l = e.x - b.x0, r = b.x1 - e.x, f = e.z - b.z0, k = b.z1 - e.z, m = Math.min(l, r, f, k); dx = dz = 0; if (m === l) { dx = -1; e.x = b.x0 - e.r; } else if (m === r) { dx = 1; e.x = b.x1 + e.r; } else if (m === f) { dz = -1; e.z = b.z0 - e.r; } else { dz = 1; e.z = b.z1 + e.r; } } const vn = e.vx * dx + e.vz * dz; if (vn < 0) { e.vx -= vn * dx; e.vz -= vn * dz; } e.wall = b; e.wnx = dx; e.wnz = dz; }
      const oy = e.y; e.y += e.vy * h; e.grounded = false; const fr = e.r * 0.72; let best = null, by = -1e9;
      for (const b of L) { if ((e.thru && !b.cam) || e.x + fr <= b.x0 || e.x - fr >= b.x1 || e.z + fr <= b.z0 || e.z - fr >= b.z1) continue; if (e.vy <= 0.01 && e.y <= b.y1 + 0.02 && oy >= b.y1 - (b.oneway ? 0.06 : st + 0.02)) { if (b.y1 > by) { by = b.y1; best = b; } } else if (!b.oneway && e.vy > 0 && e.y + e.h > b.y0 && oy + e.h <= b.y0 + 0.08) { e.y = b.y0 - e.h; e.vy = 0; } }
      if (this.hf) { const g = this.hf(e.x, e.z); if (e.y < g + (e.vy <= 0.01 ? 0.02 : 0) && g > by) { by = g; best = this.land; if (e.vy > 0) { e.y = g; best = null; } } }
      if (best) { land = best; e.y = by; if (e.vy < 0) { e.impact = -e.vy; e.vy = 0; } e.grounded = true; }
    } e.ground = land; return land;
  }
  // stays glued to stairs going down
  snap(e, d) { const L = this.tmp || (this.tmp = []); const fr = e.r * 0.72; this.query(e.x - fr, e.z - fr, e.x + fr, e.z + fr, L); let by = -1e9, bb = null; for (const b of L) if (b.y1 <= e.y + 0.02 && b.y1 >= e.y - d && b.y1 > by) { by = b.y1; bb = b; } if (this.hf) { const g = this.hf(e.x, e.z); if (g <= e.y + 0.02 && g >= e.y - d && g > by) { by = g; bb = this.land; } } if (bb) { e.y = by; e.grounded = true; e.ground = bb; e.vy = 0; } return !!bb; }
  floorAt(x, z, y, r = 0.05) { const L = this.t2 || (this.t2 = []); this.query(x - r, z - r, x + r, z + r, L); let by = -1e9; for (const b of L) if (b.y1 <= y + 0.05 && b.y1 > by) by = b.y1; if (this.hf) { const g = this.hf(x, z); if (g <= y + 0.3 && g > by) by = g; } return by; }
  // distance to the first solid along a ray, or max. pad grows the boxes
  ray(ox, oy, oz, dx, dy, dz, max, pad = 0, cam = false, ignore = null) {
    const L = this.t3 || (this.t3 = []), ex = ox + dx * max, ez = oz + dz * max; this.query(Math.min(ox, ex) - pad - 0.01, Math.min(oz, ez) - pad - 0.01, Math.max(ox, ex) + pad + 0.01, Math.max(oz, ez) + pad + 0.01, L); let best = max; this.hit = null;
    for (const b of L) { if ((cam && !b.cam) || b === ignore) continue; let t0 = 0, t1 = best; for (let a = 0; a < 3; a++) { const o = a === 0 ? ox : a === 1 ? oy : oz, d = a === 0 ? dx : a === 1 ? dy : dz, lo = (a === 0 ? b.x0 : a === 1 ? b.y0 : b.z0) - pad, hi = (a === 0 ? b.x1 : a === 1 ? b.y1 : b.z1) + pad; if (Math.abs(d) < 1e-9) { if (o < lo || o > hi) { t0 = 1; t1 = 0; break; } } else { let p = (lo - o) / d, q = (hi - o) / d; if (p > q) { const k = p; p = q; q = k; } if (p > t0) t0 = p; if (q < t1) t1 = q; if (t0 > t1) break; } } if (t0 <= t1 && t0 < best && !(t0 === 0 && cam === 'skip')) { best = t0; this.hit = b; } } if (this.hf && dy < 0.6) { const n = Math.ceil(best / 0.3); for (let i = 1; i <= n; i++) { const t = Math.min(best, i * 0.3); if (oy + dy * t < this.hf(ox + dx * t, oz + dz * t) + Math.min(pad, 0.12)) return Math.max(0, t - 0.3); } } return best;
  }
  clear(a, b, pad = 0) { const dx = b.x - a.x, dy = b.y - a.y, dz = b.z - a.z, d = Math.hypot(dx, dy, dz); if (d < 0.01) return true; return this.ray(a.x, a.y, a.z, dx / d, dy / d, dz / d, d, pad, true) >= d - 0.05; }
}
