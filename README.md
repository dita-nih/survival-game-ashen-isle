[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/dita-nih/survival-game-ashen-isle/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/dita-nih/survival-game-ashen-isle/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

# ASHEN ISLE — Survive the Long Night

**Shipwrecked on a wild island. Gather by day. Build a fire. When the sun dies, the wolves come.**

A complete original survival game that runs in a desktop browser from static
files — no downloads, no network, no libraries. Everything (art, sound,
world) is generated in code: canvas-drawn scenery, WebAudio-synthesised
effects, and a seeded procedural island so runs are reproducible.

## Run it

Requires **Node.js 22+** (Node 24 also works) and a desktop browser such as Chrome.

```bash
node main.ts serve
# open http://localhost:8080
```

Or open `game/index.html` directly. No install step: the game is plain
static files under `game/`.

## Build the entry

```bash
MAKEFUN_OUTPUT_DIR=out node main.ts
```

This validates the entry, copies `game/` and `screenshots/` into `out/`, and
writes a deterministic `manifest.json` plus `OUTLINE.md`.

## Controls

| Input | Action |
| --- | --- |
| **W A S D / Arrows** | Move |
| **Mouse click** | Chop trees, mine rocks, pick berries, attack wolves |
| **1–8** | Select inventory slot (click a slot works too) |
| **E** | Eat selected food, or cook raw meat at a campfire |
| **B** | Build / craft menu |
| **P** | Pause |
| **H** | Help |
| **M** | Mute |

## Goal, world and failure

- **Goal:** survive as many days as you can. Each dawn adds 100 score;
  campfires, walls and gathered goods add more.
- **Day:** gather wood, stone, fiber and berries. Craft a campfire (5 wood +
  3 stone) for light and cooking, walls for shelter, a torch and a club.
- **Night:** wolves spawn in the dark, chase you and bite. They keep their
  distance from campfire light. Slain wolves drop raw meat — cook it at a
  fire (E nearby) for a big meal.
- **Hunger** drains constantly; eating berries (+15) or cooked meat (+35
  hunger, +5 health) restores it. Starving drains health.
- **Lose:** health reaches 0. The game-over screen shows days survived and
  your score.

The world is a seeded island (trees, rocks, berry bushes, a pond, sand
beach, wildflowers) with a full day/night cycle: sun arc by day, moon and
darkness by night, firelight and torchlight cutting through the dark.

## Files

| Path | Role |
| --- | --- |
| `game/index.html` | Page, HUD, title / pause / game-over screens |
| `game/style.css` | All styling |
| `game/src/main.js` | Bootstrap, game loop, rendering, input, gathering, building, `?shot=` staging |
| `game/src/world.js` | Seeded island generation (trees, rocks, bushes, pond) |
| `game/src/player.js` | Movement, collision, health / hunger, eating, attack |
| `game/src/enemies.js` | Wolf spawning, chasing, biting, fear of fire |
| `game/src/items.js` | Inventory, item definitions, build recipes |
| `game/src/ui.js` | HUD bars, inventory slots, build menu, messages |
| `game/src/audio.js` | WebAudio synth sound effects |
| `main.ts` | Node 22 grader entrypoint, static server, deterministic manifest |
| `vendor/makefun-game.ts` | Official make.fun kit file, copied unchanged |
| `tools/test.mjs` | Headless checks (files, manifest, screenshots, live load) |
| `tools/shoot.mjs` | Retakes the four 1280×720 screenshots |
| `screenshots/` | Four real renders: day, night, crafting, wolf threat |
| `OUTLINE.md` | Outline of the game and source |

## Verify

```bash
node tools/shoot.mjs   # retakes screenshots/
node tools/test.mjs     # runs all checks (must pass 18/18)
MAKEFUN_OUTPUT_DIR=/tmp/survival-out node main.ts
```
