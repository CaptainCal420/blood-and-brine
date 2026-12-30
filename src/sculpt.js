// Organic modelling: blobs melted together as distance fields, then skinned into one smooth mesh.
import * as THREE from 'three';
import { clamp, lerp } from './util.js';
const PI = Math.PI;
/** Ellipsoid. o: { sub, k, mir, rot } */
export const E = (x, y, z, rx, ry, rz, o = {}) => ({ t: 0, c: [x, y, z], r: [rx, ry, rz], q: o.rot && new THREE.Matrix3().setFromMatrix4(new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(...o.rot)).transpose()).elements, ...o });
/** Tapered capsule from a to b. */
export const K = (ax, ay, az, bx, by, bz, ra, rb = ra, o = {}) => ({ t: 1, a: [ax, ay, az], d: [bx - ax, by - ay, bz - az], b: [bx, by, bz], ra, rb, l: 1 / ((bx - ax) ** 2 + (by - ay) ** 2 + (bz - az) ** 2 || 1), ...o });
/** Same shape on both sides of the body. */
export const M2 = p => ({ ...p, mir: 1 });
function dist(p, x, y, z) {
  if (p.mir) x = Math.abs(x);
  if (p.t) { x -= p.a[0]; y -= p.a[1]; z -= p.a[2]; const h = clamp((x * p.d[0] + y * p.d[1] + z * p.d[2]) * p.l); return Math.hypot(x - p.d[0] * h, y - p.d[1] * h, z - p.d[2] * h) - lerp(p.ra, p.rb, h); }
  x -= p.c[0]; y -= p.c[1]; z -= p.c[2]; if (p.q) { const m = p.q, X = m[0] * x + m[3] * y + m[6] * z, Y = m[1] * x + m[4] * y + m[7] * z; z = m[2] * x + m[5] * y + m[8] * z; x = X; y = Y; }
  const [a, b, c] = p.r, k0 = Math.hypot(x / a, y / b, z / c), k1 = Math.hypot(x / a / a, y / b / b, z / c / c); return k1 < 1e-6 ? -Math.min(a, b, c) : k0 * (k0 - 1) / k1;
}
const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
/** Soft cloth creases. */
export const folds = (amp = .006, f = 26, seed = 0) => (x, y, z) => { const a = Math.sin(y * f + Math.sin(x * 11 + seed) * 1.9 + Math.sin(z * 13 + seed * 2) * 1.6); return amp * a * (.55 + .45 * Math.sin(x * 7 - z * 9 + y * 5 + seed)); };
/** o: { res, k (blend radius), warp(x,y,z), ymin, ymax, tint(x,y,z)->[r,g,b] } */
export function sculpt(prims, o = {}) {
  const res = o.res < .0102 ? o.res * 1.12 : (o.res || .016) * 1.32, { k = .035, warp, mask, ymin = -9, ymax = 9, tint, ao = 1 } = o, add = prims.filter(p => !p.sub), sub = prims.filter(p => p.sub);
  const f = (x, y, z) => { let d = 9; for (const p of add) d = smin(d, dist(p, x, y, z), p.k || k); for (const p of sub) d = -smin(-d, dist(p, x, y, z), p.k || k); if (warp) d += warp(x, y, z); if (mask) d = Math.max(d, mask(x, y, z)); if (y < ymin + .1) d = Math.max(d, ymin - y); if (y > ymax - .1) d = Math.max(d, y - ymax); return d; };
  const lo = [9, 9, 9], hi = [-9, -9, -9], put = (x, y, z, r) => { [x, y, z].forEach((v, i) => { lo[i] = Math.min(lo[i], v - r); hi[i] = Math.max(hi[i], v + r); }); };
  for (const p of add) for (const s of p.mir ? [1, -1] : [1]) if (p.t) { put(s * p.a[0], p.a[1], p.a[2], p.ra); put(s * p.b[0], p.b[1], p.b[2], p.rb); } else { const m = Math.max(...p.r), r = p.q ? [m, m, m] : p.r; put(s * p.c[0] + r[0], p.c[1] + r[1], p.c[2] + r[2], 0); put(s * p.c[0] - r[0], p.c[1] - r[1], p.c[2] - r[2], 0); }
  lo[1] = Math.max(lo[1], ymin); hi[1] = Math.min(hi[1], ymax); const pad = res * 2.5 + k * .25; for (let i = 0; i < 3; i++) { lo[i] -= pad; hi[i] += pad; }
  const N = lo.map((v, i) => Math.ceil((hi[i] - v) / res) + 1), [X, Y, Z] = N, at = (i, j, l) => i + X * (j + Y * l), F = new Float32Array(X * Y * Z); // Only blocks near the surface need every sample.
  const B = 4, far = res * B * .87 * 1.7 + .012; for (let l = 0; l < Z; l += B) for (let j = 0; j < Y; j += B) for (let i = 0; i < X; i += B) { const h = (B - 1) / 2 * res, c = f(lo[0] + i * res + h, lo[1] + j * res + h, lo[2] + l * res + h), full = Math.abs(c) < far, L = Math.min(Z, l + B), J = Math.min(Y, j + B), I = Math.min(X, i + B); for (let n = l; n < L; n++) for (let m = j; m < J; m++) for (let k = i; k < I; k++) F[at(k, m, n)] = full ? f(lo[0] + k * res, lo[1] + m * res, lo[2] + n * res) : c; }
  const id = new Int32Array(F.length).fill(-1), pos = [], ED = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], v = new Float32Array(8);
  for (let l = 0; l < Z - 1; l++) for (let j = 0; j < Y - 1; j++) for (let i = 0; i < X - 1; i++) {
    let n = 0; for (let c = 0; c < 8; c++) { v[c] = F[at(i + (c & 1), j + (c >> 1 & 1), l + (c >> 2))]; if (v[c] < 0) n++; } if (!n || n === 8) continue; let x = 0, y = 0, z = 0, m = 0;
    for (const [a, b] of ED) if (v[a] < 0 !== v[b] < 0) { const t = v[a] / (v[a] - v[b]); x += lerp(a & 1, b & 1, t); y += lerp(a >> 1 & 1, b >> 1 & 1, t); z += lerp(a >> 2, b >> 2, t); m++; } id[at(i, j, l)] = pos.length / 3; pos.push(lo[0] + (i + x / m) * res, lo[1] + (j + y / m) * res, lo[2] + (l + z / m) * res);
  }
  const cnt = pos.length / 3, nor = new Float32Array(cnt * 3), uv = new Float32Array(cnt * 2), tn = new Float32Array(cnt * 3), e = res * .6;
  for (let i = 0; i < cnt; i++) {
    let [x, y, z] = [pos[i * 3], pos[i * 3 + 1], pos[i * 3 + 2]], a, b, c, L; const G = () => { a = f(x + e, y, z) - f(x - e, y, z); b = f(x, y + e, z) - f(x, y - e, z); c = f(x, y, z + e) - f(x, y, z - e); L = Math.hypot(a, b, c) || 1; a /= L; b /= L; c /= L; }; G(); const d = clamp(f(x, y, z), -res * .6, res * .6); x -= a * d; y -= b * d; z -= c * d;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; nor.set([a, b, c], i * 3); uv.set([(x + z * .7) * 2.2, y * 2.2], i * 2); const h = .05, s = ao ? lerp(.5, 1, clamp(f(x + a * h, y + b * h, z + c * h) / h * 1.05)) : 1, t = tint ? tint(x, y, z) : [1, 1, 1]; tn.set([s * t[0], s * t[1], s * t[2]], i * 3);
  }
  const idx = [], quad = (a, b, c, d, flip) => { if (a < 0 || b < 0 || c < 0 || d < 0) return; flip ? idx.push(a, c, b, a, d, c) : idx.push(a, b, c, a, c, d); };
  for (let l = 1; l < Z - 1; l++) for (let j = 1; j < Y - 1; j++) for (let i = 1; i < X - 1; i++) { const s = F[at(i, j, l)] < 0;
    if (s !== F[at(i + 1, j, l)] < 0) quad(id[at(i, j - 1, l - 1)], id[at(i, j, l - 1)], id[at(i, j, l)], id[at(i, j - 1, l)], !s);
    if (s !== F[at(i, j + 1, l)] < 0) quad(id[at(i - 1, j, l - 1)], id[at(i - 1, j, l)], id[at(i, j, l)], id[at(i, j, l - 1)], !s);
    if (s !== F[at(i, j, l + 1)] < 0) quad(id[at(i - 1, j - 1, l)], id[at(i, j - 1, l)], id[at(i, j, l)], id[at(i - 1, j, l)], !s); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setAttribute('tint', new THREE.BufferAttribute(tn, 3)); g.setIndex(idx); return g;
}
/** Parametric cloth sheet: fn(u,v) -> [x,y,z]. */
export function sheet(fn, nu = 48, nv = 8, closed = false) {
  const p = [], uv = [], ix = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { p.push(...fn(i / nu, j / nv)); uv.push(i / nu * 3, j / nv * 1.5); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * (nu + 1) + i, b = a + nu + 1; ix.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ix); g.computeVertexNormals();
  if (closed) { const n = g.attributes.normal; for (let j = 0; j <= nv; j++) { const a = j * (nu + 1), b = a + nu, v = new THREE.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } } return g;
}
export const line = (pts, r = .01, closed = false, seg = pts.length * 2, rad = 6) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(...p)), closed), seg, r, rad, closed);
/** Hanging skirt or cloak, open at the front by `gap` radians, with real folds. Returns { geo, hem, sides }. */
export function drape(r0, r1, len, gap, o = {}) {
  const { n = 9, amp = .028, sx = 1.12, sz = .86, seed = 0, back = 0, pow = .8 } = o, fn = (u, v) => { const t = gap / 2 + u * (PI * 2 - gap), w = v ** pow, r = lerp(r0, r1, w) + amp * v * Math.sin(n * t + seed + Math.sin(t * 2.3 + seed) * 1.2); return [Math.sin(t) * r * sx, -len * v + Math.sin(t * 3 + seed) * .012 * v, Math.cos(t) * r * sz - back * v * v]; };
  const g = sheet(fn, 72, 12), ln = (a, m) => Array.from({ length: m + 1 }, (_, i) => a(i / m)); return { geo: g, hem: ln(u => fn(u, 1), 44), sides: [ln(v => fn(0, v), 8), ln(v => fn(1, v), 8)] };
}
/** Hat brim. out(t), up(t): edge radius and lift at angle t (0 = front). */
export function brim(rIn, out, up, o = {}) { const { sz = 1.06, pow = 1.4 } = o, fn = (u, v) => { const t = u * PI * 2, r = lerp(rIn, out(t), v); return [Math.sin(t) * r, up(t) * v ** pow, Math.cos(t) * r * sz]; }; return { geo: sheet(fn, 72, 7, true), edge: Array.from({ length: 48 }, (_, i) => fn(i / 48, 1)) }; }
