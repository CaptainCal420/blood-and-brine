// Who is close to whom, what they say to each other, and how they take it when somebody dies. Clips: quips/s_<id>.mp3
import { ease, clamp } from './util.js'; import { circle } from './career.js?v=1';
import { CALL, MOURN, PRAISE, THANKS, PAL, AYE, LONE, LOVE, LOSS, banterClips } from './banter.js?v=2';
const F8 = 'abcdefgh';
/** Best mates among the pawns, by starting file, both ways round. */
const PAIRS = { w: ['ah', 'bf', 'cd', 'eg'], b: ['ah', 'bc', 'dg', 'ef'] };
export const MATES = { w: {}, b: {} }; for (const c of 'wb') for (const [x, y] of PAIRS[c]) { MATES[c][x] = y; MATES[c][y] = x; }
/** Kings and queens barely notice the ranks, except for one each. */
export const PET = { wk: 'f', wq: 'c', bk: 'e', bq: 'g' };
/** mate: their best mate is dead. any: one of the other pawns is dead. cheer: another pawn made a kill. won: they made it themselves. */
export const FEEL = {
  wa: ['Tom! You still owed me a biscuit, you old fool.', 'Another young one gone. It should have been me. Again.', "That's how we did it in my day!", 'Still got it. Ow. Still got it.'],
  wb: ['Pip? Pip? Gibbens not hungry any more.', "That was Gibbens's friend. Gibbens remember your face.", 'Hooray! Gibbens hug you later. Gently.', 'Gibbens sorry. Gibbens not very sorry.'],
  wc: ["Hands! You promised you'd die last!", 'That was one of mine. Gerald, take a note.', "Ooh, messy! I'm so proud!", 'Gerald says thank you for having us.'],
  wd: ['They took Mary. Now I have a reason.', 'One less at supper. I felt something. I did not enjoy it.', 'Good. I nearly smiled.', 'I told him this would happen. In the dream.'],
  we: ['Owen! Who am I supposed to argue with now?', 'No! Not one of ours! Not before the party!', 'Beautiful! I taught them that.', "Sorry, love. Didn't even mess my hair."],
  wf: ['Gibbens? Get up, Gibbens. Please get up.', 'That was nearly me. That was very nearly me!', 'We got one? We got one!', "I did it? I did it! I'm so sorry!"],
  wg: ['Fernon! Nobody kills Fernon but me!', 'Right! Who did that? Who did that?', 'Yes! Hit him again!', "That's for looking at me!"],
  wh: ['Fenwick? He always came back before.', 'Save me a seat down there, shipmate.', "That's my crew! Look at 'em go!", 'I bit him. Tasted of powder.'],
  ba: ['Boston! He was awful. I shall miss him terribly.', 'One of our own! Somebody fetch a lawyer!', 'Jolly good! I helped, by watching.', 'Father will hear of this. Good news, for once.'],
  bb: ['Not young Ned. He had letters to send.', 'Another one gone. They keep getting younger.', 'Well struck! Who was that? Well struck anyway!', 'Slow and steady, you rascal.'],
  bc: ["Mr Wilkins? Who will tell me it's going to be fine?", 'Oh no. Oh no. We had breakfast together!', 'We got one! Can we go home now?', 'I had my eyes shut! Did I win?'],
  bd: ['Private Bob. Best man I ever served with.', 'Close ranks. I have something in my eye. It is dust.', 'Adequate. That is the highest praise I have.', 'Target dismissed.'],
  be: ["Hugh? You hadn't finished the poem!", 'But, I made them a sandwich.', 'Did you see that? That was brilliant! Do it again!', 'I did a war! I did an actual war!'],
  bf: ['Oh, Dudley. Nothing rhymes with Dudley.', 'Goodnight, brave friend. I shall write you a better ending.', 'Magnificent! I am putting that in verse two!', 'Forgive me. You were a very good rhyme.'],
  bg: ['Sergeant! He knew. He always knew, and he never told.', 'I am not crying. Men do not cry. Pass the hanky.', 'Well done, fellow man!', 'And I never even chipped a nail. I mean, a tooth.'],
  bh: ['Percy? Come on, buddy. I was only teasing.', 'That one was a friend. This just got personal.', "Now that's what I call a party!", 'Nothing personal, pal. Well. A little.']
};
/** The high and mighty, on losing the one pawn they care about; and bishops and knights on losing their twin. */
export const GRIEF = {
  wk: ["Pip! Not my little buddy! I'll drink this sea dry to find who did that!", 'He was scared every single day, and he came anyway. Bravest of the lot of ye.', "They got my little buddy. Burn their wigs. All of 'em."],
  wq: ["Mary was mine. You'll wish she got to you first."], bk: ['Not Dudley! He had saved me a sandwich.'], bq: ['Private Bob was the finest lady in the fleet.'],
  wb: ['Brother. I still hear his bones.'], wn: ['He still owes me a horse!'], bb: ['He had the other half of the map.'], bn: ['His poor horse. And him, I suppose.']
};
/** Little conversations: [who, line, who, line]. A line of '' is answered with a look. */
export const TALK = [
  ['wb', 'Pip sit on shoulder of Gibbens. See better.', 'wf', "It's much less frightening up there."], ['wf', 'Gibbens? If they come, do I run?', 'wb', 'Pip stand behind Gibbens. Everyone stand behind Gibbens.'],
  ['wa', 'Remember the battle of Tortuga, Tom?', 'wh', 'Remember it? I lost these teeth in it!'], ['wh', 'How old are you, Fenwick?', 'wa', 'I was a cabin boy when the sea was a puddle.'],
  ['wc', "Smile, Hands. It's a lovely day for it.", 'wd', 'This is my smile, Mary.'], ['wd', 'I made you a necklace. It is mostly teeth.', 'wc', 'Oh, Hands! You remembered my birthday!'],
  ['we', "You've got something on your face, Owen. Oh. It's your face.", 'wg', 'Say that again, pretty boy!'], ['wg', "If you get killed, Fernon, I'll kill you!", 'we', 'Aw. You do care.'],
  ['wf', 'Captain? Am I doing all right?', 'wk', "You're doin' grand, Pip. Stay close to me."], ['wk', "Where's my little buddy? Sound off, Pip!", 'wf', 'Here, Captain! Still alive, Captain!'], ['wc', 'Anne! I saved you the big one!', 'wq', ''],
  ['bc', 'Mr Wilkins, does it hurt?', 'bb', 'Only when it rains, lad. Only when it rains.'], ['bb', "Chin up, Ned. I've been frightened for sixty years.", 'bc', 'That does help, sir. Thank you, sir.'],
  ['bd', 'Private Bob. Your moustache is upside down.', 'bg', 'It is the fashion, Sergeant.'], ['bg', "You won't tell anyone, will you, Sergeant?", 'bd', 'Tell them what, Private? I see a fine soldier.'],
  ['be', 'Write one about me, Hugh!', 'bf', 'There once was a Dudley. It needs work.'], ['bf', 'Dudley, what rhymes with doom?', 'be', 'Room! Broom! Mushroom!'],
  ['ba', 'Do they have butlers in Boston?', 'bh', 'We had one. He jumped in the harbor.'], ['bh', 'Hey, Percy, carry my bag?', 'ba', 'I have never carried anything in my life.'],
  ['be', "Admiral! Admiral! I'm holding the line, sir!", 'bk', ''], ['bg', 'Lovely crown, Your Majesty. From one chap to, never mind.', 'bq', '']
];
/** 'wf' is Pip, 'wk' the pirate king: files stop at h, so the letters never clash. */
const key = id => 'kq'.includes(id[1]) ? [id[0], id[1]] : [id[0], 'p', 'abcdefgh'.indexOf(id[1])];
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), KEEP = 20000;
export const clipsOf = () => [...Object.keys(FEEL).flatMap(k => FEEL[k].map((t, i) => [`feel_${k}${i + 1}`, t])), ...Object.keys(GRIEF).flatMap(k => GRIEF[k].map((t, i) => [`grief_${k}${i + 1}`, t])), ...TALK.flatMap(([, a, , b], i) => [[`talk_${i + 1}a`, a], ...(b ? [[`talk_${i + 1}b`, b]] : [])]), ...banterClips(MATES).map(x => x.slice(0, 2))];
/** A written conversation only happens between friends, or a royal and their favourite. */
const close = (B, a, b) => { if (a[0] !== b[0]) return false; if ('kq'.includes(a[1])) [a, b] = [b, a]; return 'kq'.includes(b[1]) ? B.pet(b) === a[1] : B.ring(a[0]).friends[a[1]].includes(b[1]); };
export class Bonds {
  constructor(quips) { this.q = quips; this.queue = []; this.feels = new Map(); this.looks = new Map(); this.used = []; this.turn = {}; this.pieces = []; this.rings = {}; this.career = null; }
  clear() { for (const P of this.feels.keys()) if (!P.busy) P.pos.y = 0; this.queue = []; this.feels.clear(); this.looks.clear(); }
  find(c, t, who) { return this.pieces.find(p => p.color === c && p.type === t && !p.dead && (who === undefined || p.who === who)); }
  who(id) { const [c, t, w] = key(id); return this.find(c, t, w); }
  say(P, id, text, o = {}) { if (!P) return; if (this.queue.length > 2) this.queue.shift(); this.queue.push({ P, id, text, at: performance.now(), ...o }); if (this.q.audio.ctx && this.q.talk !== 'off') this.q.audio._quip(id); }
  feel(P, kind, secs) { if (P) this.feels.set(P, { kind, t: 0, secs }); }
  /** V has been taken by A. Everybody close to either of them has feelings about it. */
  fell(V, A, pieces) {
    this.pieces = pieces.filter(p => p !== V && !p.dead); this.queue = []; const c = V.color, pawns = s => this.pieces.filter(p => p.type === 'p' && p.color === s), any = L => L[Math.floor(Math.random() * L.length)], F = 'abcdefgh', said = () => this.queue.length;
    const was = this.pet(A.color + 'k'), mob = this.ring(c); this.refresh();
    if (V.type === 'p') {
      const f = F[V.who], pals = mob.friends[f].map(x => this.find(c, 'p', F.indexOf(x))).filter(Boolean), mate = pals[0]; for (const p of pawns(c)) this.feel(p, 'grief', p === mate ? 7 : pals.includes(p) ? 5 : 2.5);
      for (const r of ['k', 'q']) if (mob.pet[r] === f) { const k = c + r, R = this.find(c, r); if (R) { this.feel(R, 'grief', 7); if (PET[k] === f) { const G = GRIEF[k], i = this.turn[k] = ((this.turn[k] ?? Math.floor(Math.random() * G.length)) + 1) % G.length; this.say(R, `grief_${k}${i + 1}`, G[i]); } else this.say(R, r === 'k' && c === 'w' ? `loss_wk_${f}` : `loss_${k}`, r === 'k' && c === 'w' ? LOSS.wk[f] : LOSS[k]); } }
      if (mate) { const m = F[mate.who]; if (MATES[c][m] === f) this.say(mate, `feel_${c + m}1`, FEEL[c + m][0]); else this.say(mate, `mate_${c + m + f}`, `${CALL[c + f]}! ${MOURN[c + m]}`); } else if (!said()) { const p = any(pawns(c)); if (p) this.say(p, `feel_${c + F[p.who]}2`, FEEL[c + F[p.who]][1]); }
    } else if (V.type === 'b' || V.type === 'n') { const T = this.find(c, V.type); if (T) { this.feel(T, 'grief', 7); this.say(T, `grief_${c + V.type}1`, GRIEF[c + V.type][0]); } }
    const s = A.color, sad = said(), ours = this.ring(s); if (A.type === 'p') {
      const a = F[A.who], K = this.find(s, 'k'), top = ours.known && ours.pet.k === a; for (const p of pawns(s)) this.feel(p, 'joy', p === A ? 3.2 : ours.friends[a].includes(F[p.who]) ? 2.6 : 1.6);
      if (top && s === 'w' && K && sad < 2 && (was !== a || Math.random() < .5)) { this.say(K, `love_wk_${a}`, LOVE[a], { to: A }); this.say(A, `thx_w${a}`, THANKS['w' + a], { to: K }); }
      else { const pals = pawns(s).filter(p => p !== A && ours.friends[a].includes(F[p.who])), own = !pals.length || Math.random() < .5, p = own ? this.pieces.includes(A) && A : any(pals); if (p && (!sad || this.q.talk === 'lots' || Math.random() < .5)) this.say(p, `feel_${s + F[p.who]}${own ? 4 : 3}`, FEEL[s + F[p.who]][own ? 3 : 2]); }
    }
    else { if (A.type === 'b' || A.type === 'n') { const T = this.pieces.find(p => p !== A && p.key === A.key); this.feel(A, 'joy', 2); this.feel(T, 'joy', 2); } if (!sad && ours.known && this.top(s) === A && Math.random() < .5) this.praise(s); }
  }
  /** Friends, favourites and standing for one colour, from your record. */
  ring(c) { return this.rings[c] ||= (() => { const R = circle(c, this.career ? this.career.sum(c) : {}, MATES[c]); R.pet = R.known ? { k: R.rank[0], q: R.rank[1] } : { k: PET[c + 'k'], q: PET[c + 'q'] }; R.sum = this.career ? this.career.sum(c) : {}; return R; })(); }
  pet(k) { return this.ring(k[0]).pet[k[1]]; }
  /** Your record has changed: everything is worked out afresh. */
  refresh() { this.rings = {}; }
  worth(P) { return this.ring(P.color).sum[P.born || P.sq]?.[1] || 0; }
  /** Whoever alive has done the most damage for colour c, once anybody has done any worth mentioning. */
  top(c) { const L = this.pieces.filter(p => p.color === c && !p.dead).sort((a, b) => this.worth(b) - this.worth(a)); return L[0] && this.worth(L[0]) >= 3 ? L[0] : null; }
  /** How often somebody gets to talk: the deadliest up to two and a half times as much as those who have done nothing. */
  heat(P) { const s = this.ring(P.color).sum, m = Math.max(1, ...Object.values(s).map(x => x[1])); return 1 + 1.5 * this.worth(P) / m; }
  praise(c) { const T = this.top(c), R = this.ring(c); if (!T || !R.known) return null; const L = this.pieces.filter(p => p.color === c && p.type === 'p' && p !== T && !p.dead), near = T.type === 'p' ? L.filter(p => R.friends[F8[T.who]].includes(F8[p.who])) : [], M = near.length ? near : L, P = M[Math.floor(Math.random() * M.length)]; if (!P) return null; const k = c + F8[P.who]; this.say(P, `praise_${k}`, PRAISE[k], { to: T }); if (T.type === 'p') this.say(T, `thx_${c + F8[T.who]}`, THANKS[c + F8[T.who]], { to: P }); return true; }
  love() { const R = this.ring('w'), K = this.find('w', 'k'), P = R.known && this.find('w', 'p', F8.indexOf(R.pet.k)); if (!K || !P) return null; this.say(K, `love_wk_${R.pet.k}`, LOVE[R.pet.k], { to: P }); this.say(P, `thx_w${R.pet.k}`, THANKS['w' + R.pet.k], { to: K }); return true; }
  pal(c) { const R = this.ring(c), L = this.pieces.filter(p => p.color === c && p.type === 'p' && !p.dead), P = L.flatMap(a => L.filter(b => b !== a && R.friends[F8[a.who]].includes(F8[b.who])).map(b => [a, b])), x = P[Math.floor(Math.random() * P.length)]; if (!x) return null; const [a, b] = x, i = c + F8[a.who], j = c + F8[b.who]; this.say(a, `pal_${i}`, PAL[i], { to: b }); this.say(b, `aye_${j}`, AYE[j], { to: a }); return true; }
  lone(c) { const R = this.ring(c), L = R.known ? this.pieces.filter(p => p.color === c && p.type === 'p' && !p.dead && !R.friends[F8[p.who]].length) : [], P = L[Math.floor(Math.random() * L.length)]; if (!P) return null; const k = c + F8[P.who]; this.say(P, `lone_${k}`, LONE[k]); return true; }
  /** Small talk of whatever kind suits who is alive and how they are getting on. */
  natter(pieces) {
    this.pieces = pieces.filter(p => !p.dead); this.queue = []; const c = Math.random() < .5 ? 'w' : 'b', o = c === 'w' ? 'b' : 'w', kinds = [['praise', .27], ['love', .13], ['pal', .24], ['lone', .12], ['talk', .24]];
    while (kinds.length) { let r = Math.random() * kinds.reduce((n, k) => n + k[1], 0), i = 0; while (i < kinds.length - 1 && (r -= kinds[i][1]) > 0) i++; const [k] = kinds.splice(i, 1)[0]; if (k === 'talk' ? this.talk(pieces) != null : k === 'love' ? this.love() : this[k](c) || this[k](o)) return k; } return null;
  }
  /** Two who know each other have a word. Returns the conversation's number, or null if nobody suitable is left. */
  talk(pieces, n) {
    this.pieces = pieces.filter(p => !p.dead); const L = TALK.map((_, i) => i).filter(i => this.who(TALK[i][0]) && this.who(TALK[i][2]) && close(this, TALK[i][0], TALK[i][2])); if (!L.length) return null; let fresh = L.filter(i => !this.used.includes(i)); if (!fresh.length) { this.used = this.used.slice(-1); fresh = L.filter(i => !this.used.includes(i)); if (!fresh.length) fresh = L; } n ??= fresh[Math.floor(Math.random() * fresh.length)]; this.used.push(n);
    const [a, x, b, y] = TALK[n], A = this.who(a), B = this.who(b); if (!A || !B) return null; this.queue = []; this.say(A, `talk_${n + 1}a`, x, { to: B }); if (y) this.say(B, `talk_${n + 1}b`, y, { to: A, after: A }); return n;
  }
  /** busy: somebody else has the floor. */
  tick(dt, busy) {
    const now = performance.now(), q = this.q; while (this.queue.length && (now - this.queue[0].at > KEEP || this.queue[0].P.dead || this.queue[0].P.type !== 'bird' && !this.pieces.includes(this.queue[0].P) || q.talk === 'off')) this.queue.shift();
    if (!q.el.hidden) this.quiet = now; if (!busy && this.queue.length && q.el.hidden && now - (this.quiet || 0) > 250) { const l = this.queue.shift(); q.say(l.P, l); q.el.classList.add('chat'); if (this.queue[0]) this.queue[0].at = now; if (l.to) { const s = (q.until - now) / 1000 + 1; this.looks.set(l.P, { at: l.to, t: 0, secs: s }); this.looks.set(l.to, { at: l.P, t: 0, secs: s }); } }
    for (const [P, s] of this.looks) { s.t += dt; if (s.t > s.secs || P.dead || s.at.dead) { this.looks.delete(P); continue; } if (P.busy) continue; const w = ease.io(clamp(Math.min(s.t, s.secs - s.t) / .4)), a = clamp(wrap(Math.atan2(s.at.pos.x - P.pos.x, s.at.pos.z - P.pos.z) - P.root.rotation.y), -.95, .95); P.j.head.rotation.y += (a - P.j.head.rotation.y) * w; P.j.upper.rotation.y = P.pose.upper[1] + a * .3 * w; }
    for (const [P, s] of this.feels) { s.t += dt; const end = s.t > s.secs || P.dead; if (end || P.busy) { if (!P.busy) P.pos.y = 0; if (end) this.feels.delete(P); continue; } const w = ease.io(clamp(Math.min(s.t, s.secs - s.t) / .45)); if (s.kind === 'grief') { P.j.head.rotation.x += .38 * w; P.j.head.rotation.y += .08 * w * Math.sin(s.t * 2.6); P.j.upper.rotation.x += .12 * w; } else { const k = Math.abs(Math.sin(s.t * 7 + P.phase)); P.pos.y = .1 * k * w; P.j.head.rotation.x -= .09 * w; P.j.head.rotation.z += .05 * w * Math.sin(s.t * 5); } }
  }
  /** Somebody is about to speak, so nobody should start small talk. */
  get waiting() { return this.queue.length > 0; }
}
