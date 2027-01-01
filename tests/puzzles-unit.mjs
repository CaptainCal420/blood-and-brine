import assert from 'node:assert/strict';
import { test } from 'node:test';
import { Chess } from '../vendor/chess.js';
import { compact, dueRows, mistake, schedule, Puzzles } from '../src/puzzles.js?v=1';

const now = 1000, day = 86400000, fen = new Chess().fen();
const row = mistake(Chess, { fen, played: 'f3', best: 'e2e4' }, now);

test('canonical SAN, both sides and underpromotion survive storage', () => {
  assert.equal(row.best.san, 'e4');
  assert.equal(row.side, 'w');
  assert.deepEqual(mistake(Chess, JSON.parse(JSON.stringify(row)), now), row);
  const b = mistake(Chess, { fen: '7K/8/8/8/8/8/p7/7k b - - 0 1', played: 'a1=Q', best: 'a2a1n' }, now);
  assert.equal(b.side, 'b');
  assert.deepEqual(b.best, { from: 'a2', to: 'a1', promotion: 'n', san: 'a1=N' });
  assert.equal(mistake(Chess, { ...row, best: 'f2f3' }, now), null);
  assert.equal(mistake(Chess, { ...row, fen: 'broken' }, now), null);
});

test('duplicates preserve progress, most recent 200 unique positions remain', () => {
  const rows = Array.from({ length: 202 }, (_, i) => ({ fen: String(i), tries: 5 }));
  const result = compact([...rows, { fen: '201', tries: 0 }]);
  assert.deepEqual(result, rows.slice(2));
});

test('first tries advance through 3, 7, 21 days then retire', () => {
  let r = row;
  for (const days of [3, 7, 21]) {
    const start = r.due;
    r = schedule(r, true, 0, start);
    assert.equal(r.due, start + days * day);
    assert.deepEqual(dueRows([r], r.due - 1), []);
    assert.deepEqual(dueRows([r], r.due), [r]);
  }
  r = schedule(r, true, 0, r.due);
  assert.equal(r.due, null);
  assert.deepEqual(dueRows([r], Number.MAX_SAFE_INTEGER), []);
  assert.equal(row.tries, 0);
});

test('miss persists immediately and retry cannot earn a longer gap', () => {
  const miss = schedule({ ...row, streak: 2 }, false, 0, now);
  assert.equal(miss.due, now + day);
  const retry = schedule(miss, true, 1, now);
  assert.deepEqual([retry.tries, retry.solved, retry.streak, retry.due], [2, 1, 0, now + day]);
  assert.equal(schedule(retry, true, 0, retry.due).due, now + 4 * day);
});

test('alternate moves compare scores from the reply side and exclude the mistake', async () => {
  const scores = [20, 18, 20, 90];
  const p = Object.assign(Object.create(Puzzles.prototype), { current: row, Chess,
    g: { engine: { ok: true, _search: async () => ({ cp: scores.shift(), move: 'e7e5' }) } } });
  assert.equal(await p.equal(row, new Chess().move('f3')), false);
  assert.equal(await p.equal(row, new Chess().move('d4')), true);
  assert.equal(await p.equal(row, new Chess().move('a3')), false);
});

test('practice isolates the match, handles blocked storage and cleans up after a solve', async t => {
  const elements = new Map(), noop = () => {};
  const el = id => {
    if (!elements.has(id)) elements.set(id, { focus: noop, replaceChildren: noop, offsetWidth: 190 });
    return elements.get(id);
  };
  const globals = { document: { getElementById: el, body: { classList: { add: noop, remove: noop } } },
    MutationObserver: class { observe() {} }, addEventListener: noop, removeEventListener: noop,
    innerWidth: 1200, innerHeight: 800, localStorage: { getItem() { throw Error(); }, setItem() { throw Error(); } } };
  for (const [key, value] of Object.entries(globals)) {
    const old = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, value });
    t.after(() => old ? Object.defineProperty(globalThis, key, old) : delete globalThis[key]);
  }
  const original = new Chess(), pieces = [{ root: { visible: true } }];
  const g = { chess: original, pieces, mode: 'b', pov: 'b', markMode: 'classic', level: 5, epoch: 0,
    net: { on: true }, dir: {}, endings: {}, rival: { hush: noop }, quips: { hush: noop }, engine: { ok: false },
    camera: { aspect: 1.5, clearViewOffset: noop, setViewOffset: noop }, hover: {}, audio: { sfx: noop }, vfx: { props: noop },
    spawn(color, type, sq) { this.pieces.push({ sq, dispose: noop, pos: { clone: () => ({}) } }); },
    at(sq) { return this.pieces.find(p => p.sq === sq); }, setMarks(v) { this.markMode = v; },
    steer: noop, view(c) { this.pov = c; }, paint: noop, marks: noop };
  const p = new Puzzles(g);
  t.after(() => { p.close(); clearTimeout(p.refresh); });
  p.note(row);
  assert.equal(p.due().length, 0);
  g.net.on = false;
  p.note(row);
  p.open();
  assert.equal(g.pov, 'w');
  assert.equal(g.markMode, 'head');
  await p.play('f3');
  assert.equal(el('pz-show').hidden, true);
  await p.play('f3');
  assert.equal(el('pz-show').hidden, false);
  assert.equal(g.chess.fen(), fen);
  p.show();
  assert.deepEqual(g.marksRv.good, ['e2', 'e4']);
  await p.play('e4');
  assert.equal(g.chess.turn(), 'b');
  assert.equal(p.due().length, 0);
  p.close();
  assert.equal(g.chess, original);
  assert.equal(g.pieces, pieces);
  assert.equal(pieces[0].root.visible, true);
  assert.deepEqual([g.mode, g.pov, g.markMode, g.level, el('start').hidden], ['b', 'b', 'classic', 5, false]);
});
