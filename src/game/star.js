import { clamp } from '../core/math.js'; import { EXT, P, roomAt } from '../world/place.js';
// Hold the star: the star falls off the tree and lands in the middle. Whoever has it glows, runs slower and collects seconds;
// the first to a minute in all wins. Nobody is ever out: a boxed pet is back a few seconds later. Rules only: the match server runs this too.
export const GOAL = 60, LIMIT = 240, BACK = 3.5, FLY = 2.4, SLOW = 0.8, CREW = 6; // seconds to win, longest match, time in the box, fall from the tree, speed with the star, pets in a match
const GRIP = 78, LOST = 9;
export const STAR = {
  // called once, at the end of setting up a match
  hang() { this.haunted = false; this.clock = LIMIT; this.mid = this.middle(); this.stars = [{ x: this.mid.x, y: this.mid.y, z: this.mid.z, vx: 0, vy: 0, vz: 0, r: 0.17, h: 0.34, grounded: true, by: null, fly: FLY + 0.6, idle: 0, no: null, noT: 0 }]; this.nextLoot = 6; },
  // an open spot as close to the middle of the level as there is, away from its tree
  middle() { const [cx, cz] = P.mid || [(EXT.x0 + EXT.x1) / 2, (EXT.z0 + EXT.z1) / 2], t = P.tree || {}; let b = null, bs = 1e9; for (const n of this.nav.nodes) { const rm = roomAt(n.x, n.y, n.z); if (n.e.length < 8 || !rm || rm.f || !this.open(n, rm)) continue; const s = Math.hypot(n.x - cx, n.z - cz) + (P.notLast?.includes(rm.id) ? 2.5 : 0) + Math.max(0, 2.2 - Math.hypot(n.x - t.x, n.z - t.z)) * 3; if (s < bs) { bs = s; b = n; } } b = b || this.final; return { x: b.x, y: b.y, z: b.z }; },
  stepStar(dt) {
    const S = this.star; this.clock = Math.max(0, this.clock - dt); if (S.noT > 0) S.noT -= dt; const f = S.by;
    if (S.fly > 0) { S.fly = Math.max(0, S.fly - dt); if (!S.fly) this.emit('starfall', { x: S.x, y: S.y, z: S.z }); }
    else if (f) { f.heldT += dt; f.held = Math.floor(f.heldT * 4) / 4; if (f.heldT >= GOAL) return this.crown(f); if (!f.hot && f.heldT > GOAL - 10) { f.hot = true; this.emit('nearly', { f }); } }
    else { S.vy -= 12 * dt; this.world.move(S, dt); if (S.grounded) { S.vx *= 1 - Math.min(1, dt * 5); S.vz *= 1 - Math.min(1, dt * 5); } S.idle += dt; if (S.y < -2 || S.idle > LOST || S.x < EXT.x0 || S.x > EXT.x1 || S.z < EXT.z0 || S.z > EXT.z1) this.rehang(); else for (const o of this.fighters) if (o.alive && !o.hidden && o.stun <= 0 && !(o === S.no && S.noT > 0) && S.idle > 0.25 && Math.hypot(o.x - S.x, o.z - S.z) < 0.6 && S.y - o.y < 0.8 && o.y - S.y < 0.6) { this.grab(o); break; } }
    for (const o of this.fighters) if (!o.alive && (o.back -= dt) <= 0) this.comeBack(o);
    if ((this.nextLoot -= dt) < 0) { this.nextLoot = 6; if (this.pickups.length < 16) { const n = this.warmSpot(this.r, 1), hurt = this.r() < 0.4; this.drop(hurt ? 'tuna' : this.roll(), n.x, n.y + 0.3, n.z); } }
    if (this.clock <= 0) this.crown([...this.fighters].sort((a, b) => b.heldT - a.heldT || b.kos - a.kos)[0]);
  },
  // nobody can reach it: it goes back up the tree and falls into the middle again
  rehang() { const S = this.star; Object.assign(S, this.mid, { vx: 0, vy: 0, vz: 0, fly: FLY, idle: 0, grounded: true, no: null }); this.emit('rehang', {}); },
  grab(f) { const S = this.star; S.by = f; S.idle = 0; f.lit = true; f.grip = GRIP; if (f.ab?.k === 'box') f.endAbility(); if (f.ride) { f.ride.rider = null; f.ride.rest = 2; f.ride = null; } this.emit('grab', { f }); },
  // a hard knock or enough small ones shake it loose
  jar(f, raw, by, h) { f.grip -= raw; if (h?.big || h?.stun > 0.7 || f.grip <= 0) this.letGo(f, by); },
  letGo(f, by) { const S = this.star, a = (by && by !== f ? Math.atan2(f.x - by.x, f.z - by.z) : f.yaw) + (this.r() - 0.5) * 2.2, v = 2.2 + this.r() * 1.4; f.lit = false; Object.assign(S, { by: null, x: f.x, y: f.y + 0.5, z: f.z, vx: Math.sin(a) * v, vz: Math.cos(a) * v, vy: 4.4, grounded: false, idle: 0, no: f, noT: 1.2 }); this.emit('starloose', { f, by: by || null, x: S.x, y: S.y, z: S.z }); },
  // in place of being out: a few seconds in the box
  tumble(o, by, how) { if (o.lit) this.letGo(o, by); o.alive = false; o.hp = 0; o.back = BACK; if (o.ride) { o.ride.rider = null; o.ride = null; } if (by && by !== o) { by.kos++; if (by.alive) by.hp = Math.min(by.max, by.hp + 12); } this.emit('ko', { f: o, by, how: how || 'boxed', left: this.alive }); if (o.item) this.drop(o.item, o.x, o.y + 0.3, o.z); o.item = null; o.n = 0; for (const b of this.fighters) if (b.brain?.target === o) b.brain.lose(); },
  comeBack(o) {
    const S = this.star.by || this.star; let b = null, bs = -1e9; for (const s of this.house.spawns) { let d = 99; for (const q of this.fighters) if (q.alive) d = Math.min(d, Math.hypot(q.x - s.x, q.z - s.z) + Math.abs(q.y - s.y) * 2); const g = Math.hypot(S.x - s.x, S.z - s.z), v = Math.min(d, 5) - Math.abs(g - 7) * 0.35 + this.r(); if (v > bs) { bs = v; b = s; } }
    Object.assign(o, { x: b.x, y: b.y + 0.02, z: b.z, vx: 0, vy: 0, vz: 0, yaw: Math.atan2(S.x - b.x, S.z - b.z), alive: true, hp: o.max, armor: 0, stun: 0, inv: 1.4, broom: 0, ab: null, swipe: null, pounce: null, charge: 0, queue: 0, cd: Math.min(o.cd, 2), nip: 0, root: 0, scare: 0, dizzy: 0, slow: 0, ice: 0, slip: 0, giant: 0, cold: 0, groom: 0, charm: null, lastBy: null, lastHit: 99, back: 0, grounded: true, jumped: false }); if (o.brain) { o.brain.lose(); o.brain.path = null; } this.emit('back', { f: o });
  },
  crown(w) { const L = [...this.fighters].sort((a, b) => (b === w) - (a === w) || b.heldT - a.heldT || b.kos - a.kos); L.forEach((f, i) => { f.place = i + 1; f.held = Math.min(GOAL, Math.round(f.heldT * 4) / 4); }); this.state = 'over'; this.over = 0; this.winner = w; this.emit('win', { f: w }); },
};
// What a computer rival does about the star. True when it has made up its mind.
export function starMind(B) {
  const f = B.f, m = f.m, S = m.star, t = m.time, H = S.by; if (H === f) {
    B.target = null; B.goalObj = null; B.mode = 'flee'; if (B.repath > 0 && B.path) return true; const R = m.fighters.filter((o) => o !== f && o.alive); let b = null, bs = -1e9; for (let i = 0; i < 12; i++) { const n = m.warmSpot(B.r, 1), d = Math.hypot(n.x - f.x, n.z - f.z); let s = -d * 0.22 - (d < 3 ? 2 : 0); for (const o of R) { const q = Math.hypot(o.x - f.x, o.z - f.z), e = Math.hypot(n.x - o.x, n.z - o.z); s += Math.min(e, 6) * 0.35; if (q < 4.5 && d > 0.1) s -= (4.5 - q) * Math.max(0, ((n.x - f.x) * (o.x - f.x) + (n.z - f.z) * (o.z - f.z)) / (d * (q + 0.1))) * 1.5; } if (s > bs) { bs = s; b = n; } } B.go(b.x, b.y, b.z); B.repath = 1.1; return true;
  }
  if (H) {
    if (H === f.charm?.by || (H === B.avoid && B.avoidT > t)) return false; const on = m.fighters.reduce((n, o) => n + (o !== f && o.alive && o.brain?.target === H ? 1 : 0), 0), cap = (H.human ? m.level.gang : 2) + (H.heldT > GOAL * 0.6 ? 1 : 0); if (B.target !== H && on >= cap) return false; B.mode = 'fight'; B.goalObj = null; if (B.target !== H) { B.target = H; B.wait = 0.12 + (1 - B.s) * 0.4 * B.r(); B.repath = 0; B.since = t; } return true;
  }
  if (B.starOff > t) return false; const d = Math.hypot(S.x - f.x, S.z - f.z) + Math.abs(S.y - f.y) * 2; let ahead = 0; for (const o of m.fighters) if (o !== f && o.alive && Math.hypot(S.x - o.x, S.z - o.z) + Math.abs(S.y - o.y) * 2 < d) ahead++; if (ahead > 3 && B.nosy < 0.6 && !f.charm) return false;
  B.target = null; if (B.goalObj === S && B.mode === 'loot' && (B.repath > 0 && B.path || d < 1.3)) return true; B.mode = 'loot'; B.goalObj = S; B.lt = 0; if (!B.go(S.x, S.y, S.z, 0.1)) { B.goalObj = null; B.starOff = t + 2; return false; } return true;
}
