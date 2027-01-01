// Polly talks. Not much: a word or two when she lands on Calico's hat, and it is always about how he is doing. Clips: quips/s_bird_<mood><n>.mp3 (tools/record_parrot.py)
export const SAYS = {
  start: ["Awk! New game! Place your bets!", "Nobody's dead yet! Boring! Awk!", "Awk! Who's a pretty captain? Not you!"],
  even: ["Awk! Dead even! Somebody do something!", "Could go either way! Polly's packed a bag! Awk!", "Awk! Less thinkin'! More stabbin'!"],
  up: ["Awk! Lookin' good, Captain!", "We're winnin'! Don't muck it up! Awk!", "Awk! Smells like victory! Or feet!"],
  rout: ["You got this in hand! Give me a cracker! Awk!", "Awk! Easy money! Cracker time!", "Pretty massacre! Pretty massacre! Awk!"],
  down: ["Awk! Not so good! Not so good!", "Seen worse! Can't think when! Awk!", "Awk! We're leakin'! We're leakin'!"],
  doom: ["Abandon ship! Abandon ship! Awk!", "Awk! We're doomed! Can I have your hat?", "Nice knowin' ya, Captain! Awk!"],
  danger: ["Awk! Check! Check! That's you, Captain!", "Duck! Duck! Awk!"],
  hunt: ["Awk! Got him on the run!", "Get the wig! Get the wig! Awk!"],
  any: ["Awk! Cracker! Cracker! Cracker!", "Polly wants rum! Awk!", "Awk! Pieces of eight! Pieces of legs!", "Polly loves Anne! Polly loves Anne! Awk!"]
};
/** Calico's answers, for the ones that deserve it. */
const BACK = { doom: [1, "If you crap on this hat, bird, you're dinner."], down: [1, "If you crap on this hat, bird, you're dinner."], rout: [2, "Aye, good girl, Polly. Tell me what they're plotting."], any: [0, "Oi! That hat's not a perch, ye feathered menace!"] };
const WORTH = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };
export const birdClips = () => Object.keys(SAYS).flatMap(k => SAYS[k].map((text, i) => ({ id: `bird_${k}${i + 1}`, text })));
/** How it looks from the hat: she is a pirate's bird, whoever you are playing. */
export function outlook(chess) {
  const n = chess.history().length; if (chess.inCheck()) return chess.turn() === 'w' ? 'danger' : 'hunt'; let d = 0; for (const r of chess.board()) for (const q of r) if (q) d += (q.color === 'w' ? 1 : -1) * WORTH[q.type]; return d >= 6 ? 'rout' : d >= 2 ? 'up' : d <= -6 ? 'doom' : d <= -2 ? 'down' : n < 8 ? 'start' : 'even';
}
export class Polly {
  constructor(g) {
    this.g = g; this.turn = {}; this.n = 0; const P = g.world.life.parrot, self = this;
    // enough of a crew member to have a name, a bubble and a mouth
    this.P = { key: 'polly', type: 'bird', color: 'w', busy: true, gone: new Set(), mark: { position: { y: .95 } }, root: { scale: { y: 1 } }, j: { head: P.head }, get pos() { return P.position; }, get stash() { return !P.parent?.visible; }, mouth(o) { self.open = o; P.jaw(o); } };
  }
  landed(K) {
    const g = this.g; if (g.quips.talk === 'off' || !g.quips.el.hidden || g.hushed || !g.started || g.over) return null; let m = outlook(g.chess); this.n++; if (!/danger|hunt/.test(m) && this.n % 4 === 0) m = 'any';
    const L = SAYS[m], i = this.turn[m] = ((this.turn[m] ?? Math.floor(Math.random() * L.length)) + 1) % L.length, B = g.bonds; B.pieces = g.pieces; B.say(this.P, `bird_${m}${i + 1}`, L[i]); const a = BACK[m]; if (a && this.n % 2) B.say(K, `polly_${a[0] + 1}`, a[1]); return this.last = `${m}${i + 1}`;
  }
}
