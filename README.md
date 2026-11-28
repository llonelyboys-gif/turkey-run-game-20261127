# Turkey Run — Escape Thanksgiving Dinner

[![Turkey Run Game](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Rank](https://make.fun/badge/turkey-run-game-01/llonelyboys-gif/turkey-run-game-20261127/rank.svg)](https://make.fun/bounty/turkey-run-game-01)
[![Reward](https://make.fun/badge/turkey-run-game-01/llonelyboys-gif/turkey-run-game-20261127/reward.svg)](https://make.fun/bounty/turkey-run-game-01)

A complete 2D turkey escape game built for the [make.fun](https://make.fun/bounty/turkey-run-game-01) bounty: you are the turkey, and Thanksgiving dinner is coming for you. Outrun the farmer, dodge the oven and the carving knife, grab corn and feathers, and escape the farm — or end up on the table.

## How to play

- **Move:** Arrow keys / A-D (and mouse/touch) to run left and right, jump with Space / Up / W.
- **Goal:** survive the chase, collect corn for points, and reach the escape gate before the farmer catches you.
- **Hazards:** the farmer chasing from behind, the glowing oven, falling carving knives, and traps on the farm floor.
- **HUD:** score, distance run, lives, and best score.
- **Screens:** title screen, live run with HUD, paused, and an end screen — CAUGHT or ESCAPED — with restart (R / Space / click).

## What is inside

- `game/` — the playable game as plain static files (`index.html` + ES modules, no build step, no network request, works offline in desktop Chrome).
- `screenshots/` — 4 real renders of the game's own code: title screen, mid-run, near-escape chase, and the end screen.
- `main.ts` — Node 22 program (standard library only) that copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json` with the vendored make.fun library.
- `vendor/makefun-game.ts` — the kit's library, unchanged.

## Run it locally

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Then open http://localhost:8080 in desktop Chrome. No build step, no install.

## Verify the handoff

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`out/` then holds `game/`, `screenshots/`, and `dossier.json` — the exact shape the grader reads.
