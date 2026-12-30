# Snack the Box — Rooms

[Play on GitHub Pages](https://cosmosoul.github.io/snake-the-box-world/)

Each of the 21 rooms fits inside seven by seven tiles including masonry. The camera holds on the current room until the head crosses an edge arrow. Neighbours share physical coordinates. Pushing a box over a threshold moves the same object into the next room, and the tail may span a seam. The two flanks can be explored in either order. The map shows visited rooms only.

Move with arrow keys or WASD. Z or Space undoes a move, including a room crossing. R rewinds to the last entry into the current room. M opens the map. Escape opens settings and reset. A new save slot preserves the old edition separately.

## Design notes (spoilers)

The first box stops against stone. The second needs a change of pushing side. The central shutter shows two inputs before the player chooses a wing. The west wing introduces pigment, then a pair traversed on foot, then a box crossing a pair. In the east the first bite demonstrates length. The next door requires turning to put a body segment on a socket. A brittle floor then demonstrates losing a segment before the puzzle asks the player to make a movable box that way. The northern arm combines these ideas with transport across a room boundary.

## Tests

Serve this directory as a static site or open index.html. Run with Node:

    node tests/test_topology.cjs
    node tests/test_continuous.cjs

The two recorded solutions cover all 22 connections, both wing orders, save restoration, and complete undo. These are regression checks, not estimates of human play time or proof against every softlock.
