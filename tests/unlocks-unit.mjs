import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
registerHooks({ resolve(id, ctx, next) {
  if (id === 'three' || id.startsWith('three/')) return next(new URL('../vendor/' + (id === 'three' ? 'three/three.module.min.js' : id), import.meta.url).href, ctx);
  return next(id, ctx);
} });
const { Chest, stats, items } = await import('../src/unlocks.js');
const g = { mode:'b', pieces:[] }, chest = new Chest(g);
const win = { won:true, side:'b', mode:'engine', backs:0, moves:[] };
for (const mode of ['study','2','0','puzzle','unknown']) assert.deepEqual(chest.result({...win,mode}), []);
for (const won of [false,null]) chest.result({...win,won});
assert.equal(chest.data.wins,0);
const moves = [
  {color:'b',piece:'p',from:'b7',to:'c6',captured:'q'},
  {color:'w',piece:'r',from:'d1',to:'d8',captured:'q'},
  {color:'b',piece:'p',from:'c6',to:'c5'},
  {color:'b',piece:'p',from:'c5',to:'d4',captured:'r',san:'cxd4#'}
];
const r = {...win,moves};
assert.equal(stats(r).kills,2);
assert.equal(stats({...r,side:'w'}).mate,undefined);
assert.equal(stats({...r,moves:moves.slice(0,1)}).lost,false);
assert.equal(stats({...r,moves:[moves[0],{...moves[3],from:'e5'}]}).kills,1);
assert.equal(stats(r).mate,'p');
assert.equal(stats({...r,moves:[{color:'b',piece:'p',promotion:'n',san:'a1=N#'}]}).mate,'n');
assert.equal(chest.wear('hat','pot'),false);
const first = chest.result(r).map(x=>x.id);
for (const id of ['pot','widow','bite','mutiny','oath']) assert.ok(first.includes(id),id);
assert.equal(chest.wear('hat','pot'),true);
assert.equal(chest.wear('steel','pot'),false);
assert.equal(chest.wear('hat',null),true);
for (const mode of ['three','online']) assert.ok(chest.result({...win,mode}).every(x=>!first.includes(x.id)));
assert.equal(chest.data.wins,3);
assert.ok(chest.data.earned.includes('streak'));
assert.equal(new Set(items.map(x=>x.id)).size,20);
for (const k of ['hat','steel','flag','dance','trim']) assert.equal(items.filter(x=>x.category===k).length,4);
console.log('Chest checks passed');

const storage = new Map();
Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
  getItem:k=>storage.get(k), setItem:(k,v)=>storage.set(k,v)
}});
storage.set('bb-chest','{');
const c = new Chest(g);
assert.equal(c.data.wins,0);
c.result({...win,backs:1});
assert.ok(!c.data.earned.includes('oath'));
c.result(win); c.result({...win,won:false}); c.result(win);
assert.equal(new Chest(g).data.streak,1);
assert.ok(!c.data.earned.includes('streak'));
assert.ok(c.wear('hat','pot'));
assert.equal(new Chest(g).data.worn.hat,'pot');
const T = await import('three'), { materials } = await import('../src/models.js?v=7');
globalThis.document={createElement:()=>({getContext:()=>({
  createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),putImageData(){}
})})};
const base = materials().b;
function pawn(color) {
  const root=new T.Group(), hat=new T.Group(), blade=new T.Mesh(new T.BufferGeometry(),base);
  hat.add(new T.Mesh(new T.BufferGeometry(),materials().m)); root.add(hat,blade);
  return {color,type:'p',root,j:{hat},blade};
}
const a=pawn('b'), b=pawn('w');
g.pieces=[a,b];
c.data.earned=items.map(x=>x.id);
for (const i of items.filter(i=>i.category==='hat')) {
  c.wear('hat',i.id); c.apply();
  assert.equal(a.j.hat.children.length,2);
  assert.equal(b.j.hat.children.length,1);
}
c.wear('steel','gold');
assert.notEqual(a.blade.material,base);
assert.equal(a.blade.material.onBeforeCompile,base.onBeforeCompile);
assert.equal(b.blade.material,base);
g.mode='w'; c.apply();
assert.equal(a.blade.material,base);
assert.notEqual(b.blade.material,base);
assert.equal(a.j.hat.children[0].visible,true);
const rim=base.clone(), plainFrameMat=base.clone();
g.world={rimMats:new Map([[base,rim]]),plainFrameMat,plainFrame:{material:plainFrameMat}};
c.wear('trim','jade'); assert.notEqual(g.world.plainFrame.material,plainFrameMat);
assert.notEqual(rim.color.getHex(),base.color.getHex());
c.dispose();
assert.equal(g.world.plainFrame.material,plainFrameMat);
assert.equal(b.blade.material,base);
assert.equal(b.j.hat.children.length,1);
console.log('Crew and storage checks passed');
