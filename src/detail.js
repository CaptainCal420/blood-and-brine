import * as THREE from 'three';

const levels = ['light', 'medium', 'high'];
const profiles = [
  { pr: .8, pixels: 1350000, samples: 0, bloom: 0, shadow: 512, cadence: 5, grid: 72, particles: .25 },
  { pr: 1, pixels: 2400000, samples: 0, bloom: .5, shadow: 1024, cadence: 2, grid: 128, particles: .6 },
  { pr: 1.5, pixels: Infinity, samples: 4, bloom: 1, shadow: 2048, cadence: 1, grid: 220, particles: 1 }
];

// Install before warm-up so tier switches reuse one ocean program.
const water = `
    if(uLite > .5 && uWh.w == 0.){
      float ripple=texture2D(uN,q*.075+uT*.018).r;
      vec3 water=mix(vec3(.009,.052,.066),vec3(.025,.136,.18),uDay);
      water*=.72+.55*ripple+.38*vH;
      water+=vec3(.14,.21,.25)*(smoothstep(.67,.94,ripple+vD.x*.35)+uFlash);
      float haze=smoothstep(14.,115.,length(cameraPosition-vP));
      gl_FragColor=vec4(mix(water,fogColor,haze),.9+.1*haze);
      return;
    }
`;
function prepareSea(sea) {
  const m = sea.mesh.material, start = 'void main(){ vec2 q=vP.xz;';
  sea.uLite = { value: 0 };
  if (!m.fragmentShader?.includes(start)) return;
  m.uniforms.uLite = sea.uLite;
  m.fragmentShader = 'uniform float uLite;\n' + m.fragmentShader.replace(start, start + water);
}

// One independent window in milliseconds. Only the caller owns session state.
export function decide(times, level, headroom = 0, raised = false) {
  const a = Float64Array.from(times).filter(t => t > 0 && t <= 250);
  let elapsed = 0;
  for (const t of a) elapsed += t;
  if (elapsed < 3500 || a.length < 15) return { level, headroom, raised };
  a.sort();
  const i = levels.indexOf(level), n = a.length, median = (a[n >> 1] + a[(n - 1) >> 1]) * .5;
  headroom = !raised && i < 2 && median < 14 ? headroom + elapsed : 0;
  if (median > (i === 1 ? 38 : 26.5) && i > 0) level = levels[i - 1];
  else if (headroom >= 30000) { level = levels[i + 1]; raised = true; headroom = 0; }
  return { level, headroom, raised };
}

function initial(renderer) {
  try {
    const saved = localStorage.getItem('bb-detail2');
    if (levels.includes(saved)) return saved;
  } catch {}
  if (globalThis.navigator?.hardwareConcurrency <= 4) return 'medium';
  try {
    const gl = renderer.getContext(), ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext && /intel.*(?:\bU?HD\b|iris|integrated|\bXe\b)|Intel\(R\) Graphics|radeon.*(?:vega \d+ graphics|\b[678]\d0M\b)|apple m\d/i.test(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL))) return 'medium';
  } catch {}
  return 'high';
}

