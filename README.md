# UNHINGED CHESS

Normal chess. Normal board. Nothing weird.

A complete chess game that runs in the browser with no build step, no server and no dependencies.

## Play

Open `index.html` in any browser.

Or host the folder anywhere that serves static files (GitHub Pages works).

## What's inside

- Full chess rules: castling, en passant, promotion, check, checkmate, stalemate, 50-move draw.
- Play vs the computer (as White or Black) or 2 players on one keyboard/mouse.
- Undo button.
- An **Unhinged-O-Meter** that fills up as you capture, check and promote. At 100% the board has an unhinged event.
- A ticker that comments on every move and never says anything useful.
- Pieces that trash-talk you when you pick them up.
- Sound effects made with the Web Audio API (toggle button included).
- A duck button. Do not press the duck button.

## Files

- `index.html` - the page markup.
- `style.css` - the look and the animations.
- `engine.js` - the chess rules: moves, castling, en passant, promotion, check.
- `ai.js` - the computer player (minimax with alpha-beta pruning, 3 moves deep).
- `game.js` - the board drawing, clicks, commentary and unhinged events.
