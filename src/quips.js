// What a piece says when you keep picking it up and putting it down. Clips: assets/audio/quips/s_<piece><1-3>.mp3
export const QUIPS = {
  wk: ["I'm a king, not a bloody yo-yo!", 'Put me down, or buy me a rum first.', 'Touch the coat one more time. I dare ye.'],
  wq: ["Can't keep your hands off me, can you?", 'Make your mind up, darling. I bite.', 'All that touching, and still no move. Typical.'],
  wb: ["The bones say... you have no idea what you're doing.", "Lift me again, and I'll curse your thumbs.", 'I foresaw this. All four times.'],
  wn: ["Oi! You're makin' the horse seasick!", 'Up, down, up, down. Is this a raid or a pony ride?', 'She kicks, ye know. So do I.'],
  wr: ['I weigh four tons, ye daft barnacle!', "Careful. I'm loaded. And so's the cannon.", "Drop me again and I'm aimin' at you."],
  wp: ["Oi! You're spillin' me rum!", 'Hands off the trousers, mate.', 'I go forward. One square. How hard can it be?'],
  bk: ['Unhand me! This wig is older than you are!', 'Do you fondle all your admirals, or only me?', 'Indecision, sir, is a hanging offence.'],
  bq: ['One does not pick up the Queen. Repeatedly!', 'You have spilled the tea. Guards!', "Do let us know when you've learned the game, dear."],
  bb: ['Is this a strategy, or a nervous condition?', 'I have medals for waiting. I did not expect to earn another.', 'Diagonally, man! It is not complicated!'],
  bn: ['I say! Kindly stop jostling the horse.', 'He has a better pedigree than you, and a better plan.', "It's an L, old boy. L. As in loser."],
  br: ['Sir, one does not juggle a fortress!', 'The masonry is listed, you know.', 'Straight lines. Even you can manage straight lines.'],
  bp: ['Permission to stay put, sir?', "Begging your pardon, sir, I'm going to be sick.", 'I just polished these boots, sir!'],
};
/** A queen made from a pawn greets you by how many queens that makes. Clips: s_<queen>_up<1-5>.mp3 */
export const ENCORES = {
  wq: ['Did you miss me, handsome?', 'Two queens? You lucky dog!', "Three of me? Now you're just being greedy.", 'Four queens! Somebody warn the Navy.', "I've lost count, darling. Keep 'em coming!"],
  bq: ['One has returned. Do stand up straight.', 'Two queens? You lucky devil.', 'Three of us. We shall need more tea.', 'Four queens. Now you are simply showing off.', 'Do stop, dear. The palace is full!']
};
const PATIENCE = 3; // pick-ups it will put up with; the next one, and every second one after that, gets a remark

export class Quips {
  constructor(audio) { this.audio = audio; this.P = null; this.n = 0; this.turn = {}; this.until = 0; this.el = document.createElement('div'); this.el.id = 'quip'; this.el.hidden = true; this.el.setAttribute('role', 'status'); document.body.append(this.el); }
  /** A piece was picked up. ply: moves played so far, so a real move starts the count again. */
  pick(P, ply) {
    if (!P) return null; if (P !== this.P || ply !== this.ply) { this.P = P; this.ply = ply; this.n = 0; } this.n++;
    if (this.n === PATIENCE) this.audio.fetchQuips(P.key, QUIPS[P.key].length);
    if (this.n <= PATIENCE || (this.n - PATIENCE) % 2 === 0) return null;
    const i = this.turn[P.key] = ((this.turn[P.key] ?? Math.floor(Math.random() * 3) - 1) + 1) % 3, text = QUIPS[P.key][i];
    this.who = P; this.el.textContent = text; this.el.className = P.color === 'w' ? 'pirate' : 'navy'; this.el.hidden = false; this.el.style.animation = 'none'; void this.el.offsetWidth; this.el.style.animation = ''; this.until = performance.now() + 1800 + text.length * 55; this.audio.quip(`${P.key}${i + 1}`); return text;
  }
  hush() { this.P = null; this.n = 0; if (this.el.hidden) return; this.el.hidden = true; this.who = null; this.audio.quip(null); }
  /** Keeps the bubble over its speaker. v: a scratch vector. */
  tick(cam, v, quiet) {
    if (this.el.hidden) return; if (quiet || performance.now() > this.until || this.who.stash) { this.el.hidden = true; this.who = null; if (quiet) this.audio.quip(null); return; }
    const q = this.who; v.copy(q.pos); v.y += (q.mark.position.y - .55) * q.root.scale.y; v.project(cam); const w = this.el.offsetWidth / 2 + 8, h = this.el.offsetHeight + 20; this.el.style.transform = `translate(${Math.min(innerWidth - w, Math.max(w, (v.x + 1) / 2 * innerWidth))}px,${Math.max(h, (1 - v.y) / 2 * innerHeight)}px) translate(-50%,-100%)`;
  }
}
