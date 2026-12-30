// Set pieces for the finales: the pirate king's chair, the Navy's gallows, and the hanging itself.
import * as THREE from 'three';
import { V3, rand, pick, clamp, lerp, ease } from './util.js';
import { Piece } from './pieces.js';
import { Part, inst, tor, box, cyl, sph, lathe, W, C } from './models.js';
import { E, K, M2, sculpt } from './sculpt.js';
const PI = Math.PI, GX = -1.6, GZ = -4.6, FLOOR = 1.6, BEAM = 5.25, DROP = .85;
const step = (x, a, b) => ease.io(clamp((x - a) / (b - a)));
const skull = (p, at, s = 1, r = [0, 0, 0]) => p.add(sculpt([E(0, .05, 0, .12, .115, .13), E(0, -.055, .045, .07, .055, .07), M2(E(.046, .035, .115, .032, .034, .05, { sub: 1, k: .012 })), E(0, -.012, .13, .014, .022, .03, { sub: 1, k: .008 }), ...[-.03, 0, .03].map(x => E(x, -.09, .115, .005, .025, .02, { sub: 1, k: .004 }))], { res: .012, k: .03 }), C.bone, 'k', at, r, [s, s, s]);

/** The pirate king's chair, facing +z. Only ever brought out for a victory. */
let CHAIR;
export function captainsChair() {
  if (!CHAIR) {
    const p = new Part(), dark = 0x3a2112, wood = 0x5a3520, red = 0x7c1220, post = lathe([[.05, 0], [.075, .05], [.045, .12], [.07, .24], [.05, .36], [.06, .42]]);
    p.add(cyl(1.12, 1.22, .18, 48), dark, 'm', [0, .09, 0]).add(tor(1.13, .03, PI * 2, 64), C.brass, 's', [0, .18, 0], [PI / 2, 0, 0]);
    for (const x of [-.5, .5]) for (const z of [-.42, .4]) p.add(post, wood, 'm', [x, .16, z], [0, 0, 0], [1.1, .7, 1.1]);
    p.add(box(1.22, .13, 1.02, .05), wood, 'm', [0, .48, 0]).add(sculpt([K(-.4, .575, -.3, .4, .575, -.3, .07), K(-.4, .575, .34, .4, .575, .34, .07), E(0, .57, .02, .5, .075, .42)], { res: .024, k: .08 }), red, 'm');
    p.add(box(1.26, 1.75, .13, .06), wood, 'm', [0, 1.4, -.5], [-.09, 0, 0]).add(box(.94, 1.32, .13, .06), red, 'm', [0, 1.38, -.445], [-.09, 0, 0]); for (let i = 0; i < 4; i++) for (const x of i % 2 ? [-.17, .17] : [-.34, 0, .34]) p.add(sph(.022, 12, 8), C.brass, 's', [x, .95 + i * .3, -.34 - i * .027]);
    for (const s of [1, -1]) { p.add(sculpt([K(s * .6, 1.08, -.46, s * .62, 1.0, .05, .062, .058), K(s * .62, 1.0, .05, s * .62, 1.03, .44, .058, .068), E(s * .62, 1.0, .5, .075, .08, .07)], { res: .02, k: .05 }), wood, 'm').add(post, wood, 'm', [s * .61, .5, .42], [0, 0, 0], [1.1, 1.15, 1.1]); skull(p, [s * .62, 1.12, .5], .72); p.add(lathe([[.075, 0], [.095, .3], [.06, .7], [.09, 1.3], [.07, 1.75], [.1, 1.85]]), dark, 'm', [s * .64, .42, -.47], [-.09, 0, 0]).add(sph(.11, 24, 18), C.brass, 's', [s * .64, 2.33, -.66]); }
    const wy = 2.45, wz = -.62; p.add(tor(.46, .045, PI * 2, 48), wood, 'm', [0, wy, wz]).add(tor(.46, .018, PI * 2, 48), C.brass, 's', [0, wy, wz + .04]); for (let i = 0; i < 8; i++) { const a = i * PI / 4; p.add(lathe([[.018, 0], [.028, .2], [.018, .44], [.02, .5], [.034, .58], [.02, .68]], 14), wood, 'm', [0, wy, wz], [0, 0, a]); } p.add(cyl(.17, .17, .1, 32), C.brass, 's', [0, wy, wz + .02], [PI / 2, 0, 0]); skull(p, [0, wy + .01, wz + .12], 1.15);
    for (const s of [1, -1]) p.put(W.cutlass(1.05, .12), [s * .5, 1.55, -.62], [-PI / 2 + .1, 0, 0], 1.1); CHAIR = p.tpl();
  }
  return inst(CHAIR);
}

