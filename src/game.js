// Match state, input, engine, HUD and the render loop.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { Chess } from 'chess.js';
import { Net } from './net.js?v=16';
import { Rival, CALICO } from './rival.js?v=11';
import { V3, sqToPos, posToSq, canvas, canvasTex, clamp, rand } from './util.js';
import { VFX } from './vfx.js?v=3';
import { World } from './world.js?v=15';
import { GameAudio } from './audio.js?v=7';
import { Quips, ENCORES } from './quips.js?v=7';
import { GLEAM } from './models.js?v=7'; import { Bonds } from './bonds.js?v=4'; import { Career } from './career.js?v=1'; import { Roster } from './roster.js?v=2';
import { Lips } from './lips.js?v=2';
import { Polly } from './polly.js?v=1'; import { Hearts } from './hearts.js?v=1'; import { Salts } from './salts.js?v=1'; import { Words } from './words.js?v=2'; import { Cleanup } from './cleanup.js?v=1'; import { Title } from './title.js?v=2'; import { Weather } from './weather.js?v=2'; import { Replay } from './replay.js?v=1'; import { Puzzles } from './puzzles.js?v=1'; import { Chest } from './unlocks.js?v=2'; import { Detail } from './detail.js?v=1';
import { wearAll } from './wear.js?v=2'; import { Grudges } from './grudge.js?v=2'; import { Drama } from './drama.js?v=1';
import { Piece, Gibs } from './pieces.js?v=16';
import { Antics } from './antics.js?v=10';
import { Board2D } from './board2d.js?v=6';
import { Rivals, areRivals } from './rivals.js?v=1';
import { killOf } from './pawnkills.js?v=1';
import { Director, EXECUTIONS } from './cutscenes.js?v=11';
import { CUTS } from './gallows.js?v=10';
import { Endings, ENDINGS } from './endings.js?v=10';

const $ = s => document.getElementById(s), VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, GL = { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }, V = '\uFE0E';
export const NAMES = { wk: 'Captain Calico', wq: 'Anne Bonny', wb: 'Sea Warlock', wn: 'Hook Raider', wr: 'Broadside Tower', wp: 'Deckhand', bk: 'The Lord Admiral', bq: 'The Queen of England', bb: 'Ship\'s Chaplain', bn: 'Boatswain', br: 'Gun Deck', bp: 'Royal Marine' };
const LEVELS = [{ skill: 0, depth: 1 }, { skill: 3, depth: 4 }, { skill: 8, ms: 350 }, { skill: 14, ms: 800 }, { skill: 20, ms: 1800 }, { adaptive: true, skill: 10, ms: 480 }];

// ------------------------------------------------------------ Stockfish (WASM, single thread, runs in a worker + Live Adaptive Skill Matcher)
class Engine {
  constructor() {
    this.ok = null; this.wait = null; this.lastCp = 0; this.prevEval = null; this.liveCpls = [];
    let savedCpl = 58;
    try { const v = +localStorage.getItem('bb-calico-cpl'); if (v >= 14 && v <= 180) savedCpl = v; } catch { /* ignore */ }
    this.baseCpl = savedCpl;
    this.matchedElo = Math.round(clamp(2050 - 9.2 * this.baseCpl, 600, 2150));
    this.ready = new Promise(res => {
      try {
        this.w = new Worker('vendor/stockfish/stockfish-18-lite-single.js');
        this.w.onerror = e => { e.preventDefault && e.preventDefault(); this.ok = false; res(false); if (this.wait) { this.wait(null); this.wait = null; } };
        this.w.onmessage = e => {
          const m = String(e.data);
          if (m === 'uciok') this.send('isready');
          else if (m === 'readyok' && this.ok === null) { this.ok = true; res(true); }
          else if (m.startsWith('info ') && m.includes(' score ')) {
            const cm = m.match(/score cp (-?\d+)/), mm = m.match(/score mate (-?\d+)/);
            if (mm) this.lastCp = (+mm[1] > 0 ? 1050 : -1050);
            else if (cm) this.lastCp = clamp(+cm[1], -1000, 1000);
          } else if (m.startsWith('bestmove') && this.wait) {
            const f = this.wait; this.wait = null; f({ move: m.split(' ')[1], cp: this.lastCp });
          }
        };
        this.send('uci');
      } catch { this.ok = false; res(false); }
    });
  }
  send(s) { this.w.postMessage(s); }
  resetMatch() { this.prevEval = null; this.liveCpls = []; }
  finishMatch(userWon) {
    if (this.liveCpls.length >= 3) {
      const avg = this.liveCpls.reduce((a, b) => a + b, 0) / this.liveCpls.length;
      this.baseCpl = clamp(0.6 * this.baseCpl + 0.4 * avg - (userWon === 1 ? 7 : userWon === 0 ? -7 : 0), 16, 175);
      try { localStorage.setItem('bb-calico-cpl', String(Math.round(this.baseCpl))); } catch { /* ignore */ }
    }
  }
  _search(fen, skill, limitCmd) {
    // One search at a time: a hint and a move asked for together would otherwise get each other's answers.
    const run = () => !this.ok ? null : new Promise(r => {
      this.lastCp = 0; this.wait = r;
      this.send(`setoption name Skill Level value ${skill}`);
      this.send(`position fen ${fen}`);
      this.send(limitCmd);
    });
    return (this.queue = (this.queue || Promise.resolve()).then(run));
  }
  async best(fen, lvl, plies = 0) {
    await this.ready; if (!this.ok) return null;
    const L = LEVELS[lvl] || LEVELS[2];
    if (!L.adaptive) {
      const got = await this._search(fen, L.skill, L.depth ? `go depth ${L.depth}` : `go movetime ${L.ms}`);
      return got && got.move;
    }
    if (plies <= 2) this.resetMatch();
    // Quick probe at full strength to measure how strongly the human just played & current score balance
    const probe = await this._search(fen, 20, 'go depth 9');
    const calicoEval = probe ? probe.cp : 0; // positive = good for AI, negative = human is winning
    if (this.prevEval !== null && plies >= 2) {
      // prevEval was AI's eval BEFORE AI moved last turn; approximate human's move quality change
      const swingForAi = calicoEval - this.prevEval;
      if (swingForAi > -40) {
        const estUserLoss = clamp(Math.max(0, swingForAi), 0, 280);
        this.liveCpls.push(estUserLoss);
      }
    }
    let ewma = this.baseCpl;
    if (this.liveCpls.length) {
      ewma = this.liveCpls[0];
      for (let i = 1; i < this.liveCpls.length; i++) ewma = 0.58 * ewma + 0.42 * this.liveCpls[i];
    }
    const w = Math.min(0.7, 0.22 * this.liveCpls.length);
    let effCpl = (1 - w) * this.baseCpl + w * ewma;
    if (calicoEval < -90) effCpl -= Math.min(24, (-calicoEval - 90) * 0.08);
    else if (calicoEval > 250) effCpl += Math.min(20, (calicoEval - 250) * 0.06);
    effCpl = clamp(effCpl, 16, 175);
    this.matchedElo = Math.round(clamp(2050 - 9.2 * effCpl, 600, 2150));
    const dynSkill = Math.round(clamp(20 - (effCpl - 16) * 0.115, 2, 19));
    const dynDepth = effCpl <= 38 ? 11 : effCpl <= 62 ? 9 : effCpl <= 92 ? 7 : effCpl <= 125 ? 5 : 4;
    const chosen = await this._search(fen, dynSkill, `go depth ${dynDepth}`);
    this.prevEval = calicoEval;
    return (chosen && chosen.move) || (probe && probe.move);
  }
}
/** Only used if the browser blocks WASM workers: greedy one-ply search so the match can continue. */
function fallbackMove(ch) { let best = null, bs = -1e9; for (const m of ch.moves({ verbose: true })) { ch.move(m); let s = (m.captured ? VAL[m.captured] * 10 : 0) + Math.random() * 2 + (ch.isCheckmate() ? 1e6 : 0); if (!ch.isCheckmate()) { let w = 0; for (const r of ch.moves({ verbose: true })) if (r.captured) w = Math.max(w, VAL[r.captured]); s -= w * 9; } ch.undo(); if (s > bs) { bs = s; best = m; } } return best && best.from + best.to + (best.promotion || ''); }

