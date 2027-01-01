// Captain Calico as the opponent and coach. Connects to the local voice assistant (port 8421) from localhost OR GitHub Pages,
// and seamlessly falls back to in-browser Stockfish adaptive skill-matching + coaching + Web Speech if the local service is offline.
import { Chess } from 'chess.js';
const $ = s => document.getElementById(s), HOME = `http://127.0.0.1:${+new URLSearchParams(location.search).get('service') || 8421}`, HERE = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
export const CALICO = 5;
const PN = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }, PV = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

function mvWords(m) {
  if (!m) return '';
  if (m.san && m.san.startsWith('O-O-O')) return 'castle queenside';
  if (m.san && m.san.startsWith('O-O')) return 'castle kingside';
  return `${PN[m.piece] || 'piece'} ${m.captured ? 'takes' : 'to'} ${m.to}${m.promotion ? ', making a ' + PN[m.promotion] : ''}`;
}

export class Rival {
  constructor(game) {
    this.g = game; this.up = false; this.backs = 3; this.used = 0; this.asked = 0; this.say = 0; this.playing = null; this.reviewing = null; this.skillLabel = ''; this.off = false; this.clue = null; this.streak = 0; this.missed = null; this.cheer = null;
    this.q = new URLSearchParams(location.search); this.localMoments = [];
    try { $('rv-coach').checked = localStorage.getItem('bb-coach') !== '0'; $('rv-voice').checked = localStorage.getItem('bb-voice') !== '0'; } catch { /* private mode */ }
    $('rv-coach').onchange = e => { try { localStorage.setItem('bb-coach', e.target.checked ? 1 : 0); } catch { /* private mode */ } };
    $('rv-voice').onchange = e => { try { localStorage.setItem('bb-voice', e.target.checked ? 1 : 0); } catch { /* private mode */ } if (!e.target.checked) this.hush(); };
    $('rv-hint').onclick = () => { this.hint(); $('rv-hint').blur(); };
    $('rv-back').onclick = () => this.answer(true);
    $('rv-on').onclick = () => this.answer(false);
    $('rv-review').onclick = () => { $('over').hidden = true; this.open(this.last); };
    $('rv-prev').onclick = () => this.step(-1);
    $('rv-next').onclick = () => this.step(1);
    $('rv-done').onclick = () => { this.close(); game.quit(); };
    this.wake();
    setInterval(() => this.listen(), 1000);
    setInterval(() => { if (!$('start').hidden && !this.waking) this.wake(); }, 4000);
  }
  /** True while he is the opponent in a game that is under way. */
  get on() { return !this.off && this.g.level === CALICO && this.g.started && !this.g.net.on && !this.reviewing && 'wb'.includes(this.g.mode); }
  uci() { return this.g.chess.history({ verbose: true }).map(m => m.from + m.to + (m.promotion || '')); }
  async ask(path, body = {}, ms = 20000) {
    try {
      const r = await fetch(HOME + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(ms) });
      this.up = r.ok || r.status < 500;
      return r.ok ? await r.json() : null;
    } catch {
      this.up = false;
      return null;
    }
  }
  setSkill(sk) {
    if (!sk) return;
    this.skillLabel = sk.label || '';
    const el = $('rv-skill');
    if (el && this.skillLabel) el.textContent = this.skillLabel;
  }
  /** Check if the PC voice assistant is awake; on GitHub Pages keep Calico enabled even in standalone browser mode! */
  async wake() {
    this.waking = true;
    const h = await this.ask('/hello', {}, 4500);
    this.waking = false;
    const n = $('rivalnote');
    if (h) {
      n.textContent = h.record;
      if (h.skill) this.setSkill(h.skill);
    } else if (!HERE) {
      const elo = this.g.engine?.matchedElo || 1320;
      this.setSkill({ label: `Matched: ~${elo} Elo (Live Adaptive)` });
      n.textContent = `Ready — Captain Calico will coach you & match your skill (~${elo} Elo) right in your browser.`;
    } else {
      n.textContent = 'He is asleep. Start the voice assistant to play him.';
    }
    // On localhost, disable only if voice service is offline (preserves local service test); on GitHub Pages always keep enabled!
    for (const r of $('rivalpick').querySelectorAll('input')) r.disabled = HERE && !h;
    if ((h || !HERE) && this.q.has('calico')) {
      const side = this.q.get('calico'); this.q.delete('calico');
      const r = document.querySelector(`[name=mode][value="${side === 'b' ? 'cb' : 'cw'}"]`);
      if (r) r.checked = true;
    }
    if (h && this.q.has('review')) {
      const id = this.q.get('review'); this.q.delete('review');
      const v = await this.ask('/review', { id });
      if (v && v.moments) { await this.g.engine.ready; this.g.audio.start(); this.g.started = true; $('start').hidden = true; this.open(v); }
    }
    return !!h;
  }
  begin() {
    this.backs = 3; this.used = 0; this.asked = 0; this.last = null; this.localMoments = []; this.clue = this.missed = this.cheer = this.pause = null; this.streak = 0;
    this.settle(false); this.hush(); this.panel();
    if (this.on) {
      this.text('Your move, captain. I am matching your pace.');
      if (this.up) this.talk({ kind: 'hello' });
      else this.browserSay("Sit down, captain. Let's see your steel—I'll match your skill as we play.");
    }
  }
  panel() {
    if (this.off) return;
    const on = this.on || !!this.reviewing;
    $('rv').hidden = !on;
    document.body.classList.toggle('rival', on);
    $('rv').classList.toggle('review', !!this.reviewing);
    $('rv-hint').disabled = !this.g.human() || this.g.over;
  }
  text(t) { $('rv-text').textContent = t; }
  browserSay(t) {
    this.text(t);
    if (!$('rv-voice').checked || typeof speechSynthesis === 'undefined') return;
    try {
      speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(t);
      u.rate = 0.96; u.pitch = 0.82;
      const vs = speechSynthesis.getVoices();
      const pick = vs.find(v => /daniel|george|ryan|uk english male|english.*male/i.test(v.name)) || vs.find(v => /^en/i.test(v.lang));
      if (pick) u.voice = pick;
      u.onstart = () => $('rv').classList.add('talking');
      u.onend = () => $('rv').classList.remove('talking');
      speechSynthesis.speak(u);
      this.spoke = (this.spoke || 0) + 1;
    } catch { /* ignore */ }
  }

  // ---- playing
  /** His move, or null to let Stockfish play it. Waits while a take-back is on offer; false if it was taken. */
  async best() {
    const ep = this.g.epoch;
    const r = await this.ask('/move', { moves: this.uci(), you: this.g.mode, coach: $('rv-coach').checked, backs: this.backs }, this.up ? 20000 : 2500);
    if (ep !== this.g.epoch) return false;
    if (!r || !r.move) {
      if (HERE) { this.text('He has gone quiet. Stockfish is playing for him.'); return null; }
      return this.browserCoachAndMove(ep);
    }
    if (r.skill) this.setSkill(r.skill);
    this.asked = 0;
    const told = await this.verdict(r.loss, r.talk, !!r.offer);
    if (ep !== this.g.epoch) return false;
    const t = told && !(r.talk && /^(took|check)$/.test(r.talk.kind)) ? null : r.talk, late = t && /^(took|check)$/.test(t.kind);
    this.after = late ? this.fetchTalk(t) : null;
    if (t && !late) this.talk(t);
    if (r.marks && r.offer) { this.g.marksRv = r.marks; this.g.paint(); }
    if (r.offer) {
      const ask = /\?$/.test(r.offer) ? r.offer : `${r.offer} Take it back?`;
      this.offer(ask);
      const back = await new Promise(res => { this.choose = res; });
      this.settle();
      if (ep !== this.g.epoch) return false;
      if (back) {
        this.g.marksRv = null; this.g.paint();
        this.backs--; this.used++;
        this.text(`Go on, then. ${this.backs} take-back${this.backs === 1 ? '' : 's'} left.`);
        await this.g.undo();
        return false;
      }
      this.g.marksRv = null; this.g.paint();
    }
    await this.pause; this.pause = null; // let it sink in before he moves
    return ep === this.g.epoch && r.move;
  }

  /** Full standalone browser coaching + adaptive move when playing on GitHub Pages without local port 8421. */
  async browserCoachAndMove(ep) {
    // Works on a copy: the real board must never step back while the player can see and touch it.
    const E = this.g.engine, real = this.g.chess, hist = real.history({ verbose: true }), ch = new Chess(hist.length ? hist[hist.length - 1].before : real.fen());
    this.asked = 0;
    if (hist.length && E.ok) {
      const last = hist[hist.length - 1];
      const fenBefore = ch.fen();
      const before = await E._search(fenBefore, 20, 'go depth 10');
      if (ep !== this.g.epoch) return false;
      const bestUci = before?.move || '';
      const cpBefore = before?.cp ?? 0;
      let bestMoveObj = null;
      if (bestUci) { try { bestMoveObj = ch.move({ from: bestUci.slice(0, 2), to: bestUci.slice(2, 4), promotion: bestUci[4] }); ch.undo(); } catch { /* ignore */ } }
      ch.move(last);
      const after = await E._search(ch.fen(), 20, 'go depth 10');
      if (ep !== this.g.epoch) return false;
      const replyUci = after?.move || '';
      const cpNowForUser = ch.isCheckmate() ? 1000 : -(after?.cp ?? 0);
      const loss = last.from + last.to === bestUci.slice(0, 4) ? 0 : Math.max(0, cpBefore - cpNowForUser);
      let replyObj = null;
      if (replyUci && !ch.isGameOver()) { try { replyObj = ch.move({ from: replyUci.slice(0, 2), to: replyUci.slice(2, 4), promotion: replyUci[4] }); ch.undo(); } catch { /* ignore */ } }

      const offering = loss >= 190 && bestMoveObj && $('rv-coach').checked && this.backs > 0, told = await this.verdict(loss, null, offering);
      if (ep !== this.g.epoch) return false;
      if (loss >= 190 && bestMoveObj) {
        const punish = replyObj ? (replyObj.captured ? `It leaves your ${PN[replyObj.captured]} on ${replyObj.to} exposed to ${mvWords(replyObj)}.` : `It allows ${mvWords(replyObj)}, swinging the battle hard against you.`) : 'That move gives away serious ground.';
        const better = `Stronger was ${mvWords(bestMoveObj)}${bestMoveObj.captured ? ` to win their ${PN[bestMoveObj.captured]} on ${bestMoveObj.to}` : bestMoveObj.san.startsWith('O-O') ? ' to tuck your king to safety and activate the rook' : ` to improve your ${PN[bestMoveObj.piece]} onto an active square`}.`;
        const rule = 'Habit: Count attackers and defenders on the landing square—and check what square your piece just stopped guarding.';
        const note = `${punish} ${better} ${rule}`;
        this.localMoments.push({ fen: fenBefore, played: last.from + last.to, best: bestUci, text: `Move ${Math.ceil(hist.length / 2)} (Blunder). You played ${mvWords(last)}: ${note}` });
        if ($('rv-coach').checked && this.backs > 0) {
          this.g.marksRv = { bad: [last.from, last.to], good: [bestUci.slice(0, 2), bestUci.slice(2, 4)] };
          this.g.paint();
          this.browserSay(`Hold the wheel! ${punish} ${better}`);
          this.offer(`${note} Take it back?`);
          const back = await new Promise(res => { this.choose = res; });
          this.settle();
          this.g.marksRv = null; this.g.paint();
          if (ep !== this.g.epoch) return false;
          if (back) {
            this.backs--; this.used++;
            this.text(`Go on, then. ${this.backs} take-back${this.backs === 1 ? '' : 's'} left.`);
            await this.g.undo();
            return false;
          }
        }
      } else if (told) { /* the hint has been answered; nothing talks over it */ } else if ($('rv-coach').checked && loss >= 90 && bestMoveObj) {
        const tip = `Careful, captain—${mvWords(bestMoveObj)} was stronger there${replyObj?.captured ? `, since ${mvWords(replyObj)} now targets ${replyObj.to}` : ' to keep active pressure'}.`;
        this.localMoments.push({ fen: fenBefore, played: last.from + last.to, best: bestUci, text: `Move ${Math.ceil(hist.length / 2)} (Mistake). You played ${mvWords(last)}. ${tip}` });
        this.browserSay(tip);
      } else if ($('rv-coach').checked && loss <= 15 && (last.captured || last.san.includes('+') || last.san.startsWith('O-O'))) {
        this.browserSay(`Aye, proper chess—${mvWords(last)} keeps the pressure right on.`);
      }
    }
    await this.pause; this.pause = null;
    if (ep !== this.g.epoch) return false;
    const mv = await E.best(real.fen(), CALICO, hist.length);
    this.setSkill({ label: `Matched: ~${E.matchedElo} Elo (Live Adaptive)` });
    return mv;
  }

  /** What the last hint had in mind, so the next move can be judged against it. */
  keep(stage, move) {
    const fen = this.g.chess.fen(), same = this.clue && this.clue.fen === fen;
    this.clue = { fen, stage: same ? Math.max(stage, this.clue.stage) : stage, move: same && !move ? this.clue.move : Promise.resolve(move) };
  }
  /** The player's move has landed: was it the hinted one? Their cheer starts at once; a miss waits for his verdict in best(). */
  async judge() {
    const c = this.clue, h = this.g.chess.history({ verbose: true }), m = h[h.length - 1];
    if (!c || !m || m.color !== this.g.mode || m.before !== c.fen) return;
    const ep = this.g.epoch, want = await c.move;
    if (!want || ep !== this.g.epoch) return;
    if (want.slice(0, 4) !== m.from + m.to || (want[4] || '') !== (m.promotion || '')) { this.streak = 0; this.missed = { want, c, to: m.to }; return; }
    const big = c.stage < 2;
    this.streak = big ? this.streak + 1 : 0;
    this.show(big ? 'big' : 'got', big ? 'Nailed it!' : "That's the one!", big ? this.streak > 1 ? `${this.streak} clues cracked in a row` : 'You found it from the clue' : 'Just as he showed you', m.to);
    this.praise(big ? 'nailed' : 'gotit', big ? "That's the very move I had in mind. Well found!" : "That's the one. Nicely played.");
  }
  /** True if he has just spoken about the hint, so nothing else should talk over it. */
  async verdict(loss, talk, offered) {
    await this.judging;
    const x = this.missed; this.missed = null;
    if (!(this.cheer && !x) && this.scold(loss, talk, offered)) { this.pause = this.cheer; this.cheer = null; return false; } // his own words say why
    if (!x) { const c = this.cheer; if (c) { this.cheer = null; await c; } return !!c; }
    if (offered || (loss === undefined ? talk?.kind === 'say' : loss >= 85)) { this.show('miss', 'Not that one', 'He had something better in mind', ''); this.pause = this.cheer; this.cheer = null; return false; }
    let m = null; try { m = new Chess(x.c.fen).move({ from: x.want.slice(0, 2), to: x.want.slice(2, 4), promotion: x.want[4] }); } catch { /* said without it */ }
    const fine = loss !== undefined && loss <= 25;
    this.show(fine ? 'near' : 'miss', fine ? 'Just as good!' : 'Not that one', `He was thinking ${mvWords(m)}`, fine ? x.to : '');
    this.praise(fine ? 'alsogood' : 'notit', `${fine ? 'Not the one I meant, but every bit as good.' : 'Not the one I had in mind.'} I was thinking ${mvWords(m)}.`, mvWords(m));
    const c = this.cheer; this.cheer = null; await c;
    return true;
  }
  /** A bad move gets the opposite of a cheer: red, smoke, a rumble and the crew jeering. Only while he is coaching. */
  scold(loss, talk, offered) {
    if (!$('rv-coach').checked) return false;
    // An older voice assistant sends no loss, so read it from what he is about to say.
    const big = loss === undefined ? offered || talk?.kind === 'blunder' : loss >= 190, bad = big || (loss === undefined ? talk?.kind === 'say' && /^Careful/.test(talk.text) : loss >= 85);
    if (!bad) return false;
    const h = this.g.chess.history({ verbose: true }), m = h[h.length - 1]; this.streak = 0;
    this.show(big ? 'blunder' : 'bad', big ? 'Blunder!' : 'Bad move', big ? 'That one costs you' : 'There was something better', m ? m.to : '');
    return true;
  }
  show(kind, title, line, sq) {
    const el = $('props'), b = document.createElement('b'), good = !/miss|bad|blunder/.test(kind), g = this.g;
    b.textContent = title; el.replaceChildren(b, line); el.className = kind; void el.offsetWidth; el.classList.add('on');
    if (good) {
      $('rv').classList.add('props'); setTimeout(() => $('rv').classList.remove('props'), 2200);
      const p = sq && g.at(sq); if (p) g.vfx.props(p.pos.clone(), kind === 'big');
      g.audio.sfx('bell', { v: kind === 'big' ? 1 : .6 }); if (kind === 'big') g.audio.sfx('cheer', { v: .8, d: .15 });
    }
    if (kind === 'bad' || kind === 'blunder') {
      const big = kind === 'blunder', p = sq && g.at(sq);
      $('rv').classList.add('shame'); setTimeout(() => $('rv').classList.remove('shame'), 2200);
      if (p) g.vfx.shame(p.pos.clone(), big);
      g.audio.sfx('deep', { v: big ? 1.2 : .7 }); g.audio.sfx(big ? 'slam' : 'creak', { v: .8 }); if (big) g.audio.sfx('jeer', { v: .9, d: .2 });
    }
    this.cheer = new Promise(r => setTimeout(r, kind === 'big' ? 2000 : 1500)); // his next move waits for it
  }
  async praise(kind, text, why = '') {
    this.text(text);
    if (!this.up) return this.browserSay(text);
    const got = await this.fetchTalk({ kind, why }) || await this.fetchTalk({ kind: 'say', text });
    if (got) this.play(got);
  }
  offer(why) { $('rv-offer').hidden = false; $('rv-why').textContent = why; $('rv-back').focus({ preventScroll: true }); }
  settle(v) { if (this.off) return; $('rv-offer').hidden = true; const c = this.choose; this.choose = null; if (c && v !== undefined) c(v); }
  answer(back) { this.settle(back); }
  /** After any move has finished on the board. */
  moved() { if (this.off) return; this.panel(); if (this.on) this.judging = this.judge(); const a = this.after; this.after = null; if (a) a.then(r => this.play(r)); }
  async hint() {
    if (!this.on || !this.g.human() || this.g.over) return;
    this.asked++;
    const n = this.uci().length;
    const r = await this.ask('/hint', { moves: this.uci(), you: this.g.mode, asked: this.asked }, this.up ? 15000 : 2000);
    if (n !== this.uci().length) return;
    if (r && r.text) {
      this.text(r.text);
      this.talk({ kind: 'say', text: r.text });
      // An older voice assistant does not name its move on the first clue, so ask it quietly for the full answer.
      this.keep(this.asked, r.move || (r.from ? r.from + r.to : this.ask('/hint', { moves: this.uci(), you: this.g.mode, asked: 2 }, 15000).then(q => q && q.from ? q.from + q.to : null)));
      if (r.from) { this.g.marksRv = { good: [r.from, r.to], target: r.targets || [] }; this.g.paint(); }
      return;
    }
    // Standalone browser hint fallback
    const E = this.g.engine, ch = this.g.chess;
    const got = await E._search(ch.fen(), 20, 'go depth 12');
    if (!got || !got.move || n !== this.uci().length) return;
    let m = null;
    try { m = ch.move({ from: got.move.slice(0, 2), to: got.move.slice(2, 4), promotion: got.move[4] }); ch.undo(); } catch { return; }
    if (!m) return;
    this.keep(this.asked, got.move);
    if (this.asked === 1) {
      const idea = m.captured ? `One of my pieces on ${m.to} can be won or traded favorably.` : m.san.startsWith('O-O') ? 'Your king is still in the center—castle to safety and wake your rook.' : `Look for an active developing or centralizing move with your ${PN[m.piece]}.`;
      this.browserSay(`${idea} Focus on your ${PN[m.piece]} (click Hint again for the exact square).`);
    } else {
      this.g.marksRv = { good: [m.from, m.to] }; this.g.paint();
      this.browserSay(`Play ${mvWords(m)} — puts your ${PN[m.piece]} on its strongest square and seizes the initiative.`);
    }
  }
  async over() {
    if (!this.on) return;
    this.settle(false);
    const c = this.g.chess, mate = c.isCheckmate(), kind = !mate ? 'drawn' : c.turn() === this.g.mode ? 'won' : 'beaten';
    $('rv-review').hidden = false; $('rv-review').disabled = true; $('rv-review').textContent = 'He is going over your game…'; $('rv-score').textContent = '';
    if (this.up) {
      const line = this.fetchTalk({ kind }), r = await this.ask('/over', { moves: this.uci(), you: this.g.mode, used: this.used }, 90000);
      if (r && r.skill) this.setSkill(r.skill);
      this.play(await line); this.last = r;
      $('rv-review').disabled = !(r && r.moments); $('rv-review').textContent = r ? 'Go over it with Calico' : 'No review this time';
      $('rv-score').textContent = r ? r.record : '';
    } else {
      const elo = this.g.engine?.matchedElo || 1320;
      this.last = { you: this.g.mode, game_elo: elo, game_tier: 'Live Adaptive', said: 'Clean fight, captain—no huge blunders recorded.', moments: this.localMoments };
      this.browserSay(kind === 'beaten' ? "You got me! Proper chess—I'm turning my game up next round." : kind === 'won' ? "Checkmate! Let's step through the turning points together." : "Dead even draw. Let's review it.");
      $('rv-review').disabled = false; $('rv-review').textContent = 'Go over it with Calico';
      $('rv-score').textContent = `Matched Skill: ~${elo} Elo`;
    }
  }
  // ---- what he hears and says
  async listen() {
    if (!this.on || !this.up || document.hidden) return;
    const r = await this.ask('/orders', this.g.busy || this.waiting ? {} : { moves: this.uci(), you: this.g.mode }, 4000);
    for (const o of (r && r.orders) || []) {
      if (o === 'hint') this.hint();
      else if (o === 'back') { if (this.choose) this.answer(true); else if (this.g.human() && !this.g.busy) this.g.undo(); }
      else if (o === 'on') this.answer(false);
      else if (this.g.human() && !this.g.busy) this.g.play({ from: o.slice(0, 2), to: o.slice(2, 4), promotion: o[4] });
    }
  }
  fetchTalk(t) { return this.ask('/talk', t, 15000).then(r => r && r.text ? { ...r, n: ++this.say } : null); }
  async talk(t) { const got = await this.fetchTalk(t); if (got) this.play(got); else if (t?.text) this.browserSay(t.text); }
  hush() {
    if (this.playing) { try { this.playing.stop(); } catch { /* ended */ } this.playing = null; }
    if (typeof speechSynthesis !== 'undefined') try { speechSynthesis.cancel(); } catch { /* ignore */ }
    $('rv')?.classList.remove('talking');
  }
  async play(r) {
    if (!r) return;
    this.text(r.text);
    const A = this.g.audio;
    if (!$('rv-voice').checked || !r.wav || !A.ctx || A.ctx.state !== 'running') return;
    const b = await A.ctx.decodeAudioData(Uint8Array.from(atob(r.wav), c => c.charCodeAt(0)).buffer);
    this.hush();
    const s = this.playing = A.ctx.createBufferSource();
    s.buffer = b; s.connect(A.bus.voice);
    s.onended = () => { if (this.playing === s) this.playing = null; $('rv').classList.remove('talking'); };
    $('rv').classList.add('talking');
    A.duckMusic(.3, b.duration);
    s.start();
    this.spoke = (this.spoke || 0) + 1;
  }
  // ---- going over a game
  open(v) {
    if (!v || !v.moments) return;
    const g = this.g;
    if (g.endings.on) g.endings.restore();
    g.dir.marks(true); g.over = true; g.epoch++; this.reviewing = v; this.at = -1; g.gibs.clear();
    if (v.game_elo && $('rv-skill')) $('rv-skill').textContent = `Match Performance: ~${v.game_elo} Elo (${v.game_tier || 'Corsair'})`;
    this.panel(); g.moved = false; g.view(v.you);
    if (v.moments.length) this.step(1);
    else { this.text(v.said); if (this.up) this.talk({ kind: 'say', text: v.said }); else this.browserSay(v.said); $('rv-count').textContent = ''; }
  }
  step(d) {
    const v = this.reviewing, n = v.moments.length;
    if (!n) return;
    this.at = Math.max(0, Math.min(n - 1, this.at + d));
    const m = v.moments[this.at], g = this.g;
    g.chess.load(m.fen); g.sel = null; g.lastMove = null;
    g.marksRv = { bad: [m.played.slice(0, 2), m.played.slice(2, 4)], good: [m.best.slice(0, 2), m.best.slice(2, 4)], target: m.targets || [] };
    g.setup();
    $('status').textContent = 'Going over your game';
    this.text(m.text);
    $('rv-count').textContent = `${this.at + 1} of ${n}`;
    $('rv-prev').disabled = !this.at;
    $('rv-next').disabled = this.at === n - 1;
    if (this.up) this.talk({ kind: 'say', text: m.text }); else this.browserSay(m.text);
  }
  close() { this.reviewing = null; this.g.marksRv = null; this.hush(); this.panel(); }
}