export class Detail {
  constructor(game) {
    this.game = game;
    this.auto = initial(game.renderer);
    prepareSea(game.world.sea);
    this.full = game.world.sea.mesh.geometry;
    this.frames = new Float64Array(4096);
    this.raised = false;
    this.reset();
  }
  get level() { return this.current; }
  reset() { this.n = this.elapsed = this.headroom = 0; this.wait = 1.5; }
  set(value) {
    this.mode = value === 'low' ? 'light' : levels.includes(value) ? value : 'auto';
    this.pending = this.mode === 'auto' ? this.auto : this.mode;
    this.reset();
    if (!this.locked()) this.apply();
    return this.mode;
  }
  locked() {
    const g = this.game;
    return g.dir.active || (g.endings.on && !g.over) || (g.over && g.busy);
  }
  apply() {
    const level = this.pending;
    this.pending = null;
    if (level === this.current) return;
    const g = this.game, w = g.world, mesh = w.sea.mesh, p = profiles[levels.indexOf(level)];
    this.current = g.quality = level;
    this.profile = p;
    this.reset();
    for (const rt of [g.composer.renderTarget1, g.composer.renderTarget2]) {
      if (rt.samples !== p.samples) { rt.dispose(); rt.samples = p.samples; }
    }
    const s = w.moon.shadow;
    if (s.mapSize.x !== p.shadow) { s.map?.dispose(); s.map = null; s.mapSize.setScalar(p.shadow); }
    g.renderer.shadowMap.autoUpdate = p.cadence === 1;
    g.renderer.shadowMap.needsUpdate = true;
    this.age = 0;
    g.wash.enabled = g.bloom.enabled = !!p.bloom;
    if (mesh.geometry !== this.full) mesh.geometry.dispose();
    mesh.geometry = level === 'high' ? this.full : new THREE.PlaneGeometry(260, 260, p.grid, p.grid).rotateX(-Math.PI / 2);
    w.sea.uLite.value = level === 'light' ? 1 : 0;
    for (const pool of [g.vfx.drop, g.vfx.smoke, g.vfx.spark]) {
      pool.n = Math.floor(pool.p.count * p.particles);
      pool.i %= pool.n;
      pool.g.setDrawRange(0, pool.n);
    }
    const lite = level === 'light';
    if (!!w.lite !== lite) { w.lite = lite; if (w.lurk) w.kraken.g.visible = false; w.ambient(w.wild); }
    this.scenery();
    if (g.pr) this.resize();
  }
  scenery() {
    const w = this.game.world, far = w.life.far;
    this.deck = w.level;
    far.p.visible = !w.lite && w.level === 'p';
    far.n.visible = !w.lite && w.level === 'n';
    this.game.renderer.shadowMap.needsUpdate = true;
  }
  resize() {
    const g = this.game, p = this.profile, w = Math.max(1, innerWidth), h = Math.max(1, innerHeight);
    g.pr = Math.min(devicePixelRatio, p.pr, Math.sqrt(p.pixels / (w * h)));
    g.renderer.setPixelRatio(g.pr);
    g.renderer.setSize(w, h, false);
    g.composer.setPixelRatio(g.pr);
    g.composer.setSize(w, h);
    if (p.bloom !== 1) g.bloom.setSize(Math.max(2, w * g.pr * p.bloom), Math.max(2, h * g.pr * p.bloom));
    this.reset();
  }
  tick(realDt) {
    const g = this.game, locked = this.locked(), sm = g.renderer.shadowMap;
    if (!locked && this.pending) this.apply();
    if (this.deck !== g.world.level || (g.world.lite || g.world.isPlain) && (g.world.life.far.p.visible || g.world.life.far.n.visible)) this.scenery();
    if (++this.age >= (locked ? Math.min(2, this.profile.cadence) : this.profile.cadence)) { sm.needsUpdate = true; this.age = 0; }
    if (this.mode !== 'auto') return;
    const programs = g.renderer.info.programs.length, changed = this.programs !== programs;
    this.programs = programs;
    if (!g.started || g.over || document.hidden || document.readyState !== 'complete') { this.reset(); return; }
    if (locked || g.busy || changed) { this.wait = .5; return; }
    if (!(realDt > 0 && realDt <= .25)) return;
    if (this.wait > 0) { this.wait -= realDt; return; }
    this.frames[this.n++] = realDt * 1000;
    this.elapsed += realDt;
    if (this.elapsed < 4 && this.n < this.frames.length) return;
    const result = decide(this.frames.subarray(0, this.n), this.current, this.headroom, this.raised);
    this.n = this.elapsed = 0;
    this.headroom = result.headroom;
    this.raised = result.raised;
    if (this.auto !== result.level || !this.saved) {
      this.auto = result.level;
      this.saved = true;
      try { localStorage.setItem('bb-detail2', this.auto); } catch {}
    }
    if (this.auto !== this.current) { this.pending = this.auto; this.apply(); }
  }
}
