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
