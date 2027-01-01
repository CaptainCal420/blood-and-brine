// Particle, light, shrapnel and beam engine. Ballistics run in the vertex shader from a
// game-time uniform, so slow motion and hit-stop apply to every particle for free.
import * as THREE from 'three';
import { V3, rand, pick, clamp, onBoard, WATER_Y, GRAV, RIM } from './util.js';

const VERT = `
attribute vec3 aVel; attribute vec4 aData; attribute vec4 aColor; attribute vec3 aPhys;
uniform float uTime, uScale; varying vec4 vC; varying float vK; varying float vS; varying vec3 vR;
void main(){
  float t=uTime-aData.x, k=t/max(aData.y,.0001);
  if(t<0.||k>=1.){ gl_Position=vec4(3.,3.,3.,1.); gl_PointSize=0.; return; }
  float d=aPhys.y; vec3 p=position+(d>.001? aVel*(1.-exp(-d*t))/d : aVel*t);
  p.y+=.5*aPhys.x*t*t/(1.+d*t);
  if(aPhys.z>.5&&abs(position.x)<${RIM.toFixed(2)}&&abs(position.z)<${RIM.toFixed(2)}&&abs(p.x)<${RIM.toFixed(2)}&&abs(p.z)<${RIM.toFixed(2)}) p.y=max(p.y,.03);
  vec4 mv=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*mv;
  gl_PointSize=min(900.,aData.z*(1.+aData.w*k)*uScale/max(.1,-mv.z));
  vR=vec3(1.,0.,1.);
#ifdef STREAK
  vec3 nv=aVel*exp(-d*t); nv.y+=aPhys.x*t; if(aPhys.z>.5&&p.y<=.031&&abs(p.x)<9.&&abs(p.z)<9.) nv=vec3(0.);
  vec4 c2=projectionMatrix*modelViewMatrix*vec4(p+nv*.016,1.); vec2 sd=(c2.xy/c2.w-gl_Position.xy/gl_Position.w)*vec2(projectionMatrix[1][1]/projectionMatrix[0][0],1.);
  float st=clamp(length(nv)*.62,1.,5.); vR=vec3(length(sd)>1e-6?normalize(sd):vec2(1.,0.),st); gl_PointSize*=st; if(-mv.z<.75) gl_PointSize=0.;
#endif
  vC=aColor; vK=k; vS=fract(aData.x*7.31+position.x*3.17+aVel.y);
}`;
const FRAG = {
  drop: `varying vec4 vC; varying float vK; varying float vS; varying vec3 vR;
  void main(){ vec2 p=gl_PointCoord*2.-1.; p.y=-p.y; p=vec2(dot(p,vR.xy),dot(p,vec2(-vR.y,vR.x))*vR.z); p.y*=1.+.7*max(0.,-p.x)*step(1.2,vR.z); float r=dot(p,p); if(r>1.) discard;
    vec3 n=vec3(p,sqrt(1.-r)); float l=max(0.,dot(n,normalize(vec3(.4,.8,.5))));
    vec3 c=vC.rgb*(.4+.7*l)+vec3(.8,.6,.6)*pow(l,30.)*.22;
    gl_FragColor=vec4(c,vC.a*(1.-smoothstep(.85,1.,vK))); }`,
  smoke: `varying vec4 vC; varying float vK; varying float vS;
  float h(vec2 p){return fract(sin(dot(p,vec2(12.9,78.2)))*43758.5);}
  float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1,0)),f.x),mix(h(i+vec2(0,1)),h(i+vec2(1,1)),f.x),f.y);}
  void main(){ vec2 p=gl_PointCoord*2.-1.; float r=length(p); if(r>1.) discard;
    float a=vS*6.28; vec2 q=mat2(cos(a),-sin(a),sin(a),cos(a))*p*2.+vS*40.;
    float m=n(q*1.4)*.6+n(q*3.1)*.4; float al=smoothstep(1.,.15,r+(.5-m)*.9)*vC.a*smoothstep(0.,.06,vK)*pow(1.-vK,1.3);
    gl_FragColor=vec4(vC.rgb*(.65+.6*m),al); }`,
  spark: `varying vec4 vC; varying float vK; varying float vS;
  void main(){ vec2 p=gl_PointCoord*2.-1.; float r=dot(p,p); if(r>1.) discard;
    float a=exp(-r*5.)*vC.a*(1.-vK*vK); gl_FragColor=vec4(vC.rgb*a,a); }`
};
class Pool {
  constructor(scene, n, kind) {
    this.n = n; this.i = 0; const g = this.g = new THREE.BufferGeometry();
    const mk = (name, s) => { const a = new THREE.BufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(name, a); return a; };
    this.p = mk('position', 3); this.v = mk('aVel', 3); this.d = mk('aData', 4); this.c = mk('aColor', 4); this.f = mk('aPhys', 3);
    for (let i = 0; i < n; i++) this.d.array[i * 4] = -1e3;
    this.m = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG[kind], defines: kind === 'drop' ? { STREAK: 1 } : {}, transparent: true, depthWrite: kind === 'drop',
      uniforms: { uTime: { value: 0 }, uScale: { value: 800 } } });
    if (kind === 'spark') { this.m.blending = THREE.CustomBlending; this.m.blendSrc = THREE.OneFactor; this.m.blendDst = THREE.OneFactor; }
    this.o = new THREE.Points(g, this.m); this.o.frustumCulled = false; this.o.renderOrder = kind === 'smoke' ? 6 : 5; scene.add(this.o);
    this.lo = 1e9; this.hi = -1; this.total = 0;
  }
  emit(t, x, y, z, vx, vy, vz, life, size, grow, r, g, b, a, grav, drag, floor) {
    const i = this.i; this.i = (i + 1) % this.n; this.total++;
    this.p.array.set([x, y, z], i * 3); this.v.array.set([vx, vy, vz], i * 3); this.d.array.set([t, life, size, grow], i * 4);
    this.c.array.set([r, g, b, a], i * 4); this.f.array.set([grav, drag, floor], i * 3);
    this.lo = Math.min(this.lo, i); this.hi = Math.max(this.hi, i);
  }
  flush(t, scale) {
    this.m.uniforms.uTime.value = t; this.m.uniforms.uScale.value = scale;
    if (this.hi < 0) return;
    for (const a of [this.p, this.v, this.d, this.c, this.f]) { a.clearUpdateRanges(); a.addUpdateRange(this.lo * a.itemSize, (this.hi - this.lo + 1) * a.itemSize); a.needsUpdate = true; }
    this.lo = 1e9; this.hi = -1;
  }
}
/** Instanced CPU-simulated debris. Settled chips stay on the board until the ring buffer recycles them. */
class Shards {
  constructor(scene, geo, mat, n) {
    this.n = n; this.i = 0; this.a = []; this.o = new THREE.InstancedMesh(geo, mat, n); this.o.castShadow = true; this.o.frustumCulled = false;
    this.zero = new THREE.Matrix4().makeScale(0, 0, 0); for (let i = 0; i < n; i++) { this.o.setMatrixAt(i, this.zero); this.a.push(null); } scene.add(this.o);
  }
  add(p, v, s, keep) {
    const i = this.i; this.i = (i + 1) % this.n;
    this.a[i] = { p: p.clone(), v, q: new THREE.Quaternion().random(), w: V3(rand(-14, 14), rand(-14, 14), rand(-14, 14)), s, t: 0, keep, rest: false };
  }
  update(dt, vfx) {
    let dirty = false; const m = new THREE.Matrix4(), dq = new THREE.Quaternion(), e = new THREE.Euler(), sc = V3();
    for (let i = 0; i < this.n; i++) {
      const b = this.a[i]; if (!b || (b.rest && b.keep && !b.beak)) continue; dirty = true; b.t += dt;
      if (b.beak) { b.k = (b.k || 0) + dt * 4.5; b.p.lerp(b.beak, Math.min(1, b.k * b.k)); if (b.k >= 1) { this.a[i] = null; this.o.setMatrixAt(i, this.zero); continue; } this.o.setMatrixAt(i, m.compose(b.p, b.q, sc.copy(b.s).multiplyScalar(1 - b.k * .6))); continue; }
      if (!b.rest) {
        b.v.y += GRAV * dt; b.p.addScaledVector(b.v, dt); e.set(b.w.x * dt, b.w.y * dt, b.w.z * dt); b.q.premultiply(dq.setFromEuler(e));
        if (b.p.y < .04 && b.p.y > -.8 && onBoard(b.p.x, b.p.z)) {
          b.p.y = .04; if (Math.abs(b.v.y) < 1.2) { b.rest = true; e.set(0, rand(6), 0); b.q.setFromEuler(e); if (!b.keep) b.t = Math.max(b.t, 2); }
          b.v.y *= -.38; b.v.x *= .6; b.v.z *= .6; b.w.multiplyScalar(.6);
        } else if (b.p.y < WATER_Y) { if (Math.random() < .3) vfx.splash(b.p, .25, 0); this.a[i] = null; this.o.setMatrixAt(i, this.zero); continue; }
      }
      if (!b.keep && b.t > 5) { this.a[i] = null; this.o.setMatrixAt(i, this.zero); continue; }
      sc.copy(b.s); if (!b.keep && b.t > 4) sc.multiplyScalar(5 - b.t); this.o.setMatrixAt(i, m.compose(b.p, b.q, sc));
    }
    if (dirty) this.o.instanceMatrix.needsUpdate = true;
  }
  clear() { for (let i = 0; i < this.n; i++) { this.a[i] = null; this.o.setMatrixAt(i, this.zero); } this.o.instanceMatrix.needsUpdate = true; }
}

