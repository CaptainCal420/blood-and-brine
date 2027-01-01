// The things under the plank. Each is modelled about one unit across, faces +z, and is scaled up on stage.
import * as THREE from 'three';
import { V3, rand, lerp, clamp } from './util.js';
import { E, K, M2, sculpt, line } from './sculpt.js';
import { materials, Part, inst, cyl, sph, cone, tor, cap, lathe, C } from './models.js?v=7';
const PI = Math.PI, Y = V3(0, 1, 0);
let WET; const wet = () => WET ||= Object.assign(materials().k.clone(), { roughness: .26, bumpScale: 1.6 });
/** Build a part and hang it on a parent. Skin gets a wet shine. */
const make = (par, fn, p = [0, 0, 0]) => { const q = new Part(); fn(q); const g = inst(q.tpl()); g.traverse(o => { if (o.isMesh) { if (o.material === materials().k) o.material = wet(); o.frustumCulled = false; } }); g.position.set(...p); g.rotation.order = 'YXZ'; par && par.add(g); return g; };
const blob = (q, col, p, s, r = [0, 0, 0], m = 'k') => q.add(sph(1, 20, 14), col, m, p, r, s);
const lump = (a, f) => (x, y, z) => a * Math.sin(x * f + 1) * Math.sin(y * f * 1.1) * Math.sin(z * f * .9 + 2);
class Beast {
  constructor(scene, scale) { this.scene = scene; this.g = new THREE.Group(); this.g.rotation.order = 'YXZ'; this.g.scale.setScalar(scale); this.g.visible = false; this.g.position.y = -30; scene.add(this.g); this.t = rand(9); }
  /** Local point to world. */
  at(x, y, z, o = this.g) { o.updateWorldMatrix(true, false); return V3(x, y, z).applyMatrix4(o.matrixWorld); }
  update(dt) { this.t += dt; if (this.g.visible) this.live && this.live(this.t, dt); }
  dispose() { this.dead = true; this.scene.remove(this.g); this.g.traverse(o => o.geometry && o.geometry.dispose()); }
}

