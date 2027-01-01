// What every piece has done for you, game after game: kills, what they were worth, and how often it died. Friendships and favourites come from this (bonds.js).
// me = the side you play, foe = the side against you. A piece is known by the square it starts on, so the e2 pawn is the same lad in every game.
const KEY = 'bb-career', VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, F = 'abcdefgh', blank = () => ({ me: { w: {}, b: {} }, foe: { w: {}, b: {} }, games: 0 }), copy = o => JSON.parse(JSON.stringify(o));
const add = (...L) => { const r = {}; for (const S of L) for (const k in S) { const t = r[k] ||= [0, 0, 0]; for (let i = 0; i < 3; i++) t[i] += S[k][i] || 0; } return r; };
/** One game so far. at: where each piece started, by the square it is on now. w, b: start square -> [kills, worth, deaths]. */
export function tally(history) {
  const at = {}, T = { w: {}, b: {}, at }, of = (c, h) => T[c][h] ||= [0, 0, 0]; for (const f of F) for (const r of '1278') at[f + r] = f + r;
  for (const m of history) {
    const h = at[m.from] ?? m.from, o = m.color === 'w' ? 'b' : 'w'; if (m.captured) { const s = m.flags.includes('e') ? m.to[0] + m.from[1] : m.to, v = at[s] ?? s, t = of(m.color, h); t[0]++; t[1] += VAL[m.captured]; of(o, v)[2]++; delete at[s]; }
    delete at[m.from]; at[m.to] = h; if (m.flags.includes('k') || m.flags.includes('q')) { const k = m.flags.includes('k'), r = m.to[1], a = (k ? 'h' : 'a') + r; at[(k ? 'f' : 'd') + r] = at[a] ?? a; delete at[a]; }
  } return T;
}
export class Career {
  /** seed: totals from games played elsewhere. mine: what has happened here. base: mine when this game began, so saving twice never counts twice. */
  constructor() {
    this.seed = blank(); this.mine = blank(); this.live = tally([]); this.mode = 'w'; try { this.mine = { ...blank(), ...JSON.parse(localStorage.getItem(KEY)) }; } catch { /* nothing kept */ } this.base = copy(this.mine);
    this.ready = /^(localhost|127\.)/.test(location.hostname) ? fetch('career.local.json').then(r => r.ok ? r.json() : null).then(d => { if (d?.me) { this.seed = { ...blank(), ...d }; this.onseed?.(); } }).catch(() => {}) : Promise.resolve();
  }
  begin(mode) { this.mode = mode; this.base = copy(this.mine); this.live = tally([]); }
  update(history) { this.live = tally(history); return this.live; }
  home(sq) { return this.live.at[sq] ?? sq; }
  side(c) { return this.mode === c || this.mode === '2' ? 'me' : 'foe'; }
  /** Everything colour c has ever done, this game included. */
  sum(c) { const s = this.side(c); return add(this.seed[s][c], this.base[s][c], this.live[c]); }
  /** Keep this game. plies: how long it has been; a handful of moves is not a game. */
  save(plies) { if (this.mode === '2' || plies < 12) return; const m = copy(this.base); for (const c of 'wb') m[this.side(c)][c] = add(m[this.side(c)][c], this.live[c]); m.games = (m.games || 0) + 1; this.mine = m; try { localStorage.setItem(KEY, JSON.stringify(m)); } catch { /* private mode */ } }
  forget() { this.seed = blank(); this.mine = blank(); this.base = blank(); }
}
const ROOM = [4, 3, 3, 2, 2, 1, 1, 0], ENOUGH = 4;
/** Who is friends with whom in colour c. S: sum(c). old: the mates they start with. The deadliest are the most popular; somebody who has never hurt anyone may have nobody at all. */
export function circle(c, S, old) {
  const row = c === 'w' ? '2' : '7', of = f => S[f + row] || [0, 0, 0], rank = [...F].sort((a, b) => of(b)[0] - of(a)[0] || of(b)[1] - of(a)[1] || F.indexOf(a) - F.indexOf(b)), total = rank.reduce((n, f) => n + of(f)[0], 0), friends = Object.fromEntries([...F].map(f => [f, []]));
  if (total < ENOUGH) { for (const f of F) friends[f].push(old[f]); return { rank, friends, known: false, of }; }
  const room = Object.fromEntries(rank.map((f, i) => [f, of(f)[0] ? Math.max(1, ROOM[i]) : Math.min(1, ROOM[i])])), score = (a, b) => 16 - rank.indexOf(a) - rank.indexOf(b) + (old[a] === b ? 6 : 0), P = []; for (let i = 0; i < 8; i++) for (let j = i + 1; j < 8; j++) P.push([F[i], F[j]]);
  P.sort((x, y) => score(...y) - score(...x)); for (const [a, b] of P) if (friends[a].length < room[a] && friends[b].length < room[b]) { friends[a].push(b); friends[b].push(a); }
  for (const f of F) if (room[f] && !friends[f].length && f !== rank[0]) { friends[f].push(rank[0]); friends[rank[0]].push(f); } for (const f of F) friends[f].sort((a, b) => score(f, b) - score(f, a)); return { rank, friends, known: true, of };
}
/** The nearest piece of its own side standing between a castle and the enemy. null: a clear shot. undefined: the sea is in front of it. */
export function inTheWay(P, pieces) { const d = P.color === 'w' ? 1 : -1, f = P.sq[0]; if (P.sq[1] === (d > 0 ? '8' : '1')) return undefined; for (let r = +P.sq[1] + d; r >= 1 && r <= 8; r += d) { const q = pieces.find(p => !p.dead && p.sq === f + r); if (q) return q.color === P.color ? q : null; } return null; }
