// Crisp flat 2D Chess.com-style board overlay with Classic, Pirate, and Navy color themes.
// Automatically hides during 3D Kill-Cam executions and endings, then returns seamlessly.

export const PIECE_SVG = {
  wp: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#fafafa" stroke="#262522" stroke-width="1.75" stroke-linecap="round"/></svg>`,
  wn: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="none" fill-rule="evenodd" stroke="#262522" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="#fafafa"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="#fafafa"/><path d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0z" fill="#262522"/><path d="M14.933 15.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z" fill="#262522"/></g></svg>`,
  wb: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="none" fill-rule="evenodd" stroke="#262522" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><g fill="#fafafa" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke-linejoin="miter"/></g></svg>`,
  wr: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#fafafa" fill-rule="evenodd" stroke="#262522" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12 36v-4h21v4H12zM11 14V9h4v2h5V9h5v2h5V9h4v5" stroke-linecap="butt"/><path d="M34 14l-3 3H14l-3-3"/><path d="M31 17v12.5H14V17" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M31 29.5l1.5 2.5h-20l1.5-2.5"/><path d="M11 14h23" fill="none" stroke-linejoin="miter"/></g></svg>`,
  wq: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#fafafa" fill-rule="evenodd" stroke="#262522" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.5"/><circle cx="14" cy="9" r="2.5"/><circle cx="22.5" cy="8" r="2.5"/><circle cx="31" cy="9" r="2.5"/><circle cx="39" cy="12" r="2.5"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11.5 30c3.5-1 18.5-1 22 0M12 33.5c6-1 15-1 21 0" fill="none"/></g></svg>`,
  wk: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="none" fill-rule="evenodd" stroke="#262522" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6M20 8h5" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#fafafa" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#fafafa"/><path d="M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0"/></g></svg>`,

  bp: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><path d="M22.5 9c-2.21 0-4 1.79-4 4 0 .89.29 1.71.78 2.38C17.33 16.5 16 18.59 16 21c0 2.03.94 3.84 2.41 5.03-3 1.06-7.41 5.55-7.41 13.47h23c0-7.92-4.41-12.41-7.41-13.47 1.47-1.19 2.41-3 2.41-5.03 0-2.41-1.33-4.5-3.28-5.62.49-.67.78-1.49.78-2.38 0-2.21-1.79-4-4-4z" fill="#464543" stroke="#1e1d1b" stroke-width="1.75" stroke-linecap="round"/><path d="M16.5 35.5c2.4-1 9.6-1 12 0" fill="none" stroke="#858380" stroke-width="1.2" stroke-linecap="round" opacity="0.6"/></svg>`,
  bn: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="none" fill-rule="evenodd" stroke="#1e1d1b" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10c10.5 1 16.5 8 16 29H15c0-9 10-6.5 8-21" fill="#464543"/><path d="M24 18c.38 2.91-5.55 7.37-8 9-3 2-2.82 4.34-5 4-1.042-.94 1.41-3.04 0-3-1 0 .19 1.23-1 2-1 0-4.003 1-4-4 0-2 6-12 6-12s1.89-1.9 2-3.5c-.73-.994-.5-2-.5-3 1-1 3 2.5 3 2.5h2s.78-1.992 2.5-3c1 0 1 3 1 3" fill="#464543"/><path d="M9.5 25.5a.5.5 0 1 1-1 0 .5.5 0 1 1 1 0z" fill="#dcdad6" stroke="#dcdad6"/><path d="M14.933 15.75a.5 1.5 30 1 1-.866-.5.5 1.5 30 1 1 .866.5z" fill="#dcdad6" stroke="#dcdad6"/><path d="M24.55 10.4l-.45 1.45.5.15c3.15 1 5.65 2.49 7.9 6.75S35.75 29.06 35.25 39l-.05.5h2.25l.05-.5c.5-10.06-.88-16.85-3.25-21.34-2.37-4.49-5.79-6.64-9.19-7.16l-.51-.1z" fill="#8f8d89" stroke="none" opacity="0.45"/></g></svg>`,
  bb: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="none" fill-rule="evenodd" stroke="#1e1d1b" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><g fill="#464543" stroke-linecap="butt"><path d="M9 36c3.39-.97 10.11.43 13.5-2 3.39 2.43 10.11 1.03 13.5 2 0 0 1.65.54 3 2-.68.97-1.65.99-3 .5-3.39-.97-10.11.46-13.5-1-3.39 1.46-10.11.03-13.5 1-1.354.49-2.323.47-3-.5 1.354-1.94 3-2 3-2z"/><path d="M15 32c2.5 2.5 12.5 2.5 15 0 .5-1.5 0-2 0-2 0-2.5-2.5-4-2.5-4 5.5-1.5 6-11.5-5-15.5-11 4-10.5 14-5 15.5 0 0-2.5 1.5-2.5 4 0 0-.5.5 0 2z"/><path d="M25 8a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0z"/></g><path d="M17.5 26h10M15 30h15m-7.5-14.5v5M20 18h5" stroke="#d5d3ce" stroke-linejoin="miter"/></g></svg>`,
  br: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#464543" fill-rule="evenodd" stroke="#1e1d1b" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M9 39h27v-3H9v3zM12.5 32l1.5-2.5h17l1.5 2.5h-20zM12 36v-4h21v4H12z" stroke-linecap="butt"/><path d="M14 29.5v-13h17v13H14z" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M14 16.5L11 14h23l-3 2.5H14zM11 14V9h4v2h5V9h5v2h5V9h4v5H11z" stroke-linecap="butt"/><path d="M12 35.5h21M13 31.5h19M14 29.5h17M14 16.5h17M11 14h23" fill="none" stroke="#b9b7b2" stroke-width="1.15" stroke-linejoin="miter" opacity="0.7"/></g></svg>`,
  bq: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="#464543" fill-rule="evenodd" stroke="#1e1d1b" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><circle cx="6" cy="12" r="2.5"/><circle cx="14" cy="9" r="2.5"/><circle cx="22.5" cy="8" r="2.5"/><circle cx="31" cy="9" r="2.5"/><circle cx="39" cy="12" r="2.5"/><path d="M9 26c8.5-1.5 21-1.5 27 0l2.5-12.5L31 25l-.3-14.1-5.2 13.6-3-14.5-3 14.5-5.2-13.6L14 25 6.5 13.5 9 26z" stroke-linecap="butt"/><path d="M9 26c0 2 1.5 2 2.5 4 1 1.5 1 1 .5 3.5-1.5 1-1.5 2.5-1.5 2.5-1.5 1.5.5 2.5.5 2.5 6.5 1 16.5 1 23 0 0 0 1.5-1 0-2.5 0 0 .5-1.5-1-2.5-.5-2.5-.5-2 .5-3.5 1-2 2.5-2 2.5-4-8.5-1.5-18.5-1.5-27 0z" stroke-linecap="butt"/><path d="M11 38.5a35 35 1 0 0 23 0" fill="none" stroke-linecap="butt"/><path d="M11 29a35 35 1 0 1 23 0M12.5 31.5h20M11.5 34.5a35 35 1 0 0 22 0M10.5 37.5a35 35 1 0 0 24 0" fill="none" stroke="#c5c3be" stroke-width="1.15" opacity="0.75"/></g></svg>`,
  bk: `<svg viewBox="0 0 45 45" xmlns="http://www.w3.org/2000/svg"><g fill="none" fill-rule="evenodd" stroke="#1e1d1b" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M22.5 11.63V6" stroke-linejoin="miter"/><path d="M22.5 25s4.5-7.5 3-10.5c0 0-1-2.5-3-2.5s-3 2.5-3 2.5c-1.5 3 3 10.5 3 10.5" fill="#464543" stroke-linecap="butt" stroke-linejoin="miter"/><path d="M11.5 37c5.5 3.5 15.5 3.5 21 0v-7s9-4.5 6-10.5c-4-6.5-13.5-3.5-16 4V27v-3.5c-3.5-7.5-13-10.5-16-4-3 6 5 10 5 10V37z" fill="#464543"/><path d="M20 8h5" stroke-linejoin="miter"/><path d="M32 29.5s8.5-4 6.03-9.65C34.15 14 25 18 22.5 24.5l.01 2.1-.01-2.1C20 18 9.906 14 6.997 19.85c-2.497 5.65 4.853 9 4.853 9M11.5 30c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0m-21 3.5c5.5-3 15.5-3 21 0" stroke="#c5c3be" stroke-width="1.15" opacity="0.75"/></g></svg>`
};

