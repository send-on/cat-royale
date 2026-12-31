// What both the match server and the phones must agree on for online play.
import { Match } from '../game/match.js'; import { STARS, LEVELS, fill } from '../game/roster.js'; import { PLACES } from '../world/place.js'; import { CREW } from '../game/star.js'; import { isSeason } from '../world/season.js';
export const TICK = 1 / 60, SEND = 3, BATCH = 4, MAX = 10, REWIND = 24;
export const MODES = { party: { name: 'With computer rivals', note: 'Ten in all' }, star: { name: 'Hold the star', note: 'A minute with it wins' }, duel: { name: 'Duel', note: 'People only' } };
const HATS = ['santa', 'elf', 'antlers', 'bow', 'star'];
// Names: letters, digits and a few marks, twelve at most, nothing rude
const RUDE = /fuck|shit|cunt|bitch|nigg|fag(g|$)|rape|nazi|hitler|slut|whore|penis|vagina|dick|cock|pussy|porn|kike|spic|chink|retard|cum(s|m|$)|anus|asshole|tits|wank|twat|kkk/;
export const cleanName = (s, d = 'Cat') => { const t = String(s ?? '').normalize('NFKC').replace(/[^\p{L}\p{N} '.-]/gu, '').replace(/\s+/g, ' ').trim(), n = [...t].slice(0, 12).join('').trim(), k = n.toLowerCase().replace(/[^\p{L}\p{N}]/gu, ''), leet = k.replace(/[0134578@$]/g, (c) => ({ 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b' })[c] || c); return !n || RUDE.test(k) || RUDE.test(leet) ? d : n; };
export const cleanOpts = (o = {}, was = { mode: 'party', level: 'housecat', map: 'house', season: 'christmas' }) => ({ mode: Object.hasOwn(MODES, o.mode) ? o.mode : was.mode, level: Object.hasOwn(LEVELS, o.level) ? o.level : was.level, map: Object.hasOwn(PLACES, o.map) ? o.map : was.map, season: isSeason(o.season) ? o.season : was.season || 'christmas' });
export const cleanCat = (c) => (STARS.includes(c) ? c : STARS[0]);
// Who is in the match: people first, then the stars nobody picked and the usual rivals until there are ten
export function castFor(players, opts, r) {
  const used = {}, cast = players.map((p) => { const n = (used[p.cat] = (used[p.cat] || 0) + 1); return [p.cat, p.name, p.cat, n > 1 ? HATS[(n - 2) % HATS.length] : null, true]; }); if (opts.mode === 'duel') return cast;
  return fill(cast, new Set(Object.keys(used)), opts.mode === 'star' ? Math.max(CREW, cast.length) : MAX, r).map((c) => (c.length < 5 ? [...c, false] : c));
}
// How hard people hit people. Solo play softens what computer cats do to the player, which would make duels endless.
const PVP = 0.62;
export class NetMatch extends Match {
  constructor(house, nav, { cast, opts, seed }) { super(house, nav, { level: opts.level, seed, party: cast, mode: opts.mode === 'star' ? 'star' : '', season: opts.season || 'christmas' }); this.duel = opts.mode === 'duel'; if (this.duel) this.closeIn(); }
  // a duel starts in a smaller warm circle with everyone inside it, so nobody spends a minute looking for the other
  closeIn() {
    const Z = this.zone, c = this.final, put = (s) => { let b = null, bs = -1; for (const p of this.house.spawns) { if (s.has(p)) continue; const d = Math.hypot(p.x - c.x, p.z - c.z), up = Math.abs(p.y - c.y) > 2 ? 14 : 0; let near = 99; for (const q of s) near = Math.min(near, Math.hypot(p.x - q.x, p.z - q.z) + Math.abs(p.y - q.y) * 2); const v = Math.min(near, 7) - (d + up) * 0.9 + 40; if (v > bs) { bs = v; b = p; } } return b; };
    const s = new Set(); for (const f of this.fighters) { const p = put(s); if (!p) break; s.add(p); f.x = p.x; f.y = p.y + 0.02; f.z = p.z; f.yaw = Math.atan2(c.x - p.x, c.z - p.z); } Z.x += (c.x - Z.x) * 0.35; Z.z += (c.z - Z.z) * 0.35; Z.r = 9.6; Z.stage = 1; Z.t = 34; Z.on = 1; Z.dmg = 3; this.aimZone();
  }
  hurt(o, dmg, by, h) { super.hurt(o, o.human && by?.human && by !== o ? (dmg * PVP) / this.level.toYou : dmg, by, h); }
}
