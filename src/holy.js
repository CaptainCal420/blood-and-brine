// The chaplain has friends in high places. On the light squares he calls down the light; on the dark ones, a hand.
import * as THREE from 'three'; import { V3, rand, clamp, lerp, ease } from './util.js';
const PI = Math.PI, GOLD = new THREE.Color(3.2, 2.1, .7), glow = (c, o = 1) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false });
const PRAY = { ik: 0, armR: [-.95, .42, 0], armL: [-.95, -.42, 0], foreR: [-1.35, .32, 0], foreL: [-1.35, -.32, 0], upper: [.08, 0, 0], head: [.35, 0, 0] }, RAISE = { ik: 0, armR: [-2.55, 0, -.45], armL: [-2.55, 0, .45], foreR: [-.35, 0, 0], foreL: [-.35, 0, 0], upper: [-.18, 0, 0], head: [-.45, 0, 0] };
/** A ring of light over somebody's head; it follows him about. */
function halo(d, P) { const o = new THREE.Mesh(new THREE.TorusGeometry(.2, .016, 10, 44), glow(GOLD.clone(), 0)); o.rotation.x = PI / 2 - .12; d.scene.add(o); return { o, put(k) { o.material.opacity = k; o.position.copy(P.world('head')).add(V3(0, .92 * P.t.scale, 0)); } }; }
/** A shaft of light from the clouds, soft at the edges, brightest at the top. */
function shaft(d, at, r) {
  const g = new THREE.Group(), L = [[r, .2], [r * .72, .26], [r * .4, .4]].map(([w, o]) => { const c = new THREE.CylinderGeometry(w * .55, w, 15, 36, 8, true), p = c.attributes.position, a = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) { const k = .35 + .65 * clamp((p.getY(i) + 7.5) / 15); a.set([k, k, k], i * 3); } c.setAttribute('color', new THREE.BufferAttribute(a, 3)); const m = glow(GOLD.clone().multiplyScalar(.24), 0); m.vertexColors = true; const x = new THREE.Mesh(c, m); x.userData.o = o; g.add(x); return x; });
  const disc = new THREE.Mesh(new THREE.RingGeometry(r * .8, r, 48).rotateX(-PI / 2), glow(GOLD.clone().multiplyScalar(.6), 0)); disc.position.y = -7.44; disc.userData.o = .8; g.add(disc); L.push(disc); g.position.copy(at).setY(7.5); d.scene.add(g);
  return { g, set(k) { for (const m of L) m.material.opacity = m.userData.o * k; }, free() { g.removeFromParent(); for (const m of L) { m.geometry.dispose(); m.material.dispose(); } } };
}
/** The hand itself: a white cuff edged in gold, coming out of a cloud, one finger out. It points down. */
function mighty() {
  const g = new THREE.Group(), skin = new THREE.MeshStandardMaterial({ color: 0xf2c9a4, roughness: .55, emissive: 0xffb860, emissiveIntensity: .06 }), white = new THREE.MeshStandardMaterial({ color: 0xf6f1e4, roughness: .8, emissive: 0xffe0a0, emissiveIntensity: .05 }), gold = new THREE.MeshStandardMaterial({ color: 0xe0a83a, metalness: .9, roughness: .28, emissive: 0xa86a10, emissiveIntensity: .5 });
  const cap = (r, l, m, p, e = [0, 0, 0], s) => { const o = new THREE.Mesh(new THREE.CapsuleGeometry(r, l, 8, 18), m); o.position.set(...p); o.rotation.set(...e); if (s) o.scale.set(...s); o.castShadow = true; g.add(o); return o; };
  cap(.155, .62, skin, [-.33, .5, 0]); const nail = new THREE.Mesh(new THREE.SphereGeometry(.1, 16, 12), new THREE.MeshStandardMaterial({ color: 0xffe6da, roughness: .25 })); nail.scale.set(.85, 1.2, .3); nail.position.set(-.33, .2, .138); g.add(nail);
  for (let i = 0; i < 3; i++) { cap(.15 - i * .008, .24, skin, [-.02 + i * .29, .96, .2], [.5, 0, 0]); cap(.14 - i * .008, .2, skin, [-.02 + i * .29, 1.0, .42], [-.35, 0, 0]); }
  cap(.5, .34, skin, [.06, 1.42, 0], [0, 0, 0], [1, 1, .58]); cap(.16, .5, skin, [-.34, 1.16, .34], [.5, 0, -1.05]); cap(.4, .7, skin, [.06, 2.15, 0], [0, 0, 0], [1, 1, .8]);
  const cuff = new THREE.Mesh(new THREE.CylinderGeometry(.78, .62, 1.5, 36), white); cuff.position.set(.06, 3.0, 0); g.add(cuff); for (const [y, r] of [[2.28, .635], [2.5, .665]]) { const t = new THREE.Mesh(new THREE.TorusGeometry(r, .05, 12, 44), gold); t.rotation.x = PI / 2; t.position.set(.06, y, 0); g.add(t); }
  g.userData.free = () => g.traverse(o => { o.geometry?.dispose(); o.material?.dispose(); }); return g;
}
const choir = (sfx, v = 1) => { sfx('bell', { v }); sfx('bell', { v: v * .7, d: .5 }); };
const motes = (v, c, n = 10) => v.sparks(c, n, 1.2, [3.2, 2.2, .8], { life: 1.3, size: .07, grav: -.6 });
export const HOLY = {
  /** Let there be light. There is. It picks the man up, and there is rather too much of it. */
  async wrath({ d, v, A, V, f, s, P, S, ap, vp, tw, wait, sfx, hit, say, dir }) {
    A.pos.copy(P(-2.7, 0, 0)); A.stow(true); const H = halo(d, A); let B; try {
      S([-1.25, 1.3, 1.1], [-2.7, 0, 1.35], 36); await ap(PRAY, .4, ease.out); say(); await tw(.55, k => H.put(k)); await wait(.35);
      S([-4.0, 1.9, .7], [-1.0, 0, 1.9], 54); sfx('thunder', { v: .8 }); choir(sfx); ap(RAISE, .45, ease.out3); B = shaft(d, V.pos, 1.0); vp({ head: [-.75, 0, 0], armR: [-1.2, 0, -.5], armL: [-1.2, 0, .5], foreR: [-1.2, 0, 0], foreL: [-1.2, 0, 0], upper: [-.15, 0, 0], ik: 0 }, .3); await tw(.5, k => { B.set(k); H.put(1); }, ease.out); d.scream(V, { v: .6 }); d.weapons(V, V3(0, 1, 0));
      // Up he goes.
      S([.9, 3.1, .45], [0, 0, 1.9], 50); S([.2, 3.3, .9], [0, 0, 2.2], 46, 1.15, ease.io); vp({ armR: [-.3, 0, -1.5], armL: [-.3, 0, 1.5], foreR: [-.15, 0, 0], foreL: [-.15, 0, 0], head: [-.6, 0, 0], upper: [-.25, 0, 0], thR: [.1, 0, -.05], thL: [.25, 0, .05], shR: [.3, 0, 0], shL: [.5, 0, 0] }, .7);
      const y0 = V.pos.y; await tw(1.15, (k, r) => { V.pos.y = y0 + 1.25 * k + .03 * Math.sin(r * 22); V.apply(); B.set(1 + .9 * r * r); if (Math.random() < .5) motes(v, V.pos.clone().add(V3(rand(-.7, .7), rand(.1, 1.8), rand(-.7, .7))), 2); }, ease.io); sfx('heart', { v: 1.2 }); await wait(.2);
      const c = V.world('chest'); for (let i = 0; i < 4; i++) v.bolt(c.clone().add(V3(rand(-1.4, 1.4), 9, rand(-1.4, 1.4))), c, 0xffd070, .28, .5); v.flash(c, 0xffe2a0, 190, .35); v.ring(c, 0xffd070, 4.5, .6); sfx('thunder', { v: 1.3 }); sfx('boom', { v: .9 }); d.impact(.9, .14, .5); d.burst(V, c, 6.5, { up: 1.2 }); motes(v, c, 60);
      S([-.4, 4.4, .6], [-.3, 0, 1.7], 54, .1); await wait(.6); await tw(.5, k => B.set(1.9 * (1 - k))); S([-1.5, 1.0, 1.4], [-2.7, 0, 1.4], 34); await ap(PRAY, .35); await ap({ head: [.55, 0, 0] }, .25); sfx('bell', { v: .7 }); await wait(.45); await tw(.25, k => H.put(1 - k));
    } finally { B?.free(); H.o.removeFromParent(); H.o.geometry.dispose(); V.pos.y = Math.max(0, V.pos.y); }
  },
  /** Ask, and ye shall receive. */
  async hand({ d, v, A, V, f, s, P, S, ap, vp, tw, wait, sfx, say, dir }) {
    A.pos.copy(P(-2.7, 0, 0)); A.stow(true); const H = halo(d, A), G = mighty(), B = shaft(d, V.pos, 1.5); G.visible = false; G.rotation.y = Math.atan2(-f.x, -f.z); d.scene.add(G); const tipOff = V3(-.33, .05, 0).applyAxisAngle(V3(0, 1, 0), G.rotation.y), put = (y, sx = 0) => G.position.copy(V.pos).sub(tipOff).addScaledVector(s, sx).setY(y); try {
      S([-1.25, 1.3, 1.1], [-2.7, 0, 1.35], 36); await ap(PRAY, .4, ease.out); say(); await tw(.5, k => H.put(k)); await ap({ head: [-.5, 0, 0], armR: [-2.6, 0, -.15], foreR: [-.3, 0, 0] }, .35, ease.out); await wait(.2);
      const hy = V.world('head').y + .5; S([-3.2, 4.0, .6], [0, 0, 2.5], 58); sfx('thunder', { v: .9 }); choir(sfx); vp({ head: [-.5, 0, 0], ik: 0 }, .3); tw(.4, k => B.set(k * .45)); put(9); G.visible = true; for (let i = 0; i < 14; i++) v.puff(V.pos.clone().add(V3(rand(-1.6, 1.6), rand(5.6, 7), rand(-1.6, 1.6))), 2, { size: 1.7, sp: .5, col: [.9, .8, .62], a: .5, life: 2.2 }); await tw(.8, k => put(lerp(9, hy, k)), ease.out3);
      // It would like a word first.
      S([-1.9, 2.6, .9], [0, 0, 1.95], 48); vp({ armR: [-2.2, 0, -.3], armL: [-2.2, 0, .3], foreR: [-.8, 0, 0], foreL: [-.8, 0, 0], upper: [-.1, 0, 0] }, .3); await wait(.15); for (let i = 0; i < 3; i++) { sfx('whoosh', { v: .35 }); await tw(.17, k => { put(hy, .3 * Math.sin(k * PI) * (i % 2 ? -1 : 1)); G.rotation.z = .13 * Math.sin(k * PI) * (i % 2 ? -1 : 1); }, ease.io); } G.rotation.z = 0; vp({ head: [-.2, 0, .25] }, .2); d.scream(V, { v: .8 }); await tw(.28, k => put(hy + .9 * k), ease.out); await wait(.12); sfx('whoosh', { v: 1.3 }); d.weapons(V, V3(0, 1, 0));
      const sc = V.root.scale.clone(); await tw(.11, k => { const y = lerp(hy + .9, .1, k); put(y); const q = clamp((y - .05) / hy, .07, 1); V.root.scale.set(sc.x * (1 + (1 - q) * .55), sc.y * q, sc.z * (1 + (1 - q) * .55)); }, ease.in3);
      const c = V.pos.clone().setY(.25); V.root.scale.copy(sc); V.root.updateWorldMatrix(true, true); sfx('slam', { v: 1.5 }); sfx('crunch', { v: 1.4 }); sfx('splat', { v: 1.4 }); d.impact(1, .12, .5); d.burst(V, V.world('chest'), 5, { up: .35 }); v.blood(c, V3(0, .35, 0), 280, 8, 1.3, .08); v.ring(c, 0xffd070, 4, .5); v.puff(c, 22, { sp: 4, size: .9, col: [.4, .34, .25] }); d.world.decals.crater(V.pos.x, V.pos.z, 1.05); await wait(.4);
      for (let i = 0; i < 2; i++) { await tw(.13, k => put(.1 + .05 * Math.sin(k * PI), (i ? -1 : 1) * .16 * Math.sin(k * PI))); sfx('splat', { v: .5 }); } /* and a little twist, to be sure */
      S([-3.4, 3.3, .7], [-.2, 0, 2.1], 56); tw(.8, k => B.set(.45 * (1 - k))); await tw(.75, k => put(lerp(.1, 9.5, k)), ease.in); G.visible = false; S([-1.5, 1.0, 1.4], [-2.7, 0, 1.4], 34); await ap(PRAY, .3); await ap({ head: [.55, 0, 0] }, .2); sfx('bell', { v: .7 }); await wait(.45); await tw(.2, k => H.put(1 - k));
    } finally { B.free(); G.removeFromParent(); G.userData.free(); H.o.removeFromParent(); H.o.geometry.dispose(); }
  }
};
