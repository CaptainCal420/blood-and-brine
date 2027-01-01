import * as THREE from 'three';
export const TILE = 2, HALF = 8, RIM = 9.2, WATER_Y = -2.1, GRAV = -15;
export const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const rand = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
export const pick = a => a[Math.floor(Math.random() * a.length)];
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  lin: t => t, io: t => t * t * (3 - 2 * t), in: t => t * t, in3: t => t * t * t,
  out: t => 1 - (1 - t) * (1 - t), out3: t => 1 - Math.pow(1 - t, 3),
  back: t => { const c = 1.7; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
};
export const sqToPos = sq => V3((sq.charCodeAt(0) - 97 - 3.5) * TILE, 0, (3.5 - (+sq[1] - 1)) * TILE);
export const posToSq = p => {
  const f = Math.floor(p.x / TILE + 4), r = 7 - Math.floor(p.z / TILE + 4);
  return f < 0 || f > 7 || r < 0 || r > 7 ? null : String.fromCharCode(97 + f) + (r + 1);
};
export const onBoard = (x, z, m = RIM) => Math.abs(x) < m && Math.abs(z) < m;
/** Closest overboard point to p, `out` units past the rim. */
export function overboard(p, out = 2.6) {
  const dx = RIM - Math.abs(p.x), dz = RIM - Math.abs(p.z), q = p.clone(); q.y = WATER_Y;
  if (dx < dz) { q.x = (Math.sign(p.x) || 1) * (RIM + out); q.z += rand(-1, 1); }
  else { q.z = (Math.sign(p.z) || 1) * (RIM + out); q.x += rand(-1, 1); }
  return q;
}
/** Launch velocity that lands from a to b after T seconds. */
export const ballistic = (a, b, T) => V3((b.x - a.x) / T, (b.y - a.y) / T - .5 * GRAV * T, (b.z - a.z) / T);
export function canvas(w, h = w) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
export function canvasTex(c, srgb = true) {
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function noiseTex(size = 256, scale = 1) {
  const [c, g] = canvas(size); const im = g.createImageData(size, size);
  const grid = n => { const a = Float32Array.from({ length: n * n }, Math.random); return (x, y) => {
    const X = x * n / size, Y = y * n / size, x0 = X | 0, y0 = Y | 0, fx = ease.io(X - x0), fy = ease.io(Y - y0);
    const s = (i, j) => a[((j + n) % n) * n + (i + n) % n];
    return lerp(lerp(s(x0, y0), s(x0 + 1, y0), fx), lerp(s(x0, y0 + 1), s(x0 + 1, y0 + 1), fx), fy); }; };
  const o = [grid(8 * scale), grid(24 * scale), grid(64 * scale)];
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const v = (o[0](x, y) * .5 + o[1](x, y) * .3 + o[2](x, y) * .2) * 255, i = (y * size + x) * 4;
    im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
  }
  g.putImageData(im, 0, 0); const t = canvasTex(c, false); t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
/** Loft elliptical sections [{z,rx,ry,y}] into a closed tube along z. */
export function loft(sec, radial = 14) {
  const pos = [], uv = [], idx = []; if (sec[0].z > sec.at(-1).z) sec = [...sec].reverse(); // back to front, or the skin faces inwards
  sec = [{ ...sec[0], rx: 0, ry: 0 }, ...sec, { ...sec.at(-1), rx: 0, ry: 0 }]; // closed ends
  sec.forEach((s, i) => { for (let j = 0; j <= radial; j++) {
    const a = j / radial * Math.PI * 2;
    pos.push(Math.cos(a) * s.rx, (s.y || 0) + Math.sin(a) * s.ry, s.z); uv.push(j / radial, i / (sec.length - 1)); } });
  const w = radial + 1;
  for (let i = 0; i < sec.length - 1; i++) for (let j = 0; j < radial; j++) {
    const a = i * w + j, b = a + w; idx.push(a, a + 1, b, a + 1, b + 1, b); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
