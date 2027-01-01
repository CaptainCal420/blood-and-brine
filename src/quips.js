import { CREW, COURT } from './cast.js?v=3'; import { BLOCKED, CLEAR } from './banter.js?v=2'; import { inTheWay } from './career.js?v=1';
/** Lines that say something about the board are only said when it is true. L: everybody alive. */
const some = (L, t, c) => L.some(p => p.type === t && (!c || p.color === c)), TRUE = { bpf1: (P, L, D) => !!D.blood, bpf4: (P, L, D) => !!D.night, wpb1: (P, L) => some(L, 'b'), wpd2: (P, L) => some(L, 'n'), wpc3: (P, L) => L.filter(p => p.color === 'b').length >= 8, wpe4: (P, L) => some(L, 'q', 'b'), bpc1: (P, L) => some(L, 'n', 'b'), bpd2: (P, L) => L.filter(p => p.color === 'b' && p.type === 'p').length > 2, bq_say2: (P, L) => some(L, 'q', 'w'), br_say3: P => (P.born || P.sq) === P.sq, wr_say2: () => false, wr_say3: (P, L) => !!inTheWay(P, L) };
// What a piece says when you keep poking it. Clips: assets/audio/quips/s_<piece><n>.mp3, n from 1. null: a recording no longer used.
export const QUIPS = {
  wk: [null, null, 'Touch the coat one more time. I dare ye.', "I'm a king, not a bloody doorbell!", "Poke me again, and ye'll lose the finger."],
  wq: ["Can't keep your hands off me, can you?", 'Make your mind up, darling. I bite.', 'All that touching, and still no move. Typical.'],
  wb: ["The bones say... you have no idea what you're doing.", null, 'I foresaw this. All four times.'],
  wn: ["Oi! You're makin' the horse seasick!", null, 'She kicks, ye know. So do I.'],
  wr: [null, null, null, "I weigh four tons. Poke all you like.", "Careful. I'm loaded. And so's the cannon.", "One more poke, and the cannon pokes back."],
  bk: ['Unhand me! This wig is older than you are!', 'Do you fondle all your admirals, or only me?', 'Indecision, sir, is a hanging offence.'],
  bq: [null, 'You have spilled the tea. I have hanged men for less.', "Poke me again, dear. My last three husbands did."],
  bb: ['Is this a strategy, or a nervous condition?', 'I have medals for waiting. I did not expect to earn another.', 'Diagonally, man! It is not complicated!'],
  bn: ['I say! Kindly stop jostling the horse.', 'He has a better pedigree than you, and a better plan.', "It's an L, old boy. L. As in loser."],
  br: [null, 'The masonry is listed, you know.', 'Straight lines. Even you can manage straight lines.'],
};
/** A queen made from a pawn greets you by how many queens that makes. Clips: s_<queen>_up<1-5>.mp3 */
export const ENCORES = {
  wq: ['Did you miss me, handsome?', 'Two queens? You lucky dog!', "Three of me? Now you're just being greedy.", 'Four queens! Somebody warn the Navy.', "I've lost count, darling. Keep 'em coming!"],
  bq: ['One has returned. Do stand up straight.', 'Two queens? You lucky devil.', 'Three of us. We shall need more tea.', 'Four queens. Now you are simply showing off.', 'Do stop, dear. The palace is full!']
};
const PATIENCE = 3; // pick-ups it will put up with; the next one, and every second one after that, gets a remark
const MOOD = ['funny', 'angry', 'bold', 'funny'], WAIT = { off: null, some: [20, 36], lots: [8, 16] }, IDLE = 2;
/** A full deck is a noisy one: how much shorter the silences are with this many still aboard. */
export const crowd = pieces => { const n = pieces.filter(p => !p.dead).length; return n > 24 ? .45 : n > 16 ? .62 : n > 10 ? .8 : 1; };
/** Everything one piece can say: { id, text } for when it is poked once too often, and { id, text, mood } for when it feels like talking. */
export function lines(P) {
  if (P.type === 'p') { const c = CREW[P.color][P.who], k = P.key + 'abcdefgh'[P.who]; return { lift: c.lift.map((text, i) => ({ id: k + (i + 7), text })), say: c.say.map((text, i) => ({ id: k + (i + 1), text, mood: MOOD[i] })).filter(l => l.text) }; }
  return { lift: QUIPS[P.key].map((text, i) => ({ id: P.key + (i + 1), text })).filter(l => l.text), say: COURT[P.key].map((text, i) => ({ id: `${P.key}_say${i + 1}`, text, mood: MOOD[i] })).filter(l => l.text) };
}
export class Quips {
  /** names: what to call each kind of piece; pawns have names of their own. */
  constructor(audio, names = {}) { this.audio = audio; this.names = names; this.P = null; this.n = 0; this.turn = {}; this.until = 0; this.talk = 'some'; this.next = null; this.told = new Map(); this.last = null; this.el = document.createElement('div'); this.el.id = 'quip'; this.el.hidden = true; this.el.setAttribute('role', 'status'); document.body.append(this.el); }
  name(P) { return P.type === 'p' ? CREW[P.color][P.who].name : this.names[P.key] || ''; }
  /** A piece was poked. ply: moves played so far, so a real move starts the count again. */
  pick(P, ply) {
    if (!P) return null; if (P !== this.P || ply !== this.ply) { this.P = P; this.ply = ply; this.n = 0; } this.n++; const L = lines(P).lift;
    if (this.n === PATIENCE) for (const l of L) if (this.audio.ctx) this.audio._quip(l.id);
    if (this.n <= PATIENCE || (this.n - PATIENCE) % 2 === 0) return null;
    const k = P.key + (P.who ?? ''), i = this.turn[k] = ((this.turn[k] ?? Math.floor(Math.random() * L.length) - 1) + 1) % L.length; this.say(P, L[i]); return L[i].text;
  }
  say(P, l) { const b = document.createElement('b'); b.textContent = this.name(P); this.who = P; const d = document.createElement('i'); d.className = 'dots'; d.append(...[0, 1, 2].map(() => document.createElement('u'))); this.el.replaceChildren(b, l.text, d); this.el.className = P.color === 'w' ? 'pirate' : 'navy'; this.el.hidden = false; this.el.style.animation = 'none'; void this.el.offsetWidth; this.el.style.animation = ''; this.until = performance.now() + 1800 + l.text.length * 55; this.audio.quip(l.id, P); }
  hush(soft) { if (!soft) { this.P = null; this.n = 0; } if (this.el.hidden) return; this.el.hidden = true; this.who = null; this.audio.quip(null); }
  /** Now and then somebody says something nobody asked for. ahead: pirates' lead in pawns. busy: somebody else is talking, or it is not the moment. */
  chat(now, pieces, ahead, busy) {
    const W = WAIT[this.talk]; if (!W) return null; if (this.next === null || busy) { this.next = Math.max(this.next ?? 0, now + (this.next === null ? 6000 : IDLE * 1000)); return null; } if (now < this.next || !this.el.hidden || this.bonds?.waiting) return null;
    this.next = now + (W[0] + Math.random() * (W[1] - W[0])) * 1000 * crowd(pieces); const L = pieces.filter(p => !p.dead && !p.busy && p.root.visible && !p.stash), turns = p => Math.floor((this.told.get(this.name(p) + p.color)?.n || 0) / (this.bonds?.heat(p) || 1)), few = Math.min(...L.map(turns)), M = L.filter(p => turns(p) === few && p !== this.last), P = (M.length ? M : L)[Math.floor(Math.random() * (M.length || L.length))]; if (!P) return null;
    return Math.random() < .5 && this.bonds?.natter(pieces) ? true : this.pipe(P, ahead, pieces);
  }
  /** This one says a line it has not said lately, to suit how the game is going for its side. */
  pipe(P, ahead = 0, pieces = []) {
    const key = this.name(P) + P.color, T = this.told.get(key) || { n: 0, used: [] }, alive = pieces.filter(p => !p.dead), all = lines(P).say.filter(l => !TRUE[l.id] || TRUE[l.id](P, alive, this.deck?.() || {})), at = P.key === 'wr' && alive.length ? inTheWay(P, alive) : undefined; if (at !== undefined) { const k = at && (at.type === 'p' ? 'abcdefgh'[at.who].replace('b', 'pb') : at.type), i = Math.floor(Math.random() * CLEAR.length); all.push(at ? { id: `block_wr_${k}`, text: BLOCKED[k], mood: 'angry' } : { id: `clear_wr${i + 1}`, text: CLEAR[i], mood: 'bold' }); }
    const lead = P.color === 'w' ? ahead : -ahead, want = lead < -1 ? 'angry' : lead > 1 ? 'bold' : 'funny'; if (T.used.length >= all.length) T.used = T.used.slice(-1);
    const left = all.filter(l => !T.used.includes(l.id)), fit = left.filter(l => l.mood === want), pool = fit.length && Math.random() < .6 ? fit : left, pickd = pool[Math.floor(Math.random() * pool.length)];
    T.n++; T.used.push(pickd.id); this.told.set(key, T); this.last = P; this.say(P, pickd); if (at && pickd.id.startsWith('block')) this.bonds?.looks.set(at, { at: P, t: 0, secs: 3 }); this.el.classList.add('chat'); return pickd;
  }
  /** Keeps the bubble over its speaker. v: a scratch vector. */
  tick(cam, v, quiet) {
    if (this.el.hidden) return; if (quiet || performance.now() > this.until || this.who.stash) { this.el.hidden = true; this.who = null; if (quiet) this.audio.quip(null); return; }
    const q = this.who; v.copy(q.pos); v.y += (q.mark.position.y - .55) * q.root.scale.y; v.project(cam); const w = this.el.offsetWidth / 2 + 8, h = this.el.offsetHeight + 20; this.el.style.transform = `translate(${Math.min(innerWidth - w, Math.max(w, (v.x + 1) / 2 * innerWidth))}px,${Math.max(h, (1 - v.y) / 2 * innerHeight)}px) translate(-50%,-100%)`;
  }
}
