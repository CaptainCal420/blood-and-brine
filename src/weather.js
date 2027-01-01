import * as THREE from 'three';
import { clamp, ease, rand, RIM, WATER_Y } from './util.js';

export function storm({ ply = 0, pieces = 32, balance = 0, check = false } = {}) {
  const depth = clamp(ply / 72), attrition = clamp((32 - pieces) / 24);
  const phase = clamp(.64 * depth + .36 * attrition);
  return clamp(.45 * phase + .45 * clamp(phase * 1.6) / (1 + Math.abs(balance) / 4) + (check ? .2 : 0)) || 0;
}

function thunder(a, km) {
  if (a?.ctx?.state !== 'running' || !a.noise || !a.bus?.sfx) return;
  const t = a.ctx.currentTime, v = .45 / km;
  a._n(t, 1.6, 220, 'lowpass', v, a.bus.sfx, .65, 56);
  a._o(t, 2.4, 62, 31, 'sine', v * .12);
  a._n(t + .32, 1.8, 126, 'lowpass', v * .68, a.bus.sfx, .8, 45);
}

// Shared uniforms keep rings on the displaced water and the disc in the original sky.
const header = 'uniform vec4 wx; uniform vec3 result;\n';
const sky = `
  vec3 bank=mix(vec3(.012,.018,.032),vec3(.105,.137,.17),uDay)*(.55+n);
  c=mix(c,bank,wx.x*(.54+.45*cl));
  c+=uDay*uFlash*vec3(.4,.48,.6)*(.2+.8*cl);
  float disc=smoothstep(.997,.9985,md), glow=pow(max(md,0.),22.);
  vec3 dawn=mix(vec3(.98,.42,.09),vec3(.15,.28,.48),smoothstep(0.,.54,h));
  c=mix(c,dawn*(1.-.27*cl)+vec3(1.,.68,.2)*(glow+2.*disc),result.x);
  c=mix(c,vec3(.15,.012,.022)*(1.-.8*h)+vec3(1.,.039,.012)*(disc+.31*glow)*(1.-.32*cl),result.y);
  c=mix(c,vec3(.24,.25,.26)*(.8+.4*n),result.z);
`;
const foam = `
  foam*=smoothstep(.19,.36,wx.x);
  foam+=smoothstep(.18,.4,wx.x)*smoothstep(.14,.32,vH+.38*(n3-.5))*.56;
  if(wx.y>0. && e>9.3 && e<32.){
    vec2 cell=q*1.55;
    float seed=fract(dot(floor(cell),vec2(.75488,.56984)));
    float age=fract(wx.z+seed*31.);
    float r=length(fract(cell)-.5+.14*sin(vec2(17.,43.)*seed));
    foam+=wx.y*(1.-age)*.47*(1.-smoothstep(.015,.055,abs(r-.34*age)));
  }
  c=mix(c,vec3(.31,.14,.04),result.x*.42);
  c=mix(c,vec3(.17,.012,.018),result.y*.47);
  c=mix(c,vec3(.2,.21,.22),result.z*.78);
`;

function patch(layer, uniforms, ocean) {
  const m = layer.mesh.material, vs = m.vertexShader, fs = m.fragmentShader;
  Object.assign(m.uniforms, uniforms);
  if (ocean) m.vertexShader = header + vs.replace('p.y+=w.x;', 'w*=.24+1.27*wx.x; p.y+=w.x;');
  m.fragmentShader = header + (ocean ? fs.replace('float red=0.;', foam + 'float red=0.;')
    .replace('vec3 V=normalize(cameraPosition-vP);', 'N=normalize(vec3(N.x*(.32+wx.x),N.y,N.z*(.32+wx.x))); vec3 V=normalize(cameraPosition-vP);')
    .replace('dist*.0135','dist*wx.w') : fs.replace('gl_FragColor=', sky + 'gl_FragColor='));
  m.needsUpdate = true;
  return () => {
    delete m.uniforms.wx; delete m.uniforms.result;
    m.vertexShader = vs; m.fragmentShader = fs; m.needsUpdate = true;
  };
}

function rain(uniforms) {
  const g = new THREE.InstancedBufferGeometry(), seeds = new Float32Array(1600 * 4);
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1,0,0, 1,0,0, -1,1,0, 1,1,0], 3));
  g.setIndex([0,1,2,2,1,3]);
  for (let i = 0; i < seeds.length; i += 4) seeds.set([rand(-25,25),rand(-25,25),rand(),i < 24 ? -1 : rand()], i);
  g.setAttribute('seed', new THREE.InstancedBufferAttribute(seeds, 4)); g.instanceCount = seeds.length / 4;
  const m = new THREE.ShaderMaterial({ uniforms, transparent: true, depthWrite: false, side: THREE.DoubleSide,
    vertexShader: `
      attribute vec4 seed; uniform vec4 wx; varying float alpha;
      void main(){
        float y=fract(seed.z-wx.z*.51)*17.;
        vec3 p=vec3(seed.x-y*(.1+.31*wx.y),y+${WATER_Y},seed.y);
        bool stray=seed.w<0.;
        if(stray) p.xz=seed.xy*.28;
        float edge=max(abs(p.x),abs(p.z));
        vec3 hit=cameraPosition+(p-cameraPosition)*cameraPosition.y/max(.001,cameraPosition.y-p.y);
        float mask=smoothstep(${RIM+.5},11.,min(edge,max(abs(hit.x),abs(hit.z))));
        alpha=wx.y*(stray?.037:mask*.38*smoothstep(seed.w,seed.w+.12,.3+.82*wx.y));
        p+=vec3(-.1-.31*wx.y,1.,0.)*position.y*(.32+.53*wx.y);
        vec4 v=viewMatrix*vec4(p,1.);
        alpha*=smoothstep(3.,7.,-v.z);
        v.x+=position.x*.017;
        gl_Position=projectionMatrix*v;
      }`,
    fragmentShader: 'varying float alpha; void main(){gl_FragColor=vec4(.53,.69,.84,alpha);}' });
  m.forceSinglePass = true;
  const mesh = new THREE.Mesh(g,m); mesh.frustumCulled = false; mesh.renderOrder = 4; mesh.visible = false;
  return mesh;
}