export class VFX {
  constructor(scene) {
    this.scene = scene; this.t = 0; this.gore = 1; this.decals = null; this.shake = 0;
    this.drop = new Pool(scene, 16000, 'drop'); this.smoke = new Pool(scene, 2600, 'smoke'); this.spark = new Pool(scene, 5000, 'spark');
    const std = (c, r, m) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m });
    this.shards = {
      wood: new Shards(scene, new THREE.BoxGeometry(.05, .04, .34), std(0x6b4425, .9, 0), 220),
      steel: new Shards(scene, new THREE.TetrahedronGeometry(.1), std(0x6c747a, .4, .8), 160),
      bone: new Shards(scene, new THREE.CapsuleGeometry(.022, .15, 3, 6), std(0xe8dcc0, .5, 0), 140),
      flesh: new Shards(scene, new THREE.IcosahedronGeometry(.048, 1), std(0x7a0a0c, .18, .05), 220),
      brass: new Shards(scene, new THREE.CylinderGeometry(.022, .026, .11, 7), std(0xd6a23c, .25, 1), 160),
      cloth: new Shards(scene, new THREE.BoxGeometry(.13, .012, .1), std(0x4a1518, .95, 0), 90)
    };
    this.lights = [0, 1, 2].map(() => { const l = new THREE.PointLight(0xffa040, 0, 22, 1.6); scene.add(l); return { l, t: 1, d: 1, i: 0 }; });
    this.beams = []; this.rings = []; this.emitters = []; this.pending = []; this.embers = [];
    this.cyl = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true); this.ringG = new THREE.RingGeometry(.86, 1, 56); this.ringG.rotateX(-Math.PI / 2);
  }
  // ---- primitives
  flash(p, color = 0xffa040, i = 120, d = .16) {
    const s = this.lights.reduce((a, b) => (a.t / a.d > b.t / b.d ? a : b)); s.l.position.copy(p); s.l.color.set(color); s.i = i; s.t = 0; s.d = d; s.l.intensity = i;
  }
  sparks(p, n, sp = 6, col = [3, 1.5, .4], o = {}) {
    const { life = .6, size = .06, dir = null, spread = 1, grav = GRAV * .7, drag = .8 } = o;
    for (let i = 0; i < n; i++) { const v = V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).normalize().multiplyScalar(spread); if (dir) v.add(dir); v.multiplyScalar(sp * rand(.3, 1));
      this.spark.emit(this.t, p.x, p.y, p.z, v.x, v.y, v.z, life * rand(.5, 1.2), size * rand(.5, 1.3), -.5, ...col, 1, grav, drag, 1); }
  }
  puff(p, n, o = {}) {
    const { sp = 1.5, size = .7, life = 1.6, col = [.2, .19, .18], a = .6, rise = .8, grow = 2.2, dir = null, r = .15 } = o;
    for (let i = 0; i < n; i++) { const v = V3(rand(-1, 1), rand(-.6, 1), rand(-1, 1)).multiplyScalar(sp); if (dir) v.addScaledVector(dir, rand(.2, 1)); v.y += rise;
      this.smoke.emit(this.t, p.x + rand(-r, r), p.y + rand(-r, r), p.z + rand(-r, r), v.x, v.y, v.z, life * rand(.6, 1.2), size * rand(.6, 1.2), grow, ...col, a, 0, 1.8, 0); }
  }
  /** Every chip of bone, flesh, wood or metal that has come to rest and would otherwise lie there for good. */
  litter() { const L = []; for (const k in this.shards) for (const b of this.shards[k].a) if (b && b.rest && b.keep && !b.beak) L.push(b); return L; }
  shard(kind, p, n, sp = 6, dir = null, keep = .5, s = 1) {
    if (this.gore < .5 && (kind === 'bone' || kind === 'flesh')) n = Math.ceil(n * .25);
    for (let i = 0; i < n; i++) { const v = V3(rand(-1, 1), rand(.1, 1.3), rand(-1, 1)).multiplyScalar(sp * rand(.4, 1)); if (dir) v.add(dir);
      const k = s * rand(.6, 1.5); this.shards[kind].add(p, v, V3(k, k * rand(.55, 1), k * rand(.7, 1.7)), Math.random() < keep); }
  }
  // ---- blood
  blood(p, dir, n = 60, sp = 5, spread = .5, size = .07) {
    n = Math.ceil(n * (this.gore >= 1 ? 2.1 : .5)); size *= .52;
    for (let i = 0; i < n; i++) {
      const v = V3(rand(-1, 1), rand(-1, 1), rand(-1, 1)).multiplyScalar(spread).add(dir).multiplyScalar(sp * rand(.25, 1.1)), r = rand(.09, .24), lead = rand(0, .055);
      this.drop.emit(this.t, p.x + v.x * lead, p.y + v.y * lead, p.z + v.z * lead, v.x, v.y, v.z, rand(.9, 1.7), size * (.3 + 1.3 * Math.random() ** 2.2), 0, r, .002, .005, 1, GRAV, .15, 1);
      if (this.decals && i % 10 === 0) { const t = (-v.y - Math.sqrt(Math.max(0, v.y * v.y - 2 * GRAV * p.y))) / GRAV, x = p.x + v.x * t * .93, z = p.z + v.z * t * .93;
        if (onBoard(x, z, 8.5)) this.pending.push({ t: this.t + t, x, z, s: rand(.12, .5) }); }
    }
  }
  mist(p, n = 14, size = .8, o = {}) { this.puff(p, Math.ceil(n * (this.gore >= 1 ? 1 : .3)), { sp: 1.6, size, life: 1.1, col: [.15, .003, .006], a: .6, rise: .1, grow: 1.6, ...o }); }
  /** Pulsing arterial spray from a socket Object3D, along its local +Y. */
  arterial(obj, dur = 1.6, power = 1) { this.emitters.push({ obj, t: 0, d: dur, p: power, acc: 0 }); }
  smokeTrail(obj, dur = 1.5, fire = false) { this.embers.push({ obj, t: 0, d: dur, acc: 0, fire }); }
  splash(p, s = 1, red = 0) {
    const y = WATER_Y + .1, n = Math.ceil(95 * Math.min(s, 2.2)), c = [.5 - .3 * red, .58 * (1 - red) + .006, .62 * (1 - red) + .01];
    for (let i = 0; i < n; i++) { const a = rand(6.283), r = rand(.2, 2.4) * s, up = rand(2, 7.5) * Math.sqrt(s);
      this.drop.emit(this.t, p.x + Math.cos(a) * .3 * s, y, p.z + Math.sin(a) * .3 * s, Math.cos(a) * r, up, Math.sin(a) * r, rand(.6, 1.2), rand(.03, .1) * (.75 + Math.min(s, 1.5) * .2), 0, ...c, .85, GRAV, .1, 0); }
    this.puff(V3(p.x, y, p.z), Math.ceil(7 * s), { sp: 1.3 * s, size: .9 * s, life: 1, col: red ? [.2, .01, .015] : [.36, .43, .46], a: .4, rise: 1.6 * s });
  }
  // ---- composites
  muzzle(p, dir, s = 1, col = 0xffa040) {
    this.flash(p, col, 34 * s, .12); this.sparks(p, 26 * s, 12 * s, [2.4, 1.1, .3], { dir, spread: .28, life: .2, size: .09 * s, grav: 0 });
    this.sparks(p, 2, .5, [2.2, 1.2, .35], { life: .08, size: .75 * s, grav: 0 }); this.puff(p, Math.ceil(7 * s), { dir: dir.clone().multiplyScalar(5 * s), sp: .5, size: .5 * s, col: [.2, .19, .18], a: .4, life: 1.2 });
  }
  explode(p, s = 1) {
    this.flash(p, 0xff8a30, 130 * s, .4); this.sparks(p, 150 * s, 13 * s, [3, 1.2, .22], { life: 1.1, size: .075 });
    this.sparks(p, 16, 3.2 * s, [.62, .2, .035], { life: .42, size: 1.5 * s, grav: 0, drag: 3 }); this.sparks(p, 2, .1, [1.1, .7, .35], { life: .1, size: 3 * s, grav: 0 });
    this.puff(p, 26 * s, { sp: 3.6 * s, size: 1.2 * s, life: 2.4, col: [.11, .1, .095], a: .8, rise: 1.6 }); this.puff(p, 9, { sp: 2.4 * s, size: 1 * s, life: .6, col: [.9, .26, .04], a: .7 });
    this.ring(V3(p.x, .06, p.z), 0xffb060, 4.2 * s, .4); this.shake = Math.max(this.shake, .55 * s);
  }
  ring(p, color, r = 3, d = .5) {
    const m = new THREE.Mesh(this.ringG, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    m.position.copy(p); m.scale.setScalar(.01); this.scene.add(m); this.rings.push({ m, r, d, t: 0 });
  }
  /** The opposite of props: a red shock and black smoke under a bad move. big: a blunder. */
  shame(p, big) {
    const at = y => p.clone().setY(y); this.ring(at(.08), 0xff2414, big ? 3.2 : 1.9, .8); this.flash(at(1.4), 0xff1a08, big ? 190 : 90, .55);
    this.puff(at(.3), big ? 26 : 11, { sp: 1.3, size: big ? .8 : .6, life: 1.5, col: [.03, .012, .012], a: .7, rise: .9, r: .5 }); this.sparks(at(.5), big ? 70 : 25, 4, [3, .25, .08], { life: .9, size: .08 });
    if (big) setTimeout(() => this.ring(at(.1), 0x8a0000, 4, .9), 200);
  }
  /** Gold burst for a move well found. big: found from the first clue alone. */
  props(p, big) {
    const at = y => p.clone().setY(y), up = V3(0, 1, 0), gold = [3.2, 2.1, .5];
    this.ring(at(.08), 0xffc84a, big ? 3.4 : 2, .7); this.flash(at(1.6), 0xffd070, big ? 150 : 80, .5); this.sparks(at(.3), big ? 130 : 55, 7, gold, { dir: up, spread: .45, life: 1.1, size: .09 });
    if (big) { setTimeout(() => this.ring(at(.1), 0x5dff8a, 2.6, .7), 170); for (let i = 0; i < 3; i++) setTimeout(() => this.sparks(at(2.6).add(V3((i - 1) * 1.5, rand(.6), rand(-.5, .5))), 70, 4.5, [gold, [.5, 3, 1], [3, .8, .4]][i], { life: 1, size: .08 }), 260 + i * 190); }
  }
  beam(a, b, o = {}) {
    const { color = 0xff2020, w = .02, life = Infinity, gain = 3, add = true, alpha = 1, grow = 0 } = o;
    const m = new THREE.Mesh(this.cyl, new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(gain), transparent: true, opacity: alpha, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending, side: THREE.DoubleSide }));
    const h = { m, w, t: 0, life, alpha, grow, dead: false,
      set(a, b) { const d = b.clone().sub(a), l = Math.max(.001, d.length()); m.position.copy(a).addScaledVector(d, .5); m.quaternion.setFromUnitVectors(V3(0, 1, 0), d.normalize()); m.scale.set(h.w, l, h.w); }, kill() { h.dead = true; } };
    h.set(a, b); this.scene.add(m); this.beams.push(h); return h;
  }
  bolt(a, b, color = 0x66ccff, life = .16, jit = .35) {
    let p = a.clone(); const n = 7; for (let i = 1; i <= n; i++) { const q = a.clone().lerp(b, i / n); if (i < n) q.add(V3(rand(-jit, jit), rand(-jit, jit), rand(-jit, jit))); this.beam(p, q, { color, w: .022, life, gain: 4 }); p = q; }
  }
  update(dt, scale) {
    this.t += dt; const t = this.t;
    for (const s of this.lights) { s.t += dt; const k = clamp(s.t / s.d); s.l.intensity = s.i * (1 - k) * (1 - k); }
    const wp = V3(), wq = new THREE.Quaternion(), up = V3();
    this.emitters = this.emitters.filter(e => { e.t += dt; if (e.t > e.d || !e.obj.parent) return false; e.acc += dt * 230 * e.p;
      const k = 1 - e.t / e.d, pulse = .55 + .45 * Math.sin(e.t * 17); e.obj.getWorldPosition(wp); up.set(0, 1, 0).applyQuaternion(e.obj.getWorldQuaternion(wq));
      const n = Math.floor(e.acc); e.acc -= n; if (n) this.blood(wp, up, n, 5.2 * e.p * k * pulse + .6, .2, .06); return true; });
    this.embers = this.embers.filter(e => { e.t += dt; if (e.t > e.d || !e.obj.parent) return false; e.acc += dt * 34; while (e.acc > 1) { e.acc--; e.obj.getWorldPosition(wp);
      this.puff(wp, 1, { sp: .2, size: .34, life: .9, a: .45, col: [.16, .15, .14] }); if (e.fire) this.sparks(wp, 1, .8, [2.4, .8, .15], { life: .4, size: .06 }); } return true; });
    if (this.pending.length) this.pending = this.pending.filter(d => { if (d.t > t) return true; this.decals.splat(d.x, d.z, d.s); return false; });
    this.beams = this.beams.filter(b => { b.t += dt; const k = b.t / b.life; if (b.dead || k >= 1) { this.scene.remove(b.m); b.m.material.dispose(); return false; }
      if (b.life !== Infinity) { b.m.material.opacity = b.alpha * (1 - k); if (b.grow) { const w = b.w * (1 + b.grow * k); b.m.scale.x = b.m.scale.z = w; } } return true; });
    this.rings = this.rings.filter(r => { r.t += dt; const k = r.t / r.d; if (k >= 1) { this.scene.remove(r.m); r.m.material.dispose(); return false; }
      r.m.scale.setScalar(.01 + r.r * (1 - (1 - k) * (1 - k))); r.m.material.opacity = 1 - k; return true; });
    for (const k in this.shards) this.shards[k].update(dt, this);
    for (const p of [this.drop, this.smoke, this.spark]) p.flush(t, scale);
  }
  clear() { for (const k in this.shards) this.shards[k].clear(); this.pending = []; this.emitters = []; this.embers = []; }
}
