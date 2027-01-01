// A king in check: the music goes under water, a heart beats, the edges of the picture close in, and everybody near him turns to face what is coming.
import { clamp, lerp, sqToPos } from './util.js';
const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), BEAT = .92;
export class Drama {
  constructor(game) { this.g = game; this.k = 0; this.beat = 0; this.cast = []; this.key = ''; const e = this.el = document.createElement('div'); e.id = 'dread'; e.setAttribute('aria-hidden', 'true'); document.body.append(e); this.calm = matchMedia('(prefers-reduced-motion: reduce)'); }
  /** Who is giving check, who is in it and who stands by him. */
  read() {
    const g = this.g, c = g.chess, t = c.turn(), K = g.find('k', t), key = c.history().length + K; if (key === this.key) return; this.release(); this.key = key; const k = g.at(K); if (!k) return; const foe = t === 'w' ? 'b' : 'w', by = (c.attackers ? c.attackers(K, foe) : []).map(s => g.at(s)).filter(Boolean)[0], at = by ? by.pos : sqToPos(g.lastMove?.to || K);
    this.king = k; for (const p of g.pieces) { if (p.dead || p.color !== t) continue; const d = Math.hypot(p.pos.x - k.pos.x, p.pos.z - k.pos.z), guard = p === k || d < 3; this.cast.push({ p, guard, at, seed: Math.random() * 9, w: 0 }); }
  }
  release() { for (const c of this.cast) if (!c.p.busy && !c.p.dead) { c.p.root.rotation.y = c.p.facing; c.p.apply(); } this.cast = []; this.king = null; this.key = ''; }
  tick(dt) {
    const g = this.g, on = g.started && !g.over && !g.busy && !g.dir.active && !g.endings.on && !g.rival.reviewing && g.chess.inCheck(); if (!on && !this.k) return;
    if (on) this.read(); else if (this.cast.length) this.release(); this.k = clamp(this.k + (on ? dt / .9 : -dt / .6)); const k = this.k * this.k * (3 - 2 * this.k); g.audio.dread?.(on);
    this.beat += dt; if (on && this.beat > BEAT) { this.beat = 0; g.audio.sfx('heart', { v: .75 }); } const b = this.calm.matches ? .5 : Math.exp(-this.beat * 5) + .6 * Math.exp(-Math.abs(this.beat - .25) * 9); this.el.style.opacity = (k * (.42 + .3 * b)).toFixed(3);
    for (const c of this.cast) {
      const p = c.p; if (p.busy || p.dead) continue; const J = p.j, t = g.vfx.t + c.seed, a = wrap(Math.atan2(c.at.x - p.pos.x, c.at.z - p.pos.z) - p.facing);
      if (c.guard) { const y = p.bast ? 0 : clamp(a, -1.5, 1.5); p.root.rotation.y = p.facing + y * k * .8; J.head.rotation.y = lerp(J.head.rotation.y, clamp(a - y * .8, -.7, .7), k); if (!p.up) { J.upper.rotation.x += .13 * k; J.body.position.y = p.pose.hip[1] - .05 * k; } if (p === this.king) J.upper.rotation.z = Math.sin(t * 17) * .008 * k; }
      else if (p.type === 'p') { const look = this.king.pos, h = wrap(Math.atan2(look.x - p.pos.x, look.z - p.pos.z) - p.facing); J.head.rotation.y = lerp(J.head.rotation.y, clamp(Math.sin(t * .9) > .2 ? h : a, -.8, .8), k * .8); J.upper.rotation.z = Math.sin(t * 23) * .012 * k; J.head.rotation.x += .02 * Math.sin(t * 3) * k; }
    }
    if (!this.k) this.el.style.opacity = 0;
  }
}
