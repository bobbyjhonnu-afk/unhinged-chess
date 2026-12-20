# UNHINGED CHESS

Normal chess. Normal board. Nothing weird.

A complete chess game that runs in the browser with no build step and no server of its own.

## Play

Open `index.html` in any browser.

Or host the folder anywhere that serves static files (GitHub Pages works).

## What's inside

- Full chess rules: castling, en passant, promotion, check, checkmate, stalemate, 50-move draw.
- Play vs the computer (as White or Black) or 2 players on one keyboard/mouse.
- **Real online multiplayer**: click **Create online game**, share the 4-letter room code, the friend types it and clicks **Join**. Host plays White, guest plays Black. Moves, board, ticker and chaos events sync live over a WebRTC data channel (PeerJS public broker, no account, no signup). If you leave, the room closes.
- **Free Move mode**: toggle **Free Move: ON** and you can pick up any black or white piece and drop it on any square. Capture your own pieces. Capture the enemy king to win ("KINGNAPPED!"). In online rooms the host controls this setting, and both players may move any piece.
- **BRILLIANT!!! / BLUNDER!!!**: every move gets judged. A big swing for you pops **BRILLIANT!!!** or **NICE MOVE**; a big swing against you pops **BLUNDER!!!** or **INACCURACY**. Judged with the same engine that plays the computer.
- **LABSODSID EXISTS**: Labsodsid can show up as an unhinged event, via the **\ud83d\udc41\ufe0f Labsodsid** button, or by typing `labsodsid` on your keyboard.
- Undo button (host only in online rooms).
- An **Unhinged-O-Meter** that fills up as you move, capture, check, promote and get judged. At 100% the board has an unhinged event.
- A ticker that comments on every move and never says anything useful.
- Pieces that trash-talk you when you pick them up.
- Sound effects made with the Web Audio API (toggle button included).
- A duck button. Do not press the duck button.

## Online notes

- The game uses the free PeerJS cloud broker only to meet the other player. Moves go direct browser to browser.
- The host's browser is the referee: it checks the guest's moves and sends the board state back.
- Very strict office networks may block peer-to-peer connections. If joining fails, try another network.

## Files

- `index.html` - the page markup. Loads PeerJS from a CDN.
- `style.css` - the look and the animations.
- `engine.js` - the chess rules: moves, castling, en passant, promotion, check.
- `ai.js` - the computer player (minimax with alpha-beta pruning, 3 moves deep).
- `content.js` - the jokes, taunts, chaos events and verdict lines.
- `extras.js` - free move mode, the BRILLIANT/BLUNDER judge, and Labsodsid.
- `online.js` - real multiplayer rooms over PeerJS.
- `game.js` - the board drawing, clicks, commentary, chaos and wiring.
