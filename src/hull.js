import * as THREE from 'three';
import { RIM, WATER_Y, canvas, canvasTex } from './util.js';

const TAU = Math.PI * 2, top = -.23, height = 3.57;
export const hullFoam = `
    if(uDay<.5 && e<9.65){
      float gap=abs(e-9.24);
      foam+=.84*(1.-smoothstep(.025,.12+.18*n2,gap))*smoothstep(.21,.53,n3+.12*sin(uT*2.+vH*5.));
    }`;

function boards(n, random) {
  const W = 2048, H = 384, [c, g] = canvas(W, H), [r, a] = canvas(4, H);
  const rect = (color, x, y, w, h) => { g.fillStyle = color; g.fillRect(x, y, w, h); };
  const fade = (ctx, y, end, from, to) => {
    const f = ctx.createLinearGradient(0, y, 0, end); f.addColorStop(0, from); f.addColorStop(1, to); return f;
  };
  const sea = (top - WATER_Y) * H / height;
  a.fillStyle = n ? '#555' : fade(a, 20, sea, '#ddd', '#323232'); a.fillRect(0, 0, 4, H);
  rect('#1d1211', 0, 0, W, H);
  for (let y = 0; y < H; y += 33) {
    for (let x = -random() * 400; x < W; x += 462) {
      rect(n ? '#263342' : ['#754126','#643720','#834b2c'][Math.floor(random()*3)], x, y, 459, 30);
      rect('#ffc68355', x, y, 459, 2);
      for (let i = 0; i < 65; i++) rect(i % 3 ? '#13090628' : '#ffc28425', x + random()*370, y + random()*29, random()*88, 1);
    }
  }
  if (n) {
    const line = Math.round(sea)-33;
    rect('#efe0ac', 0, line-9, W, 8);
    for (let y = line; y < H; y += 47) for (let x = y % 2 ? -64 : 0; x < W; x += 128) {
      rect('#24443e', x, y, 128, 47);
      rect(fade(g, y, y+47, '#e6a46a', random() < .5 ? '#984831' : '#ad5937'), x+2, y+2, 126, 45);
      for (let j = 0; j < 70; j++) {
        const edge = j % 2;
        rect('#44968980', x+random()*(edge ? 128 : 7), y+random()*(edge ? 8 : 47), 3, 3);
      }
      for (let i = 8; i < 128; i += 16) for (const b of [8,40]) {
        rect('#603520', x+i-2, y+b-1, 5, 5); rect('#ffcf85', x+i-2, y+b-2, 4, 3);
      }
    }
  } else {
    rect(fade(g, 50, sea, '#06171000', '#061710de'), 0, 0, W, H);
    for (const d of [.7,3.23,5.77,8.3]) for (const s of [-1,1]) {
      const x = W*.5*(1+s*d/9.24);
      for (let j = 0; j < 15; j++) rect(fade(g, 0, 45+random()*120, '#cb501d99', '#91320d00'), x+random()*26-13, 0, 1+random()*6, 170);
      rect('#231f20', x-8, 0, 16, 18); rect('#905236', x-5, 6, 10, 9); rect('#d89152', x-4, 6, 7, 2);
    }
    rect(fade(g, sea-79, sea, '#56833100', '#475e22ee'), 0, 0, W, H);
    for (let i = 0; i < 1800; i++) {
      const x = random()*W, y = sea-36+12*Math.sin(x*.038)+random()*32;
      rect(fade(g, y-38, y, '#78933200', '#89a43255'), x, y-38, random()*9, 40+random()*22);
      if (i%9 === 0) rect('#283e1499', x, y, 2+random()*4, random()*65);
    }
  }
  return new THREE.MeshStandardMaterial({ map: canvasTex(c), roughnessMap: canvasTex(r, false), metalness: n ? .32 : 0 });
}

