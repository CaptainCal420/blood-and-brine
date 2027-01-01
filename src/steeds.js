// The knights as they stand on the board: a Navy charger and a pirate hippocamp. The kill-cams still use the men.
import * as THREE from 'three';
import { Part, inst, C, HAT, cyl, sph, cone, tor } from './models.js';
import { E, K, M2, sculpt, line, sheet } from './sculpt.js';
const PI = Math.PI, B = .017;
/** Smooth run of capsules through points [x,y,z,r]. */
const run = (pts, o) => pts.slice(1).map((b, i) => { const a = pts[i]; return K(a[0], a[1], a[2], b[0], b[1], b[2], a[3], b[3], o); });
/** A pointed lock or fin spine, thick at the root. */
const lock = (a, b, c, r, sq = .5) => { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([a, b, c].map(p => new THREE.Vector3(...p))), 12, 1, 7), P = g.attributes.position, q = new THREE.CatmullRomCurve3([a, b, c].map(p => new THREE.Vector3(...p))), v = new THREE.Vector3(); for (let i = 0; i <= 12; i++) { q.getPointAt(i / 12, v); const k = r * (1 - (i / 12) ** 1.6) + .004; for (let j = 0; j <= 7; j++) { const n = i * 8 + j; P.setXYZ(n, v.x + (P.getX(n) - v.x) * k * sq, v.y + (P.getY(n) - v.y) * k, v.z + (P.getZ(n) - v.z) * k); } } g.computeVertexNormals(); return g; };
// the head and neck are oversized on purpose: that outline is what says "knight"
const HEAD = [E(0, 2.03, .43, .15, .17, .19), K(0, 2.0, .5, 0, 1.74, .92, .135, .088), E(0, 1.71, .95, .088, .085, .09), M2(E(.065, 1.93, .5, .085, .13, .12)), M2(K(.09, 2.07, .5, .075, 1.92, .76, .04, .025)), M2(E(.045, 1.745, 1.02, .018, .026, .022, { sub: 1, k: .015 })), K(-.07, 1.665, .985, .07, 1.665, .985, .008, .008, { sub: 1, k: .012 })];
const NECK = run([[0, 1.18, .12, .29], [0, 1.45, .16, .235], [0, 1.72, .2, .185], [0, 1.95, .32, .15]]);
const ears = (p, col, inn) => p.two(lock([.075, 2.15, .36], [.1, 2.3, .34], [.085, 2.44, .39], .07, .7), col, 'k').two(lock([.08, 2.17, .39], [.1, 2.29, .375], [.087, 2.39, .405], .04, .6), inn, 'm');
function charger() {
  const p = new Part(), coat = 0xf0ece2, mane = 0x1a2444, hoof = 0x23201f;
  const body = [...HEAD, ...NECK, E(0, 1.18, .13, .27, .3, .27), K(0, 1.08, .02, 0, .86, -.34, .285, .29), E(0, .84, -.42, .285, .3, .3),
    M2(K(.16, .8, -.4, .19, .52, -.2, .19, .125)), M2(K(.19, .52, -.2, .19, .33, -.5, .115, .062)), M2(K(.19, .33, -.5, .19, .1, -.4, .06, .05)), // hind legs, braced
    ...run([[.16, 1.12, .25, .14], [.18, 1.12, .62, .088], [.18, .84, .68, .056], [.18, .74, .6, .05]]), ...run([[-.16, 1.16, .25, .14], [-.18, 1.3, .62, .088], [-.18, 1.06, .78, .056], [-.18, .95, .72, .05]])]; // forelegs pawing the air
  p.add(sculpt(body, { res: B, k: .07, tint: (x, y, z) => { const m = z > .86 && y < 1.82 ? .62 : 1, l = y < .42 || (z > .5 && y < 1.2) ? .84 : 1; return [m * l, m * l, m * l * 1.03]; } }), coat, 'k'); ears(p, coat, 0xb98a80);
  p.two(cyl(.058, .082, .1, 14), hoof, 'k', [.19, .05, -.385]).add(cyl(.052, .076, .1, 14), hoof, 'k', [.18, .69, .565], [.6, 0, 0]).add(cyl(.052, .076, .1, 14), hoof, 'k', [-.18, .9, .685], [.6, 0, 0]);
  p.two(sph(.034), 0x120c0a, 's', [.138, 2.015, .545]).two(sph(.01), 0xffffff, 'g', [.163, 2.03, .562]);
  for (let i = 0; i < 9; i++) { const t = i / 8, y = 2.17 - t * .86, z = .27 - Math.sin(t * 2.2) * .12 - t * .06, s = i % 2 ? 1 : -1; p.add(lock([s * .02, y, z + .05], [s * .05, y + .02, z - .17], [s * .09, y - .2, z - .27], .1, .75), mane, 'm'); }
  p.add(lock([0, 2.2, .42], [.02, 2.16, .6], [.03, 1.98, .67], .06, .8), mane, 'm');
  for (const [x, d, r] of [[0, 0, .12], [.06, .07, .09], [-.06, .05, .09]]) p.add(lock([x * .4, .98, -.64], [x, .98, -.96], [x * 1.8, .3 + d, -.98], r, .85), mane, 'm');
  // red and gold housings
  const cloth = (u, v) => { const a = (u - .5) * 3.5, t = v, y = 1.1 - t * .22, z = .0 - t * .5, r = .365 + .025 * Math.sin(u * 30) * Math.abs(u - .5), flare = Math.max(0, Math.abs(a) - 1.2) * .16; return [Math.sin(a) * (r + flare), y + Math.cos(a) * r * .84, z - Math.cos(a) * r * .5]; };
  p.add(sheet(cloth, 48, 10), 0xb5121f, 'm'); for (const v of [0, 1]) p.add(line(Array.from({ length: 24 }, (_, i) => cloth(i / 23, v)), .018), C.gold, 's'); for (const u of [0, 1]) p.add(line(Array.from({ length: 8 }, (_, i) => cloth(u, i / 7)), .018), C.gold, 's');
  p.add(sculpt([E(0, 1.35, -.3, .16, .06, .18, { rot: [-.35, 0, 0] }), K(-.11, 1.37, -.5, .11, 1.37, -.5, .05), K(0, 1.42, -.13, 0, 1.52, -.14, .038, .032)], { res: B, k: .05 }), C.walnut, 'k');
  tack(p, 0xb5121f, C.gold); plume(p);
  const ring = (y, z, rx, rz, tilt) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * PI * 2; return [Math.sin(a) * rx, y + Math.cos(a) * rz * tilt, z + Math.cos(a) * rz]; }); p.add(line(ring(1.3, .16, .29, .29, -.35), .026, true, 60), 0xb5121f, 'm'); for (let i = 0; i < 5; i++) { const a = (i - 2) * .42; p.add(sph(.036), C.gold, 's', [Math.sin(a) * .3, 1.19 - Math.abs(i - 2) * -.012, .16 + Math.cos(a) * .3]); }
  return p;
}
function tack(p, strap, metal) {
  const loop = (c, n, rx, ry) => { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n).normalize()); return Array.from({ length: 24 }, (_, i) => { const a = i / 24 * PI * 2, v = new THREE.Vector3(Math.cos(a) * rx, Math.sin(a) * ry, 0).applyQuaternion(q); return [c[0] + v.x, c[1] + v.y, c[2] + v.z]; }); };
  p.add(line(loop([0, 1.83, .775], [0, -.53, .85], .122, .125), .016, true, 48), strap, 'm').add(line(loop([0, 2.03, .42], [0, -.75, .55], .172, .2), .016, true, 48), strap, 'm');
  p.two(line([[.165, 2.03, .47], [.145, 1.9, .62], [.118, 1.8, .76]], .014), strap, 'm').two(tor(.034, .01), metal, 's', [.125, 1.77, .8], [0, PI / 2, 0]).two(sph(.026), metal, 's', [.17, 2.07, .44]);
  p.two(line([[.13, 1.76, .8], [.24, 1.6, .5], [.25, 1.42, .1], [.1, 1.36, -.12]], .012), strap, 'm');
}
function plume(p) { p.add(cyl(.03, .045, .08), C.gold, 's', [0, 2.23, .42]); for (const [x, z, h] of [[0, 0, .5], [.07, -.03, .42], [-.07, -.03, .42], [0, -.08, .4], [0, .06, .38]]) p.add(lock([x * .2, 2.25, .42], [x, 2.25 + h * .72, .4 + z], [x * 2, 2.22 + h * .8, .2 + z * 2], .085, .9), HAT.n, 'm'); }
function hippocamp() {
  const SNARL = [M2(K(.05, 2.13, .68, .155, 2.1, .46, .03, .042, { k: .03 })), M2(E(.05, 1.79, .97, .03, .025, .045))]; // heavy brows, flared nostrils
  const p = new Part(), skin = 0x12736d, fin = HAT.n, T = [[0, 1.12, .1, .29], [0, .86, .0, .285], [0, .6, -.12, .265], [0, .36, -.16, .24], [.1, .2, .06, .2], [.34, .15, .22, .165], [.56, .14, .1, .135], [.58, .15, -.22, .11], [.36, .19, -.5, .09], [.08, .36, -.66, .072], [-.06, .66, -.72, .055], [-.08, .9, -.68, .045]];
  const legs = [...run([[.16, 1.1, .26, .135], [.19, 1.1, .64, .088], [.2, .8, .72, .06]]), ...run([[-.16, 1.14, .26, .135], [-.19, 1.32, .62, .088], [-.2, 1.06, .82, .06]])];
  const belly = (x, y, z) => { const scale = .9 + .16 * Math.sin(y * 46 + Math.sin(x * 40) * 1.5) * (y < 1.3 ? 1 : .25), b = z > .22 && y > .3 && y < 1.5 && Math.abs(x) < .17 ? 1 : 0; return b ? [3.6, 1.45, 1.15] : z > .86 && y < 1.82 ? [.6, .7, .72] : [scale, scale, scale]; };
  p.add(sculpt([...HEAD, ...SNARL, ...NECK, E(0, 1.18, .13, .27, .3, .27), ...run(T), ...legs], { res: B, k: .07, tint: belly, warp: (x, y, z) => y < 1.2 ? (y < .3 ? .002 : .005) * Math.sin(y * 46 + Math.sin(x * 40) * 1.5) : 0 }), skin, 'k');
  // ragged fins where a horse has ears, mane, fetlocks and tail
  const web = (A, N, h, col = fin) => { const g = sheet((u, v) => { const i = u * (A.length - 1), k = Math.min(A.length - 2, Math.floor(i)), t = i - k, a = A[k].map((q, j) => q + (A[k + 1][j] - q) * t), s = v * h * (.72 + .28 * Math.abs(Math.cos(u * PI * (A.length - 1)))) * Math.sin(PI * (.12 + u * .8)) ** .5; return [a[0] + N[0] * s + Math.sin(u * 20) * .02 * v, a[1] + N[1] * s, a[2] + N[2] * s]; }, 72, 5); p.add(g, col, 'm'); for (let i = 1; i < A.length - 1; i++) { const a = A[i], s = h * Math.sin(PI * (.12 + i / (A.length - 1) * .8)) ** .5; p.add(lock(a, [a[0] + N[0] * s * .6, a[1] + N[1] * s * .6, a[2] + N[2] * s * .6], [a[0] + N[0] * s * 1.12, a[1] + N[1] * s * 1.12, a[2] + N[2] * s * 1.12], .03, 1), 0xb34a08, 'k'); } };
  web([[0, 2.17, .46], [0, 2.14, .3], [0, 1.96, .17], [0, 1.74, .04], [0, 1.5, -.05], [0, 1.26, -.14], [0, 1.02, -.24], [0, .8, -.32]], [0, .5, -.87], .34);
  for (const s of [1, -1]) { for (const [dy, dz] of [[.3, -.02], [.2, -.17], [.06, -.24]]) p.add(lock([s * .11, 2.1, .36], [s * .2, 2.1 + dy * .7, .34 + dz * .6], [s * .28, 2.12 + dy, .34 + dz], .055, .6), fin, 'm'); const l = s > 0 ? [.2, .78, .74] : [-.2, 1.04, .84]; for (const q of [-.09, 0, .09]) p.add(lock([l[0], l[1] + .06, l[2]], [l[0] + q * .8, l[1] - .08, l[2] + .04], [l[0] + q * 1.6, l[1] - .24, l[2] + .08], .06, .9), fin, 'm'); }
  for (const [x, y, z] of [[-.38, .34, -.1], [-.24, .5, -.06], [-.04, .56, .0], [.16, .48, -.02], [.28, .3, -.06]]) p.add(lock([-.08, .86, -.68], [-.08 + x * .6, .88 + y * .55, -.68 + z], [-.08 + x, .88 + y, -.72 + z], .07, .9), fin, 'm');
  for (const [x, z, h] of [[.05, 1.0, .11], [.078, .93, .08], [.085, .86, .06]]) p.two(cone(.016, h, 8), C.bone, 'k', [x, 1.66 - h / 2 + .01, z], [PI, 0, 0]);
  p.two(sph(.046), 0x0c1a14, 's', [.134, 2.01, .55]).two(sph(.033), 0xffb020, 'g', [.152, 2.012, .562]);
  tack(p, 0x3a2012, C.brass); for (let i = 0; i < 17; i++) { const a = (i / 17) * PI * 2; p.add(tor(.05, .014, PI * 2, 14), C.gun, 's', [Math.sin(a) * .285, 1.36 - Math.cos(a) * .1, .15 + Math.cos(a) * .285], [i % 2 * 1.5, a, 0]); } // chain collar with a brass anchor
  p.add(cyl(.02, .02, .3), C.brass, 's', [0, 1.1, .44]).add(tor(.045, .014), C.brass, 's', [0, 1.28, .44]).add(tor(.12, .02, PI), C.brass, 's', [0, 1.07, .44], [0, 0, PI]).add(cyl(.014, .014, .18), C.brass, 's', [0, 1.2, .44], [0, 0, PI / 2]);
  return p;
}
const T = {};
/** color 'w' pirates, 'b' Navy. Turned partly side-on so the profile shows from behind the board. */
export function steed(color) { return inst(T[color] ||= (color === 'w' ? hippocamp() : charger()).tpl()); }
