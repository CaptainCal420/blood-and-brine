// Somebody lost a friend. Whoever did it, and everybody standing near them, is going to hear about it.
import { CALL } from './banter.js?v=2';
const F = 'abcdefgh';
/** What each of them says before they do it. Clips: quips/s_grudge_<w|b><a-h>.mp3, and grudge_wk for the captain. */
export const VOW = {
  wa: "I've buried enough friends. Your turn.", wb: 'You hurt friend of Gibbens. Gibbens hurt you slow.', wc: 'Gerald and I have talked it over. You lose.', wd: 'I had one friend. You should have left me that.', we: "That was my best mate. And now I'm not smiling.", wf: "I'm not scared any more. You should be.", wg: 'I said I was angry before. I was lying. This is angry.', wh: 'Two teeth. One grudge. Plenty.',
  ba: 'That was my friend, you ghastly little man.', bb: "I am old, sir. I have nothing left to lose but you.", bc: 'I was frightened of you. I am not frightened now.', bd: 'You killed one of mine. Stand still.', be: 'He liked my sandwiches. Nobody else did.', bf: 'This verse is about you. It is very short.', bg: "You picked the wrong man's friend. The wrong anybody's.", bh: "That was my buddy. Now we're doing this my way.",
  wk: 'That was my little buddy. Look at me when I say it.'
};
export const grudgeClips = () => Object.keys(VOW).map(k => [`grudge_${k}`, VOW[k]]);
const nameOf = P => P.type === 'p' ? CALL[P.color + F[P.who]] : { b: 'My Brother', n: 'My Brother' }[P.type];
export class Grudges {
  constructor() { this.owed = new Map(); this.key = P => P.color + (P.born || P.sq); }
  clear() { this.owed.clear(); }
  /** V has just been killed: whoever loved them best now carries it. ring: bonds.ring(colour). */
  lost(V, pieces, ring) {
    const c = V.color, live = pieces.filter(p => p !== V && !p.dead && p.color === c), to = []; this.owed.delete(this.key(V));
    if (V.type === 'p') { const f = F[V.who], mate = ring.friends[f].map(x => live.find(p => p.type === 'p' && p.who === F.indexOf(x))).find(Boolean); if (mate) to.push(mate); if (ring.pet.k === f) to.push(live.find(p => p.type === 'k')); } else if (V.type === 'b' || V.type === 'n') to.push(live.find(p => p.type === V.type));
    for (const P of to) if (P) this.owed.set(this.key(P), nameOf(V));
  }
  /** A is about to kill somebody. If there is a score to settle this settles it. */
  claim(A) { const k = this.key(A), n = this.owed.get(k); if (!n) return null; this.owed.delete(k); const id = A.type === 'p' ? A.color + F[A.who] : A.key; return { name: n, text: `For ${n}`, id: VOW[id] ? `grudge_${id}` : null, line: VOW[id] || '' }; }
}
