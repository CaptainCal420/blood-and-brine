import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
registerHooks({ resolve(id, ctx, next) {
  return next(id === 'three' ? new URL('../vendor/three/three.module.min.js', import.meta.url).href : id, ctx);
} });
const { decide, Detail } = await import('../src/detail.js');
const frames = (ms, n = 240) => Array.from({ length: n }, (_, i) => ms + (i % 5 - 2) * .6);
const noisy = frames(16.67);
assert.equal(decide(noisy, 'high').level, 'high');
assert.equal(decide(frames(40), 'high').level, 'medium');
assert.equal(decide(frames(40), 'medium').level, 'light');
assert.equal(decide(frames(40, 20), 'high').level, 'high');
assert.equal(decide([...noisy, 2000], 'high').level, 'high');
assert.equal(decide([2000, ...frames(40, 55)], 'high').level, 'high');
let s = { level: 'medium' };
for (let i = 0; i < 20; i++) s = decide(frames(26), s.level, s.headroom, s.raised);
assert.equal(s.level, 'medium');
for (let i = 0; i < 10; i++) s = decide(frames(12, 340), s.level, s.headroom, s.raised);
assert.equal(s.level, 'high');
assert.ok(s.raised);
s = decide(frames(40), s.level, s.headroom, s.raised);
assert.equal(decide(frames(12, 4000), s.level, s.headroom, s.raised).level, 'medium');
console.log('detail decisions passed');

const T = await import('three');
const pool = () => ({ p: { count: 100 }, i: 90, g: new T.BufferGeometry() });
const rt = () => new T.WebGLRenderTarget(4, 4, { samples: 4 });
const game = {
  renderer: { shadowMap: {}, info: { programs: [] } },
  composer: { renderTarget1: rt(), renderTarget2: rt() },
  dir: {}, endings: {}, started: true, wash: {}, bloom: {},
  world: { level: 'p', moon: new T.DirectionalLight(), ambient() {},
    sea: { mesh: new T.Mesh(new T.PlaneGeometry()), uLite: { value: 0 } },
    life: { far: { p: {}, n: {} } } },
  vfx: { drop: pool(), spark: pool(), smoke: pool() }
};
globalThis.document = { hidden: false, readyState: 'complete' };
Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw Error('blocked'); } });
const d = new Detail(game), full = game.world.sea.mesh.geometry;
d.set('high');
game.dir.active = true;
d.set('low');
d.tick(.04);
assert.equal(d.level, 'high');
game.dir.active = false;
game.over = game.busy = game.endings.on = true;
d.tick(.04);
assert.equal(d.level, 'high');
game.busy = false;
d.tick(.04);
assert.equal(d.level, 'light');
assert.equal(game.composer.renderTarget2.samples, 0);
assert.equal(game.vfx.drop.g.drawRange.count, 25);
game.over = game.endings.on = false;
let disposed = 0;
game.world.sea.mesh.geometry.addEventListener('dispose', () => disposed++);
d.set('high');
assert.equal(disposed, 1);
assert.equal(game.world.sea.mesh.geometry, full);
d.set('auto');
const start = d.level;
document.hidden = true;
for (let i = 0; i < 200; i++) d.tick(.04);
assert.equal(d.level, start);
document.hidden = false;
for (let i = 0; i < 160; i++) d.tick(.04);
assert.equal(d.level, start === 'high' ? 'medium' : 'light');
console.log('detail controller passed');
