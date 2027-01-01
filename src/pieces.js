// Twelve characters on a segmented dismemberment rig, plus the rigid-body world their pieces fall into.
import * as THREE from 'three';
import { V3, rand, clamp, lerp, onBoard, sqToPos, canvas, canvasTex, GRAV, WATER_Y } from './util.js';
import { materials, Part, inst, C, DEF, SHEATH, bastion, cyl, tor } from './models.js?v=6';
import { addMouth } from './lips.js?v=2';
import { crewHead } from './crew.js?v=5';
import { steed, SADDLE, Mount } from './steeds.js?v=7';
const PI = Math.PI, RIDE = { horse: .88, man: .77, film: { horse: 1.22, man: 1 }, thR: [-1.0, .1, -.62], thL: [-1.0, -.1, .62], shR: [1.25, 0, .3], shL: [1.25, 0, -.3], armR: [-.55, .12, -.14], armL: [-.55, -.12, .14], foreR: [-.95, .3, 0], foreL: [-.95, -.3, 0] }; // knights ride on the board and fight on foot in the kill-cams
export { materials };
// ---------- poses. Joint eulers (YXZ); wR/wL are weapon directions in body space.
const P0 = { hip: [0, 0, 0], body: [0, 0, 0], lower: [0, 0, 0], upper: [0, 0, 0], head: [0, 0, 0], armR: [0, 0, -.12], armL: [0, 0, .12], foreR: [-.2, 0, 0], foreL: [-.2, 0, 0], thR: [0, 0, -.06], thL: [0, 0, .06], shR: [0, 0, 0], shL: [0, 0, 0], wR: [0, .2, 1], wL: [0, .2, 1] };
export const REST = {
  swordpistol: { armR: [-.35, 0, -.28], foreR: [-1.0, 0, 0], wR: [-.25, .95, .35], armL: [-.35, 0, .22], foreL: [-1.15, 0, 0], wL: [.1, .9, .4], thR: [.12, 0, -.12], thL: [-.12, 0, .12] },
  dual: { armR: [-.1, 0, -.34], foreR: [-.6, 0, 0], wR: [-.22, -.85, .3], armL: [-.1, 0, .34], foreL: [-.6, 0, 0], wL: [.22, -.85, .3], thR: [.14, 0, -.1], thL: [-.14, 0, .1], upper: [0, .12, 0] },
  staff: { armR: [-.75, -.2, -.25], foreR: [-.9, 0, 0], wR: [0, 1, .06], armL: [-.4, 0, .25], foreL: [-1.2, 0, 0], wL: [0, 0, 1] },
  axes: { armR: [-.3, 0, -.35], foreR: [-1.1, 0, 0], wR: [-.15, .95, .25], armL: [-.3, 0, .35], foreL: [-1.1, 0, 0], wL: [.15, .95, .25], thR: [.2, 0, -.14], thL: [-.2, 0, .14], shR: [.1, 0, 0], shL: [.15, 0, 0] },
  machetebomb: { armR: [-.3, 0, -.25], foreR: [-1.15, 0, 0], wR: [-.2, .95, .4], armL: [-.35, 0, .25], foreL: [-1.25, 0, 0], wL: [0, 0, 1], thR: [.14, 0, -.1], thL: [-.14, 0, .1], upper: [.06, 0, 0] },
  gunner: { armR: [-.4, 0, -.25], foreR: [-1.0, 0, 0], wR: [0, 1, .15], armL: [-.4, 0, .25], foreL: [-1.0, 0, 0], wL: [0, .6, 1] },
  rifle: { armR: [-.35, .1, -.22], foreR: [-1.35, .5, 0], wR: [.4, .8, .42], ik: 1, thR: [.15, 0, -.1], thL: [-.15, 0, .1] },
  royal: { armR: [-.2, .1, -.3], foreR: [-1.55, 0, 0], wR: [-.3, .95, .12], armL: [-.12, 0, .36], foreL: [-.5, 0, 0], wL: [.2, -.88, .25] },
  sniper: { armR: [-.4, .1, -.22], foreR: [-1.3, .4, 0], wR: [.38, .85, .3], ik: 1, thR: [.1, 0, -.1], thL: [-.1, 0, .1] },
  hammer: { armR: [-.4, .15, -.25], foreR: [-1.15, .4, 0], wR: [.35, .93, .08], ik: 2, thR: [.12, 0, -.16], thL: [-.12, 0, .16] }
};
// ---------- weapons put away. at: position on the hips or back; dir: where the point goes; x: which way the flat faces; no entry: tucked out of sight.
const hip = (s, o = {}) => ({ on: 'lower', at: [s * .25, .05, .05], dir: [s * .26, -.8, -.5], x: [-1, 0, 0], ...o }), back = o => ({ on: 'upper', at: [-.1, .3, -.29], dir: [.16, -1, -.12], x: [0, 0, 1], s: .88, ...o });
const STOW = {
  wk: { wR: hip(1), wL: { on: 'lower', at: [-.13, .08, .21], dir: [.45, -1, .12], x: [-1, 0, 0], s: .9 } }, bk: { wR: hip(1), wL: { on: 'lower', at: [-.13, .08, .21], dir: [.45, -1, .12], x: [-1, 0, 0], s: .9 } },
  wq: { wR: hip(1), wL: hip(-1) }, bq: { wL: hip(1, { at: [.24, .0, .12], dir: [.52, -.85, .1] }) }, wp: { wR: hip(1) },
  wb: { wR: back({ at: [-.24, .0, -.27], dir: [-.1, 1, -.06], s: .8 }) }, wn: { wR: back({ at: [.17, .5, -.42], dir: [-.55, -.85, -.05] }), wL: back({ at: [-.17, .5, -.36], dir: [.55, -.85, -.05] }) },
  bb: { wR: back({ at: [-.1, .3, -.3], s: .85 }) }, bn: { wR: back({ at: [-.06, .42, -.36], dir: [.1, -1, -.2], s: .85 }) }, bp: { wR: back({ at: [-.1, .28, -.3] }) }, wr: {}, br: {}
};
const CALM = { ...P0, ik: 0, armR: [.06, 0, -.2], armL: [.06, 0, .2], foreR: [-.32, 0, 0], foreL: [-.32, 0, 0], wR: [0, -.6, .8], wL: [0, -.6, .8] }, CLASP = { armR: [-.2, 0, -.2], foreR: [-1.15, .75, 0], armL: [-.2, 0, .2], foreL: [-1.15, -.75, 0] }, AKIMBO = { armL: [.2, 0, .72], foreL: [0, 0, -1.5] };
const EASY = { wk: AKIMBO, wq: { ...AKIMBO, thR: [.1, 0, -.1], thL: [-.1, 0, .1], upper: [0, .12, 0] }, bq: CLASP, bk: { armR: [.2, 0, -.62], foreR: [0, 0, 1.4] } };
const TPL = {};
function template(key) {
  if (TPL[key]) return TPL[key]; const d = DEF[key](), t = { scale: d.scale, rest: d.rest, bastion: d.bastion, foregrip: d.foregrip, hideW2: d.hideW2 };
  for (const k of ['lo', 'up', 'h', 'hat', 'w1', 'w2', 'extra']) t[k] = d[k] && d[k].tpl(); addMouth(t.h); for (const k of ['thigh', 'shin', 'uarm', 'farm', 'stars']) t[k] = d[k]; t.sheath = SHEATH[key] && SHEATH[key]().tpl(); return TPL[key] = t;
}
/** A pawn's own head on the shared body. */
const FACES = {};
function faceOf(color, i) { const k = color + i; if (FACES[k]) return FACES[k]; const r = crewHead(color, i); return FACES[k] = { s: r.s, h: addMouth(r.h.tpl(), r.teeth) }; }
const BAST = {};

