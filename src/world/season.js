// The time of year a level is dressed for. Only the dressing changes: walls, shelves, presents and paths stay where they are,
// so the match server, which always thinks it is Christmas, and phones with any decorations up agree about every step.
const G = 0xe0b254;
export const SEASONS = {
  christmas: { n: 0, name: 'Christmas', when: 'Late November to early January', from: [11, 25], hue: '#c2323c', bulbs: [[2.6, 0.35, 0.22], [2.3, 1.35, 0.3], [0.3, 1.9, 0.5], [0.35, 0.8, 2.8], [2.4, 0.55, 1.6]], ball: [0xc0222c, G, 0x2f7f6a, 0xd8dce4, 0x3a5fa8, 0xb0446a], berry: 0xc01a24, bow: [0xb51d28, 0xd8b45a], sock: null, snow: 1,
    cold: { big: 'Frost!', say: 'It is creeping in. Get to the warm circle', chip: 'Freezing', out: 'The frost got you', end: 'The frost got you. Stay inside the warm circle.', c: [0.16, 0.46, 1.0] }, last: 'Christmas Eve. Ten cats and dogs, and one warm spot by the fire.', star: 'The star is off the tree. Hold it for a minute in all, and nobody is ever out.' },
  lunar: { n: 1, name: 'Lunar New Year', when: 'January to mid-March', from: [1, 7], hue: '#d8342c', bulbs: [[2.9, 0.5, 0.16], [2.6, 1.5, 0.35], [2.9, 0.35, 0.2], [2.7, 1.1, 0.25], [2.5, 0.7, 0.5]], ball: [0xd0202a, 0xe8b23c, 0xc81c28, 0xd62f2a, 0xe8b23c, 0xb81626], berry: 0xe8b84a, bow: [0xd0202a, 0xe8b23c], sock: [0xc21f2a, 0xc21f2a, 0xc21f2a, 0xc21f2a, 0xc21f2a], snow: 1, veil: [1.25, 0.92, 0.95],
    cold: { big: 'Frost!', say: 'One last cold snap. Get to the warm circle', chip: 'Freezing', out: 'The frost got you', end: 'The frost got you. Stay inside the warm circle.', c: [0.30, 0.42, 1.0] }, last: 'New year, new crown. Ten cats and dogs, and one warm spot by the fire.', star: 'The star is off the blossom tree. Hold it for a minute in all, and nobody is ever out.' },
  summer: { n: 2, name: 'Summer', when: 'Mid-March to mid-September', from: [3, 16], hue: '#e59a2e', bulbs: [[2.7, 1.7, 0.5], [2.6, 0.75, 0.45], [0.4, 1.9, 1.8], [2.7, 1.9, 0.9], [2.4, 0.6, 1.3]], ball: [0xf08a24, 0xf6d43c, 0xe8485a, 0x3fb4c8, 0xf7f2e4, 0x7ac043], berry: 0xf0c838, bow: [0xf0517c, 0xf6c23c], sock: null, snow: 0, veil: [1.9, 1.25, 1.0], wash: 1.3,
    cold: { big: 'Rain!', say: 'Nobody likes a wet coat. Get to the dry circle', chip: 'Soaked', out: 'The rain got you', end: 'The rain got you. Stay inside the dry circle.', c: [0.14, 0.62, 0.85] }, last: 'A long warm evening. Ten cats and dogs, and one good spot for a nap.', star: 'The star fell into the garden. Hold it for a minute in all, and nobody is ever out.' },
  halloween: { n: 3, name: 'Halloween', when: 'Mid-September to late November', from: [9, 16], hue: '#8a4fc4', bulbs: [[2.9, 1.0, 0.12], [1.5, 0.35, 2.6], [2.9, 0.9, 0.1], [0.5, 2.2, 0.4], [2.8, 1.2, 0.2]], ball: [0xe8741c, 0xe8741c, 0x6a3a9a, 0xf08a28, 0x2a2430, 0xe8741c], berry: 0x7a3fb0, bow: [0x221c2a, 0xe8741c], sock: [0x2a2430, 0xe8741c, 0x5a3a86, 0xe8741c, 0x2a2430], snow: 0, veil: [1.25, 0.75, 1.15],
    cold: { big: 'Fog!', say: 'Something is in it. Get to the clear circle', chip: 'Spooked', out: 'The fog got you', end: 'The fog got you. Stay inside the clear circle.', c: [0.42, 0.78, 0.22] }, last: 'All Hallows\' Eve. Ten cats and dogs, and one spot by the fire with nothing behind it.', star: 'The star is off the crooked tree. Hold it for a minute in all, and nobody is ever out.' },
};
for (const k in SEASONS) SEASONS[k].id = k;
export const isSeason = (k) => Object.hasOwn(SEASONS, k);
// which one the calendar says it is
export function seasonNow(d = new Date()) { const t = (d.getMonth() + 1) * 100 + d.getDate(); return t >= 1125 || t < 107 ? 'christmas' : t < 316 ? 'lunar' : t < 916 ? 'summer' : 'halloween'; }
// the one the next level will be built for
export let SE = SEASONS.christmas; export const setSeason = (k) => { SE = SEASONS[k] || SEASONS.christmas; };
// a Christmas colour, or this season's in its place
export const tone = (c, ...o) => (SE.n ? o[SE.n - 1] ?? c : c);
