// Achievements, and the kills they earn. What a piece has done comes from career.js, so old games count; the rest is counted here at the end of each game.
import { PAWNKILLS, WAYS } from './pawnkills.js?v=1';

/** While the game is being worked on every kill is open to everybody. false: they have to be earned. */
export const TESTING = true;
const KEY = 'bb-feats', FILES = 'abcdefgh', HOME = { k: ['e'], q: ['d'], r: ['a', 'h'], b: ['c', 'f'], n: ['b', 'g'] }, MEN = { wk: 'Captain Calico', wq: 'Anne Bonny', wr: 'your pirate castles', wn: 'your pirate knights', wb: 'your pirate bishops', bk: 'the Admiral', bq: 'the Queen', br: 'your Navy castles', bn: 'your Navy knights', bb: 'your Navy bishops' };
const LADS = { w: ['Fenwick', 'Gibbens', 'Mary Read', 'Israel Hands', 'Dandy Will', 'Pip Morton', 'Red Owen', 'Two-Teeth Tom'] };
/** The name a kill goes by in the lock: a pawn's is his colour and number, an officer's his key and the scene. */
export const killId = (P, K) => P.type === 'p' ? P.color + P.who : P.key + K[2];
const takes = (n, who) => `Take ${n} ${n === 1 ? 'piece' : 'pieces'} with ${who}`;
const pawns = ['w', 'b'].flatMap(c => PAWNKILLS[c].map((K, i) => ({ id: 'k_' + c + i, kind: c === 'w' ? 'pirate' : 'navy', name: K[0], how: takes(2 + (i % 2), c === 'w' ? LADS.w[i] : `your Navy ${FILES[i]}-pawn`), at: [c + FILES[i], 2 + (i % 2)], gives: c + i })));
const PRICE = { k: [3], q: [10], r: [10], n: [8], b: [6, 12] };
const officers = Object.entries(WAYS).flatMap(([key, W]) => W.filter(Boolean).map((K, i) => ({ id: 'k_' + key + K[2], kind: key[0] === 'w' ? 'pirate' : 'navy', name: K[0], how: takes(PRICE[key[1]][i], MEN[key]), at: [key, PRICE[key[1]][i]], gives: key + K[2] })));
const deed = (id, name, how, stat, n = 1) => ({ id, kind: 'deed', name, how, at: [stat, n] });
export const feats = [
  deed('first', 'First Blood', 'Take a piece', 'kills'), deed('hundred', 'Butcher\'s Apprentice', 'Take 100 pieces', 'kills', 100), deed('five', 'Master Butcher', 'Take 500 pieces', 'kills', 500), deed('thousand', 'The Sea Ran Red', 'Take 1,000 pieces', 'kills', 1000),
  deed('calico1', 'Hat in Hand', 'Beat Calico', 'calico'), deed('calico5', 'Thorn in His Beard', 'Beat Calico 5 times', 'calico', 5), deed('calico25', 'Captain Now', 'Beat Calico 25 times', 'calico', 25),
  deed('wins25', 'Old Salt', 'Win 25 games', 'wins', 25), deed('streak5', 'Following Wind', 'Win 5 in a row', 'streak', 5), deed('turncoat', 'Turncoat', 'Win as the pirates and as the Navy', 'sides', 2), deed('friend', 'Nothing Personal', 'Beat a friend online', 'online'),
  deed('quick', 'Gone by Breakfast', 'Win in 20 moves or fewer', 'quick'), deed('long', 'The Long Watch', 'Win a game of 60 moves or more', 'long'), deed('bath', 'Mind Your Footing', 'Win in Bloodbath', 'bath'), deed('handsoff', 'No Regrets', 'Win 5 games without a take-back', 'pure', 5),
  deed('sweep', 'Nobody Left to Bury', 'Win with no enemy but their king', 'sweep'), deed('lonely', 'Last Man Standing', 'Win with three of your own or fewer', 'lonely'), deed('david', 'Little Fish, Big Fish', 'Take a queen with a pawn', 'david'), deed('king', 'Hands-On Management', 'Take 3 pieces with your king in one game', 'kingly'),
  deed('passant', 'In Passing', 'Take a pawn en passant', 'passant'), deed('queens', 'Two Queens, You Lucky Dog', 'Have two queens on deck', 'queens'), deed('under', 'Wrong Hat', 'Promote to something other than a queen', 'under'), deed('smother', 'Nowhere to Run', 'Mate with a knight 3 times', 'nmate', 3), deed('pawnmate', 'Worst Day of His Life', 'Mate with a pawn', 'pmate'),
  ...officers, ...pawns
];
const count = n => Number.isSafeInteger(n) && n > 0 ? n : 0;
/** What one game adds. moves: chess.js verbose history. over: { won, side, mode, backs, bath, board }, board: pieces left, e.g. { w: 5, b: 1 }. */
export function reckon(moves, over) {
  const r = {}, me = over.side, mine = moves.filter(m => m.color === me), last = moves.at(-1), won = over.won === true; let q = 1;
  for (const m of moves) { if (m.color === me) { if (m.promotion === 'q') q++; if (m.piece === 'p' && m.captured === 'q') r.david = 1; if (m.flags?.includes('e')) r.passant = 1; if (m.promotion && m.promotion !== 'q') r.under = 1; if (q > 1) r.queens = 2; } else if (m.captured === 'q') q--; }
  if (r.queens) r.queens = 1; if (mine.filter(m => m.piece === 'k' && m.captured).length >= 3) r.kingly = 1; if (!won) return r;
  r.wins = 1; if (over.mode === 'three' || over.mode === 'fight') r.calico = 1; if (over.mode === 'online') r.online = 1; if (mine.length <= 20) r.quick = 1; if (mine.length >= 60) r.long = 1; if (over.bath) r.bath = 1; if (over.backs === 0) r.pure = 1;
  if (over.board) { if (over.board[me === 'w' ? 'b' : 'w'] === 1) r.sweep = 1; if (over.board[me] <= 3) r.lonely = 1; } if (last?.color === me && last.san?.endsWith('#')) { const p = last.promotion || last.piece; if (p === 'n') r.nmate = 1; if (p === 'p') r.pmate = 1; } return r;
}
/** Kills by man and by kind, from a career's { w: {a2: [kills, ..]}, b: {..} }. */
export function butchery(me) {
  const r = { kills: 0 }; for (const c of 'wb') { const back = c === 'w' ? '1' : '8', front = c === 'w' ? '2' : '7', S = me[c] || {}, k = s => S[s]?.[0] || 0; for (const s in S) r.kills += k(s); for (const f of FILES) r[c + f] = k(f + front); for (const t in HOME) r[c + t] = HOME[t].reduce((n, f) => n + k(f + back), 0); }
  return r;
}
export class Feats {
  constructor() { let d; try { d = JSON.parse(localStorage.getItem(KEY)); } catch { /* nothing kept */ } this.n = {}; for (const k in d?.n || {}) this.n[k] = count(d.n[k]); this.sides = ['w', 'b'].filter(c => d?.sides?.includes?.(c)); this.got = feats.filter(f => d?.got?.includes?.(f.id)).map(f => f.id); this.seen = this.got.filter(i => d?.seen?.includes?.(i)); this.body = { kills: 0 }; this.testing = TESTING; }
  save() { try { localStorage.setItem(KEY, JSON.stringify({ n: this.n, sides: this.sides, got: this.got, seen: this.seen })); } catch { /* private mode */ } }
  has(f) { const k = f.at[0]; return Math.min(f.at[1], k === 'sides' ? this.sides.length : count(this.body[k]) || count(this.n[k])); }
  /** Anything newly done? me: what your side has done in every game so far. */
  check(me) { if (me) this.body = butchery(me); const fresh = feats.filter(f => !this.got.includes(f.id) && this.has(f) >= f.at[1]); this.got.push(...fresh.map(f => f.id)); if (fresh.length) this.save(); return fresh; }
  /** The end of a game. counts: false for study, puzzles and games against yourself, where only the killing is remembered. */
  game(moves, over, me, counts = true) { if (counts) { for (const [k, v] of Object.entries(reckon(moves, over))) this.n[k] = count(this.n[k]) + v; const w = over.won === true; this.n.run = w ? count(this.n.run) + 1 : 0; this.n.streak = Math.max(count(this.n.streak), this.n.run); if (w && !this.sides.includes(over.side)) this.sides.push(over.side); this.save(); } return this.check(me); }
  /** May this one be used? Theirs always may: you have to see it to want it. */
  open(id) { return this.testing || this.got.some(g => feats.find(f => f.id === g)?.gives === id); }
}
