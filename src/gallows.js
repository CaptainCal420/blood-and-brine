// Set pieces for the finales: the pirate king's chair, the Navy's gallows, and the hanging itself.
import * as THREE from 'three';
import { V3, rand, pick, clamp, lerp, ease, WATER_Y } from './util.js';
import { Piece } from './pieces.js?v=13';
import { Part, inst, tor, box, cyl, sph, lathe, W, C } from './models.js?v=4';
import { E, K, M2, sculpt } from './sculpt.js';

const PI = Math.PI, GX = -11.1, OX = GX + 1.6, GZ = -4.6, FLOOR = 1.6, BEAM = 5.25, DROP = 2.45;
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
    for (const z of [-1.1, 1.1]) p.add(box(3.1, .16, .1, .02), dk, 'm', [-.02, FLOOR - .16, z]); for (const x of [-1.48, 1.44]) { p.add(box(.1, .16, 2.2, .02), dk, 'm', [x, FLOOR - .16, 0]); for (const z of [-1.03, 1.03]) p.add(box(.17, FLOOR + 4.9, .17, .02), dk, 'm', [x, (FLOOR - .1 - 5) / 2, z]); } p.add(box(.12, 3.9, .1, .02), dk, 'm', [0, -.2, -1.03], [0, 0, -.87]);
    p.add(box(.24, BEAM + 5.3, .24, .03), oak, 'm', [-1.25, (BEAM - 4.7) / 2, 0]).add(box(2.3, .22, .22, .03), oak, 'm', [-.25, BEAM + .1, 0]).add(box(.14, 1.25, .14, .02), dk, 'm', [-.86, BEAM - .36, 0], [0, 0, -PI / 4]).add(tor(.07, .02), C.gun, 's', [0, BEAM - .04, 0], [0, PI / 2, 0]); for (const y of [.5, 2.2, 3.7, BEAM]) p.add(box(.27, .06, .27, .01), C.gun, 's', [-1.25, y, 0]);
    for (let i = 0; i < 5; i++) p.add(box(.36, .08, 1.3, .02), pale, 'm', [1.68 + i * .33, FLOOR - .2 - i * .32, 0]); for (const z of [-.66, .66]) p.add(box(2.35, .14, .08, .02), dk, 'm', [2.32, .78, z], [0, 0, -.77]);
    p.add(cyl(.03, .035, .95), C.gun, 's', [.95, FLOOR + .42, -.75], [0, 0, -.3]).add(sph(.06), 0x9a1a1e, 'k', [1.09, FLOOR + .87, -.75]); FRAME = p.tpl(); const f = new Part(); for (let i = 0; i < 4; i++) f.add(box(.47, .08, .235, .015), i % 2 ? oak : pale, 'm', [.235, 0, -.36 + i * .24]); FLAP = f.tpl();
  }
  const f = inst(FRAME); f.position.set(GX, 0, GZ); g.add(f); return [1, -1].map(s => { const h = new THREE.Group(), q = inst(FLAP); h.position.set(GX - s * .48, FLOOR - .05, GZ); if (s < 0) q.rotation.y = PI; h.userData.s = s; h.add(q); g.add(h); return h; });
}
const ROPE = new THREE.MeshStandardMaterial({ color: 0xb89a62, roughness: .95 });

