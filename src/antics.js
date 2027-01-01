// What the pawns get up to while nobody is looking: the deckhands slack off, the marines keep up appearances. One of each crew at a time.
import * as THREE from 'three';
import { V3, rand, clamp } from './util.js';
import { GAIT, blendGait } from './steeds.js?v=6';
import { Part, inst, C, cyl, sph, tor } from './models.js?v=5';
const PI = Math.PI, st = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, hold = (a, b, c, d, x) => st(a, b, x) * (1 - st(c, d, x)), DOWN = V3(0, -1, 0), UP = V3(0, 1, 0), lathe = (p, n = 18) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
const MAKE = {
  rum: () => new Part().add(lathe([[0, -.13], [.07, -.13], [.078, -.1], [.078, .05], [.05, .1], [.026, .13], [.024, .22], [.034, .225], [.034, .25], [0, .25]]), 0x2f6b2a, 's').add(new THREE.CylinderGeometry(.08, .08, .09, 18, 1, true), 0xe8d6a8, 'm', [0, -.03, 0]),
  watch: () => new Part().add(new THREE.CylinderGeometry(.07, .07, .022, 24), C.gold, 's', [0, .03, .03], [1.1, 0, 0]).add(new THREE.CylinderGeometry(.056, .056, .026, 24), 0xfbf6e6, 'm', [0, .032, .033], [1.1, 0, 0]),
  cigar: () => new Part().add(cyl(.021, .019, .2, 12), 0x5a3216, 'm', [0, .02, 0]).add(cyl(.0225, .0225, .025, 12), C.gold, 's', [0, -.03, 0]).add(cyl(.02, .021, .025, 12), 0x8c8680, 'm', [0, .13, 0]).add(sph(.0195, 10, 8), new THREE.Color(5, 1.1, .1), 'g', [0, .143, 0]),
  mirror: () => new Part().add(cyl(.018, .024, .16, 12), C.gold, 's', [0, .02, 0]).add(cyl(.095, .095, .016, 28), C.gold, 's', [0, .19, 0], [PI / 2, 0, 0]).add(cyl(.08, .08, .02, 28), 0xdfeaf2, 's', [0, .19, 0], [PI / 2, 0, 0]),
  dagger: () => new Part().add(new THREE.ConeGeometry(.02, .24, 4), 0xc8d0d4, 's', [0, .17, 0], [0, .6, 0], [1, 1, .4]).add(cyl(.016, .016, .1, 10), C.burg, 'k', [0, 0, 0]).add(cyl(.01, .01, .1, 8), C.gold, 's', [0, .05, 0], [0, 0, PI / 2]).add(sph(.02), C.gold, 's', [0, -.055, 0]),
  pistol: () => new Part().add(cyl(.018, .022, .28, 12), C.gold, 's', [0, .17, 0]).add(cyl(.026, .02, .03, 12), C.gold, 's', [0, .31, 0]).add(new THREE.SphereGeometry(.032, 12, 8), C.walnut, 'k', [0, .02, -.02], [0, 0, 0], [.8, 2.2, 1]).add(tor(.026, .006), C.gold, 's', [0, .03, .03], [0, PI / 2, 0]),
  cup: () => new Part().add(lathe([[0, -.02], [.03, -.018], [.05, .01], [.062, .05], [.058, .05], [.045, .012], [0, 0]]), 0xffffff, 's').add(tor(.061, .005, PI * 2, 24), C.gold, 's', [0, .05, 0], [PI / 2, 0, 0]).add(tor(.022, .006), 0xffffff, 's', [.07, .02, 0]).add(cyl(.052, .052, .004, 18), 0x6a3212, 's', [0, .038, 0]),
  fan: () => { const q = new Part(); for (let i = 0; i < 11; i++) { const a = (i / 10 - .5) * 2.3; q.add(new THREE.BoxGeometry(.044, .2, .005), i % 2 ? 0xf6f0e0 : 0xb5121f, 'm', [Math.sin(a) * .13, Math.cos(a) * .13, i * .0015], [0, 0, -a]).add(cyl(.005, .005, .24, 6), C.gold, 's', [Math.sin(a) * .12, Math.cos(a) * .12, .004 + i * .0015], [0, 0, -a]); } return q; },
  orb: () => new Part().add(sph(.07, 18, 12), new THREE.Color(.12, 1.1, .32), 'g').add(tor(.11, .006, PI * 2, 30), new THREE.Color(.1, .7, .22), 'g', [0, 0, 0], [1.2, .3, 0]).add(tor(.125, .005, PI * 2, 30), new THREE.Color(.1, .7, .22), 'g', [0, 0, 0], [.5, 1, 0]),
  skull: () => new Part().add(sph(.1, 18, 14), 0xe6dcc0, 'm', [0, .03, 0], [0, 0, 0], [.92, 1, 1.05]).add(new THREE.BoxGeometry(.095, .07, .08), 0xe6dcc0, 'm', [0, -.06, .045]).two(sph(.027, 10, 8), 0x0c0c0c, 'm', [.037, .02, .083]).two(sph(.014, 8, 6), new THREE.Color(.3, 4, .9), 'g', [.037, .02, .104]).add(new THREE.ConeGeometry(.013, .03, 3), 0x0c0c0c, 'm', [0, -.02, .1]).add(new THREE.BoxGeometry(.07, .006, .004), 0x0c0c0c, 'm', [0, -.065, .086]),
  runes: () => { const q = new Part(), c = new THREE.Color(.08, .8, .24); q.add(tor(.5, .008, PI * 2, 60), c, 'g', [0, 0, 0], [PI / 2, 0, 0]).add(tor(.62, .006, PI * 2, 60), c, 'g', [0, 0, 0], [PI / 2, 0, 0]); for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; for (let n = 0; n < 2; n++) q.add(new THREE.BoxGeometry(.012, .012, .085), c, 'g', [Math.sin(a) * .56, 0, Math.cos(a) * .56], [0, a + (n ? .6 : -.5) * (i % 2 ? 1 : 1.7), 0]); } return q; },
  spyglass: () => new Part().add(cyl(.034, .034, .16, 16), C.walnut, 'k', [0, .0, 0]).add(cyl(.027, .027, .14, 16), C.gold, 's', [0, .14, 0]).add(cyl(.021, .021, .12, 16), C.gold, 's', [0, .26, 0]).add(cyl(.038, .038, .022, 16), C.gold, 's', [0, -.08, 0]).add(cyl(.026, .026, .02, 16), C.gold, 's', [0, .32, 0]),
  orders: () => new Part().add(new THREE.BoxGeometry(.3, .36, .006), 0xf0e2bd, 'm', [0, .14, 0]).two(cyl(.017, .017, .36, 10), C.walnut, 'k', [.155, .14, 0]).add(cyl(.032, .032, .012, 14), 0xa5121c, 's', [.09, .02, .006], [PI / 2, 0, 0]).add(new THREE.BoxGeometry(.2, .012, .008), 0x3a2c1c, 'm', [0, .27, 0]).add(new THREE.BoxGeometry(.2, .01, .008), 0x3a2c1c, 'm', [0, .22, 0]).add(new THREE.BoxGeometry(.16, .01, .008), 0x3a2c1c, 'm', [-.02, .17, 0]).add(new THREE.BoxGeometry(.2, .01, .008), 0x3a2c1c, 'm', [0, .12, 0]),
  port: () => new Part().add(lathe([[0, -.09], [.045, -.088], [.046, -.08], [.01, -.07], [.009, .0], [.04, .025], [.056, .07], [.05, .12], [.046, .12], [.05, .07], [.03, .03], [0, .025]]), 0xdfe8ee, 's').add(cyl(.046, .034, .05, 16), 0x6a0a1c, 's', [0, .065, 0]),
  hanky: () => new Part().add(new THREE.SphereGeometry(.07, 12, 8), 0xffffff, 'm', [0, .02, .03], [0, 0, .3], [1, .5, .9]).add(new THREE.ConeGeometry(.075, .15, 7), 0xf4f4f4, 'm', [0, -.07, .03])
}, TPL = {};
/** k: 0 to 1 through the act. a.hand(side, x, y, z, weight, elbow): R is the figure's right; a.head(nod, turn, tilt). Space is the chest's: shoulders y .52, nose y .88 z .2, hips y 0. */
export const ACTS = {
  // Bone Seers: always half way through a spell
  wb: {
    flame: { s: 5.4, turn: 1, prop: 'orb', f(k, a) { const g = hold(.08, .22, .84, .94, k), w = Math.sin(k * 26), up = hold(.6, .7, .78, .86, k); a.hand('L', .13, .36 + .12 * up, .4, g, [1, -.8, 0]); a.hand('R', -.05 + .09 * w, .64 + .16 * up, .4 + .05 * Math.cos(k * 26), g, [-1, .1, 0]); a.float(.1, .52 + .17 * up + .02 * Math.sin(k * 30), .46, g * (1 + .5 * up), k * 14); a.head(.18 * g - .24 * up, .1 * w * g, 0); if (g > .8) a.puff('prop', k, .035, { size: .13, a: .6, sp: .1, rise: .55, life: .8, col: [.12, .9, .3] }); } },
    skull: { s: 6, turn: 1, prop: 'skull', f(k, a) { const g = hold(.08, .2, .84, .94, k), n = hold(.5, .56, .74, .8, k); a.hand('R', -.2, .5, .4, g, [-1, -.7, 0]); a.hand('L', .2, .5, .4, g, [1, -.7, 0]); a.float(0, .72 + .04 * Math.sin(k * 24), .48, g, n ? PI + .25 * Math.sin(k * 60) * n : k * 16, PI * n); a.head(.06 * g + .16 * Math.sin(k * 55) * n, .1 * n, .16 * n); if (g > .8) a.puff('prop', k, .07, { size: .1, a: .4, sp: .06, rise: .3, life: .8, col: [.1, .7, .25] }); } },
    runes: { s: 5.6, turn: 1, prop: 'runes', f(k, a) { const g = hold(.06, .24, .8, .94, k), y = st(.1, .85, k), t = Math.sin(k * 110) * .012 * g; a.hand('R', -.5, .74 + t, .2, g, [-1, -.5, -.3]); a.hand('L', .5, .74 - t, .2, g, [1, -.5, -.3]); a.float(0, -.75 + 1.35 * y, 0, g, k * 9); a.head(-.34 * g, 0, .05 * Math.sin(k * 20) * g); if (g > .8) a.puff('prop', k, .05, { size: .16, a: .35, sp: .5, rise: .5, life: .9, col: [.08, .6, .22] }); } }
  },
  // First Lieutenants: an officer is always running something
  bb: {
    spyglass: { s: 5.6, turn: 0, prop: 'spyglass', f(k, a) { const g = hold(.08, .2, .8, .92, k), y = Math.sin(k * 9) * .5 * hold(.25, .35, .7, .78, k); a.hand('R', -.06, .84, .28, g, [-1, -.5, .2]); a.hand('L', .03, .8, .5, g, [1, -.7, 0]); a.twist(y * .7); a.level(.05, .9, .44, g); a.head(.02, y * .2, .06 * g); } },
    orders: { s: 6, turn: 1, prop: 'orders', f(k, a) { const g = hold(.06, .18, .58, .66, k), p = hold(.66, .74, .88, .96, k); a.hand('L', .12, .44, .42, Math.max(g, p * .6), [1, -.8, 0]); a.hand('R', -.14, .5, .42, g, [-1, -.8, 0]); a.hand('R', -.3, .68, .62, p, [-1, -.4, 0]); a.hold('L', V3(-.1, 1, -.35), Math.max(g, p * .6)); a.head(.3 * g - .05 * p, .22 * Math.sin(k * 24) * g - .4 * p, 0); } },
    salute: { s: 3.8, turn: 1, f(k, a) { const g = hold(.14, .24, .72, .82, k); a.hand('R', -.16, .9, .2, g, [-1, .15, .1]); a.hand('L', .3, -.1, .03, g, [.3, -1, -.3]); a.J.upper.rotation.x -= .06 * g; a.head(-.06 * g, 0, 0); } },
    gloves: { s: 4.6, turn: 1, f(k, a) { const g = hold(.08, .2, .6, .7, k), t = Math.max(0, Math.sin(k * 40)) * g, c = hold(.7, .78, .9, .97, k); a.hand('L', .05, .5, .36, g, [1, -.8, 0]); a.hand('R', -.05 - .06 * t, .5 - .03 * t, .36, g, [-1, -.8, 0]); a.hand('R', .02, .56, .2, c, [-1, -.6, 0]); a.head(.24 * g - .14 * c, .08 * g, 0); } }
  },
  // Hook Raiders: horse and rider egg each other on
  wn: {
    snort: { s: 4.4, turn: 0, f(k, a) { const g = hold(.06, .18, .82, .96, k), n = Math.sin(k * 34) * hold(.2, .3, .5, .6, k), o = hold(.56, .6, .7, .76, k); a.ride(GAIT.board, GAIT.stand, g * .7, .14 * n + .12 * o); a.hand('R', -.2, .2, .42, g, [-1, -.6, 0]); a.head(.12 * o, .3 * n, 0); if (o > .4) a.puff('nose', k, .012, { size: .17, a: .8, sp: .25, rise: .25, life: .7, fwd: 2.2, col: [2.2, .7, .12] }); } },
    rear: { s: 3.8, turn: 0, f(k, a) { const g = hold(.12, .28, .66, .84, k), p = Math.sin(k * 42); a.ride(GAIT.board, { ...GAIT.rear, pitch: -.2, fr: [-1.35 + .4 * p, 1.35], fl: [-1.05 - .4 * p, 1.4] }, g, 0); a.hand('R', -.34, 1.08 + .05 * p, .12, g, [-1, .2, -.2]); a.head(-.2 * g, .1 * p * g, 0); } },
    rum: { s: 6.4, turn: 0, prop: 'rum', f(k, a) { const g = hold(.05, .14, .88, .96, k), d = hold(.18, .25, .4, .47, k), h = hold(.54, .62, .78, .86, k), gulp = Math.sin(k * 90) * .03 * h; a.ride(GAIT.board, { ...GAIT.board, pitch: -.1 }, h, gulp); a.J.upper.rotation.x += .3 * h - .12 * d; a.hand('R', -.22, .4, .32, g * (1 - Math.max(d, h)), [-1, -.7, 0]); a.hand('R', -.05, .82, .36, d, [-1, 0, .1]); a.hand('R', -.16, .62, .62, h, [-1, -.1, 0]); a.hold('R', V3(0, 1, 0).lerp(V3(.05, -.5, -1), d).lerp(V3(0, -.55, 1), h), g); a.head(-.42 * d + .1 * h, .1 * h, 0); } }
  },
  // The Boatswain's charger has better manners than most officers
  bn: {
    pat: { s: 5, turn: 0, f(k, a) { const g = hold(.08, .22, .78, .92, k), p = Math.sin(k * 44); a.ride(GAIT.board, { ...GAIT.board, pitch: .1 }, g, .03 * p * g); a.J.upper.rotation.x += .34 * g; a.hand('R', -.17, .3 + .05 * p, .55, g, [-1, -.2, 0]); a.head(.05 * g, .22 * g, .12 * g); } },
    bow: { s: 5, turn: 0, f(k, a) { const g = hold(.12, .32, .64, .84, k); a.ride(GAIT.board, { pitch: .52, y: -.1, fr: [-1.15, .1], fl: [-.35, 1.5], hr: [-.7, .35], hl: [-.7, .35] }, g, 0); a.J.upper.rotation.x -= .2 * g; a.hand('R', -.16, .9, .2, g, [-1, .15, .1]); a.head(.16 * g, 0, 0); } },
    paw: { s: 4.6, turn: 0, f(k, a) { const g = hold(.06, .2, .8, .95, k), p = Math.sin(k * 30); a.ride(GAIT.board, { ...GAIT.stand, pitch: .34, fr: [-.75 + .5 * p, .5 + .4 * p] }, g, .03 * p * g); a.hand('R', -.1, .22, .42, g, [-1, -.6, 0]); a.hand('L', .1, .22, .42, g, [1, -.6, 0]); a.head(0, .35 * Math.sin(k * 11) * g, 0); } }
  },
  // The Lord Admiral
  bk: {
    spyglass: { s: 6, turn: 0, prop: 'spyglass', f(k, a) { const g = hold(.08, .2, .8, .92, k), y = Math.sin(k * 8) * .5 * hold(.25, .35, .7, .78, k); a.hand('R', -.06, .84, .28, g, [-1, -.5, .2]); a.hand('L', .03, .8, .5, g, [1, -.7, 0]); a.twist(y * .7); a.level(.05, .9, .44, g); a.head(.02, y * .2, .06 * g); } },
    medals: { s: 5.2, turn: 1, prop: 'hanky', f(k, a) { const g = hold(.08, .2, .62, .72, k), p = hold(.72, .8, .9, .97, k), w = Math.sin(k * 70); a.hand('R', .1 + .03 * w, .4 + .02 * Math.cos(k * 70), .29, g, [-1, -.7, .2]); a.hold('R', V3(0, 1, .2), g); a.head(.34 * g - .16 * p, .22 * g, 0); a.J.upper.rotation.x -= .1 * p; } },
    port: { s: 6.4, turn: 1, prop: 'port', f(k, a) { const g = hold(.06, .16, .88, .96, k), sw = hold(.18, .24, .36, .42, k), d = hold(.5, .58, .68, .76, k); a.hand('R', -.16 + .025 * Math.sin(k * 60) * sw, .58, .42 + .025 * Math.cos(k * 60) * sw, g * (1 - d), [-1, -.7, 0]); a.hand('R', -.04, .76, .34, d, [-1, -.5, .2]); a.hold('R', V3(0, 1, .05 - .55 * d), g); a.head(.14 * sw - .2 * d + .1 * hold(.8, .84, .88, .92, k), .08 * sw, 0); } },
    salute: { s: 3.8, turn: 1, f(k, a) { const g = hold(.14, .24, .72, .82, k); a.hand('R', -.17, .9, .2, g, [-1, .15, .1]); a.hand('L', .32, -.1, .03, g, [.3, -1, -.3]); a.J.upper.rotation.x -= .07 * g; a.head(-.07 * g, 0, 0); } }
  },
  // Captain Calico: the worse it gets, the less he cares
  wk: { cigar: { s: 8.5, turn: 1, prop: 'cigar', f(k, a) {
    const g = hold(.05, .14, .88, .97, k), d1 = hold(.16, .21, .34, .39, k), d2 = hold(.56, .61, .7, .75, k), d = d1 + d2, out = hold(.4, .43, .5, .55, k) + hold(.76, .79, .84, .88, k), tap = hold(.5, .52, .54, .56, k);
    a.hand('R', -.27, .5 - tap * .05, .33, g * (1 - d), [-1, -.7, 0]); a.hand('R', -.05, .8, .37, d, [-1, -.5, .2]); a.hold('R', V3(-.5, .45, .7).lerp(V3(.05, .1, 1), d), g); a.head(-.1 * d - .34 * out, .3 * hold(.42, .5, .55, .6, k), .07 * g); a.J.upper.rotation.x -= .07 * g; a.J.lower.rotation.z = .05 * g; a.legs(.03 * g, .05 * g);
    if (g > .9) a.puff('tip', k, .035, { size: .09, a: .3, sp: .05, rise: .35, life: 1.1 }); if (out > .6) a.puff('mouth', k, .006, { size: .2, a: .42, sp: .12, rise: .25, life: 1.9, fwd: 1.1 }); } } },
  // Bloody Anne: knows exactly how good she looks
  wq: {
    flip: { s: 4, turn: 1, f(k, a) { const g = hold(.1, .22, .5, .62, k), f = hold(.44, .5, .6, .76, k), h = hold(.1, .25, .82, .95, k); a.hand('R', -.22 - .16 * f, .84 + .06 * f, .08 - .14 * f, g + f * .5, [-1, -.1, .1]); a.head(-.24 * f, .5 * f - .16 * g, .2 * g - .26 * f); a.sass(h, .13); } },
    kiss: { s: 4.4, turn: 1, f(k, a) { const g = hold(.1, .22, .44, .5, k), o = hold(.46, .54, .76, .9, k); if (k > .45) a.say('q_kiss'); a.hand('R', -.03, .8, .3, g, [-1, -.4, .2]); a.hand('R', -.12, .68, .6, o, [-1, -.7, 0]); a.head(-.05 * g + .06 * o, .1 * o, .14 * (g + o)); a.sass(hold(.1, .25, .82, .95, k), .12); if (o > .5) a.puff('mouth', k, .03, { size: .1, a: .5, sp: .06, rise: .12, life: 1.2, fwd: 1.5, col: [.95, .12, .28] }); } },
    nails: { s: 5.6, turn: 1, prop: 'dagger', f(k, a) { const g = hold(.08, .2, .62, .72, k), w = Math.sin(k * 85) * g, b = hold(.62, .7, .84, .93, k); a.hand('L', .07, .5 + .1 * b, .4, Math.max(g, b), [1, -.8, 0]); a.hand('R', -.09 + w * .02, .5 + w * .012, .36, g, [-1, -.8, 0]); a.hold('R', V3(.9, .45, .25), g); a.head(.24 * g - .04 * b, .12 * g + .18 * b, .1 * g - .1 * b); a.sass(Math.max(g, b), .13); } },
    smoke: { s: 4.8, turn: 1, prop: 'pistol', f(k, a) { const g = hold(.08, .2, .84, .94, k), u = hold(.28, .36, .6, .66, k); a.hand('R', -.24, .46, .34, g * (1 - u), [-1, -.7, 0]); a.hand('R', -.06, .52, .36, u, [-1, -.8, 0]); a.hold('R', V3(0, 1, .12), g); a.head(.1 * u - .08 * hold(.66, .72, .84, .92, k), .28 * hold(.66, .72, .84, .92, k), .1 * g); a.sass(g, .12); if (u > .8) a.puff('mouth', k, .02, { size: .12, a: .35, sp: .08, rise: .3, life: 1.1, fwd: .5 }); } },
    mirror: { s: 5.4, turn: 1, prop: 'mirror', f(k, a) { const g = hold(.08, .2, .84, .94, k), t = hold(.34, .42, .6, .7, k), y = hold(.72, .76, .82, .88, k); a.hand('L', .1, .58, .44, g, [1, -.8, 0]); a.hold('L', V3(.05, 1, 0), g); a.hand('R', -.16, .96, .16, t, [-1, 0, .1]); a.head(.05 * g - .1 * y, .22 * g - .4 * t * Math.sin(k * 20) * .5, .12 * t - .14 * y); a.sass(g, .12); } }
  },
  // the Queen of England: nothing below the elbow moves without permission
  bq: {
    wave: { s: 5, turn: .6, f(k, a) { const g = hold(.1, .22, .8, .92, k); a.hand('R', -.3, .82, .2, g, [-1, -.5, 0]); a.J.foreR.rotateY(Math.sin(k * 42) * .65 * g); a.head(-.03 * g, .22 * Math.sin(k * 7) * g, .05 * g); } },
    tea: { s: 6.2, turn: .6, prop: 'cup', f(k, a) { const g = hold(.06, .18, .84, .95, k), s = hold(.3, .4, .56, .66, k); if (k > .68) a.say('e_tea'); a.hand('R', -.12, .44, .34, g * (1 - s), [-1, -.8, 0]); a.hand('R', -.05, .76, .31, s, [-1, -.5, .1]); a.hold('R', V3(0, 1, -.35 * s), g); a.head(-.1 * s, .12 * hold(.68, .74, .82, .9, k), 0); } },
    fan: { s: 5.2, turn: .6, prop: 'fan', f(k, a) { const g = hold(.08, .2, .84, .94, k), w = Math.sin(k * 55) * g; a.hand('R', -.14, .56, .3, g, [-1, -.8, 0]); a.hold('R', V3(.1 + w * .14, 1, .12 + w * .2), g); a.head(-.1 * g, .2 * g, .04 * g); } },
    crown: { s: 4.4, turn: .6, f(k, a) { const g = hold(.12, .26, .72, .86, k), w = Math.sin(k * 26) * hold(.28, .32, .56, .62, k); a.hand('R', -.16, 1.06, .1, g, [-1, 0, .2]); a.hand('L', .16, 1.06, .1, g, [1, 0, .2]); if (a.J.hat) a.J.hat.rotation.z = w * .05; a.head(-.06 * hold(.7, .78, .86, .94, k), 0, 0); } },
    nod: { s: 4.2, turn: .6, f(k, a) { const g = hold(.14, .32, .56, .76, k); a.hand('R', -.3, .05, .16, hold(.1, .22, .76, .9, k), [-1, 0, -.3]); a.hand('L', .3, .05, .16, hold(.1, .22, .76, .9, k), [1, 0, -.3]); a.J.upper.rotation.x += .1 * g; a.J.body.position.y -= .05 * g; a.head(.26 * g, 0, 0); } }
  },
  w: {
    nose: { s: 5.2, turn: 1, f(k, a) { const dig = hold(.1, .2, .56, .62, k), look = hold(.58, .66, .8, .85, k), w = Math.sin(k * 90) * dig; a.hand('R', -.035 + w * .012, .845 + w * .01, .31, dig, [-1, -.5, .2]); a.hand('R', -.1, .62, .42, look + hold(.84, .86, .9, .96, k) * .7, [-1, -.6, 0]); a.head(-.12 * dig + .3 * look, -.1 * look, .2 * dig + w * .05); if (k > .84) a.head(0, .25 * hold(.84, .87, .92, .98, k), 0); } },
    crotch: { s: 4, turn: 1, f(k, a) { const g = hold(.12, .24, .76, .88, k), j = Math.max(0, Math.sin((k - .28) * 32)) * hold(.28, .32, .68, .72, k); a.hand('R', -.05, -.1 + j * .07, .24, g, [-1, 0, -.3]); a.hand('L', .24, .0, .1, g * .9, [1, .1, -.5]); a.legs(.16 * g + .05 * j, j * .2); a.J.upper.rotation.x -= .1 * g; a.J.lower.rotation.x -= .12 * j; a.head(.3 * hold(.12, .22, .42, .5, k) - .12 * hold(.5, .6, .8, .9, k), 0, .12 * g); } },
    rum: { s: 6.4, turn: 1, prop: 'rum', f(k, a) { const up = hold(.06, .16, .82, .94, k), sip = hold(.24, .33, .54, .62, k), g = Math.sin(k * 75) * sip, belch = hold(.66, .69, .71, .77, k); a.hand('R', -.2, .42, .36, up * (1 - sip), [-1, -.8, 0]); a.hand('R', -.09, .95 + g * .012, .47, sip, [-1, .1, .2]); a.hold('R', V3(0, 1, .1).lerp(V3(.09, -.13, -.3), sip), up); a.head(-.42 * sip + .34 * belch + g * .02, 0, 0); a.J.upper.rotation.x += -.14 * sip + .2 * belch; a.J.body.rotation.z = Math.sin(k * 15) * .06 * hold(.5, .68, .86, .98, k); } },
    scratch: { s: 4.2, turn: 0, f(k, a) { const g = hold(.1, .22, .78, .9, k), r = Math.sin(k * 68) * g; a.hand('R', -.12, .0 + r * .035, -.33, g, [-1, .1, -.6]); a.J.lower.rotation.z = .1 * g; a.J.upper.rotation.z = -.08 * g; a.legs(.06 * g, .18 * g); a.head(-.16 * g, .5 * g, .1 * g); } },
    doze: { s: 6.6, turn: 1, f(k, a) { const n = st(.08, .66, k) * (1 - st(.7, .73, k)), w = hold(.7, .73, .82, .94, k), snore = Math.sin(k * 30) * n; a.head(.62 * n - .2 * w, .5 * w * Math.sin(k * 42), .22 * n); a.J.upper.rotation.x += .2 * n - .1 * w + snore * .02; a.J.body.rotation.z = .07 * n; a.J.body.position.y += -.05 * n + .03 * w; a.legs(.04 * n, .22 * n); } },
    sniff: { s: 4.6, turn: 1, f(k, a) { const l = hold(.1, .24, .62, .72, k), ew = hold(.5, .55, .76, .88, k); a.hand('L', .5, 1.02, .05, l, [1, .1, -.3]); a.J.upper.rotation.z = .1 * l; a.head(.3 * l * (1 - ew) - .3 * ew, .85 * l * (1 - ew) - .5 * ew, -.3 * l * (1 - ew)); a.hand('R', -.02, .8, .32, ew, [-1, -.5, .1]); } }
  },
  b: {
    salute: { s: 3.6, turn: .5, f(k, a) { const g = hold(.14, .22, .76, .84, k); a.hand('R', -.19, .96, .2, g, [-1, .1, .1]); a.J.upper.rotation.x -= .06 * g; a.J.body.position.y += .02 * g; a.head(-.06 * g, 0, 0); a.legs(-.05 * g, 0); } },
    watch: { s: 5.4, turn: .7, prop: 'watch', f(k, a) { const g = hold(.1, .22, .78, .9, k), n = Math.sin(k * 20) * hold(.55, .6, .7, .76, k); a.hand('L', .1, .5, .36, g, [1, -.8, 0]); a.hand('R', -.12, -.02, -.24, g, [-1, 0, -.7]); a.hold('L', UP, g); a.head(.36 * g + n * .08, .2 * g, 0); } },
    hanky: { s: 4.8, turn: .7, prop: 'hanky', f(k, a) { const g = hold(.1, .22, .78, .9, k), d = Math.abs(Math.sin(k * 24)) * g, s = st(.45, .55, k); a.hand('R', -.08 - .07 * s, .84 + .09 * (1 - s), .27 + d * .035, g, [-1, -.6, .1]); a.hold('R', UP, g); a.head(-.08 * g, .14 * s * g, .06 * g); } },
    tidy: { s: 4.6, turn: .6, f(k, a) { const g = hold(.1, .2, .44, .52, k), t = hold(.24, .28, .34, .38, k) + hold(.38, .41, .43, .47, k), b = hold(.52, .62, .82, .9, k), w = Math.sin(k * 60) * b; for (const s of [-1, 1]) a.hand(s < 0 ? 'R' : 'L', s * .13, .14 - t * .08, .25, g, [s, -.3, -.2]); a.hand('R', .24 + w * .05, .56 + w * .02, .17, b, [-1, -.4, .5]); a.J.upper.rotation.x -= .05 * (g + b); a.head(-.1 * g + .16 * b, .5 * b, 0); } },
    heels: { s: 5, turn: .4, f(k, a) { const g = hold(.1, .22, .8, .92, k), r = Math.max(0, Math.sin((k - .28) * 25)) * hold(.26, .3, .7, .78, k); a.hand('R', -.05, .0, -.25, g, [-1, .1, -.6]); a.hand('L', .05, .0, -.25, g, [1, .1, -.6]); a.J.body.position.y += .055 * r; a.J.upper.rotation.x -= .06 * g; a.head(-.1 * g, .4 * Math.sin(k * 9) * g, 0); } }
  }
};
const q0 = new THREE.Quaternion(), q1 = new THREE.Quaternion();
class Act {
  constructor(P, name, t, yaw, vfx) { this.P = P; this.J = P.j; this.name = name; this.vfx = vfx; this.hat0 = P.j.hat.rotation.z; this.def = ACTS[P.type === 'p' ? P.color : P.key][name]; this.t0 = t; this.yaw = yaw; this.at = { R: V3(), L: V3() }; if (P.type === 'n') { P.mount('act'); P.horse.set(GAIT.board); } if (this.def.prop) { this.prop = inst(TPL[this.def.prop] ||= MAKE[this.def.prop]().tpl()); this.prop.visible = false; P.j.upper.add(this.prop); } }
  /** Draw the act k of the way through, on top of the resting pose. False once it is over. */
  draw(t) {
    const P = this.P, J = this.J, k = (t - this.t0) / this.def.s; if (k >= 1 || k < 0) return false; P.apply(); J.head.rotation.x = J.head.rotation.y = 0;
    let d = this.yaw - P.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); const face = Math.sign(d) * Math.max(0, Math.abs(d) - .3) * this.def.turn, g = hold(0, .1, .9, 1, k), step = Math.sin(g * PI) * clamp(Math.abs(face)); J.body.rotation.y = face * g; J.body.position.y += Math.abs(Math.sin(g * PI * 2)) * .03 * step; J.thR.rotation.x += .3 * Math.sin(g * PI * 2) * step; J.thL.rotation.x -= .3 * Math.sin(g * PI * 2) * step;
    this.centre(g * Math.min(1, .45 + Math.abs(face))); this.def.f(k, this); return true;
  }
  /** On a symbol stand the figure waits at the far edge: step w of the way to the middle, so coat tails stay inside the square. */
  centre(w) { const r = this.P.rig.position, h = this.P.home; if (this.P.bast) return; if (!this.put || r.distanceToSquared(this.put) > 1e-8) this.rest = r.clone(); r.set(this.rest.x + (h.x - this.rest.x) * w, this.rest.y, this.rest.z + (h.z - this.rest.z) * w); this.put = r.clone(); }
  head(nod, turn, tilt) { const r = this.J.head.rotation; r.x += nod; r.y += turn; r.z += tilt; }
  /** The prop in mid air, in the chest's space: w is its size, spin about the upright, tip over backwards. */
  float(x, y, z, w, spin = 0) { const p = this.prop; p.visible = w > .05; p.scale.setScalar(Math.max(.01, w)); p.position.set(x, y, z); p.rotation.set(0, spin, 0); }
  /** A spyglass held out level from the eye. */
  level(x, y, z, w) { const p = this.prop; p.visible = w > .5; p.scale.setScalar(clamp(w, .01, 1)); p.position.set(x, y, z - .08); p.rotation.set(PI / 2, 0, 0); }
  twist(y) { this.J.upper.rotation.y += y; }
  /** Knights: the horse goes w of the way from one gait to another (nod tips it further), and the rider goes with it. */
  ride(from, to, w, nod = 0) { const P = this.P, g = blendGait(from, to, w); g.pitch += nod; P.horse.set(g); P.apply(); this.J.head.rotation.x = this.J.head.rotation.y = 0; this.J.body.rotation.x += g.pitch * .55; }
  /** A few words, once an act, and only when nobody has spoken lately. */
  say(n) { if (this.said) return; this.said = true; this.audio && this.audio.say(n); }
  /** Weight on one hip. */
  sass(w, r) { const J = this.J; J.lower.rotation.z += r * w; J.upper.rotation.z -= r * .7 * w; J.lower.position.x = .035 * w; J.thL.rotation.z += .1 * w; J.shL.rotation.x += .25 * w; J.thL.rotation.x -= .18 * w; }
  /** Smoke from the lips, or off the end of what is being held, every so much of the act. */
  puff(from, k, every, o) { if (!this.vfx || Math.floor(k / every) === this['n_' + from]) return; this['n_' + from] = Math.floor(k / every); const h = from === 'tip' || from === 'prop' ? this.prop : from === 'nose' ? this.P.horse.torso : this.J.head; h.updateWorldMatrix(true, false); const p = (from === 'tip' ? V3(0, .15, 0) : from === 'prop' ? V3(0, .04, 0) : from === 'nose' ? V3((this.nl = -(this.nl || 1)) * .05, 1.0, 1.2) : V3(0, .17, .26)).applyMatrix4(h.matrixWorld), d = V3(0, 0, 1).transformDirection((from === 'nose' ? h : this.J.head).matrixWorld); this.vfx.puff(p, 1, { col: [.42, .41, .4], r: .01, grow: 1.5, ...o, dir: o.fwd ? d.multiplyScalar(o.fwd) : null }); }
  legs(wide, bend) { const J = this.J; J.thR.rotation.z -= wide; J.thL.rotation.z += wide; J.thR.rotation.x -= bend * .5; J.thL.rotation.x -= bend * .5; J.shR.rotation.x += bend; J.shL.rotation.x += bend; }
  /** Two-bone reach: the hand goes w of the way to a point on or near the body. */
  hand(s, x, y, z, w, pole) {
    if (w <= 0) return; const A = this.J['arm' + s], F = this.J['fore' + s], a = .3, b = .34, d = V3(x, y, z).sub(A.position), L = clamp(d.length(), .12, a + b - .005); d.normalize(); const pp = V3(...pole); pp.addScaledVector(d, -pp.dot(d)).normalize(); const ca = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), E = d.clone().multiplyScalar(a * ca).addScaledVector(pp, a * Math.sqrt(1 - ca * ca)), f = d.multiplyScalar(L).sub(E).normalize();
    q0.setFromUnitVectors(DOWN, E.normalize()); q1.copy(q0).invert().multiply(new THREE.Quaternion().setFromUnitVectors(DOWN, f)); A.quaternion.slerp(q0, clamp(w)); F.quaternion.slerp(q1, clamp(w));
  }
  /** Keep the prop in a hand, its top pointing along dir. */
  hold(s, dir, w) { const A = this.J['arm' + s], F = this.J['fore' + s], p = this.prop; p.visible = w > .15; p.scale.setScalar(clamp(w * 1.6, .01, 1)); p.position.set(0, -.34, .02).applyQuaternion(F.quaternion).add(V3(0, -.3, 0)).applyQuaternion(A.quaternion).add(A.position); p.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); }
  end() { if (this.put && this.P.rig.position.distanceToSquared(this.put) < 1e-8) this.P.rig.position.copy(this.rest); if (this.prop) this.prop.removeFromParent(); this.J.lower.position.x = 0; this.J.hat.rotation.z = this.hat0; if (this.P.up === 'act') this.P.mount(true); this.P.apply(); }
}
export class Antics {
  constructor() { this.on = { w: null, b: null, r: null, m: null, k: null }; this.next = { w: 2, b: 4, r: 6, m: 3, k: 0 }; this.bag = { w: [], b: [], wq: [], bq: [], wk: [], bk: [], wb: [], bb: [], wn: [], bn: [] }; this.last = {}; this.vfx = null; }
  slot(p) { return p.type === 'p' ? p.color : p.key === 'wk' ? 'k' : p.type === 'q' ? 'r' : 'm'; }
  ready(p) { return !p.dead && !p.busy && p.stowed && p.rig.visible && (p.type !== 'n' || !!p.up); }
  start(p, name, t, yaw) { const s = this.slot(p); this.on[s]?.end(); const a = this.on[s] = new Act(p, name, t, yaw, this.vfx); a.audio = this.audio; return a; }
  /** Every frame, after the pieces breathe. quiet: a kill-cam or an ending is playing. trouble(): is it late in the game, or is the pirate king in a tight spot? */
  tick(t, pieces, cam, quiet, keep, trouble = () => false) {
    for (const c of ['w', 'b', 'r', 'm', 'k']) {
      const a = this.on[c]; if (a) { if (quiet || a.P === keep || !this.ready(a.P) || !pieces.includes(a.P) || !a.draw(t)) { a.end(); this.on[c] = null; this.next[c] = t + (c === 'k' ? rand(9, 20) : c === 'r' ? rand(7, 14) : c === 'm' ? rand(3, 7) : rand(2.5, 6.5)); } continue; }
      if (quiet || t < this.next[c]) continue; if (c === 'k' && !trouble()) { this.next[c] = t + 1; continue; } const mine = c === 'k' ? p => p.key === 'wk' : c === 'r' ? p => p.type === 'q' : c === 'm' ? p => p.type === 'b' || p.type === 'n' || p.key === 'bk' : p => p.type === 'p' && p.color === c, L = pieces.filter(p => mine(p) && p !== keep && this.ready(p)), M = L.length > 1 ? L.filter(p => p !== this.last[c]) : L, p = M[Math.floor(Math.random() * M.length)]; if (!p) { this.next[c] = t + 4; continue; }
      const set = p.type === 'p' ? c : p.key; if (!this.bag[set].length) this.bag[set] = Object.keys(ACTS[set]).sort(() => Math.random() - .5); this.last[c] = p; this.start(p, this.bag[set].pop(), t, Math.atan2(cam.x - p.pos.x, cam.z - p.pos.z));
    }
  }
}