const GLYPH = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }; const glyphTex = {};
function glyphSprite(color, type) {
  const k = color + type; if (!glyphTex[k]) { const [c, g] = canvas(192), royal = type === 'k' || type === 'q'; g.scale(2, 2); g.beginPath(); g.arc(48, 48, 43, 0, 7); g.fillStyle = royal ? '#e8b23e' : color === 'w' ? 'rgba(58,30,14,.95)' : 'rgba(206,201,186,.97)'; g.fill(); g.lineWidth = royal ? 7 : 5; g.strokeStyle = royal ? (color === 'w' ? '#121115' : '#b5121f') : color === 'w' ? '#e0a83a' : '#1b2f62'; g.stroke(); g.fillStyle = royal ? (color === 'w' ? '#121115' : '#8e0f18') : color === 'w' ? '#ffe2a0' : '#1b2f62'; g.font = '62px "Segoe UI Symbol","DejaVu Sans",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(GLYPH[type] + '\uFE0E', 48, 51); glyphTex[k] = canvasTex(c); }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: glyphTex[k], depthWrite: true, alphaTest: .5, transparent: true, toneMapped: false, fog: false, color: 0xbfbfbf })); s.scale.setScalar(type === 'k' || type === 'q' ? .62 : .5); s.renderOrder = 7; return s;
}
/** The whole stand as the symbol: a disc-filling chess glyph, or a big round shield on the near wall of a gun tower. */
const standM = {}, standG = new THREE.CircleGeometry(1, 64), STAND = 1.24, BACK = .55, SMALL = .8, SHAPE = { p: [.94, .84], b: [.85, 1.15] }, INSIDE = .95, FIT = {}; // BACK: the figure stands at the far edge so its symbol shows
const classicM = {}, classicG = new THREE.PlaneGeometry(1.78, 1.78);
function classicTop(color, type) {
  const k = color + type; if (!classicM[k]) {
    const N = 512, [c, g] = canvas(N), isW = color === 'w';
    g.clearRect(0, 0, N, N);
    const glyph = GLYPH[type] + '\uFE0E';
    g.font = '410px "Segoe UI Symbol","DejaVu Sans",serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.save();
    g.shadowColor = 'rgba(0,0,0,0.38)'; g.shadowBlur = 14; g.shadowOffsetY = 8;
    g.lineJoin = 'round';
    if (isW) {
      g.lineWidth = 22; g.strokeStyle = '#1b1b1b'; g.strokeText(glyph, N / 2, N / 2 + 12);
      g.fillStyle = '#ffffff'; g.fillText(glyph, N / 2, N / 2 + 12);
    } else {
      g.lineWidth = 14; g.strokeStyle = 'rgba(255,255,255,0.42)'; g.strokeText(glyph, N / 2, N / 2 + 12);
      g.fillStyle = '#181818'; g.fillText(glyph, N / 2, N / 2 + 12);
    }
    g.restore();
    const x = canvasTex(c); x.anisotropy = 8;
    classicM[k] = new THREE.MeshBasicMaterial({ map: x, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4 });
  }
  const p = new THREE.Mesh(classicG, classicM[k]); p.rotation.order = 'YXZ'; p.renderOrder = 6; p.visible = false; return p;
}
function standTop(color, type) {
  const k = color + type; if (!standM[k]) {
    const N = 512, [c, g] = canvas(N), royal = type === 'k' || type === 'q', bg = royal ? '#e8b23e' : color === 'w' ? '#cfae74' : '#1c3672', ink = royal ? (color === 'w' ? '#121115' : '#8e0f18') : color === 'w' ? '#2c160a' : '#c9ccd0';
    g.fillStyle = bg; g.fillRect(0, 0, N, N); g.lineWidth = 16; g.strokeStyle = ink; g.beginPath(); g.arc(N / 2, N / 2, N / 2 - 14, 0, 7); g.stroke();
    g.font = '400px "Segoe UI Symbol","DejaVu Sans",serif'; const t = GLYPH[type] + '\uFE0E', m = g.measureText(t), w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight, h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent, f = (N - 76) / Math.hypot(w, h) * 1.14; g.translate(N / 2, N / 2 + 6); g.scale(f, f); g.fillStyle = ink; g.fillText(t, (m.actualBoundingBoxLeft - m.actualBoundingBoxRight) / 2, (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent) / 2);
    const x = canvasTex(c); x.anisotropy = 8; standM[k] = new THREE.MeshStandardMaterial({ map: x, emissiveMap: x, emissive: 0xffffff, emissiveIntensity: .2, roughness: .75 });
  }
  const p = new THREE.Mesh(standG, standM[k]); p.rotation.order = 'YXZ'; p.receiveShadow = true; p.visible = false; return p;
}
/** The soft dark where a figure meets what it stands on. */
let shadeG, shadeM; const footShade = type => {
  if (!shadeM) { const [c, g] = canvas(128), q = g.createRadialGradient(64, 64, 6, 64, 64, 62); q.addColorStop(0, 'rgba(8,5,3,.95)'); q.addColorStop(.45, 'rgba(8,5,3,.55)'); q.addColorStop(1, 'rgba(8,5,3,0)'); g.fillStyle = q; g.fillRect(0, 0, 128, 128); shadeM = new THREE.MeshBasicMaterial({ map: canvasTex(c), transparent: true, depthWrite: false, opacity: .62 }); shadeG = new THREE.PlaneGeometry(1, 1).rotateX(-PI / 2); }
  const m = new THREE.Mesh(shadeG, shadeM); m.scale.set(...(type === 'n' ? [.8, 1, 1.35] : type === 'p' ? [.78, 1, .7] : [1, 1, .9])); m.visible = false; m.renderOrder = 1; return m;
};
const discG = {};
function disc(color) {
  if (!discG[color]) { const q = new Part(); q.add(cyl(.74, .8, .07, 32), color === 'w' ? 0xc9a673 : 0x8a5a2e, 'm', [0, .035, 0]).add(tor(.755, .026, PI * 2, 40), color === 'w' ? C.brass : 0x7d8796, 's', [0, .07, 0], [PI / 2, 0, 0]); q.add(tor(.68, .011, PI * 2, 40), color === 'w' ? 0xff4a20 : 0x2a78e8, 'g', [0, .075, 0], [PI / 2, 0, 0]); discG[color] = q.tpl(); } return inst(discG[color]);
}

export class Piece {
  /** who: which of the eight of them a pawn is, 0 to 7. */
  constructor(scene, color, type, who = Math.floor(Math.random() * 8)) {
    Piece.all.add(this); this.who = type === 'p' ? who : null; const face = type === 'p' && FACES[color + who]; this.plain = type === 'p' && !face; // the faces are sculpted a moment later, see dress()
    this.scene = scene; this.color = color; this.type = type; this.key = color + type; const t = this.t = template(this.key);
    this.root = new THREE.Group(); this.root.userData.piece = this; scene.add(this.root); this.rig = new THREE.Group(); this.rig.scale.setScalar(t.scale); this.root.add(this.rig);
    this.base = disc(color); this.root.add(this.base); this.shade = footShade(type); this.root.add(this.shade); this.home = V3(0, .07, 0); this.rig.position.copy(this.home);
    const J = this.j = {}, mk = (n, par, x, y, z, tpl) => { const g = inst(tpl); g.position.set(x, y, z); g.rotation.order = 'YXZ'; g.name = n; par.add(g); return J[n] = g; };
    mk('body', this.rig, 0, 0, 0); mk('lower', J.body, 0, 1.0, 0, t.lo); mk('upper', J.body, 0, 1.03, 0, t.up); mk('head', J.upper, 0, .64, .01, face ? face.h : t.h); if (face) J.head.scale.set(...face.s); mk('hat', J.head, 0, .33, 0, t.hat);
    mk('thR', J.lower, -.13, -.06, 0, t.thigh); mk('thL', J.lower, .13, -.06, 0, t.thigh); mk('shR', J.thR, 0, -.43, 0, t.shin); mk('shL', J.thL, 0, -.43, 0, t.shin);
    mk('armR', J.upper, -.335, .52, 0, t.uarm); mk('armL', J.upper, .335, .52, 0, t.uarm); mk('foreR', J.armR, 0, -.3, 0, t.farm); mk('foreL', J.armL, 0, -.3, 0, t.farm); mk('wR', J.foreR, 0, -.33, .03, t.w1); mk('wL', J.foreL, 0, -.33, .03, t.w2);
    if (type === 'n') { const h = this.steed = steed(color); h.name = 'steed'; h.rotation.order = 'YXZ'; h.scale.setScalar(RIDE.horse / t.scale); h.visible = false; this.rig.add(h); }
    if (t.stars) for (const a of [J.armR, J.armL]) a.add(inst(t.stars)); if (t.extra) { this.pist = [inst(t.extra), inst(t.extra)]; this.pist.forEach((p, i) => { p.position.set(0, -.33, .03); p.rotation.x = PI / 2; p.visible = false; J[i ? 'foreL' : 'foreR'].add(p); }); } if (t.hideW2) J.wL.position.set(.0, -.02, 0), J.wL.scale.setScalar(.8);
    // Spec-facing names for the seven detachable groups.
    this.parts = { headGroup: J.head, hatOrHelmet: J.hat, upperTorsoGroup: J.upper, lowerTorsoGroup: J.lower, leftArmGroup: J.armL, rightArmGroup: J.armR, primaryWeapon: J.wR, secondaryWeapon: J.wL };
    const sock = (n, p, y, z = 0, x = 0, rx = 0, rz = 0) => { const o = new THREE.Object3D(); o.position.set(x, y, z); o.rotation.set(rx, 0, rz); p.add(o); this.sock[n] = o; }; this.sock = {};
    sock('neck', J.upper, .66); sock('waistU', J.upper, 0, 0, 0, PI); sock('waistL', J.lower, .04); sock('shR', J.upper, .52, 0, -.3, 0, PI / 2); sock('shL', J.upper, .52, 0, .3, 0, -PI / 2); sock('chest', J.upper, .36, .2, 0, PI / 2); sock('face', J.head, .26, .2);
    this.gone = new Set(); this.pose = structuredClone({ ...P0, ...REST[t.rest] }); this.rest = this.armed = structuredClone(this.pose); this.calm = structuredClone({ ...CALM, ...EASY[this.key] }); this.stowed = false;
    if (t.sheath) for (const w of ['wR', 'wL']) { const h = STOW[this.key][w]; if (!h || (w === 'wL' && this.key !== 'wq' && this.key !== 'bq')) continue; const g = inst(t.sheath); this._hang(g, h); J[h.on].add(g); }
    if (t.bastion) {
      const b = BAST[t.bastion] ||= bastion(t.bastion); this.bast = new THREE.Group(); this.root.add(this.bast); this.chunks = b.chunks.map(c => { const g = inst(c.t); g.position.set(c.p[0], c.p[1], c.p[2]); g.rotation.y = c.p[3] || 0; this.bast.add(g); return g; });
      this.gun = new THREE.Group(); this.gun.position.set(0, t.bastion === 'ship' ? .98 : 1.12, t.bastion === 'ship' ? .2 : -.12); this.gunIn = inst(b.gun); this.gun.add(this.gunIn); this.bast.add(this.gun); this.muz = [new THREE.Object3D(), new THREE.Object3D()]; this.muz.forEach((m, i) => { m.position.set(t.bastion === 'ship' ? 0 : i ? .15 : -.15, 0, t.bastion === 'ship' ? .95 : 1.24); this.gunIn.add(m); });
      this.home.set(0, t.bastion === 'ship' ? .45 : .34, t.bastion === 'ship' ? -.42 : -.34); this.rig.position.copy(this.home); this.base.visible = false;
    }
    this.root.rotation.y = color === 'w' ? PI : 0; this.facing = this.root.rotation.y; this.phase = rand(6); this.busy = false; this.apply();
    this.mark = glyphSprite(color, type); this.mark.position.y = t.bastion ? 3.3 : 2.1 * t.scale + 1.1 + (type === 'k' ? .15 : 0); this.root.add(this.mark); this.plate = standTop(color, type); this.root.add(this.plate); this.classicTile = classicTop(color, type); this.root.add(this.classicTile);
    this.hit = new THREE.Mesh(new THREE.CylinderGeometry(.6, .7, 2.2, 8), new THREE.MeshBasicMaterial({ visible: false })); this.hit.position.y = 1.1; this.hit.userData.piece = this; this.root.add(this.hit); this.muzzleO = null;
  }
  /** Into the saddle for the board (true), onto the jointed horse to fidget on the board ('act') or at full size to make a kill ('film'), or down on his feet (false) to be killed. */
  mount(on) { if (!this.steed || this.up === on) return; this.up = on; const film = on === 'film', s = this.t.scale; this.steed.visible = on === true; if (on && on !== true) { if (!this.horse) { this.horse = new Mount(this.color); this.rig.add(this.horse.g); } this.horse.g.scale.setScalar((film ? RIDE.film : RIDE).horse / s); } if (this.horse) this.horse.g.visible = !!on && on !== true; this.j.body.scale.setScalar(on ? (film ? RIDE.film.man : RIDE.man) / s : 1); if (this.stowed) this.rest = on ? this.saddled ||= structuredClone({ ...this.calm, armR: RIDE.armR, armL: RIDE.armL, foreR: RIDE.foreR, foreL: RIDE.foreL }) : this.calm; this.resetPose(); }
  /** Weapons away (true) while the board is in play, or in hand (false) for the cinematics. */
  stow(on) {
    if (on === this.stowed) return; this.stowed = on; this.rest = on ? (this.up && this.saddled) || this.calm : this.armed;
    for (const [w, f] of [['wR', 'foreR'], ['wL', 'foreL']]) { if (this.gone.has(w)) continue; const o = this.j[w], h = STOW[this.key][w]; if (on) { o.visible = !!h; if (h) { this.j[h.on].add(o); this._hang(o, h); } } else { if (h) this.pose[w] = h.dir.slice(); this.j[f].add(o); o.visible = true; o.position.set(0, -.33, .03); o.scale.setScalar(1); if (w === 'wL' && this.t.hideW2) o.position.set(0, -.02, 0), o.scale.setScalar(.8); } }
  }
  _hang(o, h) { const z = V3(...h.dir).normalize(), x = V3(...h.x), y = z.clone().cross(x).normalize(); x.crossVectors(y, z); o.position.set(...h.at); o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); o.scale.setScalar(h.s || 1); }
  /** Where the hands go to fetch, or put back, what is stowed. */
  grab() { const S = STOW[this.key], over = { armR: [-2.5, .1, -.3], foreR: [-1.9, 0, 0] }, r = S.wR, q = { ik: 0, ...(r ? r.on === 'upper' ? over : { armR: [-.5, .55, 0], foreR: [-1.15, .75, 0] } : { armR: [-.2, 0, -.1], foreR: [-1.0, .4, 0] }) }; if (S.wL) Object.assign(q, S.wL.on === 'upper' ? { armL: [-2.5, -.1, .3], foreL: [-1.9, 0, 0] } : { armL: [-.5, -.55, 0], foreL: [-1.15, -.75, 0] }); return q; }
  /** Where the symbol shows: 'head', 'base' or 'off'. board: play size, small enough for every weapon to stay inside the square; false is the full size the cinematics are staged at. */
  symbol(mode, board = true, bare = false, classic2d = false) {
    if (board) { this.stow(true); if (!this.busy) this.resetPose(); } this.bare = bare;
    const flat = !!(board && classic2d);
    this.classicTile.visible = flat; this.shade.visible = board && !flat && !this.bast;
    this.rig.visible = !flat; this.mount(!!board);
    if (this.bast) this.bast.visible = !flat;
    if (flat) {
      this.base.visible = false; this.mark.visible = false; this.plate.visible = false;
      this.size = 1; this.root.scale.setScalar(1); this.hit.scale.set(1.2, 1, 1.2);
      return;
    }
    if (bare) this.base.visible = false; else if (board) this.base.visible = !this.bast; // bare: symbols are off, so no stand either
    const [wide, tall] = (board && SHAPE[this.type]) || [1, 1], rs = this.t.scale; this.rig.scale.set(rs * wide, rs * tall, rs * wide); if (!this.bast) this.mark.position.y = 2.1 * rs * tall + 1.1 + (this.type === 'k' ? .15 : 0); // pawns short, bishops tall and thin, on the board only: the kill-cams are staged at natural size
    const on = mode === 'base', S = this.size = board ? SMALL : 1, k = (on ? STAND : 1) / S; this.shade.visible &&= !on; this.shade.position.y = (bare ? .018 : .078) / S; this.mark.visible = mode === 'head'; this.plate.visible = on; this.root.scale.setScalar(S); this.base.scale.set(k, 1 / S, k); this.mark.scale.setScalar((this.type === 'k' || this.type === 'q' ? .52 : .4) / S); this.hit.scale.set(1 / S, 1, 1 / S); this.fit(0, 0);
  }
  /** Shift the figure towards (x, z), as far as it can go with its weapons still inside the square. */
  fit(x, z) {
    if (this.busy) return; if (this.size === 1) { this.rig.position.copy(this.home); if (this.bast) this.bast.position.set(0, 0, 0); return; } const S = this.size, F = FIT[this.key + (this.who ?? '') + (this.plain ? '~' : '')] ||= this.reach(), c = (v, lo, hi) => { const a = -INSIDE - lo * S, b = INSIDE - hi * S; return (a > b ? (a + b) / 2 : clamp(v, a, b)) / S; }, dx = c(x, F[0], F[1]), dz = c(z, F[2], F[3]);
    this.rig.position.set(this.home.x + dx, this.bast ? this.home.y : this.bare ? .012 : this.home.y / S, this.home.z + dz); if (this.bast) this.bast.position.set(dx, 0, dz);
  }
  /** Footprint of figure and weapons at rest, in the piece's own space: [x0, x1, z0, z1]. */
  reach() {
    const F = [9, -9, 9, -9], v = V3(), r = this.rig.position.clone(), b = this.bast && this.bast.position.clone(); this.rig.position.copy(this.home); if (b) this.bast.position.set(0, 0, 0); this.root.updateWorldMatrix(true, true); const inv = this.root.matrixWorld.clone().invert(), m = new THREE.Matrix4();
    for (const o of [this.rig, this.bast]) if (o) o.traverseVisible(x => { if (!x.isMesh) return; const p = x.geometry.attributes.position; m.multiplyMatrices(inv, x.matrixWorld); for (let i = 0; i < p.count; i += 2) { v.fromBufferAttribute(p, i).applyMatrix4(m); F[0] = Math.min(F[0], v.x); F[1] = Math.max(F[1], v.x); F[2] = Math.min(F[2], v.z); F[3] = Math.max(F[3], v.z); } }); this.rig.position.copy(r); if (b) this.bast.position.copy(b); return F;
  }
  /** Keep the stand symbol the right way up for the viewer, with the figure behind it. */
  turnPlate(yaw) {
    if (this.classicTile.visible) {
      const a = yaw - this.root.rotation.y;
      this.classicTile.position.set(0, .055, 0);
      this.classicTile.rotation.set(-PI / 2, a, 0);
      return;
    }
    if (!this.plate.visible) return; const P = this.plate, S = this.size, w = this.bast ? Math.round(yaw / (PI / 2)) * PI / 2 : yaw, a = w - this.root.rotation.y, x = Math.sin(a), z = Math.cos(a);
    if (this.bast) { const o = this.bast.position; P.scale.setScalar(.62); P.position.set(o.x + x * .98, .5, o.z + z * .98); P.rotation.set(-.5, a, 0); } else { P.scale.setScalar(.915 / S); P.position.set(0, .1 / S, 0); P.rotation.set(-PI / 2, a, 0); this.fit(-x * BACK, -z * BACK); }
  }
  get pos() { return this.root.position; }
  place(sq) { this.sq = sq; this.root.position.copy(sqToPos(sq)); this.root.rotation.y = this.facing; }
  world(name, o = V3()) { return (this.j[name] || this.sock[name]).getWorldPosition(o); }
  /** World position `len` units along a held weapon. */
  tip(w = 'wR', len = 1, y = .04) { const o = this.j[w]; o.updateWorldMatrix(true, false); return V3(0, y, len).applyMatrix4(o.matrixWorld); }
  face(dir) { this.root.rotation.y = Math.atan2(dir.x, dir.z); }
  apply(pose = this.pose) {
    const J = this.j, has = n => !this.gone.has(n);
    J.body.position.fromArray(pose.hip); J.body.rotation.set(...pose.body);
    for (const n of ['lower', 'upper', 'head', 'armR', 'armL', 'foreR', 'foreL', 'thR', 'thL', 'shR', 'shL']) if (has(n)) J[n].rotation.set(...pose[n]);
    if (this.up) { const s = this.t.scale, film = this.up === 'film', R = film ? RIDE.film : RIDE, at = this.up === true ? V3(0, ...SADDLE) : this.horse.seat(); J.body.position.y += (at.y * R.horse + .07 - R.man) / s; J.body.position.z += at.z * R.horse / s; for (const n of ['thR', 'thL', 'shR', 'shL']) if (has(n)) J[n].rotation.set(...RIDE[n]); }
    if (has('upper')) for (const [w, f, a] of [['wR', 'foreR', 'armR'], ['wL', 'foreL', 'armL']]) if (has(w) && has(a) && !this.stowed) this._aim(w, [a, f], pose[w]);
    if (pose.ik && !this.stowed && has('armL') && has('armR') && has('upper') && has('wR')) this._ik(pose);
  }
  _aim(w, chain, dir) {
    const q = this.j.upper.quaternion.clone(); for (const c of chain) q.multiply(this.j[c].quaternion);
    const z = V3(...dir).normalize(), up = Math.abs(z.y) > .97 ? V3(0, 0, -1) : V3(0, 1, 0), x = up.clone().cross(z).normalize(), y = z.clone().cross(x);
    this.j[w].quaternion.copy(q.invert().multiply(new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z))));
  }
  /** Two-bone IK: plants the left hand on the primary weapon. */
  _ik(pose) {
    const J = this.j, up = J.upper; const m = new THREE.Matrix4(); for (const n of ['armR', 'foreR', 'wR']) { J[n].updateMatrix(); m.multiply(J[n].matrix); }
    const g = this.t.foregrip && pose.ik === 1 ? this.t.foregrip : [0, 0, pose.ik === 2 ? .34 : pose.ik === 3 ? -.13 : -.2], T = V3(...g).applyMatrix4(m), S = J.armL.position, a = .3, b = .34, d = T.clone().sub(S), L = clamp(d.length(), .12, a + b - .005); d.normalize();
    const pole = V3(.5, -1, -.25), pp = pole.sub(d.clone().multiplyScalar(pole.dot(d))).normalize(), ca = clamp((a * a + L * L - b * b) / (2 * a * L), -1, 1), E = d.clone().multiplyScalar(a * ca).addScaledVector(pp, a * Math.sqrt(1 - ca * ca)), dn = V3(0, -1, 0);
    J.armL.quaternion.setFromUnitVectors(dn, E.clone().normalize()); const f = d.multiplyScalar(L).sub(E).normalize(); J.foreL.quaternion.copy(J.armL.quaternion).invert().multiply(new THREE.Quaternion().setFromUnitVectors(dn, f));
  }
  /** Returns a tween body fn(k) blending the current pose to `to`. */
  blend(to) {
    const a = structuredClone(this.pose), b = {}; for (const k in to) if (k !== 'ik') b[k] = to[k]; if ('ik' in to) this.pose.ik = to.ik;
    return k => { for (const n in b) for (let i = 0; i < 3; i++) this.pose[n][i] = lerp(a[n][i], b[n][i], k); this.apply(); };
  }
  resetPose() { this.pose = structuredClone(this.rest); this.apply(); }
  walk(ph, amp = .55, run = 0) {
    const s = Math.sin(ph), c = Math.cos(ph), p = this.pose; p.thR = [s * amp, 0, -.05]; p.thL = [-s * amp, 0, .05]; p.shR = [Math.max(0, c) * amp * 1.3, 0, 0]; p.shL = [Math.max(0, -c) * amp * 1.3, 0, 0]; p.hip = [0, -Math.abs(s) * .05 - run * .05, 0]; p.upper = [run * .25 + .04, s * .1, 0]; if (this.stowed) { p.armR = [-s * amp * .7, 0, -.2]; p.armL = [s * amp * .7, 0, .2]; } this.apply();
  }
  idle(t) { if (this.busy) return; const J = this.j, b = Math.sin(t * 1.7 + this.phase), y = Math.sin(t * .6 + this.phase * 2); J.upper.rotation.x = this.pose.upper[0] + b * .018; J.upper.position.y = 1.03 + b * .008; J.head.rotation.y = y * .22; J.head.rotation.x = b * .03; J.head.rotation.z = this.pose.head[2]; /* others add a tilt to this every frame, so it has to start from rest */ if (this.gun) this.gun.rotation.y = y * .05; }
  /** Cap a wound: raw flesh disc, bone stub and hanging tissue. */
  _wound(parent, x, y, z, r, rot = [0, 0, 0]) {
    const M = materials(), g = new THREE.Group(); g.position.set(x, y, z); g.rotation.set(...rot); const d = new THREE.Mesh(new THREE.SphereGeometry(r, 14, 6, 0, PI * 2, 0, PI / 2), M.gore); d.scale.y = .35; g.add(d);
    const b = new THREE.Mesh(new THREE.CylinderGeometry(r * .24, r * .28, r * .8, 8), M.bone); b.position.y = r * .35; g.add(b); for (let i = 0; i < 6; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(r * .2, r * rand(.5, 1), 5), M.gore), a = i / 6 * 6.28 + rand(.5); c.position.set(Math.cos(a) * r * .75, r * .1, Math.sin(a) * r * .75); c.rotation.set(rand(-.7, .7), 0, rand(-.7, .7)); g.add(c); } parent.add(g);
  }
  /** Detach a body group, keeping its world transform, and cap both sides of the wound. */
  detach(n) {
    if (this.gone.has(n)) return null; const o = this.j[n]; if (!o) return null; this.gone.add(n); const J = this.j; this.root.updateWorldMatrix(true, true); this.scene.attach(o);
    if (n === 'head') { this.gone.has('upper') || this._wound(J.upper, 0, .665, 0, .105); this._wound(o, 0, -.052, 0, .1, [PI, 0, 0]); }
    if (n === 'armR' || n === 'armL') { const s = n === 'armR' ? -1 : 1; this._wound(J.upper, s * .27, .52, 0, .1, [0, 0, -s * PI / 2]); this._wound(o, -s * .03, .02, 0, .09, [0, 0, s * PI / 2 * .8]); this.gone.add(n === 'armR' ? 'wR_' : 'wL_'); }
    if (n === 'upper') { this._wound(J.lower, 0, .03, 0, .19); this._wound(o, 0, .01, 0, .19, [PI, 0, 0]); }
    if (n === 'thR' || n === 'thL') { this._wound(o, 0, .02, 0, .1); this._wound(J.lower, n === 'thR' ? -.13 : .13, -.1, 0, .1, [PI, 0, 0]); }
    if (n === 'shR' || n === 'shL') this._wound(o, 0, 0, 0, .085); return o;
  }
  hide(v) { this.root.visible = !v; }
  /** Sculpt one more face and put it on everybody who should have it. True while there are any left to do. */
  static dress() {
    let P = null; for (const p of Piece.all) if (p.plain) { P = p; break; } if (!P) return false; const f = faceOf(P.color, P.who);
    for (const p of Piece.all) if (p.plain && p.color === P.color && p.who === P.who) { const h = p.j.head; for (const m of h.children.filter(m => m.isMesh)) h.remove(m); for (const m of [...inst(f.h).children].reverse()) { h.add(m); h.children.unshift(h.children.pop()); } h.scale.set(...f.s); p.plain = false; p.fit(0, 0); } return true;
  }
  /** Jaw open 0 to 1, lips rounded 0 to 1. */
  mouth(open, round) { for (const m of this.j.head.children) if (m.morphTargetInfluences) { m.morphTargetInfluences[0] = open; m.morphTargetInfluences[1] = round; } }
  dispose() { Piece.all.delete(this); this.scene.remove(this.root); this.hit.geometry.dispose(); this.hit.material.dispose(); this.mark.material.dispose(); }
}