class Game {
  constructor() {
    const R = this.renderer = new THREE.WebGLRenderer({ canvas: $('view'), antialias: false, powerPreference: 'high-performance' }); R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.toneMapping = THREE.ACESFilmicToneMapping; R.toneMappingExposure = 1.12;
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(42, 1, .08, 420); this.scene.add(this.camera); const c = this.controls = new OrbitControls(this.camera, R.domElement); c.enableDamping = true; c.enablePan = true; c.screenSpacePanning = false; c.minDistance = 1; c.maxDistance = 62; c.minPolarAngle = .02; c.maxPolarAngle = 1.54; c.zoomSpeed = 1.4; c.target.set(0, 0, 0);
    this.audio = new GameAudio(); this.quips = new Quips(this.audio, { ...NAMES, polly: 'Polly' }); this.bonds = this.quips.bonds = new Bonds(this.quips); this.career = this.bonds.career = new Career(); this.roster = new Roster(this); this.career.onseed = () => this.roster.draw(); this.lips = this.audio.lips = new Lips(() => this.audio.ctx); this.audio.speaker = n => this.speaker(n); this.vfx = new VFX(this.scene); this.world = new World(this.scene, this.vfx, this.audio, R); this.gibs = new Gibs(this.scene, this.vfx); this.world.gibs = this.gibs; this.gibs.onWater = b => this.world.feed(b); this.gibs.onThud = (b, h) => { const v = clamp(h / 12, .12, .8); b.flesh ? (this.audio.sfx('splat', { v: v * .8 }), this.audio.sfx('thud', { v })) : this.audio.sfx(b.sphere ? 'slam' : 'clatter', { v }); };
    this.pieces = []; this.chess = new Chess(); this.engine = new Engine(); this.mode = 'w'; this.level = 2; this.busy = false; this.sel = null; this.started = false; this.epoch = 0; this.kills = { w: [], b: [] }; this.over = false; this.markMode = 'head';
    this.dir = new Director({ scene: this.scene, camera: this.camera, controls: c, vfx: this.vfx, world: this.world, audio: this.audio, gibs: this.gibs, pieces: () => this.pieces, marks: v => { this.marks(v); }, ui: { killcam: (on, t, A, Vv) => this.killcam(on, t, A, Vv), hit: () => { const h = $('hitflash'); h.classList.remove('on'); void h.offsetWidth; h.classList.add('on'); this.punch = 1; } } });
    this.grudges = new Grudges(); this.dir.says = (P, g) => { if (g.id) this.audio.quip(g.id, P); }; this.drama = new Drama(this); this.world.eye = this.camera.position; this.world.hands = () => this.pieces; this.world.slain = () => (this.kills.w.length + this.kills.b.length) * (this.goreLevel === 'brutal' ? 1 : .5); this.quips.deck = () => ({ blood: this.world.decals.bloody, night: this.world.level === 'p' }); this.renderer.domElement.addEventListener('webglcontextrestored', () => setTimeout(() => { this.world._env(this.renderer); this.world.setLevel(this.world.level); this.renderer.shadowMap.needsUpdate = true; }, 60)); /* the graphics card dropped us and came back: put the light back too */ this.world.polly = { side: () => Math.sign(this.camera.position.z) || 1, host: () => this.over || this.endings.on ? null : this.pieces.find(p => p.key === 'wk' && !(this.dir.active && (this.dir.A === p || this.dir.V === p)) && !p.dead && !p.gone.has('hat') && p.root.visible) || null, landed: P => this.polly.landed(P) }; this.endings = new Endings(this.dir); this.antics = new Antics(); this.antics.vfx = this.vfx; this.antics.audio = this.audio;
    this.weather = new Weather(this); this.punch = 0; this.board2d = new Board2D(this); this._post(); this.detail = new Detail(this); this._highlights(); this._input(); this._hud(); this.net = new Net(this); this.chest = new Chest(this); this.replay = new Replay(this); this.rival = new Rival(this); this.view(this.mode, true); this.setup(); this.words = new Words(this); this.salts = new Salts(this); this.hearts = new Hearts(this); this.polly = new Polly(this); this.rivals = new Rivals(this); this.dir.settles = (A, V) => this.quips.talk !== 'off' && areRivals(A, V); this.dir.smitten = (A, V) => this.hearts.doomed(A, V); this.gibs.ground = (x, z) => this.world.isPlain ? -99 : this.world.height(x, z); this.cleanup = new Cleanup(this); this.title = new Title(this); addEventListener('resize', () => this.resize()); this.resize(); this.warm(); this.clock = performance.now(); this.fps = 60; R.setAnimationLoop(() => this.frame()); this.engine.ready.then(ok => { const g = $('go'); g.disabled = false; g.textContent = this.net.goText || 'Draw blades'; if (!ok) $('status').textContent = 'Stockfish blocked by this browser. Using a simple backup opponent.'; });
  }
  /** Compile every effect shader up front so the first kill does not stutter. */
  warm() { const p = V3(0, -30, 0), v = this.vfx; v.blood(p, V3(0, 1, 0), 4, 1, .5); v.mist(p, 2, .5); v.sparks(p, 2, 1, [1, 1, 1]); v.puff(p, 2); v.explode(p, .3); v.ring(p, 0xffffff, 1, .3); v.bolt(p, p.clone().setY(-28), 0xffffff, .2); v.beam(p, p.clone().setY(-28), { color: 0xffffff, w: .01, life: .1 }); for (const k of ['wood', 'steel', 'bone', 'flesh', 'brass', 'cloth']) v.shard(k, p, 1, 1); this.world.decals.splat(0, 0); this.world.decals.crater(0, 0); this.world.decals.update(1); v.update(.001, 600); const X = new Piece(this.scene, 'b', 'p'); X.pos.set(0, -30, 0); const cut = ['head', 'armR', 'upper', 'thL'].map(n => X.detach(n)); const K = this.keep = new THREE.Group(); this.scene.add(K); K.position.y = -30; this.world.tentacle({ base: V3(0, -30, 0) }); K.add(new THREE.Mesh(new THREE.SphereGeometry(.1, 6, 4), new THREE.MeshStandardMaterial({ color: 0x222222, roughness: .5, metalness: .7, emissive: 0xff4a10 }))); this.renderer.setRenderTarget(this.composer.renderTarget1); this.renderer.compile(this.scene, this.camera); this.renderer.setRenderTarget(null); this.dof.enabled = true; this.composer.render(.01); this.dof.enabled = false; X.dispose(); cut.forEach(o => o && this.scene.remove(o)); const T = this.world.tents.pop(); T.m.visible = T.s.visible = K.visible = false; /* disposing these would throw the compiled shaders away */ this.world.reset(); v.clear(); this.world.decals.clear(); v.shake = 0; }
  _post() {
    const t = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: 4 }); t.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType); const e = this.composer = new EffectComposer(this.renderer, t); e.addPass(new RenderPass(this.scene, this.camera)); this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .42, .5, 1);
    // One broken pixel (NaN) fed to the glow spreads into a black box, so wash the picture first: max() drops NaN, min() drops infinity.
    this.wash = new ShaderPass({ uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uH: { value: 0 }, uR: { value: new THREE.Vector2(1, 1) }, uN: { value: new THREE.Vector2(.08, 420) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D tDiffuse,tDepth;uniform float uH;uniform vec2 uR,uN;varying vec2 v;float z(vec2 p){float d=texture2D(tDepth,p).r;return uN.x*uN.y/(uN.y-d*(uN.y-uN.x));}
      void main(){vec3 c=min(max(texture2D(tDiffuse,v).rgb,vec3(0.)),vec3(500.));if(uH>.01){float d=z(v),o=0.;if(d<34.){for(int i=0;i<16;i++){float a=float(i)*2.39996,r=(i<8?.0026:.0058);vec2 q=v+vec2(cos(a),sin(a))*r*vec2(uR.y/uR.x,1.);float e=d-z(q);o+=smoothstep(.45,1.1,e)*(i<8?.15:.085);}c*=1.-min(o,1.)*uH;}}gl_FragColor=vec4(c,1.);}` }); /* a dark halo round whoever stands nearer, so that one figure never melts into the one behind */ const wr = this.wash.render.bind(this.wash); this.wash.render = (r, wb, rb, ...x) => { const U = this.wash.uniforms, on = !this.dof.enabled && rb.depthTexture && !this.dir?.active; U.tDepth.value = on ? rb.depthTexture : null; U.uH.value = on ? .78 : 0; U.uR.value.set(rb.width, rb.height); wr(r, wb, rb, ...x); }; this.wash.material.depthTest = this.wash.material.depthWrite = false; e.addPass(this.wash); e.addPass(this.bloom); e.addPass(new OutputPass());
    // depth of field for the kill-cams, focused on whatever the director is looking at
    this.dof = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, tDepth: { value: null }, uF: { value: 4 }, uA: { value: 0 }, uR: { value: new THREE.Vector2(1, 1) }, uN: { value: new THREE.Vector2(.08, 420) } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D tDiffuse,tDepth;uniform float uF,uA;uniform vec2 uR,uN;varying vec2 v;float z(vec2 p){float d=texture2D(tDepth,p).r;return uN.x*uN.y/(uN.y-d*(uN.y-uN.x));}float coc(float d){return clamp((abs(d-uF)-uF*.16)/d,0.,1.)*uA;}
      void main(){float d0=z(v),c0=coc(d0);vec3 s=max(texture2D(tDiffuse,v).rgb,vec3(0.));float w=1.;for(int i=1;i<29;i++){float f=float(i),r=sqrt(f/28.),a=f*2.39996;vec2 o=vec2(cos(a),sin(a))*r*uA*.011*vec2(uR.y/uR.x,1.);vec2 p=v+o;float d=z(p),c=d>d0?min(coc(d),c0):coc(d);float k=smoothstep(r*uA-.12,r*uA+.04,c)*step(.001,uA);s+=min(max(texture2D(tDiffuse,p).rgb,vec3(0.)),vec3(6.))*k;w+=k;}gl_FragColor=vec4(s/w,1.);}` }); this.dof.material.depthTest = this.dof.material.depthWrite = false; this.dof.enabled = false; const dr = this.dof.render.bind(this.dof); this.dof.render = (r, wb, rb, ...x) => { this.dof.uniforms.tDepth.value = rb.depthTexture; dr(r, wb, rb, ...x); }; e.insertPass(this.dof, 1);
    this.fx = new ShaderPass({
      uniforms: { tDiffuse: { value: null }, uT: { value: 0 }, uP: { value: 0 }, uK: { value: 0 } }, vertexShader: 'varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: `uniform sampler2D tDiffuse;uniform float uT,uP,uK;varying vec2 v;float h(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453);}
      void main(){vec2 d=v-.5;float r=dot(d,d);float a=.0012+.012*uP+.0014*uK;vec3 c=vec3(texture2D(tDiffuse,v-d*a*(1.+r*4.)).r,texture2D(tDiffuse,v).g,texture2D(tDiffuse,v+d*a*(1.+r*4.)).b);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.08+.12*uK);c=mix(c,c*c*(3.-2.*c),.25+.2*uK);c*=1.-smoothstep(.12,.62,r)*(.5+.25*uK);c+=(h(v*913.+uT)-.5)*.028;gl_FragColor=vec4(c,1.);}` }); e.addPass(this.fx);
  }
  resize() { this.detail.resize(); this.camera.aspect = innerWidth / Math.max(1, innerHeight); this.camera.updateProjectionMatrix(); if (!this.dir.active && !this.moved) this.view(this.pov, true); }
  view(c, snap) { this.pov = c; const z = c === 'b' ? -1 : 1, low = this.markMode === 'base' ? 1 : 0, k = clamp(1.55 / this.camera.aspect, 1, 2.7) * (1.1 + .02 * low), plain = this.world && this.world.isPlain, p = plain ? V3(0, 25.0 * k, z * (2.2 * k)) : V3(0, 18.7 * k, z * (11.4 * k + .75)), tg = V3(0, 0, z * (plain ? .35 : 1.15)); if (snap) { this.controls.target.copy(tg); this.camera.position.copy(p); this.controls.update(); return; } const t0 = this.controls.target.clone(), me = this.flight = {}; this.zoomBy = 0; const a = new THREE.Spherical().setFromVector3(this.camera.position.clone().sub(this.controls.target)), b = new THREE.Spherical().setFromVector3(p.clone().sub(tg)); let dt = b.theta - a.theta; dt = Math.atan2(Math.sin(dt), Math.cos(dt)); if (Math.abs(dt) > 3) dt = Math.abs(dt); const s = new THREE.Spherical(); this.flying = true; this.dir.tw(.9, q => { if (this.dir.active || this.flight !== me) return; s.set(a.radius + (b.radius - a.radius) * q, a.phi + (b.phi - a.phi) * q, a.theta + dt * q); this.controls.target.lerpVectors(t0, tg, q); this.camera.position.setFromSpherical(s).add(this.controls.target); }).then(() => { if (this.flight === me) this.flying = false; }); }
  // ---- free camera: zoom goes to whatever is under the pointer; nothing pulls it back but home()
  home() { this.moved = false; this.view(this.pov); }
  steer() { this.moved = true; this.flight = null; this.flying = false; }
  /** What the pointer is on: a figure, else the deck; null over open sky. */
  aim(x, y) { const n = new THREE.Vector2(x / innerWidth * 2 - 1, 1 - y / innerHeight * 2), r = new THREE.Raycaster(); r.setFromCamera(n, this.camera); const h = r.intersectObjects(this.pieces.filter(p => !p.dead).map(p => p.hit), false)[0]; if (h) return h.point; const g = r.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3()); return g && Math.max(Math.abs(g.x), Math.abs(g.z)) < 16 ? g : null; }
  zoom(k, x = innerWidth / 2, y = innerHeight / 2) { if (this.dir.active) return; this.steer(); this.zoomAt = this.aim(x, y) || this.controls.target.clone(); this.zoomBy = clamp((this.zoomBy || 0) + k, -1.6, 1.6); }
  _free(r) {
    const C = this.camera.position, T = this.controls.target, K = this.keys; this.controls.enabled = !this.dir.active; if (this.dir.active) { this.zoomBy = 0; K.clear(); return; }
    if (Math.abs(this.zoomBy || 0) > 1e-3) { const q = this.zoomBy * (1 - Math.exp(-r * 13)); this.zoomBy -= q; const P = this.zoomAt, d = C.distanceTo(P), D = C.distanceTo(T), f = clamp(Math.exp(q), q < 0 ? Math.min(1, Math.max(1.1 / d, 1.02 / D)) : 1, q > 0 ? Math.max(1, 60 / D) : 1); C.sub(P).multiplyScalar(f).add(P); T.sub(P).multiplyScalar(f).add(P); }
    if (K.size) { const v = V3((K.has('ArrowRight') ? 1 : 0) - (K.has('ArrowLeft') ? 1 : 0), 0, (K.has('ArrowDown') ? 1 : 0) - (K.has('ArrowUp') ? 1 : 0)), yaw = Math.atan2(C.x - T.x, C.z - T.z); v.applyAxisAngle(V3(0, 1, 0), yaw).multiplyScalar(r * clamp(C.distanceTo(T) * .75, 2.5, 16)); C.add(v); T.add(v); }
    const x = clamp(T.x, -13, 13) - T.x, y = clamp(T.y, 0, 2.6) - T.y, z = clamp(T.z, -13, 13) - T.z; if (x || y || z) { const o = V3(x, y, z); T.add(o); C.add(o); }
  }
  // ------------------------------------------------------------ highlights
  _highlights() {
    this.hl = new THREE.Group(); this.scene.add(this.hl); const tex = fn => { const [c, g] = canvas(128); fn(g); return canvasTex(c); }, mk = (t, col) => new THREE.MeshBasicMaterial({ map: t, color: new THREE.Color(col), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -8 });
    const frame = tex(g => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.strokeRect(8, 8, 112, 112); const q = g.createRadialGradient(64, 64, 20, 64, 64, 80); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(1, 'rgba(255,255,255,.4)'); g.fillStyle = q; g.fillRect(8, 8, 112, 112); }), dot = tex(g => { g.fillStyle = 'rgba(0,0,0,.55)'; g.beginPath(); g.arc(64, 64, 27, 0, 7); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.arc(64, 64, 20, 0, 7); g.fill(); }), aim = tex(g => { g.strokeStyle = '#fff'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 48, 0, 7); g.stroke(); g.lineWidth = 7; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2; g.beginPath(); g.moveTo(64 + Math.cos(a) * 34, 64 + Math.sin(a) * 34); g.lineTo(64 + Math.cos(a) * 62, 64 + Math.sin(a) * 62); g.stroke(); } }), fill = tex(g => { g.fillStyle = 'rgba(255,255,255,.3)'; g.fillRect(4, 4, 120, 120); });
    this.hm = { sel: mk(frame, 0xffd060), move: mk(dot, 0xffd878), cap: mk(aim, 0xff3020), last: mk(fill, 0xe0a840), check: mk(frame, 0xff2010), hover: mk(frame, 0xffffff), good: mk(frame, 0x40ff70), target: mk(aim, 0x38bdf8) }; this.hm.good.color.multiplyScalar(1.8); this.hm.target.color.multiplyScalar(1.7); this.hm.sel.color.multiplyScalar(1.6); this.hm.cap.color.multiplyScalar(2); this.hm.check.color.multiplyScalar(2.4); this.hg = new THREE.PlaneGeometry(1.94, 1.94).rotateX(-Math.PI / 2); this.hover = new THREE.Mesh(this.hg, this.hm.hover); this.hover.renderOrder = 5; this.hover.visible = false; this.scene.add(this.hover);
  }
  /** A glowing arrow that swoops over the crew's heads from one square to another. */
  arrow(from, to) {
    const a = sqToPos(from).setY(.35), b = sqToPos(to).setY(.12), d = a.distanceTo(b), mid = a.clone().lerp(b, .5).setY(1.5 + d * .14), c = new THREE.QuadraticBezierCurve3(a, mid, b), stop = 1 - .5 / (d + 1), end = c.getPoint(stop), dir = b.clone().sub(end).normalize(), g = new THREE.Group();
    const pts = Array.from({ length: 25 }, (_, i) => c.getPoint(i / 24 * stop)), m = this.arrowMat ||= new THREE.MeshBasicMaterial({ color: new THREE.Color(.35, 1.5, .45), transparent: true, opacity: .9, depthWrite: false });
    const shaft = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 28, .065, 8), m), head = new THREE.Mesh(new THREE.ConeGeometry(.24, .6, 14), m);
    head.position.copy(end).addScaledVector(dir, .25); head.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir); shaft.onBeforeRender = () => { m.opacity = .78 + .2 * Math.sin(performance.now() / 260); }; g.add(shaft, head); g.renderOrder = 5; g.arrow = true; this.hl.add(g);
  }
  /** Late in the game, in check, or well behind: when the pirate king lights up. */
  /** Pirates' lead, in pawns. */
  lead() { const k = this.chess.history().length; if (this.leadAt !== k) { this.leadAt = k; let n = 0; for (const r of this.chess.board()) for (const s of r) if (s) n += (s.color === 'w' ? 1 : -1) * (VAL[s.type] || 0); this.leadIs = n; } return this.leadIs; }
  trouble() { const c = this.chess; if (!this.started || this.over) return false; let w = 0, b = 0, heavy = 0; for (const r of c.board()) for (const s of r) if (s) { const v = VAL[s.type]; s.color === 'w' ? w += v : b += v; if (s.type !== 'p') heavy += v; } return heavy <= 20 || b - w >= 3 || (c.turn() === 'w' && c.inCheck()); }
  /** A run of gold ripples along a move, like a boat's wake. */
  wake(m) { const a = sqToPos(m.from), b = sqToPos(m.to), ep = this.epoch; for (let i = 0; i <= 5; i++) setTimeout(() => { if (ep === this.epoch) this.vfx.ring(a.clone().lerp(b, i / 5).setY(.08), 0xffc44a, i === 5 ? 2.2 : .9, i === 5 ? .65 : .45); }, i * 60); }
  /** A medal that spins up over the piece that just moved. */
  badge(sq, glyph, kind) { this.words.medal(sqToPos(sq), glyph, kind); }
  paint() { for (const o of this.hl.children) if (o.arrow) o.children.forEach(x => x.geometry.dispose()); this.hl.clear(); const q = (sq, k, y = .03) => { const m = new THREE.Mesh(this.hg, this.hm[k]); m.position.copy(sqToPos(sq)).setY(y); m.renderOrder = 4; this.hl.add(m); }; if (this.lastMove) { q(this.lastMove.from, 'last', .022); q(this.lastMove.to, 'last', .022); } const rv = this.marksRv; if (rv) { for (const s of rv.bad || []) q(s, 'check', .032); for (const s of rv.good || []) q(s, 'good', .038); for (const s of rv.target || []) q(s, 'target', .041); if (rv.good && rv.good.length === 2) this.arrow(...rv.good); } if (this.chess.inCheck()) { const k = this.find('k', this.chess.turn()); k && q(k, 'check', .034); } if (this.sel) { q(this.sel, 'sel'); for (const m of this.targets) q(m.to, m.captured ? 'cap' : 'move', .036); } if (this.board2d) this.board2d.render(); }
  find(t, c) { for (const r of this.chess.board()) for (const s of r) if (s && s.type === t && s.color === c) return s.square; }
  // ------------------------------------------------------------ pieces
  at(sq) { return this.pieces.find(p => p.sq === sq && !p.dead); }
  /** Whose voice a clip is, and which figure that is: the one nearest the camera. */
  speaker(name) { const key = { c_: 'wk', g_: 'bk', q_: 'wq', e_: 'bq' }[name.slice(0, 2)]; let best = null, d = Infinity; for (const p of Piece.all) if (p.key === key && p.root.visible && !p.gone.has('head')) { const q = p.pos.distanceTo(this.camera.position); if (q < d) { d = q; best = p; } } return best; }
  /** Which pawn stands where: they keep their name and face wherever the game takes them. */
  roll() { const at = {}, H = this.chess.history({ verbose: true }); for (const f of 'abcdefgh') { at[f + 2] = at[f + 7] = 'abcdefgh'.indexOf(f); } for (const m of H) { const w = at[m.from]; delete at[m.from]; delete at[m.to]; if (m.piece === 'p' && !m.promotion && w !== undefined) at[m.to] = w; } return at; }
  spawn(c, t, sq) { const p = new Piece(this.scene, c, t, t === 'p' ? (this.crew ||= this.roll())[sq] ?? 'abcdefgh'.indexOf(sq[0]) : undefined); p.born = this.career.home(sq); p.place(sq); p.symbol(this.marksOn === false ? 'off' : this.markMode, this.marksOn !== false, this.markMode === 'off', this.markMode === 'classic'); this.pieces.push(p); this.chest?.dress(p); return p; }
  marks(v) { this.marksOn = v; const classic2d = this.markMode === 'classic'; for (const p of this.pieces) p.symbol(v ? this.markMode : 'off', v, this.markMode === 'off', classic2d); this.gibs.board = v; this.world.playLight(v); this.hl.visible = v; if (this.board2d) { this.board2d.setMode(classic2d, this.world.level); this.board2d.setCutscene(!v); } }
  /** Hide or show every panel. The board, pop-ups and kill-cam titles stay. */
  bare(on) { document.body.classList.toggle('bare', on); if (document.activeElement) document.activeElement.blur(); }
  reframe() { if (!this.moved && !this.dir.active && !this.endings.on) this.view(this.pov); }
  setMarks(m) { this.markMode = m; $('marks').value = m; this.marks(this.marksOn !== false); }
  /** Make the 3D cast match the rules engine exactly. */
  sync() { this.crew = null; this.career.update(this.chess.history({ verbose: true })); if (!this.chess.history().length) this.bonds.clear(); const want = {}; for (const r of this.chess.board()) for (const s of r) if (s) want[s.square] = s; this.pieces = this.pieces.filter(p => { const w = want[p.sq]; if (!p.dead && w && w.type === p.type && w.color === p.color) { delete want[p.sq]; p.busy = false; p.place(p.sq); p.resetPose(); p.root.visible = true; return true; } if (!p.dead) p.dispose(); return false; }); for (const k in want) this.spawn(want[k].color, want[k].type, k); wearAll(this.pieces, this.career.live); }
  setup() { this.salts?.reset(); this.hearts?.reset(); this.rivals?.reset(); this.sync(); this.roster.draw(); this.marks(true); this.paint(); this.refresh(); }
  async newGame(mode = this.mode) { this.epoch++; this.quips.hush(); if (this.dir.active) { this.dir.skip(); while (this.dir.active) await new Promise(r => setTimeout(r, 30)); } this.dir.turns = {}; this.mode = mode; this.thinking = false; this.chess = new Chess(); this.career.begin(mode); this.grudges.clear(); this.replay.clear(); this.engine.resetMatch(); this.kills = { w: [], b: [] }; this.sel = this.lastMove = null; this.over = false; this.busy = false; $('log').replaceChildren(); this.endings.restore(); this.gibs.clear(); this.cleanup?.reset(); this.vfx.clear(); this.world.reset(); this.pieces.forEach(p => p.dispose()); this.pieces = []; this.setup(); this.moved = false; this.view(mode === 'b' ? 'b' : 'w'); this.audio.setStage(0); $('over').hidden = true; if (!this.rival.off) { $('rv-review').hidden = true; $('rv-score').textContent = ''; this.rival.close(); this.rival.begin(); } this.chest.begin(); setTimeout(() => { if (!this.endings.on) this.endings.prepare(); }, 60); this.next(); }
  /** Online: start as this side, with any moves already made set out on the board. */
  async begin(color, moves, end) {
    this.audio.start(); this.started = true; $('start').hidden = true; this.endings.force = end; await this.newGame(color); if (!moves.length) return;
    for (const m of moves) { const r = this.chess.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); if (r.captured) this.kills[r.color].push(r.captured); this.lastMove = r; } this.setup(); this.audio.setStage(this.kills.w.length + this.kills.b.length >= 3 ? 1 : 0); if (this.chess.isGameOver()) this.finish();
  }
  /** Back to the start screen. */
  quit() { $('over').hidden = true; $('go').textContent = 'Draw blades'; const st = document.querySelector('[name=mode][value=study]'), now = document.querySelector('[name=mode]:checked'); if (now.value === 'o') (st.disabled ? document.querySelector('[name=mode][value=w]') : st).checked = true; this.newGame('2'); $('start').hidden = false; }
  // ------------------------------------------------------------ turns
  human() { return this.mode === '2' || this.mode === this.chess.turn(); }
  async next() {
    if (this.net && this.net.on) { this.refresh(); return this.net.pump(); } if (!this.started || this.over || this.busy || this.human()) return; const ep = this.epoch; this.thinking = true; this.refresh(); const t = performance.now(); let u = null; if (this.rival.on) { u = await this.rival.best(); if (u === false) { if (ep === this.epoch) this.thinking = false; return; } } if (!u) u = await this.engine.best(this.chess.fen(), this.level, this.chess.history().length); if (!u || u === '(none)') u = fallbackMove(this.chess); const left = 450 - (performance.now() - t); if (left > 0) await new Promise(r => setTimeout(r, left)); if (ep === this.epoch) this.thinking = false; if (ep !== this.epoch || !u) return this.refresh(); await this.play({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
  }
  async play(mv) {
    if (this.puzzles?.active) return this.puzzles.play(mv);
    if (this.busy || this.over) return false; let m; try { m = this.chess.move(mv); } catch { return false; } this.rival.future = []; this.net.local(m, this.chess.history().length); this.busy = true; this.quips.hush(); this.sel = null; this.marksRv = null; this.hover.visible = false; this.lastMove = m; this.hl.clear(); const ep = this.epoch; this.refresh(); try { await this.animate(m); } catch (e) { console.error(e); } if (ep !== this.epoch) return true; this.busy = false; this.sync(); this.paint(); this.after(m); return true;
  }
  async animate(m) {
    const A = this.at(m.from), to = sqToPos(m.to); if (!A) return; const vs = m.isEnPassant() ? m.to[0] + m.from[1] : m.to, Vv = m.captured ? this.at(vs) : null; if (Vv) { const key = A.key + '>' + Vv.key; this.kills[m.color].push(m.captured); const due = this.grudges.claim(A); if (due?.id && this.audio.ctx) this.audio._quip(due.id); this.replay.note(this.chess.history().length, A, Vv, m, due); await this.dir.play(A, Vv, to, due); this.grudges.lost(Vv, this.pieces, this.bonds.ring(Vv.color)); this.logKill(A, Vv, m); this.gore_(); this.career.update(this.chess.history({ verbose: true })); this.bonds.fell(Vv, A, this.pieces); this.hearts.after(A, Vv); this.rivals.after(A, Vv); this.roster.draw(); } else await this.dir.move(A, to); A.sq = m.to;
    if (m.isKingsideCastle() || m.isQueensideCastle()) { const r = m.to[1], R = this.at((m.isKingsideCastle() ? 'h' : 'a') + r); if (R) { const d = (m.isKingsideCastle() ? 'f' : 'd') + r; await this.dir.move(R, sqToPos(d)); R.sq = d; } }
    if (m.promotion) {
      const key = m.color + m.promotion, swap = () => { A.dispose(); this.pieces.splice(this.pieces.indexOf(A), 1); return this.spawn(m.color, m.promotion, m.to); }, n = Math.min(5, 1 + this.pieces.filter(p => p.key === key && !p.dead).length), line = ENCORES[key]?.[n - 1]; if (line && this.audio.ctx) this.audio._quip(`${key}_up${n}`);
      await this.dir.promote(A, swap, `${NAMES[key]} ${m.promotion === 'r' ? 'is raised' : 'rises'}`, N => { if (line) this.audio.quip(`${key}_up${n}`, N); return line; });
    }
  }
  after(m) {
    this.puzzles?.plain(m);
    const c = this.chess, t = c.turn(); if (!this.rival.reviewing) this.career.save(c.history().length); this.refresh(); this.rival.moved(); const kills = this.kills.w.length + this.kills.b.length; let heavy = 0; for (const r of c.board()) for (const s of r) if (s && s.type !== 'p') heavy += VAL[s.type]; this.audio.setStage(c.isGameOver() || heavy <= 20 ? 2 : kills >= 3 ? 1 : 0);
    if (m.captured && 'qr'.includes(m.captured)) this.audio.say(m.color === 'w' ? 'g_loss' : 'c_loss'); if (c.isGameOver()) return this.finish(); if (c.inCheck()) { this.world.check(sqToPos(this.find('k', t))); this.audio.say(m.color === 'w' ? 'c_check' : 'g_check', 1); } this.next();
  }
  /** res: how an online match ended early, by resignation or agreement. */
  async finish(res) {
    if (this.over) return; if (!res) this.rival.over(); const c = this.chess, ep = this.epoch, by = res ? 'surrender' : 'checkmate'; if (this.level === CALICO && 'wb'.includes(this.mode) && !this.rival.study) { const loser = res ? res.loser : (c.isCheckmate() ? c.turn() : null); this.engine.finishMatch(loser ? (loser !== this.mode ? 1 : 0) : 0.5); } this.weatherLoser = res ? res.loser : c.isCheckmate() ? c.turn() : null; this.over = true; this.refresh(); this.net._panel(); this.chest.finish(res ? res.loser : c.isCheckmate() ? c.turn() : null); let t, x; if (res ? res.loser : c.isCheckmate()) {
      const L = res ? res.loser : c.turn(), K = this.at(this.find('k', L)); this.busy = true; const won = L === 'b', dead = this.kills.w.length + this.kills.b.length, n = Math.max(1, Math.ceil(c.history().length / 2)); let E = null; if (won) E = await this.endings.play(K); else await this.endings.hang(K); this.pieces = this.pieces.filter(p => p !== K); this.busy = false; if (ep !== this.epoch) return; if (!won) this.audio.say('g_win', 1);
      t = won ? E.title : 'Rule, Britannia'; x = won ? `The Crimson Tide wins by ${by} in ${n} move${n > 1 ? 's' : ''}. ${E.text} ${this.endings.bag.seen.length} of ${ENDINGS.length} endings discovered.` : `The Royal Navy wins by ${by} in ${n} move${n > 1 ? 's' : ''}. ${dead} dead, and Captain Calico hung over the sea ${CUTS[this.endings.gal?.fate]?.text || 'for a while'}. He was last seen swimming.`;
    }
    else { t = 'Dead in the Water'; x = res ? 'The captains shake hands. A draw is agreed.' : c.isStalemate() ? 'Stalemate. No legal move, no victor.' : c.isInsufficientMaterial() ? 'Draw. Too few left alive to finish it.' : c.isThreefoldRepetition() ? 'Draw by threefold repetition.' : 'Draw by the fifty-move rule.'; } $('otitle').textContent = t; $('otext').textContent = x; this.replay.offer(); $('over').hidden = false; this.words.say('title', t, $('otitle')); $('again').focus(); this.chest.announce();
  }
  async undo() { if (this.rival.reviewing) return; this.bonds.clear(); this.grudges.clear(); this.rival.settle(false); this.marksRv = null; if (this.net.on || this.busy || !this.chess.history().length) return; this.epoch++; this.thinking = false; if (this.engine.wait) this.engine.send('stop'); this.chest.backs++; const undone = [], back = () => { const m = this.chess.undo(); if (m) undone.unshift(m); if (m && m.captured) this.kills[m.color].pop(); return m; }; back(); if (this.mode !== '2' && this.mode !== '0' && !this.human() && this.chess.history().length) back(); this.rival.future.push(undone); this.replay.trim(this.chess.history().length); this.over = false; $('over').hidden = true; if (this.endings.on) { this.endings.restore(); this.view(this.pov); } this.sel = null; const h = this.chess.history({ verbose: true }); this.lastMove = h[h.length - 1] || null; this.setup(); this.audio.sfx('select'); if (this.mode !== '0') this.next(); }
  // ------------------------------------------------------------ input
  _input() {
    const el = this.renderer.domElement, ray = new THREE.Raycaster(), n = new THREE.Vector2(), pl = new THREE.Plane(V3(0, 1, 0), 0), hit = V3(); this.pickSq = (x, y) => { n.set(x / innerWidth * 2 - 1, -(y / innerHeight) * 2 + 1); ray.setFromCamera(n, this.camera); const g = ray.ray.intersectPlane(pl, hit) ? posToSq(hit) : null; if (this.sel && g && this.targets.some(m => m.to === g)) return g; const h = ray.intersectObjects(this.pieces.map(p => p.hit), false)[0]; return h ? h.object.userData.piece.sq : g; };
    let d = null; el.addEventListener('pointerdown', e => d = { x: e.clientX, y: e.clientY, ok: e.isPrimary && e.button === 0 }); el.addEventListener('pointerup', e => { if (d && d.ok && Math.hypot(e.clientX - d.x, e.clientY - d.y) < 7) this.click(this.pickSq(e.clientX, e.clientY)); d = null; }); this.keys = new Set(); el.addEventListener('wheel', e => { e.preventDefault(); e.stopImmediatePropagation(); this.zoom(clamp(e.deltaY * (e.deltaMode === 1 ? 33 : 1) * (e.ctrlKey ? .01 : .0022), -.5, .5), e.clientX, e.clientY); }, { capture: true, passive: false }); addEventListener('keyup', e => this.keys.delete(e.key)); addEventListener('blur', () => this.keys.clear());
    el.addEventListener('pointermove', e => { if (d && !this.dir.active && Math.hypot(e.clientX - d.x, e.clientY - d.y) >= 7) this.steer(); if (d || this.busy || !this.started) { this.hover.visible = false; return; } const s = this.pickSq(e.clientX, e.clientY), p = s && this.at(s), ok = s && this.human() && !this.over && ((p && p.color === this.chess.turn()) || (this.sel && this.targets.some(m => m.to === s))); this.hover.visible = !!ok; el.style.cursor = ok ? 'pointer' : 'grab'; if (ok) this.hover.position.copy(sqToPos(s)).setY(.04); });
    addEventListener('keydown', e => { if (e.target.matches('input,select,textarea') || e.ctrlKey || e.metaKey || e.altKey) return; if (e.code === 'Space' && this.dir.active) { e.preventDefault(); this.dir.skip(); } else if (e.target.matches('button')) return; else if (e.key === 'u') this.rival.takeBack(); else if (e.key === 'y') this.rival.forward(); else if (e.key === 'f') this.flip(); else if (e.key === 'c') this.home(); else if (e.key.startsWith('Arrow')) { e.preventDefault(); if (!this.dir.active) { this.steer(); this.keys.add(e.key); } } else if ('+=-_'.includes(e.key)) this.zoom('+='.includes(e.key) ? -.3 : .3); else if (e.key === 'h') { if (this.started && $('start').hidden) this.bare(!document.body.classList.contains('bare')); } else if (e.key === 'm') { const o = ['head', 'base', 'off', 'classic']; this.setMarks(o[(o.indexOf(this.markMode) + 1) % 4]); this.reframe(); this.saveSettings(); } else if (e.key === 'Escape') { this.sel = null; this.paint(); } });
  }
  click(sq) { if (!this.started || this.busy || this.over || !this.human()) return; if (this.sel && sq) { const ms = this.targets.filter(m => m.to === sq); if (ms.length) return this.order(ms); } const p = sq && this.chess.get(sq); if (p && p.color === this.chess.turn() && sq !== this.sel) { this.sel = sq; this.targets = this.chess.moves({ square: sq, verbose: true }); this.audio.sfx('select'); this.quips.pick(this.at(sq), this.chess.history().length); } else this.sel = null; this.paint(); }
  async order(ms) { let pr; if (ms[0].promotion) { pr = await this.askPromo(ms[0].color); if (!pr) return; } return this.play({ from: ms[0].from, to: ms[0].to, promotion: pr }); }
  askPromo(c) { return new Promise(r => { const b = $('promos'); b.replaceChildren(...['q', 'r', 'b', 'n'].map(t => { const x = document.createElement('button'); x.innerHTML = `<big>${GL[t] + V}</big>${NAMES[c + t]}`; x.onclick = () => { $('promo').hidden = true; r(t); }; return x; })); $('promo').hidden = false; b.firstChild.focus(); }); }
  flip() { this.moved = false; this.view(this.pov === 'w' ? 'b' : 'w'); if (this.board2d) this.board2d.render(); }
  // ------------------------------------------------------------ HUD
  _hud() {
    const save = () => { try { localStorage.setItem('bb', JSON.stringify({ vol: this.audio.vol, gore: $('gore').value, kc: $('kc').value, lvl: this.level, q: $('quality').value, q2: 1, deck: this.world.level, marks: this.markMode, talk: this.quips.talk, fidget: this.antics.pace, caps: $('caps').value })); } catch { /* private mode */ } }; let s = {}; try { s = JSON.parse(localStorage.getItem('bb') || '{}'); } catch { /* ignore */ }
    if (s.vol) Object.assign(this.audio.vol, s.vol); if (s.gore) $('gore').value = s.gore; if (s.kc) $('kc').value = s.kc; $('caps').value = s.caps === 'on' ? 'on' : 'off'; const caps = () => document.body.classList.toggle('nocap', $('caps').value === 'off'); caps(); $('caps').onchange = () => { caps(); save(); }; if (['off', 'some', 'lots'].includes(s.talk)) this.quips.talk = s.talk; $('talk').value = this.quips.talk; if (['lively', 'calm', 'off'].includes(s.fidget)) this.antics.pace = s.fidget; $('fidget').value = this.antics.pace; $('fidget').onchange = e => { this.antics.pace = e.target.value; save(); }; $('talk').onchange = e => { this.quips.talk = e.target.value; this.quips.next = performance.now() + 1500; if (e.target.value === 'off') this.quips.hush(); save(); }; if (s.lvl !== undefined) { $('lvl').value = s.lvl; this.level = +s.lvl; } $('quality').value = s.q === 'low' ? 'light' : !s.q || s.q === 'high' && !s.q2 ? 'auto' : s.q; this.setMarks(['head', 'base', 'off', 'classic'].includes(s.marks) ? s.marks : 'head'); const validDecks = ['p', 'n', 'c_classic', 'c_pirate', 'c_navy']; const deck = (v, userPick = false) => { const wasPlain = this.world.isPlain; this.world.setLevel(v); this.bloom.strength = this.world.isPlain ? .08 : v === 'n' ? .3 : .42; $('deck').value = v; const rad = document.querySelector(`[name=deck][value="${v}"]`); if (rad) rad.checked = true; if (userPick && v === 'c_classic') this.setMarks('classic'); else if (userPick && !this.world.isPlain && this.markMode === 'classic') this.setMarks('head'); else this.marks(this.marksOn !== false); if (userPick && wasPlain !== this.world.isPlain) { this.moved = false; this.view(this.pov); } }; deck(validDecks.includes(s.deck) ? s.deck : 'p'); $('deck').onchange = e => { deck(e.target.value, true); e.target.blur(); save(); }; for (const r of document.querySelectorAll('[name=deck]')) r.onchange = () => { deck(r.value, true); save(); }; this.setGore($('gore').value); this.dir.speedMode = $('kc').value; this.setQuality($('quality').value);
    $('new').onclick = () => { $('start').hidden = false; $('go').focus(); }; $('undo').onclick = () => this.rival.takeBack(); $('flip').onclick = () => this.flip(); $('pgn').onclick = async () => { const c = this.chess; c.setHeader('Event', "Blood & Brine: Calico's Reckoning"); c.setHeader('White', 'The Crimson Tide'); c.setHeader('Black', 'The Royal Navy'); const t = c.pgn(), b = $('pgn'); try { await navigator.clipboard.writeText(t); b.textContent = 'Copied'; } catch { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([t], { type: 'text/plain' })); a.download = 'blood-and-brine.pgn'; a.click(); b.textContent = 'Downloaded'; } setTimeout(() => b.textContent = 'Copy', 1500); };
    $('gore').onchange = e => { this.setGore(e.target.value); save(); }; $('kc').onchange = e => { this.dir.speedMode = e.target.value; save(); }; $('lvl').onchange = e => { this.level = +e.target.value; save(); this.rival.panel(); }; $('quality').onchange = e => { this.setQuality(e.target.value); save(); }; $('marks').onchange = e => { this.setMarks(e.target.value); this.reframe(); e.target.blur(); save(); }; this.saveSettings = save;
    $('home').onclick = () => { this.home(); $('home').blur(); }; $('hide').onclick = () => this.bare(true); $('show').onclick = () => this.bare(false);
    $('more').onclick = () => { const d = $('drawer'); d.hidden = !d.hidden; $('more').setAttribute('aria-expanded', !d.hidden); }; $('v-chat').oninput = e => this.net.volume(+e.target.value); for (const k of ['master', 'music', 'sfx', 'voice']) { const i = $('v-' + k); i.value = this.audio.vol[k]; i.oninput = () => { this.audio.setVol(k, +i.value); save(); }; } $('score').onchange = e => { this.audio.setMode(e.target.value); $('stems').hidden = e.target.value !== 'custom'; }; for (const i of document.querySelectorAll('[data-stem]')) i.onchange = () => i.files[0] && this.audio.loadStem(+i.dataset.stem, i.files[0]).catch(() => { i.value = ''; alertLine('That file could not be decoded as audio.'); }); const alertLine = t => { $('status').textContent = t; };
    $('go').onclick = () => { this.audio.start(); $('start').hidden = true; if (document.querySelector('[name=mode]:checked').value === 'o') return this.net.enter(); this.started = true; let m = document.querySelector('[name=mode]:checked').value; if (m === 'study' || m === 'three') { m = document.querySelector('[name=side]:checked').value; $('lvl').value = this.level = CALICO; save(); } else if (this.level === CALICO) { $('lvl').value = this.level = 2; save(); } this.newGame(m); }; $('again').onclick = () => { if (this.net.on) return this.net.rematch(); $('over').hidden = true; this.newGame(); }; $('look').onclick = () => { $('over').hidden = true; if (this.endings.on) { this.endings.restore(); this.dir.marks(true); this.view(this.pov); } }; $('skip').onclick = () => { this.dir.skip(); $('skip').blur(); };
    $('order').onsubmit = async e => { e.preventDefault(); const i = $('san'); if (!this.started || !this.human() || this.busy) return; const ok = await this.play(i.value.trim()); i.classList.toggle('bad', !ok); if (ok) i.value = ''; }; $('san').oninput = () => $('san').classList.remove('bad');
  }
  setGore(v) { this.goreLevel = v; const b = v === 'brutal'; this.vfx.gore = b ? 1 : .22; this.world.decals.on = b; this.world.decals.bloodL.m.visible = b; this.gibs.max = b ? (this.cleanup?.on === false ? 170 : 90) : 0; if (!b && this.cleanup?.on === false) this.cleanup.set(true); if (!b) this.gibs.trim(); }
  gore_() { if (this.goreLevel !== 'brutal') setTimeout(() => this.gibs.trim(), 2500); }
  setQuality(v) { $('quality').value = this.detail.set(v); }
  killcam(on, title, A, Vv) { document.body.classList.toggle('kc', on); $('skip').hidden = !on || this.dir.speedMode === 'skip'; this.fx.uniforms.uK.value = on ? 1 : 0; if (this.board2d) this.board2d.setCutscene(on); if (on) { $('killtitle').firstChild.textContent = title; $('killtitle').lastChild.textContent = typeof Vv === 'string' ? Vv : A ? `${NAMES[A.key]} takes ${NAMES[Vv.key]}` : `${NAMES[Vv.key]} ${Vv.color === 'w' ? 'hangs for piracy' : 'is lost to the deep'}`; } }
  logKill(A, Vv, m) { const l = document.createElement('li'), b = document.createElement('b'); b.textContent = (killOf(A) || [EXECUTIONS[A.key]])[0]; l.append(b, `${NAMES[A.key]} took ${NAMES[Vv.key]} on ${m.to}`); $('log').prepend(l); while ($('log').children.length > 6) $('log').lastChild.remove(); }
  refresh() {
    const c = this.chess, t = c.turn(), b = $('banner'); b.className = (t === 'b' ? 'b' : '') + (c.inCheck() && !this.over ? ' check' : ''); $('turn').textContent = this.over ? 'The battle is over' : t === 'w' ? 'The Crimson Tide' : 'The Royal Navy'; const nm = ['Powder Monkey', 'Deckhand', 'Boatswain', 'Captain', 'Kraken', 'Captain Calico'][this.level]; const calTag = this.rival && this.rival.up && this.rival.skillLabel ? `Calico (${this.rival.skillLabel.replace('Matched: ', '')})` : `Calico (~${this.engine.matchedElo} Elo)`; $('status').textContent = !this.started ? '' : this.over ? '' : (c.inCheck() ? 'Check! ' : '') + (this.thinking ? this.level === CALICO ? `${calTag} is plotting…` : `Stockfish (${nm}) is plotting…` : this.net && this.net.on ? this.net.status(this.human()) : this.human() ? 'Your orders?' : '');
    const mat = { w: 0, b: 0 }; for (const r of c.board()) for (const s of r) if (s) mat[s.color] += VAL[s.type]; const d = mat.w - mat.b; $('mw').textContent = `${this.kills.w.length} killed${d > 0 ? '  +' + d : ''}`; $('mb').textContent = `${this.kills.b.length} killed${d < 0 ? '  +' + -d : ''}`; const o = a => [...a].sort((x, y) => VAL[y] - VAL[x]).map(x => GL[x] + V).join(''); $('tw').textContent = o(this.kills.w); $('tb').textContent = o(this.kills.b); $('undo').disabled = !c.history().length;
    const h = c.history(), f = []; this.weather?.mood({ ply: this.puzzles?.active || !this.started ? 0 : h.length, pieces: this.puzzles?.active || !this.started ? 32 : 32 - this.kills.w.length - this.kills.b.length, balance: d, check: c.inCheck(), over: this.over, winner: this.over && this.weatherLoser ? (this.weatherLoser === 'w' ? 'b' : 'w') : null }); h.forEach((x, i) => { if (i % 2 === 0) { const n = document.createElement('i'); n.textContent = i / 2 + 1 + '.'; f.push(n); } const s = document.createElement('span'); s.textContent = x; if (x.includes('x')) s.classList.add('x'); if (i === h.length - 1) s.classList.add('last'); f.push(s); }); $('moves').replaceChildren(...f); $('moves').scrollTop = 1e6; if (this.board2d) this.board2d.render();
  }
  // ------------------------------------------------------------ loop
  frame() {
    const now = performance.now(), raw = (now - this.clock) / 1000, r = Math.min(.05, raw); this.clock = now; this.detail.tick(raw); this.tick(r); const film = this.dir.active && !this.dir.skipping && this.dir.speedMode === 'cinematic' && this.quality !== 'light', u = this.dof.uniforms; u.uA.value += ((film ? 1 : 0) - u.uA.value) * Math.min(1, r * (film ? 5 : 9)); this.dof.enabled = u.uA.value > .02; if (this.dof.enabled) { u.uF.value += ((this.dir.focus || 4) - u.uF.value) * Math.min(1, r * 7); u.uR.value.set(innerWidth, innerHeight); } this.composer.render(r); this.replay.frame(); this.frames = (this.frames || 0) + 1; this.fps += (1 / Math.max(raw, .001) - this.fps) * .04;
  }
  tick(r) { if (Piece.dress()) { for (const p of this.pieces) p.rewear = true; wearAll(this.pieces, this.career.live); } this._free(r); if (!this.dir.active) this.controls.update(); if (this.homeOn !== !!this.moved) document.body.classList.toggle('roam', this.homeOn = !!this.moved); const dt = this.dir.update(r); GLEAM.value += dt; this.gibs.update(dt); this.world.update(dt, r); const c = this.camera.position, g = this.controls.target, yaw = Math.atan2(c.x - g.x, c.z - g.z); for (const p of this.pieces) { p.idle(this.vfx.t); p.turnPlate(yaw); const q = p.pos, y = p.mark.position.y * p.root.scale.y; p.mark.material.opacity = clamp((Math.hypot(c.x - q.x, c.y - y, c.z - q.z) - 2.5) / 2.5, 0, 1); } this.quips.tick(this.camera, this.quipV ||= V3(), this.dir.active || this.endings.on); this.quips.chat(performance.now(), this.pieces, this.lead(), this.hushed = !this.started || this.over || this.busy || this.dir.active || this.endings.on || !!this.rival.playing || !!this.rival.reviewing || !$('start').hidden || document.hidden || (this.audio.ctx && this.audio.ctx.currentTime - this.audio.lastVoice < 5)); this.antics.tick(this.vfx.t, this.pieces, c, this.quality === 'light' || this.dir.active || this.endings.on, this.sel && this.at(this.sel), () => this.trouble()); this.endings.update(dt); this.bonds.tick(r, this.hushed); this.title?.tick(r); this.words?.tick(r); this.salts?.tick(r); this.hearts?.tick(r); this.rivals?.tick(r); for (const q of this.world.life?.fliers?.() || []) q.b.visible = !this.dir.active || q.b.position.distanceToSquared(this.camera.position) > 12 /* nobody flaps across the lens */; this.cleanup?.tick(r); this.drama.tick(r); this.lips.tick(); this.dir.applyCam(r); this.punch = Math.max(0, this.punch - r * 3); this.fx.uniforms.uP.value = this.punch * this.punch; this.fx.uniforms.uT.value = now_(); this.hm.cap.opacity = .7 + .3 * Math.sin(performance.now() * .007); this.vfx.update(dt, innerHeight * this.pr * .5 / Math.tan(this.camera.fov * Math.PI / 360)); }
}
const now_ = () => performance.now() * .001 % 100;
const game = new Game(); window.BB = game; game.puzzles = new Puzzles(game);
