[![make.fun · best-point-and-click-game-20261206-2000](https://make.fun/badge/best-point-and-click-game-20261206-2000.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![rank](https://make.fun/badge/best-point-and-click-game-20261206-2000/johnnguyen-90/point-and-click-m4/rank.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)
[![reward](https://make.fun/badge/best-point-and-click-game-20261206-2000/johnnguyen-90/point-and-click-m4/reward.svg)](https://make.fun/bounty/best-point-and-click-game-20261206-2000?utm_source=github&utm_medium=readme&utm_campaign=best-point-and-click-game-20261206-2000)

# The Last Light — a point-and-click tale

Bram the lighthouse keeper has one night left before retirement. The great
lamp is dark, and the ship *Meridian* is making for the reef. Light the lamp
before she reaches the rocks — in twelve moves or fewer.

## How to play

Click a hotspot and Bram walks over and uses it. The cursor names what
answers back. The puzzle is solved from the story, in this order: read the
logbook, take the oil can, oil the lamp, wake Miri the cat (twice — she
sleeps on the brass key, and she remembers the fish you owe her), unlock the
drawer, strike the flint on the oiled lamp. Every action ticks the ship one
step closer to the reef, so random clicking loses her.

- **Hotspots:** the great lamp, the logbook, the oil can, the desk drawer,
  Miri the cat, the sea window.
- **Inventory:** two slots — Oil can, Brass key.
- **Win:** the lamp burns, the beam finds the ship, the *Meridian* turns.
- **Lose:** twelve moves pass with the lamp dark, and the ship strikes the
  reef. Click to try again.

## Play it

```sh
node serve.ts        # then open http://localhost:8080
```

No build step, no network: `game/` is plain static files. `?shot=start|play|end&seed=1`
stages the three screenshots; `?seed=N` fixes the stars and the sea.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to `/output` and writes
`/output/dossier.json` with the vendored make.fun library, then runs its own
`verifyDossier()` gate: the dossier must name exactly the screenshots in
`shots.json`, each within its byte cap, and fit its own cap.

## Layout

- `game/index.html` — the page and its canvas.
- `game/assets/` — two gouache paintings (the lamp room, the dusk
  seascape) that the renderer lays its interactive scene over; binary
  assets, outside the source byte cap.
- `game/src/config.js` — every number, colour, hotspot and line of dialogue.
- `game/src/random.js` — the seeded generator (stars, sea, flicker).
- `game/src/world.js` — state, rules and the puzzle chain (no DOM, so Node
  can play the whole game headless).
- `game/src/input.js` — mouse, keyboard and the cursor that talks back.
- `game/src/render.js` — the one painted scene, drawn fresh every frame.
- `game/src/shots.js` — the `?shot=` staging: scripted play-throughs.
- `game/src/main.js` — boot and the one loop.
- `main.ts` — the hand-in program, with its `verifyDossier()` post-build gate.
