// The party after a win. Only figures still alive at the end of the game are here: the winners dance round whoever they captured, and take turns tormenting them.
import * as THREE from 'three';
import { V3, rand, clamp, lerp, ease } from './util.js';
import { Piece } from './pieces.js?v=15';
// A leg lifts and lands softly: pos() is the top half of a wave without the corner at the floor, hop() a bounce without the crease.
const PI = Math.PI, BPS = 132 / 60, pos = k => { k = Math.max(0, k); return k * k * (3 - 2 * k); }, hop = x => (1 - Math.cos(x * 2)) / 2, step = (x, a, b) => ease.io(clamp((x - a) / (b - a)));
/** b: beats. f: which way round this one starts. Each fills in the pose and returns how high, and how far turned, the dancer is. */
export const DANCES = {
  jig(q, b, f) { const k = Math.sin(b * PI + f * PI), a = pos(k), c = pos(-k); q.thR = [-1.15 * a, 0, -.14]; q.shR = [1.35 * a, 0, 0]; q.thL = [-1.15 * c, 0, .14]; q.shL = [1.35 * c, 0, 0]; q.armR = [-2.7, 0, -.35 + .25 * k]; q.foreR = [-.35, 0, 0]; q.armL = [-.15, 0, .85]; q.foreL = [-1.5, 0, -.9]; q.upper = [.04, .22 * k, .1 * k]; q.head = [-.12, 0, -.14 * k]; return [.24 * hop(b * PI + f * PI), .3 * k]; },
  arms(q, b) { const s = Math.sin(b * PI / 2), k = hop(b * PI); q.armR = [-2.9, 0, -.3 + .5 * s]; q.armL = [-2.9, 0, .3 + .5 * s]; q.foreR = [-.2, 0, .2 * s]; q.foreL = [-.2, 0, .2 * s]; q.upper = [0, 0, .2 * s]; q.head = [-.2, 0, .2 * s]; q.thR = [-.25 * k, 0, -.16]; q.thL = [-.25 * k, 0, .16]; q.shR = q.shL = [.5 * k, 0, 0]; return [.1 * k, 0]; },
  cossack(q, b, f) { const k = Math.sin(b * PI + f * PI), a = pos(k), c = pos(-k); q.hip = [0, -.3 + .05 * hop(b * PI + f * PI), 0]; q.thR = [-1.5, 0, -.25]; q.shR = [1.75 - 1.65 * a, 0, 0]; q.thL = [-1.5, 0, .25]; q.shL = [1.75 - 1.65 * c, 0, 0]; q.armR = [-1.25, 0, .5]; q.armL = [-1.35, 0, -.5]; q.foreR = [-.5, 0, 1.2]; q.foreL = [-.5, 0, -1.2]; q.upper = [-.12, 0, 0]; q.head = [-.1, .25 * k, 0]; return [.06 * hop(b * PI + f * PI), 0]; },
  twirl(q, b) { const k = hop(b * PI); q.armR = [-.3, 0, -1.55]; q.armL = [-.3, 0, 1.55]; q.foreR = [-.3, 0, 0]; q.foreL = [-.3, 0, 0]; q.head = [-.25, 0, .12]; q.thR = [-.5 * k, 0, -.1]; q.shR = [.9 * k, 0, 0]; q.thL = [.1, 0, .1]; return [.1 * k, b % 8 * PI / 2]; },
  hornpipe(q, b, f) { const k = Math.sin(b * PI * 2 + f * PI), a = pos(k), c = pos(-k); q.armR = [-1.15, 0, .45]; q.armL = [-1.25, 0, -.45]; q.foreR = [-.45, 0, 1.25]; q.foreL = [-.45, 0, -1.25]; q.thR = [-.75 * a, 0, -.06]; q.shR = [1.1 * a, 0, 0]; q.thL = [-.75 * c, 0, .06]; q.shL = [1.1 * c, 0, 0]; q.upper = [-.05, 0, 0]; q.head = [-.06, .3 * Math.sin(b * PI / 4), 0]; return [.09 * hop(b * PI * 2 + f * PI), 0]; },
  bow(q, b) { const u = b % 8, k = step(u, 1, 2.4) - step(u, 4, 5.4), w = u > 5.4 ? Math.sin((u - 5.4) * PI) : 0; q.upper = [.85 * k, 0, 0]; q.head = [.25 * k, 0, .1 * w]; q.armR = [-.9 * k - .2, 0, .5 * k - .15]; q.foreR = [-1.3 * k - .2, 0, .6 * k]; q.armL = [.35 * k, 0, .9 * k + .1]; q.foreL = [-.2, 0, 0]; q.thR = [-.35 * k, 0, -.08]; q.thL = [.2 * k, 0, .08]; return [.05 * Math.abs(w), 0]; },
  march(q, b, f) { const k = Math.sin(b * PI + f * PI), a = pos(k), c = pos(-k); q.thR = [-1.05 * a, 0, -.04]; q.shR = [1.1 * a, 0, 0]; q.thL = [-1.05 * c, 0, .04]; q.shL = [1.1 * c, 0, 0]; q.armL = [.6 * k, 0, .1]; q.foreL = [-.15, 0, 0]; q.armR = [-2.35, 0, -.75]; q.foreR = [-1.9, 0, .35]; q.upper = [-.06, 0, 0]; q.head = [-.05, 0, 0]; return [.05 * hop(b * PI + f * PI), 0]; }
};
const SET = { w: ['jig', 'arms', 'cossack', 'twirl', 'hornpipe'], b: ['hornpipe', 'bow', 'march', 'twirl', 'arms'], gown: ['twirl', 'arms', 'bow'] };
/** What they do to a captive, sixteen beats each. u: beats so far, T: tormentor, C: captive, at: captive's spot, D: helpers. T stands where at() puts him. */
export const TEASES = {
  poke(u, T, C, D) { const k = Math.max(0, Math.sin(u * PI / 2)) ** 6; D.stand(T, .1, -1.15 + .18 * k, 0); const q = T.pose; q.armR = [-1.25 - .3 * k, 0, -.05]; q.foreR = [-.5 + .45 * k, 0, 0]; q.wR = [0, -.18, 1]; q.armL = [-.2, 0, .8]; q.foreL = [-1.4, 0, -.8]; q.upper = [.1 + .22 * k, 0, 0]; q.head = [.1, 0, 0]; D.beat(u, 2, 1, () => D.sfx('thud', .25)); C.pose.upper = [.12 + .4 * k, 0, 0]; C.pose.head = [.35 - .8 * k, 0, 0]; C.pose.hip = [0, -.5 + .12 * k, .1 * k]; },
  circle(u, T, C, D) { const a = u / 16 * PI * 4, r = 1.15, s = Math.sin(u * PI); D.stand(T, Math.sin(a) * r, Math.cos(a) * r, a + PI); D.legs(T, u); const q = T.pose; q.armR = [-1.5, 0, -.1]; q.foreR = [-.5 + .3 * s, 0, .3 * s]; q.armL = [-.2, 0, .8]; q.foreL = [-1.4, 0, -.8]; q.upper = [.28, 0, 0]; q.head = [.2, 0, .15 * s]; C.pose.head = [-.1, clamp(Math.sin(a) * 1.1, -.9, .9) * (Math.cos(a) > -.3 ? 1 : .4), 0]; },
  hat(u, T, C, D) { D.stand(T, -.85, .1, PI / 2); const on = u > 2 && u < 14, s = Math.sin(u * PI), q = T.pose, up = step(u, 2, 3.2) * (1 - step(u, 12.6, 14)), r = step(u, .6, 2); q.armR = [lerp(-1.5 * r, -2.95, up), 0, -.1 + .2 * s * up]; q.foreR = [-.15, 0, 0]; q.armL = [-.3, 0, .7]; q.foreL = [-1.2, 0, -.6]; q.head = [-.25 * up, 0, .1 * s]; q.upper = [.15 * (1 - up), 0, .06 * s]; T.pos.y = .16 * up * Math.max(0, s); if (on) D.snatch(C, T); else D.giveBack(C); C.pose.head = [lerp(.35, -.6, up), lerp(0, -.5, up), .1 * s * up]; C.pose.hip = [0, -.5 + .08 * up * Math.max(0, s), 0]; },
  dunk(u, T, C, D) { D.stand(T, .85, .05, -PI / 2); const q = T.pose, k = step(u, 2, 3.5) * (1 - step(u, 12, 13.5)), wet = u > 3.6 && u < 11; q.armR = [-2.3 * k - .3, 0, -.05]; q.foreR = [-.35, 0, 0]; q.armL = [-.2, 0, .8]; q.foreL = [-1.4, 0, -.8]; q.head = [.25, 0, .1 * Math.sin(u * 2)]; q.upper = [.1, 0, 0]; if (wet) D.pour(C); D.mug(T, k > .05 ? (wet ? 2.1 : 0) : null); C.pose.head = wet ? [.5, .55 * Math.sin(u * 7), .2 * Math.sin(u * 7)] : [.4, 0, 0]; C.pose.upper = [.18, 0, wet ? .08 * Math.sin(u * 9) : 0]; },
  wiggle(u, T, C, D) { D.stand(T, 0, 1.05, 0); const s = Math.sin(u * PI), q = T.pose; q.upper = [.75, 0, -.12 * s]; q.head = [-.5, .5 * Math.sin(u * PI / 4), 0]; q.hip = [.1 * s, -.08, -.05]; q.thR = [-.55, 0, -.2 + .12 * s]; q.thL = [-.55, 0, .2 + .12 * s]; q.shR = q.shL = [.75, 0, 0]; q.armR = [.5, 0, -.5]; q.armL = [.5, 0, .5]; q.foreR = [-1.3, 0, .4]; q.foreL = [-1.3, 0, -.4]; C.pose.head = [-.15, .9, .15]; C.pose.upper = [-.18, .2, 0]; },
  hotfoot(u, T, C, D) { D.stand(T, .35, 2.1, PI); const s = Math.sin(u * PI * 1.5), a = Math.max(0, s), c = Math.max(0, -s), q = T.pose, up = step(u, 0, 1.2) * (1 - step(u, 14.6, 16)); q.armR = [-1.05 * up, .05, -.05]; q.foreR = [-.1, 0, 0]; q.wR = [0, -.55, 1]; q.armL = [-.2, 0, .8]; q.foreL = [-1.4, 0, -.8]; q.head = [.15, 0, .1 * s]; Object.assign(C.pose, { hip: [0, -.5 * (1 - up), 0], thR: [-1.3 * a * up - .05, 0, -.1], shR: [1.5 * (1 - up) + 1.4 * a * up, 0, 0], thL: [-1.3 * c * up - .05, 0, .1], shL: [1.5 * (1 - up) + 1.4 * c * up, 0, 0], head: [.45, 0, 0], upper: [.1, 0, .1 * s * up] }); C.pos.y = .2 * up * Math.abs(s); if (up > .9) D.beat(u, 2, 0, () => D.shot(T, C)); },
  lecture(u, T, C, D) { D.stand(T, 0, 1.25, PI); const s = Math.sin(u * PI * 2), q = T.pose; q.armR = [-1.6, 0, -.1]; q.foreR = [-.75 + .35 * s, 0, .1]; q.armL = [.4, 0, .25]; q.foreL = [-.9, 0, -.9]; q.upper = [.3, .1 * Math.sin(u), 0]; q.head = [.2, 0, .12 * s]; C.pose.head = [.55, 0, .12 * Math.sin(u * 2)]; C.pose.upper = [.25, 0, 0]; }
};
const TORMENT = { w: ['hat', 'poke', 'wiggle', 'dunk', 'circle'], b: ['lecture', 'hat', 'dunk', 'poke', 'circle'] };

