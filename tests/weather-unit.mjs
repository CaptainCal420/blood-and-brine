import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
registerHooks({ resolve(id, ctx, next) {
  return id === 'three' ? { shortCircuit: true, url: new URL('../vendor/three/three.module.min.js', import.meta.url).href } : next(id, ctx);
} });
const { storm } = await import('../src/weather.js');
const mid = { ply: 40, pieces: 22, balance: 0 };
assert.equal(storm({ ply: 0, pieces: 32, balance: 0 }), 0);
assert.ok(storm(mid) > .55);
assert.ok(storm(mid) < storm({ ...mid, ply: 60 }));
assert.ok(storm(mid) < storm({ ...mid, pieces: 12 }));
assert.ok(storm(mid) < storm({ ...mid, check: true }));
assert.ok(storm(mid) > storm({ ...mid, balance: 5 }));
assert.equal(storm({ ...mid, balance: -5 }), storm({ ...mid, balance: 5 }));
assert.ok(storm({ ply: 80, pieces: 8 }) >= .8);
assert.equal(storm({ ply: 120, pieces: 2, check: true }), 1);
for (const ply of [-1, 12, 1000]) for (const pieces of [2, 16, 32, 100])
  for (const balance of [-40, 0, 40]) {
    const x = storm({ ply, pieces, balance });
    assert.ok(x >= 0 && x <= 1);
  }
console.log('weather checks passed');
