// Great iron fire-baskets for the corners of the pirate deck. The fire is a few dozen billboards that rise, curl, tear apart in moving noise and burn out, all on the graphics card.
import * as THREE from 'three';
import { V3, rand, noiseTex } from './util.js';
import { E, K, sculpt, line } from './sculpt.js';
import { Part, materials, cyl, tor } from './models.js?v=6';
const PI = Math.PI, TOP = 2.86, N = 40, EMB = 16, SMK = 8;
/** One torch, its foot at the origin. */
export function torch() {
  const p = new Part(), iron = 0x2b2c30, rust = 0x4a2f22, wood = 0x3b2416;
  p.add(sculpt([K(0, 0, 0, .02, 2.1, 0, .17, .115), E(0, .05, 0, .27, .1, .27), E(.1, .9, .06, .08, .1, .07), E(-.09, 1.45, .05, .06, .09, .07)], { res: .03, k: .05, warp: (x, y, z) => .012 * Math.sin(Math.atan2(x, z) * 9 + Math.sin(y * 3) * 2) + .006 * Math.sin(y * 23 + x * 30) }), wood, 'm');
  for (let i = 0; i < 9; i++) p.add(tor(.137 - i * .0006, .021, PI * 2, 20), i % 2 ? 0x9a7f52 : 0x836a42, 'm', [.016, 1.56 + i * .037, 0], [PI / 2 + .07 * Math.sin(i * 2), 0, 0]); for (const y of [.42, 2.02]) p.add(cyl(.168, .176, .1, 20), iron, 's', [.01, y, 0]);
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2, c = Math.cos(a), s = Math.sin(a); p.add(line([[c * .1, 2.02, s * .1], [c * .26, 2.22, s * .26], [c * .4, 2.52, s * .4], [c * .43, 2.86, s * .43], [c * .53, 3.06, s * .53]], .027, false, 18), i % 3 ? iron : rust, 's'); p.add(cyl(.001, .034, .15, 8), iron, 's', [c * .55, 3.11, s * .55], [-s * -.3, 0, -c * .3]); }
  for (const [r, y] of [[.3, 2.31], [.435, 2.64], [.455, 2.9]]) p.add(tor(r, .027, PI * 2, 36), iron, 's', [0, y, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 8; i++) { const a = i * 2.4, r = .1 + .04 * (i % 4); p.add(cyl(.05, .06, .62, 8), 0x120b08, 'm', [Math.cos(a) * r, 2.66 + .03 * (i % 3), Math.sin(a) * r], [Math.cos(a) * .5, 0, -Math.sin(a) * .5]); } // the faggots, and the coals under them
  for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .33 * Math.sqrt((i + .5) / 16); p.add(new THREE.IcosahedronGeometry(.085 + .03 * (i % 3), 0), new THREE.Color(1.5, .26 + .12 * (i % 3), .03), 'g', [Math.cos(a) * r, 2.5 + .05 * (i % 2), Math.sin(a) * r], [i, i * 2, 0]); }
  const tpl = p.tpl(), g = new THREE.Group(), M = materials(); for (const k in tpl) { const m = new THREE.Mesh(tpl[k], M[k]); m.castShadow = k !== 'g'; m.receiveShadow = k !== 'g'; g.add(m); } return g;
}
/** The flames of any number of torches, in a single draw. */
export class Fire {
  constructor(at, scale = 1) {
    const g = this.geo = new THREE.InstancedBufferGeometry(), n = (N + EMB + SMK) * at.length; g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const A = new Float32Array(n * 4), B = new Float32Array(n * 4); let i = 0;
    for (const p of at) for (const [kind, count] of [[2, SMK], [0, N], [1, EMB]]) for (let j = 0; j < count; j++, i++) { A.set([p.x, p.y + (TOP - .12) * scale, p.z, kind], i * 4); const r = .36 * Math.sqrt(Math.random()), a = rand(PI * 2); B.set([(j + Math.random() * .6) / count, Math.cos(a) * r, Math.sin(a) * r, Math.random()], i * 4); }
    g.setAttribute('aA', new THREE.InstancedBufferAttribute(A, 4)); g.setAttribute('aB', new THREE.InstancedBufferAttribute(B, 4)); g.instanceCount = n; const tex = noiseTex(256, 3); tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    this.u = { t: { value: 0 }, n: { value: tex }, wind: { value: new THREE.Vector2(.25, -.1) }, s: { value: scale } };
    this.m = new THREE.Mesh(g, new THREE.ShaderMaterial({ uniforms: this.u, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 aA,aB;uniform float t,s;uniform vec2 wind;varying vec2 v;varying float k,sd,kd;
void main(){kd=aA.w;sd=aB.w;float sp=kd<.5?mix(.85,1.35,sd):kd<1.5?mix(.35,.6,sd):.26;float c=aB.x+t*sp;k=fract(c);float turn=floor(c);float h=fract(sin(turn*12.9+sd*78.2)*437.5);
vec3 p=aA.xyz;vec2 o=aB.yz;float y,z;
if(kd<.5){float mid=1.-length(o)/.36;y=k*(.75+1.25*mid+.5*h);o*=1.-.82*smoothstep(0.,1.,k);o+=vec2(sin(t*5.3+y*3.1+sd*6.),cos(t*4.7+y*2.7+sd*9.))*.1*k;z=mix(.3,.085,k*k)*(.85+.4*h)*smoothstep(0.,.12,k);}
else if(kd<1.5){y=k*(2.6+2.4*h);o=o*(1.+k)+vec2(sin(t*2.3+sd*30.+y*2.),cos(t*1.9+sd*20.+y*1.7))*.34*k;z=.026*(1.-k)*(.6+h);}
else{y=1.5+k*3.2;o+=vec2(sin(k*5.+sd*9.),cos(k*4.+sd*7.))*.25*k;z=.32+.75*k;}
p+=vec3(o.x+wind.x*y*y*.16,y,o.y+wind.y*y*y*.16)*s;v=position.xy;vec4 q=modelViewMatrix*vec4(p,1.);vec4 up=modelViewMatrix*vec4(0.,1.,0.,0.);vec2 U=normalize(up.xy+vec2(0.,.001)),R=vec2(U.y,-U.x);float tall=kd<.5?1.55+.5*h:1.;q.xy+=(R*position.x+U*position.y*tall)*z*s;gl_Position=projectionMatrix*q;}`,
      fragmentShader: `uniform sampler2D n;uniform float t;varying vec2 v;varying float k,sd,kd;
void main(){float r=length(v);if(kd>1.5){float a=smoothstep(1.,.1,r)*(.35+.65*texture2D(n,v*.22+vec2(sd,sd*3.-t*.04)).r)*.13*smoothstep(0.,.2,k)*(1.-k);gl_FragColor=vec4(vec3(.035,.03,.028)*a,a);return;}
if(kd>.5){float a=smoothstep(1.,.0,r)*(1.-k);gl_FragColor=vec4(vec3(5.,1.7,.25)*a,0.);return;}
float w=mix(1.,.52,smoothstep(-.4,1.,v.y)),d=length(vec2(v.x/w,v.y));float e=texture2D(n,vec2(v.x*.16+sd*3.,v.y*.13-t*.55+sd*7.)).r*.65+texture2D(n,vec2(v.x*.34-sd,v.y*.3-t*.95)).r*.5;
float b=smoothstep(1.,.15,d)-(e-.32)*(.55+k*1.1)-k*.32;if(b<=.0)discard;b=clamp(b*1.9,0.,1.);float heat=b*(1.-k*.85);
vec3 c=mix(vec3(.55,.035,.004),vec3(1.5,.34,.028),smoothstep(.05,.45,heat));c=mix(c,vec3(2.1,1.05,.24),smoothstep(.42,.95,heat));float a=b*(1.-k*k)*.4;gl_FragColor=vec4(c*a,a*.38);}` })); this.m.frustumCulled = false; this.m.renderOrder = 6;
  }
  update(t) { this.u.t.value = t % 1000; this.u.wind.value.set(.3 + .28 * Math.sin(t * .7) + .1 * Math.sin(t * 3.1), -.12 + .2 * Math.cos(t * .53)); }
}
