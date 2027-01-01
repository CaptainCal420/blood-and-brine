// Calico's colours: a skull in a captain's tricorne over crossed cutlasses, on sun-faded, shot-torn cloth.
import { canvas, canvasTex, rand } from './util.js';
const INK = { black: { a: '#1b1a1f', b: '#08080a', hat: '#9c1420', hat2: '#4d070e', trim: '#e8b64a' }, red: { a: '#b5121d', b: '#5e060d', hat: '#1b181b', hat2: '#050506', trim: '#e8b64a' } };
/** Cloth folds and weave over whatever is painted. */
export function cloth(g, W, H) {
  for (let i = 0; i < 7; i++) { const x = W * (i + .5) / 7, w = W / 9, q = g.createLinearGradient(x - w, 0, x + w, H * .12); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(.38, 'rgba(0,0,0,.2)'); q.addColorStop(.56, 'rgba(255,240,220,.1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - w, 0, w * 2, H); }
  // three widths of bunting sewn together, a doubled hem, and a few honest repairs
  const sew = (x0, y0, x1, y1) => { g.strokeStyle = 'rgba(20,12,6,.5)'; g.lineWidth = Math.max(1.2, H / 260); g.setLineDash([H / 70, H / 90]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); };
  for (const k of [1 / 3, 2 / 3]) { const y = H * k, t = H / 90; g.fillStyle = 'rgba(0,0,0,.2)'; g.fillRect(0, y - t, W, t * 2); g.fillStyle = 'rgba(255,245,225,.16)'; g.fillRect(0, y - t, W, t * .5); sew(0, y - t * .7, W, y - t * .7); sew(0, y + t * .7, W, y + t * .7); }
  const m = H / 42; g.fillStyle = 'rgba(0,0,0,.16)'; g.fillRect(0, 0, W, m); g.fillRect(0, H - m, W, m); g.fillRect(W - m, 0, m, H); sew(0, m, W, m); sew(0, H - m, W, H - m); sew(W - m, 0, W - m, H);
  for (let i = 0; i < 40; i++) { const x = rand(W), y = rand(H), r = rand(H / 30, H / 5), b = g.createRadialGradient(x, y, r * .3, x, y, r); b.addColorStop(0, `rgba(70,52,28,${rand(.02, .11)})`); b.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = b; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.lineWidth = 1; for (let y = 0; y < H; y += 3) { g.strokeStyle = `rgba(0,0,0,${rand(.03, .12)})`; g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); } for (let x = 0; x < W; x += 3) { g.strokeStyle = `rgba(255,240,215,${rand(0, .035)})`; g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke(); }
}
export function jollyTex(kind = 'black') {
  const W = 1024, H = 640, [c, g] = canvas(W, H), P = INK[kind], bone = '#efe3c6', dark = '#0b0809';
  let q = g.createLinearGradient(0, 0, W, H); q.addColorStop(0, P.a); q.addColorStop(1, P.b); g.fillStyle = q; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 90; i++) { g.fillStyle = `rgba(${i % 2 ? '0,0,0' : '190,160,120'},${rand(.01, .05)})`; g.beginPath(); g.ellipse(rand(W), rand(H), rand(20, 130), rand(10, 60), rand(3), 0, 7); g.fill(); }
  const fill = (path, f, edge = 9, col = dark) => { g.lineJoin = g.lineCap = 'round'; if (edge) { g.strokeStyle = col; g.lineWidth = edge * 2; g.stroke(path); } g.fillStyle = f; g.fill(path); }, line = (d, w, col) => { g.strokeStyle = col; g.lineWidth = w; g.lineCap = g.lineJoin = 'round'; g.stroke(new Path2D(d)); };
  // crossed cutlasses
  for (const s of [1, -1]) {
    g.save(); g.translate(512, 405); g.scale(s, 1); g.rotate(-.4); q = g.createLinearGradient(0, -70, 0, 30); q.addColorStop(0, '#fff6e0'); q.addColorStop(.45, '#c9bb9c'); q.addColorStop(.55, '#f3e8cd'); q.addColorStop(1, '#978869');
    fill(new Path2D('M-215,-20 C-40,-24 150,-30 310,-52 C350,-60 384,-72 412,-90 C400,-44 350,-4 276,14 C140,44 -40,34 -215,20 Z'), q); line('M-190,-4 C0,-6 150,-12 310,-36', 5, 'rgba(60,45,30,.55)'); for (const x of [-60, 40, 130]) line(`M${x},24 l10,-12`, 4, 'rgba(40,28,20,.6)');
    fill(new Path2D('M-350,-15 C-320,-24 -260,-22 -215,-16 L-215,16 C-260,22 -320,24 -350,15 Z'), '#6b3a1e'); for (let x = -335; x < -225; x += 17) line(`M${x},-17 l8,34`, 5, P.trim);
    fill(new Path2D('M-352,10 C-350,78 -270,92 -206,40 L-206,-44 L-226,-44 L-226,26 C-268,62 -326,54 -336,10 Z'), P.trim); fill(new Path2D('M-358,-20 a22,20 0 1 0 1,40 a22,20 0 1 0 -1,-40 Z'), P.trim, 7); g.restore();
  }
  // skull
  q = g.createRadialGradient(470, 220, 20, 512, 290, 205); q.addColorStop(0, '#fffaf0'); q.addColorStop(.5, bone); q.addColorStop(.85, '#b9a47c'); q.addColorStop(1, '#7c6747');
  fill(new Path2D('M512,120 C620,120 676,186 672,268 C670,306 654,322 648,344 C644,372 612,384 592,390 L584,452 C560,474 464,474 440,452 L432,390 C412,384 380,372 376,344 C370,322 354,306 352,268 C348,186 404,120 512,120 Z'), q, 12);
  g.fillStyle = 'rgba(90,62,34,.34)'; for (const s of [1, -1]) { g.save(); g.translate(512, 0); g.scale(s, 1); g.fill(new Path2D('M136,262 C150,300 134,330 92,344 C112,366 84,384 74,392 C64,372 70,348 96,338 C124,326 136,300 136,262 Z')); g.restore(); }
  for (const s of [1, -1]) { g.save(); g.translate(512, 0); g.scale(s, 1); const e = new Path2D('M24,300 C22,262 62,240 122,238 C140,270 132,318 92,332 C52,342 26,330 24,300 Z'); fill(e, '#0a0607', 0); const r = g.createRadialGradient(74, 294, 2, 74, 294, 34); r.addColorStop(0, kind === 'black' ? '#ff4a2a' : '#ffb13c'); r.addColorStop(.28, kind === 'black' ? 'rgba(190,20,12,.75)' : 'rgba(220,110,10,.7)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fill(e); line('M18,278 C40,246 84,228 130,226', 11, '#fff4da'); line('M20,290 C44,258 86,241 128,239', 5, dark); g.restore(); }
  fill(new Path2D('M512,322 C496,344 484,366 490,374 C500,382 508,372 512,362 C516,372 524,382 534,374 C540,366 528,344 512,322 Z'), '#0a0607', 0);
  fill(new Path2D('M438,402 C480,392 544,392 586,402 L580,456 C560,468 464,468 444,456 Z'), '#0a0607', 0); for (let i = 0; i < 8; i++) { const x = 443 + i * 17.6, u = Math.abs(i - 3.5) * 1.1; if (i !== 5) { g.fillStyle = i === 2 ? P.trim : '#f6ebd0'; g.beginPath(); g.roundRect(x, 399 + u, 14.6, 27, 4); g.fill(); } g.fillStyle = '#dccfae'; g.beginPath(); g.roundRect(x + 1, 433 - u, 13, 21, 4); g.fill(); }
  line('M618,206 l-16,26 l15,14 l-13,24', 5, 'rgba(50,32,18,.85)'); line('M602,232 l-16,2', 4, 'rgba(50,32,18,.7)'); line('M420,352 l14,18', 4, 'rgba(50,32,18,.6)');
  // tricorne with the brass porthole
  q = g.createLinearGradient(0, 30, 0, 230); q.addColorStop(0, P.hat); q.addColorStop(1, P.hat2); const edge = kind === 'black' ? '#14080a' : '#d9c79c';
  fill(new Path2D('M372,196 C384,92 444,46 512,42 C580,46 640,92 652,196 Z'), q, 8, edge); fill(new Path2D('M262,122 C330,176 420,160 512,112 C604,160 694,176 762,122 C752,204 664,236 512,222 C360,236 272,204 262,122 Z'), q, 8, edge); line('M266,128 C332,184 424,168 512,121 C600,168 692,184 758,128', 9, P.trim); line('M286,190 C350,226 430,222 512,212 C594,222 674,226 738,190', 4, 'rgba(0,0,0,.45)');
  g.lineWidth = 13; g.strokeStyle = P.trim; g.beginPath(); g.arc(512, 170, 26, 0, 7); g.stroke(); g.fillStyle = '#12222c'; g.beginPath(); g.arc(512, 170, 20, 0, 7); g.fill(); g.fillStyle = 'rgba(190,230,255,.7)'; g.beginPath(); g.ellipse(505, 163, 7, 4, -.7, 0, 7); g.fill(); g.fillStyle = '#6d4c12'; for (let i = 0; i < 6; i++) { g.beginPath(); g.arc(512 + Math.cos(i * 1.047) * 26, 170 + Math.sin(i * 1.047) * 26, 2.6, 0, 7); g.fill(); }
  cloth(g, W, H); g.fillStyle = '#b9a98a'; g.fillRect(0, 0, 20, H); g.fillStyle = '#6b5a3c'; for (const y of [40, 320, 600]) { g.beginPath(); g.arc(10, y, 7, 0, 7); g.fill(); }
  // shot holes and a ragged fly
  g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; for (const [x, y, r] of [[150, 120, 15], [872, 470, 20], [208, 548, 10], [800, 84, 11]]) { g.beginPath(); for (let i = 0; i < 12; i++) g.lineTo(x + Math.cos(i * .5236) * r * rand(.6, 1.3), y + Math.sin(i * .5236) * r * rand(.6, 1.3)); g.fill(); }
  g.beginPath(); g.moveTo(W, 0); for (let y = 0, i = 0; y <= H; y += 20, i++) g.lineTo(W - (i % 2 ? rand(26, 62) : rand(4, 22)) - (i % 9 === 4 ? 46 : 0), y); g.lineTo(W, H); g.fill(); g.globalCompositeOperation = 'source-over';
  const t = canvasTex(c); t.anisotropy = 8; return t;
}
