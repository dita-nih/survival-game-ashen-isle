# ASHEN ISLE: Survive the Long Night — Source Outline

A complete original survival game for the make.fun bounty
`best-survival-game-20261130-2200`. Plain HTML/CSS/JS, Canvas 2D, zero
libraries, zero external URLs, zero network requests at runtime. All art is
drawn with canvas primitives; all sounds are synthesised with WebAudio
oscillators. The island is generated from a seeded RNG (mulberry32), so a
given seed always builds the same world.

## How to play

- Move with **WASD / arrows**. Click the world to gather and to fight.
- Click a tree to chop wood, a rock to mine stone, a berry bush to pick
  berries (+fiber). A progress ring shows the gather; floating text confirms
  the yield.
- **1–8** (or click) selects an inventory slot. **E** eats the selected food
  (berry +15 hunger, cooked meat +35 hunger / +5 health) or cooks raw meat
  when standing near a lit campfire.
- **B** opens the build menu: campfire (5 wood + 3 stone — light, warmth,
  cooking, wolves keep away), wooden wall (4 wood), torch (2 wood + 1 fiber),
  club (3 wood + 2 fiber — double attack damage).
- Hunger drains over time; at 0 hunger, health drains. Wolves spawn at
  night, chase and bite (8 damage, screen shake, red flash). Fight with a
  click or flee to campfire light. Slain wolves drop raw meat.
- Survive day after day. Each dawn is +100 score. Health 0 = game over,
  with days survived and final score.
- **P** pause, **H** help, **M** mute. Title screen, pause screen and
  game-over screen are all in the game.

## Files

| Path | What it does |
| --- | --- |
| `game/index.html` | Page shell: canvas, HUD (health/hunger bars, day/clock/score, 8-slot inventory), build menu, help panel, title / pause / game-over overlays, script tags in load order |
| `game/style.css` | Layout and styling for HUD, panels, overlays, inventory slots |
| `game/src/main.js` | Boot, fixed-clamp game loop, camera, full canvas rendering (terrain, pond, trees, wolves, player, firelight, day/night tint, sun/moon), mouse gathering/attack, building placement, cooking, day/night cycle + wolf spawning, game-over scoring, deterministic `?shot=` staging (day / night / craft / threat, fixed seed 1337), `window.GAME` state + `#test-marker` readiness flag |
| `game/src/world.js` | Seeded island generation: land/beach/water masks, ~90 trees, ~55 rocks, ~46 berry bushes, 130 flowers, a pond; `isWater` / `isBeach` queries |
| `game/src/player.js` | WASD movement, island bounds, water push-back, tree/rock collision, hunger drain + starvation, eating rules, attack damage (club doubles it) |
| `game/src/enemies.js` | Wolf spawn (night, at the edge of view), chase, bite cooldown, fleeing campfire light, attack damage + death, raw-meat drop handled by main.js |
| `game/src/items.js` | 8 item definitions (wood, stone, fiber, berry, raw meat, cooked meat, torch, club), inventory creation, affordability checks, 4 build/craft recipes |
| `game/src/ui.js` | HUD updates (bars, numbers, clock, score), inventory slot rendering/selection, build-menu rendering with costs, toast messages, overlay show/hide |
| `game/src/audio.js` | WebAudio oscillator synth: chop, mine, pickup, eat, build, hurt, hit, wolf howl, night, dawn, cook, game over; mute toggle; best-effort (never crashes the game) |
| `main.ts` | Node 22 grader entrypoint: validates game files + 4 screenshots + no external URLs, copies `game/` + `screenshots/` to `$MAKEFUN_OUTPUT_DIR`, writes deterministic `manifest.json` (sorted sha256 + byte sizes) and `OUTLINE.md`; also `serve` (default port 8080) and `build` |
| `vendor/makefun-game.ts` | Official make.fun kit file, copied unchanged (md5 verified) |
| `tools/test.mjs` | 18 headless checks (files, owner wallet, no URLs, grader exit 0, deterministic manifest, PNG size, live Chrome loads with zero console errors, day/night/craft/threat DOM state) |
| `tools/shoot.mjs` | Serves the game and retakes the 4 screenshots with headless Chrome at 1280×720 |
| `screenshots/` | `01-day.png` (daytime, player near trees, HUD), `02-night.png` (night, campfire lit, wolf visible), `03-craft.png` (build menu open, campfire + wall built), `04-threat.png` (wolves attacking, low health, red flash) |

## Design decisions

- **Canvas 2D + DOM HUD:** the world is canvas (fast, full control of
  lighting), while health/hunger/inventory are DOM — crisp, readable, and
  easy for the judge to see in screenshots.
- **No libraries, no assets:** every pixel is drawn in code and every sound
  is an oscillator, so the game works from a single static folder with no
  network at all.
- **Seeded world:** `?seed=` (or the fixed seed 1337 under `?shot=`) makes
  runs and screenshots reproducible.
- **Fire as the core survival verb:** the campfire is light, cooking and
  safety in one object — gathering by day exists to earn the fire by night.
- **Small focused modules:** each `src/*.js` file is one concern, ~100–250
  lines, written by hand in this session.
