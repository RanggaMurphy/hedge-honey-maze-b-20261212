# Hedge & Honey — a sunny garden maze

[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/RanggaMurphy/hedge-honey-maze-b-20261212/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/RanggaMurphy/hedge-honey-maze-b-20261212/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

Six bright topiary gardens, one little fox, and gardeners who do not
appreciate foxes among the roses. Hedge & Honey is a complete maze game
built for the make.fun bounty
<https://make.fun/bounty/best-maze-game-20261212-1200>: every garden hides
a golden key in a far dead end, and only with the key does the fountain
gate — the marked way out — open.

## How it plays

- **Six gardens** (Rose, Citrus, Lavender, Bamboo, Berry, Royal) grow from
  a 19x13 maze with one gardener to a 29x19 maze with three, each with its
  own palette, seeded layout and par time.
- **Gardeners hunt by shortest path** (breadth-first search through the
  hedges). Being caught costs a heart and five seconds; three catches end
  the run. A red "!" warns when one is close.
- **Sun coins** score 100 each; **sunflowers** freeze every gardener for
  six seconds; a **hint** (150 points) draws a dotted trail to the key or
  the gate. Loops knocked through the hedges reward learning the garden.
- **The garden map fills in as you explore**, marking fox, gardeners, key
  and the star-marked exit, beside a live timer, step counter, score,
  coin count, key state and hearts.
- **Controls:** WASD or arrow keys, or click / tap any path and the fox
  trots there by the shortest open route. H hint, P pause, R restart,
  M sound. Best times are kept per garden; escapes earn one to three stars.
- **Sound** is procedural WebAudio — birdsong, coin chimes, a key arpeggio
  and a gate fanfare — with no audio files and no network requests.

## Run it

```sh
node serve.ts        # then open http://localhost:8080
```

The game is plain static files under `game/` (vanilla JavaScript and
Canvas, no library, no build step) and plays offline in desktop Chrome.
`main.ts` hands the entry in: it copies `game/` and `screenshots/` to the
output directory and writes `dossier.json` with the vendored make.fun
library in `vendor/makefun-game.ts`.

## Layout

- `game/src/config.js` — the six gardens and their palettes
- `game/src/maze.js` — maze growing, breadth-first routes, pickup scatter
- `game/src/world.js` — fox, gardener AI, key, coins, scoring, win/lose
- `game/src/render.js` — the topiary diorama, HUD card and garden map
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/audio.js` — procedural WebAudio sounds
- `game/src/shots.js` — deterministic screenshot staging scenes
- `game/src/main.js` — screens, game loop and best times

Licensed under 0BSD; see `LICENSE`.
