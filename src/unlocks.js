import * as THREE from 'three';
import { canvas, canvasTex } from './util.js';
import { Part, inst, materials, cyl, sph, tor, HAT, C } from './models.js?v=6';
import { cloth } from './flags.js?v=2';

const categories = { hat:'Pawn hats', steel:'Blade finish', flag:'Victory flag', dance:'Victory dance', trim:'Board trim' };
const sideOK = s => s === 'w' || s === 'b';
export function eligible(r) {
  return !r.study && !r.puzzle && ['engine','three','fight','online','o','w','b'].includes(r.mode);
}
export function stats({ moves = [], side, mode, backs }) {
  const pawns = new Map(), last = moves.at(-1);
  side ||= sideOK(mode) ? mode : last?.color;
  let lost = false, kills = 0, castle = false, captures = 0, promotion = false;
  for (const m of moves) {
    const n = pawns.get(m.from) || 0;
    pawns.delete(m.from); pawns.delete(m.to);
    if (m.color !== side) {
      if (m.captured === 'q') lost = true;
      if (m.flags?.includes('e')) pawns.delete(m.to[0] + m.from[1]);
      continue;
    }
    if (m.captured) captures++;
    if (m.promotion) promotion = true;
    if (m.piece === 'k' && /^O-O/.test(m.san)) castle = true;
    if (m.piece !== 'p') continue;
    const count = n + (m.captured ? 1 : 0);
    kills = Math.max(kills, count);
    if (!m.promotion) pawns.set(m.to, count);
  }
  const mate = last && last.color === side && last.san?.endsWith('#') ? last.promotion || last.piece : undefined;
  return { lost, kills, mate, castle, captures, promotion, backs, side, mode, plies:moves.length };
}
const item = (category,id,name,condition,test) => ({ category,id,name,condition,test });
export const items = [
  item('hat','pot','Galley Pot','Win a game',s=>s.wins>=1),
  item('hat','widow','Widow’s Pillbox','Win after losing a queen',s=>s.lost),
  item('hat','bite','Double Trouble','Win with two captures by one pawn',s=>s.kills>=2),
  item('hat','tower','High Seas Topper','Win 10 games',s=>s.wins>=10),
  item('steel','oath','Black Iron Oath','Win without take-backs',s=>s.backs===0),
  item('steel','gold','Fool’s Gold','Win 5 games',s=>s.wins>=5),
  item('steel','blood','Blood Tax','Win with at least 10 captures',s=>s.captures>=10),
  item('steel','glass','Sea Glass Shank','Win after promoting a pawn',s=>s.promotion),
  item('flag','mutiny','Deckhand Mutiny','Mate with a pawn',s=>s.mate==='p'),
  item('flag','star','Lost Again','Win 2 games',s=>s.wins>=2),
  item('flag','anchor','Anchors A-Weigh Too Much','Win as the Navy',s=>s.side==='b'),
  item('flag','moon','Moon the Admiral','Win as the pirates',s=>s.side==='w'),
  item('dance','streak','Three Sheets','Win three in a row',s=>s.streak>=3),
  item('dance','pony','Seahorse Shuffle','Mate with a knight',s=>s.mate==='n'),
  item('dance','row','Row for Your Life','Win after castling',s=>s.castle),
  item('dance','crab','Crab Walk','Win 4 games',s=>s.wins>=4),
  item('trim','brass','Brass Monkeys','Win 3 games',s=>s.wins>=3),
  item('trim','jade','Pickled Jade','Mate with a bishop',s=>s.mate==='b'),
  item('trim','pearl','Clam Ransom','Win 8 games',s=>s.wins>=8),
  item('trim','tar','Tar & Feathers','Mate with a rook',s=>s.mate==='r')
];
export function rewards(r,wins,streak,earned=[]) {
  if (!eligible(r) || r.won !== true) return [];
  const s = { ...stats(r), wins, streak };
  return items.filter(i=>!earned.includes(i.id) && i.test(s));
}

