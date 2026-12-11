<img src="assets/icon.svg" width="64" height="64" alt="">

# Choupat Game Engine

Created in [T3 Code](https://t3.codes).

A move advisor for Chopaat (Chaupar), played on a real cloth board. Mirror the board on screen, enter each turn's cowrie throws, and the engine ranks every way to play them by simulated win chance.

Published artifact: https://claude.ai/artifact/BVLAghmCWNeQWXUVNUCVoV

## Files

- `src/engine.js` - rules, move generation and Monte Carlo engine (also loadable in Node)
- `src/page.html` - the page; `/*ENGINE*/` marks where the engine is inlined
- `build.js` - `node build.js` writes `chopaat.html`, the single-file page that gets published
- `tools/arena.js` - strength arena: the advisor plays whole games against the fast playing style on every core (`node tools/arena.js mode=duo|ffa|team games=480 N=300`)
- `tools/tune.js` - tunes the playing style's weights by self-play (`node tools/tune.js mode=duo`)
- `tools/fit.js` - refits the win model on self-play positions (`node tools/fit.js mode=duo`)
- `tests/engine.test.js` - engine speed, rules and simulator checks (`node tests/engine.test.js`)
- `tests/page.test.js` - runs the page headlessly with jsdom (`npm i --no-save jsdom@24.1.0`, then `node tests/page.test.js`)
- `tests/edit.test.js` - checks the board editor (seating, stacking, middle-lane direction) with jsdom
- `tests/hand.test.js` - checks moving pieces by hand, ending turns, undo, captures and keyboard entry with jsdom
- `tests/rules.test.js` - checks the opening-account and barrier rules on the page from saved game states, with jsdom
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
2. **Simulation** - the best 10 plans are each played forward many times (Quick 600, Strong 2000, Deep 6000 per option): 16 turns of play with every side using a fast playing style that follows the same rules (including must-use and captures that need two numbers on one piece), then a learned evaluation scores who is ahead. Playing whole games out was tried and is too random to tell close plans apart. Every plan sees the same throws, and options that are clearly behind stop early.
3. **Tuning** - the playing style's weights were tuned by self-play under the current rules (high numbers to come out, 4 pieces each with 3-4 players), separately for 2-player, free-for-all and partner games; the biggest lesson was that a piece stuck in the centre is a real cost. The evaluation (11 features: distance left and how it is spread, hit risk, turn order, pieces in the centre, home, past the yellow square and in the start lane) was refitted on self-play positions for each kind of game.
4. **Measured strength** - playing one seat against the tuned fast playing style at Quick (300 simulations per option), the advisor wins 84% of 2-player games and 43% of 4-player free-for-all games (an even share is 25%), with every house rule on (`tools/arena.js`, 400 games each). Refitting the evaluation for the capture-before-home rule alone raised the 2-player figure from 76% to 84% on the same dice. (Earlier rules: 55% of partner games where only its own colour uses the advisor.) The opponent here is the tuned style, which is itself much stronger than the old one; Strong and Deep think longer than this.

## Editing the board

Tap **Edit board** to mirror a real cloth:

- **Seats** - pick which colour sits at the bottom, right, top and left. Pieces stay on their squares, only the colours change. Play goes bottom → right → top → left, and partners sit opposite.
- **Stacking** - pick up a piece, then tap another piece to drop it on the same square. Use **+ Add one from centre** / **− Send one to centre** to change a stack's size.
- **Middle lane** - your own middle lane is used going out and coming home. A piece placed there gets **Going out** / **Coming home** buttons, and the board shows its direction with a small arrow.
- **Send home / Send to centre** - one tap for a picked-up piece.
- Edit board moves any piece of any colour anywhere, whoever's turn it is: use it for anything the turn-by-turn flow cannot record.
- Edit board also has a tick box per colour for **Captured** (the middle lane is open) and, with two throwers, **1st** / **2nd open** (each thrower's account). The app keeps these up to date as you play; use them to set up a game already under way.

## Family rules built in

- 7 cowries, 2 to 4 players. 8 pieces each with 2 players, 4 each with 3 or 4 players (the engine keeps the unused slots at home, out of play). Optional partners, and an optional second throw per turn when two people throw for one side.
- Mouths up -> move: 0->7, 1->11+1, 2->2, 3->3, 4->4, 5->25+1, 6->30+1, 7->14.
- High throws (7, 11, 25, 30, 14) throw again. Keep throwing until a 2, 3 or 4, then play all the numbers in any order on any pieces.
- Three of the same high number in a row are cancelled, their +1s too, but you still throw again. Only those three go: 25, 30, 30, 30, 25, 3 plays as 25, 25, 3.
- Only 11, 25 or 30 (the throws that come with a +1) can bring a piece out of the centre, and that throw's +1 is the pass: it is used up to bring the piece out, so once the +1 has been played on anything else, that throw cannot bring a piece out. 7 and 14 cannot bring a piece out (switch the rule off in settings). A piece coming out is placed on the first square of its middle lane and counts on from there, so a 25 lands 25 squares past that first square (25 then 3 reaches the green square on the next arm). Otherwise the +1 is just one more number to play, on any piece.
- Route: down your own middle lane, anticlockwise round the outside, back up the middle lane home.
- Green squares (4th from the end on the outside columns) are safe: nobody is captured there, and pieces of opposing sides never share one: any opponent piece on a green square blocks it (switch off in settings to let an odd number of opponent pieces share it).
- While a side has pieces in the centre, every +1 must bring one out (with its 11, 25 or 30) whenever it can; it only becomes free once the centre is empty or the piece cannot come out (its landing square is blocked). With 25+1 twice and one piece in the centre, only one +1 is owed. The app does this by itself: as soon as a throw is entered, for any side (yours or an opponent's), the piece comes out with the 11, 25 or 30 and the +1 is used up (one Undo takes it back). When it matters which number brings it out (25+1 and 11+1 with one piece in the centre) the player picks; on your turn the engine's plan shows which. Switch off "Bring that piece out automatically" in settings to do it by hand.
- No middle lane before a capture: until a side has captured at least one opponent piece (either partner's capture counts), its pieces cannot enter their middle lane to go home. They stop on the last green square before it and wait. A capture opens the lane at once, even part-way through a throw.
- The barrier: if a side that has not captured is left at the end of a throw with a number that fits nowhere only because of that barrier (some piece could play it if the lane were open), every one of its pieces on the board goes back to the centre. A number stopped by anything else (an opponent's pair, no +1 to bring a piece out) is just lost.
- Starting over: a side left with no pieces on the board (all back in the centre; pieces already home do not count) loses its capture and its accounts. It must bring a piece out and capture again.
- Two throwers per side: each thrower has their own account and cannot move pieces on the board until they have brought a piece out themselves. Their account opens the moment the piece comes out (the rest of that throw can then move board pieces) and stays open until the side has no pieces left on the board.
- Yellow square (3rd from the end on the middle lane): a piece at or before it that overshoots home goes crazy and runs another lap. If 11, 25 or 30 sent it crazy, that throw's +1 is lost (it cannot be played first to dodge this; switch off in settings). Past it, any number that does not overshoot home can be played (+1, 2, 3, 4 or sums of them); a number that would overshoot cannot be played on that piece.
- Only the +1 captures: landing with the +1 as the last step on an odd number of opponent pieces (1, 3, ...) off the green squares sends them all back to the centre and gives one bonus turn, at most once per turn. No other number can land on such a square (switch the rule off in settings).
- A piece captured on the outermost square of its own middle lane (the end of the middle row) while going home sends every piece of its colour still on the board back to the centre; pieces already home stay home. A piece on that square going out is captured on its own as usual.
- An even number of opponent pieces (2, 4, ...) on a square blocks it: nobody can land there. So an even stack of your own pieces cannot be hit. With partners, both partners' pieces count together.

## Assumptions still to confirm

1. A crazed piece continues onto the outside track by the overshoot.
2. The capture bonus is a fresh turn of throws.

Confirmed: every number must be used if it can be, otherwise as many as possible (switch off in settings); "two people per side" means that side gets two turns in a row.
