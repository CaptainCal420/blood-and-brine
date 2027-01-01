import { CREW, COURT } from './cast.js?v=1';
// What a piece says when you keep picking it up and putting it down. Clips: assets/audio/quips/s_<piece><1-3>.mp3
export const QUIPS = {
  wk: ["I'm a king, not a bloody yo-yo!", 'Put me down, or buy me a rum first.', 'Touch the coat one more time. I dare ye.'],
  wq: ["Can't keep your hands off me, can you?", 'Make your mind up, darling. I bite.', 'All that touching, and still no move. Typical.'],
  wb: ["The bones say... you have no idea what you're doing.", "Lift me again, and I'll curse your thumbs.", 'I foresaw this. All four times.'],
  wn: ["Oi! You're makin' the horse seasick!", 'Up, down, up, down. Is this a raid or a pony ride?', 'She kicks, ye know. So do I.'],
  wr: ['I weigh four tons, ye daft barnacle!', "Careful. I'm loaded. And so's the cannon.", "Drop me again and I'm aimin' at you."],
  bk: ['Unhand me! This wig is older than you are!', 'Do you fondle all your admirals, or only me?', 'Indecision, sir, is a hanging offence.'],
  bq: ['One does not pick up the Queen. Repeatedly!', 'You have spilled the tea. Guards!', "Do let us know when you've learned the game, dear."],
  bb: ['Is this a strategy, or a nervous condition?', 'I have medals for waiting. I did not expect to earn another.', 'Diagonally, man! It is not complicated!'],
  bn: ['I say! Kindly stop jostling the horse.', 'He has a better pedigree than you, and a better plan.', "It's an L, old boy. L. As in loser."],
  br: ['Sir, one does not juggle a fortress!', 'The masonry is listed, you know.', 'Straight lines. Even you can manage straight lines.'],
};
/** A queen made from a pawn greets you by how many queens that makes. Clips: s_<queen>_up<1-5>.mp3 */
export const ENCORES = {
  wq: ['Did you miss me, handsome?', 'Two queens? You lucky dog!', "Three of me? Now you're just being greedy.", 'Four queens! Somebody warn the Navy.', "I've lost count, darling. Keep 'em coming!"],
  bq: ['One has returned. Do stand up straight.', 'Two queens? You lucky devil.', 'Three of us. We shall need more tea.', 'Four queens. Now you are simply showing off.', 'Do stop, dear. The palace is full!']
};
const PATIENCE = 3; // pick-ups it will put up with; the next one, and every second one after that, gets a remark
const MOOD = ['funny', 'angry', 'bold', 'funny'], WAIT = { off: null, some: [20, 36], lots: [8, 16] }, IDLE = 2;
/** Everything one piece can say: { id, text } for when it is picked up once too often, and { id, text, mood } for when it feels like talking. */
export function lines(P) {
  if (P.type === 'p') { const c = CREW[P.color][P.who], k = P.key + 'abcdefgh'[P.who]; return { lift: c.lift.map((text, i) => ({ id: k + (i + 5), text })), say: c.say.map((text, i) => ({ id: k + (i + 1), text, mood: MOOD[i] })) }; }
  return { lift: QUIPS[P.key].map((text, i) => ({ id: P.key + (i + 1), text })), say: COURT[P.key].map((text, i) => ({ id: `${P.key}_say${i + 1}`, text, mood: MOOD[i] })) };
}
export class Quips {
  /** names: what to call each kind of piece; pawns have names of their own. */
  constructor(audio, names = {}) { this.audio = audio; this.names = names; this.P = null; this.n = 0; this.turn = {}; this.until = 0; this.talk = 'some'; this.next = null; this.told = new Map(); this.last = null; this.el = document.createElement('div'); this.el.id = 'quip'; this.el.hidden = true; this.el.setAttribute('role', 'status'); document.body.append(this.el); }
  name(P) { return P.type === 'p' ? CREW[P.color][P.who].name : this.names[P.key] || ''; }
  /** A piece was picked up. ply: moves played so far, so a real move starts the count again. */
  pick(P, ply) {
    if (!P) return null; if (P !== this.P || ply !== this.ply) { this.P = P; this.ply = ply; this.n = 0; } this.n++; const L = lines(P).lift;
    if (this.n === PATIENCE) for (const l of L) if (this.audio.ctx) this.audio._quip(l.id);
    if (this.n <= PATIENCE || (this.n - PATIENCE) % 2 === 0) return null;
    const k = P.key + (P.who ?? ''), i = this.turn[k] = ((this.turn[k] ?? Math.floor(Math.random() * L.length) - 1) + 1) % L.length; this.say(P, L[i]); return L[i].text;
  }
  say(P, l) { const b = document.createElement('b'); b.textContent = this.name(P); this.who = P; this.el.replaceChildren(b, l.text); this.el.className = P.color === 'w' ? 'pirate' : 'navy'; this.el.hidden = false; this.el.style.animation = 'none'; void this.el.offsetWidth; this.el.style.animation = ''; this.until = performance.now() + 1800 + l.text.length * 55; this.audio.quip(l.id, P); }
  hush(soft) { if (!soft) { this.P = null; this.n = 0; } if (this.el.hidden) return; this.el.hidden = true; this.who = null; this.audio.quip(null); }
  /** Now and then somebody says something nobody asked for. ahead: pirates' lead in pawns. busy: somebody else is talking, or it is not the moment. */
  chat(now, pieces, ahead, busy) {
    const W = WAIT[this.talk]; if (!W) return null; if (this.next === null || busy) { this.next = Math.max(this.next ?? 0, now + (this.next === null ? 6000 : IDLE * 1000)); return null; } if (now < this.next || !this.el.hidden || this.bonds?.waiting) return null;
    this.next = now + (W[0] + Math.random() * (W[1] - W[0])) * 1000; const L = pieces.filter(p => !p.dead && !p.busy && p.root.visible && !p.stash), few = Math.min(...L.map(p => this.told.get(this.name(p) + p.color)?.n || 0)), M = L.filter(p => (this.told.get(this.name(p) + p.color)?.n || 0) === few && p !== this.last), P = (M.length ? M : L)[Math.floor(Math.random() * (M.length || L.length))]; if (!P) return null;
    return Math.random() < .4 && this.bonds?.talk(pieces) != null ? true : this.pipe(P, ahead);
  }
  /** This one says a line it has not said lately, to suit how the game is going for its side. */
  pipe(P, ahead = 0) {
    const key = this.name(P) + P.color, T = this.told.get(key) || { n: 0, used: [] }, all = lines(P).say, lead = P.color === 'w' ? ahead : -ahead, want = lead < -1 ? 'angry' : lead > 1 ? 'bold' : 'funny'; if (T.used.length >= all.length) T.used = T.used.slice(-1);
    const left = all.filter(l => !T.used.includes(l.id)), fit = left.filter(l => l.mood === want), pool = fit.length && Math.random() < .6 ? fit : left, pickd = pool[Math.floor(Math.random() * pool.length)];
    T.n++; T.used.push(pickd.id); this.told.set(key, T); this.last = P; this.say(P, pickd); this.el.classList.add('chat'); return pickd;
  }
  /** Keeps the bubble over its speaker. v: a scratch vector. */
  tick(cam, v, quiet) {
    if (this.el.hidden) return; if (quiet || performance.now() > this.until || this.who.stash) { this.el.hidden = true; this.who = null; if (quiet) this.audio.quip(null); return; }
    const q = this.who; v.copy(q.pos); v.y += (q.mark.position.y - .55) * q.root.scale.y; v.project(cam); const w = this.el.offsetWidth / 2 + 8, h = this.el.offsetHeight + 20; this.el.style.transform = `translate(${Math.min(innerWidth - w, Math.max(w, (v.x + 1) / 2 * innerWidth))}px,${Math.max(h, (1 - v.y) / 2 * innerHeight)}px) translate(-50%,-100%)`;
  }
}