export class Megalodon extends Beast {
  constructor(s) {
    super(s, 4.1); const top = (x, y, z) => { const k = clamp((y + .06 + .05 * Math.sin(z * 9)) * 9); return [lerp(1, .27, k), lerp(1, .34, k), lerp(1, .4, k)]; }, pale = 0x9ea6a3, fin = (r, h, sw) => sculpt([K(0, 0, r * .45, 0, h, -sw, r * .5, .02), K(0, 0, -r * .45, 0, h, -sw, r * .5, .02)], { res: .02, k: .06, ao: 0 });
    make(this.g, q => {
      q.add(sculpt([K(0, 0, -.95, 0, .02, -.1, .07, .33), E(0, .02, .05, .33, .35, .55), K(0, .06, .3, 0, .13, 1.0, .27, .075), E(0, .1, .6, .23, .17, .36), M2(E(.13, .16, .62, .1, .08, .2)), E(0, -.13, .74, .215, .13, .42, { sub: 1, k: .03 })], { res: .021, k: .12, tint: top, warp: lump(.008, 26) }), pale, 'k');
      blob(q, 0x4a0810, [0, -.03, .45], [.19, .09, .3]); for (const z of [.0, .09, .18, .27, .36]) q.two(line([[.31, .17, z - .02], [.335, .02, z], [.3, -.12, z + .02]], .008, false, 10, 6), 0x15181a, 'k', [0, 0, 0]);
      q.add(fin(.4, .46, .3), 0x2f3b42, 'k', [0, .28, .0], [0, 0, 0], [.16, 1, 1]).add(fin(.12, .1, .07), 0x2f3b42, 'k', [0, .2, -.72], [0, 0, 0], [.2, 1, 1]).two(fin(.34, .56, .26), 0x3a474f, 'k', [.24, -.12, .22], [0, 0, -1.95], [.14, 1, 1]);
      q.two(sph(.036, 16, 12), 0x030303, 's', [.215, .15, .73]).two(tor(.04, .009), 0x20282d, 'k', [.212, .15, .73], [0, PI / 2, 0]); for (let i = 0; i < 4; i++) q.add(line([[.1 + i * .05, .3 - i * .03, .3 - i * .06], [.2 + i * .03, .2, .42 - i * .05], [.27, .08, .5 - i * .05]], .007, false, 10, 5), 0xc9a6a0, 'k');
      for (let r = 0; r < 2; r++) for (let i = 0; i < 19; i++) { const a = (i / 18 - .5) * 2.7, x = Math.sin(a) * (.185 - r * .03), z = .55 + Math.cos(a) * (.4 - r * .05); q.add(cone(.022, .1 - r * .02, 6), 0xf4f0e2, 'k', [x, -.045 - r * .01, z], [PI + .12 * Math.cos(a), 0, 0], [1, 1, .5]); }
    });
    this.jaw = make(this.g, q => { q.add(sculpt([M2(K(.19, .02, 0, .12, -.02, .4, .05, .045)), K(-.1, -.02, .42, .1, -.02, .42, .05), E(0, -.08, .18, .17, .05, .28)], { res: .02, k: .07 }), pale, 'k'); blob(q, 0x5a0a12, [0, -.035, .2], [.14, .035, .22]); for (let i = 0; i < 17; i++) { const a = (i / 16 - .5) * 2.7; q.add(cone(.02, .09, 6), 0xf4f0e2, 'k', [Math.sin(a) * .16, .06, .06 + Math.cos(a) * .37], [0, 0, 0], [1, 1, .5]); } }, [0, -.13, .42]);
    this.tail = make(this.g, q => { q.add(sculpt([K(0, 0, .05, 0, .02, -.3, .075, .035)], { res: .02 }), 0x59666c, 'k'); q.add(fin(.2, .52, .34), 0x3a474f, 'k', [0, .0, -.24], [0, 0, 0], [.16, 1, 1]).add(fin(.18, .36, .22), 0x3a474f, 'k', [0, .02, -.24], [0, 0, PI], [.16, 1, 1]); }, [0, 0, -.95]); this.open = .1;
  }
  live(t) { this.tail.rotation.y = Math.sin(t * 7) * .45; this.jaw.rotation.x = this.open; }
}