const FILES = 'abcdefgh';

export class Board2D {
  constructor(game) {
    this.game = game;
    this.wrap = document.getElementById('board2d-wrap');
    this.el = document.getElementById('board2d');
    this.active = false;
    this.cutscene = false;
    this.drag = null;
    this._bindEvents();
  }

  _themeFor(level) {
    if (level === 'c_pirate' || level === 'p') return 'pirate';
    if (level === 'c_navy' || level === 'n') return 'navy';
    return 'classic';
  }

  setMode(active, level) {
    this.active = !!active;
    if (level) this.wrap.dataset.theme = this._themeFor(level);
    this._syncVisible();
    if (this.active) this.render();
  }

  setCutscene(on) {
    this.cutscene = !!on;
    this._syncVisible();
    if (!on && this.active) this.render();
  }

  _syncVisible() {
    const show = this.active && !this.cutscene;
    this.wrap.hidden = !show;
    document.body.classList.toggle('view2d', show);
  }

  _sqFromPoint(x, y) {
    const rect = this.el.getBoundingClientRect();
    if (x < rect.left || x > rect.right || y < rect.top || y > rect.bottom) return null;
    const col = Math.min(7, Math.max(0, Math.floor(((x - rect.left) / rect.width) * 8)));
    const row = Math.min(7, Math.max(0, Math.floor(((y - rect.top) / rect.height) * 8)));
    const flipped = this.game.pov === 'b';
    const f = flipped ? 7 - col : col;
    const r = flipped ? row + 1 : 8 - row;
    return FILES[f] + r;
  }