function hat(id) {
  const p = new Part(), red = HAT.p, ring = (y,r,c) => p.add(tor(r,.022),c,'m',[0,y,0],[Math.PI/2,0,0]);
  p.add(cyl(.31,.32,.12),red,'m',[0,-.018,0]);
  if (id === 'pot') {
    p.add(cyl(.26,.33,.19),red,'m',[0,.115,0]);
    p.two(tor(.076,.021),C.brass,'m',[.325,.08,0]);
    ring(.21,.26,C.brass);
  } else if (id === 'bite') {
    p.add(sph(.31),red,'m',[0,.03,0],[0,0,0],[1,.63,1]);
    p.two(cyl(.012,.085,.21),C.bone,'m',[.235,.196,0],[0,0,-.5]);
  } else {
    const tall = id === 'tower', h = tall ? .34 : .14;
    p.add(cyl(tall ? .29 : .32,.29,h),red,'m',[0,h/2+.02,0]);
    if (tall) p.add(cyl(.39,.39,.035),C.black,'m',[0,0,0]);
    ring(h+.02,tall ? .28 : .31,C.gold);
    p.add(sph(.058),C.gold,'m',[0,.07,.305]);
  }
  ring(.015,.32,C.black);
  return p.tpl();
}
const finishes = {
  gold:[0xffc340,.21,.9], oath:[0x454458,.43,.82], blood:[0xe4303e,.29,.75], glass:[0x4fffd1,.12,.4],
  brass:[0x9a6a2c,.58,.3], jade:[0x1d6f60,.45,.15], pearl:[0xa79e8e,.5,.08], tar:[0x30263d,.6,.16]
};
function finish(m,id) {
  const [c,r,k] = finishes[id];
  m.color.setHex(c); m.roughness = r; m.metalness = k;
  return m;
}
function pennant(id) {
  const [c,g] = canvas(768,480);
  g.fillStyle = { star:'#11364e', moon:'#361d48', anchor:'#175958', mutiny:'#891c2a' }[id];
  g.fillRect(0,0,768,480); g.strokeStyle = '#e4af51'; g.lineWidth = 9; g.strokeRect(22,22,724,436);
  g.save(); g.translate(384,240); g.fillStyle = g.strokeStyle = '#ffebbf'; g.lineCap = 'round';
  const disc = (x,y,r) => { g.beginPath(); g.arc(x,y,r,0,Math.PI*2); g.fill(); };
  for (const x of [-248,248]) { g.beginPath(); g.moveTo(x,-38); g.lineTo(x+19,0); g.lineTo(x,38); g.lineTo(x-19,0); g.fill(); }
  if (id === 'star') {
    g.beginPath();
    for (let i=0;i<16;i++) { const a=i*Math.PI/8, r=i%2 ? 51 : i%4 ? 118 : 180; g.lineTo(r*Math.cos(a),r*Math.sin(a)); }
    g.fill(); g.fillStyle='#d59833'; disc(0,0,33);
  } else if (id === 'moon') {
    disc(-12,0,165); g.fillStyle = '#361d48'; disc(54,-38,147);
    g.fillStyle='#ffce68'; disc(72,-36,35);
  } else if (id === 'anchor') {
    g.lineWidth=30; g.beginPath(); g.arc(0,-129,36,0,7); g.stroke();
    g.stroke(new Path2D('M0 -90V144 M-85 -53H85 M-146 38Q0 246 146 38 M-155 91L-146 38L-91 50 M155 91L146 38L91 50'));
  } else {
    g.lineWidth=21; g.stroke(new Path2D('M-145 -115L145 115 M145 -115L-145 115'));
    disc(0,-88,72); g.fill(new Path2D('M-64 -23H64L46 0Q44 80 102 107V139H-102V107Q-44 80 -46 0Z'));
    g.fillStyle='#311525'; disc(-24,-88,15); disc(24,-88,15);
  }
  g.restore(); cloth(g,768,480); return canvasTex(c);
}

