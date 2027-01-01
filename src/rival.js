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
    try { const s = localStorage.getItem('bb-style') === 'three' && document.querySelector('[name=mode][value=three]'); if (s) s.checked = true; } catch { /* private mode */ }
    for (const r of $('rivalpick').querySelectorAll('input')) r.onchange = () => { try { localStorage.setItem('bb-style', r.value); } catch { /* private mode */ } };
    this.future = []; this.study = false; this.turnAt = 0; this.nagged = false;
    $('rv-hint').onclick = () => { this.hint(); $('rv-hint').blur(); };
    $('rv-undo').onclick = () => { this.takeBack(); $('rv-undo').blur(); };
    $('rv-redo').onclick = () => { this.forward(); $('rv-redo').blur(); };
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
      n.textContent = "He's asleep, so you'd be playing the computer. Start the voice assistant to wake him.";
    }
    // On localhost, disable only if voice service is offline (preserves local service test); on GitHub Pages always keep enabled!
    for (const r of $('rivalpick').querySelectorAll('input')) {
      r.disabled = HERE && !h;
      if (r.disabled && r.checked) { this.wanted = r; document.querySelector('[name=mode][value=w]').checked = true; } // asleep: Stockfish stands in
    }
    if (h && this.wanted) { if (document.querySelector('[name=mode]:checked').value === 'w') this.wanted.checked = true; this.wanted = null; }
    if ((h || !HERE) && this.q.has('calico')) {
      const side = this.q.get('calico'); this.q.delete('calico');
      document.querySelector(`[name=side][value=${side === 'b' ? 'b' : 'w'}]`).checked = true;
      const now = document.querySelector('[name=mode]:checked').value; if (now !== 'three') document.querySelector('[name=mode][value=study]').checked = true;
    }
    if (h && this.q.has('review')) {
      const id = this.q.get('review'); this.q.delete('review');
      const v = await this.ask('/review', { id });
      if (v && v.moments) { await this.g.engine.ready; this.g.audio.start(); this.g.started = true; $('start').hidden = true; this.open(v); }
    }
    return !!h;
  }
  begin() {
    this.future = []; this.bests = 0; this.nudge = null; this.study = document.querySelector('[name=mode]:checked').value !== 'three'; if (this.study) $('rv-coach').checked = true; // studying without the coach would be just playing
    $('rv-back').textContent = this.study ? 'Rewind' : 'Take it back'; this.turnAt = performance.now(); this.nagged = false;
    this.backs = this.study ? Infinity : 3; this.used = 0; this.asked = 0; this.last = null; this.localMoments = []; this.clue = this.missed = this.cheer = this.pause = null; this.streak = 0;
    this.settle(false); this.hush(); this.panel();
    if (this.on) {
      this.text(this.study ? "Study game. Slip up and I'll show you the better move, then you can rewind and play it." : 'Three take-backs, captain. Spend them wisely.');
      this.greeted = false; if (this.up) this.greet();
      else this.browserSay("Sit down, captain. Let's see your steel—I'll match your skill as we play.");
    }
  }
  /** His hello. If he was still waking up it is said as soon as he can. */
  async greet() {
    if (this.greeted || this.greeting) return; this.greeting = true;
    const got = await this.fetchTalk({ kind: 'hello' }); this.greeting = false;
    if (got && got.wav) this.greeted = true;
    if (got && !this.playing && this.g.chess.history().length < 3) this.play(got);
  }
  panel() {
    if (this.off) return;
    const on = this.on || !!this.reviewing;
    $('rv').hidden = !on;
    document.body.classList.toggle('rival', on);
    $('rv').classList.toggle('review', !!this.reviewing);
    $('rv-left').textContent = this.reviewing ? '' : this.study ? 'Study: rewind as often as you like' : `Take-backs left: ${this.backs}`;
    $('rv-hint').disabled = !this.g.human() || this.g.over;
    $('rv-redo').hidden = !this.study; $('rv-redo').disabled = !this.future.length || this.g.over || !this.g.human();
    $('rv-undo').disabled = this.g.over || (!this.study && !this.backs) || this.g.chess.history().length < (this.g.mode === 'b' ? 2 : 1);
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
    const r = await this.ask('/move', { moves: this.uci(), you: this.g.mode, coach: $('rv-coach').checked, backs: this.study ? 99 : this.backs, study: this.study }, this.up ? 20000 : 2500);
    if (ep !== this.g.epoch) return false;
    if (!r || !r.move) {
      if (HERE) { this.text('He has gone quiet. Stockfish is playing for him.'); return null; }
      return this.browserCoachAndMove(ep);
    }
    if (r.skill) this.setSkill(r.skill);
    this.asked = 0;
    const better = r.better?.move || (r.marks && r.marks.good.join('')) || '';
    this.g.puzzles?.verdict(r.loss, r.talk, !!r.offer, better, r.better?.why);
    const told = await this.verdict(r.loss, r.talk, !!r.offer, better, r.better?.why);
    if (ep !== this.g.epoch) return false;
    await this.found(told ? null : r.best);
    if (ep !== this.g.epoch) return false;
    const t = told && !(r.talk && (r.talk.late || /^(took|check)$/.test(r.talk.kind))) ? null : told && r.talk.then && r.talk.kind === 'say' ? { ...r.talk, text: r.talk.then, then: '' } : r.talk, late = t && (t.late || /^(took|check)$/.test(t.kind));
    this.after = late ? this.fetchTalk(t) : null;
    if (t && !late) this.talk(t);
    const ask = r.offer || this.second; this.second = '';
    if (ask) { const back = await this.askBack(ask, r.marks || this.only(better), better, ep); if (back !== false) return false; }
    else if (r.marks && this.pause) { this.g.marksRv = r.marks; this.g.paint(); }
    await this.pause; this.pause = null; // let it sink in before he moves
    if (ep !== this.g.epoch) return false;
    if (this.g.marksRv) { this.g.marksRv = null; this.g.paint(); }
    return r.move;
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

      this.g.puzzles?.verdict(loss, null, false, bestUci, replyObj?.captured ? 'It allows ' + replyObj.san + '.' : '');
      const floor = this.study && $('rv-coach').checked ? 85 : 190, offering = loss >= floor && bestMoveObj && $('rv-coach').checked && this.backs > 0, told = await this.verdict(loss, null, offering, bestUci);
      if (ep !== this.g.epoch) return false;
      await this.found(!told && bestUci && last.from + last.to + (last.promotion || '') === bestUci ? 'best' : !told && loss <= 15 && (last.captured || /[+]|^O-O/.test(last.san)) ? 'good' : null);
      if (ep !== this.g.epoch) return false;
      const second = this.second; this.second = '';
      if (second && await this.askBack(second, this.only(bestUci), bestUci, ep) !== false) return false;
      if (loss >= floor && bestMoveObj) {
        const punish = replyObj ? (replyObj.captured ? `It leaves your ${PN[replyObj.captured]} on ${replyObj.to} exposed to ${mvWords(replyObj)}.` : `It allows ${mvWords(replyObj)}, swinging the battle hard against you.`) : 'That move gives away serious ground.';
        const better = `Stronger was ${mvWords(bestMoveObj)}${bestMoveObj.captured ? ` to win their ${PN[bestMoveObj.captured]} on ${bestMoveObj.to}` : bestMoveObj.san.startsWith('O-O') ? ' to tuck your king to safety and activate the rook' : ` to improve your ${PN[bestMoveObj.piece]} onto an active square`}.`;
        const rule = 'Habit: Count attackers and defenders on the landing square—and check what square your piece just stopped guarding.';
        const note = `${punish} ${better} ${rule}`;
        this.localMoments.push({ fen: fenBefore, played: last.from + last.to, best: bestUci, text: `Move ${Math.ceil(hist.length / 2)} (${loss >= 190 ? 'Blunder' : 'Mistake'}). You played ${mvWords(last)}: ${note}` });
        if ($('rv-coach').checked && this.backs > 0) {
          this.browserSay(`Hold the wheel! ${punish} ${better}`);
          const back = await this.askBack(note, { bad: [last.from, last.to], good: [bestUci.slice(0, 2), bestUci.slice(2, 4)] }, bestUci, ep);
          if (back !== false) return false;
        }
      } else if (told) { /* the hint has been answered; nothing talks over it */ } else if ($('rv-coach').checked && loss >= 90 && bestMoveObj) {
        const tip = `Careful, captain—${mvWords(bestMoveObj)} was stronger there${replyObj?.captured ? `, since ${mvWords(replyObj)} now targets ${replyObj.to}` : ' to keep active pressure'}.`;
        this.localMoments.push({ fen: fenBefore, played: last.from + last.to, best: bestUci, text: `Move ${Math.ceil(hist.length / 2)} (Mistake). You played ${mvWords(last)}. ${tip}` });
        this.browserSay(tip);
      } else if ($('rv-coach').checked && this.bests && last.from + last.to === bestUci.slice(0, 4)) {
        this.browserSay(`${['Best move on the board, damn you.', 'Spot on, you clever sod.', "I'd have played that myself."][this.bests % 3]} ${mvWords(last)[0].toUpperCase()}${mvWords(last).slice(1)}.`);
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

  only(uci) { return uci ? { good: [uci.slice(0, 2), uci.slice(2, 4)] } : null; }
  /** In words, from the position before the player's last move. */
  named(uci) {
    const h = this.g.chess.history({ verbose: true }), m = h[h.length - 1];
    try { return uci && m ? mvWords(new Chess(m.before).move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] })) : ''; } catch { return ''; }
  }
  /** Offer the last move back. false: play on. true: rewound, with the better move lit up. null: the game moved on meanwhile. */
  async askBack(why, marks, better, ep) {
    const words = this.named(better);
    this.g.marksRv = marks; this.g.paint();
    this.offer(/\?$/.test(why) ? why : this.study ? `${why} Rewind and play it?` : `${why} Take it back?`);
    const back = await new Promise(res => { this.choose = res; });
    this.settle();
    if (ep !== this.g.epoch) return null;
    this.g.marksRv = null; this.g.paint(); this.pause = null;
    if (!back) return false;
    this.used++; if (!this.study) this.backs--;
    this.hush(); await this.g.undo(); this.turnAt = performance.now(); this.nagged = false; this.panel();
    this.text(`${this.study ? 'Rewound.' : `${this.backs} take-back${this.backs === 1 ? '' : 's'} left.`}${words ? ` Now try ${words}.` : ''}`);
    if (words) { this.g.marksRv = this.only(better); this.g.paint(); this.keep(2, better); }
    return true;
  }
  /** His Take back button, Undo, the U key and "take it back". Free when studying; with three take-backs it costs one. */
  async takeBack() {
    if (this.choose) return this.answer(true);
    const g = this.g; if (!this.on) return g.undo();
    if (g.over || this.taking) return;
    if (g.busy) { // a piece is still moving: do it the moment it lands
      const ep = g.epoch; this.taking = true; if (g.dir.active) g.dir.skip();
      for (let i = 0; g.busy && ep === g.epoch && i < 200; i++) await new Promise(r => setTimeout(r, 50));
      this.taking = false; if (g.busy || ep !== g.epoch || g.over) return;
    }
    if (g.chess.history().length < (g.mode === 'b' ? 2 : 1)) return;
    if (!this.study) { if (!this.backs) return this.text('No take-backs left. You live with that one.'); this.backs--; }
    this.used++; this.bests = 0; this.after = null; this.hush();
    const h = g.chess.history({ verbose: true }), mine = h.filter(m => m.color === g.mode).pop();
    await g.undo(); this.turnAt = performance.now(); this.nagged = false; this.panel();
    this.text(this.study ? 'Taken back. Have another look.' : `Taken back. ${this.backs} left.`);
    const p = mine && g.at(mine.from); if (p) g.vfx.ring(p.pos.clone().setY(.08), 0x7fd4ff, 2.2, .6);
  }
  /** Studying: step forward again through what was taken back. Playing any new move starts a new line. */
  forward() {
    const g = this.g; if (!this.on || !this.study || this.choose || this.taking || g.busy || g.over || !g.human() || !this.future.length) return;
    const line = this.future.pop(); let m = null; g.epoch++; this.hush(); this.bests = 0; this.after = null; g.sel = g.marksRv = null;
    for (const u of line) { m = g.chess.move({ from: u.from, to: u.to, promotion: u.promotion }); if (m.captured) g.kills[m.color].push(m.captured); g.wake(m); }
    g.lastMove = m; g.setup(); g.audio.sfx('select'); g.next(); this.turnAt = performance.now(); this.nagged = false; this.panel();
    const n = this.future.length; this.text(n ? `Forward again. ${n} more to go.` : "Forward again. That's where you were.");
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
  async verdict(loss, talk, offered, better = '', why = '') {
    this.second = '';
    await this.judging;
    const x = this.missed; this.missed = null;
    if (!(this.cheer && !x) && this.scold(loss, talk, offered, this.named(better))) { this.pause = this.cheer; this.cheer = null; return false; } // his own words say why
    if (!x) { const c = this.cheer; if (c) { this.cheer = null; await c; } return !!c; }
    let m = null; try { m = new Chess(x.c.fen).move({ from: x.want.slice(0, 2), to: x.want.slice(2, 4), promotion: x.want[4] }); } catch { /* said without it */ }
    const fine = loss !== undefined && loss <= 25, coach = $('rv-coach').checked;
    if (!fine && !offered && this.study && coach) this.second = `I was thinking ${mvWords(m)}${why && better === x.want ? `. It ${why}` : ''}.`; // a near miss can be rewound too
    this.show(fine ? 'near' : 'miss', fine ? 'Just as good!' : 'Not that one', `He was thinking ${mvWords(m)}`, fine ? x.to : '');
    this.praise(fine ? 'alsogood' : 'notit', `${fine ? 'Not the one I meant, but every bit as good.' : 'Not the one I had in mind.'} I was thinking ${mvWords(m)}.`, mvWords(m));
    const c = this.cheer; this.cheer = null; await c;
    return true;
  }
  /** The best move, found with no hint. 'only': it was the one good move there. Counts how many in a row. */
  async found(best) {
    if (!best || !$('rv-coach').checked) { if (!best) this.bests = 0; return; }
    const h = this.g.chess.history({ verbose: true }), m = h[h.length - 1], only = best === 'only'; if (!m) return;
    if (best === 'good') { this.show('near', 'Good move!', 'Not the very best, but strong', m.to); this.cheer = null; return new Promise(r => setTimeout(r, 600)); }
    this.bests = (this.bests || 0) + 1;
    this.show(only ? 'big' : 'got', only ? 'Brilliant!' : 'Best move!', this.bests > 1 ? `${this.bests} in a row, no hints` : only ? 'The only good move there, and you found it' : 'You found it yourself', m.to);
    this.cheer = null; await new Promise(r => setTimeout(r, only ? 1300 : 800)); // a moment to enjoy it
  }
  /** A bad move gets the opposite of a cheer: red, smoke, a rumble and the crew jeering. Only while he is coaching. */
  scold(loss, talk, offered, words) {
    if (!$('rv-coach').checked) return false;
    // An older voice assistant sends no loss, so read it from what he is about to say.
    const big = loss === undefined ? offered || talk?.kind === 'blunder' : loss >= 190, bad = big || (loss === undefined ? talk?.kind === 'say' && /^Careful/.test(talk.text) : loss >= 85);
    if (!bad) return false;
    const h = this.g.chess.history({ verbose: true }), m = h[h.length - 1]; this.streak = 0;
    this.show(big ? 'blunder' : 'bad', big ? 'Blunder!' : 'Bad move', words ? `Better was ${words}` : 'Listen to what he says', m ? m.to : '');
    return true;
  }
  show(kind, title, line, sq) {
    const el = $('props'), b = document.createElement('b'), good = !/miss|bad|blunder/.test(kind), g = this.g;
    b.textContent = title; el.replaceChildren(b, line); el.className = kind; void el.offsetWidth; el.classList.add('on'); if (!sq) g.words.say(kind, title, b);
    const medal = { big: ['★', '#d99a1c'], got: ['★', '#d99a1c'], near: ['✓', '#3c9a4b'], bad: ['?', '#d8652b'], blunder: ['??', '#c0202c'] }[kind]; if (sq && medal) g.badge(sq, title === 'Brilliant!' ? '!!' : medal[0], kind); g.words.say(kind, title, b);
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
  moved() { if (this.off) return; this.turnAt = performance.now(); this.nagged = false; this.panel(); if (this.on) this.judging = this.judge(); const a = this.after; this.after = null; if (a) a.then(r => this.play(r)); }
  async hint() {
    if (!this.on || !this.g.human() || this.g.over) return;
    this.turnAt = performance.now();
    if (!this.study && this.nudge?.fen === this.g.chess.fen()) { // a fight: the clue again, never the move itself
      const text = `${this.nudge.text} That's all you get in a fight.`; this.text(text); return this.up ? this.talk({ kind: 'say', text }) : this.browserSay(text);
    }
    this.asked = this.study ? this.asked + 1 : 1;
    const n = this.uci().length;
    const r = await this.ask('/hint', { moves: this.uci(), you: this.g.mode, asked: this.asked }, this.up ? 15000 : 2000);
    if (n !== this.uci().length) return;
    if (r && r.text) {
      if (!this.study) r.text = r.text.replace(/\s*\(ask again[^)]*\)/i, '').replace(/\s*Ask again[^.]*\./i, '');
      this.nudge = { fen: this.g.chess.fen(), text: r.text };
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
      const say = `${idea} Focus on your ${PN[m.piece]}${this.study ? ' (click Hint again for the exact square)' : ''}.`; this.nudge = { fen: ch.fen(), text: say }; this.browserSay(say);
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
      const line = this.fetchTalk({ kind }), r = await this.ask('/over', { moves: this.uci(), you: this.g.mode, used: this.used, study: this.study }, 90000);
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
    if (!this.on || document.hidden) return;
    if (!this.up) { if (HERE && !(this.tick = ((this.tick || 0) + 1) % 4)) await this.ask('/hello', {}, 3000); return; } // he may have been restarted: keep knocking
    if (!this.greeted && this.g.chess.history().length < 2) this.greet();
    // Only a turn that really has dragged on gets a word about it, and only once.
    if (!this.nagged && this.g.human() && !this.g.busy && !this.g.over && !this.choose && !this.playing && performance.now() - this.turnAt > (this.study ? 150 : 90) * 1000) { this.nagged = true; this.talk({ kind: this.study ? 'stuck' : 'slow' }); }
    const r = await this.ask('/orders', this.g.busy || this.waiting ? {} : { moves: this.uci(), you: this.g.mode }, 4000);
    if (!this.on) return;
    for (const o of (r && r.orders) || []) {
      if (o === 'hint') this.hint();
      else if (o === 'back') { if (this.choose) this.answer(true); else this.takeBack(); }
      else if (o === 'on') this.answer(false);
      else if (this.g.human() && !this.g.busy) this.g.play({ from: o.slice(0, 2), to: o.slice(2, 4), promotion: o[4] });
    }
  }
  fetchTalk(t) { return this.ask('/talk', t, 15000).then(r => r && r.text ? { ...r, n: ++this.say } : null); }
  async talk(t) { const got = await this.fetchTalk(t); if (got) this.play(got); else if (t?.text) this.browserSay(t.text); }
  hush() {
    if (this.playing) { try { this.playing.stop(); } catch { /* ended */ } this.playing = null; if (this.king) this.g.audio.lips?.stop(this.king); }
    if (typeof speechSynthesis !== 'undefined') try { speechSynthesis.cancel(); } catch { /* ignore */ }
    $('rv')?.classList.remove('talking');
  }
  async play(r) {
    if (!r) return;
    this.text(r.text);
    const A = this.g.audio;
    if (!$('rv-voice').checked || !r.wav || !A.ctx) return;
    if (A.ctx.state !== 'running') await Promise.race([A.ctx.resume().catch(() => {}), new Promise(r => setTimeout(r, 500))]);
    if (A.ctx.state !== 'running') return;
    const b = await A.ctx.decodeAudioData(Uint8Array.from(atob(r.wav), c => c.charCodeAt(0)).buffer);
    this.hush();
    const s = this.playing = A.ctx.createBufferSource();
    s.buffer = b; s.connect(A.bus.voice);
    s.onended = () => { if (this.playing === s) this.playing = null; $('rv').classList.remove('talking'); };
    $('rv').classList.add('talking');
    A.duckMusic(.3, b.duration);
    s.start(); this.g.quips.hush(true); A.lips?.speak(this.king = this.g.speaker('c_'), b); // the pirate king is Calico, whichever side he plays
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
