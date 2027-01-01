const KEY = 'bb-mistakes', DAY = 86400000, gaps = [3, 7, 21];
const $ = id => document.getElementById(id);

export function compact(rows) {
  const byFen = new Map();
  for (const r of rows) if (r?.fen && !byFen.has(r.fen)) byFen.set(r.fen, r);
  return [...byFen.values()].slice(-200);
}
export function dueRows(rows, now) {
  return rows.filter(r => Number.isFinite(r.due) && r.due <= now).sort((a, b) => a.due - b.due);
}
export function schedule(row, right, misses, now) {
  const streak = right && !misses ? row.streak + 1 : 0;
  const days = streak ? gaps[streak - 1] : 1;
  return { ...row, tries: row.tries + 1, solved: row.solved + Number(right), streak,
    due: days ? now + days * DAY : null };
}

export function mistake(Chess, { fen, played, best, why }, now) {
  if (!fen || !played || !best) return null;
  try {
    const c = new Chess(fen), side = c.turn(), original = c.move(played);
    c.undo();
    const { from, to, promotion, san } = c.move(best);
    if (original.san === san) return null;
    return { fen, side, played: original.san, best: { from, to, promotion: promotion || '', san },
      why: typeof why === 'string' ? why.trim().slice(0, 160) : '', date: now, tries: 0, solved: 0, streak: 0, due: now };
  } catch { return null; }
}

async function probe(engine, fen) {
  try {
    const r = await engine._search(fen, 20, 'go depth 9');
    if (r?.move && r.move !== '(none)' && Number.isFinite(r.cp)) return r;
  } catch { /* Worker unavailable. */ }
  return null;
}

