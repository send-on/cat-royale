import { clamp, damp, dampAngle, wrapAngle } from '../core/math.js'; import { EXT, P } from '../world/place.js';
// A knocked-out pet comes back as a mischief ghost: it drifts through furniture (not walls), knocks things over, says boo,
// and slides presents to whoever it is helping. Rules only, no drawing: the match server runs this too.
export const RISE = 1.9, BOO = 7.5, BOO_R = 2.7, NAP = 45; // seconds until it rises, between two boos, reach of a boo, how long a computer ghost stays up
const HOVER = 0.5;
// one tick of a ghost, in place of the usual one
export function haunt(f, dt) {
  const I = f.in, m = f.m, mag = Math.min(1, Math.hypot(I.x, I.z)); for (const t of ['cd', 'useT', 'flash', 'float']) if (f[t] > 0) f[t] = Math.max(0, f[t] - dt); f.stun = 0; const py = f.yaw;
  if (mag > 0.08) { const a = Math.atan2(I.x, I.z); f.vx = damp(f.vx, Math.sin(a) * 6 * mag, 4.5, dt); f.vz = damp(f.vz, Math.cos(a) * 6 * mag, 4.5, dt); f.yaw = dampAngle(f.yaw, a, 9, dt); } else { f.vx = damp(f.vx, 0, 2.6, dt); f.vz = damp(f.vz, 0, 2.6, dt); }
  const fl = m.world.floorAt(f.x, f.z, f.y, 0.05), over = f.y - (fl > -5 ? fl : 0) - HOVER; if (I.jump && !(f.float > 0) && over < 2.9) { f.vy = 3.5; f.float = 0.22; m.emit('jump', { f, air: true }); }
  f.vy = damp(f.vy, I.jumpHeld && over < 2.9 ? 1.5 : over > 0 ? -Math.min(1.15, over * 2.4) : -over * 6, over < 0 ? 8 : 3, dt); const e = f.gh || (f.gh = new Body()); e.x = f.x; e.y = f.y; e.z = f.z; e.vx = f.vx; e.vy = f.vy; e.vz = f.vz; m.world.move(e, dt, 0.1); f.x = clamp(e.x, EXT.x0 + 0.2, EXT.x1 - 0.2); f.z = clamp(e.z, EXT.z0 + 0.2, EXT.z1 - 0.2); f.y = Math.max(-1, P.open ? e.y : Math.min(e.y, P.top - 0.5)); f.vx = e.vx; f.vz = e.vz; f.vy = e.vy; f.grounded = false; f.turn = damp(f.turn, wrapAngle(f.yaw - py) / Math.max(dt, 1e-3), 10, dt);
  if (I.attack && f.useT <= 0) { f.useT = 0.4; m.emit('paw', { f }); m.poke(f); } if (I.ability && f.cd <= 0) { f.cd = BOO * (f.human ? 1 : 2.6); m.emit('boo', { f, r: BOO_R }); m.boo(f); } if (I.use && f.useT <= 0) { f.useT = 0.25; m.befriend(f); }
}
class Body { constructor() { this.r = 0.17; this.h = 0.42; this.thru = true; this.grounded = false; } }
// what ghosts can do to a match. Added to Match, so the rules of a fight stay in match.js.
export const HAUNT = {
  // time from the gift box to the ghost
  wake(f, dt) { if (!(f.rise > 0) || this.state !== 'play') return; f.rise -= dt; if (f.rise > 0) return; f.rise = 0; f.ghost = true; f.cd = 1.2; f.vx = f.vy = f.vz = 0; f.y += 0.15; f.tricks = 0; f.nap = f.human ? 0 : NAP; f.pal = null; f.item = null; f.n = 0; this.pickPal(f); this.emit('ghost', { f }); },
  pickPal(f) { let b = null, bs = 1e9; for (const o of this.fighters) if (o.alive) { const s = Math.hypot(o.x - f.x, o.z - f.z) + Math.abs(o.y - f.y) * 2 - (o.human ? 40 : 0) + (o === f.lastBy ? 60 : 0); if (s < bs) { bs = s; b = o; } } f.pal = b; },
  // helps the next pet still standing
  befriend(f) { const L = this.fighters.filter((o) => o.alive); if (!L.length) return; f.pal = L[(L.indexOf(f.pal) + 1) % L.length]; this.emit('pal', { f, o: f.pal }); },
  // the nearest loose thing goes flying: things at rivals, gifts and treats to the friend
  poke(f) {
    const a = Math.hypot(f.in.x, f.in.z) > 0.2 ? Math.atan2(f.in.x, f.in.z) : f.yaw, near = (o, R) => { const d = Math.hypot(o.x - f.x, o.z - f.z), dy = Math.abs(o.y + 0.1 - f.y); if (d > R || dy > 1.5) return 9; return d + dy * 0.5 + (d > 0.3 ? Math.abs(wrapAngle(Math.atan2(o.x - f.x, o.z - f.z) - a)) * 0.35 : 0); }; let b = null, bs = 2.4, k = '';
    for (const p of this.pickups) { const s = p.gone ? 9 : near(p, 1.6); if (s < bs) { bs = s; b = p; k = 'toss'; } } for (const p of this.presents) { const s = p.open || p.push > 0 ? 9 : near(p, 1.7) + 0.1; if (s < bs) { bs = s; b = p; k = 'slide'; } } for (const p of this.props) { const s = p.gone || (p.live && !p.rest) ? 9 : near(p, 1.9); if (s < bs) { bs = s; b = p; k = 'prop'; } } for (const v of this.vacs) { const s = v.rider ? 9 : near(v, 1.5) + 0.2; if (s < bs) { bs = s; b = v; k = 'vac'; } }
    if (!b) { for (const q of this.house.bells || []) if (Math.hypot(q.x - f.x, q.z - f.z) < 1) this.emit('bell', q); return; } f.tricks++; const pal = f.pal?.alive && Math.hypot(f.pal.x - b.x, f.pal.z - b.z) < 14 && Math.abs(f.pal.y - b.y) < 2.2 ? f.pal : null, foe = this.mark(f, b);
    if (k === 'toss' || k === 'slide') { const d = pal ? Math.atan2(pal.x - b.x, pal.z - b.z) : a, D = pal ? Math.hypot(pal.x - b.x, pal.z - b.z) : 3; if (k === 'toss') { const v = clamp(D * 1.35, 2.2, 5.5); Object.assign(b, { vx: Math.sin(d) * v, vz: Math.cos(d) * v, vy: 4.4, grounded: false, t: 0.3 }); } else { b.push = 0.75; b.pa = d; b.wob = 0.4; } this.emit(k, { f, x: b.x, y: b.y, z: b.z }); return; }
    if (k === 'vac') { b.yaw = foe ? Math.atan2(foe.x - b.x, foe.z - b.z) : a; b.go = 4.6; this.emit('clank', { x: b.x, y: b.y, z: b.z }); return; }
    // everything on that shelf goes, the first thing with an aim
    let n = 0; for (const p of this.props) { if (p.gone || (p.live && !p.rest) || (p !== b && (Math.hypot(p.x - b.x, p.z - b.z) > 0.8 || Math.abs(p.y - b.y) > 0.5)) || n > 3) continue; const q = foe && p === b ? foe : null, T = 0.62, d = q ? 0 : a + (this.r() - 0.5) * 1.1; n++; p.rest = false; p.live = false; if (q) this.shove(p, f, clamp((q.x + q.vx * 0.4 - p.x) / T, -9, 9), 3.6 + clamp((q.y + 0.5 - p.y) / T, -3, 3), clamp((q.z + q.vz * 0.4 - p.z) / T, -9, 9)); else this.shove(p, f, Math.sin(d) * (3 + this.r()), 2.2 + this.r(), Math.cos(d) * (3 + this.r())); }
  },
  // the rival a thrown thing is meant for: never the friend
  mark(f, b) { let o = null, bs = 5.5; for (const q of this.fighters) if (q.alive && q !== f.pal && !q.hidden) { const d = Math.hypot(q.x - b.x, q.z - b.z); if (d < bs && Math.abs(q.y - b.y) < 2.4) { bs = d; o = q; } } return o; },
  // everyone close jumps, may drop what they carry, and then stays calm for a while
  boo(f) { for (const o of this.fighters) { if (!o.alive || o === f.pal || o.calm > 0 || o.giant > 0 || o.ride || Math.hypot(o.x - f.x, o.z - f.z) > BOO_R || Math.abs(o.y + 0.3 - f.y) > 1.7 || this.state !== 'play') continue; const a = Math.atan2(o.x - f.x, o.z - f.z); if (o.ab) o.endAbility(); o.pounce = null; o.charge = 0; o.vx += Math.sin(a) * 2.8; o.vz += Math.cos(a) * 2.8; o.vy = Math.max(o.vy, 3.9); o.grounded = false; o.jumped = true; o.scare = 1; o.stun = Math.max(o.stun, 0.5); o.calm = 5; f.tricks++; this.emit('spook', { f: o, by: f }); if (o.item && this.r() < 0.6) { this.drop(o.item, o.x, o.y + 0.4, o.z); if (--o.n <= 0) { o.item = null; o.n = 0; } } } },
  // presents a ghost has given a push
  stepPresents(dt) { for (const p of this.presents) { if (p.open || !(p.push > 0)) continue; p.push = Math.max(0, p.push - dt); const v = 3.4 * Math.min(1, p.push * 3), e = this.pe || (this.pe = new Body()); e.thru = false; p.box.on = false; Object.assign(e, { r: Math.min(p.w, p.d) * 0.45, h: p.h, x: p.x, y: p.y, z: p.z, vx: Math.sin(p.pa) * v, vz: Math.cos(p.pa) * v, vy: -1.4, grounded: true }); this.world.move(e, dt, 0.06); p.box.on = true; if (e.y < -1) continue; p.x = e.x; p.y = e.y; p.z = e.z; this.lay(p); } },
  lay(p) { this.world.shift(p.box, p.x - p.w / 2, p.y, p.z - p.d / 2); },
};
// A computer ghost: picks somebody, drifts over, does one silly thing, picks somebody else.
export class Spook {
  constructor(f) { this.f = f; this.t = 0; this.o = null; this.wait = 1; this.k = 0; }
  update(dt) {
    const f = this.f, I = f.in, m = f.m, r = m.r; I.jump = I.attack = I.ability = I.use = I.jumpHeld = false; I.x = I.z = 0; if ((f.nap -= dt) <= 0) { f.ghost = false; m.emit('nap', { f }); return; } this.t -= dt; this.wait -= dt;
    if (this.t <= 0 || !this.o || this.o.gone || this.o.open || this.o.alive === false) { this.t = 4 + r() * 4; const L = r() < 0.5 ? m.props.filter((p) => !p.gone && !p.live && Math.hypot(p.x - f.x, p.z - f.z) < 7 && Math.abs(p.y - f.y) < 2) : m.fighters.filter((o) => o.alive && o !== f.pal && Math.abs(o.y - f.y) < 2.6); this.o = L.length ? L[r.int(L.length)] : m.fighters.find((o) => o.alive); this.k = r() * 6.28; if (!this.o) return; }
    const o = this.o, dx = o.x - f.x, dz = o.z - f.z, d = Math.hypot(dx, dz), a = Math.atan2(dx, dz) + Math.sin(m.time * 0.9 + this.k) * 0.5; if (d > 0.9) { I.x = Math.sin(a) * 0.72; I.z = Math.cos(a) * 0.72; } if (o.y - f.y > 0.7 && r() < dt * 2) I.jump = true; if (this.wait > 0) return;
    // a person is left alone for a while between two scares
    if (o.k && d < 2 && f.cd <= 0) { if (o.human && m.time < (m.scareAt || 0)) { this.t = 0; return; } if (o.human) m.scareAt = m.time + 14; I.ability = true; this.wait = 2; this.t = 0.4; } else if (!o.k && d < 1.5) { I.attack = true; this.wait = 2.5 + r() * 2; this.t = 0.5; }
  }
}
