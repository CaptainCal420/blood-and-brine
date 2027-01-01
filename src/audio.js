// Layered foley (recorded samples over WebAudio synthesis), war cries, and an adaptive three-stage score.
import { rand, pick, clamp } from './util.js';
const N = { D2: 73.42, F2: 87.31, G2: 98, A2: 110, Bb2: 116.54, C3: 130.81, D3: 146.83, E3: 164.81, F3: 174.61, G3: 196, A3: 220, Bb3: 233.08, C4: 261.63, 'C#4': 277.18, D4: 293.66, E4: 329.63, F4: 349.23, G4: 392, A4: 440, Bb4: 466.16, C5: 523.25, D5: 587.33 };

/** The Navy's victory song, e.g. 'assets/music/navy_win.mp3'. null until there is one. */
const NAVY_SONG = null;
export class GameAudio {
  constructor() { this.ctx = null; this.buf = {}; this.stems = [null, null, null]; this.vol = { master: .85, music: .5, sfx: .9, voice: 1 }; this.stage = 0; this.mode = 'orchestra'; this.lastVoice = 0; this.log = []; this.ready = null; }
  /** Must be called from a user gesture. */
  start() {
    if (this.ctx) { this.ctx.resume(); return this.ready; }
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)(); const g = v => { const x = c.createGain(); x.gain.value = v; return x; };
    this.master = g(this.vol.master); const comp = c.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 5; comp.attack.value = .003; comp.release.value = .2; this.master.connect(comp).connect(c.destination);
    this.bus = { music: g(this.vol.music), sfx: g(this.vol.sfx), voice: g(this.vol.voice) }; this.duck = g(1); this.under = c.createBiquadFilter(); this.under.type = 'lowpass'; this.under.frequency.value = 20000; this.hole = g(1); this.calm = g(1); this.calm.connect(this.bus.sfx); this.bus.music.connect(this.duck).connect(this.hole).connect(this.under).connect(this.master); this.bus.sfx.connect(this.master); this.bus.voice.connect(this.master);
    const L = c.sampleRate * 2.4, ir = c.createBuffer(2, L, c.sampleRate); for (let ch = 0; ch < 2; ch++) { const d = ir.getChannelData(ch); for (let i = 0; i < L; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / L, 3.2); } this.verb = c.createConvolver(); this.verb.buffer = ir; const vg = g(.32); this.verb.connect(vg).connect(this.master);
    const nb = this.noise = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), nd = nb.getChannelData(0); for (let i = 0; i < nd.length; i++) nd[i] = Math.random() * 2 - 1; this._ambience(); this.scoreG = g(this.war || this.wantWar ? 0 : 1); this.scoreG.connect(this.bus.music); this.synthG = g(0); this.synthG.connect(this.scoreG); this.layers = [g(1), g(0), g(0)]; this.layers.forEach(l => l.connect(this.synthG)); this._sequencer();
    return this.ready = this._load();
  }
  async _load() {
    const m = await (await fetch('assets/audio/manifest.json')).json(), dec = async u => this.ctx.decodeAudioData(await (await fetch(u)).arrayBuffer()); await Promise.all(m.files.map(async f => { try { this.buf[f] = await dec(`assets/audio/${f}.mp3`); } catch (e) { /* synth layer covers it */ } }));
    this.score = await Promise.all(m.music.map(f => dec(`assets/music/${f}.mp3`).catch(() => null))); this._score();
  }
  setVol(k, v) { this.vol[k] = v; if (!this.ctx) return; (k === 'master' ? this.master : this.bus[k]).gain.setTargetAtTime(v, this.ctx.currentTime, .05); }
  // ---- score
  setMode(m) { this.mode = m; if (this.ctx) this._score(); }
  async loadStem(i, file) { if (!this.ctx) await this.start(); this.stems[i] = await this.ctx.decodeAudioData(await file.arrayBuffer()); this.mode = 'custom'; this._score(true); }
  setStage(s) { if (s === this.stage) return; this.stage = s; if (this.ctx) this._score(); }
  _score(force) {
    const c = this.ctx, t = c.currentTime; const src = this.mode === 'synth' ? null : (this.mode === 'custom' ? this.stems[this.stage] || this.stems.find(Boolean) : null) || (this.score && this.score[this.stage]);
    this.synthG.gain.setTargetAtTime(src ? 0 : .8, t, .6); this.layers.forEach((l, i) => l.gain.setTargetAtTime(i <= this.stage ? 1 : 0, t, .8)); this.seqOn = !src;
    if (this.cur && this.cur.b === src && !force) return; if (this.cur && this.cur.n) { const o = this.cur; o.g.gain.setTargetAtTime(0, t, .7); o.n.stop(t + 4); } this.cur = { b: src }; if (src) { const n = c.createBufferSource(), g = c.createGain(); n.buffer = src; n.loop = true; g.gain.value = 0; g.gain.setTargetAtTime(1, t, .8); n.connect(g).connect(this.scoreG); n.start(); this.cur = { b: src, n, g }; }
  }
  /** Techno shanty for a pirate win: takes over from the score until the deck is cleared. */
  victory(on, side = 'w') {
    if (on && side === 'b') { if (!NAVY_SONG || !this.ctx || this.jig) return; (this.navyBuf ||= fetch(NAVY_SONG).then(r => r.arrayBuffer()).then(b => this.ctx.decodeAudioData(b)).catch(() => null)).then(b => { if (!b || this.jig || !this.wantNavy) return; const t = this.ctx.currentTime, n = this.ctx.createBufferSource(), g = this.ctx.createGain(); n.buffer = b; n.loop = true; g.gain.value = .9; n.connect(g).connect(this.bus.music); n.start(); this.jig = { n, g }; this.synthG.gain.setTargetAtTime(0, t, .2); if (this.cur?.g) this.cur.g.gain.setTargetAtTime(0, t, .2); }); this.wantNavy = true; return; }
    if (!on) this.wantNavy = false;
    if (!this.ctx || !!this.jig === on || (on && !this.buf.shanty)) return; const t = this.ctx.currentTime;
    if (on) { const n = this.ctx.createBufferSource(), g = this.ctx.createGain(); n.buffer = this.buf.shanty; n.loop = true; n.loopStart = 3.64; n.loopEnd = 3.64 + 20 * 240 / 132; /* twenty bars at 132 bpm */ g.gain.value = .9; n.connect(g).connect(this.bus.music); n.start(); this.jig = { n, g }; this.synthG.gain.setTargetAtTime(0, t, .2); if (this.cur && this.cur.g) this.cur.g.gain.setTargetAtTime(0, t, .2); }
    else { this.jig.g.gain.setTargetAtTime(0, t, .3); this.jig.n.stop(t + 2); this.jig = null; if (this.cur && this.cur.g) this.cur.g.gain.setTargetAtTime(1, t, .8); else this.synthG.gain.setTargetAtTime(.8, t, .8); }
  }
  /** War drums for the title screen, over the top of everything else until a game begins. Sixty-eight seconds and a bit, going round for ever. */
  async title(on) {
    this.wantWar = on; const c = this.ctx; if (!c || !!this.war === on) return; if (on) { const b = await (this.warBuf ||= fetch('assets/music/wardrums.mp3').then(r => r.arrayBuffer()).then(b => c.decodeAudioData(b)).catch(() => null)); if (!b || !this.wantWar || this.war) return; const n = c.createBufferSource(), g = c.createGain(), t = c.currentTime; n.buffer = b; n.loop = true; n.loopStart = .5; n.loopEnd = .5 + 24 * 4 * 60 / 84; g.gain.value = 0; g.gain.setTargetAtTime(1, t, .5); n.connect(g).connect(this.bus.music); n.start(t, .5); this.war = { n, g, t }; this.scoreG.gain.setTargetAtTime(0, t, .25); return; }
    const t = c.currentTime, w = this.war; this.war = null; w.g.gain.setTargetAtTime(0, t, .45); w.n.stop(t + 3); this.scoreG.gain.setTargetAtTime(1, t + .4, .7);
  }
  /** How many beats of the war drums have gone by, or null when they are not playing. */
  titleBeat() { return this.war && this.ctx.state === 'running' ? (this.ctx.currentTime - this.war.t) * 84 / 60 : null; }
  /** A king in check: the score sinks until only its bones are left. */
  dread(on) { if (!this.ctx || !!this.dreading === on) return; this.dreading = on; const t = this.ctx.currentTime, f = this.under.frequency; f.cancelScheduledValues(t); f.setTargetAtTime(on ? 260 : 20000, t, on ? .35 : .5); }
  /** A breath of nothing just before the blow: sea and music drop away, and come back with it. */
  pocket(d = .13) { if (!this.ctx) return; const t = this.ctx.currentTime; for (const g of [this.hole, this.calm]) { g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(.04, t, .012); g.gain.setTargetAtTime(1, t + d, .05); } this.pockets = (this.pockets || 0) + 1; }
  duckMusic(v = .4, d = 2) { if (!this.ctx) return; const t = this.ctx.currentTime, g = this.duck.gain; g.cancelScheduledValues(t); g.setTargetAtTime(v, t, .08); g.setTargetAtTime(1, t + d, .7); }
  /** Synthesised fallback score: original D-minor 6/8 anthem in three stackable layers. */
  _sequencer() {
    const c = this.ctx; let step = 0, next = c.currentTime + .1; const ost = [['D2', 'A2', 'D3', 'A2', 'F2', 'A2'], ['Bb2', 'F2', 'D3', 'Bb2', 'F2', 'D3'], ['F2', 'C3', 'F3', 'C3', 'A2', 'C3'], ['C3', 'G2', 'E3', 'C3', 'G2', 'E3'], ['D2', 'A2', 'D3', 'E3', 'F3', 'E3'], ['G2', 'D3', 'G3', 'D3', 'Bb2', 'D3'], ['A2', 'E3', 'A3', 'E3', 'C#4', 'E3'], ['D2', 'A2', 'D3', 'F3', 'E3', 'D3']];
    const mel = [['D4', 3], ['F4', 1], ['G4', 2], ['A4', 4], ['F4', 2], ['Bb4', 3], ['A4', 1], ['G4', 2], ['E4', 4], ['C4', 2], ['D4', 2], ['E4', 1], ['F4', 3], ['G4', 3], ['Bb4', 3], ['A4', 4], ['C#4', 2], ['D4', 6]]; const at = {}; let k = 0; for (const [n, l] of mel) { at[k] = [n, l]; k += l; }
    const osc = (type, f, t, d, v, out, cut, det = 0) => { const o = c.createOscillator(), g = c.createGain(), q = c.createBiquadFilter(); o.type = type; o.frequency.value = f; o.detune.value = det; q.type = 'lowpass'; q.frequency.setValueAtTime(cut * .5, t); q.frequency.linearRampToValueAtTime(cut, t + d * .25); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .025); g.gain.setTargetAtTime(0, t + d * .75, d * .16); o.connect(q).connect(g).connect(out); o.start(t); o.stop(t + d * 1.7); };
    const drum = (t, v, f, out) => { const o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(f * 2.2, t); o.frequency.exponentialRampToValueAtTime(f, t + .09); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + .55); o.connect(g).connect(out); g.connect(this.verb); o.start(t); o.stop(t + .6); this._n(t, .06, 900, 'lowpass', v * .4, out); };
    setInterval(() => { if (!this.seqOn || c.state !== 'running') { next = Math.max(next, c.currentTime + .1); return; } while (next < c.currentTime + .25) { const bar = Math.floor(step / 6) % 8, i = step % 6, t = next, [a, b, d] = this.layers, f = N[ost[bar][i]]; osc('sawtooth', f, t, .19, i % 3 ? .1 : .17, a, 1300); osc('sawtooth', f, t, .19, .07, a, 900, 9); if (i === 0) { drum(t, .55, 52, a); osc('sawtooth', N[ost[bar][0]], t, 1.05, .05, a, 500, -6); } if (i === 3) drum(t, .3, 66, a);
      if (i === 0 || i === 3 || i === 5) drum(t, .42, i ? 80 : 58, b); this._n(t, .05, 3800, 'bandpass', i % 3 ? .05 : .12, b); const m = at[step % 48]; if (m) { const L = m[1] * .178; osc('square', N[m[0]], t, L, .04, b, 2300, 5); osc('sawtooth', N[m[0]], t, L, .055, b, 2600, -5); for (const x of [-7, 0, 7]) osc('sawtooth', N[m[0]] / 2, t, L, .075, d, 1500, x); osc('sawtooth', N[m[0]], t, L, .06, d, 2800); } drum(t, i % 2 ? .22 : .4, 95 - i * 6, d); if (i === 0) for (const x of [1, 1.5, 2]) osc('sawtooth', N[ost[bar][0]] / 2 * x, t, 1.1, .07, d, 700); step++; next += .178; } }, 60);
  }
  _ambience() { const c = this.ctx, n = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); n.buffer = this.noise; n.loop = true; f.type = 'lowpass'; f.frequency.value = 420; g.gain.value = .07; l.frequency.value = .11; lg.gain.value = .04; l.connect(lg).connect(g.gain); n.connect(f).connect(g).connect(this.calm); n.start(); l.start(); }
  // ---- synth building blocks
  _n(t, d, f, type, v, out = this.bus.sfx, q = .8, f2 = 0) { const c = this.ctx, n = c.createBufferSource(), b = c.createBiquadFilter(), g = c.createGain(); n.buffer = this.noise; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); n.connect(b).connect(g).connect(out); n.start(t, rand(1.2), d + .05); return g; }
  _o(t, d, f, f2, type, v, out = this.bus.sfx) { const c = this.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(1, f2), t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0008, t + d); o.connect(g).connect(out); o.start(t); o.stop(t + d + .05); return g; }
  _s(name, v = 1, r = 1, t = 0, out = this.bus.sfx, dur) { const b = this.buf[name]; if (!b) return false; const n = this.ctx.createBufferSource(), g = this.ctx.createGain(); n.buffer = b; n.playbackRate.value = r; g.gain.value = v; if (dur) g.gain.setTargetAtTime(0, t + dur, .12); n.connect(g).connect(out); n.start(t); return true; }
  sfx(name, o = {}) {
    this.log.push(name); if (this.log.length > 400) this.log.splice(0, 200); const c = this.ctx; if (!c || c.state !== 'running') return; const v = o.v ?? 1, t = c.currentTime + (o.d || 0), n = (d, f, ty, a, q, f2) => this._n(t, d, f, ty, a * v, undefined, q, f2), s = (d, f, f2, ty, a) => this._o(t, d, f, f2, ty, a * v), S = (nm, a = 1, r = 1, dur) => this._s(nm, a * v, r * rand(.93, 1.07), t, undefined, dur);
    switch (name) {
      case 'step': n(.09, rand(160, 260), 'lowpass', .5); if (o.metal) n(.06, rand(2600, 4200), 'bandpass', .09, 6); break;
      case 'clank': for (const f of [1320, 2130, 3370]) s(rand(.12, .3), f * rand(.9, 1.1), f * .97, 'triangle', .07); n(.03, 5000, 'highpass', .2); break;
      case 'clatter': for (let i = 0; i < 3; i++) this._o(t + i * rand(.05, .09), .13, rand(1500, 3300), 1400, 'triangle', .06 * v); n(.05, 3000, 'bandpass', .16); break;
      case 'thud': s(.16, 110, 42, 'sine', .55); n(.1, 420, 'lowpass', .45); break;
      case 'splat': n(.16, 700, 'lowpass', .7, 1, 160); n(.09, 1800, 'bandpass', .2, 2); break;
      case 'whoosh': n(.26, 500, 'bandpass', .5, 1.4, 2400); break;
      case 'slice': S(pick(['slice1', 'slice2']), 1); n(.12, 6000, 'highpass', .28); n(.24, 900, 'lowpass', .5, 1, 120); s(.35, 2900, 2500, 'triangle', .04); break;
      case 'crunch': S('crunch', 1.1); for (let i = 0; i < 6; i++) this._n(t + i * .022, .03, rand(1200, 3600), 'bandpass', .4 * v, undefined, 5); s(.14, 150, 50, 'sine', .5); break;
      case 'neigh': if (!S('neigh', .9)) { s(.9, 1250, 420, 'sawtooth', .1); n(.8, 1700, 'bandpass', .2, 4, 700); } break;
      case 'hoof': s(.07, rand(210, 260), 90, 'sine', .5); n(.045, rand(700, 1100), 'bandpass', .5, 1.5); break;
      case 'scream_wq': case 'scream_bq': if (!S(name, .9)) s(.6, 980, 420, 'sawtooth', .1); break;
      case 'scream': if (!S(pick(['scream1', 'scream2']), .75, o.r || 1)) s(.6, 720, 260, 'sawtooth', .12); break;
      case 'pistol': n(.14, 2400, 'lowpass', 1, .6, 300); n(.03, 6000, 'highpass', .6); s(.2, 190, 45, 'sine', .8); this._n(t, .5, 900, 'lowpass', .3 * v, this.verb); break;
      case 'magnum': n(.2, 3000, 'lowpass', 1.2, .6, 200); s(.32, 160, 32, 'sine', 1.1); this._n(t, .7, 700, 'lowpass', .5 * v, this.verb); break;
      case 'rifle': n(.09, 3600, 'lowpass', .8, .6, 500); n(.02, 7000, 'highpass', .5); s(.12, 210, 60, 'sine', .55); this._n(t, .3, 1400, 'lowpass', .2 * v, this.verb); break;
      case 'sniper': S('sniper', 1.3); n(.03, 7000, 'highpass', 1.2); s(.5, 120, 26, 'sine', 1.2); this._n(t, 1.4, 1100, 'lowpass', .5 * v, this.verb); break;
      case 'cannon': S('cannon', 1.25); s(.95, 95, 21, 'sine', 1.5); n(.35, 1500, 'lowpass', 1, .7, 90); break;
      case 'boom': S('boom', 1.1, 1, 2.2); s(.8, 82, 20, 'sine', 1.4); n(.5, 1100, 'lowpass', .9, .7, 70); break;
      case 'heart': s(.2, 62, 34, 'sine', .9); this._o(t + .24, .22, 54, 30, 'sine', .65 * v); break;
      case 'cock': n(.025, 4200, 'bandpass', .5, 4); this._n(t + .09, .03, 2600, 'bandpass', .6 * v, undefined, 5); this._o(t + .09, .06, 1700, 900, 'triangle', .1 * v); break;
      case 'draw': s(.55, 2600, 4200, 'triangle', .05); s(.5, 3900, 5600, 'sine', .035); n(.4, 5200, 'bandpass', .2, 3, 7600); break;
      case 'deep': s(1.1, 70, 24, 'sine', .8); n(.9, 300, 'lowpass', .35, .7, 60); break;
      case 'thump': s(.16, 240, 70, 'sine', .8); n(.07, 800, 'lowpass', .5); break;
      case 'whistle': s(o.dur || .5, 1500, 620, 'sine', .1); n(o.dur || .5, 1900, 'bandpass', .12, 9, 800); break;
      case 'fuse': n(o.dur || .6, 5200, 'highpass', .16); break;
      case 'chain': for (let i = 0; i < 12; i++) this._o(t + i * .045 + rand(.02), .07, rand(1700, 3900), 1500, 'triangle', .045 * v); n(.5, 900, 'bandpass', .2, 1.5, 2200); break;
      case 'cheer': case 'jeer': case 'creak': case 'screech': case 'gulp': S(name); break;
      case 'splash': n(.7, 1600, 'lowpass', .7, .6, 280); n(.25, 4000, 'bandpass', .3, .6); s(.2, 130, 50, 'sine', .4); break;
      case 'shark': S('shark', 1.3); n(1.2, 1000, 'lowpass', .4, .6, 300); break;
      case 'slam': n(.3, 700, 'lowpass', 1, .8, 80); s(.35, 90, 30, 'sine', 1); n(.15, 2400, 'bandpass', .3); break;
      case 'slap': n(.13, 1300, 'lowpass', .8, .9, 220); break;
      case 'tear': for (let i = 0; i < 10; i++) this._n(t + i * .035, .05, rand(500, 2300), 'bandpass', .5 * v, undefined, 2.5); S('slice1', .8, .72); break;
      case 'roar': S('roar', 1.35, .92, o.dur || 3.4); s(1.6, 62, 27, 'sawtooth', .3); break;
      case 'voodoo': for (const f of [73, 110, 155]) s(1.3, f, f * .7, 'sawtooth', .07); n(1.1, 380, 'bandpass', .4, 5, 1300); break;
      case 'horn': for (const [i, f] of [98, 98, 147].entries()) for (const d of [.995, 1.005]) { const g = c.createGain(), q = c.createBiquadFilter(), x = c.createOscillator(), T = t + i * .42; x.type = 'sawtooth'; x.frequency.value = f * d; q.type = 'lowpass'; q.frequency.setValueAtTime(280, T); q.frequency.linearRampToValueAtTime(1100, T + .14); const L = i === 2 ? 1.2 : .36; g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(.2 * v, T + .06); g.gain.setTargetAtTime(0, T + L * .75, .09); x.connect(q).connect(g); g.connect(this.bus.sfx); g.connect(this.verb); x.start(T); x.stop(T + L + .6); } break;
      case 'thunder': n(2.6, 260, 'lowpass', 1.1, .5, 50); break;
      case 'bell': for (const [f, a, d] of [[784, .1, 2.6], [1571, .07, 1.9], [2110, .045, 1.3], [3180, .03, .7]]) s(d, f, f * .999, 'sine', a); n(.02, 5200, 'highpass', .08); break;
      case 'gull': for (let i = 0; i < 3; i++) { this._o(t + i * .27, .2, 1250 + rand(150), 820, 'triangle', .035 * v); this._o(t + i * .27, .2, 2500, 1640, 'sine', .014 * v); } break;
      case 'squawk': for (let i = 0; i < 2; i++) { this._o(t + i * .19, .15, 900, 620, 'sawtooth', .05 * v); this._n(t + i * .19, .14, 1900, 'bandpass', .12 * v, undefined, 4); } break;
      case 'drumroll': { const D = o.dur || 2; for (let x = 0; x < D; x += .052) this._n(t + x + rand(.006), .06, 2300, 'bandpass', (.16 + .16 * x / D) * v * (Math.floor(x / .052) % 8 ? 1 : 1.7), undefined, .8); for (let x = 0; x < D; x += .84) this._o(t + x, .3, 120, 58, 'sine', .5 * v); } break;
      case 'fanfare': for (const [at, f, L] of [[0, 392, .2], [.24, 392, .1], [.36, 392, .2], [.6, 523.25, .42], [1.08, 659.25, .2], [1.32, 587.33, .1], [1.44, 659.25, .2], [1.68, 783.99, 1.2]]) for (const [m, a] of [[1, .07], [.75, .045], [.5, .06]]) { const x = c.createOscillator(), q = c.createBiquadFilter(), g = c.createGain(), T = t + at; x.type = 'sawtooth'; x.frequency.value = f * m; q.type = 'lowpass'; q.frequency.setValueAtTime(500, T); q.frequency.linearRampToValueAtTime(2600, T + .05); g.gain.setValueAtTime(0, T); g.gain.linearRampToValueAtTime(a * v, T + .025); g.gain.setTargetAtTime(0, T + L * .8, .07); x.connect(q).connect(g); g.connect(this.bus.sfx); g.connect(this.verb); x.start(T); x.stop(T + L + .6); } break;
      case 'spout': n(1.3, 1500, 'bandpass', .5, .7, 600); break;
      case 'tick': s(.04, 1100, 900, 'triangle', .13); break;
      case 'select': s(.09, 420, 640, 'triangle', .14); n(.03, 4500, 'highpass', .06); break;
    }
  }
  /** Spoken line. pri 1 interrupts the cooldown. */
  /** A piece's own remarks: fetched only once somebody starts fiddling with it. */
  fetchQuips(key, n) { if (!this.ctx) return; for (let i = 1; i <= n; i++) this._quip(key + i); }
  _quip(id) { const q = this.quips ||= {}; return q[id] ||= fetch(`assets/audio/quips/s_${id}.mp3`).then(r => { if (!r.ok) throw Error(r.status); return r.arrayBuffer(); }).then(b => this.ctx.decodeAudioData(b)).catch(() => { delete q[id]; return null; }); }
  /** P: who is saying it, for the lips. */
  async quip(id, P = null) {
    if (this.quipper) { this.lips?.stop(this.quipper); this.quipper = null; }
    const k = this.quipN = (this.quipN || 0) + 1; if (this.quipping) { try { this.quipping.stop(); } catch { /* already over */ } this.quipping = null; } if (!id) return; this.log.push('q:' + id); if (!this.ctx || this.ctx.state !== 'running') return;
    const b = await this._quip(id); if (!b || k !== this.quipN) return; const n = this.ctx.createBufferSource(); n.buffer = b; n.connect(this.bus.voice); n.start(); this.quipping = n; this.quipper = P; this.lips?.speak(P, b); this.lastVoice = this.ctx.currentTime; this.duckMusic(.45, b.duration);
  }
  say(name, pri = 0) { this.log.push('v:' + name); if (!this.ctx || this.ctx.state !== 'running') return; const now = this.ctx.currentTime; if (!pri && now - this.lastVoice < 6) return; if (this._s(name, 1, 1, now, this.bus.voice)) { this.lastVoice = now; this.lips?.speak(this.speaker?.(name), this.buf[name]); this.duckMusic(.45, 2); } }
}
