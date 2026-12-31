// The three playable cats, the rivals, and the numbers that make them different.
export const KITS = {
  bowser: { name: 'Bowser', role: 'The orange whirlwind', build: 'heavy', hp: 115, speed: 4.9, power: 1.25, jump: 6.35, jumps: 1, knock: 1.2, weight: 1.1, armor: 0, r: 0.2, pounce: 1.05, ability: 'zoom', abilityName: 'Zoomies', cd: 11, bars: { Health: 3.6, Speed: 3.5, Power: 5, Jump: 3 },
    blurb: 'Hits hardest. Bowser tears off on a 3 AM sprint and bowls over every cat in the way.', trait: 'Heavy paws', traitText: 'Every hit lands harder and shoves further.' },
  reggie: { name: 'Reggie', role: 'The fluffy landslide', build: 'fluffy', hp: 150, speed: 4.2, power: 1.05, jump: 6.0, jumps: 1, knock: 1.05, weight: 1.75, armor: 0.18, r: 0.21, pounce: 0.95, ability: 'flop', abilityName: 'Ragdoll flop', cd: 9.5, bars: { Health: 5, Speed: 2.2, Power: 3.8, Jump: 2.4 },
    blurb: 'Toughest to beat. Reggie leaps, goes limp and lands on everyone at once.', trait: 'All that fluff', traitText: 'Soaks up part of every hit and is hard to budge.' },
  freya: { name: 'Freya', role: 'The shadow under the tree', build: 'sleek', hp: 116, speed: 5.7, power: 1.2, jump: 6.55, jumps: 2, knock: 0.9, weight: 0.85, armor: 0, r: 0.185, pounce: 1.2, ability: 'box', abilityName: 'If I fits', cd: 12, bars: { Health: 2.8, Speed: 5, Power: 3.2, Jump: 5 },
    blurb: 'Fastest, and jumps twice. Freya hides in a cardboard box, then springs out for a huge hit.', trait: 'Double jump', traitText: 'Jump again in mid-air to reach shelves and mantels.' },
};
export const STARS = ['bowser', 'reggie', 'freya'];
// rivals borrow one of the three fighting styles
export const RIVALS = [['pickles', 'Pickles', 'freya', 'santa'], ['mochi', 'Mochi', 'reggie', 'antlers'], ['olive', 'Olive', 'freya', 'bow'], ['domino', 'Domino', 'bowser', 'elf'], ['marmalade', 'Marmalade', 'bowser', 'santa'], ['patches', 'Patches', 'freya', 'antlers'], ['smokey', 'Smokey', 'reggie', 'santa'], ['saffron', 'Saffron', 'freya', 'star'], ['tinsel', 'Tinsel', 'reggie', 'elf']];
export const LEVELS = { kitten: { name: 'Kitten', note: 'Gentle', toYou: 0.22, skill: 0.25, gang: 1 }, housecat: { name: 'House cat', note: 'A fair fight', toYou: 0.34, skill: 0.55, gang: 2 }, alley: { name: 'Alley cat', note: 'Claws out', toYou: 0.6, skill: 0.9, gang: 3 } };
export const ITEMS = {
  tuna: { name: 'Tuna', use: 'auto', color: 0xff9a5a, w: 26 }, milk: { name: 'Warm milk', use: 'auto', color: 0xfff0d8, w: 10 }, jumper: { name: 'Christmas jumper', use: 'auto', color: 0xff4a4a, w: 14 }, catnip: { name: 'Catnip', use: 'auto', color: 0x6dff7a, w: 10 },
  bauble: { name: 'Baubles', use: 'held', n: 3, max: 6, color: 0xffd35a, w: 16, verb: 'Throw' }, yarn: { name: 'Yarn', use: 'held', n: 2, max: 4, color: 0xff6aa8, w: 11, verb: 'Bowl' }, cucumber: { name: 'Cucumber', use: 'held', n: 1, max: 3, color: 0x7be06a, w: 8, verb: 'Drop' }, laser: { name: 'Laser pointer', use: 'held', n: 1, max: 2, color: 0xff3a3a, w: 5, verb: 'Point' },
  snowball: { name: 'Snowballs', use: 'held', n: 4, max: 8, color: 0xcfe6ff, w: 14, verb: 'Throw' }, cracker: { name: 'Big cracker', use: 'held', n: 1, max: 3, color: 0xff5a3a, w: 9, verb: 'Toss' }, globe: { name: 'Snow globe', use: 'held', n: 1, max: 2, color: 0x7ad0ff, w: 7, verb: 'Shake' }, fish: { name: 'Slippery fish', use: 'held', n: 2, max: 4, color: 0x8fb8ff, w: 9, verb: 'Drop' }, mistletoe: { name: 'Mistletoe', use: 'held', n: 1, max: 2, color: 0xff8ac0, w: 7, verb: 'Charm' }, cookie: { name: 'Giant cookie', use: 'auto', color: 0xffa04a, w: 6 },
};
