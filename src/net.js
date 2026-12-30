// Online play: two browsers joined directly (WebRTC). PeerJS only introduces them; moves, voice and video go straight across.
import { Chess } from 'chess.js';
const $ = id => document.getElementById(id), PRE = 'blood-and-brine-', KEY = 'bb-net', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/, BEAT = 4000, DEAD = 15000;
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => ABC[b % ABC.length]).join(''), flip = c => c === 'w' ? 'b' : 'w', uci = m => m.from + m.to + (m.promotion || '');
const cleanCode = s => { const t = String(s || '').trim(), m = /join=([A-Za-z0-9-]+)/.exec(t); return (m ? m[1] : t).toUpperCase().replace(/[^A-Z0-9]/g, ''); };
/** Replays a list of moves, refusing anything illegal. */
function replay(list) { if (!Array.isArray(list) || list.length > 1200) return null; const c = new Chess(); for (const m of list) { if (typeof m !== 'string' || !MOVE.test(m)) return null; try { c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); } catch { return null; } } return c; }
let lib; const loadPeer = () => lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs/peerjs.min.js'; s.onload = () => ok(window.Peer || window.peerjs.Peer); s.onerror = () => { lib = null; no(new Error('load')); }; document.head.append(s); });

export class Net {
  constructor(game) {
    this.g = game; this.on = false; this.live = false; this.n = 0; this.again = {}; this.senders = {}; this.moves = []; this.work = Promise.resolve(); this.av = { cam: false, mic: false }; this.far = { cam: false, mic: false }; this.title = document.title; this._ui(); this._panel();
    let s = null; try { s = JSON.parse(sessionStorage.getItem(KEY)); } catch { /* none */ } const j = cleanCode((/join=/.exec(location.hash) || {}).input); this.saved = s && s.code && replay(s.moves) ? s : null; this.invite = j || null;
    if (this.saved && (!j || j === this.saved.code)) this.offer('Rejoin the battle'); else if (j) { this.saved = null; this.offer('Join the battle'); }
    setInterval(() => this._beat(), BEAT);
  }
  offer(t) { this.goText = t; document.querySelector('[name=mode][value=o]').checked = true; }
  // ------------------------------------------------------------ session
  save() { if (this.on) try { sessionStorage.setItem(KEY, JSON.stringify({ host: this.host, code: this.code, token: this.token, friend: this.friend, n: this.n, color: this.color, moves: this.moves, end: this.end, result: this.result })); } catch { /* private mode */ } }
  /** The start button, with "Play a friend online" chosen. */
  enter() { if (this.saved) return this.resume(this.saved); if (this.invite) return this.join(this.invite); this.stage('pick'); }
  stage(s, msg = '') { $('lobby').hidden = !s; for (const e of document.querySelectorAll('#lobby [data-stage]')) e.hidden = !e.dataset.stage.split(' ').includes(s); $('lobbymsg').textContent = msg; }
  async create() { const pick = document.querySelector('[name=side]:checked').value; this._start({ host: true, code: rnd(8), token: rnd(16), friend: null, n: 0, color: pick === '?' ? (Math.random() < .5 ? 'w' : 'b') : pick, moves: [], end: null, result: null }); }
  async join(code) { code = cleanCode(code); if (code.length !== 8) return this.stage('pick', 'That code should be 8 letters and numbers.'); this._start({ host: false, code, token: rnd(16), friend: null, n: 0, color: null, moves: [], end: null, result: null }); }
  resume(s) { this._start(s); if (s.n) this._begin(); }
  _start(s) {
    Object.assign(this, s, { on: true, live: false, gone: false, again: {}, drawAsk: null, tries: 0 }); this.saved = this.invite = null; document.body.classList.add('net'); this.save();
    if (this.host) { const u = location.origin + location.pathname + '#join=' + this.code; $('invite').value = u; $('invcode').textContent = this.code; $('localnote').hidden = !/^(localhost|127\.|\[::1\])/.test(location.hostname); } if (!this.n) this.stage(this.host ? 'wait' : 'board', this.host ? 'Opening the room…' : 'Boarding…'); this._panel(); this._dial();
  }
  async _dial() {
    if (!this.on || this.dialing) return; this.dialing = true; clearTimeout(this.redial); const mine = this.code;
    try {
      const P = await loadPeer(); if (!this.on || this.code !== mine) return;
      const defaultIce = [
        { urls: 'stun:stun.l.google.com:19302' },
        { urls: 'stun:stun1.l.google.com:19302' },
        { urls: 'stun:stun.cloudflare.com:3478' },
        { urls: 'turn:openrelay.metered.ca:80', username: 'openrelayproject', credential: 'openrelayproject' },
        { urls: 'turn:openrelay.metered.ca:443', username: 'openrelayproject', credential: 'openrelayproject' },
        { urls: 'turn:openrelay.metered.ca:443?transport=tcp', username: 'openrelayproject', credential: 'openrelayproject' },
      ];
      const opts = window.BB_PEER || { config: { iceServers: defaultIce, iceCandidatePoolSize: 4 } };
      if (this.peer && !this.peer.destroyed && this.peer.disconnected) this.peer.reconnect();
      else if (!this.peer || this.peer.destroyed) {
        const p = this.peer = this.host ? new P(PRE + this.code, opts) : new P(opts); p.on('open', () => { if (p !== this.peer) return; if (this.host) { if (!this.n) this.stage('wait', 'Waiting for your friend to join…'); } else this._call(); });
        p.on('connection', c => this.host && p === this.peer ? this._greet(c) : c.close()); p.on('call', c => this._incoming(c)); p.on('disconnected', () => p === this.peer && this._again()); p.on('error', e => p === this.peer && this._trouble(e));
      } else if (!this.host && this.peer.open) this._call();
    } catch { this._say('Could not load the online part of the game.'); this._again(); } finally { this.dialing = false; }
  }
  _again(ms = 2500) { clearTimeout(this.redial); if (this.on && !this.gone) this.redial = setTimeout(() => this._dial(), ms); }
  _trouble(e) {
    const t = e && e.type; if (t === 'peer-unavailable') { if (!this.n && ++this.tries > 2) { const c = this.code; this.leave(true); this.stage('pick', `No open room with the code ${c}. Ask your friend for a new link.`); return; } return this._again(); }
    if (t === 'unavailable-id') { this.peer.destroy(); return this._again(3000); } if (t === 'browser-incompatible') { this.leave(true); return this.stage('pick', 'This browser cannot play online. Try Chrome, Edge, Firefox or Safari.'); }
    if (!this.live) this._say('Cannot reach the matchmaking service. Trying again…'); if (['network', 'server-error', 'socket-error', 'socket-closed'].includes(t)) this._again(4000);
  }
  _say(t) { if (!$('lobby').hidden) $('lobbymsg').textContent = t; this.note = t; this._panel(); }
  // ------------------------------------------------------------ the line
  _call() { if (this.live || !this.peer || !this.peer.open) return; this._say('Connecting to your friend…'); const c = this.peer.connect(PRE + this.code, { reliable: true, serialization: 'json' }); this._wire(c, () => { this.conn = c; this.seen = Date.now(); this._say('Connected! Starting battle…'); c.send(this._hi()); }); clearTimeout(this.redial); this.redial = setTimeout(() => { if (!this.live) { this._say('Still connecting (retrying via relay)…'); try { c.close(); } catch { /* ignore */ } this._call(); } }, 15000); }
  _greet(c) { this._wire(c, () => { }); }
  _wire(c, open) { c.on('open', open); c.on('data', d => { try { this._hear(c, d); } catch (e) { console.warn('bad message', e); } }); c.on('close', () => c === this.conn && this._lost()); c.on('error', () => c === this.conn && this._lost()); }
  _lost() { if (!this.conn) return; const c = this.conn; this.conn = null; this.live = false; this.far = { cam: false, mic: false }; this._hang(); try { c.close(); } catch { /* gone */ } this.note = null; this._panel(); if (!this.host) this._again(1200); else this._dial(); }
  _beat() { if (!this.on || !this.conn) return; if (Date.now() - this.seen > DEAD) return this._lost(); this.send({ t: 'beat', k: this.moves.length, n: this.n }); }
  send(m) { if (this.conn && this.conn.open) try { this.conn.send(m); } catch { /* the heartbeat will notice */ } }
  _hear(c, d) {
    if (!d || typeof d !== 'object') return;
    if (this.host && d.t === 'hi') {
      if (typeof d.token !== 'string' || (this.friend && this.friend !== d.token && this.conn)) { c.send({ t: 'full' }); setTimeout(() => c.close(), 400); return; }
      this.friend = d.token; const old = this.conn; this.conn = c; if (old && old !== c) old.close(); this._up();
      if (!this.n) this._deal(this.color); else { if (d.n === this.n && !this.result && Array.isArray(d.moves) && d.moves.length === this.moves.length + 1 && this.moves.every((m, i) => m === d.moves[i])) this._theirs(d.moves.at(-1)); if (d.n === this.n && d.quit && !this.result) this._settle({ why: 'resign', loser: flip(this.color) }); this._state(); } return;
    }
    if (c !== this.conn) return; this.seen = Date.now(); if (d.t === 'av') { this.far = { cam: !!d.cam, mic: !!d.mic }; return this._panel(); }
    if (!this.host && d.t === 'full') { if (++this.tries < 7) { this._lost(); return this._again(3000); } this.leave(true); this.stage('pick', 'That battle already has two captains.'); return; }
    if (d.t === 'game' && !this.host) return this._adopt(d); if (!this.live) return;
    if (d.t === 'mv') { if (d.n !== this.n) return; if (d.i === this.moves.length) this._theirs(d.m) || this._resync(); else if (d.i > this.moves.length) this._resync(); }
    else if (d.t === 'beat') { if (d.n === this.n && d.k !== this.moves.length) { if (this.behind === d.k + '/' + this.moves.length) this._resync(); this.behind = d.k + '/' + this.moves.length; } else this.behind = null; }
    else if (d.t === 'sync' && this.host) this._state(); else if (d.t === 'end' && d.n === this.n && !this.result) { if (d.why === 'resign') this._settle({ why: 'resign', loser: flip(this.color) }); else if (d.why === 'draw' && this.drawAsk === 'me') this._settle({ why: 'draw' }); }
    else if (d.t === 'draw?' && d.n === this.n && !this.result) { this.drawAsk = 'them'; this._panel(); } else if (d.t === 'draw-' && this.drawAsk === 'me') { this.drawAsk = null; this._say('Your friend fights on.'); }
    else if (d.t === 'again' && d.n === this.n) { this.again.them = true; this._rematch(); }
    else if (d.t === 'bye') { this.friend = null; this._lost(); this.gone = !this.host; clearTimeout(this.redial); this.note = 'Your friend has left the battle.'; this._panel(); }
  }
  _up() { this.live = true; this.gone = false; this.seen = Date.now(); this.note = null; clearTimeout(this.redial); this.send({ t: 'av', ...this.av }); this._publish(true); this._panel(); }
  _resync() { this.host ? this._state() : this.send(this._hi()); }
  _hi() { return { t: 'hi', token: this.token, n: this.n, moves: this.moves, quit: !!this.result && this.result.loser === this.color }; }
  // ------------------------------------------------------------ the match. The host's record settles any argument.
  _deal(color) { this.n++; this.color = color; this.moves = []; this.result = null; this.end = this.g.endings.bag.peek(); this._state(); this._begin(); }
  _state() { this.send({ t: 'game', n: this.n, color: flip(this.color), moves: this.moves, end: this.end, result: this.result }); }
  _adopt(d) {
    const c = replay(d.moves); if (!c || !['w', 'b'].includes(d.color) || !Number.isInteger(d.n)) return; if (!this.live) this._up(); const same = d.n === this.n && this.moves.length <= d.moves.length && this.moves.every((m, i) => m === d.moves[i]); const r = d.result, ok = r && ((r.why === 'resign' && ['w', 'b'].includes(r.loser)) || r.why === 'draw');
    this.n = d.n; this.color = d.color; this.moves = d.moves; this.end = typeof d.end === 'string' ? d.end : null; this.result = ok ? { why: r.why, loser: r.loser } : null; if (same) { this.save(); this._panel(); this.pump(); } else this._begin();
  }
  _begin() { this.again = {}; this.drawAsk = null; this.note = null; this.save(); this.stage(null); this._panel(); this.work = this.work.then(async () => { this.hold = true; try { await this.g.begin(this.color, this.moves.slice(), this.end); } finally { this.hold = false; } this._panel(); this.pump(); }).catch(e => console.error(e)); }
  /** A legal move by the other side joins the record; the board catches up when it is free. */
  _theirs(m) { if (this.result || typeof m !== 'string' || !MOVE.test(m)) return false; const c = replay(this.moves); if (!c || c.turn() === this.color || c.isGameOver() || !replay([...this.moves, m])) return false; this.moves.push(m); this.drawAsk = this.note = null; this.save(); this._panel(); this.pump(); if (document.hidden) document.title = 'Your move! ' + this.title; return true; }
  /** Called for every move the board makes; only ones not yet on record are ours to send. */
  local(m, k) { if (!this.on || k <= this.moves.length) return; this.moves.push(uci(m)); if (this.live) this.note = null; if (this.drawAsk === 'them') this.drawAsk = null; this.send({ t: 'mv', n: this.n, i: k - 1, m: uci(m) }); this.save(); this._panel(); }
  pump() { const g = this.g; if (!this.on || !this.n || this.hold || g.busy || g.over) return; const k = g.chess.history().length; if (k < this.moves.length) { const m = this.moves[k]; g.play({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); } else if (this.result) g.finish(this.result); }
  _settle(r) { this.result = r; this.drawAsk = this.note = null; this.save(); this._panel(); this.pump(); }
  resign() { if (!this.on || this.g.over || this.result) return; this.send({ t: 'end', n: this.n, why: 'resign' }); this._settle({ why: 'resign', loser: this.color }); }
  draw(yes) { if (this.result || this.g.over) return; if (this.drawAsk === 'them') { if (yes) { this.drawAsk = null; this.send({ t: 'end', n: this.n, why: 'draw' }); this._settle({ why: 'draw' }); } else { this.drawAsk = null; this.send({ t: 'draw-' }); this._panel(); } } else if (!this.drawAsk) { this.drawAsk = 'me'; this.send({ t: 'draw?', n: this.n }); this._panel(); } }
  rematch() { if (!this.live || this.again.me) return; this.again.me = true; this.send({ t: 'again', n: this.n }); this._rematch(); }
  _rematch() { this._panel(); if (this.again.me && this.again.them && this.host) this._deal(flip(this.color)); }
  leave(quiet) {
    if (!quiet) this.send({ t: 'bye' }); this.on = this.live = false; clearTimeout(this.redial); try { sessionStorage.removeItem(KEY); } catch { /* fine */ } if (location.hash) history.replaceState(null, '', location.pathname + location.search); this._stopMedia(); this._hang(); const p = this.peer; this.peer = this.conn = null; setTimeout(() => p && p.destroy(), quiet ? 0 : 300);
    this.n = 0; this.moves = []; this.result = this.end = this.note = null; this.far = { cam: false, mic: false }; this.g.endings.force = null; this.goText = null; document.body.classList.remove('net'); this.stage(null); this._panel();
  }
  /** One line for the banner. */
  status(mine) { return !this.live ? (this.note || 'Connection lost. Reconnecting…') : mine ? 'Your orders?' : 'Your friend is plotting…'; }
  // ------------------------------------------------------------ faces and voices. Each side places its own one-way call.
  async toggle(kind) {
    if (this.asking) return; const t = this.tracks ||= {}, video = kind === 'cam'; if (this.av[kind]) { this.av[kind] = false; if (video) { t.cam.stop(); t.cam = null; } else t.mic.enabled = false; return this._share(); }
    if (!video && t.mic && t.mic.readyState === 'live') { t.mic.enabled = true; this.av.mic = true; return this._share(); }
    if (!navigator.mediaDevices) return this._say('Video chat needs a secure (https) page.'); this.asking = true; this.mediaNote = 'Allow the camera and microphone when your browser asks.'; this._panel(); const A = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, V = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 }, facingMode: 'user' }; this.mediaNote = null;
    // the first press of Camera brings the microphone along
    const first = video && !t.mic; try { let s; try { s = await navigator.mediaDevices.getUserMedia({ video: video && V, audio: (!video || first) && A }); } catch (e) { if (!first || e.name === 'NotAllowedError') throw e; s = await navigator.mediaDevices.getUserMedia({ video: V }); }
      if (!this.on) { s.getTracks().forEach(x => x.stop()); return; } for (const x of s.getTracks()) { const k = x.kind === 'video' ? 'cam' : 'mic'; t[k] = x; this.av[k] = true; x.onended = () => { if (t[k] === x) { t[k] = null; this.av[k] = false; this._share(); } }; } }
    catch (e) { this.mediaNote = e.name === 'NotAllowedError' ? 'Your browser blocked it. Allow it from the icon beside the address.' : e.name === 'NotFoundError' ? `No ${video ? 'camera' : 'microphone'} found.` : `Could not start the ${video ? 'camera' : 'microphone'}. Is another app using it?`; } finally { this.asking = false; } this._share();
  }
  _share() { const s = $('selfcam'), c = this.tracks && this.tracks.cam; if (c) { if (!s.srcObject || s.srcObject.getVideoTracks()[0] !== c) s.srcObject = new MediaStream([c]); } else s.srcObject = null; this.send({ t: 'av', ...this.av }); this._publish(); this._panel(); }
  /** Send our tracks, reusing the open call when it already carries that kind. */
  _publish(fresh) {
    const t = this.tracks || {}, S = this.senders; if (!this.live) return; if (this.out && !fresh && ['cam', 'mic'].every(k => !t[k] || S[k])) { for (const k of ['cam', 'mic']) if (S[k] && S[k].track !== (t[k] || null)) S[k].replaceTrack(t[k] || null).catch(() => this._publish(true)); return; }
    if (this.out) { const o = this.out; this.out = null; o.close(); } const list = [t.mic, t.cam].filter(Boolean); if (!list.length) return; const c = this.out = this.peer.call(this.conn.peer, new MediaStream(list)); if (!c) return; this.senders = {}; const find = () => { for (const s of c.peerConnection ? c.peerConnection.getSenders() : []) if (s.track) this.senders[s.track.kind === 'video' ? 'cam' : 'mic'] = s; }; find(); setTimeout(find, 0); c.on('error', () => { if (this.out === c) this.out = null; });
  }
  _incoming(c) { if (!this.conn || c.peer !== this.conn.peer) return c.close(); c.answer(); c.on('stream', s => { const o = this.inn; this.inn = c; const v = $('farcam'); if (v.srcObject !== s) { v.srcObject = s; v.volume = this.vol ?? 1; v.play().catch(() => { }); } if (o && o !== c) o.close(); this._panel(); }); c.on('close', () => { if (this.inn === c) { this.inn = null; $('farcam').srcObject = null; } }); }
  _hang() { for (const k of ['out', 'inn']) { const c = this[k]; this[k] = null; if (c) c.close(); } this.senders = {}; $('farcam').srcObject = null; }
  _stopMedia() { for (const k in this.tracks || {}) if (this.tracks[k]) this.tracks[k].stop(); this.tracks = {}; this.av = { cam: false, mic: false }; $('selfcam').srcObject = null; this.mediaNote = null; }
  volume(v) { this.vol = v; $('farcam').volume = v; }
  // ------------------------------------------------------------ panel
  _ui() {
    const on = (id, f) => $(id).onclick = e => { f(e); e.currentTarget.blur(); }; on('mkroom', () => this.create()); $('joinform').onsubmit = e => { e.preventDefault(); this.join($('joincode').value); };
    on('copyinv', async () => { const b = $('copyinv'), i = $('invite'); try { await navigator.clipboard.writeText(i.value); } catch { i.select(); document.execCommand('copy'); } b.textContent = 'Copied'; setTimeout(() => b.textContent = 'Copy link', 1600); });
    for (const b of document.querySelectorAll('.lobbyback')) b.onclick = () => { if (this.on) this.leave(); this.stage(null); $('start').hidden = false; }; for (const b of document.querySelectorAll('[data-av]')) b.onclick = () => { this.toggle(b.dataset.av); b.blur(); };
    const sure = (id, f) => { let t; on(id, () => { const b = $(id); if (b.dataset.sure) { clearTimeout(t); delete b.dataset.sure; this._panel(); f(); } else { b.dataset.sure = 1; b.textContent = 'Sure?'; t = setTimeout(() => { delete b.dataset.sure; this._panel(); }, 2600); } }); }; sure('resign', () => this.resign()); sure('quit', () => { this.leave(); this.g.quit(); }); on('draw', () => this.g.over ? this.rematch() : this.draw());
    on('askyes', () => this.g.over ? this.rematch() : this.draw(true)); on('askno', () => { if (!this.g.over) this.draw(false); }); document.addEventListener('visibilitychange', () => { if (!document.hidden) document.title = this.title; });
  }
  _panel() {
    $('call').hidden = !this.on || !this.n; const over = this.g.over; for (const b of document.querySelectorAll('[data-av]')) { const k = b.dataset.av, v = this.av[k]; b.classList.toggle('lit', v); b.setAttribute('aria-pressed', v); b.textContent = k === 'cam' ? (v ? 'Camera on' : 'Camera off') : v ? 'Mic on' : 'Mic off'; }
    $('farcam').classList.toggle('dark', !this.far.cam); $('nocam').hidden = this.far.cam; $('nocam').textContent = !this.live ? 'Not connected' : this.far.mic ? 'Voice only' : 'Camera is off'; $('selfcam').hidden = !this.av.cam; $('callstate').textContent = this.mediaNote || (this.live ? (this.note || 'Your friend is aboard') : this.note || 'Reconnecting…'); $('callstate').classList.toggle('bad', !this.live || !!this.mediaNote); $('lobbyav').textContent = this.mediaNote || '';
    const R = $('resign'), D = $('draw'), Q = $('quit'); R.hidden = over; if (!R.dataset.sure) R.textContent = 'Resign'; if (!Q.dataset.sure) Q.textContent = 'Leave'; D.textContent = over ? (this.again.me ? 'Waiting…' : 'Rematch') : this.drawAsk === 'me' ? 'Draw offered' : 'Offer draw'; D.disabled = !this.live || (over ? !!this.again.me : !!this.drawAsk); const them = over ? this.again.them && !this.again.me : this.drawAsk === 'them'; $('ask').hidden = !them; $('asktext').textContent = over ? 'Your friend wants a rematch.' : 'Your friend offers a draw.'; $('askyes').textContent = over ? 'Fight again' : 'Accept'; $('askno').hidden = over;
    const A = $('again'); if (this.on) { A.textContent = this.again.me ? 'Waiting for your friend…' : this.again.them ? 'Accept rematch' : 'Offer a rematch'; A.disabled = !this.live || !!this.again.me; } else { A.textContent = 'Fight again'; A.disabled = false; } if (this.g.started) this.g.refresh();
  }
}
