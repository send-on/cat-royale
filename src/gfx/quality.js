// Picture quality. The level is guessed from the device, can be chosen in Settings or with ?q=,
// and a governor lowers or raises the render resolution to hold the frame rate.
export const LEVELS = {
  low: { name: 'low', catFar: 3.6, pr: 1, maxPx: 0.75e6, msaa: 0, shadow: 1024, shells: 0, shellCats: 0, bloom: 4, points: 2, fireShadow: false, ao: 0, motes: 90, snow: 500, tex: 0.5, physical: false, lens: false, needles: 0.45, aniso: 2 },
  medium: { name: 'medium', catFar: 6, pr: 1.5, maxPx: 1.3e6, msaa: 2, shadow: 1536, shells: 8, shellCats: 3, bloom: 5, points: 3, fireShadow: false, ao: 0, motes: 180, snow: 900, tex: 1, physical: false, lens: false, needles: 0.7, aniso: 4 },
  high: { name: 'high', catFar: 9, pr: 2, maxPx: 2.6e6, msaa: 4, shadow: 2048, shells: 14, shellCats: 5, bloom: 6, points: 4, fireShadow: true, ao: 9, motes: 300, snow: 1600, tex: 1, physical: true, lens: true, needles: 1, aniso: 8 },
  ultra: { name: 'ultra', catFar: 12, pr: 2, maxPx: 5e6, msaa: 4, shadow: 4096, shells: 20, shellCats: 8, bloom: 6, points: 6, fireShadow: true, ao: 14, motes: 420, snow: 2400, tex: 1, physical: true, lens: true, needles: 1, aniso: 8 },
};
export function guessLevel(params, saved) {
  const q = params.get('q'); if (LEVELS[q]) return q; if (LEVELS[saved]) return saved;
  const touch = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  if (touch) return cores >= 8 && mem >= 6 ? 'medium' : 'low';
  return cores >= 8 ? 'high' : 'medium';
}
export class Governor {
  constructor() { this.scale = 1; this.t = 0; this.n = 0; this.cool = 1; this.slow = 0; }
  tick(dt) { this.t += dt; this.n++; if (this.t < 0.8) return false; const fps = this.n / this.t; this.t = this.n = 0; if (this.cool > 0) { this.cool--; return false; } const s = this.scale; if (fps < 34 && s <= 0.62) { if (++this.slow === 4) this.onSlow?.(); } else this.slow = Math.max(0, this.slow - 1); if (fps < 44) this.scale = Math.max(0.5, s * (fps < 28 ? 0.8 : 0.9)); else if (fps > 57 && s < 1) this.scale = Math.min(1, s * 1.05); if (Math.abs(s - this.scale) > 0.01) { this.cool = 2; return true; } return false; }
}
