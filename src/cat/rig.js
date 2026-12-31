import * as THREE from 'three'; import { BUILDS, BONES, B, joints } from './shape.js'; import { NB, LIDU, LIDD, eyeInfo } from './mesh.js'; import { clamp, lerp, smooth, damp, Spring, TAU } from '../core/math.js';
// Procedural cat motion. Every frame the pose is worked out from what the cat is doing:
// feet follow a walk, trot or gallop and reach the floor with inverse kinematics.
const V3 = () => new THREE.Vector3(), Q4 = () => new THREE.Quaternion();
// Scratch values are drawn from a ring and used again on the next cat, so posing a cat makes no garbage.
const RV = Array.from({ length: 128 }, V3), RQ = Array.from({ length: 64 }, Q4), E0 = new THREE.Euler(), M0 = new THREE.Matrix4(), M1 = new THREE.Matrix4(); let iv = 0, iq = 0; const v = () => RV[(iv = (iv + 1) & 127)], qn = () => RQ[(iq = (iq + 1) & 63)], eu = (x, y, z, o = 'XYZ') => E0.set(x, y, z, o);
const X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1);
const EARS = [['earL', 1], ['earR', -1]];
const LEGS = ['fl', 'fr', 'hl', 'hr'];
export class Rig {
  constructor(build, kink = 0) {
    this.kink = kink; this.build(build); this.P = BONES.map((n) => this.R[n].clone()); this.Q = BONES.map(() => Q4()); this.S = new Float32Array(NB).fill(1);
    const bones = Array.from({ length: NB }, () => new THREE.Bone()); this.skeleton = new THREE.Skeleton(bones); this.skeleton.computeBoneTexture(); this.skeleton.update = () => { this.skeleton.boneTexture.needsUpdate = true; };
    this.phase = Math.random(); this.t = Math.random() * 50; this.sq = new Spring(260, 15); this.lean = new Spring(90, 13); this.pit = new Spring(110, 13); this.tail = Array.from({ length: 6 }, () => ({ y: new Spring(60, 9), p: new Spring(70, 10) })); this.w = { crouch: 0, air: 0, run: 0, loaf: 0, sit: 0, lie: 0, stun: 0, charge: 0 }; this.look = { y: 0, p: 0 }; this.blink = 0; this.nextBlink = 1 + Math.random() * 4; this.lid = 0.2; this.feet = LEGS.map(() => V3()); this.puff = 0; this.earB = 0; this.slit = 0.4;
    this.head = new THREE.Matrix4(); this.neckM = new THREE.Matrix4(); this.chestM = new THREE.Matrix4();
  }
  // takes on another body, in the middle of whatever the cat is doing
  build(name) { this.b = BUILDS[name]; this.J = joints(this.b); this.R = {}; for (const k in this.J) this.R[k] = new THREE.Vector3(...this.J[k]); this.E = eyeInfo(this.b); this.lr = this.rl = this.rr = null; }
  // s: speed, vy, grounded, turn, crouch, charge, swipe {hand,t}, pounce, flop, stun, sit, loaf, lookY, lookP, anger, fear, happy, squash impulse
  update(dt, s) {
    dt = Math.min(dt, 0.05); const w = this.w, b = this.b, R = this.R; this.t += dt; const t = this.t;
    const k = (n, target, r = 12) => (w[n] = damp(w[n], target, r, dt)); k('crouch', s.crouch || 0, 14); k('air', s.grounded ? 0 : 1, 16); k('run', smooth(2.4, 5, s.speed), 8); k('loaf', s.loaf || 0, 5); k('sit', s.sit || 0, 6); k('lie', s.flop || 0, 18); k('stun', s.stun || 0, 10); k('charge', s.charge || 0, 18);
    const spd = s.speed, gal = w.run, trot = smooth(0.9, 1.8, spd), stride = lerp(lerp(0.34, 0.62, trot), 1.35, gal) * (0.8 + b.leg * 0.2), still = smooth(0.35, 0.05, spd); if (spd > 0.02 && s.grounded) this.phase += (spd / stride) * dt; else if (!s.grounded) this.phase += dt * 0.4; const ph = this.phase * TAU;
    const sq = this.sq.step(dt), lean = this.lean.step(dt, clamp((s.turn || 0) * 0.05 * Math.min(1, spd / 3), -0.35, 0.35)), low = Math.max(w.crouch * 0.42, w.charge * 0.5, w.loaf * 0.9, w.lie * 0);
    // body: hips and chest ride the gait, the back flexes when galloping
    const flex = Math.sin(ph) * gal * w.air ** 0 * (1 - w.air), bob = Math.sin(ph * 2) * 0.012 * trot * (1 - gal) + Math.sin(ph * 2 + 0.7) * 0.004 * (1 - trot) * (1 - still), breathe = Math.sin(t * 1.9) * 0.0035 * (still + 0.3);
    const wig = w.charge * Math.sin(t * 21) * 0.024, hip = this.P[B.hips], ch = this.P[B.chest];
    hip.copy(R.hips); ch.copy(R.chest); hip.y += bob + breathe * 0.4 - low * 0.21 + flex * 0.035; ch.y += -bob * 0.6 + breathe - low * 0.23 - flex * 0.03; hip.x += wig; hip.z += flex * 0.055 - gal * 0.02; ch.z += -flex * 0.05 + gal * 0.03;
    hip.y += w.charge * 0.075; ch.y -= w.charge * 0.03; if (w.sit > 0.01) { hip.y -= 0.21 * w.sit; hip.z += 0.09 * w.sit; ch.y += (b.cute ? 0.012 : 0.045) * w.sit; ch.z -= 0.05 * w.sit; }
    let rear = 0; const sw = s.swipe; if (sw) { const e = Math.sin(Math.min(1, sw.t * 1.25) * Math.PI); rear = e * (sw.big ? 0.7 : 0.3); ch.y += e * (sw.big ? 0.11 : 0.045); ch.z += e * 0.035; hip.y -= e * 0.03; }
    const vy = s.vy || 0, ap = clamp(vy * 0.085, -0.5, 0.55) * w.air; { const c = Math.cos(ap), sn = Math.sin(ap); for (const p of [hip, ch]) { const y = p.y - 0.37, z = p.z; p.y = 0.37 + y * c + z * sn; p.z = z * c - y * sn; } }
    const sy = 1 + clamp(sq, -0.34, 0.34); hip.y *= sy; ch.y *= sy;
    const roll = w.lie * 1.42 * (s.flopSide || 1) + lean; this.roll = roll;
    const dir = v().subVectors(ch, hip), pitch = Math.atan2(dir.y - (R.chest.y - R.hips.y), dir.z), yawB = Math.atan2(dir.x, dir.z) + Math.sin(ph) * 0.05 * (1 - gal) * (1 - still);
    const qB = qn().setFromEuler(eu(-pitch, yawB, roll * 0.35, 'YXZ')), arch = flex * 0.42 + w.loaf * 0.14 + s.fear * 0.35 + low * 0.18; const qh = this.Q[B.hips].copy(qB).multiply(qn().setFromAxisAngle(X, arch * 0.7 + (w.sit * 0.75))), qc = this.Q[B.chest].copy(qB).multiply(qn().setFromAxisAngle(X, -arch * 0.6 - rear * 0.5 - w.sit * 0.35));
    // never let the shoulders rise out of reach of the front paws
    if (w.air < 0.9 && !rear) { const r = v().copy(R.flu).sub(R.chest).applyQuaternion(qc).add(ch), L = R.flu.distanceTo(R.fll) + R.fll.distanceTo(R.flp), dz = r.z - (R.flp.z - 0.035 * w.sit), o = r.y - R.flp.y - Math.sqrt(Math.max(0.0004, (L * 0.985) ** 2 - dz * dz)); if (o > 0) ch.y -= o * (1 - w.air); }
    const sp = this.P[B.spine]; sp.lerpVectors(hip, ch, 0.47); sp.y += R.spine.y - lerp(R.hips.y, R.chest.y, 0.47) + arch * 0.085 + s.fear * 0.03; this.Q[B.spine].slerpQuaternions(qh, qc, 0.5);
    const stretch = 1 - sq * 0.5; this.S[B.spine] = stretch; this.S[B.hips] = this.S[B.chest] = 1 - sq * 0.35;
    // neck and head
    this.look.y = damp(this.look.y, clamp(s.lookY || 0, -1.1, 1.1) * (1 - w.lie), 9, dt); this.look.p = damp(this.look.p, clamp(s.lookP || 0, -0.7, 0.7), 9, dt); const nod = Math.sin(ph * 2 + 1) * 0.045 * (1 - still) * (1 - gal * 0.4), hl = w.loaf * 0.35 + low * 0.3;
    const neck = this.P[B.neck], head = this.P[B.head]; neck.copy(R.neck).sub(R.chest).applyQuaternion(qc).add(ch); const qk = this.Q[B.neck].copy(qB).multiply(qn().setFromEuler(eu(gal * 0.32 + low * 0.5 - this.look.p * 0.4 - rear * 0.2 + w.stun * Math.sin(t * 7) * 0.15, this.look.y * 0.45, 0, 'YXZ')));
    head.copy(R.head).sub(R.neck).applyQuaternion(qk).add(neck); head.y -= hl * 0.02; if (b.cute) { head.y += 0.036 * w.sit; head.z += 0.05 * w.sit; } const qH = this.Q[B.head].setFromEuler(eu(-this.look.p + nod - ap * 0.35 + w.stun * 0.2 + gal * 0.06, this.look.y + yawB * 0.4 + w.stun * Math.sin(t * 5) * 0.35, roll * 0.55 + w.stun * Math.sin(t * 5 + 1) * 0.3 + (s.tilt || 0), 'YXZ'));
    this.S[B.head] = (1 + clamp(-sq * 0.12, -0.05, 0.05));
    const jw = this.P[B.jaw]; jw.copy(R.jaw).sub(R.head).applyQuaternion(qH).add(head); this.Q[B.jaw].copy(qH);
    this.earB = damp(this.earB, Math.max(s.anger || 0, s.fear || 0, gal * 0.6), 9, dt); for (const [n, sd] of EARS) { const e = this.P[B[n]]; e.set(sd * (b.earX || 0.0425) * b.head, (b.earY || 0.043) * b.head, -0.006).applyQuaternion(qH).add(head); const tw = Math.max(0, Math.sin(t * 0.9 + sd * 2) - 0.93) * 6 * Math.sin(t * 40); this.Q[B[n]].copy(qH).multiply(qn().setFromEuler(eu(-this.earB * 0.75, sd * this.earB * 0.8 + tw * 0.2, -sd * this.earB * 0.55))); }
    // tail: a chain with a mind of its own
    this.puff = damp(this.puff, Math.max(s.fear || 0, (s.anger || 0) * 0.55), 8, dt); const tq = qn().copy(qh), tp = v().copy(R.t0).sub(R.hips).applyQuaternion(qh).add(hip), up = lerp(s.happy ? 1.15 : 0.35, 0.12, gal) + this.puff * 0.7 - w.loaf * 0.55 - low * 0.35 - w.sit * 0.2 + w.air * clamp(-vy * 0.1, -0.4, 0.6);
    for (let i = 0; i < 6; i++) { const f = i / 5, tl = this.tail[i], swish = Math.sin(t * (1.6 + (s.anger || 0) * 7 + w.charge * 6) - i * 0.75) * (0.09 + 0.16 * f) * (1 + (s.anger || 0) + w.charge) * (1 - gal * 0.5); const yy = tl.y.step(dt, swish + (w.loaf + w.sit * 0.8) * 0.42 - clamp((s.turn || 0) * 0.05, -0.3, 0.3)), pp = tl.p.step(dt, (i === 0 ? up : i < 3 ? up * 0.28 : -up * 0.12 + 0.1 * Math.sin(t * 1.3 - i)) * (1 - w.lie)); tq.multiply(qn().setFromEuler(eu(pp, yy, 0))); if (this.kink && i === 4) tq.multiply(qn().setFromEuler(eu(1.0, 0.9, 0))); if (this.kink && i === 5) tq.multiply(qn().setFromEuler(eu(-0.9, -0.2, 0))); this.P[B['t' + i]].copy(tp); this.Q[B['t' + i]].copy(tq); this.S[B['t' + i]] = 1 + this.puff * 0.2; tp.add(v().subVectors(R['t' + (i + 1)], R['t' + i]).applyQuaternion(tq)); }
    // feet
    const duty = lerp(0.64, 0.36, gal), off = [lerp(lerp(0.25, 0.5, trot), 0.54, gal), lerp(lerp(0.75, 0, trot), 0.64, gal), lerp(0, 0.06, gal), lerp(0.5, 0, gal)], lift = lerp(0.05, 0.1, gal);
    LEGS.forEach((L, i) => {
      const front = i < 2, sd = i % 2 ? -1 : 1, rest = R[L + 'p'], q = front ? qc : qh, root = this.P[B[L + 'u']]; root.copy(R[L + 'u']).sub(front ? R.chest : R.hips).applyQuaternion(q).add(front ? ch : hip); if (rear && front) root.y += 0;
      let u = this.phase + off[i]; u -= Math.floor(u); let z, y, pp = 0; const half = stride * duty * 0.5; if (u < duty) { z = lerp(half, -half, u / duty); y = 0; pp = smooth(0.7, 1, u / duty) * 0.5; } else { const e = (u - duty) / (1 - duty), ee = e * e * (3 - 2 * e); z = lerp(-half, half, ee); y = Math.sin(e * Math.PI) * lift; pp = (1 - e) * 0.9 - e * 0.15; }
      const mv = 1 - still; z *= mv; y *= mv; pp *= mv; const tg = v().set(rest.x * (1 - gal * 0.25) + low * sd * 0.012, rest.y + y, rest.z + z + (front ? low * 0.03 : low * 0.05));
      if (w.air > 0.01) { const rise = clamp(vy * 0.22, -1, 1), a = v().copy(root); front ? (a.y -= lerp(0.2, 0.17, rise * 0.5 + 0.5), a.z += lerp(0.12, 0.2, rise * 0.5 + 0.5)) : (a.y -= lerp(0.2, 0.22, rise * 0.5 + 0.5), a.z += lerp(0.12, -0.2, rise * 0.5 + 0.5)); a.x = rest.x * 1.1; tg.lerp(a, w.air); pp = lerp(pp, front ? 0.2 : 0.9, w.air); }
      if (w.loaf > 0.01) { tg.z += (front ? -0.05 : 0.09) * w.loaf; }
      if (w.sit > 0.01) { front ? (tg.z -= 0.035 * w.sit) : (tg.z += 0.1 * w.sit, (tg.x += sd * 0.02 * w.sit)); }
      if (w.lie > 0.01) { const a = v().copy(root); a.y += front ? -0.12 : -0.1; a.z += (front ? 0.2 : 0.06) + Math.sin(t * 3 + i) * 0.02; a.x = root.x * 1.6; tg.lerp(a, w.lie); }
      if (sw && front && (sw.big || (sw.hand > 0) === (i === 0))) { const e = sw.t, sgn = sw.big ? sd : sd; let a; if (e < 0.22) { const f = e / 0.22; a = v().set(sgn * lerp(0.08, 0.17, f), lerp(0.1, 0.52, f), lerp(0.2, 0.2, f)); } else if (e < 0.55) { const f = (e - 0.22) / 0.33, g = f * f * (3 - 2 * f); a = v().set(sgn * lerp(0.17, sw.big ? 0.02 : -0.12, g), lerp(0.52, sw.big ? 0.12 : 0.3, g) + Math.sin(g * Math.PI) * 0.05, 0.22 + Math.sin(g * Math.PI * 0.85) * 0.3); } else { const f = (e - 0.55) / 0.45; a = v().set(sgn * lerp(sw.big ? 0.02 : -0.12, 0.08, f), lerp(sw.big ? 0.12 : 0.3, 0.05, f), lerp(0.36, 0.15, f)); } tg.lerp(a, smooth(0, 0.12, e) * smooth(1, 0.8, e)); pp = lerp(0.9, -0.6, clamp(e * 2)); }
      if (w.stun > 0.01 && s.dangle) { tg.y += Math.sin(t * 22 + i * 2) * 0.05 * w.stun; tg.z += Math.cos(t * 22 + i * 2) * 0.06 * w.stun; }
      this.leg(L, root, tg, pp, front, q, sd);
    });
    // face
    this.nextBlink -= dt; if (this.nextBlink < 0) { this.blink = 1; this.nextBlink = 1.5 + Math.random() * 4; } this.blink = Math.max(0, this.blink - dt * 6.5); const wide = Math.max(s.fear || 0, w.charge * 0.9, s.zoom || 0), want = clamp(b.lid + w.loaf * 0.55 + (s.anger || 0) * 0.2 + w.lie * 0.4 - wide * 0.4 + (s.sleepy || 0), -0.2, 1); this.lid = damp(this.lid, want, 12, dt); const bl = Math.sin(this.blink * Math.PI), shut = Math.max(this.lid, bl); this.slit = damp(this.slit, clamp(0.46 + wide * 0.5 - (s.anger || 0) * 0.15), 7, dt);
    const ec = v().set(0, this.E.c[1] - R.head.y, this.E.c[2] - R.head.z); for (const [i, a] of [[LIDU, -0.86 + shut * 1.12 + (s.anger || 0) * 0.08], [LIDD, (b.low || 0.6) - shut * (b.low ? 0.82 : 0.56)]]) { this.P[i] = this.P[i] || V3(); this.Q[i] = this.Q[i] || Q4(); this.S[i] = b.cute ? 0.66 + 0.34 * smooth(0.05, 0.25, shut) : 1; this.P[i].copy(ec).applyQuaternion(qH).add(head); this.Q[i].copy(qH).multiply(qn().setFromAxisAngle(X, a)); }
    // whole-body roll for the flop
    if (w.lie > 0.01) { const qr = qn().setFromAxisAngle(Z, w.lie * 1.42 * (s.flopSide || 1)), c = v().set(0, 0.3, 0), dy = w.lie * 0.19; for (let i = 0; i < NB; i++) { this.P[i].sub(c).applyQuaternion(qr).add(c); this.P[i].y -= dy; this.Q[i].premultiply(qr); } }
    this.write();
  }
  leg(L, root, tg, pp, front, qBody, sd) {
    const R = this.R, u = R[L + 'u'], l = R[L + 'l'], p = R[L + 'p'], b = null, mid = this.P[B[L + 'l']], end = this.P[B[L + (front ? 'p' : 'm')]]; let foot = tg, aim;
    if (front) aim = v().copy(tg); else { const m = R[L + 'm'], mt = v().subVectors(m, p); mt.applyAxisAngle(X, -pp * 0.9 + clamp((0.34 - (root.y - tg.y)) * 2.2, -0.5, 0.75)); aim = v().copy(tg).add(mt); }
    const l1 = u.distanceTo(l), l2 = front ? l.distanceTo(p) : l.distanceTo(R[L + 'm']), d = v().subVectors(aim, root); let D = d.length(); const mx = (l1 + l2) * 0.995, mn = Math.abs(l1 - l2) + 0.02; if (D > mx) { const over = D - mx; d.multiplyScalar(mx / D); D = mx; if (!front) tg.sub(v().subVectors(aim, root).normalize().multiplyScalar(over)); } else if (D < mn) { d.multiplyScalar(mn / D); D = mn; } aim.copy(root).add(d); d.normalize();
    const ca = clamp((l1 * l1 + D * D - l2 * l2) / (2 * l1 * D), -1, 1), a = Math.acos(ca), pole = v().set(sd * (front ? 0.18 : 0.25), 0, front ? -1 : 1).applyQuaternion(qBody), n = v().copy(pole).addScaledVector(d, -pole.dot(d)).normalize(); mid.copy(root).addScaledVector(d, l1 * ca).addScaledVector(n, l1 * Math.sin(a)); end.copy(aim);
    this.aim(this.Q[B[L + 'u']], u, l, root, mid); this.aim(this.Q[B[L + 'l']], l, front ? p : R[L + 'm'], mid, end); this.S[B[L + 'u']] = 1;
    if (front) this.Q[B[L + 'p']].setFromAxisAngle(X, pp).multiply(qn().identity()); else { this.P[B[L + 'p']].copy(tg); this.aim(this.Q[B[L + 'm']], R[L + 'm'], p, end, tg); this.Q[B[L + 'p']].setFromAxisAngle(X, pp); }
  }
  aim(q, r0, r1, p0, p1) { const a = v().subVectors(r1, r0).normalize(), c = v().subVectors(p1, p0).normalize(); q.setFromUnitVectors(a, c); }
  write() {
    const m = this.skeleton.boneMatrices, M = M0, s = v(), RST = this.R; for (let i = 0; i < NB; i++) { const k = this.S[i]; s.set(k, k, k); M.compose(this.P[i], this.Q[i], s); let r; if (i === LIDU || i === LIDD) r = this.lr || (this.lr = V3().set(0, this.E.c[1], this.E.c[2])); else if (i === B.earL || i === B.earR) { r = i === B.earL ? (this.rl || (this.rl = V3().set((this.b.earX || 0.0425) * this.b.head, this.R.head.y + (this.b.earY || 0.043) * this.b.head, this.R.head.z - 0.006))) : (this.rr || (this.rr = V3().set(-(this.b.earX || 0.0425) * this.b.head, this.R.head.y + (this.b.earY || 0.043) * this.b.head, this.R.head.z - 0.006))); } else r = RST[BONES[i]];
      if (i === B.head) this.head.copy(M).multiply(M1.makeTranslation(-r.x, -r.y, -r.z)); if (i === B.neck) this.neckM.copy(M).multiply(M1.makeTranslation(-r.x, -r.y, -r.z)); if (i === B.chest) this.chestM.copy(M).multiply(M1.makeTranslation(-r.x, -r.y, -r.z));
      const e = M.elements; e[12] -= e[0] * r.x + e[4] * r.y + e[8] * r.z; e[13] -= e[1] * r.x + e[5] * r.y + e[9] * r.z; e[14] -= e[2] * r.x + e[6] * r.y + e[10] * r.z; M.toArray(m, i * 16); }
    this.skeleton.boneTexture.needsUpdate = true;
  }
}
