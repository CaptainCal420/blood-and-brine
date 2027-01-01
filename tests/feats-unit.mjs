// Achievements: what counts, what does not, and every signature kill has exactly one way to earn it. node tests/feats-unit.mjs
import assert from 'node:assert/strict'; import { registerHooks } from 'node:module';
registerHooks({ resolve(id, ctx, next) { if (id === 'three' || id.startsWith('three/')) return next(new URL('../vendor/' + (id === 'three' ? 'three/three.module.min.js' : id), import.meta.url).href, ctx); return next(id, ctx); } });
const { feats, Feats, reckon, butchery } = await import('../src/feats.js'), { WAYS, PAWNKILLS } = await import('../src/pawnkills.js?v=1');
const gives = feats.map(f => f.gives).filter(Boolean), want = [...Object.entries(WAYS).flatMap(([k, W]) => W.filter(Boolean).map(K => k + K[2])), ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap(i => ['w' + i, 'b' + i])];
assert.deepEqual([...gives].sort(), [...want].sort()); assert.equal(new Set(feats.map(f => f.id)).size, feats.length); assert.equal(PAWNKILLS.w.length, 8); for (const f of feats) assert.ok(f.name && f.how && f.at[1] > 0, f.id);
const m = (color, piece, o = {}) => ({ color, piece, from: 'a2', to: 'a3', san: 'a3', flags: 'n', ...o }), G = [m('w', 'p', { captured: 'q' }), m('b', 'p'), m('w', 'p', { promotion: 'q' }), m('b', 'p'), m('w', 'n', { san: 'Nf7#' })];
const r = reckon(G, { won: true, side: 'w', mode: 'three', backs: 0, board: { w: 3, b: 1 } }); for (const k of ['david', 'queens', 'wins', 'calico', 'quick', 'pure', 'sweep', 'lonely', 'nmate']) assert.equal(r[k], 1, k); assert.equal(r.long, undefined);
assert.equal(reckon(G, { won: false, side: 'w' }).wins, undefined); assert.equal(reckon(G, { won: true, side: 'b' }).david, undefined); assert.equal(reckon([m('b', 'q', { captured: 'q' }), m('w', 'p', { promotion: 'q' })], { side: 'w' }).queens, undefined);
const me = { w: { a2: [2, 2, 0], d1: [10, 9, 0], c1: [3], f1: [3] }, b: {} }, B = butchery(me); assert.equal(B.kills, 18); assert.equal(B.wb, 6);
const F = new Feats(); F.testing = false; assert.ok(!F.open('w0')); assert.ok(F.game(G, { won: true, side: 'w', mode: 'three', backs: 0 }, me).length); for (const k of ['w0', 'wqkiss', 'wbboarding']) assert.ok(F.open(k), k); assert.ok(!F.open('wkfire') && !F.open('bbwrath')); assert.equal(F.check(me).length, 0);
const S = new Feats(); S.game(G, { won: true, side: 'w' }, me, false); assert.ok(!S.n.wins && S.got.includes('first')); F.testing = true; assert.ok(F.open('wkfire'));
console.log(`Feats checks passed: ${feats.length} achievements, ${gives.length} of them earn a kill`);
