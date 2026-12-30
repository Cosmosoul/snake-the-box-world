# Snack the Box — Continuous World

**Play:** https://cosmosoul.github.io/snake-the-box-world/

This is a structural rebuild of the world edition. It uses the original Snack the Box Canvas artwork, CRT presentation, grid movement and Web Audio foundations.

There is a single persistent tile space: 2,339 connected floor cells, 29 physical chokepoint gates and branching routes with return paths. There are no numbered levels, room entrances, pocket instances or level completion flags. Boxes and snake segments remain where they were moved. Circuit gates read the live state of matching physical targets; exact-length gates, fragile floors, growth, body cutting, paint, bombs and portal pairs interact across the world. The discovered-world map never teleports the player.

## Controls

- WASD or arrow keys — move
- Z, R or Space — undo
- M — discovered-world map
- Esc — pause, volume settings and confirmed world reset

Touch controls are available on small screens. Progress and undo history are automatically saved in localStorage, independently from the previous level-based edition.

## Implementation

No build step or dependencies; serve the repository root using any static HTTP server.

- `art.js`: adapted original Canvas drawing routines
- `audio.js`: original procedural Web Audio foundation
- `world-data.js`: global authored geometry, targets, objects and circuits
- `engine.js`: deterministic movement, physical rules and inverse-delta undo
- `world.js`: camera, renderer, inputs, explored map and persistence
- `world.css`: responsive original-style interface

## Verification

```sh
node tests/test_continuous.cjs
node tests/test_topology.cjs
```

The second test verifies every floor tile belongs to a single connected component, validates the physical gate chokepoints, exercises the growth/fragile-floor branch and checks persistent undo. The first test walks a complete solution through the continuous world (569 moves). Its generated route is a spoiler and lives only in the test directory.

Desktop and mobile interface states were screenshot-tested in Chromium. A full browser traversal and save/reload/undo regression passed. Human first-play length, difficulty pacing and commercial readiness have not yet been validated.
