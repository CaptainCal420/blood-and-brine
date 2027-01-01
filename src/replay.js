// The best kills of the game, played back to back in slow motion on the deck they happened on, and filmed if you want to keep them.
import { Chess } from 'chess.js';
import { sqToPos } from './util.js';
const VAL = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }, MOST = 3, $ = id => document.getElementById(id);
/** How good a kill was to watch: small fry taking big fish, knights, revenge, and the one that ended it. */
export function rate(k, last) { return VAL[k.v] * 1.6 - VAL[k.a] * .35 + (k.v === 'n' ? 2 : 0) + (k.a === 'n' ? 1 : 0) + (k.due ? 5 : 0) + (k.a === 'p' && k.v !== 'p' ? 2 : 0) + (k.ply === last ? 2.5 : 0); }
/** The few worth showing, in the order they happened, and no two alike if it can be helped. */
export function best(kills, most = MOST) { const last = Math.max(0, ...kills.map(k => k.ply)), L = [...kills].sort((x, y) => rate(y, last) - rate(x, last) || y.ply - x.ply), out = []; for (const fresh of [true, false]) for (const k of L) { if (out.length >= most) break; if (out.includes(k) || (fresh && out.some(o => o.c === k.c && o.a === k.a && o.v === k.v))) continue; out.push(k); } return out.sort((x, y) => x.ply - y.ply); }
const TYPES = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm'];
export class Replay {
  constructor(game) { this.g = game; this.kills = []; this.on = false; this.cam = null; $('reel').onclick = () => this.play(); $('reel-wide').onclick = () => this.play('wide'); $('reel-tall').onclick = () => this.play('tall'); $('reel-stop').onclick = () => this.stop(); }
  clear() { this.kills = []; }
  note(ply, A, V, m, due) { this.kills = this.kills.filter(k => k.ply < ply); this.kills.push({ ply, c: A.color, a: A.type, v: V.type, from: m.from, to: m.to, due: due ? { ...due } : null }); }
  /** Take-backs take the kill back too. */
  trim(ply) { this.kills = this.kills.filter(k => k.ply <= ply); }
  get can() { return typeof MediaRecorder !== 'undefined' && !!HTMLCanvasElement.prototype.captureStream; }
  /** Show or hide the buttons on the last screen. */
  offer() { const n = this.kills.length; $('reel').hidden = !n; $('reel-wide').hidden = $('reel-tall').hidden = !n || !this.can; $('reel').textContent = n > 1 ? 'Watch the best kills' : 'Watch the kill'; }
  async play(film) {
    const g = this.g, L = best(this.kills); if (this.on || !L.length || !g.over || g.busy || g.dir.active) return; const ep = g.epoch, real = g.chess, mode = g.dir.speedMode, hist = real.history({ verbose: true }), live = g.career.live; this.on = true; this.quit = false; g.busy = true; $('over').hidden = true; document.body.classList.add('reel'); $('reel-stop').hidden = false; g.quips.hush(); g.audio.victory?.(false);
    try {
      if (g.endings.on) g.endings.restore(); g.dir.marks(true); g.dir.speedMode = 'cinematic'; g.dir.pace = .72; if (film) this.roll(film);
      for (const k of L) {
        if (this.quit || ep !== g.epoch) break; const c = new Chess(); for (const m of hist.slice(0, k.ply - 1)) c.move(m.san); g.chess = c; g.gibs.clear(); g.pieces.forEach(p => p.dispose()); g.pieces = []; g.lastMove = null; g.sync(); g.hl.clear(); g.view(k.c, true);
        const m = hist[k.ply - 1], A = g.at(m.from), V = g.at(m.flags.includes('e') ? m.to[0] + m.from[1] : m.to); if (!A || !V) continue; await new Promise(r => setTimeout(r, 350)); if (this.quit) break; await g.dir.play(A, V, sqToPos(m.to), k.due); await new Promise(r => setTimeout(r, 300));
      }
    } catch (e) { console.error(e); }
    finally { g.dir.pace = 1; g.dir.speedMode = mode; const clip = await this.cut(this.quit); this.on = false; document.body.classList.remove('reel'); $('reel-stop').hidden = true; if (ep === g.epoch) { g.chess = real; g.busy = false; g.gibs.clear(); g.pieces.forEach(p => p.dispose()); g.pieces = []; g.setup(); g.career.live = live; g.view(g.pov, true); $('over').hidden = false; $('again').focus(); if (clip) this.save(clip, film); } }
  }
  stop() { this.quit = true; if (this.g.dir.active) this.g.dir.skip(); }
  /** Start the camera. tall: 9 by 16, for a phone. */
  roll(film) {
    const tall = film === 'tall', c = document.createElement('canvas'); c.width = tall ? 1080 : 1920; c.height = tall ? 1920 : 1080; const x = c.getContext('2d', { alpha: false }), type = TYPES.find(t => MediaRecorder.isTypeSupported(t)); if (!type) return; const S = c.captureStream(30), a = this.g.audio; if (a.ctx) { this.tap = a.ctx.createMediaStreamDestination(); a.master.connect(this.tap); for (const t of this.tap.stream.getAudioTracks()) S.addTrack(t); }
    const r = new MediaRecorder(S, { mimeType: type, videoBitsPerSecond: 12e6, audioBitsPerSecond: 160e3 }), bits = []; r.ondataavailable = e => e.data.size && bits.push(e.data); r.start(1000); this.cam = { c, x, r, bits, type, tall, stream: S };
  }
  /** After every frame the game draws: copy it into the film, with its title. */
  frame() {
    const q = this.cam; if (!q) return; const { c, x, tall } = q, v = this.g.renderer.domElement, W = c.width, H = c.height, k = Math.max(W / v.width, H / v.height), w = v.width * k, h = v.height * k; x.drawImage(v, (W - w) / 2, (H - h) / 2, w, h);
    const t = document.body.classList.contains('kc') ? $('killtitle') : null, u = tall ? 1.15 : 1; x.textAlign = 'center'; x.shadowColor = '#000'; x.shadowBlur = 18 * u; if (t) { let s = 76 * u; const a = t.firstChild.textContent, b = t.lastChild.textContent; x.font = `${s}px Pirata One,Georgia,serif`; const wd = x.measureText(a).width; if (wd > W * .88) { s *= W * .88 / wd; x.font = `${s}px Pirata One,Georgia,serif`; } const y = H * (tall ? .84 : .87); x.fillStyle = '#ffe3a1'; x.fillText(a, W / 2, y); x.font = `${34 * u}px Oswald,Arial,sans-serif`; x.fillStyle = '#fff4d8'; x.fillText(b, W / 2, y + 52 * u); }
    x.font = `${30 * u}px Pirata One,Georgia,serif`; x.globalAlpha = .8; x.fillStyle = '#ffe3a1'; x.fillText('Blood & Brine', W / 2, (tall ? 90 : 52) * u); x.globalAlpha = 1; x.shadowBlur = 0;
  }
  async cut(drop) { const q = this.cam; if (!q) return null; this.cam = null; const end = new Promise(r => { q.r.onstop = r; }); q.r.stop(); await end; for (const t of q.stream.getTracks()) t.stop(); if (this.tap) { try { this.g.audio.master.disconnect(this.tap); } catch { /* already gone */ } this.tap = null; } return drop || !q.bits.length ? null : new Blob(q.bits, { type: q.type.split(';')[0] }); }
  save(b, film) { const a = document.createElement('a'), d = new Date(), z = n => String(n).padStart(2, '0'); a.href = URL.createObjectURL(b); a.download = `blood-and-brine-${film}-${d.getFullYear()}${z(d.getMonth() + 1)}${z(d.getDate())}-${z(d.getHours())}${z(d.getMinutes())}.${b.type.includes('mp4') ? 'mp4' : 'webm'}`; this.saved = { name: a.download, size: b.size, type: b.type }; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 30000); }
}