export class Weather {
  constructor(game) {
    this.game = game;
    const w = this.w = game.world;
    this.motion = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
    this.wx = new THREE.Vector4(0,0,0,.0135); this.result = new THREE.Vector3();
    const u = { wx: { value: this.wx }, result: { value: this.result } };
    this.undoSky = patch(w.sky,u,false); this.undoSea = patch(w.sea,u,true);
    this.drops = rain(u); w.scene.add(this.drops);
    this.wind = this.cloud = this.water = w.t || 0;
    this.target = this.power = this.end = this.outcome = this.flash = this.delay = 0;
    this.next = rand(8,20); this.tint = new THREE.Color(); w.weather = this;
  }
  mood(state = {}) {
    this.target = storm(state);
    const g = this.game, side = g.net?.on ? g.net.color : g.mode;
    this.outcome = !state.over ? 0 : !state.winner ? 3 : side === 'w' || side === 'b' ? (side === state.winner ? 1 : 2) : 1;
    if (this.outcome) this.last = this.outcome;
  }
  update(dt, t) {
    const w = this.w;
    if (!w) return;
    const g = this.game, end = this.outcome, n = w.level === 'n';
    this.end = clamp(this.end + dt * (end ? 1/6 : -1/12));
    const k = ease.io(this.end);
    if (!end) this.power += (this.target - this.power) * -Math.expm1(-dt / 10);
    else if (k === 1) this.power = 0;
    const x = this.power * (1-k), wet = clamp((x-.5)*2);
    this.drops.visible = !w.isPlain && wet > 0;
    if (w.isPlain) { this.delay = this.flash = 0; return; }
    const still = this.last === 3 ? k : 0;
    this.result.set(this.last === 1 ? k : 0, this.last === 2 ? k : 0, still);
    this.wind += dt*(.38+1.46*x)*(1-still);
    w.sky.uT.value = this.cloud += dt*(.24+2.5*x)*(1-still);
    w.sea.uT.value = this.water += dt*(.52+.84*x)*(1-still);
    const fog = w.scene.fog, base = n ? .0075 : .0105;
    fog.density = base + .002*x + .003*still;
    fog.color.set(n ? 0x8d8a8c : 0x1a1d22).lerp(this.tint.set(n ? 0x596571 : 0x303846),x)
      .lerp(this.tint.set(this.last === 1 ? 0xe3a562 : this.last === 2 ? 0x632029 : 0x86898b),k);
    this.wx.set(x,wet,this.wx.z+dt*(1.25+wet),fog.density+.003);
    const movie = g.dir?.active || g.endings?.on;
    if (movie || end || x < .4 || this.motion?.matches) {
      this.delay = this.flash = 0;
    } else {
      if ((this.next -= dt) <= 0) {
        const fury = clamp((x-.4)/.5); this.next = rand(10,19)*(1-.72*fury)+1.2; this.flash = .85; this.km = rand(.3,1.5)*(1.15-.5*fury); this.delay = this.km/.343; g.salts?.strike(); if (this.km < .55 && g.salts) g.salts.wait = this.delay+1.3; // the worse it gets, the oftener and the nearer
      }
      if (this.delay > 0 && (this.delay -= dt) <= 0) thunder(g.audio,this.km);
    }
    this.flash = Math.max(0,this.flash-dt);
    const pulse = Math.sin(Math.PI*this.flash/.85)**2;
    w.sky.uFlash.value = w.sea.uFlash.value = pulse*(.3+.16*x);
    if (movie) {
      if (this.lift && w.moon.intensity === this.lift) w.moon.intensity = w.moonI;
      this.lift = 0;
      return;
    }
    w.moon.intensity = w.moonI*(1+(.24+.3*x)*pulse);
    this.lift = pulse ? w.moon.intensity : 0;
    w.moon.color.set(n ? 0xffdfb4 : 0xd4e2ff).lerp(this.tint.set(0xcadfff),.1*x)
      .lerp(this.tint.set(this.last === 1 ? 0xffce86 : this.last === 2 ? 0xff8274 : 0xdadada),.1*k);
  }
  dispose() {
    const w = this.w;
    if (!w) return;
    this.undoSea(); this.undoSky(); this.drops.removeFromParent(); this.drops.geometry.dispose(); this.drops.material.dispose();
    w.weather = this.w = null;
    w.sky.uFlash.value = w.sea.uFlash.value = 0;
    if (w.isPlain) return;
    const n = w.level === 'n';
    w.scene.fog.color.set(n ? 0x8d8a8c : 0x1a1d22); w.scene.fog.density = n ? .0075 : .0105;
    if (!this.game.dir?.active && !this.game.endings?.on) {
      w.moon.color.set(n ? 0xffdfb4 : 0xd4e2ff); w.moon.intensity = w.moonI;
    }
  }
}