/** What saves the captain's neck. Every one gets a turn before any repeats. */
export const CUTS = {
  shot: { title: 'A STRAY SHOT', text: 'until a stray cannonball cut the rope' }, bolt: { title: 'AN ACT OF GOD', text: 'until lightning cut the rope' }, parrot: { title: 'PRETTY POLLY', text: 'until a parrot ate through the rope' },
  anne: { title: 'A LADY\'S AIM', text: 'until Bloody Anne\'s dagger cut the rope' }, kraken: { title: 'THE DEEP WANTS HIM FIRST', text: 'until the Kraken snapped the rope' }
};
let BIRD, WING;
function parrot() {
  if (!BIRD) {
    const p = new Part(); p.add(sculpt([E(0, 0, 0, .1, .15, .1), E(0, .17, .05, .085, .085, .09), E(0, -.1, -.04, .07, .1, .07)], { res: .016, k: .05 }), 0xc81e22, 'm'); p.add(new THREE.ConeGeometry(.035, .11, 10), 0xe9c45a, 'k', [0, .15, .165], [2.2, 0, 0]).two(sph(.016, 10, 8), 0x050505, 's', [.055, .2, .1]); p.add(box(.07, .34, .025, .01), 0x1d5fb4, 'm', [0, -.28, -.1], [.35, 0, 0]).add(box(.04, .4, .02, .008), 0xe0b02a, 'm', [0, -.3, -.12], [.35, 0, 0]).two(cyl(.01, .01, .08, 6), 0x555555, 'k', [.035, -.19, .03]); BIRD = p.tpl();
    const q = new Part(); q.add(box(.3, .025, .17, .01), 0xc81e22, 'm', [.15, 0, 0]).add(box(.26, .02, .1, .008), 0xe0b02a, 'm', [.24, -.005, -.07]).add(box(.2, .018, .12, .008), 0x1d5fb4, 'm', [.38, -.008, -.03]); WING = q.tpl();
  }
  const g = new THREE.Group(), b = inst(BIRD), W2 = [1, -1].map(s => { const h = new THREE.Group(), w = inst(WING); if (s < 0) w.rotation.z = PI; h.position.set(s * .07, .05, 0); h.add(w); g.add(h); return h; }); g.add(b); g.scale.setScalar(1.45);
  return { g, body: b, flap(a) { W2[0].rotation.set(0, 0, a); W2[1].rotation.set(0, 0, -a); }, fold() { W2[0].rotation.set(0, 1.35, -.9); W2[1].rotation.set(0, -1.35, .9); } };
}
const tube = (pts, r = .03) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 14, r, 8);

