// Runs the real Silent Fight match for a room: the same rules as solo play, with people's button presses arriving over the network.
import { World } from '../src/world/collide.js'; import { field } from '../src/world/field.js'; import { setPlace } from '../src/world/place.js'; import { Nav } from '../src/game/nav.js'; import { Brain } from '../src/game/brain.js'; import { Fighter } from '../src/game/fighter.js'; import { rng } from '../src/core/math.js';
import { Sender, Writer, readInputs, applyInput, EDGES } from '../src/net/wire.js'; import { TICK, SEND, MAX, REWIND, NetMatch, castFor, cleanName, cleanOpts, cleanCat } from '../src/net/rules.js';
const HOLD = 4, LATE = 40, STILL = 90, SLEEP = 240, DROP = new Set(['x']);
// events only one player could notice, or that nobody can see
const dull = (e) => e.k === 'shake' && !e.f?.human && !(e.v > 0.8);
export const makeGame = (MAPS, version) => ({
  max: MAX, version, hello(m, p, all) { p.cat = cleanCat(m.cat ?? p.cat); let n = cleanName(m.name ?? p.name, p.name || 'Cat ' + p.id); const same = (x) => all.some((q) => q !== p && q.name?.toLowerCase() === x.toLowerCase()); if (same(n)) for (let i = 2; i < 12; i++) { const t = [...n].slice(0, 10).join('') + ' ' + i; if (!same(t)) { n = t; break; } } p.name = n; },
  opts: cleanOpts, ready: (P, o) => (o.mode === 'duel' && P.length < 2 ? 'duel' : null), create: (P, o, seed) => new Fight(MAPS, P, o, seed),
});
function open(map) { setPlace(map.place); const W = new World(); if (map.land) W.hf = field(map.land); for (const b of map.boxes) { const { x0, y0, z0, x1, y1, z1, ...o } = b; W.add(x0, y0, z0, x1, y1, z1, o); } return { ...structuredClone({ ...map, boxes: undefined, land: undefined, place: undefined }), world: W, place: map.place }; }
class Fight {
  constructor(MAPS, players, opts, seed) {
    this.info = { seed, opts, cast: castFor(players, opts, rng(seed ^ 0x5bd1e995)) }; const H = open(MAPS[opts.map] || MAPS.house), m = (this.m = new NetMatch(H, new Nav(H.world, H.spawns), this.info)); this.tick = 0; this.ev = []; this.h = new Float32Array(REWIND * m.fighters.length * 3);
    this.seats = players.map((p, i) => { const f = m.fighters[i], s = { f, q: [], next: -1, wait: HOLD, seen: 0, lead: 0, view: 0, cur: { f: 0, x: 0, z: 0, a: 0 }, edge: 0, auto: 0, off: 0 }; f.update = (dt) => this.rewound(s, dt); return s; }); this.keep(); this.out = new Sender(m); this.tx = 0;
  }
  start(p) { return { ...this.info, seat: p.seat, tick: this.tick }; }
  // the last few moments of where everyone stood, so a swipe is judged by what the player saw
  keep() { const F = this.m.fighters, b = (this.tick % REWIND) * F.length * 3; F.forEach((f, i) => { this.h[b + i * 3] = f.x; this.h[b + i * 3 + 1] = f.y; this.h[b + i * 3 + 2] = f.z; }); }
  rewound(s, dt) {
    const f = s.f, F = this.m.fighters, back = Math.max(0, Math.min(REWIND - 2, this.tick - s.view)); if (f.brain || back < 1) return Fighter.prototype.update.call(f, dt); const b = ((this.tick - back + REWIND) % REWIND) * F.length * 3, S = []; F.forEach((o, i) => { if (o === f || !o.alive || o === f.ride?.rider) return; const x = this.h[b + i * 3], y = this.h[b + i * 3 + 1], z = this.h[b + i * 3 + 2]; if (Math.hypot(x - o.x, z - o.z) > 3) return; S.push([o, o.x, o.y, o.z, x, y, z]); o.x = x; o.y = y; o.z = z; });
    Fighter.prototype.update.call(f, dt); for (const [o, x, y, z, a, c, d] of S) { o.x = x + (o.x - a); o.y = y + (o.y - c); o.z = z + (o.z - d); }
  }
  input(p, bytes) {
    const s = this.seats[p.seat]; if (!s) return; const { seq, view, list } = readInputs(bytes); s.seen = this.tick; if (list.some((i) => i.x || i.z || i.f & EDGES)) s.busy = this.tick; if (s.auto) this.wake(s); if (s.next < 0) { s.next = seq; s.wait = HOLD; s.lt = -99; s.q.length = 0; }
    list.forEach((i, k) => { const n = seq + k; if (n < s.next) { s.edge |= i.f & EDGES; s.late = i; return; } if (s.q.length && n <= s.q[s.q.length - 1].n) return; if (n > s.next + 400) { s.q.length = 0; s.next = n; } s.q.push({ n, i, view: view - (list.length - 1 - k) }); }); const lead = seq + list.length - s.next; s.lead = lead < s.lead || lead - s.lead > 6 || this.tick - (s.lt || 0) > 90 ? lead : s.lead + (lead - s.lead) * 0.06; s.lt = this.tick;
    if (s.q.length > LATE) { const cut = s.q.splice(0, s.q.length - HOLD); for (const c of cut) s.edge |= c.i.f & EDGES; s.next = s.q[0].n; }
  }
  // the next tick of a player's presses; when the network is late, carry on with what they were last doing
  feed(s) { const f = s.f; if (f.brain || s.off) return; if (s.next < 0) return; if (s.wait > 0) { s.wait--; return; } while (s.q.length && s.q[0].n < s.next) s.edge |= s.q.shift().i.f & EDGES; const h = s.q[0]; let i; if (h && h.n === s.next) { s.q.shift(); i = s.cur = h.i; s.view = Math.max(0, Math.min(this.tick, h.view)); } else { i = { ...s.cur, f: s.cur.f & ~EDGES }; s.view = Math.min(this.tick, s.view + 1); } s.next++; if (s.edge) { i = { ...i, f: i.f | s.edge }; s.edge = 0; } if (this.tick - s.seen > STILL) i = { f: 0, x: 0, z: 0, a: i.a }; applyInput(f.in, i); if (!f.alive && !f.ghost) Object.assign(f.in, { x: 0, z: 0, jump: false, attack: false, hold: false, ability: false, use: false }); }
  sleep(s) { if (s.auto || !s.f.alive) return; s.auto = 1; s.f.brain = new Brain(s.f, this.m.level.skill, this.m.r); s.f.brain.mode = 'roam'; } wake(s) { if (!s.auto || s.off) return; s.auto = 0; s.f.brain = null; s.q.length = 0; s.next = -1; Object.assign(s.f.in, { x: 0, z: 0, jump: false, attack: false, hold: false, ability: false, use: false }); }
  away(p) { const s = this.seats[p.seat]; if (s) s.gone = this.tick; } back(p) { const s = this.seats[p.seat]; if (s) { s.gone = 0; s.seen = this.tick; s.next = -1; s.q.length = 0; } }
  forfeit(p) { const s = this.seats[p.seat]; if (!s || s.off) return; s.off = 1; if (this.m.duel) { if (s.f.alive && !this.over) this.m.here(), this.m.ko(s.f, null, 'went home'); } else if (s.f.alive) { this.sleep(s); s.f.human = false; } else { s.f.ghost = false; s.f.rise = 0; } }
  get over() { return this.m.state === 'over'; } // ghosts who are up to something count as playing, so the rest of the match is not rushed
  get people() { return this.seats.filter((s) => !s.off && (s.f.alive || ((s.f.ghost || s.f.rise > 0) && this.tick - (s.busy || 0) < 720) || (this.m.stars && s.f.human && s.f.back > 0))).length; }
  step(n) { const m = this.m; let send = false; for (let k = 0; k < n; k++) { this.tick++; for (const s of this.seats) { if (!s.auto && !s.off && s.f.alive && m.state === 'play' && this.tick - Math.max(s.seen, s.gone ? s.gone - SLEEP + 90 : 0) > SLEEP) this.sleep(s); this.feed(s); } m.update(TICK); this.keep(); for (const e of m.ev) if (!dull(e)) this.ev.push(e); m.ev.length = 0; if (this.tick % SEND === 0) send = true; } if (this.ev.length > 400) this.ev.splice(0, this.ev.length - 400); return send; }
  frame() { const b = this.out.delta(this.tick, this.ev); this.ev.length = 0; return b; }
  full() { return this.out.full(this.tick - (this.tick % SEND)); }
  // each player's own header: the last of their presses that counted, how early they are arriving, and whether a computer is minding their cat
  head(p) { const s = this.seats[p.seat], w = new Writer(16); w.u8(2); w.u(s ? Math.max(0, s.next) : 0); w.i(s ? Math.round(s.lead * 4) : 0); w.u8((s?.auto ? 1 : 0) | (s && s.next < 0 ? 2 : 0)); return w.done(); }
  results() { const F = this.m.fighters; return { cats: F.map((f, i) => ({ seat: i < this.seats.length ? i : null, name: f.name, cat: f.id, place: f.place || 1, kos: f.kos, dealt: Math.round(f.dealt), ...(this.m.stars ? { held: Math.round(f.held) } : {}) })).sort((a, b) => a.place - b.place) }; }
  end() { this.m.dispose(); }
}
