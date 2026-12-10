<img src="assets/icon.svg" width="64" height="64" alt="">

# Choupat Game Engine

Created in [T3 Code](https://t3.codes).

A move advisor for Chopaat (Chaupar), played on a real cloth board. Mirror the board on screen, enter each turn's cowrie throws, and the engine ranks every way to play them by simulated win chance.

Published artifact: https://claude.ai/artifact/BVLAghmCWNeQWXUVNUCVoV

## Files

- `src/engine.js` - rules, move generation and Monte Carlo engine (also loadable in Node)
- `src/page.html` - the page; `/*ENGINE*/` marks where the engine is inlined
- `build.js` - `node build.js` writes `chopaat.html`, the single-file page that gets published
- `tests/engine.test.js` - engine speed and sanity check (`node tests/engine.test.js`)
- `tests/page.test.js` - runs the page headlessly with jsdom (`npm i jsdom@24.1.0`, then `node tests/page.test.js`)

## Family rules built in

- 7 cowries, 2 to 4 players, 8 pieces each. Optional partners, and an optional second throw per turn when two people throw for one side.
- Mouths up -> move: 0->7, 1->11+1, 2->2, 3->3, 4->4, 5->25+1, 6->30+1, 7->14.
- High throws (7, 11, 25, 30, 14) throw again. Keep throwing until a 2, 3 or 4, then play all the numbers in any order on any pieces.
- Three of the same high number in a row are cancelled, but you still throw again.
- Only the +1 that comes with 11, 25 and 30 brings a piece out of the centre. The big number can then carry that piece on.
- Route: down your own middle lane, anticlockwise round the outside, back up the middle lane home.
- Green squares (4th from the end on the outside columns) are safe and can be shared.
- Yellow square (3rd from the end on the middle lane): a piece at or before it that overshoots home goes crazy and runs another lap. Past it, only the +1 or an exact small throw moves the piece.
- Landing on an opponent elsewhere sends them back to the centre and gives one bonus turn, at most once per turn.

## Assumptions still to confirm

1. Every number in the pool must be used if it can be.
2. A crazed piece continues onto the outside track by the overshoot.
3. The capture bonus is a fresh turn of throws.
4. "Two people per side" means that side gets two turns in a row.
