// Rope that looks like rope: three strands laid together, hairy, tarred in the grooves.
import * as THREE from 'three';
const TAU = Math.PI * 2; let T;
/** One tile: across is once round the rope, along is one full turn of the lay. */
function tiles() {
  if (T) return T; const N = 256, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return c; }, a = mk(), b = mk(), ga = a.getContext('2d'), gb = b.getContext('2d'), A = ga.createImageData(N, N), B = gb.createImageData(N, N);
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { // x along the rope, y round it
    const s = ((x + y) / N * 3) % 1, d = Math.abs(s - .5) * 2, hump = Math.sqrt(Math.max(0, 1 - d * d)), yarn = .5 + .5 * Math.sin(TAU * ((x - y * .32) / N * 3 * 6)), fuzz = Math.random(), i = (y * N + x) * 4, l = (.3 + .7 * hump) * (.84 + .16 * yarn) * (.9 + .16 * fuzz), h = 255 * Math.min(1, hump * .86 + yarn * .1 * hump + fuzz * .05);
    A.data.set([255 * Math.min(1, l * 1.04), 255 * Math.min(1, l * (.9 + .1 * hump)), 255 * Math.min(1, l * (.74 + .2 * hump)), 255], i); B.data.set([h, h, h, 255], i); }
  ga.putImageData(A, 0, 0); gb.putImageData(B, 0, 0); const tex = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; return t; }; return T = [tex(a, true), tex(b, false)];
}
export function ropeMat(color = 0xb89a62) { const [map, bumpMap] = tiles(), m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(1.22), map, bumpMap, bumpScale: 2.6, roughness: .94 }); m.userData.rope = true; return m; }
/** Lay the texture along a tube, a ring or a pole at the right scale, whatever its length. */
export function laid(g) {
  if (g.userData.laid) return g; const p = g.parameters || {}, uv = g.attributes.uv, pole = g.type === 'CylinderGeometry', r = pole ? Math.max(p.radiusTop, p.radiusBottom) : g.type === 'TorusGeometry' ? p.tube : p.radius, L = pole ? p.height : g.type === 'TorusGeometry' ? p.radius * p.arc : p.path ? p.path.getLength() : 1; if (!uv || !r) return g;
  const n = Math.max(1, Math.round(L / (r * 5.4))); for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); pole ? uv.setXY(i, v * n, u) : uv.setXY(i, u * n, v); } uv.needsUpdate = true; g.userData.laid = true; return g;
}
/** A ring of rope with the strands modelled, for ropes that are part of a figure and cannot carry a texture. */
export function coil(R, r, arc = TAU) {
  const g = new THREE.TorusGeometry(R, r, 12, Math.min(150, Math.max(36, Math.round(R * arc / r * 3.2))), arc), p = g.attributes.position, uv = g.attributes.uv, n = Math.max(2, Math.round(R * arc / (r * 5.4))); for (let i = 0; i < p.count; i++) { const u = uv.getX(i) * arc, s = ((uv.getX(i) * n + uv.getY(i)) * 3) % 1, k = .74 + .34 * Math.sqrt(Math.max(0, 1 - (Math.abs(s - .5) * 2) ** 2)), cx = Math.cos(u) * R, cy = Math.sin(u) * R; p.setXYZ(i, cx + (p.getX(i) - cx) * k, cy + (p.getY(i) - cy) * k, p.getZ(i) * k); } g.computeVertexNormals(); return g;
}
