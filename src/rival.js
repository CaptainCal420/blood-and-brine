// Captain Calico as the opponent and coach. He runs in the voice assistant on this PC; without it the game plays on with Stockfish.
const $ = s => document.getElementById(s), HOME = `http://127.0.0.1:${+new URLSearchParams(location.search).get('service') || 8421}`, HERE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const CALICO = 5;

export class Rival {
  constructor(game) {
    this.g = game; this.up = false; this.backs = 3; this.used = 0; this.asked = 0; this.say = 0; this.playing = null; this.reviewing = null; this.skillLabel = ''; this.q = new URLSearchParams(location.search);
    const pick = $('rivalpick'); if (!HERE) { pick.remove(); $('rv').remove(); this.off = true; return; }
    try { $('rv-coach').checked = localStorage.getItem('bb-coach') !== '0'; $('rv-voice').checked = localStorage.getItem('bb-voice') !== '0'; } catch { /* private mode */ }
    $('rv-coach').onchange = e => { try { localStorage.setItem('bb-coach', e.target.checked ? 1 : 0); } catch { /* private mode */ } }; $('rv-voice').onchange = e => { try { localStorage.setItem('bb-voice', e.target.checked ? 1 : 0); } catch { /* private mode */ } if (!e.target.checked) this.hush(); };
    $('rv-hint').onclick = () => { this.hint(); $('rv-hint').blur(); }; $('rv-back').onclick = () => this.answer(true); $('rv-on').onclick = () => this.answer(false); $('rv-review').onclick = () => { $('over').hidden = true; this.open(this.last); };
    $('rv-prev').onclick = () => this.step(-1); $('rv-next').onclick = () => this.step(1); $('rv-done').onclick = () => { this.close(); game.quit(); };
    this.wake(); setInterval(() => this.listen(), 1000); setInterval(() => { if (!$('start').hidden && !this.waking) this.wake(); }, 4000);
  }
  /** True while he is the opponent in a game that is under way. */
  get on() { return !this.off && this.g.level === CALICO && this.g.started && !this.g.net.on && !this.reviewing && 'wb'.includes(this.g.mode); }
  uci() { return this.g.chess.history({ verbose: true }).map(m => m.from + m.to + (m.promotion || '')); }
  async ask(path, body = {}, ms = 20000) { try { const r = await fetch(HOME + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) }); this.up = r.ok || r.status < 500; return r.ok ? await r.json() : null; } catch { this.up = false; return null; } }
  setSkill(sk) { if (!sk || this.off) return; this.skillLabel = sk.label || ''; const el = $('rv-skill'); if (el && this.skillLabel) el.textContent = this.skillLabel; }
  /** Is he there? Asked again while the start screen is up, as he may still be waking. */
  async wake() {
    this.waking = true; const h = await this.ask('/hello', {}, 8000); this.waking = false; const n = $('rivalnote'); n.textContent = h ? h.record : 'He is asleep. Start the voice assistant to play him (or pick Captain Calico in AI for browser skill-matching).'; if (h && h.skill) this.setSkill(h.skill); for (const r of $('rivalpick').querySelectorAll('input')) r.disabled = !h;
    if (h && this.q.has('calico')) { const side = this.q.get('calico'); this.q.delete('calico'); const r = document.querySelector(`[name=mode][value="${side === 'b' ? 'cb' : 'cw'}"]`); r.checked = true; }
    if (h && this.q.has('review')) { const id = this.q.get('review'); this.q.delete('review'); const v = await this.ask('/review', { id }); if (v && v.moments) { await this.g.engine.ready; this.g.audio.start(); this.g.started = true; $('start').hidden = true; this.open(v); } }
    return !!h;
  }
  begin() { this.backs = 3; this.used = 0; this.asked = 0; this.last = null; this.settle(false); this.hush(); this.panel(); if (this.on) { this.text('Your move, captain. I am matching your pace.'); this.talk({ kind: 'hello' }); } }
  panel() { if (this.off) return; const on = this.on || !!this.reviewing; $('rv').hidden = !on; document.body.classList.toggle('rival', on); $('rv').classList.toggle('review', !!this.reviewing); $('rv-hint').disabled = !this.g.human() || this.g.over; }
  text(t) { $('rv-text').textContent = t; }
  // ---- playing
  /** His move, or null to let Stockfish play it. Waits while a take-back is on offer; false if it was taken. */
  async best() {
    const ep = this.g.epoch, r = await this.ask('/move', { moves: this.uci(), you: this.g.mode, coach: $('rv-coach').checked, backs: this.backs }); if (ep !== this.g.epoch) return false; if (!r || !r.move) { if (!r) this.text('Voice service quiet — browser Stockfish is matching your skill.'); return null; }
    if (r.skill) this.setSkill(r.skill);
    this.asked = 0; const t = r.talk, late = t && /^(took|check)$/.test(t.kind); this.after = late ? this.fetchTalk(t) : null; if (t && !late) this.talk(t);
    if (r.marks && r.offer) { this.g.marksRv = r.marks; this.g.paint(); }
    if (r.offer) { const ask = /\?$/.test(r.offer) ? r.offer : `${r.offer} Take it back?`; this.offer(ask); const back = await new Promise(res => { this.choose = res; }); this.settle(); if (ep !== this.g.epoch) return false; if (back) { this.g.marksRv = null; this.g.paint(); this.backs--; this.used++; this.text(`Go on, then. ${this.backs} take-back${this.backs === 1 ? '' : 's'} left.`); await this.g.undo(); return false; } this.g.marksRv = null; this.g.paint(); }
    return r.move;
  }
  offer(why) { $('rv-offer').hidden = false; $('rv-why').textContent = why; $('rv-back').focus({ preventScroll: true }); }
  settle(v) { if (this.off) return; $('rv-offer').hidden = true; const c = this.choose; this.choose = null; if (c && v !== undefined) c(v); }
  answer(back) { this.settle(back); }
  /** After any move has finished on the board. */
  moved() { if (this.off) return; this.panel(); const a = this.after; this.after = null; if (a) a.then(r => this.play(r)); }
  async hint() { if (!this.on || !this.g.human() || this.g.over) return; this.asked++; const n = this.uci().length, r = await this.ask('/hint', { moves: this.uci(), you: this.g.mode, asked: this.asked }); if (!r || n !== this.uci().length) return; this.text(r.text); this.talk({ kind: 'say', text: r.text }); if (r.from) { this.g.marksRv = { good: [r.from, r.to], target: r.targets || [] }; this.g.paint(); } }
  async over() {
    if (!this.on) return; this.settle(false); const c = this.g.chess, mate = c.isCheckmate(), kind = !mate ? 'drawn' : c.turn() === this.g.mode ? 'won' : 'beaten'; $('rv-review').hidden = false; $('rv-review').disabled = true; $('rv-review').textContent = 'He is going over your game…'; $('rv-score').textContent = '';
    const line = this.fetchTalk({ kind }), r = await this.ask('/over', { moves: this.uci(), you: this.g.mode, used: this.used }, 90000); if (r && r.skill) this.setSkill(r.skill); this.play(await line); this.last = r; $('rv-review').disabled = !(r && r.moments); $('rv-review').textContent = r ? 'Go over it with Calico' : 'No review this time'; $('rv-score').textContent = r ? r.record : '';
  }
  // ---- what he hears and says
  async listen() { if (!this.on || document.hidden && !this.up) return; const r = await this.ask('/orders', this.g.busy || this.waiting ? {} : { moves: this.uci(), you: this.g.mode }, 4000); for (const o of (r && r.orders) || []) { if (o === 'hint') this.hint(); else if (o === 'back') { if (this.choose) this.answer(true); else if (this.g.human() && !this.g.busy) this.g.undo(); } else if (o === 'on') this.answer(false); else if (this.g.human() && !this.g.busy) this.g.play({ from: o.slice(0, 2), to: o.slice(2, 4), promotion: o[4] }); } }
  fetchTalk(t) { return this.ask('/talk', t, 15000).then(r => r && r.text ? { ...r, n: ++this.say } : null); }
  async talk(t) { this.play(await this.fetchTalk(t)); }
  hush() { if (this.playing) { try { this.playing.stop(); } catch { /* ended */ } this.playing = null; } }
  async play(r) {
    if (!r) return; this.text(r.text); const A = this.g.audio; if (!$('rv-voice').checked || !r.wav || !A.ctx || A.ctx.state !== 'running') return; const b = await A.ctx.decodeAudioData(Uint8Array.from(atob(r.wav), c => c.charCodeAt(0)).buffer);
    this.hush(); const s = this.playing = A.ctx.createBufferSource(); s.buffer = b; s.connect(A.bus.voice); s.onended = () => { if (this.playing === s) this.playing = null; $('rv').classList.remove('talking'); }; $('rv').classList.add('talking'); A.duckMusic(.3, b.duration); s.start(); this.spoke = (this.spoke || 0) + 1;
  }
  // ---- going over a game
  open(v) { if (!v || !v.moments) return; const g = this.g; if (g.endings.on) g.endings.restore(); g.dir.marks(true); g.over = true; g.epoch++; this.reviewing = v; this.at = -1; g.gibs.clear(); if (v.game_elo && $('rv-skill')) $('rv-skill').textContent = `Match Performance: ~${v.game_elo} Elo (${v.game_tier || 'Corsair'})`; this.panel(); g.moved = false; g.view(v.you); if (v.moments.length) this.step(1); else { this.text(v.said); this.talk({ kind: 'say', text: v.said }); $('rv-count').textContent = ''; } }
  step(d) { const v = this.reviewing, n = v.moments.length; if (!n) return; this.at = Math.max(0, Math.min(n - 1, this.at + d)); const m = v.moments[this.at], g = this.g; g.chess.load(m.fen); g.sel = null; g.lastMove = null; g.marksRv = { bad: [m.played.slice(0, 2), m.played.slice(2, 4)], good: [m.best.slice(0, 2), m.best.slice(2, 4)], target: m.targets || [] }; g.setup(); $('status').textContent = 'Going over your game'; this.text(m.text); $('rv-count').textContent = `${this.at + 1} of ${n}`; $('rv-prev').disabled = !this.at; $('rv-next').disabled = this.at === n - 1; this.talk({ kind: 'say', text: m.text }); }
  close() { this.reviewing = null; this.g.marksRv = null; this.hush(); this.panel(); }
}
