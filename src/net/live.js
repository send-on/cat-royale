// A match that is really running on the match server. This side draws it a moment late so everyone moves smoothly,
// and runs the player's own cat ahead of the server so it answers at once.
import { clamp, wrapAngle } from '../core/math.js'; import { Fighter } from '../game/fighter.js'; import { Receiver, Reader, SUB, packInput, applyInput, sameInput, writeInputs, EDGES } from './wire.js'; import { TICK, SEND, BATCH, NetMatch } from './rules.js';
const GLIDE = new Set(['x', 'y', 'z', 'yaw', 'vx', 'vy', 'vz', 'rx', 'ry', 'rz', 'r', 'lo', 'hi', 'charge', 'dizzy']), OWN = new Set(['jump', 'land', 'boing', 'swipe', 'pounce', 'wiggle', 'ability', 'abilityEnd', 'ambush', 'slam', 'howl', 'herd', 'bump', 'shake', 'piano', 'splash', 'paw', 'boo']), HIST = 256, WANT = 6;
const idle = { f: 0, x: 0, z: 0, a: 0 };
export class LiveMatch extends NetMatch {
  constructor(house, nav, info, send) {
    super(house, nav, info); this.online = true; this.send = send; this.seat = info.seat; this.me = this.fighters[info.seat]; this.rx = new Receiver(); this.T = new Map(); this.srv = {}; this.sv = { state: 'count' }; this.queue = []; this.pairs = []; this.at = info.tick; this.rt = null; this.off = null; this.jit = 0; this.seq = 0; this.acc = 0; this.hist = new Array(HIST).fill(idle); this.batch = []; this.sentLast = idle; this.skips = 0; this.err = { x: 0, y: 0, z: 0, yaw: 0 }; this.pend = 0; this.want = {}; this.lead = WANT; this.auto = false; this.stats = { fix: 0, n: 0, bytes: 0, late: 0 }; this.pos = null;
    for (const f of this.fighters) { f.brain = f.human ? null : { mode: '', target: null, lose() { this.target = null; }, n: Math.floor(Math.random() * 12) }; } for (const k in this) { const v = this[k]; if (Array.isArray(v) && v.length && v[0] && typeof v[0] === 'object' && !['hist', 'queue', 'pairs', 'batch', 'ev'].includes(k)) this.T.set(k, new Map(v.map((o, i) => [i, o]))); }
  }
  // only the server decides these
  hurt() {} ko() {} swat() {} jolt() {} use() {} take() { return false; } shove() {} unwrap() {} golden() {} burst() {} poke() {} boo() {} befriend() {} bat() {} stepStar() {} chilled() { return false; }
  emit(k, o = {}) { if (!this.mute) this.ev.push({ k, ...o }); }
  ref(v) { return v && typeof v === 'object' && v.ref ? this.T.get(v.ref[0])?.get(v.ref[1]) || null : v; }
  put(o, c) { for (const [name, v] of c) { const i = name.indexOf('.'); if (i < 0) o[name] = v === SUB ? { hit: new Map(), bump: 0 } : this.ref(v); else { const a = name.slice(0, i); (o[a] || (o[a] = { hit: new Map(), bump: 0 }))[name.slice(i + 1)] = this.ref(v); } } }
  // bytes from the server: my own header first, then what changed for everyone
  receive(bytes, now) {
    const r = new Reader(bytes); if (r.u8() !== 2) return; const ack = r.u(), lead = r.i() / 4, fl = r.u8(), f = this.rx.read(r), t = now * 0.06; this.stats.bytes += bytes.byteLength; const o = f.tick - t; if (this.off == null || Math.abs(o - this.off) > 60) { this.off = o; this.rt = null; this.jit = 1; } else { const d = this.off - o; this.jit += (Math.abs(d) - this.jit) * (Math.abs(d) > this.jit ? 0.2 : 0.02); this.off += (o - this.off) * (o > this.off ? 0.2 : 0.01); }
    this.ack = ack; this.fresh = !(fl & 2); if (this.fresh) this.lead = lead; const auto = !!(fl & 1); if (auto !== this.auto) { this.auto = auto; if (!auto) this.minded = true; } const mine = String(this.seat);
    if (f.full) { this.queue.length = 0; this.pairs.length = 0; this.srv = {}; for (const [l, , set] of f.ops) { const T = this.T.get(l), keep = new Set(set.map((s) => s[0])); if (l && T) for (const id of [...T.keys()]) if (!keep.has(id)) this.remove(l, id); } this.split(f); this.apply(f); this.at = f.tick; this.ready = true; } else { this.split(f); this.queue.push(f); } this.settle(now);
  }
  // my own cat, and whether the fight has started, are used straight away; the rest waits its turn
  split(f) { for (const g of f.ops) { if (g[0] === '') for (const [, c] of g[2]) for (const [n, v] of c) if (n === 'state') this.sv.state = v; if (g[0] === 'fighters') { const i = g[2].findIndex((s) => s[0] === this.seat); if (i >= 0) { this.put(this.srv, g[2][i][1]); this.srvAt = f.tick; g[2].splice(i, 1); } } } const wait = []; for (const e of f.ev) { if (OWN.has(e.k) && this.isMe(e.f) && !this.auto && !this.passive) continue; if ((this.isMe(e.f) || this.isMe(e.by)) && this.known(e)) this.fire(e); else wait.push(e); } f.ev = wait; }
  isMe(v) { return Array.isArray(v) && v[0] === '@' && v[1] === 'fighters' && v[2] === this.seat; }
  known(e) { for (const k in e) { const v = e[k]; if (Array.isArray(v) && v[0] === '@' && !this.T.get(v[1])?.has(v[2])) return false; } return true; }
  fire(e) { const o = { ...e }; for (const k in o) { const v = o[k]; if (Array.isArray(v) && v[0] === '@') { o[k] = this.T.get(v[1])?.get(v[2]) || null; if (!o[k]) return; } } if (o.k === 'take' && o.f === this.me) { const i = this.pickups.indexOf(o.p); if (i >= 0) this.pickups.splice(i, 1); } this.ev.push(o); }
  remove(l, id) { const T = this.T.get(l), o = T?.get(id); if (!o) return; T.delete(id); const i = this[l].indexOf(o); if (i >= 0) this[l].splice(i, 1); }
  apply(f) {
    const gone = []; for (const [l, rm, set] of f.ops) { if (!l) { for (const [, c] of set) this.put(this, c); continue; } let T = this.T.get(l); if (!T) this.T.set(l, (T = new Map())); if (!Array.isArray(this[l])) this[l] = []; for (const id of rm) gone.push([l, id]); for (const [id, c] of set) { let o = T.get(id); const fresh = !o; if (fresh) { o = {}; T.set(id, o); this[l].push(o); } this.put(o, c); if (fresh) this.added(l, o); if (l === 'presents' && o.open && o.box?.on) o.box.on = false; } }
    for (const e of f.ev) this.fire(e); for (const [l, id] of gone) this.remove(l, id);
  }
  added(l, p) { if (l === 'presents' && !p.box) p.box = this.world.add(p.x - p.w / 2, p.y, p.z - p.d / 2, p.x + p.w / 2, p.y + p.h, p.z + p.d / 2, { cam: false, nav: false, present: p }); }
  // knocked out and not back as a ghost yet
  get out() { return this.srv.alive === false && !this.srv.ghost; }
  get passive() { return this.auto || !!this.srv.ride || this.out || this.sv.state === 'count'; }
  // takes the server's word for where my cat was, then plays my newer presses on top of it
  settle(now) {
    const me = this.me, S = this.srv, was = this.pos || me; if (S.x == null) return; const ox = was.x, oy = was.y, oz = was.z, oyaw = was.yaw; for (const k in S) { const v = S[k]; if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype) { const old = me[k]; me[k] = { ...v, hit: old && old.k === v.k && old.hit ? old.hit : new Map() }; } else me[k] = v; }
    this.sat = now; const quiet = this.passive; if (!quiet && this.fresh) { this.mute = true; const from = Math.max(this.ack, this.seq - HIST + 1); this.place(-1); for (let s = from; s < this.seq; s++) { this.place(s); this.step(this.hist[s % HIST]); } this.place(-2); this.mute = false; }
    const E = this.err; if (this.pos) { E.x += ox - me.x; E.y += oy - me.y; E.z += oz - me.z; const d = Math.hypot(ox - me.x, oy - me.y, oz - me.z); if (d > 0.03) this.stats.fix++; if (d > 0.25 && this.log) this.log(d); this.stats.n++; this.stats.d = Math.max(this.stats.d || 0, d); if (Math.hypot(E.x, E.y, E.z) > 2) E.x = E.y = E.z = 0; } this.pos = { x: me.x, y: me.y, z: me.z, yaw: me.yaw }; this.prev = { ...this.pos };
  }
  // where the others stood on my screen at each of my ticks: replays must see the same picture. -1 remembers now, -2 puts it back
  place(s) { const F = this.fighters, n = F.length * 3, W = this.where || (this.where = new Float32Array(n * (HIST + 1))), b = (s < 0 ? HIST : s % HIST) * n; F.forEach((f, i) => { if (i === this.seat) return; const q = b + i * 3; if (s === -1) { W[q] = f.x; W[q + 1] = f.y; W[q + 2] = f.z; } else { f.x = W[q]; f.y = W[q + 1]; f.z = W[q + 2]; } }); }
  noted(s) { const F = this.fighters, n = F.length * 3, W = this.where || (this.where = new Float32Array(n * (HIST + 1))), b = (s % HIST) * n; F.forEach((f, i) => { W[b + i * 3] = f.x; W[b + i * 3 + 1] = f.y; W[b + i * 3 + 2] = f.z; }); }
  // one tick of my own cat, with the gentle shove cats give each other when they stand too close
  step(p) { const me = this.me; applyInput(me.in, p); Fighter.prototype.update.call(me, TICK); if (me.ghost) return; for (const b of this.fighters) { if (b === me || !b.alive || Math.abs(me.y - b.y) > 0.42) continue; const dx = b.x - me.x, dz = b.z - me.z, d = Math.hypot(dx, dz); if (d < 0.5 && d > 1e-4) { const q = (0.5 - d) * 0.5 * Math.min(1, TICK * 14), w = (b.k.weight / (me.k.weight + b.k.weight)) * 2; me.x -= (dx / d) * q * w; me.z -= (dz / d) * q * w; } } }
  // one picture: dt seconds have gone by and `I` is what the player is pressing
  frame(dt, I, now) {
    const me = this.me; this.pend |= packInput(I).f & EDGES; this.want = I; if (this.pos) { me.x = this.pos.x; me.y = this.pos.y; me.z = this.pos.z; } if (this.off == null) return;
    // everyone else: a little in the past, between two known moments
    const live = now * 0.06 + this.off, target = live - clamp(SEND * 1.4 + this.jit * 2.2, 5, 20); if (this.rt == null || Math.abs(target - this.rt) > 40) this.rt = target; else this.rt += dt * 60 * (1 + clamp((target - this.rt) * 0.04, -0.12, 0.12)); const Q = this.queue; let moved = false; while (Q.length && (Q[0].tick <= this.rt || Q.length > 30)) { const f = Q.shift(); this.apply(f); this.at = f.tick; moved = true; } if (moved || (!this.pairs.length && Q.length)) this.pair(); if (!Q.length && moved) this.stats.late++;
    if (this.pairs.length && this.pt) { const k = clamp((this.rt - this.at) / Math.max(1, this.pt - this.at)); for (const [o, n, a, b] of this.pairs) o[n] = a + b * k; }
    // my cat: whole ticks, a touch faster or slower to keep my presses arriving just in time
    if (this.fresh !== false && this.lead < -8 && this.ack >= (this.leapt || 0)) this.leap(Math.ceil(WANT - this.lead)); this.acc += dt * (1 + (Math.abs(this.lead - WANT) > 1.5 ? clamp((WANT - this.lead) * 0.02, -0.06, 0.12) : 0)); let n = 0; while (this.acc >= TICK && n++ < 12) { this.acc -= TICK; this.tick(); } if (n >= 12) this.acc = 0;
    const E = this.err, w = Math.exp(-dt * 11); E.x *= w; E.y *= w; E.z *= w; if (this.passive) { const S = this.srv, h = clamp((now - (this.sat || now)) / 1000, 0, 0.12), mv = this.out || this.sv.state === 'count' ? 0 : h; me.x = this.pos.x + (S.vx || 0) * mv + E.x; me.y = this.pos.y + E.y; me.z = this.pos.z + (S.vz || 0) * mv + E.z; } else if (this.pos) { const k = clamp(this.acc / TICK), P = this.prev, C = this.pos; me.x = P.x + (C.x - P.x) * k + E.x; me.y = P.y + (C.y - P.y) * k + E.y; me.z = P.z + (C.z - P.z) * k + E.z; }
    for (const f of this.fighters) { const b = f.brain; if (b && b.lose && f.alive && ++b.n % 12 === 0) { b.target = f.foe(4.5, 1.6, f.yaw); b.mode = this.dots.length && Math.hypot(this.dots[0].x - f.x, this.dots[0].z - f.z) < 8 ? 'dot' : ''; } } for (const p of this.presents) { if (p.wob > 0) p.wob -= dt; if (!p.open && p.box && Math.abs(p.x - p.w / 2 - p.box.x0) + Math.abs(p.z - p.d / 2 - p.box.z0) + Math.abs(p.y - p.box.y0) > 0.002) this.lay(p); } if (this.state === 'over' && !Q.length) this.over += dt;
  }
  pair() { this.pairs.length = 0; const f = this.queue[0]; if (!f) { this.pt = 0; return; } this.pt = f.tick; for (const [l, , set] of f.ops) { const T = l ? this.T.get(l) : null; for (const [id, c] of set) { const o = l ? T?.get(id) : this; if (!o) continue; for (const [name, v] of c) { if (typeof v !== 'number') continue; const i = name.indexOf('.'), key = i < 0 ? name : name.slice(i + 1), q = i < 0 ? o : o[name.slice(0, i)]; if (!q) continue; const a = q[key]; if (typeof a !== 'number') continue; let d = v - a; if (key === 'yaw') d = wrapAngle(d); else if (!(GLIDE.has(key) || (key === 't' && d > 0 && i > 0))) continue; if (Math.abs(d) > 3 && key !== 'vx' && key !== 'vz' && key !== 'vy') continue; this.pairs.push([q, key, a, d]); } } } }
  leap(n) { for (let i = 0; i < Math.min(n, HIST); i++) this.hist[(this.seq + i) % HIST] = { ...this.sentLast, f: this.sentLast.f & ~EDGES }; for (let i = 0; i < Math.min(n, HIST); i++) this.noted(this.seq + i); this.leapt = this.seq + n; this.seq += n; this.batch.length = 0; this.lead = WANT; this.fresh = false; }
  tick() {
    const p = packInput(this.want); p.f = (p.f & ~EDGES) | this.pend; this.pend = 0; if (this.out) { p.f = 0; p.x = p.z = 0; } this.hist[this.seq % HIST] = p; this.noted(this.seq); if (!this.batch.length) this.from = this.seq; this.batch.push(p); this.seq++;
    const me = this.me; if (!this.passive && this.pos) { this.prev = { ...this.pos }; this.step(p); const I = me.in; I.jump = I.attack = I.ability = I.use = false; this.pos = { x: me.x, y: me.y, z: me.z, yaw: me.yaw }; if (this.trace) this.trace(this.seq - 1, me); }
    if (this.batch.length >= BATCH) this.flush();
  }
  // nothing new to say means nothing sent: the server carries on with the last thing it heard
  flush() { const B = this.batch, same = B.every((p) => sameInput(p, this.sentLast) && !(p.f & EDGES)), quiet = this.out ? 28 : 4; if (same && this.skips < quiet) { this.skips++; B.length = 0; return; } this.skips = 0; this.sentLast = B[B.length - 1]; this.send(writeInputs(this.from, Math.max(0, Math.round(this.rt ?? this.at)), B)); B.length = 0; }
  update() {}
}
