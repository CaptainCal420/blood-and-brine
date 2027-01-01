// Lip sync. Every head gets a jaw that drops and lips that round, as two morph targets, and each voice clip is read for how far open and how round the mouth is at every moment.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { clamp } from './util.js';
const st = (a, b, x) => { const k = clamp((x - a) / (b - a)); return k * k * (3 - 2 * k); }, SEAM = .139, DROP = .03, WIDE = .0285, front = x => .1795 - 12 * x * x;
/** How far a point of the head moves: first with the jaw open, then with the lips rounded. Head space, neck at the origin. */
function move(x, y, z) {
  const near = st(.1, .133, y), w = (1 - st(.1355, SEAM, y)) * st(.03, .1, z) * (1 - near + near * Math.sqrt(Math.max(0, 1 - (x / .037) ** 2))), r = Math.exp(-((x / .034) ** 2) - ((y - SEAM) / .02) ** 2) * st(.13, .155, z);
  return [0, -DROP * w, -.007 * w, -x * .42 * r, 0, .009 * r];
}
/** A strip hanging from the lip line: flat when the mouth is shut, n.b. its own two targets. rows: depth 0 to 1 */
function strip(x0, x1, depth, dz, color) {
  const g = new THREE.PlaneGeometry(1, 1, 12, 4), P = g.attributes.position, n = P.count, a = new Float32Array(n * 3), b = new Float32Array(n * 3), c = new Float32Array(n * 3), N = g.attributes.normal, k = new THREE.Color(color);
  for (let i = 0; i < n; i++) { const x = x0 + (P.getX(i) + .5) * (x1 - x0), v = .5 - P.getY(i), z = front(x) + dz; P.setXYZ(i, x, SEAM - .0006, z); a[i * 3 + 1] = -v * depth(x); a[i * 3 + 2] = -v * .005; b[i * 3] = -x * .42; b[i * 3 + 2] = .009; N.setXYZ(i, x * 12, 0, 1); c.set([k.r, k.g, k.b], i * 3); }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.morphAttributes.position = [new THREE.BufferAttribute(a, 3), new THREE.BufferAttribute(b, 3)]; g.morphTargetsRelative = true; return g;
}
/** Give a finished head (see Part.tpl) its two mouth targets, the dark inside and some teeth. teeth: 'full', 'two' or 'gap' */
export function addMouth(t, teeth = 'full') {
  for (const k in t) { const g = t[k] = t[k].clone(), P = g.attributes.position, a = new Float32Array(P.count * 3), b = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const m = move(P.getX(i), P.getY(i), P.getZ(i)); a.set(m.slice(0, 3), i * 3); b.set(m.slice(3), i * 3); } g.morphAttributes.position = [new THREE.BufferAttribute(a, 3), new THREE.BufferAttribute(b, 3)]; g.morphTargetsRelative = true; }
  const arc = x => (DROP + .001) * Math.sqrt(Math.max(0, 1 - (x / WIDE) ** 2)), up = x => Math.min(.0085, arc(x)), L = [strip(-WIDE, WIDE, arc, 0, 0x1c0406)];
  for (const [p, q] of teeth === 'two' ? [[-.0135, -.0065], [.004, .0115]] : teeth === 'gap' ? [[-.021, -.0035], [.0035, .021]] : [[-.022, .022]]) L.push(strip(p, q, up, .0012, 0xe9dfc4));
  L.push(strip(-.014, .014, x => Math.min(arc(x), .03) * .96, .0004, 0x8c2f34)); const g = L.at(-1), D = g.morphAttributes.position[0], P = g.attributes.position; for (let i = 0; i < D.count; i++) { const v = Math.floor(i / 13) / 4, x = P.getX(i); D.setY(i, -arc(x) * (.62 + .36 * v)); } // the tongue lies at the bottom
  t.k = mergeGeometries([t.k, ...L.map(g => { for (const n of Object.keys(t.k.attributes)) if (!g.attributes[n]) throw Error('mouth lacks ' + n); return g; })]); t.k.morphTargetsRelative = true; return t;
}
const seen = new WeakMap(), HZ = 60;
/** Reads a clip: [open, round] sixty times a second. */
export function read(buf) {
  let R = seen.get(buf); if (R) return R; const d = buf.getChannelData(0), n = Math.max(1, Math.ceil(buf.duration * HZ)), w = buf.sampleRate / HZ, E = new Float32Array(n), F = new Float32Array(n);
  for (let i = 0; i < n; i++) { let e = 0, f = 0; const a = Math.floor(i * w), z = Math.min(d.length - 1, Math.floor(a + w * 1.4)); for (let j = a; j < z; j += 2) { const s = d[j], q = d[j + 1] - s; e += s * s; f += q * q; } const c = Math.max(1, (z - a) / 2); E[i] = Math.sqrt(e / c); F[i] = Math.sqrt(f / (e + 1e-9)) * buf.sampleRate / 6283; } // F: roughly the pitch of the sound in kHz; hisses are high, oohs are low
  const top = [...E].sort((a, b) => a - b)[Math.floor(n * .93)] || 1; R = new Float32Array(n * 2); let o = 0, r = 0;
  for (let i = 0; i < n; i++) { const l = E[i] / top, hiss = st(2.6, 4.6, F[i]), to = clamp(st(.08, .95, l) * 1.05) * (1 - .78 * hiss), rd = l > .1 ? (1 - st(.55, 1.15, F[i])) : 0; o += (to - o) * (to > o ? .62 : .42); r += (rd - r) * .35; R[i * 2] = o; R[i * 2 + 1] = r; }
  seen.set(buf, R); return R;
}
export class Lips {
  constructor(ctx) { this.ctx = ctx; this.on = new Map(); }
  /** This piece says this clip, starting now. */
  speak(P, buf) { if (!P || !buf) return; const was = this.on.get(P); this.on.set(P, { R: read(buf), t0: this.ctx().currentTime, was }); P.spoke = (P.spoke || 0) + 1; }
  stop(P) { for (const q of P ? [P] : [...this.on.keys()]) { q.mouth(0, 0); this.on.delete(q); } }
  tick() {
    for (const [P, s] of this.on) { const i = Math.floor((this.ctx().currentTime - s.t0 + .03) * HZ); if (i * 2 >= s.R.length || P.gone.has('head')) { P.mouth(0, 0); this.on.delete(P); continue; } const o = s.R[i * 2] || 0; P.mouth(o, s.R[i * 2 + 1] || 0); if (!P.busy) { P.j.head.rotation.x += .035 * o; P.j.head.rotation.z += .02 * Math.sin(i * .09); } }
  }
}