export class SeaSerpent extends Beast {
  constructor(s, world) {
    super(s, 1.55); this.neck = world.tentacle({ r: .62, len: 9, spiked: true, taper: .42, col: [.05, .22, .17, .32, .34, .2] }); this.neck.vis = false; const green = 0x2b7a5e, tint = (x, y) => { const k = clamp((y + .05) * 6); return [lerp(1.6, .8, k), lerp(1.25, .85, k), lerp(.9, .85, k)]; };
    make(this.g, q => {
      q.add(sculpt([E(0, .08, -.15, .36, .3, .42), E(0, .1, .35, .26, .15, .42), E(0, .1, .72, .17, .1, .18), M2(K(.13, .3, .05, .2, .24, .42, .07, .035)), M2(E(.09, .18, .82, .04, .035, .05)), E(0, -.1, .48, .2, .1, .5, { sub: 1, k: .03 })], { res: .021, k: .1, tint, warp: lump(.012, 34) }), green, 'k');
      blob(q, 0x5a0a16, [0, .0, .2], [.2, .07, .34]); for (const [x, z, h] of [[.13, .84, .3], [.17, .62, .16], [.19, .48, .13], [.2, .34, .11], [.06, .9, .13]]) q.two(cone(.028, h, 8), 0xf2ead0, 'k', [x, .02 - h / 2, z], [PI + .15, 0, 0]);
      q.two(sph(.066, 16, 12), new THREE.Color(5, 2.2, .1), 'g', [.245, .2, .33]).two(sph(.05, 10, 8), 0x000000, 'k', [.275, .2, .35], [0, .5, 0], [.35, 1.25, .5]);
      for (let i = 0; i < 6; i++) { const a = -.5 + i * .36; q.two(sph(1, 10, 6), i % 2 ? 0x8a2a2a : 0xb5502a, 'k', [.36 + Math.cos(a) * .2, .1 + Math.sin(a) * .26, -.32], [0, .5, a], [.26, .055, .018]).two(cone(.018, .5, 6), 0xd8caa0, 'k', [.34 + Math.cos(a) * .25, .1 + Math.sin(a) * .3, -.33], [0, 0, a - PI / 2]); }
      q.two(line([[.17, .33, -.2], [.26, .58, -.42], [.22, .78, -.78]], .045, false, 18, 8), 0xd8caa0, 'k', [0, 0, 0]).two(cone(.045, .22, 8), 0xd8caa0, 'k', [.2, .84, -.88], [-1.0, 0, 0]);
    });
    this.jaw = make(this.g, q => { q.add(sculpt([E(0, -.05, .1, .24, .09, .25), K(0, -.05, .2, 0, -.03, .72, .16, .09)], { res: .021, k: .08, tint: () => [1.4, 1.15, .9] }), green, 'k'); blob(q, 0x6a0c1a, [0, .015, .4], [.12, .03, .36]); for (let i = 0; i < 5; i++) q.two(cone(.022, .16 - i * .018, 8), 0xf2ead0, 'k', [.1 + i * .02, .09, .74 - i * .13]); q.add(line([[0, .04, .5], [0, .09, .85], [.05, .05, 1.05]], .018, false, 12, 6), 0xb01a3a, 'k').add(line([[0, .09, .85], [-.05, .06, 1.05]], .014, false, 8, 6), 0xb01a3a, 'k'); }, [0, -.06, -.08]);
    this.open = .1; this.H = V3(0, -20, 0); this.look = V3(-1, 0, 0); this.base = V3();
    this.neck.fn = u => { const b = this.base, h = this.H, d = this.look, e = V3(h.x - d.x * .5, h.y - d.y * .5, h.z - d.z * .5), hgt = Math.max(1, h.y - b.y), p1 = V3(b.x + 2.2, b.y + hgt * .55, b.z), p2 = V3(e.x - d.x * 3, e.y + .8, e.z - d.z * 3), a = 1 - u; const p = b.clone().multiplyScalar(a * a * a).addScaledVector(p1, 3 * a * a * u).addScaledVector(p2, 3 * a * u * u).addScaledVector(e, u * u * u); p.z += Math.sin(u * 5 + this.t * 1.6) * .28 * Math.sin(u * PI); return p; };
  }
  live(t) { this.neck.vis = true; this.g.position.copy(this.H); this.g.lookAt(this.H.clone().add(this.look)); this.jaw.rotation.x = this.open; }
  dispose() { this.neck.dispose(); super.dispose(); }
}