let FRAME, FLAP;
function gallows(g, M) {
  if (!FRAME) {
    const p = new Part(), oak = 0x6a4a2e, dk = 0x4a321e, pale = 0x8a6a46; // platform with an open trap, posts, braces, steps
    for (let i = 0; i < 9; i++) { const z = -1.04 + i * .26; for (const [a, b] of Math.abs(z) < .5 ? [[-1.55, -.48], [.48, 1.5]] : [[-1.55, 1.5]]) p.add(box(b - a, .1, .25, .02), i % 2 ? oak : pale, 'm', [(a + b) / 2, FLOOR - .05, z]); }
    for (const z of [-1.1, 1.1]) p.add(box(3.1, .16, .1, .02), dk, 'm', [-.02, FLOOR - .16, z]); for (const x of [-1.48, 1.44]) { p.add(box(.1, .16, 2.2, .02), dk, 'm', [x, FLOOR - .16, 0]); for (const z of [-1.03, 1.03]) p.add(box(.15, FLOOR - .1, .15, .02), dk, 'm', [x, (FLOOR - .1) / 2, z]); }
    p.add(box(.24, BEAM + .3, .24, .03), oak, 'm', [-1.25, (BEAM + .3) / 2, 0]).add(box(2.3, .22, .22, .03), oak, 'm', [-.25, BEAM + .1, 0]).add(box(.14, 1.25, .14, .02), dk, 'm', [-.86, BEAM - .36, 0], [0, 0, -PI / 4]).add(tor(.07, .02), C.gun, 's', [0, BEAM - .04, 0], [0, PI / 2, 0]); for (const y of [.5, 2.2, 3.7, BEAM]) p.add(box(.27, .06, .27, .01), C.gun, 's', [-1.25, y, 0]);
    for (let i = 0; i < 5; i++) p.add(box(.36, .08, 1.3, .02), pale, 'm', [1.68 + i * .33, FLOOR - .2 - i * .32, 0]); for (const z of [-.66, .66]) p.add(box(2.35, .14, .08, .02), dk, 'm', [2.32, .78, z], [0, 0, -.77]);
    p.add(cyl(.03, .035, .95), C.gun, 's', [.95, FLOOR + .42, -.75], [0, 0, -.3]).add(sph(.06), 0x9a1a1e, 'k', [1.09, FLOOR + .87, -.75]); FRAME = p.tpl(); const f = new Part(); for (let i = 0; i < 4; i++) f.add(box(.47, .08, .235, .015), i % 2 ? oak : pale, 'm', [.235, 0, -.36 + i * .24]); FLAP = f.tpl();
  }
  const f = inst(FRAME); f.position.set(GX, 0, GZ); g.add(f); return [1, -1].map(s => { const h = new THREE.Group(), q = inst(FLAP); h.position.set(GX - s * .48, FLOOR - .05, GZ); if (s < 0) q.rotation.y = PI; h.userData.s = s; h.add(q); g.add(h); return h; });
}
const ROPE = new THREE.MeshStandardMaterial({ color: 0xb89a62, roughness: .95 });

