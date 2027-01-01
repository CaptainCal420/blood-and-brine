// What the knights ride on the board: a white Navy charger, and a black horse in a skull mask for the pirates. In the kill-cams they fight on foot.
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
function charger(o) {
  const p = new Part(), { coat, mane, hoof, cloak, trim } = o;
  const body = [...HEAD, ...NECK, E(0, 1.18, .13, .27, .3, .27), K(0, 1.08, .02, 0, .86, -.34, .285, .29), E(0, .84, -.42, .285, .3, .3),
    M2(K(.16, .8, -.4, .19, .52, -.2, .19, .125)), M2(K(.19, .52, -.2, .19, .33, -.5, .115, .062)), M2(K(.19, .33, -.5, .19, .1, -.4, .06, .05)), // hind legs, braced
    ...run([[.16, 1.12, .25, .14], [.18, 1.12, .62, .088], [.18, .84, .68, .056], [.18, .74, .6, .05]]), ...run([[-.16, 1.16, .25, .14], [-.18, 1.3, .62, .088], [-.18, 1.06, .78, .056], [-.18, .95, .72, .05]])]; // forelegs pawing the air
  p.add(sculpt(body, { res: B, k: .07, tint: (x, y, z) => { const m = z > .86 && y < 1.82 ? .62 : 1, l = y < .42 || (z > .5 && y < 1.2) ? .84 : 1; return [m * l, m * l, m * l * 1.03]; } }), coat, 'k'); ears(p, coat, o.ear);
  p.two(cyl(.058, .082, .1, 14), hoof, 'k', [.19, .05, -.385]).add(cyl(.052, .076, .1, 14), hoof, 'k', [.18, .69, .565], [.6, 0, 0]).add(cyl(.052, .076, .1, 14), hoof, 'k', [-.18, .9, .685], [.6, 0, 0]);
  if (o.skull) skull(p); else p.two(sph(.034), 0x120c0a, 's', [.138, 2.015, .545]).two(sph(.01), 0xffffff, 'g', [.163, 2.03, .562]);
  for (let i = 0; i < 9; i++) { const t = i / 8, y = 2.17 - t * .86, z = .27 - Math.sin(t * 2.2) * .12 - t * .06, s = i % 2 ? 1 : -1; p.add(lock([s * .02, y, z + .05], [s * .05, y + .02, z - .17], [s * .09, y - .2, z - .27], .1, .75), mane, 'm'); }
  p.add(lock([0, 2.2, .42], [.02, 2.16, .6], [.03, 1.98, .67], .06, .8), mane, 'm');
  for (const [x, d, r] of [[0, 0, .12], [.06, .07, .09], [-.06, .05, .09]]) p.add(lock([x * .4, .98, -.64], [x, .98, -.96], [x * 1.8, .3 + d, -.98], r, .85), mane, 'm');
  // red and gold housings
  const cloth = (u, v) => { const a = (u - .5) * 3.5, t = v, y = 1.1 - t * .22, z = .0 - t * .5, r = .365 + .025 * Math.sin(u * 30) * Math.abs(u - .5), flare = Math.max(0, Math.abs(a) - 1.2) * .16; return [Math.sin(a) * (r + flare), y + Math.cos(a) * r * .84, z - Math.cos(a) * r * .5]; };
  p.add(sheet(cloth, 48, 10), cloak, 'm'); for (const v of [0, 1]) p.add(line(Array.from({ length: 24 }, (_, i) => cloth(i / 23, v)), .018), trim, 's'); for (const u of [0, 1]) p.add(line(Array.from({ length: 8 }, (_, i) => cloth(u, i / 7)), .018), trim, 's');
  p.add(sculpt([E(0, 1.35, -.3, .16, .06, .18, { rot: [-.35, 0, 0] }), K(-.11, 1.37, -.5, .11, 1.37, -.5, .05), K(0, 1.42, -.13, 0, 1.52, -.14, .038, .032)], { res: B, k: .05 }), C.walnut, 'k');
  tack(p, o.strap, trim); if (!o.skull) plume(p);
  const ring = (y, z, rx, rz, tilt) => Array.from({ length: 28 }, (_, i) => { const a = i / 28 * PI * 2; return [Math.sin(a) * rx, y + Math.cos(a) * rz * tilt, z + Math.cos(a) * rz]; }); p.add(line(ring(1.3, .16, .29, .29, -.35), .026, true, 60), cloak, 'm'); for (let i = 0; i < 5; i++) { const a = (i - 2) * .42; p.add(o.skull ? cone(.03, .11, 7) : sph(.036), o.skull ? C.bone : trim, o.skull ? 'k' : 's', [Math.sin(a) * .3, 1.19 - Math.abs(i - 2) * -.012, .16 + Math.cos(a) * .3]); }
  return p;
}
function tack(p, strap, metal) {
  const loop = (c, n, rx, ry) => { const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...n).normalize()); return Array.from({ length: 24 }, (_, i) => { const a = i / 24 * PI * 2, v = new THREE.Vector3(Math.cos(a) * rx, Math.sin(a) * ry, 0).applyQuaternion(q); return [c[0] + v.x, c[1] + v.y, c[2] + v.z]; }); };
  p.add(line(loop([0, 1.83, .775], [0, -.53, .85], .122, .125), .016, true, 48), strap, 'm').add(line(loop([0, 2.03, .42], [0, -.75, .55], .172, .2), .016, true, 48), strap, 'm');
  p.two(line([[.165, 2.03, .47], [.145, 1.9, .62], [.118, 1.8, .76]], .014), strap, 'm').two(tor(.034, .01), metal, 's', [.125, 1.77, .8], [0, PI / 2, 0]).two(sph(.026), metal, 's', [.17, 2.07, .44]);
  p.two(line([[.13, 1.76, .8], [.24, 1.6, .5], [.25, 1.42, .1], [.1, 1.36, -.12]], .012), strap, 'm');
}
function plume(p) { p.add(cyl(.03, .045, .08), C.gold, 's', [0, 2.23, .42]); for (const [x, z, h] of [[0, 0, .5], [.07, -.03, .42], [-.07, -.03, .42], [0, -.08, .4], [0, .06, .38]]) p.add(lock([x * .2, 2.25, .42], [x, 2.25 + h * .72, .4 + z], [x * 2, 2.22 + h * .8, .2 + z * 2], .085, .9), HAT.n, 'm'); }
/** A bone mask over the face, with fire behind it. */
function skull(p) {
  p.add(sculpt([K(0, 2.12, .56, 0, 1.83, 1.0, .1, .05), M2(E(.085, 2.07, .56, .07, .075, .075)), M2(K(.1, 1.97, .62, .05, 1.8, .97, .035, .03)), E(0, 1.79, 1.0, .075, .05, .05), M2(E(.152, 2.02, .575, .05, .05, .055, { sub: 1, k: .015 })), M2(E(.04, 1.85, 1.045, .02, .045, .03, { sub: 1, k: .012 }))], { res: .014, k: .04 }), C.bone, 'k');
  p.two(sph(.044), 0x080404, 'k', [.138, 2.02, .565]).two(sph(.029), new THREE.Color(5, 1.3, .1), 'g', [.162, 2.022, .585]); for (let i = 0; i < 6; i++) p.two(cone(.011, .06, 6), 0xf2ead0, 'k', [.03 + i * .011, 1.735, 1.02 - i * .045], [PI, 0, 0]); p.two(lock([.08, 2.2, .5], [.16, 2.36, .52], [.15, 2.5, .68], .05, 1), 0x2a211c, 'k');
}
const NAVY = { coat: 0xf0ece2, mane: 0x1a2444, hoof: 0x23201f, ear: 0xb98a80, cloak: 0xb5121f, trim: C.gold, strap: 0xb5121f }, PIRATE = { coat: 0x35303a, mane: HAT.n, hoof: 0x0d0c0c, ear: 0x5a2a20, cloak: 0x4a1216, trim: C.brass, strap: 0x6b4426, skull: 1 };
const T = {};
/** color 'w' pirates, 'b' Navy. Faces +z; the saddle is at SADDLE. */
export const SADDLE = [1.4, -.3];
export function steed(color) { return inst(T[color] ||= charger(color === 'w' ? PIRATE : NAVY).tpl()); }
