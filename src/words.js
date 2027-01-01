// The big words: real 3D letters cast in gold or red iron that fly in, land and fall apart, and the medals that spin over a piece. They hang in front of the camera, over the same words in the page.
import * as THREE from 'three';
import { V3, rand, clamp, lerp, ease } from './util.js';
import { GLYPHS } from './glyphs.js?v=1';
import { lit } from './title.js?v=2';
const PI = Math.PI, $ = id => document.getElementById(id), FAR = 7, SHAPES = {}, GEO = {}, EM = .74, back = k => 1 + 2.4 * (k - 1) ** 3 + 1.4 * (k - 1) ** 2, still = matchMedia('(prefers-reduced-motion: reduce)');
function shapes(ch) {
  if (SHAPES[ch]) return SHAPES[ch]; const p = new THREE.ShapePath();
  if (ch === '★') { const s = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i * PI / 5, r = i % 2 ? .19 : .45; s[i ? 'lineTo' : 'moveTo'](Math.sin(a) * r + .3, Math.cos(a) * r + .35); } return SHAPES[ch] = [s]; }
  if (ch === '✓') { const s = new THREE.Shape(); [[.02, .33], [.13, .45], [.25, .3], [.55, .7], [.66, .59], [.25, .05]].forEach((q, i) => s[i ? 'lineTo' : 'moveTo'](...q)); return SHAPES[ch] = [s]; }
  for (const [o, ...a] of GLYPHS[ch]?.[1] || []) o === 'M' ? p.moveTo(...a) : o === 'L' ? p.lineTo(...a) : o === 'Q' ? p.quadraticCurveTo(...a) : p.bezierCurveTo(...a); return SHAPES[ch] = p.toShapes();
}
/** A letter cast thick, with a bevelled edge, its own middle at the origin. */
function cast(ch, deep = .2) {
  const k = ch + deep; if (GEO[k]) return GEO[k]; const g = new THREE.ExtrudeGeometry(shapes(ch), { depth: deep, curveSegments: 5, bevelEnabled: true, bevelThickness: .045, bevelSize: .02, bevelSegments: 3 }); g.computeBoundingBox(); const b = g.boundingBox, c = b.getCenter(V3()); g.translate(-c.x, -c.y, -c.z); return GEO[k] = { g, x: c.x, y: c.y };
}
const wide = ch => ch === ' ' ? .2 : GLYPHS[ch]?.[0] ?? .6;
let MAT; const mats = () => MAT ||= { gold: lit(new THREE.MeshStandardMaterial({ color: 0xc98a1c, metalness: .25, roughness: .5, emissive: 0x4a2600, emissiveIntensity: .5 }), 'gold'), dark: lit(new THREE.MeshStandardMaterial({ color: 0x4a2208, metalness: .35, roughness: .5 }), 'dark'), blood: lit(new THREE.MeshStandardMaterial({ color: 0x3d0505, metalness: .3, roughness: .5 }), 'blood'), iron: lit(new THREE.MeshStandardMaterial({ color: 0xc4160f, metalness: .25, roughness: .45, emissive: 0x4a0300, emissiveIntensity: .7 }), 'iron'), bone: lit(new THREE.MeshStandardMaterial({ color: 0xb5a47c, metalness: .05, roughness: .6, emissive: 0x1c170d, emissiveIntensity: .6 }), 'bonew'), green: lit(new THREE.MeshStandardMaterial({ color: 0x2f9a45, metalness: .5, roughness: .35, emissive: 0x06300e }), 'green') };
const LOOK = { big: 'gold', got: 'gold', near: 'gold', miss: 'bone', bad: 'iron', blunder: 'iron', title: 'gold' }, LAST = { big: 2.3, got: 2.2, near: 2.5, miss: 2.7, bad: 2.4, blunder: 2.6, title: Infinity };
export class Words {
  constructor(game) { this.g = game; this.rig = new THREE.Group(); this.rig.visible = false; game.scene.add(this.rig); this.L = []; this.medals = []; this.v = V3(); this.bits = new THREE.InstancedMesh(new THREE.CylinderGeometry(.085, .085, .022, 18), mats().gold, 26); this.bits.frustumCulled = false; this.bits.visible = false; this.rig.add(this.bits); this.o = new THREE.Object3D(); }
  /** el: the heading on the page that the letters stand in for. */
  say(kind, text, el) {
    this.clear(); if (this.g.board2d && !$('board2d-wrap').hidden) return; this.kind = kind; this.t = 0; this.el = el; el.classList.add('cast'); const A = mats(), M = [A[LOOK[kind]], LOOK[kind] === 'iron' ? A.blood : A.dark], total = [...text].reduce((a, c) => a + wide(c), 0), pool = kind === 'big' ? 26 : kind === 'got' ? 14 : 0; let x = -total / 2, i = 0; this.total = total;
    for (const ch of text) { if (ch !== ' ') { const c = cast(ch); if (c.g.attributes.position.count) { const m = new THREE.Mesh(c.g, M), s = rand(-1, 1); this.rig.add(m); this.L.push({ m, x: x + c.x, y: c.y - .33, i, s, r: V3(rand(-4, 4), rand(-4, 4), rand(-5, 5)), v: V3(rand(-1.1, 1.1), rand(.4, 1.6), rand(.2, 1.4)) }); i++; } } x += wide(ch); }
    this.coins = Array.from({ length: pool }, () => ({ p: V3(rand(-total / 2, total / 2), 0, -.1), v: V3(rand(-1.8, 1.8), rand(1.6, 4.2), rand(-.6, 1.5)), r: V3(rand(9), rand(9), rand(9)) })); this.bits.count = pool; this.bits.visible = false; this.rig.visible = true; this.tick(0);
  }
  clear() { for (const l of this.L) this.rig.remove(l.m); this.L = []; this.rig.visible = false; this.el?.classList.remove('cast'); this.el = null; this.kind = ''; }
  /** A struck medal that spins up over a piece, hangs there and drops away. */
  medal(at, glyph, kind) {
    const M = mats(), g = new THREE.Group(), face = kind === 'near' ? M.green : kind === 'bad' || kind === 'blunder' ? M.blood : M.dark, ink = face === M.dark ? M.gold : M.bone, rim = GEO.rim ||= new THREE.TorusGeometry(.5, .065, 10, 40), disc = GEO.disc ||= new THREE.CylinderGeometry(.49, .49, .1, 40).rotateX(PI / 2); g.add(new THREE.Mesh(disc, face), new THREE.Mesh(rim, M.gold));
    for (const s of [1, -1]) { const w = glyph.length > 1 ? .24 : 0; [...glyph].forEach((ch, i) => { const c = cast(ch, .05), m = new THREE.Mesh(c.g, ink); m.scale.setScalar(glyph.length > 1 ? .78 : .86); m.position.set((i * 2 - glyph.length + 1) * w * .5 * s * (glyph.length > 1 ? 1 : 0), 0, s * .075); m.rotation.y = s < 0 ? PI : 0; g.add(m); }); } this.g.scene.add(g); this.medals.push({ g, p: at.clone(), t: 0 });
  }
  tick(dt) {
    const C = this.g.camera;
    for (const m of this.medals) { const t = m.t += dt, k = clamp(t / .4), o = clamp((t - 1.75) / .35), s = .92 * Math.max(.001, back(k)) * (1 - ease.in(o)); m.g.position.set(m.p.x + .5, 2.15 + .75 * ease.out(clamp(t / 1.1)) + .05 * Math.sin(t * 5) - o * .5, m.p.z); m.g.quaternion.copy(C.quaternion); m.g.rotateY(still.matches ? 0 : (1 - ease.out(clamp(t / 1.05))) * PI * 5 + .35 * Math.sin(t * 2.6) + o * 4); m.g.scale.setScalar(Math.max(.001, s)); if (t > 2.1) { this.g.scene.remove(m.g); m.done = true; } } if (this.medals.some(m => m.done)) this.medals = this.medals.filter(m => !m.done);
    if (!this.kind) return; const t = this.t += dt, end = LAST[this.kind], e = this.el; if (t > end || (this.kind === 'title' && $('over').hidden)) return this.clear();
    // Hang exactly where the heading is on the page.
    let x, y, h, w; if (e.parentElement.id === 'props') { x = innerWidth / 2; y = e.parentElement.offsetTop + e.offsetTop + e.offsetHeight / 2; h = e.offsetHeight * 1.45; } else { const r = e.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; h = parseFloat(getComputedStyle(e).fontSize) * 1.15; } const px = 2 * FAR * Math.tan(C.fov * PI / 360) / innerHeight, k = Math.min(h / EM, innerWidth * .9 / this.total) * px;
    C.updateMatrixWorld(); this.rig.position.copy(this.v.set((x - innerWidth / 2) * px, (innerHeight / 2 - y) * px, -FAR).applyMatrix4(C.matrixWorld)); this.rig.quaternion.copy(C.quaternion); this.rig.scale.setScalar(k); const out = end - t, calm = still.matches;
    for (const l of this.L) {
      const m = l.m, d = l.i * .045, a = clamp((t - d) / .5), R = m.rotation, P = m.position; P.set(l.x, l.y, 0); R.set(0, 0, 0); let s = 1;
      if (calm) s = clamp(t / .2) * clamp(out / .2);
      else if (this.kind === 'blunder') { // comes down as one slab, cracks, and the letters drop out of it
        const b = clamp(t / .2), q = Math.max(0, t - .2), sh = Math.exp(-q * 7) * .09; P.z = (1 - ease.in(b)) * 5; P.x += Math.sin(t * 90 + l.i) * sh; P.y += Math.cos(t * 77 + l.i * 2) * sh; R.z = l.s * .09 * clamp(q * 6); R.y = l.s * .25 * clamp(q * 5); s = .3 + .7 * b; const f = t - 1.5 - Math.abs(l.s) * .35; if (f > 0) { P.x += l.v.x * f * .6; P.y += l.v.y * f - 5.5 * f * f; P.z += l.v.z * f; R.x = l.r.x * f; R.y += l.r.y * f; R.z += l.r.z * f; }
      } else if (this.kind === 'bad') { // each one thuds down crooked; then they hang from a nail and swing
        const q = Math.max(0, t - d - .28); P.y += (1 - ease.in(clamp((t - d) / .28))) * 2.4; s = t < d ? 0 : 1; R.z = (.16 + .2 * Math.abs(l.s)) * Math.sign(l.s) * Math.sin(Math.min(q, 1.4) * 9) * Math.exp(-q * 2.1) + l.s * .12 * clamp(q * 5); R.x = .35 * Math.sin(q * 8) * Math.exp(-q * 3); P.y -= ease.in(clamp(1 - out / .45)) * 3; R.z += l.s * 2 * ease.in(clamp(1 - out / .45));
      } else if (this.kind === 'miss') { s = back(a); R.y = (1 - ease.out(a)) * -1.5 + .2 * Math.sin(t * 2.4 - l.i * .4); R.x = -1.5 * ease.in(clamp(1 - out / .4)); s *= 1 - ease.in(clamp(1 - out / .4)) * .98;
      } else { // gold: tumble in, land with a bounce, and let the shine run along
        const u = ease.out(a), e0 = back(a); if (this.kind === 'got') { P.y += (1 - e0) * -1.6; R.y = (1 - u) * -PI * 2; } else if (this.kind === 'near') { P.x += (1 - u) * -2.5; R.y = (1 - u) * -PI * 1.5; } else { P.z = (1 - u) * 6; P.y += (1 - e0) * 2.2; R.x = (1 - u) * -PI * 2; R.z = (1 - u) * l.s * 2; }
        s = Math.max(.001, lerp(.1, 1, e0)) * (t < d ? 0 : 1); const wv = Math.exp(-(((t - .75) * 7 - l.i * .55) ** 2) * .5), tt = this.kind === 'title' ? t : 0; P.y += wv * .16 + (tt ? .05 * Math.sin(t * 2.2 - l.i * .45) : 0); R.y += wv * .6 + .22 * Math.sin(t * 2.3 - l.i * .33); R.x += .1 * Math.sin(t * 1.7 - l.i * .2); const o = ease.in(clamp(1 - (out - (this.L.length - l.i) * .012) / .38)); P.y += o * 1.1; R.y += o * 5; s *= 1 - o;
      }
      m.scale.setScalar(Math.max(.001, s)); m.visible = s > .002;
    }
    const n = this.coins.length, b = t - .45; this.bits.visible = !calm && n > 0 && b > 0 && b < 1.5; if (this.bits.visible) { const o = this.o; this.coins.forEach((c, i) => { o.position.copy(c.p).addScaledVector(c.v, b); o.position.y -= 4.2 * b * b; o.rotation.set(c.r.x + b * 9, c.r.y + b * 7, c.r.z); o.scale.setScalar(clamp(b * 8) * clamp((1.5 - b) * 4)); o.updateMatrix(); this.bits.setMatrixAt(i, o.matrix); }); this.bits.instanceMatrix.needsUpdate = true; }
  }
}
