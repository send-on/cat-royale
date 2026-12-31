// GraphicsSettings: everything that changes with picture quality lives here and nowhere else.
// Pick a level in the game's Settings, or with ?q=performance|high|ultra. Any single value can be
// overridden in the address for testing, for example ?q=high&ssr=0&fogSteps=32.
export const GraphicsSettings = {
  Performance: {
    name: 'performance', label: 'Performance',
    // resolution: device pixel ratio cap, most pixels drawn, multisampling, or a cheap edge smoother
    pr: 1.25, maxPx: 0.85e6, msaa: 0, fxaa: 1,
    // light
    shadow: 1024, shadowRange: 6, points: 2, fireShadow: false, probes: 5, probeSize: 128,
    // haze and light shafts: march steps and the share of full resolution they run at (0 steps = off)
    fogSteps: 7, fogScale: 0.34, windows: 3, moonPatch: 1,
    // passes: contact shade samples, floor reflection steps, bloom levels, background blur taps, eyes adjusting
    ao: 5, ssr: 0, bloom: 4, dof: 0, meter: 1, lens: false,
    // surfaces: 1 = one layer of fine detail, 2 = two layers with relief; physical = clearcoat
    detail: 1, physical: false, tex: 0.5, aniso: 2,
    // cats and life
    shells: 7, shellCats: 1, catFar: 3.6, motes: 110, snow: 500, particles: 380, needles: 0.45, houseDetail: 0.5, casters: 'few',
  },
  High: {
    name: 'high', label: 'High',
    pr: 1.75, maxPx: 2.4e6, msaa: 4, fxaa: 0,
    shadow: 2048, shadowRange: 7, points: 4, fireShadow: true, probes: 10, probeSize: 128,
    fogSteps: 16, fogScale: 0.5, windows: 5, moonPatch: 1,
    ao: 9, ssr: 18, bloom: 6, dof: 16, meter: 1, lens: true,
    detail: 2, physical: true, tex: 1, aniso: 8,
    shells: 14, shellCats: 5, catFar: 9, motes: 320, snow: 1600, particles: 800, needles: 0.9, houseDetail: 0.85, casters: 'most',
  },
  Ultra: {
    name: 'ultra', label: 'Ultra',
    pr: 2, maxPx: 5.2e6, msaa: 4, fxaa: 0,
    shadow: 4096, shadowRange: 7.5, points: 6, fireShadow: true, probes: 10, probeSize: 256,
    fogSteps: 30, fogScale: 0.5, windows: 6, moonPatch: 1,
    ao: 16, ssr: 34, bloom: 7, dof: 30, meter: 1, lens: true,
    detail: 2, physical: true, tex: 1.5, aniso: 16,
    shells: 22, shellCats: 8, catFar: 14, motes: 520, snow: 2400, particles: 1000, needles: 1, houseDetail: 1, casters: 'all',
  },
};
export const LEVELS = Object.fromEntries(Object.values(GraphicsSettings).map((g) => [g.name, g]));
export const ORDER = ['ultra', 'high', 'performance'];
const OLD = { low: 'performance', medium: 'performance' };
export function guessLevel(params, saved) {
  let q = params.get('q'); q = OLD[q] || q; if (LEVELS[q]) return q; saved = OLD[saved] || saved; if (LEVELS[saved]) return saved;
  const touch = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4; return touch || cores < 6 ? 'performance' : 'high';
}
// the working copy for this session, with any single overrides from the address
export function settingsFor(name, params) { const g = { ...LEVELS[name] }; for (const k in g) { const v = params.get(k); if (v == null || v === '') continue; g[k] = typeof g[k] === 'boolean' ? v !== '0' : typeof g[k] === 'number' && Number.isFinite(+v) ? +v : g[k]; } return g; }
// Holds the frame rate. First it lowers the resolution a little, then it drops the costliest passes one by one,
// then the resolution further. It never turns a pass back on during a session, so the picture does not flicker.
const DROPS = [(g) => (g.dof = 0), (g) => { g.ssr = 0; g.shellCats = Math.min(1, g.shellCats); }, (g) => { g.fogSteps = Math.min(g.fogSteps, 6); g.catFar = 2.5; }, (g) => { g.ao = 0; g.shadowSkip = 1; }, (g) => { g.fogSteps = 0; g.shellCats = 0; }];
export class Governor {
  constructor(g) { this.g = g; this.scale = 1; this.t = 0; this.n = 0; this.cool = 2; this.slow = 0; this.dropped = 0; this.fps = 0; }
  tick(dt) {
    this.t += dt; this.n++; if (this.t < 0.8) return false; const fps = (this.fps = this.n / this.t); this.t = this.n = 0; if (this.cool > 0) { this.cool--; return false; } const s = this.scale, floor = this.dropped >= DROPS.length ? 0.5 : 0.75;
    if (fps < 52) { if (s > floor + 0.01) this.scale = Math.max(floor, s * (fps < 32 ? 0.8 : 0.9)); else if (fps < 50 && this.dropped < DROPS.length && ++this.slow > 1) { DROPS[this.dropped++](this.g); this.slow = 0; this.cool = 2; if (this.dropped === DROPS.length) this.onSlow?.(); } } else { this.slow = 0; if (fps > 57 && s < 1) this.scale = Math.min(1, s * 1.05); }
    if (Math.abs(s - this.scale) > 0.01) { this.cool = 2; return true; } return false;
  }
}