export const Party = {
  /** Somebody who is not there: keeps the blocking working when nobody is left to fill a part. */
  nobody(color) { const p = new Piece(this.d.scene, color, 'p', 0); this.extras.push(p); p.busy = p.stash = p.ghost = true; p.root.visible = p.base.visible = p.mark.visible = false; return p; },
  /** Everybody to the middle of the board. side: who won. */
  party(side, lead) {
    const d = this.d, all = this.moved.filter(p => !p.dead && !p.ghost), W = all.filter(p => p.color === side), L = all.filter(p => p.color !== side), men = L.filter(p => !p.bast), rows = Math.max(1, Math.ceil(men.length / 8)), zc = -.9, rx = clamp(Math.min(8, men.length) * .8 + 1.5, 2.7, 7), rz = men.length ? 2.5 + rows * .55 : 2.3;
    this.fete = { side, t: 0, all, caps: [], ring: [], forts: [], lead: null, rx, rz, zc, side0: side === 'w' ? 1 : -1, hats: new Map(), mugs: new Map(), last: new Map() }; const F = this.fete; this.calJoy = false; this.seat = null; this.crew = [];
    for (const p of all) { p.stash = false; p.busy = true; p.root.visible = true; p.base.visible = p.mark.visible = false; p.root.rotation.z = 0; }
    men.forEach((p, i) => { const r = Math.floor(i / 8), n = Math.min(8, men.length - r * 8); p.pos.set(((i % 8) - (n - 1) / 2) * 1.6, 0, zc + (r - (rows - 1) / 2) * 1.9); p.root.rotation.y = 0; p.resetPose(); this.kneel(p); for (const w of ['wR', 'wL']) p.j[w].visible = false; F.caps.push({ p, x: p.pos.x, z: p.pos.z, ph: rand(6.28), rest: structuredClone(p.pose) }); });
    L.filter(p => p.bast).forEach((p, i) => { p.pos.set(-1.3 + i * 2.6, 0, -6.6); p.root.rotation.y = 0; });
    W.filter(p => p.bast).forEach((p, i) => { p.pos.set(i % 2 ? -7.1 : 7.1, 0, 5.4 - Math.floor(i / 2) * 2.4); p.root.rotation.y = 0; F.forts.push(p); });
    const feet = W.filter(p => !p.bast), free = feet.filter(p => p !== lead), many = Math.min(men.length, 5, Math.ceil(free.length / 2)); for (const p of feet) { p.resetPose(); for (const w of ['wR', 'wL']) if (p.j[w]) p.j[w].visible = true; }
    // Nobody left but the king: he does his own tormenting.
    const order = ['p', 'n', 'b', 'q'], mean = free.slice().sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type)).slice(0, many); if (!free.length && lead && men.length) mean.push(lead); const gap = men.length / Math.max(1, mean.length); F.pairs = mean.map((T, i) => ({ T, home: i, gap, k: i, v: null }));
    F.ring = free.filter(p => !mean.includes(p)).map((p, i, A) => ({ p, a: i / A.length * PI * 2, f: i % 2, set: p.type === 'q' ? SET.gown : SET[side] })); F.lead = lead && !mean.includes(lead) ? { p: lead, f: 0, set: SET[side] } : null; if (F.lead) { F.at = men.length || F.ring.length ? V3(0, 0, zc + rz + 1.7) : V3(0, 0, 1); }
    this.fetePose(0);
  },
  /** Sounds stop after a while, so the result screen is not a racket. */
  feteHelp() {
    const F = this.fete, d = this.d, me = this; return F.help ||= {
      sfx(n, v) { if (F.t < 24 && !d.skipping) d.audio.sfx(n, { v }); }, beat(u, every, off, fn) { const k = Math.floor((u - off) / every); if (k !== F.last.get(fn.name + F.now)) { const first = !F.last.has(fn.name + F.now); F.last.set(fn.name + F.now, k); if (!first && u > .3) fn(); } },
      stand(T, x, z, yaw) { T.pos.set(F.cap.x + x, 0, F.cap.z + z); T.root.rotation.y = yaw; }, legs(T, u) { const k = Math.sin(u * PI); T.pose.thR = [-.5 * k, 0, -.05]; T.pose.thL = [.5 * k, 0, .05]; T.pose.shR = [.6 * Math.max(0, k), 0, 0]; T.pose.shL = [.6 * Math.max(0, -k), 0, 0]; },
      snatch(C, T) { const h = C.j.hat; if (!h || C.gone.has('hat')) return; if (!F.hats.has(C)) { F.hats.set(C, { h, par: h.parent, p: h.position.clone(), q: h.quaternion.clone(), s: h.scale.clone(), T }); d.scene.attach(h); this.sfx('whoosh', .5); } },
      giveBack(C) { me.hatBack(C); },
      mug(T, tip) { let m = F.mugs.get(T); if (tip === null) { if (m) m.visible = false; return; } if (!m) { m = new THREE.Group(); const w = new THREE.MeshStandardMaterial({ color: F.side === 'w' ? 0x7a4a24 : 0xf2efe6, roughness: .6 }), b = new THREE.MeshStandardMaterial({ color: 0xd9a441, metalness: .8, roughness: .3 }); m.add(new THREE.Mesh(new THREE.CylinderGeometry(.085, .075, .19, 18), w)); for (const y of [-.06, .06]) { const r = new THREE.Mesh(new THREE.TorusGeometry(.083, .01, 8, 22), b); r.rotation.x = PI / 2; r.position.y = y; m.add(r); } const h = new THREE.Mesh(new THREE.TorusGeometry(.055, .014, 8, 18), w); h.position.x = .11; m.add(h); this.g(m); F.mugs.set(T, m); } m.visible = true; T.root.updateWorldMatrix(true, true); T.j.wR.visible = false; T.j.wR.getWorldPosition(m.position); m.position.y += .04; m.rotation.set(0, T.root.rotation.y, 0); m.rotateX(tip); },
      g(m) { d.scene.add(m); },
      pour(C) { if (d.skipping || Math.random() > .5) return; const h = C.world('head'); h.y += .5; d.vfx.sparks(h, 3, .5, F.side === 'w' ? [.5, .26, .08] : [.42, .2, .07], { dir: V3(0, -1, 0), spread: .5, life: .45, size: .07, grav: -7 }); },
      shot(T, C) { if (d.skipping) return; const a = T.j.wR.getWorldPosition(V3()), b = C.pos.clone().add(V3(rand(-.3, .3), .05, .35)); d.vfx.flash(a, 0xffc070, 30, .1); d.vfx.puff(a, 3, { size: .2, life: .7, col: [.4, .38, .35], a: .5 }); d.vfx.sparks(b, 14, 3.5, [2.8, 1.7, .6], { dir: V3(0, 1, 0), life: .4 }); this.sfx('pistol', .3); }
    };
  },
  hatBack(C) { const F = this.fete, r = F && F.hats.get(C); if (!r) return; r.par.add(r.h); r.h.position.copy(r.p); r.h.quaternion.copy(r.q); r.h.scale.copy(r.s); F.hats.delete(C); },
  /** One dancer, b beats in. Nobody is quite on the beat, or puts quite the same into it, and the hips follow the feet. */
  dance(c, b, x, z, yaw) { const p = c.p, q = p.pose = structuredClone(p.rest), o = c.own ||= { late: rand(-.1, .1), sway: rand(.7, 1.25) }; b += .2 + o.late; const n = Math.floor(b / 8); q.ik = 0; q.wR = [-.1, 1, .3]; q.wL = [.1, 1, .3]; const [y, turn] = (p.chestDance || DANCES[c.set[n % c.set.length]])(q, b, c.f), s = Math.sin(b * PI + c.f * PI - .5); q.hip = [(q.hip?.[0] || 0) + .035 * s * o.sway, q.hip?.[1] || 0, q.hip?.[2] || 0]; q.upper = [q.upper[0], q.upper[1], q.upper[2] - .05 * s * o.sway]; p.pos.set(x, y, z); p.root.rotation.y = yaw + turn; this.glide(p, 'd' + n, .75); },
  /** Show figure p in the pose it has just been given. When `key` changes, whatever it was doing melts into the new thing over `secs` instead of cutting to it; if it has to cross the deck, it walks. */
  glide(p, key, secs) {
    const F = this.fete, L = F.flow ||= new Map(), now = { pose: p.pose, x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.root.rotation.y }; let f = L.get(p); if (!f) L.set(p, f = { key, t: 1, secs: 1 });
    if (f.key !== key) { f.key = key; if (f.was) { f.from = f.was; f.t = 0; const far = Math.hypot(f.was.x - now.x, f.was.z - now.z); f.far = far > .5; f.secs = Math.min(3, Math.max(secs, far / 2.6)); if (f.far) { const c = a => Math.atan2(Math.sin(a), Math.cos(a)), go = Math.atan2(now.x - f.was.x, now.z - f.was.z); f.out = c(go - f.was.yaw); f.home = go; } } }
    if (f.t < 1 && f.from) {
      f.t = Math.min(1, f.t + F.dt / f.secs); const k = ease.io(f.t), A = f.from, mix = (a, b) => a + (b - a) * k; for (const n in now.pose) { const a = A.pose[n], b = now.pose[n]; if (Array.isArray(b) && Array.isArray(a)) now.pose[n] = b.map((v, i) => mix(a[i] ?? v, v)); else if (typeof b === 'number' && typeof a === 'number') now.pose[n] = mix(a, b); }
      let w = now.yaw - A.yaw; w = Math.atan2(Math.sin(w), Math.cos(w)); let yaw = A.yaw + w * k; p.pos.set(mix(A.x, now.x), mix(A.y, now.y), mix(A.z, now.z));
      if (f.far) { const g = Math.sin(f.t * PI), s = Math.sin(f.t * f.secs * 9), q = now.pose; let v = now.yaw - f.home; v = Math.atan2(Math.sin(v), Math.cos(v)); yaw = A.yaw + f.out * step(f.t, 0, .32) + v * step(f.t, .66, 1); p.pos.z += .55 * g; p.pos.y += .035 * hop(f.t * f.secs * 9) * g; for (const [n, a] of [['thR', -.55 * s], ['thL', .55 * s], ['shR', .8 * pos(s)], ['shL', .8 * pos(-s)]]) q[n] = [lerp(q[n][0], a, g), q[n][1], q[n][2]]; }
      p.root.rotation.y = yaw;
    }
    f.was = { pose: structuredClone(p.pose), x: p.pos.x, y: p.pos.y, z: p.pos.z, yaw: p.root.rotation.y }; p.apply();
  },
  fetePose(dt) {
    const F = this.fete; F.t += dt; F.dt = dt; const b = F.t * BPS, D = this.feteHelp();
    for (const c of F.caps) { const q = c.p.pose = structuredClone(c.rest), s = Math.sin(F.t * 1.7 + c.ph); q.head = [.42 + .06 * s, .22 * Math.sin(F.t * .9 + c.ph), 0]; q.upper = [.12 + .012 * Math.sin(F.t * 31 + c.ph), 0, .03 * s]; c.p.pos.set(c.x, 0, c.z); }
    const turn = Math.floor(b / 16), u = b % 16; if (turn !== F.turn) { F.turn = turn; for (const C of [...F.hats.keys()]) this.hatBack(C); for (const m of F.mugs.values()) m.visible = false; for (const o of F.pairs) o.T.j.wR.visible = true; }
    F.pairs.forEach((o, i) => { const C = F.cap = F.caps[Math.floor((i + .5) * o.gap + turn * (F.caps.length > F.pairs.length ? 1 : 0)) % F.caps.length], L = TORMENT[F.side]; o.v = i === 0 && turn % 3 === 0 && o.T.type !== 'q' ? 'hotfoot' : L[(i + turn) % L.length]; F.now = o.T.key + i; o.T.pose = structuredClone(o.T.rest); o.T.pose.ik = 0; o.T.pose.wR = [-.1, 1, .3]; o.T.pose.wL = [.1, 1, .3]; o.T.pos.y = 0; TEASES[o.v](u, o.T, C.p, D); C.key = o.v + turn; this.glide(o.T, 'T' + turn, .8); o.on = C.p; });
    for (const c of F.caps) { this.glide(c.p, c.key || 'rest', .7); c.key = null; }
    for (const r of F.hats.values()) { r.T.root.updateWorldMatrix(true, true); r.T.j.wR.visible = false; r.T.j.wR.getWorldPosition(r.h.position); r.h.position.y += .06; r.h.rotation.set(0, F.t * 1.5, .25 * Math.sin(F.t * 7)); }
    for (const c of F.ring) { const a = c.a + F.t * .2, x = Math.sin(a) * F.rx, z = Math.cos(a) * F.rz; const go = Math.atan2(Math.cos(a) * F.rx, -Math.sin(a) * F.rz); this.dance(c, b, x, F.zc + z, .95 * Math.sin(go)); }
    if (F.lead) { this.dance(F.lead, b + 8, F.at.x + Math.sin(b * PI / 8) * .8, F.at.z, 0); }
    for (const [i, p] of F.forts.entries()) p.root.rotation.z = Math.sin(b * PI / 2 + i * PI) * .045;
  },
  /** Three looks at it, near to far. go: how long each lasts. */
  async feteShots(S, wait) {
    const F = this.fete, o = F.pairs[0]; if (o) { const C = F.caps.find(c => c.p === o.on) || F.caps[0]; S([C.x + 2.7, 1.5, C.z + 3.5], [C.x + .1, .95, C.z + .4], 44); S([C.x + 2.1, 1.35, C.z + 3.2], [C.x + .1, .95, C.z + .4], 42, 3.4, ease.lin); await wait(3.4); }
    if (F.lead || F.ring.length) { const z = F.lead ? F.at.z : F.zc + F.rz; S([-3.2, .9, z + 4.0], [.2, 1.3, z - .4], 46); S([-1.8, 1.1, z + 3.9], [.2, 1.3, z - .4], 46, 3, ease.lin); await wait(3); }
    // closer when there are only a few of them
    const k = clamp((F.all.length - 4) / 12), at = (a, b) => a.map((v, i) => lerp(v, b[i], k)); S(at([3.4, 2.2, 5.6], [5.5, 3.2, 9.5]), at([.1, 1.1, -1], [.2, 1.6, -1.2]), 48); await S(at([1.7, 3.1, 7.4], [2.4, 5.4, 13.2]), at([.1, 1.7, -2.4], [.1, 2.0, -2.2]), 46, 3.4, ease.io);
  },
  feteOver() { const F = this.fete; if (!F) return; for (const C of [...F.hats.keys()]) this.hatBack(C); for (const m of F.mugs.values()) { this.d.scene.remove(m); m.traverse(o => { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); } for (const p of F.all) { p.root.rotation.z = 0; if (p.j.wR) p.j.wR.visible = true; if (p.j.wL) p.j.wL.visible = true; } this.fete = null; }
};
