# Snake the Box · Worldfold

A continuous, non-linear puzzle world built from the original **Snake the Box** implementation. It uses the original grid movement, body/box rules, Canvas materials, WebGL CRT filter and Web Audio foundation.

**Play:** https://cosmosoul.github.io/snake-the-box-world/

The overworld connects 23 rooms across six physical circuits and a final central fold. It contains 55 revisitable puzzle spaces (45 original interiors integrated into the world, 10 newly authored folds), plus 14 two-way shortcuts. The world itself is a puzzle: bodies cross room seams, portal pairs share logical positions, and the atlas box physically changes a distant portal endpoint. No numbered stages, skill tree, or written solution prompts are used in play.

## Controls

- WASD or arrow keys: movement
- Z / R / Space: undo
- E: restore the current space
- Q: return to the current anchor
- M: discovered-world map
- Esc: pause and sound settings

Progress is automatically saved in localStorage. Sound is generated in Web Audio, using original region-dependent harmonies and a continuous musical clock. No external music or asset service is required.

## Development

Serve the repository root with any static server, or open `index.html` locally. No build step and no dependencies are needed.

The original game engine remains in `index.html`, original room geometry in `levels.js`, the new connected map and authored interiors in `world-data.js`, and world streaming, persistence, circuit logic and sound in `world.js`. Styles are in `world.css`.

Automated checks execute the actual game mechanics in a deterministic JavaScript environment:

```sh
node tests/test_routes.cjs
node tests/test_surface.cjs
```

These checks cover the 10 new fold solutions, surface relay interactions, persistence, mounting all 55 folds and undo. Full-length human playtesting and visual/browser regression testing remain recommended before a final commercial release.
