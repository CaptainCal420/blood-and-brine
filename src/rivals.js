// Everybody has somebody on the other ship they cannot stand, or cannot live without. Clips: quips/s_<id>.mp3
import { rand } from './util.js';
/** Who hates whom. a-h are pawns; the rest are ranks: b! bishop, n knight, r tower, k and q the royals. talk: [who starts, line, line...]. win: said over the body. rob: somebody else got there first. */
export const RIVALS = [
  { w: 'a', b: 'b', talk: [['w', "Wilkins! I've got socks older than you!", "I have soup older than you, sir."], ['b', "Still alive, you old goat?", "Only to annoy ye."]], win: ["Sleep well, you old goat.", "Finally. Some peace and quiet."], rob: ["Wilkins! I was saving him!", "Fenwick? No. He still owed me a rematch."] },
  { w: 'b', b: 'e', talk: [['b', "Gibbens! Want half my sandwich?", "Gibbens want whole sandwich."], ['w', "Gibbens squash little shiny man.", "That's the spirit! Good talk!"]], win: ["Gibbens win sandwich.", "Sorry, Gibbens! Good game!"], rob: ["Who broke Gibbens's Dudley?", "He never got his sandwich."] },
  { w: 'c', b: 'c', talk: [['w', "Ned! Gerald dreams about you!", "Please tell Gerald I have moved away."], ['b', "She's looking at me again, isn't she?", "I never stopped."]], win: ["Gerald finally met Ned.", "I did it? I did it! I need to lie down."], rob: ["Gerald was saving Ned for last!", "She's gone? I can sleep again?"] },
  { w: 'd', b: 'f', talk: [['b', "Your gloom lacks rhythm, sir.", "Your rhythm lacks gloom."], ['w', "I wrote a poem about you. It is short.", "How does it end?", "Yes."]], win: ["The end. No applause.", "And that, sir, is a closing line."], rob: ["He still owed me a verse.", "Nobody will ever hate my work so well."] },
  { w: 'e', b: 'a', talk: [['b', "Your hair, sir, is an insult to hats.", "Your hat's an insult to hair."], ['w', "Prettiest man on the water, right here.", "I own a portrait that disagrees."]], win: ["Still the prettiest.", "Good hair is no defence."], rob: ["Who's going to be jealous of me now?", "He was mine to outshine!"] },
  { w: 'f', b: 'g', talk: [['w', "Your moustache is on upside down.", "Say nothing, and I shall say nothing about the barrel."], ['b', "You there! Small one! Stop looking at my lip!", "I can see the glue."]], win: ["Your secret's safe, Bob.", "He knew too much."], rob: ["Bob? I never told anyone. Honest.", "He kept my secret. Good lad."] },
  { w: 'g', b: 'd', talk: [['b', "Your temper is a disgrace, pirate.", "My temper is lovely!"], ['w', "Smile, Stone! Just once!", "I smiled in June."]], win: ["Now who's calm? Me! I'm calm!", "Temper lost. Man lost."], rob: ["That was my sergeant! Mine!", "Untidy. He was on my list."] },
  { w: 'h', b: 'h', talk: [['b', "How do you eat an apple, pal?", "Angrily."], ['w', "Oi, Boston! Got any tea?", "Yeah. It's in the harbor."]], win: ["Boston. Bit chewy.", "Should have flossed, pal."], rob: ["I had one tooth left for him!", "Aw, who took out Tom? I liked that guy."] },
  { w: 'b!', b: 'b!', talk: [['w', "I asked the dead about your plan. They laughed.", "I have a chart for that."], ['b', "Witchcraft is against regulations.", "So is yer face."]], win: ["Yer map did not show this.", "Superstition, nil. Science, one."], rob: ["The spirits promised me that one.", "I had drawn up such a good plan for him."] },
  { w: 'n', b: 'n', talk: [['b', "Your horse is dead, sir.", "Aye. And still faster than yours."], ['w', "I'll race ye to the rail!", "One does not race. One arrives."]], win: ["Told ye. Faster.", "A gentleman always finishes the course."], rob: ["I'd a race to win with that one!", "A pity. He rode rather well."] },
  { w: 'r', b: 'r', talk: [['w', "Oi! My cannon's bigger!", "Mine is polished."], ['b', "Your masonry is a disgrace.", "It's wood, ye lemon."]], win: ["Best wall wins.", "Straight through the middle. Tidy."], rob: ["That was my wall to knock down!", "I had just found the range."] },
  { w: 'k', b: 'k', talk: [['b', "Captain, I have a rope with your name on it.", "Then it's a long rope. I've a lot of names."], ['w', "Yer wig's crooked, Admiral.", "My wig is straight. You are crooked."]] },
  { w: 'q', b: 'q', talk: [], win: ["Long live me, darling.", "Now then. Who is laughing?"], rob: ["Somebody else got her? I had a speech ready.", "Mine! That woman was mine!"] }
];
const flip = c => c === 'w' ? 'b' : 'w', idOf = P => P.type === 'p' ? 'abcdefgh'[P.who] : P.type === 'b' ? 'b!' : P.type;
/** The pair a piece belongs to. */
export const pairOf = P => RIVALS.findIndex(r => r[P.color] === idOf(P));
export const areRivals = (A, V) => A.color !== V.color && pairOf(A) === pairOf(V);
export const rivalClips = () => RIVALS.flatMap((r, i) => { const o = [], n = i + 1; r.talk.forEach(([s, ...L], j) => L.forEach((text, k) => { const c = k % 2 ? flip(s) : s; o.push({ id: `riv_${n}${'xy'[j]}${k + 1}`, who: c + r[c], text }); })); for (const t of ['win', 'rob']) if (r[t]) r[t].forEach((text, k) => { const c = 'wb'[k]; o.push({ id: `riv_${n}${t}_${c}`, who: c + r[c], text }); }); return o; });
export class Rivals {
  constructor(g) { this.g = g; this.reset(); }
  reset() { this.t = rand(22, 34); this.used = new Set(); this.talks = 0; this.settled = []; }
  /** Everyone alive who answers to this end of a pair; the nearest to o if there are two. */
  who(c, k, o) { const L = this.g.pieces.filter(p => !p.dead && p.root.visible && p.color === c && idOf(p) === k); return o ? L.sort((a, b) => a.pos.distanceTo(o.pos) - b.pos.distanceTo(o.pos))[0] : L[Math.floor(Math.random() * L.length)]; }
  talk(force) {
    const B = this.g.bonds, all = RIVALS.flatMap((r, i) => r.talk.map((_, j) => [i, j])).filter(([i, j]) => (force === undefined || i === force) && !this.used.has(i + '.' + j) && this.who('w', RIVALS[i].w) && this.who('b', RIVALS[i].b)); if (!all.length) return null;
    const [i, j] = all[Math.floor(Math.random() * all.length)], r = RIVALS[i], [s, ...L] = r.talk[j], a = this.who(s, r[s]), b = this.who(flip(s), r[flip(s)], a); this.used.add(i + '.' + j); B.pieces = this.g.pieces; L.forEach((t, k) => B.say(k % 2 ? b : a, `riv_${i + 1}${'xy'[j]}${k + 1}`, t, { to: k % 2 ? a : b })); this.talks++; return [i, j];
  }
  /** V is dead. Was he anybody's? */
  after(A, V) {
    const g = this.g, B = g.bonds, i = pairOf(V); if (i < 0 || g.quips.talk === 'off') return null; const r = RIVALS[i]; if (!r.win) return null; B.pieces = g.pieces;
    if (pairOf(A) === i) { B.queue = []; B.say(A, `riv_${i + 1}win_${A.color}`, r.win['wb'.indexOf(A.color)]); this.settled.push(i); return 'win'; }
    const c = flip(V.color), R = this.who(c, r[c], V); if (!R || this.who(V.color, r[V.color]) || Math.random() > .75) return null; /* there may be another one of him left */ B.queue = B.queue.slice(0, 1); B.say(R, `riv_${i + 1}rob_${c}`, r.rob['wb'.indexOf(c)], { to: A }); return 'rob';
  }
  tick(dt) { const g = this.g; if (!g.started || g.over || g.dir.active || g.endings.on || g.hushed || g.quips.talk === 'off' || g.bonds.waiting || !g.quips.el.hidden || g.drama?.k || g.chess.history().length < 5) return; if ((this.t -= dt) <= 0) this.t = this.talk() === null ? 20 : rand(34, 56); }
}