export class Puzzles {
  constructor(game) {
    this.g = game;
    this.Chess = game.chess.constructor;
    this.rows = [];
    try {
      const data = JSON.parse(localStorage.getItem(KEY));
      if (Array.isArray(data)) this.rows = compact(data.filter(r => r?.best?.san && typeof r.played === 'string' &&
        [r.date, r.tries, r.solved, r.streak].every(Number.isFinite) && (r.due === null || Number.isFinite(r.due))));
    } catch { /* Session only. */ }
    $('mistakes').onclick = () => this.open();
    $('pz-exit').onclick = () => this.close();
    $('pz-show').onclick = () => this.show();
    this.resize = () => this.fit();
    this.key = e => {
      if (e.key === 'Escape') { e.stopImmediatePropagation(); this.close(); }
      else if (['u', 'y', 'h', 'm'].includes(e.key)) e.stopImmediatePropagation();
    };
    new MutationObserver(() => this.menu()).observe($('start'), { attributes: true, attributeFilter: ['hidden'] });
    this.menu();
  }
  due() { return dueRows(this.rows, Date.now()); }
  menu() {
    const b = $('mistakes'), n = this.due().length;
    b.hidden = !n || this.g.net.on;
    b.textContent = 'Your mistakes (' + n + ' due)';
    clearTimeout(this.refresh);
    const next = this.rows.reduce((t, r) => r.due > Date.now() ? Math.min(t, r.due) : t, Infinity);
    if (isFinite(next)) this.refresh = setTimeout(() => this.menu(), Math.min(2147483647, next - Date.now() + 1));
  }
  save() {
    try { localStorage.setItem(KEY, JSON.stringify(this.rows)); } catch { /* Keep practising in memory. */ }
    this.menu();
  }
  note(input) {
    if (this.active || this.g.net.on) return;
    const r = mistake(this.Chess, input, Date.now());
    if (!r) return;
    const old = this.rows.find(x => x.fen === r.fen);
    if (old) {
      if (old.why || !r.why || old.best.san !== r.best.san || old.played !== r.played) return;
      old.why = r.why;
    } else this.rows = compact([...this.rows, r]);
    this.save();
  }
  verdict(loss, talk, offered, best, why) {
    const g = this.g;
    if (!g.rival.on || !$('rv-coach').checked) return;
    const bad = loss === undefined ? offered || talk?.kind === 'blunder' || (talk?.kind === 'say' && /^Careful/.test(talk.text)) : loss >= 85;
    if (!bad) return;
    const m = g.chess.history({ verbose: true }).at(-1);
    if (m?.color === g.mode) this.note({ fen: m.before, played: m.san, best, why });
  }
  plain(m) {
    const g = this.g, ep = g.epoch;
    if (g.net.on || g.rival.on || g.rival.reviewing || !g.engine.ok || m.color !== g.mode || !$('rv-coach').checked || g.chess.isGameOver()) return;
    // Queue behind the opponent's search so coaching never delays its move.
    setTimeout(async () => {
      const valid = () => g.epoch === ep && !g.net.on && !this.active && $('rv-coach').checked;
      if (!valid()) return;
      const a = await probe(g.engine, m.before);
      if (!valid() || !a || a.move === m.lan) return;
      const b = await probe(g.engine, m.after);
      if (valid() && b && a.cp + b.cp >= 85) this.note({ fen: m.before, played: m.san, best: a.move });
    }, 0);
  }
  open() {
    const g = this.g;
    if (this.active || g.net.on || $('start').hidden || g.busy || g.thinking || g.dir.active || g.endings.on || g.rival.choose) return;
    this.queue = this.due();
    if (!this.queue.length) return this.menu();
    this.saved = {};
    for (const k of ['chess','pieces','crew','mode','started','over','sel','targets','lastMove','marksRv','pov','markMode','leadAt','leadIs']) this.saved[k] = g[k];
    this.active = true;
    g.epoch++;
    this.visible = g.pieces.map(p => p.root.visible);
    g.quips.hush();
    g.rival.hush();
    for (const p of g.pieces) p.root.visible = false;
    g.pieces = [];
    g.mode = '2';
    g.started = true;
    g.over = false;
    if (g.markMode === 'classic') g.setMarks('head');
    document.body.classList.add('practising');
    $('start').hidden = true;
    $('puzzle').hidden = false;
    addEventListener('keydown', this.key, true);
    addEventListener('resize', this.resize);
    this.next();
  }
  fit() {
    const g = this.g, c = g.camera, panel = $('puzzle'), wide = innerWidth > innerHeight;
    const w = wide ? panel.offsetWidth : 0, h = wide ? 0 : panel.offsetHeight;
    c.zoom = Math.min(1, (innerWidth - w) / (1.15 * innerHeight), 1 - h / innerHeight) * Math.min(2.7, Math.max(1, 1.55 / c.aspect)) * .92;
    c.setViewOffset(innerWidth, innerHeight, w / 2, h / 2, innerWidth, innerHeight);
  }
  board() {
    const g = this.g;
    for (const p of g.pieces) p.dispose();
    g.pieces = [];
    g.crew = g.sel = g.marksRv = g.lastMove = g.leadAt = null;
    g.hover.visible = false;
    for (const rank of g.chess.board()) for (const s of rank) if (s) g.spawn(s.color, s.type, s.square);
    g.marks(true);
    g.paint();
  }
  next() {
    const g = this.g;
    let r;
    while ((r = this.queue.shift())) {
      const valid = mistake(this.Chess, r, r.date);
      if (valid) { r.side = valid.side; r.best = valid.best; r.why = valid.why; break; }
      this.rows = this.rows.filter(x => x !== r);
      this.save();
    }
    if (!r) return this.close();
    this.current = r;
    this.misses = 0;
    g.busy = false;
    g.chess = new this.Chess(r.fen);
    g.steer();
    g.zoomBy = 0;
    g.moved = false;
    g.view(r.side, true);
    this.board();
    $('pz-side').textContent = (r.side === 'w' ? 'Pirates' : 'Royal Navy') + ' to move';
    $('pz-msg').textContent = 'You played ' + r.played + ' here. Find something better.';
    $('pz-show').hidden = true;
    this.fit();
  }
  show() {
    const g = this.g;
    if (!this.active || g.busy || this.misses < 2) return;
    const { best, why } = this.current;
    g.marksRv = { good: [best.from, best.to] };
    g.paint();
    $('pz-msg').textContent = best.san + '  ' + why;
    this.fit();
  }
  async equal(r, m) {
    if (m.san.endsWith('#')) return true;
    const e = this.g.engine;
    if (!e.ok || m.san === r.played || r.best.san.endsWith('#')) return false;
    const ref = new this.Chess(r.fen);
    ref.move(r.best);
    const score = async c => c.isDraw() ? 0 : (await probe(e, c.fen()))?.cp;
    const a = await score(ref);
    if (this.current !== r || !Number.isFinite(a)) return false;
    const b = await score(new this.Chess(m.after));
    return Number.isFinite(b) && b <= a;
  }
  async play(mv) {
    const g = this.g, r = this.current;
    if (!r || g.busy || g.net.on) return false;
    let m;
    try { m = new this.Chess(r.fen).move(mv); } catch { return false; }
    const session = this.saved;
    g.busy = true;
    g.sel = null;
    g.hover.visible = false;
    g.paint();
    const right = m.san === r.best.san || await this.equal(r, m);
    if (this.saved !== session || this.current !== r) return false;
    Object.assign(r, schedule(r, right, this.misses, Date.now()));
    this.save();
    if (!right) {
      g.busy = false;
      $('pz-msg').textContent = m.san + ' misses it. Try again.';
      $('pz-show').hidden = ++this.misses < 2;
    } else {
      g.chess.move(m);
      this.board();
      $('pz-show').hidden = true;
      $('pz-msg').textContent = 'Best move! ' + m.san + '  ' + (m.san === r.best.san ? r.why : 'Just as good.');
      const pos = g.at(m.to).pos.clone();
      pos.x = g.pov === 'b' ? 10 : -10;
      g.vfx.props(pos, false);
      g.audio.sfx('bell', { v: .6 });
      this.timer = setTimeout(() => this.next(), 1700);
    }
    this.fit();
    return true;
  }
  close() {
    if (!this.active) return;
    const g = this.g;
    clearTimeout(this.timer);
    removeEventListener('keydown', this.key, true);
    removeEventListener('resize', this.resize);
    this.active = false;
    this.current = null;
    this.queue = [];
    $('promo').hidden = $('puzzle').hidden = true;
    $('promos').replaceChildren();
    document.body.classList.remove('practising');
    for (const p of g.pieces) p.dispose();
    Object.assign(g, this.saved);
    this.saved = null;
    g.pieces.forEach((p, i) => p.root.visible = this.visible[i]);
    this.visible = null;
    g.busy = g.hover.visible = false;
    g.steer();
    g.moved = false;
    g.zoomBy = 0;
    g.camera.zoom = 1;
    g.camera.clearViewOffset();
    g.view(g.pov, true);
    g.setMarks(g.markMode);
    g.paint();
    $('start').hidden = false;
    $('go').focus();
  }
}