  _bindEvents() {
    this.el.addEventListener('pointerdown', e => {
      if (!this.active || this.cutscene || e.button !== 0) return;
      const sq = this._sqFromPoint(e.clientX, e.clientY);
      if (!sq) return;
      const g = this.game;
      if (!g.started || g.busy || g.over || !g.human()) return;
      const p = g.chess.get(sq);
      const isTarget = g.sel && g.targets && g.targets.some(m => m.to === sq);
      if (isTarget) {
        g.click(sq);
        this.render();
        return;
      }
      if (p && p.color === g.chess.turn()) {
        if (g.sel !== sq) {
          g.click(sq);
          this.render();
        }
        const ghost = document.createElement('div');
        ghost.className = 'b2d-ghost';
        ghost.innerHTML = PIECE_SVG[p.color + p.type] || '';
        const sz = this.el.getBoundingClientRect().width / 8;
        ghost.style.width = sz + 'px';
        ghost.style.height = sz + 'px';
        ghost.style.left = (e.clientX - sz / 2) + 'px';
        ghost.style.top = (e.clientY - sz / 2) + 'px';
        document.body.appendChild(ghost);
        this.drag = { from: sq, ghost, x0: e.clientX, y0: e.clientY, moved: false };
        this.el.setPointerCapture(e.pointerId);
      } else {
        g.click(sq);
        this.render();
      }
    });

    this.el.addEventListener('pointermove', e => {
      if (!this.drag) return;
      const d = this.drag;
      if (Math.hypot(e.clientX - d.x0, e.clientY - d.y0) > 4) d.moved = true;
      const sz = parseFloat(d.ghost.style.width);
      d.ghost.style.left = (e.clientX - sz / 2) + 'px';
      d.ghost.style.top = (e.clientY - sz / 2) + 'px';
    });

    const finishDrag = e => {
      if (!this.drag) return;
      const d = this.drag;
      this.drag = null;
      d.ghost.remove();
      if (d.moved) {
        const to = this._sqFromPoint(e.clientX, e.clientY);
        if (to && to !== d.from) {
          const g = this.game;
          const ms = (g.targets || []).filter(m => m.to === to);
          if (ms.length) {
            g.order(ms);
          }
        }
      }
      this.render();
    };
    this.el.addEventListener('pointerup', finishDrag);
    this.el.addEventListener('pointercancel', finishDrag);
  }

  render() {
    if (!this.active) return;
    const g = this.game;
    this.wrap.dataset.theme = this._themeFor(g.world.level);
    const flipped = g.pov === 'b';
    const board = g.chess.board();
    const last = g.lastMove;
    const sel = g.sel;
    const targets = new Map();
    if (sel && g.targets) {
      for (const m of g.targets) targets.set(m.to, !!m.captured);
    }
    const checkSq = g.chess.inCheck() ? g.find('k', g.chess.turn()) : null;

    const frag = document.createDocumentFragment();
    for (let row = 0; row < 8; row++) {
      for (let col = 0; col < 8; col++) {
        const f = flipped ? 7 - col : col;
        const rIdx = flipped ? 7 - row : row; // board[0] = rank 8
        const rankNum = 8 - rIdx;
        const sq = FILES[f] + rankNum;
        const isLight = (f + rankNum) % 2 === 1;

        const cell = document.createElement('div');
        cell.className = 'b2d-sq ' + (isLight ? 'light' : 'dark');
        if (last && (last.from === sq || last.to === sq)) cell.classList.add('last');
        if (sel === sq) cell.classList.add('sel');
        if (checkSq === sq) cell.classList.add('check');
        const rv = g.marksRv; if (rv && (rv.bad || []).includes(sq)) cell.classList.add('bad'); if (rv && (rv.good || []).includes(sq)) cell.classList.add('good'); if (rv && (rv.target || []).includes(sq)) cell.classList.add('target');

        if (col === 0) {
          const rk = document.createElement('span');
          rk.className = 'b2d-rank';
          rk.textContent = String(rankNum);
          cell.appendChild(rk);
        }
        if (row === 7) {
          const fl = document.createElement('span');
          fl.className = 'b2d-file';
          fl.textContent = FILES[f];
          cell.appendChild(fl);
        }

        const p = board[rIdx][f];
        if (p) {
          const pEl = document.createElement('div');
          pEl.className = 'b2d-piece';
          pEl.innerHTML = PIECE_SVG[p.color + p.type] || '';
          cell.appendChild(pEl);
        }

        if (targets.has(sq)) {
          const hint = document.createElement('span');
          hint.className = targets.get(sq) ? 'b2d-cap' : 'b2d-dot';
          cell.appendChild(hint);
        }

        frag.appendChild(cell);
      }
    }
    this.el.replaceChildren(frag);
  }
}
