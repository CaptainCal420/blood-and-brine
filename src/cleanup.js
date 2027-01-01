// Who swabs the deck: tentacles over the rail and birds from above. The bigger the mess, the more of them come. In a bloodbath nobody does, and nothing dries.
import { V3, rand, clamp, lerp, ease, WATER_Y } from './util.js';
const $ = id => document.getElementById(id), AWAY = V3();
export class Cleanup {
  constructor(game) {
    this.g = game; this.next = 0; this.taken = { tentacle: 0, bird: 0, deck: 0 }; this.on = localStorage.getItem('bb-bloodbath') !== 'on'; this.dry = { ...game.world.decals.half, blood: 6, scorch: 16 };
    const a = $('bloodbath'), b = $('swab'); a.onchange = () => this.set(!a.checked); b.onchange = () => { this.set(b.value === 'clean'); b.blur(); }; this.set(this.on);
  }
  /** true: kept clean. false: a bloodbath, where every stain and scrap stays. */
  set(clean) {
    const g = this.g; this.on = clean; localStorage.setItem('bb-bloodbath', clean ? 'off' : 'on'); $('bloodbath').checked = !clean; $('swab').value = clean ? 'clean' : 'never'; g.world.filthy = !clean; g.world.decals.half = clean ? { ...this.dry } : { blood: Infinity, scorch: Infinity };
    if (!clean && g.goreLevel !== 'brutal') { $('gore').value = 'brutal'; g.setGore('brutal'); g.saveSettings?.(); } g.gibs.max = g.goreLevel === 'brutal' ? (clean ? 90 : 170) : 0; if (clean) g.gibs.trim(); g.title?.say();
  }
  /** Loose on the deck, come to rest or as good as, and nobody's yet. */
  mess() { return this.g.gibs.bodies.filter(b => !b.dead && !b.water && !b.held && !b.sinking && !b.claimed && b.fate !== 'fade' && (b.asleep || b.t > 2.6)); }
  tick(dt) {
    const g = this.g, w = g.world; for (const b of g.gibs.bodies) b.age = (b.age || 0) + dt; if (!this.on || (this.next -= dt) > 0) return; this.next = .22;
    if (g.replay?.on || g.endings?.on) return; const filming = g.dir.active, M = this.mess(); this.crumbs(filming); if (!M.length) return; const n = M.length, birds = w.life.fliers(), flying = birds.filter(q => q.job).length, arms = w.tasks.filter(t => t.sweep).length, at = g.dir.VP, near = b => filming && at && Math.hypot(b.h.position.x - at.x, b.h.position.z - at.z) < 4.2;
    M.sort((a, b) => b.age - a.age); // whatever has lain there longest goes first
    const light = M.find(b => !near(b) && b.e.length() < .62), free = birds.find(q => !q.job); if (light && free && flying < clamp(1 + Math.floor(n / 4), 1, birds.length)) { this.fetch(free, light); return; }
    if (filming) return; const heavy = M.find(b => !b.claimed), most = clamp(1 + Math.ceil(n / 4), 1, 7); if (heavy && arms < most) { const p = heavy.h.position, more = M.filter(b => b !== heavy && b.h.position.distanceTo(p) < 1.7).slice(0, 5); this.taken.tentacle++; w.sweep(heavy, 0, more, n > 12 ? 1.7 : 2.2); }
    for (const b of M) if (b.age > 26) { b.sinking = 1; this.taken.deck++; } // the last resort
  }
  /** Chips of bone and flesh are too small for a tentacle: birds come down and peck them up, spot by spot. */
  crumbs(filming) {
    const g = this.g, L = g.vfx.litter(); for (const b of L) b.lay = (b.lay || 0) + .22; const birds = g.world.life.fliers(), at = g.dir.VP, D = L.filter(b => !b.claimed && b.lay > .4 && !(filming && at && Math.hypot(b.p.x - at.x, b.p.z - at.z) < 4.2)); this.chips = L.length;
    for (const b of L) if (b.lay > (birds.length ? 30 : 7)) { b.keep = false; b.t = 4; } if (!D.length) return; const free = birds.find(q => !q.job); if (!free || birds.filter(q => q.peck).length >= clamp(1 + Math.floor(D.length / 9), 1, birds.length)) return;
    const stops = []; let from = D.reduce((a, b) => a.lay > b.lay ? a : b).p; for (let i = 0; i < 5; i++) { const left = D.filter(b => !b.claimed); if (!left.length) break; const near = (b, c) => Math.hypot(b.p.x - c.x, b.p.z - c.z); const c = (i ? left.reduce((a, b) => near(a, from) < near(b, from) ? a : b).p : from).clone(), own = left.filter(b => near(b, c) < 1.25); for (const b of own) b.claimed = true; stops.push({ c, own }); from = c; } this.peck(free, stops);
  }
  peck(q, stops) {
    const B = q.b, s0 = B.scale.x, w = this.g.world, beak = V3(), leg = V3(), to = V3(); let i = 0, k = 0, rest = 0, a = B.position.clone(), d = 0, face = 0; q.peck = true; const over = () => { q.job = null; q.peck = false; B.scale.setScalar(s0); q.back = { p: B.position.clone(), k: 0 }; q.a = Math.atan2(B.position.z, B.position.x); for (const s of stops) for (const b of s.own) b.claimed = false; };
    q.job = dt => {
      const S = stops[i]; if (!S) return over(); to.copy(S.c); to.y = .17; leg.copy(to).sub(a); d ||= Math.max(.32, leg.length() / 9.5);
      if (k < 1) { k = Math.min(1, k + dt / d); const e = ease.io(k); B.position.lerpVectors(a, to, e); B.position.y += Math.sin(k * Math.PI) * Math.min(1.1, leg.length() * .22); if (leg.x || leg.z) face = Math.atan2(leg.x, leg.z); B.rotation.set(.12, face, 0); B.scale.setScalar(lerp(B.scale.x, 1.25, .08)); B.flap(Math.sin(w.t * 22) * .8); return; }
      rest += dt; const peck = Math.max(0, Math.sin(rest * 19)); B.fold(); B.position.copy(to); B.rotation.set(.1 + .75 * peck, face + .5 * Math.sin(rest * 6), 0); beak.set(Math.sin(B.rotation.y), 0, Math.cos(B.rotation.y)).multiplyScalar(.28).add(to); beak.y = .3;
      for (const [n, b] of S.own.entries()) if (!b.beak && rest > .08 + n * .03) { b.beak = beak; this.taken.chip = (this.taken.chip || 0) + 1; } if (rest > .3 + S.own.length * .03) { i++; k = rest = d = 0; a = B.position.clone(); }
    };
  }
  /** Send this bird down for that scrap, and out over the sea with it. */
  fetch(q, b) {
    b.claimed = true; const B = q.b, from = B.position.clone(), top = V3(), out = V3(), p = b.h.position, g = this.g; let k = 0, had = false, a0, grab; const s0 = B.scale.x, big = Math.max(s0, 1.9); this.taken.bird++;
    q.job = dt => {
      if (!had) {
        if (b.dead || b.water || b.held) { b.claimed = false; return done(); } k = Math.min(1, k + dt / 1.35); const e = ease.io(k); top.copy(p).y += .3; B.position.lerpVectors(from, top, e); B.position.y += Math.sin(k * Math.PI) * .8 * (1 - k); aim(top.x - from.x, top.z - from.z, .35 * Math.sin(k * 3.1)); B.scale.setScalar(lerp(s0, big, e)); B.flap(Math.sin(g.world.t * (k > .7 ? 26 : 13)) * .8);
        if (k >= 1) { had = true; k = 0; b.held = true; b.asleep = false; grab = p.clone(); a0 = Math.atan2(p.z, p.x) + rand(-.5, .5); out.set(Math.cos(a0) * 15.5, 4.2, Math.sin(a0) * 15.5); g.world.audio.sfx(g.world.level === 'n' ? 'gull' : 'squawk', { v: .25 }); }
      } else {
        k = Math.min(1, k + dt / 2.1); const e = ease.io(k); B.position.set(lerp(grab.x, out.x, e), lerp(grab.y + .3, out.y, ease.out(Math.min(1, k * 1.7))), lerp(grab.z, out.z, e)); aim(out.x - grab.x, out.z - grab.z, -.2); B.flap(Math.sin(g.world.t * 20) * .85);
        if (!b.dead) { p.copy(B.position).y -= .24; b.h.rotation.z = Math.sin(g.world.t * 6) * .35; } if (k >= 1) { if (!b.dead) { b.held = false; b.t = 0; b.still = 0; b.v.set(Math.cos(a0) * 2.5, -.5, Math.sin(a0) * 2.5); b.w.set(rand(-4, 4), 0, rand(-4, 4)); } return done(); }
      }
    };
    const aim = (x, z, pitch) => B.rotation.set(pitch, Math.atan2(x, z), 0), done = () => { q.job = null; B.scale.setScalar(s0); q.back = { p: B.position.clone(), k: 0 }; q.a = Math.atan2(B.position.z, B.position.x); };
  }
  /** Birds let go of everything when the deck is cleared for a new game. */
  reset() { for (const k of ['crows', 'gulls']) for (const q of this.g.world.life[k] || []) { q.job = null; q.peck = false; } for (const b of this.g.gibs.bodies) b.claimed = false; }
}
