// What the pawns get up to while nobody is looking: the deckhands slack off, the marines keep up appearances. One of each crew at a time.
import * as THREE from 'three';
import { V3, rand, clamp } from './util.js';
import { Part, inst, C } from './models.js';
const PI = Math.PI, st = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, hold = (a, b, c, d, x) => st(a, b, x) * (1 - st(c, d, x)), DOWN = V3(0, -1, 0), UP = V3(0, 1, 0), lathe = (p, n = 18) => new THREE.LatheGeometry(p.map(q => new THREE.Vector2(...q)), n);
const MAKE = {
  rum: () => new Part().add(lathe([[0, -.13], [.07, -.13], [.078, -.1], [.078, .05], [.05, .1], [.026, .13], [.024, .22], [.034, .225], [.034, .25], [0, .25]]), 0x2f6b2a, 's').add(new THREE.CylinderGeometry(.08, .08, .09, 18, 1, true), 0xe8d6a8, 'm', [0, -.03, 0]),
  watch: () => new Part().add(new THREE.CylinderGeometry(.07, .07, .022, 24), C.gold, 's', [0, .03, .03], [1.1, 0, 0]).add(new THREE.CylinderGeometry(.056, .056, .026, 24), 0xfbf6e6, 'm', [0, .032, .033], [1.1, 0, 0]),
  hanky: () => new Part().add(new THREE.SphereGeometry(.07, 12, 8), 0xffffff, 'm', [0, .02, .03], [0, 0, .3], [1, .5, .9]).add(new THREE.ConeGeometry(.075, .15, 7), 0xf4f4f4, 'm', [0, -.07, .03])
}, TPL = {};
/** k: 0 to 1 through the act. a.hand(side, x, y, z, weight, elbow): R is the figure's right; a.head(nod, turn, tilt). Space is the chest's: shoulders y .52, nose y .88 z .2, hips y 0. */
export const ACTS = {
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
  constructor(P, name, t, yaw) { this.P = P; this.J = P.j; this.name = name; this.def = ACTS[P.color][name]; this.t0 = t; this.yaw = yaw; this.at = { R: V3(), L: V3() }; if (this.def.prop) { this.prop = inst(TPL[this.def.prop] ||= MAKE[this.def.prop]().tpl()); this.prop.visible = false; P.j.upper.add(this.prop); } }
  /** Draw the act k of the way through, on top of the resting pose. False once it is over. */
  draw(t) {
    const P = this.P, J = this.J, k = (t - this.t0) / this.def.s; if (k >= 1 || k < 0) return false; P.apply(); J.head.rotation.x = J.head.rotation.y = 0;
    let d = this.yaw - P.root.rotation.y; d = Math.atan2(Math.sin(d), Math.cos(d)); const face = Math.sign(d) * Math.max(0, Math.abs(d) - .3) * this.def.turn, g = hold(0, .1, .9, 1, k), step = Math.sin(g * PI) * clamp(Math.abs(face)); J.body.rotation.y = face * g; J.body.position.y += Math.abs(Math.sin(g * PI * 2)) * .03 * step; J.thR.rotation.x += .3 * Math.sin(g * PI * 2) * step; J.thL.rotation.x -= .3 * Math.sin(g * PI * 2) * step;
    this.def.f(k, this); return true;
  }
  head(nod, turn, tilt) { const r = this.J.head.rotation; r.x += nod; r.y += turn; r.z += tilt; }
  legs(wide, bend) { const J = this.J; J.thR.rotation.z -= wide; J.thL.rotation.z += wide; J.thR.rotation.x -= bend * .5; J.thL.rotation.x -= bend * .5; J.shR.rotation.x += bend; J.shL.rotation.x += bend; }
  /** Two-bone reach: the hand goes w of the way to a point on or near the body. */
  hand(s, x, y, z, w, pole) {
    if (w <= 0) return; const A = this.J['arm' + s], F = this.J['fore' + s], a = .3, b = .34, d = V3(x, y, z).sub(A.position), L = clamp(d.length(), .12, a + b - .005); d.normalize(); const pp = V3(...pole); pp.addScaledVector(d, -pp.dot(d)).normalize(); const ca = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), E = d.clone().multiplyScalar(a * ca).addScaledVector(pp, a * Math.sqrt(1 - ca * ca)), f = d.multiplyScalar(L).sub(E).normalize();
    q0.setFromUnitVectors(DOWN, E.normalize()); q1.copy(q0).invert().multiply(new THREE.Quaternion().setFromUnitVectors(DOWN, f)); A.quaternion.slerp(q0, clamp(w)); F.quaternion.slerp(q1, clamp(w));
  }
  /** Keep the prop in a hand, its top pointing along dir. */
  hold(s, dir, w) { const A = this.J['arm' + s], F = this.J['fore' + s], p = this.prop; p.visible = w > .15; p.scale.setScalar(clamp(w * 1.6, .01, 1)); p.position.set(0, -.34, .02).applyQuaternion(F.quaternion).add(V3(0, -.3, 0)).applyQuaternion(A.quaternion).add(A.position); p.quaternion.setFromUnitVectors(UP, dir.clone().normalize()); }
  end() { if (this.prop) this.prop.removeFromParent(); this.P.apply(); }
}
export class Antics {
  constructor() { this.on = { w: null, b: null }; this.next = { w: 3, b: 6 }; this.bag = { w: [], b: [] }; this.last = {}; }
  ready(p) { return p.type === 'p' && !p.dead && !p.busy && p.stowed && p.rig.visible; }
  start(p, name, t, yaw) { this.on[p.color]?.end(); return this.on[p.color] = new Act(p, name, t, yaw); }
  /** Every frame, after the pieces breathe. quiet: a kill-cam or an ending is playing. */
  tick(t, pieces, cam, quiet, keep) {
    for (const c of ['w', 'b']) {
      const a = this.on[c]; if (a) { if (quiet || a.P === keep || !this.ready(a.P) || !pieces.includes(a.P) || !a.draw(t)) { a.end(); this.on[c] = null; this.next[c] = t + rand(3, 8); } continue; }
      if (quiet || t < this.next[c]) continue; const L = pieces.filter(p => p.color === c && p !== keep && this.ready(p)), M = L.length > 1 ? L.filter(p => p !== this.last[c]) : L, p = M[Math.floor(Math.random() * M.length)]; if (!p) { this.next[c] = t + 4; continue; }
      if (!this.bag[c].length) this.bag[c] = Object.keys(ACTS[c]).sort(() => Math.random() - .5); this.last[c] = p; this.start(p, this.bag[c].pop(), t, Math.atan2(cam.x - p.pos.x, cam.z - p.pos.z));
    }
  }
}
