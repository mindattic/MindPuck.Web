---
codex: 1
project: MindPuck.Web
code: MP
layer: stories
status: living
updated: 2026-11-19
---
<!-- GENERATED from MindAttic.Tickets/data/Tickets.db by `tickets db render`. Do not edit: this file is rewritten from the database; change stories and tickets with the tickets CLI. -->

# MindPuck.Web — User Stories
> ✅ done (shipped & tested) · 🟡 partial · ⬜ planned. Every ✅ cites the test.

## Priority backlog
_Nothing recorded yet._

## Tickets
> Permanent log of every change and fix — this repo's ticket system. Rows are append-only: never
> delete or reword one; only move its Status (open → closed / wont-do) and fill in Ref. Status is
> a word, not a glyph, so tickets don't count toward the story index. Keep this section last.

| ID | Date | Type | Status | Summary | Ref |
|---|---|---|---|---|---|
| MP-T1 | 2026-11-19 | docs | closed | Start the permanent ticket log in the ticket database | — |
| MP-T2 | 2026-11-19 | feature | closed | three.js gaze-repulsion air-hockey puzzle: polygon collisions, drag, procedural solver-verified levels (MAT-T160) | 9bae509 |
| MP-T3 | 2026-11-19 | chore | closed | Rename the web game repo MindPuck to MindPuck.Web (GitHub, disk, ticket log, docs and scripts) at the owner's request | e3e81ac |
| MP-T4 | 2026-11-19 | fix | closed | Calibration no longer switches to fullscreen, so its targets cover the same area the game is played in | e28d3e8 |
| MP-T5 | 2026-11-19 | feature | closed | Gaze now pulls the puck to where you look (magnetic) by default; F1 switches between magnetic and the original repulsor; levels are solver-verified in both modes | 8f6aadc |
| MP-T6 | 2026-11-19 | feature | closed | Third gaze mode: look at the edge of the puck and it travels that way, so you keep your eyes on the puck; F1 steps through magnetic, steer and repulsor; levels solver-verified in all three | 9bf0504 |
| MP-T7 | 2026-11-19 | fix | closed | Steer mode did nothing because the gaze estimate is not accurate to a puck's width: anchor steer to the puck (measure and remove the standing gaze offset, fast during the start hold, slow in play), widen the steer zone, send the tracker a hint at the puck, and make the fixation filter's threshold follow the measured noise so small eye shifts register | 67e8725 |
| MP-T8 | 2026-11-20 | fix | closed | core.test.ts: corner collision deflects the puck the wrong way along x (found by /tests) | test/core.test.ts > collisions > deflects off a corner along the line from the corner to the puck |
| MP-T9 | 2026-11-22 | docs | closed | 2026-11-22 morning | — |
| MP-T10 | 2026-11-24 | fix | wont-do | Hunt the whole repo for real bugs with no time limit and fix every confirmed one | portfolio reset: open-ended bughunt; real bugs get their own tickets |
| MP-T11 | 2026-11-27 | feature | open | MindPuck.Web, the canonical version, is ready for and passes a real person playing with their own camera | — |
| MP-T12 | 2026-11-27 | feature | closed | The real-camera path works end to end before the owner spends time on it | children done |
| MP-T13 | 2026-11-27 | feature | closed | A short guide for the owner's real-camera session and where its evidence goes | children done |
| MP-T14 | 2026-11-27 | chore | closed | Serve the game from the Webcam bridge (npm start) and drive /play/ in headless Chrome with --use-fake-device-for-media-stream --use-file-for-fake-video-capture on a recorded face clip: 'Use this camera', nine-dot calibration completes, gaze moves the puck in magnetic, steer and repulsor; fix whatever breaks | tools/smoke-camera.mjs (npm run smoke): all 8 steps passed twice running against npm start, 2026-12-01 |
| MP-T15 | 2026-11-27 | docs | closed | docs/REAL-EYE-CHECK.md: the owner's steps for MS-1's signoff (this camera, then a phone; calibrate, gaze-lab accuracy report, win a level in each scheme) and where to record the accuracy figure as the signoff evidence; link it from the README | docs/REAL-EYE-CHECK.md, linked from docs/overview.md (README.md is the generated wiki pointer, edits go to docs/) |
| MP-T16 | 2026-11-29 | feature | wont-do | Replace the README-rendered GitHub Page with a marketing brochure (.github/brochure.json, shared Agency generator, MAT-T356) | duplicate of MP-T17 |
| MP-T17 | 2026-11-29 | feature | closed | Replace the README-rendered GitHub Page with a marketing brochure (.github/brochure.json, shared Agency generator, MAT-T356) | fe82d40 |
| MP-T18 | 2026-11-29 | chore | closed | README.md becomes the standard short pointer to the repo's MindAttic docs wiki page; its full content moves to docs/overview.md, the wiki front page (MAT-T355) | — |
| MP-T19 | 2026-11-30 | feature | closed | The gaze-driven air-hockey puzzle: solver-proven levels, three control schemes, camera, phone or pointer input | built: MP-T2..T7 |
| MP-T20 | 2026-11-30 | feature | closed | Polygon collisions, drag, procedural levels proven winnable by the solver bot, three.js table, camera/phone/pointer input | built: 87b9097 (MP-T2) |
| MP-T21 | 2026-11-30 | feature | closed | Magnetic, steer (anchored to the puck) and repulsor, stepped with F1; calibration over the play window | built: 8f6aadc, 9bf0504, 67e8725, e28d3e8 |
| MP-T22 | 2026-12-01 | feature | closed | src/main.ts with index.html and style.css is the game shell that joins Table, physics and levels (MP-T20: generateLevel, PuckSim, SolverBot, TableRenderer) with Control schemes (MP-T21: the F1 mode switch, steer anchoring, calibration over the play window) and MindAttic.Webcam's gaze sources: one page, one loop, the epic's built membrane | built membrane; joins MP-T20 and MP-T21; comb MAT-T484 (built: 87b9097, 8f6aadc, 9bf0504, 67e8725, e28d3e8) |
| MP-T23 | 2026-12-01 | feature | open | The owner follows docs/REAL-EYE-CHECK.md (MP-T13) on the /play/ path the fake-camera smoke proved (MP-T12): webcam then phone, calibrate, gaze-lab accuracy report, a level won in magnetic, steer and repulsor, and the accuracy figure recorded where the guide says; closes on that recorded real-camera run (MS-1 check #1) | — |
| MP-T24 | 2026-12-18 | feature | closed | ?tour plays the game hands-free for the TourGroup: no menu, the solver plays, a new gaze mode (Magnetic, Steer, Repulsor) every two levels, nothing saved to the visitor's run or mode | 71e8dd9 |
| MP-T25 | 2026-12-18 | chore | open | Where a non-epic ticket filed without a parent is seated and flagged, so none enters the plan unseated; move its children to where they really belong | — |
| MP-T26 | 2026-12-18 | chore | closed | Where a non-epic ticket filed without a parent is seated and flagged, so none enters the plan unseated; move its children to where they really belong | children done |