/** Mixed into Endings: a Navy win. The pirate king hangs over the sea, for a while, and the ensign goes up. */
export const Hanging = {
  musterNavy(Kg) {
    const d = this.d; for (const p of d.pieces()) if (!p.dead) p.stow(false); const all = d.pieces().filter(p => p !== Kg && !p.dead), N = all.filter(p => p.color === 'b'), P = all.filter(p => p.color === 'w'); this.moved = all; for (const p of all) { p.stash = false; p.base.visible = false; } this.adm = N.find(p => p.type === 'k'); this.crew = [];
    const spots = []; for (let i = 0; i < 4; i++) spots.push([2.9 + OX + i * 1.4, GZ - 1.9], [5.0 + OX + i * 1.35, GZ + 2.2], [3.3 + OX + i * 1.4, GZ - 3.3], [5.6 + OX + i * 1.35, GZ + 3.6]); const guns = [[7.7, -7.9], [7.7, -3.4], [7.7, .2]];
    const join = (p, s) => { p.busy = true; p.mark.visible = false; p.pos.set(s[0], 0, s[1]); p.root.rotation.y = p.bast ? (s[0] > 0 ? PI / 2 : -PI / 2) : Math.atan2(GX - s[0], GZ - s[1]); this.crew.push({ p, ph: 0, sp: 1, hop: 0, rest: structuredClone(p.rest) }); };
    const order = ['q', 'p', 'b', 'n']; const cast = t => { const p = t.map(t => N.find(p => p.type === t && p !== this.hangman)).find(Boolean); if (!p) return this.nobody('b'); p.busy = true; p.mark.visible = false; return p; }; this.hangman = null; this.hangman = cast(['n', 'b', 'p', 'q']); this.guard = cast(['p', 'n', 'b', 'q']);
    for (const p of N.filter(p => p.type !== 'k' && p !== this.hangman && p !== this.guard).sort((a, b) => order.indexOf(a.type) - order.indexOf(b.type))) { const s = p.bast ? guns.shift() : spots.shift(); s ? join(p, s) : p.stash = true; }
    this.hangman.pos.set(GX + 1.25, FLOOR, GZ - .72); this.hangman.root.rotation.y = -1.2; for (const w of ['wR', 'wL']) this.hangman.j[w].visible = false; this.hangman.blend({ ik: 0, armR: [-.75, 0, -.1], foreR: [-.7, 0, 0], armL: [.1, 0, .12], foreL: [-.15, 0, 0] })(1);
    P.forEach((p, i) => { p.busy = true; p.mark.visible = false; const n = Math.min(8, P.length), r = Math.floor(i / 8); p.pos.set((i % 8 - (n - 1) / 2) * 1.6 + .8, 0, 2.6 + r * 1.9); p.root.rotation.y = Math.atan2(GX - p.pos.x, GZ - p.pos.z); if (!p.bast) this.kneel(p); for (const w of ['wR', 'wL']) p.j[w].visible = false; });
  },
  /** Rope from the beam to the noose: hangs in a loop while slack, straight once it bites. */
  drawRope(Kg) { const G = this.gal, a = V3(GX, BEAM - .08, GZ), b = Kg.j.upper.localToWorld(V3(-.1, .76, -.03)), s = Math.max(0, G.len - a.distanceTo(b)), m = Math.sqrt(s) * .62, c = new THREE.CatmullRomCurve3([a, a.clone().lerp(b, .35).add(V3(-m * .45, -s * .1, 0)), a.clone().lerp(b, .75).add(V3(-m, -s * .42, .05)), b]); G.rope.geometry.dispose(); G.rope.geometry = new THREE.TubeGeometry(c, 26, .03, 8); },
  updateNavy(dt, t) {
    const G = this.gal; if (this.cheer != null) this.cheer += dt; const x = this.cheer ?? -1, up = [.45, 1.75, 3.05].reduce((m, a) => Math.max(m, step(x, a, a + .16) * (1 - step(x, a + .6, a + .85))), 0);
    if (this.joy && !this.fete) for (const c of [...this.crew, { p: this.adm, adm: 1, rest: this.adm && this.adm.rest }]) { const p = c.p, r = c.rest, q = p && p.pose; if (!p || p.bast || p.dead) continue; q.ik = up > .02 ? 0 : r.ik; q.armR = r.armR.map((v, i) => lerp(v, [-2.85, 0, -.16][i], up)); q.foreR = r.foreR.map((v, i) => lerp(v, [-.12, 0, 0][i], up)); q.wR = r.wR.map((v, i) => lerp(v, [0, 1, .12][i], up)); q.head = [-.16 * up, 0, 0]; q.upper = r.upper.map((v, i) => v - (i ? 0 : .05 * up)); p.apply(); }
    if (G && G.hung) { const h = G.hung += dt, Kg = G.K, q = Kg.pose, k = Math.max(.42, 1 - h / 2.6), s = Math.sin(h * 19) * k, u = Math.sin(h * 13 + 1) * k; G.pivot.rotation.z = .11 * Math.exp(-h * .16) * Math.sin(h * 2.05) + .012 * Math.sin(h * .8); G.pivot.rotation.x = .05 * Math.exp(-h * .12) * Math.sin(h * 1.7 + 1); G.pivot.rotation.y = .3 * Math.sin(h * .42) * step(h, 1, 4); if (G.cut) return; q.thR = [-.35 * k + s * .55, 0, -.05]; q.thL = [-.35 * k - s * .55, 0, .05]; q.shR = [.12 + .7 * k + u * .4, 0, 0]; q.shL = [.16 + .7 * k - u * .4, 0, 0]; q.upper = [s * .05, u * .08, 0]; q.head = [-.22 + .1 * u, .12 * s, lerp(.05, .2, step(h, 0, .4))]; Kg.apply(); }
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
    w.ambient(false); w.hoist('b'); w.raise(0); w.spotlight(V3(GX - 1, 1, GZ + 1)); d.VP.set(GX, 0, GZ); d.A = this.guard; this.rope(Kg); this.gal.bonds = Kg.j.upper.children.at(-1); const hgt = x => step(x, 1.95 + OX, .1 + OX) * FLOOR; if (adm) { adm.resetPose(); adm.pos.set(1.9 + OX, 0, GZ + 2.15); adm.face(V3(-3.5, 0, -2.15)); }
    const walk = (P, a, b, t) => { const n = Math.max(1, Math.round(Math.abs(b - a) / .6)); let ls = 0; return tw(t, (k, r) => { const x = lerp(a, b, k); P.pos.set(x, hgt(x), GZ); P.walk(r * n * PI, .36, 0); const s = Math.floor(r * n); if (s !== ls) { ls = s; sfx('step', { v: .6 }); } }, ease.lin); };
    Kg.pos.set(4.6 + OX, 0, GZ); Kg.face(V3(-1, 0, 0)); this.guard.pos.set(6 + OX, 0, GZ); this.guard.face(V3(-1, 0, 0)); sfx('drumroll', { v: .8, dur: 4.6 }); S([5.6 + OX, 4.4, 4.2], [.6 + OX, 1.2, GZ], 50); S([3.4 + OX, 3.5, 3.0], [-.9 + OX, 2.1, GZ], 46, 4.4, ease.io); walk(this.guard, 6 + OX, 2.6 + OX, 3.9); await walk(Kg, 4.6 + OX, GX, 4.3); await d.pose(Kg, { thR: [0, 0, -.05], thL: [0, 0, .05], shR: [0, 0, 0], shL: [0, 0, 0], hip: [0, 0, 0], upper: [0, 0, 0] }, .15); const y0 = Kg.root.rotation.y; tw(.5, k => Kg.root.rotation.y = lerp(y0, y0 + PI / 2, k)); await wait(.55); // turned to face the crowd
    const noose = new Part().add(tor(.115, .024, PI * 2, 32), 0xb89a62, 'm', [0, .665, .005], [PI / 2 - .12, .12, 0], [1, .95, 1]); for (let i = 0; i < 5; i++) noose.add(tor(.03, .015, PI * 2, 16), 0xb89a62, 'm', [-.11, .67 + i * .024, -.03], [PI / 2, 0, 0]); Kg.j.upper.add(this.gal.noose = inst(noose.tpl())); this.gal.len = BEAM - .08 - Kg.j.upper.localToWorld(V3(-.1, .76, -.03)).y + DROP; this.drawRope(Kg); sfx('creak', { v: .7 });
    // 3. Sentence, and last words.
    if (adm) { d.A = adm; d.pose(adm, { head: [-.2, 0, 0] }, .3); S([-.1 + OX, 1.75, GZ + 3.5], [1.9 + OX, 1.95, GZ + 2.15], 36); S([.15 + OX, 1.85, GZ + 3.35], [1.9 + OX, 2.0, GZ + 2.15], 31, 3.6, ease.lin); } say('g_hang'); await wait(4.1);
    S([GX + .75, FLOOR + 1.75, GZ + 2.5], [GX, FLOOR + 2.0, GZ], 36); S([GX + .5, FLOOR + 1.85, GZ + 2.0], [GX, FLOOR + 2.03, GZ], 31, 3.4, ease.lin); say('c_last'); d.pose(Kg, { head: [-.16, .12, 0], upper: [-.06, 0, 0] }, .5); await wait(3.5);
    // 4. The sabre falls, the trap opens, the colours go up.
    if (adm) { S([.2 + OX, 1.35, GZ + 3.9], [1.85 + OX, 2.2, GZ + 2.15], 44); await d.pose(adm, { ik: 0, armR: [-2.9, 0, -.12], foreR: [-.05, 0, 0], wR: [0, 1, .1] }, .35, ease.out); say('g_colours'); sfx('drumroll', { v: 1, dur: 1.5 }); await wait(1.35); sfx('whoosh'); await d.pose(adm, { armR: [-1.2, 0, -.1], wR: [0, -.25, 1], upper: [.12, 0, 0] }, .13, ease.in); }
    d.A = this.hangman; S([GX - 2.6, .2, GZ + 7.6], [GX + .5, 1.9, GZ], 50); d.pose(this.hangman, { armR: [-1.25, 0, -.1], foreR: [-.1, 0, 0], upper: [.2, 0, 0] }, .16); await wait(.32); sfx('slam', { v: 1.1 }); sfx('clank', { v: 1 }); tw(.16, k => flaps.forEach(f => f.rotation.z = -f.userData.s * 1.5 * k), ease.in); const a = Kg.pos.y; await tw(.4, k => { Kg.pos.y = a - DROP * k; Kg.root.updateWorldMatrix(true, true); this.drawRope(Kg); }, ease.in);
    sfx('creak', { v: 1.3 }); sfx('thump', { v: 1.2 }); pivot.attach(Kg.root); pivot.attach(rope); this.gal.hung = .001; d.impact(.45, .2, .4, 130); S([GX - 2.4, -.3, GZ + 6.4], [GX + .2, 1.0, GZ], 46, 2.2, ease.io); await wait(1.3); sfx('creak', { v: .9 }); await wait(1.1);
    // 4b. And then something happens to the rope.
    const id = this.fate(), c = { d, w, v, Kg, adm, g, sfx, say, S, tw, wait, G: this.gal, at: k => this.ropeAt(k) }; d.ui.killcam(true, CUTS[id].title, null, 'The rope has other ideas'); try { await this['cut_' + id](c); } catch (e) { console.error('rope cut failed', id, e); } this.sever(Kg); await this.plunge(c, id); this.gal.fate = id;
    // 5. God save the King.
    d.ui.killcam(true, 'RULE, BRITANNIA', null, 'The Navy wins, short one pirate'); S([3.6, 2.7, -5.2], [1.3, 5.1, -11.75], 44); S([3.0, 3.3, -6.2], [1.4, 5.2, -11.75], 40, 2.4, ease.lin); tw(2.2, k => w.raise(k), ease.io); sfx('fanfare', { v: 1 }); await wait(2.4); w.raise(1); this.joy = 1; if (adm) adm.resetPose(); d.A = adm; S([-.9 + OX, 2.3, GZ + 6.6], [4.2 + OX, 1.5, GZ + .9], 50); S([.3 + OX, 2.2, GZ + 6.2], [4.6 + OX, 1.6, GZ + .9], 46, 4.2, ease.io); say('g_cheers'); await wait(2.05); this.cheer = 0; for (let i = 0; i < 3; i++) sfx('cheer', { v: .8, d: .45 + i * 1.3 }); await wait(4.1); this.show = { t: 0, n: 0, navy: 1 };
    this.party('b', adm); await this.feteShots(S, wait);
    d.ui.killcam(false); C0.position.copy(d.drift(cam.p, cam.l)); C0.fov = 46; C0.updateProjectionMatrix(); d.controls.target.copy(cam.l); d.active = false; d.skipping = false; d.V = d.A = null; d.stop = d.slowT = 0; d.tempo = 1; for (const p of [...this.moved, ...this.extras]) p.root.visible = !p.stash; Kg.dead = true; this.last = { id: 'gallows', ok: true };
  },
  fate() { if (CUTS[this.forceCut]) return this.forceCut; let b = []; try { b = JSON.parse(localStorage.getItem('bb-rope')) || []; } catch { /* first time */ } const anne = this.d.pieces().some(p => p.key === 'wq' && !p.dead), ids = Object.keys(CUTS).filter(x => x !== 'anne' || anne); b = b.filter(x => ids.includes(x)); const left = ids.filter(x => !b.includes(x)), id = pick(left.length ? left : ids.filter(x => x !== b.at(-1))); try { localStorage.setItem('bb-rope', JSON.stringify(left.length ? [...b, id] : [id])); } catch { /* private mode */ } return id; },
  /** A point on the rope, 0 at the beam and 1 at the noose. */
  ropeAt(k = .5) { const G = this.gal, a = G.pivot.getWorldPosition(V3()); return a.lerp(G.K.j.upper.localToWorld(V3(-.1, .76, -.03)), k); },
  sever(Kg) {
    const G = this.gal; if (G.cut) return; const p = G.pivot.worldToLocal(this.ropeAt(.45)), stub = new THREE.Mesh(tube([V3(), p.clone().multiplyScalar(.6), p.clone().add(V3(.05, .02, .03))]), ROPE), end = new THREE.Mesh(tube([V3(-.1, .76, -.03), V3(-.16, .98, -.05), V3(-.3, 1.02, -.1), V3(-.42, .8, -.14)], .026), ROPE); G.cut = true; G.rope.visible = false; G.pivot.add(stub); Kg.j.upper.add(end); this.d.scene.attach(Kg.root); this.d.vfx.puff(this.ropeAt(.4), 8, { size: .22, col: [.5, .42, .26], a: .6, life: .7 });
  },
  /** Down he goes, and up he comes. */
  async plunge(c) {
    const { d, v, Kg, adm, sfx, say, S, tw, wait } = c, a = Kg.pos.clone(), hy = Kg.world('head').y - a.y, X = GX - .9, ZZ = GZ + 2.7, float = WATER_Y - hy + .3; let wet = false; Kg.root.rotation.set(0, Kg.root.rotation.y, 0);
    S([GX - 2.9, -.9, GZ + 6.8], [GX, .6, GZ + .4], 50); d.pose(Kg, { thR: [-1.1, 0, -.4], thL: [.5, 0, .4], shR: [.9, 0, 0], shL: [1.1, 0, 0], head: [-.5, 0, 0], upper: [-.15, 0, 0] }, .2); sfx('whoosh', { v: 1 });
    await tw(.72, k => { Kg.pos.set(a.x, lerp(a.y, WATER_Y - 3.4, k), a.z + .5 * k); if (!wet && Kg.pos.y < WATER_Y) { wet = true; if (!d.skipping) { v.splash(V3(a.x, 0, a.z + .4), 2.1, 0); v.splash(V3(a.x + .3, 0, a.z + .6), 1.4, 0); sfx('splash', { v: 1.5 }); v.shake = Math.max(v.shake, .25); } } }, ease.in);
    S([X - 1.4, WATER_Y + 1.15, ZZ + 4.3], [X, WATER_Y + .35, ZZ], 40); for (let i = 0; i < 5; i++) { if (!d.skipping) v.puff(V3(X + rand(-.4, .4), WATER_Y + .1, ZZ + rand(-.3, .3)), 2, { size: .25, sp: .3, col: [.6, .7, .72], a: .5, life: .8 }); await wait(.2); }
    // He has slipped his ropes, and he is enjoying himself.
    if (this.gal.bonds) this.gal.bonds.visible = false; Kg.root.rotation.y = Math.atan2(-1.4, 4.3); d.pose(Kg, { armR: [-2.7, 0, -.35], foreR: [-.2, 0, 0], armL: [-1.1, 0, .9], foreL: [-.3, 0, 0], head: [-.2, 0, 0], upper: [-.05, 0, 0], thR: [0, 0, -.1], thL: [0, 0, .1] }, .05); v.splash(V3(X, 0, ZZ), d.skipping ? 0 : 1, 0); sfx('splash', { v: .8 });
    await tw(.35, k => Kg.pos.set(X, lerp(float - 1.6, float + .2, k), ZZ), ease.out); S([X - 1.0, WATER_Y + 1.0, ZZ + 3.1], [X, WATER_Y + .5, ZZ], 35, 3.6, ease.lin); say('c_free' + (1 + Math.floor(Math.random() * 3)));
    const bob = (t, fn) => tw(t, (k, r) => { const q = r * t; Kg.pos.y = float + .1 * Math.sin(q * 2.6) + .2 * (1 - Math.min(1, q * 2)) * (t > 3 ? 1 : 0); Kg.root.rotation.z = .05 * Math.sin(q * 1.9); fn(q, r); Kg.apply(); if (!d.skipping && Math.random() < .1) v.puff(V3(Kg.pos.x + pick([-1, 1]) * rand(.35, .7), WATER_Y + .04, Kg.pos.z + rand(-.4, .1)), 1, { size: .2, sp: .15, rise: .05, col: [.6, .7, .72], a: .35, life: .9 }); }, ease.lin);
    await bob(4.5, q => { Kg.pose.armR = [-2.7, 0, -.35 + .35 * Math.sin(q * 7)]; Kg.pose.head = [-.22 + .07 * Math.sin(q * 6), .1 * Math.sin(q * 2), 0]; });
    // Off he swims, while the Admiral looks for somebody to blame.
    const y0 = Kg.root.rotation.y; let n = 0; const swim = bob(3.4, (q, r) => { Kg.root.rotation.y = lerp(y0, -PI * .62, Math.min(1, q * 2)); Kg.pose.body = [.55 * Math.min(1, q * 2), 0, 0]; Kg.pose.armR = [-q * 7, 0, -.15]; Kg.pose.armL = [-q * 7 - PI, 0, .15]; Kg.pos.x = X - 6 * r * r; Kg.pos.z = ZZ - 2 * r * r; if (q > n) { n += .42; if (!d.skipping) { v.splash(V3(Kg.pos.x - .4, 0, Kg.pos.z), .55, 0); sfx('splash', { v: .3 }); } } });
    S([X + 2.4, WATER_Y + 1.5, ZZ + 3.6], [X - 2.2, WATER_Y + .3, ZZ - .8], 44); await wait(1.7); if (adm) { d.A = adm; d.pose(adm, { ik: 0, armR: [-1.5, .2, -.3], foreR: [-.2, 0, 0], head: [.1, .3, 0], upper: [.15, .2, 0] }, .3); S([-.2 + OX, 1.9, GZ + 3.7], [1.9 + OX, 1.95, GZ + 2.15], 36); S([.1 + OX, 1.95, GZ + 3.5], [1.9 + OX, 2.0, GZ + 2.15], 30, 2.6, ease.lin); say('g_rope'); } await wait(2.7); await swim; Kg.root.visible = false;
  },
  async cut_shot({ g, v, d, S, sfx, tw, wait, at }) {
    const b = new THREE.Mesh(sph(.2, 20, 14), new THREE.MeshStandardMaterial({ color: 0x1c1d20, roughness: .5, metalness: .6 })); b.castShadow = true; b.visible = false; g.add(b); S([GX + 1.5, 3.1, GZ + 6.2], [GX, 3.3, GZ - .4], 48); sfx('cannon', { v: .6 }); await wait(.55); sfx('whoosh', { v: 1 }); const p = at(.45), a = V3(GX - 11, 6.4, GZ + 9), e = V3(GX + 8, 1.2, GZ - 9); b.visible = true; let k0 = 0;
    await tw(.34, k => { b.position.lerpVectors(a, p, k); if (!d.skipping && k - k0 > .08) { k0 = k; v.puff(b.position.clone(), 2, { size: .25, col: [.25, .24, .23], a: .45, life: .9 }); } }, ease.lin); d.impact(.35, .2, .3, 110); v.sparks(p, d.skipping ? 0 : 40, 5, [2.6, 1.7, .7]); tw(.4, k => { b.position.lerpVectors(p, e, k); if (k >= 1) { b.visible = false; } }, ease.lin);
  },
  async cut_bolt({ v, w, d, S, sfx, wait, at }) {
    S([GX + 2.2, 1.2, GZ + 7.4], [GX, 4.4, GZ], 54); S([GX + 1.9, 1.4, GZ + 6.8], [GX, 4.2, GZ], 52, 1.5, ease.lin); sfx('thunder', { v: .5 }); await wait(1.3); const p = at(.4); for (let i = 0; i < 3 && !d.skipping; i++) { v.bolt(V3(p.x + rand(-2, 2), 15, p.z + rand(-2, 1)), V3(GX, BEAM, GZ), 0xbfe0ff, .2, .8); v.bolt(V3(GX, BEAM, GZ), p, 0xffffff, .2, .1); v.flash(p, 0xcfe6ff, 320, .3); if (!i) sfx('thunder', { v: 1.3 }); await wait(.09); } d.impact(.6, .2, .35, 120); v.sparks(p, 90, 6, [3, 1.6, .4], { life: 1.2 }); v.puff(p, 8, { size: .4, col: [.9, .35, .06], a: .6, life: .6 });
  },
  async cut_parrot({ g, v, d, S, sfx, tw, wait, at }) {
    const b = parrot(), a = V3(GX + 7, 7.4, GZ + 5), p = V3(GX + .17, BEAM + .48, GZ + .02); g.add(b.g); S([GX + 1.5, 4.9, GZ + 3.7], [GX, 4.75, GZ], 42); sfx('squawk', { v: 1.6 }); b.g.rotation.y = Math.atan2(p.x - a.x, p.z - a.z); await tw(1.3, (k, r) => { b.g.position.lerpVectors(a, p, k); b.g.position.y += Math.sin(r * PI) * .5; b.flap(Math.sin(r * 44) * .9); }, ease.out); b.fold(); b.g.rotation.y = -.9; sfx('squawk', { v: 1.2 }); await wait(.45); const r = V3(GX + .2, BEAM - .42, GZ + .16), q = b.g.position.clone(); // hops down to the rope
    await tw(.25, k => { b.g.position.lerpVectors(q, r, k); b.flap(Math.sin(k * 20) * .8); }); b.g.rotation.y = -2.0; b.fold();
    for (let i = 0; i < 5; i++) { await tw(.11, k => b.g.rotation.x = .6 * k, ease.in); sfx('tick', { v: 2.4 }); if (!d.skipping) v.puff(at(.2), 2, { size: .12, sp: .5, col: [.6, .5, .3], a: .7, life: .5 }); await tw(.13, k => b.g.rotation.x = .6 * (1 - k)); if (i === 2) await wait(.35); }
    const s = b.g.position.clone(); sfx('squawk', { v: 1.6 }); sfx('tear', { v: .4 }); tw(2.2, (k, t) => { b.g.position.lerpVectors(s, V3(GX - 6, 8, GZ - 5), k); b.g.rotation.y = -2.3; b.flap(Math.sin(t * 60) * .9); if (t >= 1) b.g.visible = false; }, ease.in);
  },
  async cut_anne({ g, v, d, S, sfx, say, tw, wait, at }) {
    let q = d.pieces().find(p => p.key === 'wq' && !p.dead && !p.stash); if (!q) { q = new Piece(d.scene, 'w', 'q'); this.extras.push(q); q.busy = true; } const A = V3(-4.6, 0, .9), f = V3(GX, 0, GZ).sub(A).normalize(), s = V3(-f.z, 0, f.x), P = (u, k, y) => [A.x + f.x * u + s.x * k, y, A.z + f.z * u + s.z * k]; q.base.visible = q.mark.visible = false; q.pos.copy(A); q.face(f); q.stow(true); q.resetPose(); q.root.visible = true; q.stash = false; for (const w of ['wR', 'wL']) q.j[w].visible = true; d.A = q;
    const hy = q.world('head').y; S(P(2.5, .7, hy * .9), P(0, 0, hy * .93), 38); S(P(2.1, .5, hy * .92), P(0, 0, hy * .95), 34, 1.9, ease.lin); say('q_hello'); await d.pose(q, { ik: 0, armR: [-2.7, 0, -.3], foreR: [-1.3, 0, 0], armL: [-1.1, 0, .3], foreL: [-.3, 0, 0], upper: [-.15, -.35, 0], head: [-.1, .2, .08] }, .7); await wait(1.0);
    const k = new THREE.Group(), m = new THREE.Mesh(box(.035, .34, .012, .004), new THREE.MeshStandardMaterial({ color: 0xdfe8f0, metalness: .9, roughness: .2 })), h = new THREE.Mesh(box(.04, .15, .035, .01), new THREE.MeshStandardMaterial({ color: 0x5a1018 })); h.position.y = -.24; k.add(m, h); k.scale.setScalar(1.5); g.add(k); const a = q.world('foreR').setY(hy), p = at(.45); k.position.copy(a); sfx('whoosh', { v: 1 }); await d.pose(q, { armR: [-1.2, 0, 0], foreR: [-.1, 0, 0], upper: [.2, .3, 0] }, .1, ease.in);
    S([GX + 2.2, 3.5, GZ + 3.6], [GX, 3.7, GZ], 46); await tw(.38, (r, t) => { k.position.lerpVectors(a, p, r); k.rotation.set(t * 26, .8, 0); }, ease.lin); sfx('slice', { v: 1 }); d.impact(.25, .2, .3, 110); if (!d.skipping) v.sparks(p, 22, 4, [2.6, 2, 1]); tw(.4, r => { k.position.lerpVectors(p, V3(GX - 1.25, p.y - .1, GZ + .02), Math.min(1, r * 2)); });
  },
  async cut_kraken({ v, w, d, S, sfx, tw, wait, at }) {
    const t = w.tentacle({ r: .36, len: 9, spiked: true, base: V3(GX - 2.6, WATER_Y - 1.5, GZ + 1.7) }); this.d.world.task(9, () => { }, () => t.dead || t.dispose()); t.grow = .02; const sw = t.sway(V3(1.2, 0, -.6), 7.6, 1), c = at(.45), co = t.coil(c, .2, -.45, .5, 2.2); let a = 0; t.fn = u => sw(u).lerp(co(u), a); S([GX + 2.6, 1.0, GZ + 7.6], [GX - .6, 2.4, GZ], 54); sfx('roar', { v: .9, dur: 2.5 }); if (!d.skipping) v.splash(V3(GX - 2.6, 0, GZ + 1.7), 1.7, 0);
    await tw(.9, k => t.grow = Math.max(.02, k), ease.out); await wait(.35); sfx('slap'); await tw(.5, k => { a = k; c.copy(at(.45)); }); sfx('creak', { v: 1.4 }); await tw(.5, k => { c.copy(at(.45)).add(V3(Math.sin(k * 40) * .06, 0, 0)); }); sfx('tear', { v: .7 }); d.impact(.45, .2, .3, 110); const c0 = c.clone(); tw(1.6, k => { c.copy(c0).add(V3(-3 * k, -5.5 * k, 1 * k)); a = 1 - k * .6; t.grow = 1 - .97 * k; }, ease.in).then(() => { if (!t.dead) t.dispose(); });
  },
  /** Take the body down before the stage is cleared away. */
  cutDown() { const G = this.gal; if (!G) return; G.K.root.removeFromParent(); G.K.dispose(); this.gal = null; this.navy = false; this.cheer = null; this.adm = this.guard = this.hangman = null; }
};