export class Angler extends Beast {
  constructor(s) {
    super(s, 2.7); const col = 0x3a3040, tint = (x, y, z) => { const n = .75 + .35 * Math.sin(x * 23) * Math.sin(y * 19 + 1) * Math.sin(z * 21); return [n, n, n]; };
    make(this.g, q => {
      q.add(sculpt([E(0, .06, -.1, .56, .52, .62), K(0, .02, -.5, 0, .04, -1.0, .3, .07), M2(E(.27, .4, .3, .13, .11, .14)), E(0, .32, .42, .36, .17, .2), E(0, -.1, .45, .43, .32, .5, { sub: 1, k: .05 })], { res: .024, k: .16, tint, warp: lump(.028, 17) }), col, 'k');
      blob(q, 0x3a0510, [0, -.05, .05], [.4, .3, .3]); for (let i = 0; i < 21; i++) { const a = (i / 20 - .5) * 2.9, l = .2 + .17 * Math.abs(Math.sin(i * 2.4)); q.add(cone(.02, l, 7), 0xe6f0dc, 'k', [Math.sin(a) * .4, .2 - l / 2, .22 + Math.cos(a) * .36], [PI - .16 * Math.cos(a), 0, -.1 * Math.sin(a)]); }
      q.two(sph(.075, 16, 12), new THREE.Color(.9, 1.2, .95), 'g', [.31, .42, .4]).two(sph(.03, 10, 8), 0x000000, 'k', [.33, .43, .468]); for (let i = 0; i < 9; i++) q.add(cone(.022, .26 + .1 * Math.sin(i * 2), 6), 0x5a4a5a, 'k', [Math.sin(i * 2.2) * .12, .56 - i * .035, .0 - i * .1], [-.5 - i * .06, 0, 0]);
      q.two(sph(1, 14, 10), 0x4a3a50, 'k', [.62, -.05, -.25], [0, .5, .35], [.28, .03, .2]); blob(q, 0x4a3a50, [0, .05, -1.2], [.03, .34, .24]);
    });
    this.jaw = make(this.g, q => { q.add(sculpt([M2(K(.42, .06, -.05, .3, -.02, .42, .1, .085)), K(-.24, -.02, .5, .24, -.02, .5, .09), E(0, -.13, .18, .36, .1, .38)], { res: .024, k: .12, tint, warp: lump(.02, 19) }), col, 'k'); blob(q, 0x4a0814, [0, -.06, .2], [.3, .05, .32]); for (let i = 0; i < 19; i++) { const a = (i / 18 - .5) * 2.8, l = .22 + .2 * Math.abs(Math.sin(i * 1.7 + 1)); q.add(cone(.022, l, 7), 0xe6f0dc, 'k', [Math.sin(a) * .38, .03 + l / 2, .06 + Math.cos(a) * .46], [.12, 0, 0]); } }, [0, -.2, .12]);
    this.rod = make(this.g, q => { q.add(line([[0, .5, .1], [0, 1.15, .1], [0, 1.72, .5], [0, 1.7, 1.02]], .02, false, 40, 7), 0x5a4a5a, 'k').add(sph(.1, 18, 14), new THREE.Color(.25, 1.5, 1.2), 'g', [0, 1.62, 1.08]).add(sph(.05, 12, 8), new THREE.Color(1.6, 2.6, 2.2), 'g', [0, 1.62, 1.16]); for (let i = 0; i < 6; i++) q.add(line([[0, 1.56, 1.08], [Math.sin(i) * .08, 1.42, 1.08 + Math.cos(i) * .08], [Math.sin(i) * .1, 1.3, 1.08 + Math.cos(i) * .12]], .006, false, 8, 5), 0x5fb8a0, 'k'); }); this.open = .12;
  }
  lure() { return this.at(0, 1.62, 1.08, this.rod); }
  live(t) { this.jaw.rotation.x = this.open; this.rod.rotation.z = Math.sin(t * 1.4) * .05; this.rod.rotation.x = Math.sin(t * 1.9) * .025; }
}

