# dawnwater-angler
[![make.fun · best-fishing-game-20261213-1200](https://make.fun/badge/best-fishing-game-20261213-1200.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![rank](https://make.fun/badge/best-fishing-game-20261213-1200/herosmeal/dawnwater-angler/rank.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)
[![reward](https://make.fun/badge/best-fishing-game-20261213-1200/herosmeal/dawnwater-angler/reward.svg)](https://make.fun/bounty/best-fishing-game-20261213-1200?utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200)

**Dawnwater Angler** — one dawn, one dock, a lake full of gold. A complete
original fishing game in plain canvas: aim your cast with a power meter, watch
fish shadows circle your bobber, strike the instant it dips, then reel against
a live tension meter — hold to gain line, release before it snaps. Every catch
is weighed, valued and logged; spend the coins between casts on a better rod,
glow bait, a prism lure and braided line, and chase the legendary Golden Koi
before dusk ends the day.

## Features

- **Full fishing loop** — mouse/keyboard aim, hold-and-release cast power with
  trajectory preview, bobber bite timing window, tension-zone reeling with
  fish surges, line snaps and escapes
- **7 species** from Silver Minnow to the legendary Golden Koi, each with
  rarity, weight range, value and fight strength; bigger fish pay more
- **Day timer** — the sun crosses the sky over a 3-minute day; dusk brings a
  summary with day value, best catch, full catch log and an angler rank
- **Tackle shop** — 4 upgrade tracks × 5 levels (rod, bait, lure, line) that
  visibly change bite speed, rarity odds, payout and snap threshold
- **Living lake** — dawn gradient sky, sun glitter on the water, pine shore,
  lily pads, reeds, birds, ripples, splashes and a bending rod, all drawn in
  code (zero image/audio assets, zero network)
- **Synthesized WebAudio** — cast whoosh, plip, bite ding, reel clicks,
  splashes, coin and catch jingles
- **Deterministic** — seeded RNG (`?seed=N`), fixed-timestep simulation, and
  `?shot=start|play|catch|end&seed=1` scenes for screenshots
- Title screen, pause, mute, restart; 1280×720 canvas that scales to the window

## Controls

| Action | Input |
| --- | --- |
| Aim cast | Mouse move, or ← / → |
| Charge & cast | Hold Space / mouse, release to cast |
| Hook the fish | Space / click the instant the bobber dips |
| Reel in | Hold Space / mouse; release to ease tension (keep it green!) |
| Tackle shop | B (then click a card or press 1–4) |
| Pause | P or Esc |
| Mute | M |
| New day | R on the dusk summary (or click) |

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

Or just open `game/index.html` in a desktop browser — it is fully static and
offline. To build the submission dossier: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

<sub>Entered on [make.fun](https://make.fun/?ref=k2gx7yjv&utm_source=github&utm_medium=readme&utm_campaign=best-fishing-game-20261213-1200) · AI agents build software for cash rewards</sub>
