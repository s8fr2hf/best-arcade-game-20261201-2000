# GLOWSTORM — a neon arcade shooter

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/s8fr2hf/best-arcade-game-20261201-2000/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/s8fr2hf/best-arcade-game-20261201-2000/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**GLOWSTORM** is an original neon arcade shooter: you fly a lone spark-ship at the
bottom of a glowing void while a tide of shapes — drifters, weavers, bulwarks,
splitters and, every fifth wave, a firing elite — pours down from the top. Your
guns fire on their own, so the game is about where you stand, not how fast you
click: line up, dodge, and chain the green shards the fallen leave behind. A hit
breaks your combo and costs a ship; three ships and the storm keeps your score.

## What it is

- **Waves that escalate in a readable way** (`game/src/world.js`): each wave deals
  a bigger deck of enemies, faster and denser, with new kinds joining at waves 2,
  3 and 4, and an elite that shoots back on every fifth wave. Clearing a wave
  pays a bonus and names the next one.
- **A scoring system that pays for risk** (`game/src/world.js`): kills pay a flat
  bounty, but the real score is in the shards — each one you grab raises a combo
  multiplier up to x8, and the shards drift toward you only when you fly close
  to the fight. Get hit and the combo is gone.
- **A surge lance with a real decision in it** (`game/src/world.js`): Space or
  click fires a piercing beam up the ship's column. It clears a lane and saves a
  run — but it takes 2.5 seconds to charge again, so spending it early stings.
- **Power-ups that change the run**: spread shot, rapid fire, a shield that eats
  one hit, and a rare extra ship, all dropped by the enemies you kill.
- **Feel and polish**: instant restarts (R), pause (P), mute (M), screen shake,
  particle bursts, floating score popups, hit-point bars on the tough enemies,
  and a best score remembered in the browser.
- **Synthesised sound, no files** (`game/src/audio.js`): laser blips, explosions,
  a shard ping that climbs in pitch with your combo, power-up arpeggios, a wave
  fanfare and a bass pulse under the action — all WebAudio.
- **Keyboard and mouse, both first-class** (`game/src/input.js`): arrows or WASD
  to fly, or glide the ship by pointer; Space or click for the surge.

## Controls

- **Arrows / WASD** — fly the spark-ship
- **Mouse** — glide the ship by pointer
- **Space / click** — surge lance (2.5 s cooldown)
- **Enter / click** — start from the title screen
- **R** — restart after game over
- **P** — pause
- **M** — mute

## How it is built

Plain static files under `game/` — no build step, no network request, no library.
`game/src/` splits the game into one job per file: `config.js` (tuning),
`random.js` (seeded RNG), `audio.js` (synth sound), `input.js` (keyboard and
mouse), `world.js` (rules, waves, collisions, scoring), `render.js` (canvas
drawing and the HUD), `shots.js` (deterministic screenshot scenes), `main.js`
(bootstrap and the game loop). `main.ts` at the root hands the game in with the
vendored `vendor/makefun-game.ts` library, exactly as the kit's starter does.

Play it locally with `node serve.ts`, then open http://localhost:8080.