const SEG = (r0, r1, col) => q => q.add(lathe([[0, -.53], [r0 * .7, -.51], [r0, -.45], [r0 * 1.02, -.2], [r1 * 1.02, .25], [r1 * 1.25, .4], [r1 * 1.1, .49], [r1 * .6, .54], [0, .55]]), col, 'k');
const stretch = (g, a, b) => { const d = b.clone().sub(a), l = d.length(); g.position.copy(a).addScaledVector(d, .5); g.quaternion.setFromUnitVectors(Y, d.divideScalar(l || 1)); g.scale.set(1, l, 1); };
export class Crab extends Beast {
  constructor(s) {
    super(s, 2.5); const red = 0x2f4a55, tint = (x, y, z) => { const n = .72 + .4 * clamp(y * 3 + .4) + .12 * Math.sin(x * 40) * Math.sin(z * 37); return [n, n * .95, n * .9]; };
    make(this.g, q => {
      q.add(sculpt([E(0, 0, 0, .78, .24, .5), E(0, .12, -.05, .6, .22, .38), M2(E(.42, .12, .22, .2, .14, .16)), E(0, -.02, .5, .3, .1, .08, { sub: 1, k: .05 })], { res: .025, k: .12, tint, warp: lump(.016, 23) }), red, 'k'); for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 3.3; q.add(cone(.035, .16, 7), 0xc98a4a, 'k', [Math.sin(a) * .78, .04, Math.cos(a) * -.1 + .32 * Math.cos(a) + .06], [PI / 2 - .2, 0, -a]); } for (let i = 0; i < 22; i++) q.add(cone(.05, .06, 9), 0xc9c0a8, 'k', [Math.sin(i * 2.4) * (.1 + i * .024), .31 - (i * .024) ** 2 * .5, Math.cos(i * 2.4) * (.06 + i * .014) - .05]);
      q.two(line([[.16, .12, .42], [.18, .3, .5], [.2, .42, .54]], .03, false, 10, 8), red, 'k', [0, 0, 0]).two(sph(.07, 16, 12), 0x080808, 's', [.2, .47, .55]).two(sph(.022, 8, 6), new THREE.Color(5, 1, .3), 'g', [.21, .485, .612]); blob(q, 0x300408, [0, -.04, .44], [.2, .09, .06]);
      for (let i = 0; i < 4; i++) { const z = .18 - i * .16; q.two(sculpt([K(.6, -.05, z, 1.05, .28, z * 1.6, .07, .055), K(1.05, .28, z * 1.6, 1.4, -.35, z * 2.1, .055, .035), K(1.4, -.35, z * 2.1, 1.5, -.95, z * 2.3, .034, .01)], { res: .028, k: .03 }), red, 'k', [0, 0, 0]); }
    });
    this.mand = [1, -1].map(i => make(this.g, q => q.add(sculpt([K(0, 0, 0, -i * .04, -.12, .06, .045, .02)], { res: .02 }), 0xd8894a, 'k'), [i * .09, .02, .5]));
    this.arm = [1, -1].map(i => { const a = { i, u: make(this.g, SEG(.1, .12, red)), f: make(this.g, SEG(.12, .1, red)), hand: new THREE.Group(), w: V3(i * .9, .3, .8) }; this.g.add(a.hand); a.hand.rotation.order = 'YXZ'; make(a.hand, q => { q.add(sculpt([E(0, 0, .16, .2, .15, .26), K(-.07, 0, .3, -.1, 0, .62, .1, .05), K(-.1, 0, .62, -.02, 0, .84, .05, .014)], { res: .022, k: .08, tint, warp: lump(.012, 26) }), red, 'k'); for (let k = 0; k < 6; k++) q.add(cone(.022, .07, 6), 0xf2d9a8, 'k', [-.02 + k * .004, 0, .36 + k * .07], [0, 0, -PI / 2]); }); a.fing = make(a.hand, q => { q.add(sculpt([K(0, 0, 0, .06, 0, .28, .085, .06), K(.06, 0, .28, -.05, 0, .54, .06, .014)], { res: .022, k: .05, tint }), red, 'k'); for (let k = 0; k < 5; k++) q.add(cone(.022, .07, 6), 0xf2d9a8, 'k', [-.03, 0, .1 + k * .075], [0, 0, PI / 2]); }, [.13, 0, .28]); a.open = .4; a.yaw = 0; a.pitch = 0; return a; });
  }
  live(t) { this.mand.forEach((m, i) => m.rotation.z = Math.sin(t * 9 + i * PI) * .3); for (const a of this.arm) { const s = V3(a.i * .62, .02, .34), e = s.clone().lerp(a.w, .5).add(V3(a.i * .32, .3, -.12)); stretch(a.u, s, e); stretch(a.f, e, a.w); a.hand.position.copy(a.w); a.hand.rotation.set(a.pitch, a.yaw, a.i > 0 ? PI : 0); a.fing.rotation.y = a.open; } }
  /** Point between the claw tips. */
  grip(k) { return this.at(.02, 0, .5, this.arm[k].hand); }
  reach(k, p) { this.g.updateWorldMatrix(true, false); const a = this.arm[k], l = this.g.worldToLocal(p.clone()), s = V3(a.i * .62, .02, .34), d = l.clone().sub(s).normalize(); a.yaw = Math.atan2(d.x, d.z); a.pitch = -Math.asin(clamp(d.y, -1, 1)); return l.addScaledVector(d, -.5); }
}

