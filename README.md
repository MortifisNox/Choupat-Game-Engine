<img src="assets/icon.svg" width="64" height="64" alt="">

# Choupat Game Engine

Created in [T3 Code](https://t3.codes).

A move advisor for Chopaat (Chaupar), played on a real cloth board. Mirror the board on screen, enter each turn's cowrie throws, and the engine ranks every way to play them by simulated win chance.

Published artifact: https://claude.ai/artifact/BVLAghmCWNeQWXUVNUCVoV

## Files

- `src/engine.js` - rules, move generation and Monte Carlo engine (also loadable in Node)
- `src/page.html` - the page; `/*ENGINE*/` marks where the engine is inlined
- `build.js` - `node build.js` writes `chopaat.html`, the single-file page that gets published
- `tests/engine.test.js` - engine speed, rules and simulator checks (`node tests/engine.test.js`)
- `tests/page.test.js` - runs the page headlessly with jsdom (`npm i --no-save jsdom@24.1.0`, then `node tests/page.test.js`)
- `tests/edit.test.js` - checks the board editor (seating, stacking, middle-lane direction) with jsdom
- `tests/hand.test.js` - checks moving pieces by hand, ending turns, undo, captures and keyboard entry with jsdom
- `tests/phone.test.js` - runs the page in headless Chrome at phone sizes: background worker, near-miss taps, everything on one screen (`npm i --no-save playwright-core@1.48.2`; set `CHROME=` if Chrome is not at `/usr/bin/google-chrome`)

## Playing on a phone

Open the published link on your phone. Everything fits on one screen with no scrolling: a turn bar at the top (whose turn, Undo, Menu), the board in the middle, and a control dock at the bottom that changes with what you are doing.

1. **Menu → New game** opens the setup: pick the colour at each seat, tap **Playing** / **Empty**, tap **Me** on your own colour(s), turn on partners if four play, and choose who throws first. The menu also holds Edit board, Keep screen on, "Whose turn is it?", settings and the rules.
2. **Throw pad** - tap the throws in order (gold ones throw again). The pad swaps for the move controls as soon as a 2, 3 or 4 ends the throwing. If no number can be used, the turn passes by itself.
3. **Moves** - the numbers to play sit in a row at the bottom.
   - **Your turn**: the best plan shows with arrows on the board; tap **We played this**, or swipe through the other options. The engine only thinks on turns of colours marked **Me**; on opponents' turns there is no advice, just the board to record their move.
   - **Any turn, by hand**: tap a piece, then tap the square it went to. Rings on the board show where the numbers take it, each labelled with the number or sum it uses (`25`, `25+1`, ...); red rings capture. Tapping any other square on that colour's route moves the piece there anyway: if some of the numbers add up to that distance they are used, otherwise no number is used. You can also tap a number first and then the piece. A picked piece stays picked so you can carry it on. Captures are applied for you.
   - When every number is played, or none can be, the turn ends by itself and a note says whose turn it is. **End turn** ends early (second tap needed if numbers could still be played).
4. **Undo** steps back one action at a time, including a turn that ended by itself.

Laptop keys: `0`-`7` enter throws, `Backspace` removes the last, `Enter` plays the shown plan, `Esc` drops a selection, `Z` undoes. On a laptop the menu sits under the dock instead of in a sheet.

The engine simulates games in a background worker, so the page stays responsive while it thinks, and options that are clearly worse stop early.

## How the engine decides

1. **Plans** - every distinct way to play the turn's numbers is generated (all orders, all pieces, sums on one piece), keeping only plans that use as many numbers as possible when the must-use rule is on. Plans are ranked by a quick score: progress, danger from enemy pieces behind (the chance their next throws hit the square), pairs that cannot be hit, captures and the bonus turn a capture earns.
2. **Simulation** - the best 10 plans are each played forward many times (Quick 300, Strong 1000, Deep 3000 per option): about 8 rounds of play with every side using a fast playing style that follows the same rules (including must-use and captures that need two numbers on one piece), then a learned evaluation scores who is ahead. Playing whole games out was tried and is too random to tell close plans apart. Every plan sees the same throws, and options that are clearly behind stop early.
3. **Tuning** - the playing style's weights were tuned by self-play over millions of games, and the evaluation was fitted on self-play positions, separately for 2-player, 4-player and partner games.
4. **Measured strength** - playing as one side against the fast playing style, the advisor wins about 70% of 2-player games, 69% with partners and 55% of 4-player games (where an even share is 25%).

## Editing the board

Tap **Edit board** to mirror a real cloth:

- **Seats** - pick which colour sits at the bottom, right, top and left. Pieces stay on their squares, only the colours change. Play goes bottom → right → top → left, and partners sit opposite.
- **Stacking** - pick up a piece, then tap another piece to drop it on the same square. Use **+ Add one from centre** / **− Send one to centre** to change a stack's size.
- **Middle lane** - your own middle lane is used going out and coming home. A piece placed there gets **Going out** / **Coming home** buttons, and the board shows its direction with a small arrow.
- **Send home / Send to centre** - one tap for a picked-up piece.
- Edit board moves any piece of any colour anywhere, whoever's turn it is: use it for anything the turn-by-turn flow cannot record.

## Family rules built in

- 7 cowries, 2 to 4 players, 8 pieces each. Optional partners, and an optional second throw per turn when two people throw for one side.
- Mouths up -> move: 0->7, 1->11+1, 2->2, 3->3, 4->4, 5->25+1, 6->30+1, 7->14.
- High throws (7, 11, 25, 30, 14) throw again. Keep throwing until a 2, 3 or 4, then play all the numbers in any order on any pieces.
- Three of the same high number in a row are cancelled, their +1s too, but you still throw again.
- Any number can bring a piece out of the centre: moving n from the centre lands on the n-th square of the piece's middle lane. The +1 that comes with 11, 25 and 30 is just one more number to play, on any piece.
- Route: down your own middle lane, anticlockwise round the outside, back up the middle lane home.
- Green squares (4th from the end on the outside columns) are safe and can be shared.
- Yellow square (3rd from the end on the middle lane): a piece at or before it that overshoots home goes crazy and runs another lap. Past it, a number that would overshoot home cannot be played and is lost; only an exact number (often the +1) moves the piece.
- Landing elsewhere on an odd number of opponent pieces (1, 3, ...) sends them all back to the centre and gives one bonus turn, at most once per turn.
- An even number of opponent pieces (2, 4, ...) on a square blocks it: nobody can land there, safe square or not. So an even stack of your own pieces cannot be hit. With partners, both partners' pieces count together.

## Assumptions still to confirm

1. Every number in the pool must be used if it can be (on by default; switch off in settings). When not every number can be used, plans that use the most numbers are required.
2. A crazed piece continues onto the outside track by the overshoot.
3. The capture bonus is a fresh turn of throws.
4. "Two people per side" means that side gets two turns in a row.
