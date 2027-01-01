# Blood & Brine: Calico's Reckoning

**Play it: https://captaincal420.github.io/blood-and-brine/** (Mature 17+: blood, gore and dismemberment)

## Running it yourself
Double-click `PLAY.bat` (needs Node.js). It serves the game at http://localhost:8420 and opens Chrome.
The page must be served; opening index.html directly will not work, because browsers block modules and WASM from file://.

- Click a piece, then a square. Or type a move such as `Nf3`.
- Headgear colour tells you the piece on both sides: king gold, queen purple, bishop green, knight orange, rook blue, pawn red.
- Free camera: scroll or pinch zooms on whatever is under the pointer, drag turns, right-drag or arrow keys move, `+`/`-` zoom. `C` or **Reset camera** returns to the default view. `Space` skips a kill-cam, `U` undo, `F` flip, `M` cycles the piece symbols (above heads, on stands, off), `H` hides or shows the display. On stands turns each piece's whole stand into its chess symbol. Off removes the stands too.
- Cinematic kill-cams run about 8 to 18 seconds (the ghost boarding party takes about 20); Fast gore and Skip are much shorter.
- Everyone has at least two kills and takes them in turn: pawns in `src/pawnkills.js`, officers in `src/officers.js`, holy magic in `src/holy.js`, the ghost boarding party in `src/boarders.js`. Magic belongs to bishops only.
- When the pirates win, the Lord Admiral walks the plank. There are seven creatures; none repeats until you have seen them all. Space skips it. Captain Calico directs it from his chair.
- The sixteen pawns are people: each has a name, a face, a voice and lines of their own, and keeps them for the whole game. Everybody on the board says something now and then (Settings, Crew chatter), and every mouth moves with the sound.
- They know each other, and friendships follow your record: the pawn that makes you the most captures is the king's favourite, the runner-up is the queen's (both wear a medal), killers have more friends and get talked about, and idlers are lonely (`src/career.js`, `src/bonds.js`). Press Crew to see who is who. The record stays in your browser.
- The castle complains about whoever is really in its way. With captions off, a small three-dot bubble in the team's colours shows who is talking.
- Blades are forged, not flat: groove, bevel, engraving, wire-bound grips and fitted scabbards (`src/models.js`, `forge`).
- When the game ends, only the pieces still alive are at the party. The winners dance and the losers are their captives. Kill-cam captions are off by default (Settings, Captions).
- When the Navy wins, Captain Calico is hanged out over the sea, until one of five things cuts the rope (a stray shot, lightning, a parrot, Anne Bonny's dagger or the Kraken). He swims for it and the White Ensign goes up. A promoted pawn transforms on camera, and a new queen greets you by how many queens you have. The big flag and the chair only appear in these endings.
- Blood fades by about half every 9 seconds (scorch marks every 45). Body parts stay.
- Two boards, picked on the start screen or under Board on the bottom bar (switch any time, the choice is remembered): Pirate (storm, black sails, ghost sharks, rats, parrot) and Navy (clear dawn, dolphins, whale, gulls, ship's cat, gun drill).
- Opponent level, kill-cam speed, gore, volumes, your own music and quality are all under **Settings** on the bottom bar.

`npm test` runs the headless Chrome checks (about three minutes; needs `npm install` and Chrome).

Third-party software and licences: see [CREDITS.md](CREDITS.md). The bundled Stockfish files are GPLv3.

## Playing Captain Calico
- Pick **Fight Calico** on the start screen. On the PC with the voice assistant he has his own voice; anywhere else he runs in the browser with Stockfish and a plain browser voice.
- `src/rival.js` talks to the voice assistant on port 8421 when it is running.
- `node tests/rival.mjs <port> <voice file>` tests it against a running service.

## The deck

- **Kept clean** (normal): tentacles reach over the rail and birds swoop in to carry off bodies, limbs and weapons. The bigger the mess, the more of them come.
- **Bloodbath**: switch it on from the title screen, or under Settings, Deck. Nobody cleans and the blood never dries.
- After a game you can watch and save the best kills, play your own mistakes as puzzles, and open the treasure chest for what you have won.

## Playing online
- Choose **Play a friend online**, create an invite link and send it. Moves, voice and video go directly between the two browsers (WebRTC); the free public PeerJS service only introduces them. Nothing is recorded.
- Online moves, and small camera pictures for when a direct video line fails, travel through public relays. They are encrypted in the browser with a key made from the invite code, so anyone holding the code can read them and nobody else can. Share it privately.
- The game must be served over https for a friend to join and for their camera to work. Any static host will do; there is no server code.
- `src/net.js` holds it all. The host's move record settles disagreements, every incoming move is checked for legality, and a dropped line or page reload rejoins. `node tests/online.mjs` plays two browsers against each other (`--live` uses the public service).
