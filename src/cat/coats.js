// How each cat looks. Change a coat here and nothing else needs to move.
// Colours are sRGB hex. white: how far white fur reaches (muzzle, chest, front socks, back socks, belly, tail tip, blaze).
const W = (muzzle = 0, chest = 0, fs = 0, hs = 0, belly = 0, tip = 0, blaze = 0) => ({ muzzle, chest, fs, hs, belly, tip, blaze });
export const COATS = {
  // the three stars, modelled on their photos
  bowser: { build: 'heavy', base: 0xcda172, light: 0xe9cfae, dark: 0x9a6a3c, stripe: 0.16, freq: 1, mottle: 0.75, streak: 1, inner: 1, back: 0.5, backC: 0xbd8b57, white: W(1, 0.5, 0.5, 0.62, 0.45, 0.5, 0.3), under: 0xfff6ea, eye: 0x979c86, eye2: 0x4f574a, nose: 0xd9806c, ear: 0xe8a088, kink: 1, collar: { color: 0x17181c, tag: 0xc4202b } },
  freya: { build: 'sleek', base: 0xc9b9a6, light: 0xe9dfd0, dark: 0x57493f, stripe: 1, freq: 1.25, points: 0.78, pointC: 0x7f7369, back: 0.55, backC: 0x7d6a5b, white: W(0.55, 0.3, 0.1, 0.28, 0.4, 0, 0), under: 0xf4ece0, eye: 0x7fc4ea, eye2: 0x2f6fae, nose: 0x7a5148, ear: 0xb0948a, legStripe: 1, tailBand: 1, tailTip: 0x241c19, collar: { color: 0x59616e, tag: 0xc9ced6, drop: 1 } },
  reggie: { build: 'fluffy', base: 0xd9c4a8, light: 0xf3e8d8, dark: 0x6f6660, stripe: 0.42, freq: 0.8, points: 0.8, pointC: 0x8b8079, back: 0.5, backC: 0xb99f80, white: W(1, 1, 1, 1, 0.8, 0, 1), under: 0xfffaf2, eye: 0x86bff0, eye2: 0x3a6db8, nose: 0xeb9c98, ear: 0xb39a94, tailBand: 0.3, tailTip: 0x6d625b, collar: null },
  // the neighbourhood
  pickles: { build: 'sleek', base: 0x6f6a5a, light: 0x9d957c, dark: 0x26231c, stripe: 1, freq: 1.1, white: W(0.5, 0.2, 0, 0, 0.2), under: 0xd9cfb6, eye: 0xc9d24a, eye2: 0x6d8a2a, nose: 0xa8574a, ear: 0xb08a78, legStripe: 1, tailBand: 1, tailTip: 0x1d1a15 },
  mochi: { build: 'fluffy', base: 0xf5f0e8, light: 0xffffff, dark: 0xd8d0c6, stripe: 0, freq: 1, white: W(1, 1, 1, 1, 1, 1), under: 0xffffff, eye: 0xf2b13c, eye2: 0xb8741c, nose: 0xf0a4a0, ear: 0xf3b9ae },
  olive: { build: 'sleek', base: 0x17171b, light: 0x26262c, dark: 0x0b0b0d, stripe: 0.15, freq: 1, white: W(), under: 0x2a2a30, eye: 0xe3c83a, eye2: 0x9b8a18, nose: 0x1c1618, ear: 0x4a3a3c },
  domino: { build: 'heavy', base: 0x1b1c21, light: 0x2c2d34, dark: 0x0e0e11, stripe: 0, freq: 1, white: W(1, 1, 0.7, 0.8, 1, 0.6, 0.5), under: 0xf7f5f0, eye: 0x9ed05a, eye2: 0x4f8a2c, nose: 0xd98a86, ear: 0x8d6a68 },
  marmalade: { build: 'fluffy', base: 0xc2622a, light: 0xe39a55, dark: 0x8f3d14, stripe: 0.9, freq: 0.9, white: W(0.7, 0.4, 0.1, 0.1, 0.3), under: 0xffe9cc, eye: 0xe8a43a, eye2: 0xa8641a, nose: 0xcf7466, ear: 0xe09a80, legStripe: 0.7, tailBand: 0.8, tailTip: 0x8a3c14 },
  patches: { build: 'sleek', base: 0xf7f1e6, light: 0xffffff, dark: 0x2a211d, stripe: 0, freq: 1, patch: 1, patchA: 0xc56d2c, patchB: 0x241f1e, white: W(1, 0.8, 0.8, 0.8, 1), under: 0xffffff, eye: 0xa9c85c, eye2: 0x64862e, nose: 0xe59a92, ear: 0xe9ab9c },
  smokey: { build: 'heavy', base: 0x7d8792, light: 0x9fa8b2, dark: 0x59626c, stripe: 0.08, freq: 1, white: W(), under: 0xaab2bb, eye: 0xf0a93a, eye2: 0xb06a16, nose: 0x5b6068, ear: 0x8f8588 },
  saffron: { build: 'sleek', base: 0xe9dcc4, light: 0xf6eddd, dark: 0x3c2a20, stripe: 0, freq: 1, points: 1, pointC: 0x3a2a22, back: 0.25, backC: 0xc7ad8a, white: W(), under: 0xf8f0e2, eye: 0x6fb6ee, eye2: 0x2b63a8, nose: 0x33241f, ear: 0x6b4c42, tailTip: 0x2c1f19, tailBand: 0, darkTail: 1 },
  tinsel: { build: 'fluffy', base: 0x9b9a98, light: 0xc9c8c4, dark: 0x35353a, stripe: 1, freq: 0.95, white: W(0.8, 0.7, 0.4, 0.4, 0.6), under: 0xf5f3ee, eye: 0x9cc46a, eye2: 0x547f34, nose: 0xc98078, ear: 0xc09a90, legStripe: 0.8, tailBand: 1, tailTip: 0x2c2c31 },
};
