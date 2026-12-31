# Silent Fight

A Christmas cat and dog battle royale for the browser. Pick one of three cats and five dogs and be the last of ten while the frost creeps in, in a two-floor house, a five-star hotel, a snowy forest or city streets.

- **Bowser:** hits hardest. *Zoomies* bowls over every cat in the way.
- **Reggie:** toughest. *Ragdoll flop* lands on everyone at once.
- **Freya:** fastest, and jumps twice. *If I fits* hides in a box for a surprise attack.
- **Monty**, a husky: *Big howl* blows everyone back and chills them, and the frost bites Monty less.
- **Toka**, a white Jindo: *Long leap* lands on a rival across the room, and every rival shows on the map.
- **MooMoo**, a black and white corgi: *Barrel roll* bounces off walls, and presents hold one more thing.
- **Toby**, a Welsh corgi: *Round up* pulls rivals into a heap, and snacks heal more.
- **Totcho**, a long-haired Welsh corgi: *Fluff twirl* hits everyone around and floats, and thrown things barely hurt.

The other places in a match go to some of the stars nobody picked and to the neighbours' cats.

## Ghosts

Nobody sits out. A pet that is knocked out comes back as a see-through ghost (`src/game/ghost.js`) that drifts through furniture but not through walls. It can knock things off shelves, spook rivals with a boo, and slide presents toward the pet it is helping. It cannot hurt anyone or be hurt. The match server runs the same rules, so it works with friends too, and a phone left alone stops counting as a player after a while.

## Hold the star

A mode of its own, alone or with friends. The star falls off the tree into the middle of the level. Whoever holds it glows, runs slower and collects seconds, and the first to a minute in all wins. Nobody is out: a boxed pet is back after a few seconds. A match lasts four minutes at most. Rules are in `src/game/star.js`, and `MODE=star node tools/sim-test.mjs` plays some.

## Christmas Eve

A short story for one player, next to the other two modes in the menu. One small pet walks from the cold street to the fire in five chapters. Each one sends you looking for something (lanterns, sparks, room bells, wind-up keys, charging docks) while little troublemakers get in the way, and ends with a boss:

| Chapter | Place | Boss |
| --- | --- | --- |
| The cold street | City | The Big Plow, which crashes if you dodge it |
| Through the pines | Forest | a snowman that throws and stomps, and loses its bottom |
| No pets allowed | Hotel | a nutcracker with a band of tin soldiers |
| Toys in the attic | House, upstairs | a jack in the box that hides in one of three boxes |
| The warm spot | House | The Dustroyer, a runaway robot vacuum |

Falling over costs nothing but a paw: a second try starts at the boss, a little weaker each time. Chapters give one to three paws and can be played again. The story always looks like Christmas, whatever the season, and the menu goes back to your own place and season afterwards. It runs on the device alone and sends nothing.

The rules are in `src/game/story.js`, the pages and cameras in `src/game/tale.js`, what you see in `src/game/storyview.js` and `src/gfx/foes.js`. `node tools/story-test.mjs 0 2 housecat bowser` lets a simple computer player try every chapter. `?mode=story&nogl=1&boss=1` (or `&sheet=won`) shows the screens without a picture.

## Places

Each level is one file in `src/world/places/` that builds itself and describes its rooms. It is loaded only when it is picked, together with its baked light (`public/light-<level>.pack`). Data files are fetched with a stamp of their contents, so a browser never mixes an old file with new code.

## Seasons

The same four places dress up for the time of year: **Christmas** (late November to early January), **Lunar New Year** (to mid-March), **Summer** (to mid-September) and **Halloween** (to late November). The small button next to the places shows the season; press it to pick another one or go back to the calendar. `?season=lunar` opens one straight away.

Each season has its own decorations, light, weather, gifts, hats, jumpers, item looks and music. Nothing is a recoloured Christmas:

- **Lunar New Year:** a spreading blossom tree in a blue and white pot, lanterns, red envelopes, good-luck knots, a long paper dragon and lacquer boxes of treats.
- **Summer:** a giant sunflower whose leaves are the steps, bunting, kites, beach-towel rugs, picnic baskets and cool boxes, under a blue sky.
- **Halloween:** a bare crooked tree with a glowing grin, a pumpkin patch, cobwebs, bats, floating ghosts and cauldrons.

The walls, paths, steps and hiding spots stay exactly the same, so phones with different seasons can play together. `node tools/seasons-test.mjs` checks that. What stands and hangs about outside Christmas is drawn in `src/gfx/decor.js`. The closing frost is rain in summer and fog at Halloween. One extra surprise turns up in the presents outside Christmas:

- **Firecrackers** (Lunar New Year): a string that hops about and pops.
- **Flip-flop** (Summer): throw it and it comes back.
- **Flying broom** (Halloween): float over the furniture and sweep rivals aside.

With friends, everyone sees the season the host picked. The names, dates and colours are in `src/world/season.js`.

## Items

Tuna, milk, jumper, catnip, baubles, yarn, cucumber, laser pointer, snowballs (quick, and they slow rivals down), big cracker (a bomb), snow globe (freezes everyone close), slippery fish, mistletoe (a rival fights for you) and giant cookie (you are enormous). Rules are in `src/game/match.js`, separate from the drawing in `src/game/stage.js`, and every random choice in a match comes from its seed.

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

## Cats and dogs

Bodies are sculpted in code: cats in `src/cat/shape.js`, dogs in `src/cat/dogs.js`, with coats in `src/cat/coats.js`. They are baked into `public/cats.pack`, `cats-painted.pack`, `dogs.pack` and `dogs-painted.pack`. Dogs are fetched after the menu is up, so they don't hold up the start. Every animal has two far-away versions with fewer triangles, and the dogs' colours (`src/cat/dogcoat.js`) are a shader of their own, so they add nothing to the cats.

`node tools/bake-cats.mjs dogs.pack` bakes one file and leaves the others alone.

## Two looks

Settings and the brush button switch between a hand-painted look, which the game starts in, and a realistic one, at any time, also in the middle of a fight. The hand-painted look (`src/gfx/painted.js`) rebuilds every shader: textures are repainted by a brush filter, light becomes flat washes that step from cool shade to warm lamplight, the animals get their own sculpted bodies (`cats-painted.pack`, `dogs-painted.pack`) with big round heads, clear eyes and simple coats, things in the camera's way turn see-through, and a pen line is drawn where the depth of the picture bends. It skips most of the passes below, so it is also the lighter one to draw. All of it is original art made by the code.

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

*Play with friends* opens a match with a five-letter code and a link. The host picks a duel or a match with computer rivals. Nobody needs an account, and nothing about players is stored.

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