function step(id,q,b,f,out) {
  const t = Math.PI*(b+f), s = Math.sin(t), c = Math.cos(t), bounce = s*s;
  const row = id==='row', pony = id==='pony', crab = id==='crab', sway = Math.sin(t/2);
  q.upper[0] = row ? .32*c : .1*bounce;
  q.upper[1] = pony ? .35*s : .17*c;
  q.upper[2] = (crab ? .14 : .28)*sway;
  q.head[2] = -.22*sway;
  q.armR[0] = row ? -1.1+.8*s : pony ? -2.7 : -.5+.4*c;
  q.armL[0] = row ? q.armR[0] : pony ? -.95 : -.5-.4*c;
  q.armR[2] = crab ? -1.45+.3*s : -.45+.32*sway;
  q.armL[2] = crab ? 1.45+.3*s : .45+.32*sway;
  q.foreR[0] = q.foreL[0] = row ? -.9-.65*c : crab ? -1.4 : -.6;
  q.thR[0] = -(pony ? 1.1 : .55)*(1+s)*.5;
  q.thL[0] = -(pony ? 1.1 : .55)*(1-s)*.5;
  q.shR[0] = -1.2*q.thR[0]; q.shL[0] = -1.2*q.thL[0];
  q.thR[2] = crab ? -.44+.25*c : -.12; q.thL[2] = crab ? .44+.25*c : .12;
  out[0] = (pony ? .28 : row ? .04 : .11)*bounce;
  out[1] = id==='streak' ? .75*sway : .18*s;
  return out;
}
const count = n => Number.isSafeInteger(n) && n>0 ? n : 0;
function load() {
  let d;
  try { d = JSON.parse(localStorage.getItem('bb-chest')); } catch {}
  const earned = items.filter(i=>Array.isArray(d?.earned) && d.earned.includes(i.id)).map(i=>i.id);
  const seen = earned.filter(id=>Array.isArray(d.seen) && d.seen.includes(id)), worn = {};
  for (const k of Object.keys(categories)) worn[k] = items.find(i=>i.category===k && i.id===d?.worn?.[k] && earned.includes(i.id))?.id || null;
  return { wins:count(d?.wins), streak:count(d?.streak), earned, seen, worn };
}
export class Chest {
  constructor(game) {
    this.g = game; this.data = load(); this.backs = 0;
    this.hats = new Map(); this.blades = new Map(); this.flags = new Map();
    this.original = new WeakMap();
    const out = [0,0];
    this.dance = (q,b,f) => step(this.data.worn.dance,q,b,f,out);
    if (typeof document !== 'undefined') {
      const button = document.getElementById('treasure');
      if (button) button.onclick = () => this.panel();
    }
  }
  save() { try { localStorage.setItem('bb-chest',JSON.stringify(this.data)); } catch {} }
  begin() {
    const g = this.g;
    this.backs = 0; this.done = false;
    this.mode = g.net.on ? 'online' : !sideOK(g.mode) ? g.mode : g.rival.on ? g.rival.study ? 'study' : 'three' : 'engine';
    this.apply();
  }
  finish(loser) {
    const g = this.g;
    if (this.done || !g.started || !sideOK(g.mode) || !eligible({mode:this.mode})) return;
    this.done = true;
    if (g.net.on) {
      const key = JSON.stringify([g.net.code,g.net.n]);
      try {
        if (sessionStorage.getItem('bb-chest-round') === key) return;
        sessionStorage.setItem('bb-chest-round',key);
      } catch {}
    }
    this.result({ won:sideOK(loser) && loser!==g.mode, mode:this.mode, side:g.mode,
      backs:this.backs, moves:g.chess.history({verbose:true}), puzzle:!!g.puzzles?.active });
  }
  result(r) {
    if (!eligible(r)) return [];
    const d = this.data;
    d.streak = r.won===true ? d.streak+1 : 0;
    if (r.won===true) d.wins++;
    const fresh = rewards({...r,side:r.side || (sideOK(r.mode) ? r.mode : this.g.mode)},d.wins,d.streak,d.earned);
    for (const i of fresh) d.earned.push(i.id);
    this.save();
    return fresh;
  }
  announce() {
    const d = this.data, fresh = items.filter(i=>d.earned.includes(i.id) && !d.seen.includes(i.id));
    if (!fresh.length || typeof document==='undefined') return;
    const box = document.createElement('aside');
    box.className='chest-news'; box.setAttribute('role','status');
    box.textContent = 'Plunder! ' + fresh.map(i=>i.name).join(' · ');
    document.body.append(box);
    d.seen.push(...fresh.map(i=>i.id)); this.save();
    setTimeout(()=>box.remove(),6500);
  }
  wear(category,id) {
    if (!Object.hasOwn(categories,category) || (id!==null && !items.some(i=>i.category===category && i.id===id && this.data.earned.includes(id)))) return false;
    this.data.worn[category]=id; this.save(); this.apply(); return true;
  }
  dress(p) {
    const own = p.color===this.g.mode, w = this.data.worn, h = p.j.hat;
    const id = own && p.type==='p' ? w.hat : null;
    if (h && (this.original.get(h)?.id || null)!==id) {
      const old = this.original.get(h);
      if (old) {
        h.remove(old.group); for (const m of old.meshes) m.visible=true;
        this.original.delete(h);
      }
      if (id) {
        if (!this.hats.has(id)) this.hats.set(id,hat(id));
        const group = inst(this.hats.get(id)), meshes = h.children.filter(m=>m.isMesh && m.visible);
        for (const m of meshes) m.visible=false;
        h.add(group); this.original.set(h,{id,group,meshes});
      }
    }
    p.chestDance = own && w.dance ? this.dance : null;
    if (!w.steel && !this.blades.size) return;
    const base = materials().b;
    let blade = base;
    if (own && w.steel) {
      if (!this.blades.has(w.steel)) {
        const m = finish(base.clone(),w.steel);
        m.onBeforeCompile = base.onBeforeCompile; m.customProgramCacheKey = base.customProgramCacheKey;
        if (w.steel==='blood') {
          m.customProgramCacheKey = ()=>'chest-etch';
          m.onBeforeCompile = shader => {
            base.onBeforeCompile(shader);
            shader.fragmentShader = shader.fragmentShader.replace('#include <color_fragment>',
              '#include <color_fragment>\ndiffuseColor.rgb *= .38 + .62 * smoothstep(.04,.23,abs(sin(vAlong*65. + sin(vAlong*17.))));');
          };
        }
        m.userData.chestBlade = true; this.blades.set(w.steel,m);
      }
      blade = this.blades.get(w.steel);
    }
    p.root.traverse(o=>{ if (o.material===base || o.material?.userData?.chestBlade) o.material=blade; });
  }
  apply() {
    const g = this.g, world = g.world, w = this.data.worn;
    for (const p of g.pieces) this.dress(p);
    if (!world) return;
    if (w.flag && !this.flags.has(w.flag)) this.flags.set(w.flag,pennant(w.flag));
    world.chestFlag = sideOK(g.mode) && w.flag ? {side:g.mode,map:this.flags.get(w.flag)} : null;
    if (world.up) world.hoist(world.up);
    if (this.trim===w.trim && this.world===world) return;
    this.world=world;
    this.trim=w.trim;
    for (const [base,m] of world.rimMats || []) {
      m.copy(base);
      if (w.trim) { m.map=null; finish(m,w.trim); }
      m.needsUpdate=true;
    }
    if (world.plainFrame) {
      if (w.trim) this.plain ||= world.plainFrameMat.clone();
      world.plainFrame.material = w.trim ? finish(this.plain,w.trim) : world.plainFrameMat;
    }
  }
  dispose() {
    const worn=this.data.worn;
    this.data.worn={hat:null,steel:null,flag:null,dance:null,trim:null}; this.apply(); this.data.worn=worn;
    for (const tpl of this.hats.values()) for (const geo of Object.values(tpl)) geo.dispose();
    for (const cache of [this.blades,this.flags]) { for (const m of cache.values()) m.dispose(); cache.clear(); }
    this.hats.clear(); this.plain?.dispose(); this.plain=null; this.dialog?.remove();
  }
  panel() {
    if (typeof document==='undefined') return;
    const d=this.data;
    if (!this.dialog) {
      const el=this.dialog=document.createElement('dialog');
      el.id='chest'; el.setAttribute('aria-labelledby','chest-title');
      el.innerHTML='<header><h2 id="chest-title">Treasure chest</h2><button type="button">Close</button></header><p></p>';
      el.querySelector('button').onclick=()=>el.close();
      el.onkeydown=e=>e.stopPropagation();
      for (const [k,title] of Object.entries(categories)) {
        const section=document.createElement('section');
        section.innerHTML='<h3>'+title+'</h3>';
        for (const i of [{id:null,name:'Standard'},...items.filter(i=>i.category===k)]) {
          const b=document.createElement('button');
          b.type='button'; b.dataset.category=k; b.value=i.id || '';
          b.innerHTML='<b>'+i.name+'</b><small></small>';
          b.onclick=()=>{ this.wear(k,i.id); this.panel(); };
          section.append(b);
        }
        el.append(section);
      }
      document.body.append(el);
    }
    const el=this.dialog;
    el.querySelector('p').textContent=d.wins+(d.wins===1 ? ' win · ' : ' wins · ')+d.earned.length+' / '+items.length+' treasures · Fight Calico, play the computer or win online.';
    for (const b of el.querySelectorAll('section button')) {
      const id=b.value || null, active=d.worn[b.dataset.category]===id;
      b.disabled=!!id && !d.earned.includes(id);
      b.setAttribute('aria-pressed',String(active));
      b.lastChild.textContent=b.disabled ? items.find(i=>i.id===id).condition : active ? 'Equipped' : 'Equip';
    }
    if (!el.open) el.showModal();
  }
}