export class Drowned extends Beast {
  constructor(s, n = 9) {
    super(s, 1); const bone = 0xb9c4a4, weed = 0x2c5a3a, B = (q, a, b, r = .024) => q.add(sculpt([K(...a, ...b, r), E(...a, r * 1.6, r * 1.5, r * 1.6), E(...b, r * 1.6, r * 1.5, r * 1.6)], { res: .015, k: .03 }), bone, 'k');
    const body = new Part(), arm = new Part(), fore = new Part(); body.add(sculpt([E(0, 1.68, 0, .115, .13, .135), E(0, 1.57, .05, .075, .07, .07), M2(E(.045, 1.685, .13, .036, .036, .05, { sub: 1, k: .01 })), E(0, 1.63, .14, .016, .024, .03, { sub: 1, k: .008 }), M2(E(.1, 1.6, .07, .03, .06, .05, { sub: 1, k: .02 }))], { res: .013, k: .05 }), bone, 'k').two(sph(.02, 10, 8), new THREE.Color(.5, 4.5, 3), 'g', [.045, 1.685, .098]); for (let i = 0; i < 7; i++) body.add(cap(.009, .02, 6), 0xe8e6cc, 'k', [-.036 + i * .012, 1.525, .115]);
    B(body, [0, .95, -.03], [0, 1.52, -.02], .032); for (let i = 0; i < 5; i++) { const y = 1.42 - i * .085, r = .16 + .03 * Math.sin(i * .8); body.add(tor(r, .015, PI * 1.7, 26), bone, 'k', [0, y, .02], [PI / 2, 0, -PI / 2 - PI * .85 + PI], [1, .72, 1]); } B(body, [-.21, 1.47, 0], [.21, 1.47, 0]); body.add(sculpt([M2(E(.09, .93, 0, .09, .07, .06)), E(0, .9, .02, .05, .05, .05)], { res: .018, k: .05 }), bone, 'k'); for (const i of [1, -1]) { B(body, [i * .1, .9, 0], [i * .13, .48, .05], .03); B(body, [i * .13, .48, .05], [i * .12, .04, 0]); }
    for (let i = 0; i < 9; i++) { const a = i * .7, x = Math.sin(a) * .17, z = Math.cos(a) * .12; body.add(line([[x, 1.45, z], [x * 1.25, 1.2, z * 1.3], [x * 1.1, .95 - (i % 3) * .13, z * 1.2]], .018, false, 12, 5), i % 3 ? weed : 0x1b2f3a, 'm'); } body.add(sculpt([E(0, 1.77, -.02, .135, .06, .15)], { res: .02 }), 0x26402f, 'm').two(line([[.09, 1.76, -.06], [.14, 1.6, -.05], [.12, 1.42, -.04]], .02, false, 10, 6), weed, 'm', [0, 0, 0]);
    B(arm, [0, 0, 0], [0, .34, 0]); B(fore, [0, 0, 0], [0, .32, 0], .02); for (let i = 0; i < 4; i++) fore.add(line([[(i - 1.5) * .02, .33, 0], [(i - 1.5) * .034, .42, .015], [(i - 1.5) * .03, .48, .06]], .0095, false, 8, 5), bone, 'k'); const T = [body, arm, fore].map(p => p.tpl()), mk = (t, par, p) => { const g = inst(t); g.traverse(o => { o.frustumCulled = false; if (o.material === materials().k) o.material = wet(); }); g.position.set(...p); g.rotation.order = 'YXZ'; par.add(g); return g; };
    this.men = Array.from({ length: n }, (_, i) => { const g = new THREE.Group(); g.rotation.order = 'YXZ'; this.g.add(g); mk(T[0], g, [0, 0, 0]); const arms = [1, -1].map(k => { const a = mk(T[1], g, [k * .21, 1.46, 0]); a.fore = mk(T[2], a, [0, .34, 0]); a.k = k; return a; }); return { g, arms, ph: i * 1.7, reach: .5 }; });
  }
  live(t) { for (const m of this.men) for (const a of m.arms) { const s = Math.sin(t * 4.2 + m.ph + a.k); a.rotation.set(lerp(2.7, .45, m.reach) + s * .22, 0, -a.k * (.25 + .12 * s)); a.fore.rotation.set(.35 + .3 * Math.sin(t * 5 + m.ph * 2 - a.k), 0, a.k * .15); } }
}

