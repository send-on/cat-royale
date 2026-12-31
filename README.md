# Silent Fight

A Christmas cat battle royale for the browser. Pick Bowser, Reggie or Freya and be the last of ten cats while the frost creeps in, in a two-floor house, a five-star hotel, a snowy forest or city streets.

- **Bowser:** hits hardest. *Zoomies* bowls over every cat in the way.
- **Reggie:** toughest. *Ragdoll flop* lands on everyone at once.
- **Freya:** fastest, and jumps twice. *If I fits* hides in a box for a surprise attack.

## Places

Each level is one file in `src/world/places/` that builds itself and describes its rooms. It is loaded only when it is picked, together with its baked light (`public/light-<level>.pack`). Data files are fetched with a stamp of their contents, so a browser never mixes an old file with new code.

## Items

Tuna, milk, jumper, catnip, baubles, yarn, cucumber, laser pointer, snowballs (quick, and they slow cats down), big cracker (a bomb), snow globe (freezes everyone close), slippery fish, mistletoe (a rival fights for you) and giant cookie (you are enormous). Rules are in `src/game/match.js`, separate from the drawing in `src/game/stage.js`, and every random choice in a match comes from its seed.

## Controls

| | Computer | Phone |
|---|---|---|
| Run | W A S D | drag on the left |
| Look | mouse or left and right arrows | drag on the right |
| Swipe, hold to pounce | click or J | paw button |
| Jump | Space | jump button |
| Special move | E | gold button |
| Use item | Q or right click | item button |

Gamepads work too. Picture quality adjusts itself and can be set in Settings, or with `?q=performance`, `high` or `ultra`. Settings can also show the frame rate.

## Two looks

Settings and the brush button switch between a hand-painted look, which the game starts in, and a realistic one, at any time, also in the middle of a fight. The hand-painted look (`src/gfx/painted.js`) rebuilds every shader: textures are repainted by a brush filter, light becomes flat washes that step from cool shade to warm lamplight, the cats get their own sculpted bodies (`cats-painted.pack`) with big round heads, clear eyes and simple coats, things in the camera's way turn see-through, and a pen line is drawn where the depth of the picture bends. It skips most of the passes below, so it is also the lighter one to draw. All of it is original art made by the code.

## Graphics

Every number that changes with quality is in `src/gfx/GraphicsSettings.js`. Any single one can be overridden in the address, for example `?q=high&ssr=0`.

| | Performance | High | Ultra |
|---|---|---|---|
| Shadow map | 1024 | 2048 | 4096 |
| Contact shade samples | 5 | 9 | 16 |
| Floor reflections (screen space) | room probes only | 18 steps | 34 steps |
| Haze and light shafts (raymarched) | 7 steps, a third of the resolution | 16 steps, half | 30 steps, half |
| Background blur | off | 16 taps | 30 taps |
| Fur layers | 7 | 14 | 22 |

Order of a frame: scene in HDR, contact shade, reflections, haze, exposure meter, bloom, background blur, ACES, grade, vignette, colour fringing and grain (`src/gfx/pipeline.js`). If the frame rate stays low, `Governor` lowers resolution first and then drops one pass at a time. If a chip draws a black picture, the game falls back to simpler ways of drawing on its own.

## Play with friends

*Play with friends* opens a match with a five-letter code and a link. The host picks a duel or a match with computer cats. Nobody needs an account, and nothing about players is stored.

The match itself runs on a small server, one room per match, on Cloudflare (`server/`, `wrangler.jsonc`). It plays the same `src/game/match.js` as solo play, so rules only live in one place. Phones send button presses and get back small updates (`src/net/`).

- Solo play never touches the server and works without it.
- **Every push to `main` puts both halves live:** Vercel builds the game and Cloudflare builds the server. They only play together when `server/version.mjs` gives the same code for both, which it works out from the files that decide the rules and the places. If one half is a minute behind, the game asks the player to reload.
- The host picks the level in the lobby and every phone fetches it there. `server/bake.mjs` turns all four levels into plain boxes and spots for the server.
- New lists, items and fields on the match object are copied to phones by themselves (`src/net/wire.js`). Keep `src/game/{match,fighter,brain,nav,roster}.js` and the place builders free of drawing and page code, because the server runs them.
- `node tools/online-test.mjs 2 4 90 40 party 1` plays two matches with four people, 90 ms of lag, 40 ms of jitter and drop-outs. `PLACE=forest` in front picks the level.
- The free Cloudflare plan covers about 55 player-hours a day, for example four friends for 13 hours. Past that, online play stops until 00:00 UTC and nothing is charged.
- `server/room.js` knows nothing about cats and can run rooms for another game.

## Run it

```
npm install
npm run dev
```

`npm run bake` rebuilds the cat meshes and the baked light after the shapes or a level change. `npm test` plays whole matches with computer-controlled cats; `PLACE=forest npm test` picks the level.

## Credits

Every model, texture, sound and tune arrangement is generated by the code in this repository. The carols are traditional and *Dance of the Sugar Plum Fairy* is by Tchaikovsky, all in the public domain. Built with [three.js](https://threejs.org) (MIT). Fonts: [Cherry Bomb One](https://fonts.google.com/specimen/Cherry+Bomb+One) and [Figtree](https://fonts.google.com/specimen/Figtree) (SIL Open Font License).