// ---------- rigid bodies
const _q = new THREE.Quaternion(), CORN = []; for (const x of [-1, 1]) for (const y of [-1, 1]) for (const z of [-1, 1]) CORN.push([x, y, z]);
Piece.all = new Set();
/** How much room each rank takes up, standing: radius and height at full size. */
const BULK = { p: [.27, 1.55], r: [.62, 1.35], n: [.45, 2.1], b: [.27, 2.2], q: [.3, 2], k: [.33, 2] };
export class Gibs {
  constructor(scene, vfx) { this.scene = scene; this.vfx = vfx; this.bodies = []; this.onWater = null; this.onThud = null; this.max = 90; this.jolted = new Set(); this.ground = null; this.launched = 0; this.overboard = 0; }
  /** Turn a scene object into an oriented-box rigid body. fate: persist | sweep | fade */
  launch(o, v, w, opts = {}) {
    if (!o) return null; o.updateWorldMatrix(true, true); const inv = o.matrixWorld.clone().invert(), bb = new THREE.Box3(), t = new THREE.Box3(), m = new THREE.Matrix4();
    o.traverse(c => { if (c.isMesh && c.geometry && !(c.material && c.material.visible === false)) { c.geometry.boundingBox || c.geometry.computeBoundingBox(); t.copy(c.geometry.boundingBox).applyMatrix4(m.multiplyMatrices(inv, c.matrixWorld)); bb.union(t); } }); if (bb.isEmpty()) bb.set(V3(-.1, -.1, -.1), V3(.1, .1, .1));
    const h = new THREE.Object3D(), c = bb.getCenter(V3()), s = o.getWorldScale(V3()); h.position.copy(c).applyMatrix4(o.matrixWorld); o.getWorldQuaternion(h.quaternion); this.scene.add(h); h.updateWorldMatrix(true, false); h.attach(o);
    const e = bb.getSize(V3()).multiply(s).multiplyScalar(.5); e.set(Math.max(.03, e.x * .88), Math.max(.03, e.y * .88), Math.max(.03, e.z * .88)); const mass = opts.mass || 1, r2 = e.lengthSq();
    const b = { h, o, e, v: v.clone(), w: w.clone(), im: 1 / mass, ii: 1 / (mass * (r2 * .33 + .004)), t: 0, still: 0, asleep: false, water: false, fate: opts.fate || 'persist', bleed: opts.bleed !== false, sphere: opts.sphere, hits: 0, rest: opts.rest ?? .34, flesh: opts.flesh !== false, roll: opts.roll };
    this.bodies.push(b); this.launched++; this.trim(); return b;
  }
  remove(b) { this.scene.remove(b.h); b.dead = true; const i = this.bodies.indexOf(b); if (i >= 0) this.bodies.splice(i, 1); }
  trim() { const st = this.bodies.filter(b => b.asleep && b.fate === 'persist' && !b.sinking); for (let i = 0; i < st.length - this.max; i++) st[i].sinking = 1; }
  clear() { [...this.bodies].forEach(b => this.remove(b)); }
  /** Settled pieces shrink with the living cast between cinematics. */
  resize(b, dt) { const k = b.k || 1, t = this.board ? SMALL : 1; if (k === t) return; const q = this.board ? Math.max(t, k - dt * .5) : 1; b.k = q; b.h.scale.setScalar(q); b.h.position.y *= q / k; }
  update(dt) {
    this._rock(dt); const n = Math.max(1, Math.ceil(dt / .009)), h = dt / n;
    for (const b of [...this.bodies]) {
      b.t += dt; if (b.held) continue;
      if (b.sinking) { b.sinking -= dt; b.h.position.y -= dt * .35; if (b.sinking <= 0) this.remove(b); continue; }
      if (b.water) { b.wt += dt; const p = b.h.position; p.y = lerp(p.y, WATER_Y + .05 + Math.sin(b.t * 2.2) * .07 - Math.max(0, b.wt - 9) * .4, .08); b.w.multiplyScalar(.96); _q.setFromAxisAngle(b.w.clone().normalize(), b.w.length() * dt); if (b.w.lengthSq() > .01) b.h.quaternion.premultiply(_q); if (b.wt > 13) this.remove(b); continue; }
      if (b.asleep) { this.resize(b, dt); if (b.fate === 'fade' && b.t > 3) { b.sinking = 1; } continue; }
      for (let i = 0; i < n && !b.water; i++) b.sphere ? this._ball(b, h) : this._step(b, h);
      if (b.bleed && this.vfx && b.t < 1.1 && b.v.lengthSq() > 3 && Math.random() < .55) this.vfx.blood(b.h.position, V3(0, .1, 0), 3, 1.5, 1, .055);
    }
  }
  _sea(b) { if (b.h.position.y < WATER_Y) { b.water = true; b.wt = 0; b.v.set(0, 0, 0); this.overboard++; this.onWater && this.onWater(b); return true; } return false; }
  /** Who and what a loose body runs into besides the deck: the crew, the other dead, and the ship herself. */
  _collide(b, dt) {
    const p = b.h.position, v = b.v, br = b.sphere || Math.min(.34, b.e.length() * .55); if (!b.out) { b.out = new Set(); for (const P of Piece.all) { const [r, h] = BULK[P.type], s = P.size || 1; if (Math.hypot(p.x - P.pos.x, p.z - P.pos.z) < r * s + br + .06 && p.y < h * s + br) b.out.add(P); } } // whoever it came off, or was cut down by, does not count until it is clear of them
    for (const P of Piece.all) {
      if (P.dead || P.bodyGone || P.gone.size || !P.root.visible) continue; const s = P.size || 1, [r0, h0] = BULK[P.type], r = r0 * s + br, h = h0 * s, dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz), y = p.y - P.pos.y; if (d > r || y > h + br || y < -.5) { b.out.delete(P); continue; } if (b.out.has(P)) continue;
      const nx = d > 1e-3 ? dx / d : 1, nz = d > 1e-3 ? dz / d : 0; if (y > h - .12 && v.y < 0) { v.y *= -.25; v.x += nx * 1.6; v.z += nz * 1.6; this._bump(b, P, nx, nz, 2); continue; } // came down on a head: rolls off it
      p.x = P.pos.x + nx * r; p.z = P.pos.z + nz * r; const vn = v.x * nx + v.z * nz; if (vn >= 0) continue; const tx = v.x - vn * nx, tz = v.z - vn * nz; v.x = tx * .7 - vn * .3 * nx; v.z = tz * .7 - vn * .3 * nz; if (!b.sphere) { b.w.x += -nz * vn * 1.4 + rand(-1, 1); b.w.z += nx * vn * 1.4 + rand(-1, 1); b.w.y += rand(-1.5, 1.5) * -vn * .3; } this._bump(b, P, nx, nz, -vn);
    }
    if (b.t > .3) for (const o of this.bodies) { // the dead lie on the dead
      if (o === b || o.dead || o.water || o.held || o.sinking || o.t < .3) continue; const q = o.h.position, or = o.sphere || Math.min(.34, o.e.length() * .55), R = (br + or) * .8, dx = p.x - q.x, dy = p.y - q.y, dz = p.z - q.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 > R * R || d2 < 1e-6) continue; const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, nz = dz / d, push = (R - d) * .5; p.x += nx * push; p.z += nz * push; if (ny > .3) p.y += ny * push;
      const vn = (v.x - o.v.x) * nx + (v.y - o.v.y) * ny + (v.z - o.v.z) * nz; if (vn > -.25) continue; const J = -(1.25 * vn) / (b.im + o.im); v.x += nx * J * b.im; v.y += ny * J * b.im; v.z += nz * J * b.im; if (vn < -1.3) { if (o.asleep) { o.asleep = false; o.still = 0; o.t = Math.min(o.t, 5); o.v.set(0, 0, 0); } o.v.x -= nx * J * o.im; o.v.y = Math.max(o.v.y, .25 * J * o.im); o.v.z -= nz * J * o.im; o.w.set(rand(-3, 3), rand(-3, 3), rand(-3, 3)); if ((b.knocks = (b.knocks || 0) + 1) < 4) this.onThud && this.onThud(b, -vn); }
    }
    if (!this.ground || onBoard(p.x, p.z, 8.15)) return false; const h = this.ground(p.x, p.z); if (h < -3 || p.y - br > h) return false; // rails, barrels, torches, masts, the stern gallery
    if (p.y > h - .3) { const hit = -v.y; p.y = h + br; v.y = hit > 1.4 ? hit * .3 : 0; const f = Math.exp(-5 * dt) * (hit > .5 ? .7 : 1); v.x *= f; v.z *= f; b.w.multiplyScalar(f); if (hit > 2 && b.hits < 5) { b.hits++; this.onThud && this.onThud(b, hit); } if (v.lengthSq() < .1) { b.still += dt; if (b.still > .3) b.asleep = true; } return true; }
    const sp = Math.hypot(v.x, v.z); p.x -= v.x * dt * 1.6; p.z -= v.z * dt * 1.6; const gx = this.ground(p.x + .2, p.z) - this.ground(p.x - .2, p.z), gz = this.ground(p.x, p.z + .2) - this.ground(p.x, p.z - .2), g = Math.hypot(gx, gz); if (g > .1) { const nx = -gx / g, nz = -gz / g, vn = v.x * nx + v.z * nz; if (vn < 0) { v.x -= 1.4 * vn * nx; v.z -= 1.4 * vn * nz; } else { v.x *= -.4; v.z *= -.4; } } else { v.x *= -.4; v.z *= -.4; }
    b.w.x += rand(-1, 1) * sp * .5; b.w.z += rand(-1, 1) * sp * .5; if (sp > 1.5 && b.hits < 5) { b.hits++; this.onThud && this.onThud(b, sp); } return false;
  }
  /** Somebody standing there takes the weight of it, and shows it. */
  _bump(b, P, nx, nz, hit) {
    const a = clamp(hit * (b.sphere ? .09 : .022 / Math.sqrt(b.im)), 0, .42); this.bumps = (this.bumps || 0) + 1; if (a < .03) return; const c = Math.cos(P.root.rotation.y), s = Math.sin(P.root.rotation.y), lx = -nx * c + nz * s, lz = -nx * s - nz * c; if (!P.jolt || P.jolt.a < a) P.jolt = { t: 0, a, x: lz, z: -lx }; this.jolted.add(P);
    if (hit > 1.4 && (b.knocks = (b.knocks || 0) + 1) < 5) { this.onThud && this.onThud(b, hit); if (b.flesh && this.vfx) this.vfx.blood(b.h.position, V3(nx, .5, nz), 16, 2.4, .9); }
  }
  _rock(dt) { for (const P of this.jolted) { const j = P.jolt; j.t += dt; const e = Math.exp(-j.t * 3.6), k = j.a * e * Math.sin(Math.min(j.t * 9, 40)) * 1.5; if (j.t > 1.6 || P.dead) { P.rig.rotation.x = P.rig.rotation.z = 0; P.jolt = null; this.jolted.delete(P); } else { P.rig.rotation.x = j.x * k; P.rig.rotation.z = j.z * k; } } }
  _ball(b, dt) {
    const p = b.h.position; b.v.y += GRAV * dt; p.addScaledVector(b.v, dt); this._collide(b, dt); const r = b.sphere;
    if (p.y < r && p.y > -.5 && onBoard(p.x, p.z)) { p.y = r; if (b.v.y < -1.5) { this.onThud && this.onThud(b, -b.v.y); this.vfx.sparks(p, 8, 3); } b.v.y = Math.abs(b.v.y) > .8 ? -b.v.y * .4 : 0; const f = Math.exp(-(b.roll ?? .5) * dt); b.v.x *= f; b.v.z *= f; }
    const s = Math.hypot(b.v.x, b.v.z); if (s > .02) b.h.quaternion.premultiply(_q.setFromAxisAngle(V3(b.v.z / s, 0, -b.v.x / s), s * dt / r)); else if (b.t > 1) b.asleep = true; this._sea(b);
  }
  _step(b, dt) {
    const p = b.h.position, q = b.h.quaternion; b.v.y += GRAV * dt; p.addScaledVector(b.v, dt); const wl = b.w.length(); if (wl > 1e-4) q.premultiply(_q.setFromAxisAngle(b.w.clone().divideScalar(wl), wl * dt)).normalize();
    if (this._collide(b, dt)) return; if (this._sea(b)) return; if (!onBoard(p.x, p.z) || p.y < -.7) return;
    let pen = 0, touch = 0; const r = V3(), vp = V3(), j = V3(), up = V3(0, 1, 0), hard = -b.v.y;
    for (const c of CORN) {
      r.set(c[0] * b.e.x, c[1] * b.e.y, c[2] * b.e.z).applyQuaternion(q); const y = p.y + r.y; if (y > 0) continue; touch++; pen = Math.max(pen, -y);
      vp.copy(b.w).cross(r).add(b.v); if (vp.y >= 0) continue; const rn = r.clone().cross(up), k = b.im + rn.cross(r).y * b.ii, jn = -(1 + (vp.y < -1.6 ? b.rest : 0)) * vp.y / k * .5; const ts = Math.hypot(vp.x, vp.z), jt = ts > 1e-4 ? Math.min(.55 * jn, ts / k * .5) / ts : 0; j.set(-vp.x * jt, jn, -vp.z * jt);
      b.v.addScaledVector(j, b.im); b.w.addScaledVector(r.clone().cross(j), b.ii);
    }
    if (touch) {
      p.y += pen * .7; b.w.multiplyScalar(1 - 1.8 * dt); if (hard > 2.2 && b.hits < 4) { b.hits++; this.onThud && this.onThud(b, hard); if (b.bleed && this.vfx.decals) { this.vfx.decals.splat(p.x, p.z, rand(.4, .9)); this.vfx.blood(V3(p.x, .1, p.z), up, 14, 2, .9); } }
      if (b.v.lengthSq() < .09 && b.w.lengthSq() < .5) { b.still += dt; if (b.still > .25) { b.asleep = true; if (b.bleed && b.fate !== 'fade' && this.vfx.decals) this.vfx.decals.pool(p.x, p.z, rand(.45, .75)); } } else b.still = 0; if (b.t > 7) b.asleep = true;
    }
  }
}
