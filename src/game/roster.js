import { SE } from '../world/season.js';
// The playable cats and dogs, the rivals, and the numbers that make them different.
export const KITS = {
  bowser: { name: 'Bowser', role: 'The orange whirlwind', build: 'heavy', hp: 115, speed: 4.9, power: 1.25, jump: 6.35, jumps: 1, knock: 1.2, weight: 1.1, armor: 0, r: 0.2, pounce: 1.05, ability: 'zoom', abilityName: 'Zoomies', cd: 11, bars: { Health: 3.6, Speed: 3.5, Power: 5, Jump: 3 },
    blurb: 'Hits hardest. Bowser tears off on a 3 AM sprint and bowls over everyone in the way.', trait: 'Heavy paws', traitText: 'Every hit lands harder and shoves further.' },
  reggie: { name: 'Reggie', role: 'The fluffy landslide', build: 'fluffy', hp: 150, speed: 4.2, power: 1.05, jump: 6.0, jumps: 1, knock: 1.05, weight: 1.75, armor: 0.18, r: 0.21, pounce: 0.95, ability: 'flop', abilityName: 'Ragdoll flop', cd: 9.5, bars: { Health: 5, Speed: 2.2, Power: 3.8, Jump: 2.4 },
    blurb: 'Toughest to beat. Reggie leaps, goes limp and lands on everyone at once.', trait: 'All that fluff', traitText: 'Soaks up part of every hit and is hard to budge.' },
  freya: { name: 'Freya', role: 'The shadow under the tree', build: 'sleek', hp: 116, speed: 5.7, power: 1.2, jump: 6.55, jumps: 2, knock: 0.9, weight: 0.85, armor: 0, r: 0.185, pounce: 1.2, ability: 'box', abilityName: 'If I fits', cd: 12, bars: { Health: 2.8, Speed: 5, Power: 3.2, Jump: 5 },
    blurb: 'Fastest, and jumps twice. Freya hides in a cardboard box, then springs out for a huge hit.', trait: 'Double jump', traitText: 'Jump again in mid-air to reach shelves and mantels.' },
  // the dogs
  monty: { name: 'Monty', role: 'The voice of the north', build: 'husky', hp: 146, speed: 4.8, power: 1.2, jump: 6.2, jumps: 1, knock: 1.15, weight: 1.35, armor: 0.06, r: 0.215, pounce: 1.0, ability: 'howl', abilityName: 'Big howl', cd: 9, snow: 1, bars: { Health: 4.6, Speed: 3.2, Power: 4.5, Jump: 2.8 },
    blurb: 'A husky with a lot to say. One howl blows everyone back and leaves them shivering.', trait: 'Snow dog', traitText: 'Frost bites half as hard, and cold never slows a husky.' },
  toka: { name: 'Toka', role: 'The white arrow', build: 'jindo', hp: 122, speed: 5.4, power: 1.18, jump: 7.0, jumps: 1, knock: 1.0, weight: 0.95, armor: 0, r: 0.195, pounce: 1.15, ability: 'leap', abilityName: 'Long leap', cd: 7.5, nose: 1, bars: { Health: 2.8, Speed: 4.5, Power: 4.2, Jump: 4.6 },
    blurb: 'Picks a rival across the room and lands on them. A Jindo never forgets where anyone is.', trait: 'Keen nose', traitText: 'Every rival shows on the map, all the time.' },
  moomoo: { name: 'MooMoo', role: 'The rolling loaf', build: 'corgiT', hp: 124, speed: 4.55, power: 1.1, jump: 5.7, jumps: 1, knock: 1.1, weight: 1.3, armor: 0.06, r: 0.2, pounce: 0.95, ability: 'roll', abilityName: 'Barrel roll', cd: 11, sniff: 1, bars: { Health: 4.1, Speed: 2.9, Power: 4.3, Jump: 1.8 },
    blurb: 'Tucks in, rolls away and bounces off the walls, faster every time.', trait: 'Present finder', traitText: 'Every present MooMoo opens holds one more thing.' },
  toby: { name: 'Toby', role: 'The head of the herd', build: 'corgi', hp: 134, speed: 5.1, power: 1.22, jump: 5.9, jumps: 1, knock: 1.0, weight: 1.15, armor: 0.06, r: 0.2, pounce: 1.0, ability: 'herd', abilityName: 'Round up', cd: 9.5, snack: 1, bars: { Health: 3.9, Speed: 3.8, Power: 4.2, Jump: 2 },
    blurb: 'Born to herd. One bark brings every rival running into a heap, right in front of a big swipe.', trait: 'Snack hound', traitText: 'Tuna and milk heal much more.' },
  totcho: { name: 'Totcho', role: 'The cloud with legs', build: 'corgiL', hp: 138, speed: 4.4, power: 1.0, jump: 6.0, jumps: 1, knock: 1.05, weight: 1.2, armor: 0.08, r: 0.21, pounce: 0.95, ability: 'twirl', abilityName: 'Fluff twirl', cd: 11, fluff: 1, bars: { Health: 4.6, Speed: 2.6, Power: 3.3, Jump: 3.4 },
    blurb: 'Spins until all that hair takes off. Hits everyone around and floats over gaps.', trait: 'Long coat', traitText: 'Thrown things barely hurt, and a twirl sends them back.' },
};
export const CATS = ['bowser', 'reggie', 'freya'], DOGS = ['monty', 'toka', 'moomoo', 'toby', 'totcho'], STARS = [...CATS, ...DOGS], isDog = (id) => DOGS.includes(id);
export const cheer = (id) => (isDog(id) ? 'Pawsome win!' : 'Purrfect win!');
// who shares the table on the menu
export const GROUPS = [CATS, ['monty', 'toka'], ['moomoo', 'toby', 'totcho']];
// how long a special move lasts, for the ring round its button, and from how far a rival will try it
export const LASTS = { zoom: 2.5, box: 6.5, roll: 2.7, twirl: 2.5 }, REACH = { howl: 3.3, leap: 6.5, roll: 3.6, herd: 4.4, twirl: 1.7 };
// the other fighters in a match: some of the stars nobody picked, then the neighbours
export function fill(cast, used, n, r, stars = STARS) { const free = r.shuffle(stars.filter((s) => !used.has(s))), room = n - cast.length, k = Math.min(free.length, Math.ceil(room * 0.55)); for (const s of free.slice(0, k)) cast.push([s, KITS[s].name, s, null]); for (const v of r.shuffle([...RIVALS])) if (cast.length < n) cast.push([...v]); return cast; }
// rivals borrow one of the three fighting styles
export const RIVALS = [['pickles', 'Pickles', 'freya', 'santa'], ['mochi', 'Mochi', 'reggie', 'antlers'], ['olive', 'Olive', 'freya', 'bow'], ['domino', 'Domino', 'bowser', 'elf'], ['marmalade', 'Marmalade', 'bowser', 'santa'], ['patches', 'Patches', 'freya', 'antlers'], ['smokey', 'Smokey', 'reggie', 'santa'], ['saffron', 'Saffron', 'freya', 'star'], ['tinsel', 'Tinsel', 'reggie', 'elf']];
export const LEVELS = { kitten: { name: 'Kitten', note: 'Gentle', toYou: 0.22, skill: 0.25, gang: 1 }, housecat: { name: 'House cat', note: 'A fair fight', toYou: 0.34, skill: 0.55, gang: 2 }, alley: { name: 'Alley cat', note: 'Claws out', toYou: 0.6, skill: 0.9, gang: 3 } };
export const ITEMS = {
  tuna: { name: 'Tuna', use: 'auto', color: 0xff9a5a, w: 26 }, milk: { name: 'Warm milk', use: 'auto', color: 0xfff0d8, w: 10 }, jumper: { name: 'Christmas jumper', use: 'auto', color: 0xff4a4a, w: 14 }, catnip: { name: 'Catnip', use: 'auto', color: 0x6dff7a, w: 10 },
  bauble: { name: 'Baubles', use: 'held', n: 3, max: 6, color: 0xffd35a, w: 16, verb: 'Throw' }, yarn: { name: 'Yarn', use: 'held', n: 2, max: 4, color: 0xff6aa8, w: 11, verb: 'Bowl' }, cucumber: { name: 'Cucumber', use: 'held', n: 1, max: 3, color: 0x7be06a, w: 8, verb: 'Drop' }, laser: { name: 'Laser pointer', use: 'held', n: 1, max: 2, color: 0xff3a3a, w: 5, verb: 'Point' },
  snowball: { name: 'Snowballs', use: 'held', n: 4, max: 8, color: 0xcfe6ff, w: 14, verb: 'Throw' }, cracker: { name: 'Big cracker', use: 'held', n: 1, max: 3, color: 0xff5a3a, w: 9, verb: 'Toss' }, globe: { name: 'Snow globe', use: 'held', n: 1, max: 2, color: 0x7ad0ff, w: 7, verb: 'Shake' }, fish: { name: 'Slippery fish', use: 'held', n: 2, max: 4, color: 0x8fb8ff, w: 9, verb: 'Drop' }, mistletoe: { name: 'Mistletoe', use: 'held', n: 1, max: 2, color: 0xff8ac0, w: 7, verb: 'Charm' }, cookie: { name: 'Giant cookie', use: 'auto', color: 0xffa04a, w: 6 },
  // one more for each other time of the year, and only then
  popper: { season: 'lunar', name: 'Firecrackers', use: 'held', n: 2, max: 4, color: 0xff5a3a, w: 15, verb: 'Light' }, flipflop: { season: 'summer', name: 'Flip-flop', use: 'held', n: 1, max: 2, color: 0x4ae0d0, w: 15, verb: 'Fling' }, broom: { season: 'halloween', name: 'Flying broom', use: 'held', n: 1, max: 2, color: 0xb08aff, w: 13, verb: 'Ride' },
};
// what a thing is called and looks like at this time of the year
export const item = (k) => (SE.words[k] ? { ...ITEMS[k], ...SE.words[k] } : ITEMS[k]);
