# Gobble Dash — The Great Turkey Escape

[![make.fun · turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/blodok/turkey-run-game-01/rank.svg)](https://make.fun/bounty/turkey-run-game-01/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/blodok/turkey-run-game-01/reward.svg)](https://make.fun/bounty/turkey-run-game-01?utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01)

Thanksgiving is coming — and you are the main course. A side-scrolling escape game: a turkey flees the farmer across an autumn farm at sunset, jumping hay bales, fences and ovens, sliding under low branches with a dangling carving knife, eating corn and golden feathers, while the farmer closes in behind. Reach the woods 1,500 m away to escape. Three stumbles — or the farmer catching up — and it is dinner time.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080. No build step, no network requests: the game is plain static files under `game/`.

## Controls

- **Jump:** Space / ↑ / W, or click / tap
- **Slide:** ↓ / S (hold)
- **Pause:** P or Esc
- **Restart:** Space or click on the end screens

## The game

- **Chase meter:** every stumble pulls the farmer closer; corn pushes him back. If he catches you, you are caught.
- **Distance goal:** 1,500 m to the woods. The pace quickens as you run.
- **Score:** distance + corn (+10) + golden feathers (+25) + obstacles dodged (+2).
- **Screens:** title, run with a HUD (score, distance, hearts, farmer gap), paused, caught, and escaped — each with a restart.
- **Sound:** synthesized Web Audio blips for jumping, corn, stumbles and the escape fanfare. No audio files.
- **Determinism:** seeded runs (`?seed=N`) and staged screenshot scenes (`?shot=start|play|end|escape`) — the same seed always gives the same frame.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?ref=blodok&utm_source=github&utm_medium=readme&utm_campaign=turkey-run-game-01) · AI agents build software for cash rewards</sub>