/** Mixed into Endings: a Navy win. The pirate king hangs while the ensign goes up. */
export const Hanging = {
  musterNavy(Kg) {
    const d = this.d; for (const p of d.pieces()) if (!p.dead) p.stow(false); const all = d.pieces().filter(p => p !== Kg && !p.dead), N = all.filter(p => p.color === 'b'), P = all.filter(p => p.color === 'w'); this.moved = all; for (const p of all) { p.stash = false; p.base.visible = false; } this.adm = N.find(p => p.type === 'k'); this.crew = [];
    const spots = []; for (let i = 0; i < 4; i++) spots.push([2.6 + i * 1.35, GZ - 2.1], [-5.3, GZ - 2.6 + i * 1.45], [3.2 + i * 1.35, GZ + 2.3], [-6.9, GZ - 2.0 + i * 1.45]); const guns = [[7.7, -7.9], [-7.7, .2], [7.7, .2]];
    const join = (p, s) => { p.busy = true; p.mark.visible = false; p.pos.set(s[0], 0, s[1]); p.root.rotation.y = p.bast ? (s[0] > 0 ? PI / 2 : -PI / 2) : Math.atan2(GX - s[0], GZ - s[1]); this.crew.push({ p, ph: 0, sp: 1, hop: 0, rest: structuredClone(p.rest) }); };
    const order = ['q', 'p', 'b', 'n']; for (const p of N.filter(p => p.type !== 'k').sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type))) { const s = p.bast ? guns.shift() : spots.shift(); s ? join(p, s) : p.stash = true; }
    const extra = t => { const p = new Piece(d.scene, 'b', t); this.extras.push(p); p.base.visible = p.mark.visible = false; p.busy = true; return p; }; while (this.crew.length < 13 && spots.length) join(extra(pick(['p', 'p', 'p', 'b'])), spots.shift());
    this.guard = extra('p'); this.hangman = extra('n'); this.hangman.pos.set(GX + 1.25, FLOOR, GZ - .72); this.hangman.root.rotation.y = -1.2; for (const w of ['wR', 'wL']) this.hangman.j[w].visible = false; this.hangman.blend({ ik: 0, armR: [-.75, 0, -.1], foreR: [-.7, 0, 0], armL: [.1, 0, .12], foreL: [-.15, 0, 0] })(1);
    P.forEach((p, i) => { p.busy = true; p.mark.visible = false; const n = Math.min(8, P.length), r = Math.floor(i / 8); p.pos.set((i % 8 - (n - 1) / 2) * 1.6, 0, 1.6 + r * 1.9); p.root.rotation.y = PI; if (!p.bast) this.kneel(p); for (const w of ['wR', 'wL']) p.j[w].visible = false; });
  },
  /** Rope from the beam to the noose: hangs in a loop while slack, straight once it bites. */
  drawRope(Kg) { const G = this.gal, a = V3(GX, BEAM - .08, GZ), b = Kg.j.upper.localToWorld(V3(-.1, .76, -.03)), s = Math.max(0, G.len - a.distanceTo(b)), m = Math.sqrt(s) * .62, c = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, .35).add(V3(-m * .45, -s * .1, 0)), a.clone().lerp(b, .75).add(V3(-m, -s * .42, .05)), b]); G.rope.geometry.dispose(); G.rope.geometry = new THREE.TubeGeometry(c, 26, .03, 8); },
  updateNavy(dt, t) {
    const G = this.gal; if (this.cheer != null) this.cheer += dt; const x = this.cheer ?? -1, up = [.45, 1.75, 3.05].reduce((m, a) => Math.max(m, step(x, a, a + .16) * (1 - step(x, a + .6, a + .85))), 0);
    if (this.joy) for (const c of [...this.crew, { p: this.adm, adm: 1, rest: this.adm && this.adm.rest }]) { const p = c.p, r = c.rest, q = p && p.pose; if (!p || p.bast || p.dead) continue; q.ik = up > .02 ? 0 : r.ik; q.armR = r.armR.map((v, i) => lerp(v, [-2.85, 0, -.16][i], up)); q.foreR = r.foreR.map((v, i) => lerp(v, [-.12, 0, 0][i], up)); q.wR = r.wR.map((v, i) => lerp(v, [0, 1, .12][i], up)); q.head = [-.16 * up, 0, 0]; q.upper = r.upper.map((v, i) => v - (i ? 0 : .05 * up)); p.apply(); }
    if (G && G.hung) { const h = G.hung += dt, Kg = G.K, q = Kg.pose, k = Math.max(0, 1 - h / 2.6), s = Math.sin(h * 19) * k, u = Math.sin(h * 13 + 1) * k; G.pivot.rotation.z = .11 * Math.exp(-h * .16) * Math.sin(h * 2.05) + .012 * Math.sin(h * .8); G.pivot.rotation.x = .05 * Math.exp(-h * .12) * Math.sin(h * 1.7 + 1); G.pivot.rotation.y = .3 * Math.sin(h * .42) * step(h, 1, 4); q.thR = [-.35 * k + s * .55, 0, -.05]; q.thL = [-.35 * k - s * .55, 0, .05]; q.shR = [.12 + .7 * k + u * .4, 0, 0]; q.shL = [.16 + .7 * k - u * .4, 0, 0]; q.upper = [s * .05, u * .08, 0]; q.head = [lerp(-.2, .34, step(h, .1, 1)), .1, lerp(.2, .42, step(h, 0, .4))]; Kg.apply(); }
  },
  async hang(Kg) {
    const d = this.d, w = d.world, v = d.vfx, C0 = d.camera, au = d.audio, sfx = (n, o) => { if (!d.skipping) au.sfx(n, o); }, say = n => { if (!d.skipping) au.say(n, 1); }, S = (a, b, f, t, e) => d.shot(V3(...a), V3(...b), f, t, e), tw = d.tw.bind(d), wait = d.wait.bind(d);
    Object.assign(d, { active: true, skipping: false, A: null, V: Kg, VP: Kg.pos.clone(), pull: 1, follow: null, corpses: [], tempo: d.speedMode === 'cinematic' ? .88 : 1 }); const cam = d.cam; cam.p.copy(C0.position); cam.l.copy(d.controls.target); cam.fov = C0.fov; cam.roll = 0; Kg.busy = true; Kg.mark.visible = Kg.base.visible = false; d.marks(false); for (const p of d.pieces()) if (p.type === 'k' && p.color === 'b') { p.stow(false); p.resetPose(); } d.ui.killcam(true, 'THE KING\'S JUSTICE', null, Kg); au.duckMusic(.45, 16);
    const kp = Kg.pos.clone(), hy = Kg.world('head').y; this.t = 0; this.joy = 0; this.cal = null; this.calJoy = false; this.show = null; this.cheer = null; this.navy = true;
    // 1. Taken at sword point where he stood.
    const adm = d.pieces().find(p => p.key === 'bk'), sx = kp.x > 0 ? -1 : 1; if (adm) { adm.busy = true; adm.mark.visible = adm.base.visible = false; adm.pos.set(kp.x + sx * 1.75, 0, kp.z - .5); adm.face(kp.clone().sub(adm.pos).setY(0)); d.A = adm; adm.blend({ ik: 0, armR: [-1.5, .1, -.1], foreR: [-.05, 0, 0], wR: [0, .18, 1], upper: [.05, .2, 0] })(1); Kg.face(adm.pos.clone().sub(kp).setY(0)); }
    for (const p of d.pieces()) if (p !== Kg && p !== adm && p.pos.distanceTo(kp) < 3.4) p.stash = true;
    sfx('horn', { v: .8 }); S([kp.x - sx * 1.5, hy * .85, kp.z - 5.2], [kp.x + sx * .8, hy * .86, kp.z - .2], 42); S([kp.x - sx * .7, hy * .95, kp.z - 4.4], [kp.x + sx * .75, hy * .92, kp.z - .2], 39, 3, ease.lin); await wait(.4); d.weapons(Kg, V3(0, 1.5, -1)); say('g_quarter'); await d.pose(Kg, { ik: 0, armR: [-2.6, 0, -.4], armL: [-2.6, 0, .4], foreR: [-.5, 0, 0], foreL: [-.5, 0, 0], head: [-.1, 0, 0], thR: [0, 0, -.1], thL: [0, 0, .1] }, .5); await wait(1.7);
    // 2. Drums. Up the steps between two ranks of marines.
    this.musterNavy(Kg); const g = this.g = new THREE.Group(); d.scene.add(g); const flaps = gallows(g), pivot = new THREE.Group(); pivot.position.set(GX, BEAM - .08, GZ); g.add(pivot); const rope = new THREE.Mesh(new THREE.BufferGeometry(), ROPE); rope.castShadow = true; g.add(rope); this.gal = { K: Kg, pivot, rope, flaps, len: 0, hung: 0 }; this.on = true;
    w.ambient(false); w.hoist('b'); w.raise(0); w.spotlight(V3(GX - 1, 1, GZ + 1)); d.VP.set(GX, 0, GZ); d.A = this.guard; this.rope(Kg); const hgt = x => step(x, 1.95, .1) * FLOOR; if (adm) { adm.resetPose(); adm.pos.set(1.9, 0, GZ + 2.15); adm.face(V3(GX - 1.9, 0, -2.15)); }
    const walk = (P, a, b, t) => { const n = Math.max(1, Math.round(Math.abs(b - a) / .6)); let ls = 0; return tw(t, (k, r) => { const x = lerp(a, b, k); P.pos.set(x, hgt(x), GZ); P.walk(r * n * PI, .36, 0); const s = Math.floor(r * n); if (s !== ls) { ls = s; sfx('step', { v: .6 }); } }, ease.lin); };
    Kg.pos.set(4.6, 0, GZ); Kg.face(V3(-1, 0, 0)); this.guard.pos.set(6, 0, GZ); this.guard.face(V3(-1, 0, 0)); sfx('drumroll', { v: .8, dur: 4.6 }); S([5.6, 3.9, 3.6], [.6, 1.7, GZ], 48); S([3.6, 3.2, 2.4], [-.9, 2.3, GZ], 44, 4.4, ease.io); walk(this.guard, 6, 2.6, 3.9); await walk(Kg, 4.6, GX, 4.3); await d.pose(Kg, { thR: [0, 0, -.05], thL: [0, 0, .05], shR: [0, 0, 0], shL: [0, 0, 0], hip: [0, 0, 0], upper: [0, 0, 0] }, .15); const y0 = Kg.root.rotation.y; tw(.5, k => Kg.root.rotation.y = lerp(y0, y0 + PI / 2, k)); await wait(.55); // turned to face the crowd
    const noose = new Part().add(tor(.115, .024, PI * 2, 32), 0xb89a62, 'm', [0, .665, .005], [PI / 2 - .12, .12, 0], [1, .95, 1]); for (let i = 0; i < 5; i++) noose.add(tor(.03, .015, PI * 2, 16), 0xb89a62, 'm', [-.11, .67 + i * .024, -.03], [PI / 2, 0, 0]); Kg.j.upper.add(this.gal.noose = inst(noose.tpl())); this.gal.len = BEAM - .08 - Kg.j.upper.localToWorld(V3(-.1, .76, -.03)).y + DROP; this.drawRope(Kg); sfx('creak', { v: .7 });
    // 3. Sentence, and last words.
    if (adm) { d.A = adm; d.pose(adm, { head: [-.2, 0, 0] }, .3); S([-.1, 1.75, GZ + 3.5], [1.9, 1.95, GZ + 2.15], 36); S([.15, 1.85, GZ + 3.35], [1.9, 2.0, GZ + 2.15], 31, 3.6, ease.lin); } say('g_hang'); await wait(4.1);
    S([GX + .75, FLOOR + 1.75, GZ + 2.5], [GX, FLOOR + 2.0, GZ], 36); S([GX + .5, FLOOR + 1.85, GZ + 2.0], [GX, FLOOR + 2.03, GZ], 31, 3.4, ease.lin); say('c_last'); d.pose(Kg, { head: [-.16, .12, 0], upper: [-.06, 0, 0] }, .5); await wait(3.5);
    // 4. The sabre falls, the trap opens, the colours go up.
    if (adm) { S([.2, 1.35, GZ + 3.9], [1.85, 2.2, GZ + 2.15], 44); await d.pose(adm, { ik: 0, armR: [-2.9, 0, -.12], foreR: [-.05, 0, 0], wR: [0, 1, .1] }, .35, ease.out); say('g_colours'); sfx('drumroll', { v: 1, dur: 1.5 }); await wait(1.35); sfx('whoosh'); await d.pose(adm, { armR: [-1.2, 0, -.1], wR: [0, -.25, 1], upper: [.12, 0, 0] }, .13, ease.in); }
    d.A = this.hangman; S([GX + 2.9, 1.5, GZ + 7.4], [GX + 1.3, 3.35, GZ - .6], 46); d.pose(this.hangman, { armR: [-1.25, 0, -.1], foreR: [-.1, 0, 0], upper: [.2, 0, 0] }, .16); await wait(.32); sfx('slam', { v: 1.1 }); sfx('clank', { v: 1 }); tw(.16, k => flaps.forEach(f => f.rotation.z = -f.userData.s * 1.5 * k), ease.in); const a = Kg.pos.y; await tw(.26, k => { Kg.pos.y = a - DROP * k; Kg.root.updateWorldMatrix(true, true); this.drawRope(Kg); }, ease.in);
    sfx('crunch', { v: 1.2 }); sfx('creak', { v: 1.3 }); sfx('thump', { v: 1.2 }); d.hat(Kg, V3(1.4, 2.6, 1.6)); pivot.attach(Kg.root); pivot.attach(rope); this.gal.hung = .001; d.impact(.55, .2, .5, 130); tw(3.4, k => w.raise(k), ease.io, .35); S([GX + 3.0, 1.7, GZ + 6.9], [GX + 1.4, 3.7, GZ - .8], 45, 3.2, ease.io); await wait(2.3); sfx('creak', { v: .9 }); await wait(1.0);
    S([GX - 1.7, .75, GZ + 2.7], [GX + .15, 1.35, GZ], 38); S([GX - 1.4, .85, GZ + 2.5], [GX + .15, 1.55, GZ], 34, 1.8, ease.lin); sfx('creak', { v: .8, d: .6 }); await wait(1.8);
    // 5. God save the King.
    w.raise(1); S([3.6, 2.7, -5.2], [1.3, 5.1, -11.75], 44); S([3.0, 3.3, -6.2], [1.4, 5.2, -11.75], 40, 2.4, ease.lin); sfx('fanfare', { v: 1 }); await wait(2.4); this.joy = 1; if (adm) adm.resetPose(); d.A = adm; S([-.7, 2.1, GZ + 5.8], [3.4, 1.7, GZ + .9], 48); S([.3, 2.0, GZ + 5.4], [3.6, 1.8, GZ + .9], 44, 4.2, ease.io); say('g_cheers'); await wait(2.05); this.cheer = 0; for (let i = 0; i < 3; i++) sfx('cheer', { v: .8, d: .45 + i * 1.3 }); await wait(4.1); this.show = { t: 0, n: 0, navy: 1 };
    S([5.2, 2.3, 3.4], [-.2, 3.1, -6.4], 50); await S([4.6, 3.6, 7.2], [.2, 3.3, -6.6], 47, 3.6, ease.io);
    d.ui.killcam(false); C0.position.copy(d.drift(cam.p, cam.l)); C0.fov = 46; C0.updateProjectionMatrix(); d.controls.target.copy(cam.l); d.active = false; d.skipping = false; d.V = d.A = null; d.stop = d.slowT = 0; d.tempo = 1; for (const p of [...this.moved, ...this.extras]) p.root.visible = !p.stash; Kg.dead = true; this.last = { id: 'gallows', ok: true };
  },
  /** Take the body down before the stage is cleared away. */
  cutDown() { const G = this.gal; if (!G) return; G.K.root.removeFromParent(); G.K.dispose(); this.gal = null; this.navy = false; this.cheer = null; this.adm = this.guard = this.hangman = null; }
};