export class Maw extends Beast {
  constructor(s) {
    super(s, 2.3); const flesh = 0x8a5a58; make(this.g, q => {
      q.add(lathe([[.1, -4.2], [.8, -3.9], [1.02, -3.0], [.9, -2.6], [1.04, -2.1], [.92, -1.7], [1.06, -1.2], [.95, -.8], [1.1, -.3], [1.08, 0]], 40), 0x5a4650, 'k').add(new THREE.LatheGeometry([[.12, -2.6], [.4, -2.0], [.66, -1.3], [.8, -.7], [.95, -.2], [1.08, 0]].map(p => new THREE.Vector2(...p)), 40), 0x7a1420, 'k'); blob(q, 0x100003, [0, -2.3, 0], [.45, .1, .45]);
      for (let r = 0; r < 5; r++) { const R = 1.0 - r * .13, y = -.08 - r * .36, n = 26 - r * 3; for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + r * .2; q.add(cone(.042, .3 - r * .025, 6), 0xeee2c4, 'k', [Math.cos(a) * (R - .1), y + .03, Math.sin(a) * (R - .1)], [0, -a, PI / 2 - .35]); } }
      for (let i = 0; i < 40; i++) { const a = i * 2.4, y = -.4 - (i % 10) * .3; q.add(cone(.05, .22, 6), 0x3a2a34, 'k', [Math.cos(a) * 1.03, y, Math.sin(a) * 1.03], [0, -a, -PI / 2]); }
    });
    this.pet = Array.from({ length: 6 }, (_, i) => { const a = i / 6 * PI * 2, h = new THREE.Group(); h.rotation.y = -a; this.g.add(h); const p = new THREE.Group(); p.position.set(1.05, 0, 0); h.add(p); make(p, q => { q.add(sculpt([E(0, .42, 0, .12, .58, .5), K(0, .75, 0, 0, 1.15, 0, .16, .03), E(-.2, .42, 0, .17, .5, .4, { sub: 1, k: .05 })], { res: .034, k: .12, warp: lump(.018, 15) }), 0x5a4650, 'k'); blob(q, 0x9a1c2c, [-.05, .42, 0], [.045, .48, .37]); for (let k = 0; k < 11; k++) { const b = (k / 10 - .5) * 2.6, z = Math.sin(b) * .36, y = .4 + Math.cos(b) * .56; q.add(cone(.03, .24, 6), 0xeee2c4, 'k', [-.13, y, z], [0, 0, 1.15]); } for (let k = 0; k < 3; k++) q.add(cone(.03, .2, 6), 0xeee2c4, 'k', [-.13, .2 + k * .26, 0], [0, 0, 1.3]); }); return p; }); this.open = .2;
  }
  live(t) { this.pet.forEach((p, i) => p.rotation.z = lerp(.72, -1.0, clamp(this.open + .05 * Math.sin(t * 3 + i * 1.3)))); this.g.rotation.y += .003; }
}
