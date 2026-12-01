# Code ledger: MindPuck.Web

Every tracked source file and the ticket in this repo's tree that accounts for it (MAT-T484; method:
`mindattic-agent-standard/docs/build-up.md`). Regenerate with
`tickets ledger MindPuck.Web`. Rows marked `assigned`
are written by agents and kept on regeneration; a folder row (ending in `/`) covers every file under it.

**Accounted: 17 of 17 files (100%).** Unseated: 0. Unaccounted: 0.

## Assigned

| Path | Ticket | How | Note |
|---|---|---|---|
| `index.html` | MP-T22 | assigned | the shell's page: HUD, mode button, input menu; history credited steer mode MP-T6 |
| `src/core/bot.ts` | MP-T19 | assigned | the solver that proves levels (F1.1) drives each scheme (F1.2) (R1); history credited only MP-T6 |
| `src/core/level.ts` | MP-T19 | assigned | level shape (F1.1) with a par per scheme (F1.2) (R1); history credited only MP-T6 |
| `src/core/levelgen.ts` | MP-T19 | assigned | generation and solver verification (F1.1) in every scheme (F1.2) (R1); history credited only MP-T6 |
| `src/core/physics.ts` | MP-T19 | assigned | collisions and drag (F1.1) and the three gaze force laws (F1.2): lowest ticket covering both (R1); history credited only MP-T7 |
| `src/game/renderer.ts` | MP-T19 | assigned | the three.js table (F1.1) and the per-scheme gaze marker (F1.2) (R1); history credited only MP-T7 |
| `src/main.ts` | MP-T22 | assigned | the shell joining F1.1 and F1.2 with the gaze sources; history credited only the steer fix MP-T7 (R12, R13) |
| `src/style.css` | MP-T22 | assigned | the shell's styles (HUD, menu, mode label); history credited steer mode MP-T6 |
| `test/core.test.ts` | MP-T19 | assigned | tests for both features' core (R1); history credited only MP-T7 |
| `tools/levels.mjs` | MP-T2 | assigned | S1.1.1's acceptance tool (`npm run levels`); it only prints each scheme's par; history credited MP-T6 |

## Every file

| Path | Status | Ticket | From | Other tickets in its history |
|---|---|---|---|---|
| `index.html` | accounted | MP-T22 | assigned |  |
| `src/core/bot.ts` | accounted | MP-T19 | assigned |  |
| `src/core/geometry.ts` | accounted | MP-T2 | history | MP-T2 |
| `src/core/index.ts` | accounted | MP-T2 | history | MP-T2 |
| `src/core/level.ts` | accounted | MP-T19 | assigned |  |
| `src/core/levelgen.ts` | accounted | MP-T19 | assigned |  |
| `src/core/navgrid.ts` | accounted | MP-T2 | history | MP-T2 |
| `src/core/physics.ts` | accounted | MP-T19 | assigned |  |
| `src/core/rng.ts` | accounted | MP-T2 | history | MP-T2 |
| `src/game/audio.ts` | accounted | MP-T2 | history | MP-T2 |
| `src/game/renderer.ts` | accounted | MP-T19 | assigned |  |
| `src/main.ts` | accounted | MP-T22 | assigned |  |
| `src/style.css` | accounted | MP-T22 | assigned |  |
| `test/core.test.ts` | accounted | MP-T19 | assigned |  |
| `tools/levels.mjs` | accounted | MP-T2 | assigned |  |
| `tools/smoke-camera.mjs` | accounted | MP-T14 | history | MP-T14 |
| `vite.config.ts` | accounted | MP-T2 | history | MP-T2 |