function blade(time) {
  const g = new THREE.PlaneGeometry(1, 1, 2, 10), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const f = .5-p.getY(i), x = p.getX(i);
    p.setXYZ(i, x*(.13+.88*Math.sin(.24+f*2.88))*(1+.16*Math.sin(f*22)), -f, f*.18+(x ? 0 : .035));
  }
  g.computeVertexNormals();
  const m = new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: .34 });
  m.onBeforeCompile = shader => {
    shader.uniforms.hullTime = time;
    shader.vertexShader = 'uniform float hullTime;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
      vec3 transformed=position;
      float f=-position.y, phase=dot(instanceMatrix[3].xz,vec2(1.7,2.3));
      transformed.x+=f*(.95*sin(phase+1.3*hullTime+3.*f)+.23*sin(phase*4.+8.*f));
      transformed.z+=f*.085*cos(phase+hullTime*1.6+4.*f);`);
  };
  return [g,m];
}

// Rings run from the attachment out to the lip and back into the aperture.
function shell(profile, count, star = false) {
  const p = [], colors = [], idx = [];
  for (const [radius,z,tint] of profile) for (let i = 0; i < count; i++) {
    const k = p.length/3, j = k-i+(i+1)%count, angle = TAU*i/count;
    const r = radius*(star && i%2 ? .39 : 1);
    p.push(r*Math.cos(angle), r*Math.sin(angle), z);
    colors.push(tint,tint,tint);
    if (k >= count) idx.push(k-count,j-count,k, k,j-count,j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(p,3)); g.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(idx); g.computeVertexNormals(); return g;
}

export class Hull {
  constructor(scene, world) {
    this.time = { value: 0 }; this.groups = []; this.sources = []; this.wait = 1;
    let seed = 791;
    const random = () => (seed = seed*16807%2147483647)/2147483647;
    this.random = random;
    const o = new THREE.Object3D(), color = new THREE.Color();
    for (const n of [false,true]) {
      const group = new THREE.Group(), D = n ? RIM-.085 : RIM+.04;
      this.groups.push(group); (world.lv?.[n ? 'n' : 'p'] || scene).add(group);
      let angle, sin, cos;
      const batch = (g,m,size) => {
        const mesh = new THREE.InstancedMesh(g,m,size); mesh.count = 0; group.add(mesh);
        return (x,y,z,w,h,d,roll = 0,tint) => {
          o.position.set(x*cos+z*sin,y,z*cos-x*sin); o.rotation.set(0,angle,roll,'YXZ'); o.scale.set(w,h,d); o.updateMatrix();
          if (tint !== undefined) mesh.setColorAt(mesh.count,color.setHex(tint));
          mesh.setMatrixAt(mesh.count++,o.matrix);
        };
      };
      const wall = batch(new THREE.PlaneGeometry(2*D,height),boards(n,random),4);
      const weed = batch(...blade(this.time),n ? 72 : 504);
      let cup, mussel, star;
      if (!n) {
        cup = batch(shell([[1,0,.48],[.72,.78,1],[.43,.87,.92],[.32,.45,.05],[0,.4,.01]],13),new THREE.MeshStandardMaterial({ vertexColors:true }),384);
        mussel = batch(new THREE.SphereGeometry(1,11,8),new THREE.MeshStandardMaterial({ roughness:.23, metalness:.26 }),300);
        star = batch(shell([[1,0,.48],[.92,.16,.88],[.28,.36,1],[0,.41,1]],10,true),new THREE.MeshStandardMaterial({ vertexColors:true }),8);
      }
      for (let side = 0; side < 4; side++) {
        angle = side*TAU/4; sin = Math.sin(angle); cos = Math.cos(angle);
        wall(0,top-height/2,D,1,1,1);
        for (let i = 0; i < (n ? 6 : 18); i++) {
          const x = (i+random())*(n ? 2.9 : .98)-(n ? 8.7 : 8.82), y = n ? WATER_Y+.13 : -.36-random()*1.22;
          const len = n ? .22 : .38+random()*1.15;
          for (let j = 0; j < (n ? 3 : 7); j++) {
            const h = len*(.42+random()*.68), w = (.055+random()*.11)*(n ? .55 : 1);
            weed(x+random()*.34-.17,y,D+.015,w,h,h,random()*.58-.29,[0x364512,0x748328,0x276042,0x517524][j%4]);
          }
          if (!n && y > -1.2) this.sources.push([x*cos+(D+.19)*sin,y-.2,(D+.19)*cos-x*sin]);
        }
        if (n) continue;
        for (let i = 0; i < 12; i++) {
          const x = -8.3+i*1.45+random()*.6, y = -.8-random()*1.05;
          for (let j = 0; j < 12; j++) {
            const u = x+.125*Math.sqrt(j)*Math.cos(j*2.4), v = y+.09*Math.sqrt(j)*Math.sin(j*2.4), r = .038+random()*.067;
            if (j%2) cup(u,v,D-.006,r,r,r*1.3,j,j%3 ? 0xdbc59a : 0xa89983);
            else mussel(u,v,D+.022,r*.72,r*1.42,r*.72,random()*2-1,j%3 ? 0x27304b : 0x44334e);
          }
        }
        for (const s of [-1,1]) {
          star(s*(3+random()*4),-1.22-random()*.5,D-.004,.29,.29,.29,random()*3,s<0 ? 0xed6631 : 0xd84628);
          for (let j = 0; j < 5; j++) cup(s*2+j*.14,-1.65+random()*.22,D-.01,.108,.12,.16+random()*.19,j,0xdc912c);
        }
      }
      if (!n) {
        this.drop = new THREE.Mesh(new THREE.SphereGeometry(.035,7,5),new THREE.MeshStandardMaterial({ color:0xb0ece2,roughness:.09 }));
        this.drop.visible = false; group.add(this.drop);
      }
    }
    this.setLevel(world.isPlain ? null : world.level);
  }
  setLevel(k) {
    if (!this.groups.length) return;
    this.groups[0].visible = k === 'p'; this.groups[1].visible = k === 'n';
    this.drop.visible = false; this.wait = 1;
  }
  update(dt,t) {
    if (!this.groups.length) return;
    this.time.value = t;
    if (!this.groups[0].visible || !this.sources.length) return;
    const d = this.drop;
    if (!d.visible) {
      if ((this.wait -= dt) > 0) return;
      d.position.fromArray(this.sources[Math.floor(this.random()*this.sources.length)]); d.visible = true; this.speed = 0;
    }
    this.speed += dt*12; d.position.y -= dt*this.speed; d.scale.y = 1+this.speed*.36;
    if (d.position.y < WATER_Y-.22) { d.visible = false; this.wait = 1+this.random()*3; }
  }
  dispose() {
    for (const group of this.groups) {
      group.removeFromParent();
      for (const mesh of group.children) {
        mesh.dispose?.(); mesh.geometry.dispose(); mesh.material.map?.dispose(); mesh.material.roughnessMap?.dispose(); mesh.material.dispose();
      }
      group.clear();
    }
    this.groups.length = this.sources.length = 0; this.drop = null;
  }
}
