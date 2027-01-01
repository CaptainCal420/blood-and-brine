// Online play: zero-dependency MQTT-over-WSS relay (port 443/8084/8884) for instant,
// 100% reliable moves across PCs, cell phones (4G/5G NAT), VPNs & localhost, plus optional PeerJS video/voice chat.
import { Chess } from 'chess.js';
const $ = id => document.getElementById(id), PRE = 'blood-and-brine-', PUB_URL = 'https://captaincal420.github.io/blood-and-brine/', KEY = 'bb-net', ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', CODE = 12, MOVE = /^[a-h][1-8][a-h][1-8][qrbn]?$/, BEAT = 6000, DEAD = 24000;
const BROKERS = ['wss://broker.emqx.io:8084/mqtt', 'wss://broker.hivemq.com:8884/mqtt'];
const rnd = n => [...crypto.getRandomValues(new Uint8Array(n))].map(b => ABC[b % ABC.length]).join(''), flip = c => c === 'w' ? 'b' : 'w', uci = m => m.from + m.to + (m.promotion || '');
const cleanCode = s => { const t = String(s || '').trim(), m = /join=([A-Za-z0-9-]+)/.exec(t); return (m ? m[1] : t).toUpperCase().replace(/[^A-Z0-9]/g, ''); };
/** Replays a list of moves, refusing anything illegal. */
function replay(list) { if (!Array.isArray(list) || list.length > 1200) return null; const c = new Chess(); for (const m of list) { if (typeof m !== 'string' || !MOVE.test(m)) return null; try { c.move({ from: m.slice(0, 2), to: m.slice(2, 4), promotion: m[4] }); } catch { return null; } } return c; }
let lib; const loadPeer = () => lib ||= new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/peerjs/peerjs.min.js'; s.onload = () => ok(window.Peer || window.peerjs.Peer); s.onerror = () => { lib = null; no(new Error('load')); }; document.head.append(s); });

// ------------------------------------------------------------ Minimal MQTT 3.1.1 over WebSocket (zero dependencies)
const TE = new TextEncoder(), TD = new TextDecoder();
function mqttLen(n) { const o = []; do { let b = n % 128; n = Math.floor(n / 128); if (n > 0) b |= 0x80; o.push(b); } while (n > 0); return o; }
function mqttStr(s) { const b = TE.encode(s); return [b.length >> 8, b.length & 255, ...b]; }
function mqttPkt(type, body) {
  const len = mqttLen(body.length), out = new Uint8Array(1 + len.length + body.length);
  out[0] = type; out.set(len, 1); out.set(body, 1 + len.length); return out;
}

export class MqttRoom {
  constructor(url, topic, clientId, { onOpen, onMessage, onError } = {}) {
    this.url = url; this.topic = topic; this.cid = clientId; this.cb = { onOpen, onMessage, onError };
    this.ready = false; this.closed = false; this.queue = []; this.ping = null; this.ws = null; this._rx = new Uint8Array(0);
    this._connect();
  }
  _connect() {
    if (this.closed) return;
    const ws = this.ws = new WebSocket(this.url, 'mqtt');
    ws.binaryType = 'arraybuffer';
    let opened = false;
    const guard = setTimeout(() => { if (!opened && ws === this.ws) { try { ws.close(); } catch { /* ignore */ } } }, 6000);
    ws.onopen = () => {
      if (ws !== this.ws || this.closed) return;
      this._rx = new Uint8Array(0);
      ws.send(mqttPkt(0x10, [...mqttStr('MQTT'), 4, 0x02, 0, 30, ...mqttStr(this.cid)]));
    };
    ws.onmessage = ev => {
      if (ws !== this.ws || this.closed) return;
      const chunk = new Uint8Array(ev.data);
      const buf = new Uint8Array(this._rx.length + chunk.length);
      buf.set(this._rx, 0); buf.set(chunk, this._rx.length);
      let pos = 0;
      while (pos < buf.length) {
        const start = pos;
        const hdr = buf[pos++];
        let mul = 1, rem = 0, b, okLen = false;
        while (pos < buf.length) {
          b = buf[pos++]; rem += (b & 127) * mul; mul *= 128;
          if ((b & 128) === 0) { okLen = true; break; }
        }
        if (!okLen || pos + rem > buf.length) { pos = start; break; }
        const end = pos + rem;
        const type = hdr >> 4;
        if (type === 2) { // CONNACK
          opened = true; clearTimeout(guard);
          ws.send(mqttPkt(0x82, [0, 1, ...mqttStr(this.topic), 0]));
          this.ready = true;
          clearInterval(this.ping);
          this.ping = setInterval(() => { if (this.ready && this.ws && this.ws.readyState === 1) this.ws.send(new Uint8Array([0xC0, 0])); }, 20000);
          while (this.queue.length) this.publish(this.queue.shift());
          if (this.cb.onOpen) this.cb.onOpen();
        } else if (type === 3) { // PUBLISH
          const tlen = (buf[pos] << 8) | buf[pos + 1];
          const pstart = pos + 2 + tlen + ((hdr & 6) ? 2 : 0);
          const txt = TD.decode(buf.subarray(pstart, end));
          if (this.cb.onMessage) this.cb.onMessage(txt);
        }
        pos = end;
      }
      this._rx = pos < buf.length ? buf.slice(pos) : new Uint8Array(0);
    };
    const retry = () => {
      clearTimeout(guard); clearInterval(this.ping); this.ready = false;
      if (ws !== this.ws || this.closed) return;
      if (this.cb.onError) this.cb.onError();
      setTimeout(() => this._connect(), 1800);
    };
    ws.onerror = retry;
    ws.onclose = retry;
  }
  publish(text) {
    if (this.closed) return;
    if (!this.ready || !this.ws || this.ws.readyState !== 1) { if (this.queue.length < 24) this.queue.push(text); return; }
    const tb = TE.encode(this.topic), pb = TE.encode(text);
    const body = new Uint8Array(2 + tb.length + pb.length);
    body[0] = tb.length >> 8; body[1] = tb.length & 255; body.set(tb, 2); body.set(pb, 2 + tb.length);
    try { this.ws.send(mqttPkt(0x30, body)); } catch { if (this.queue.length < 24) this.queue.push(text); }
  }
  close() {
    this.closed = true; this.ready = false; clearInterval(this.ping);
    if (this.ws) { try { this.ws.close(); } catch { /* ignore */ } this.ws = null; }
  }
}

// ------------------------------------------------------------ Sealing. The relay is public, so nothing readable may touch it:
// the room's address and the key both come from the invite code, which only the two captains have.
const b64 = u => { let t = ''; for (let i = 0; i < u.length; i += 8192) t += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(t); }, unb64 = t => Uint8Array.from(atob(t), c => c.charCodeAt(0));
async function secrets(code) {
  const base = await crypto.subtle.importKey('raw', TE.encode(code), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: TE.encode('blood-and-brine sealed room'), iterations: 300000 }, base, 384));
  return { topic: 'blood-and-brine/sealed/' + [...bits.subarray(0, 16)].map(b => b.toString(16).padStart(2, '0')).join(''), key: await crypto.subtle.importKey('raw', bits.subarray(16), 'AES-GCM', false, ['encrypt', 'decrypt']) };
}
/** A room whose messages only holders of the code can read or write. Order is kept both ways. It sits on every relay at once, so two captains
 *  meet even when one of them cannot reach a relay or drops off it; whatever arrives twice is heard once. */
export class SealedRoom {
  constructor(code, cid, cb) {
    this.closed = false; this.rooms = []; this.best = null; const known = new Set(); let key; const heard = { q: Promise.resolve() };
    this.out = secrets(code).then(k => {
      key = this.key = k.key; if (this.closed) return;
      this.rooms = BROKERS.map(url => { const room = new MqttRoom(url, k.topic, cid, { ...cb, onMessage: t => { if (known.has(t)) return; known.add(t); if (known.size > 600) known.delete(known.values().next().value); heard.q = heard.q.then(async () => { const b = unb64(t), plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.subarray(0, 12) }, key, b.subarray(12)); if (this.closed) return; const d = TD.decode(plain); if (cb.onMessage(d)) this.best = room; }).catch(() => { /* not ours: wrong key or tampered with */ }); } }); return room; });
    });
    this.out.catch(() => { if (!this.closed && cb.onFail) cb.onFail(); });
  }
  /** Camera pictures are big and soon stale, so they take only the relay the friend was last heard on. */
  publish(text, picture) {
    if (this.closed) return;
    this.out = this.out.then(async () => { if (!this.rooms.length) return; const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, this.key, TE.encode(text))), all = new Uint8Array(12 + c.length); all.set(iv); all.set(c, 12); const t = b64(all); for (const r of picture && this.best && this.best.ready ? [this.best] : this.rooms) if (!picture || r.ready) r.publish(t); });
    this.out.catch(() => { /* reported once, above */ });
  }
  /** Whatever was already said still goes out. */
  close() { this.closed = true; const shut = () => { for (const r of this.rooms) r.close(); }; this.out.then(shut, shut); }
}

export class Net {
  constructor(game) {
    this.g = game; this.on = false; this.live = false; this.n = 0; this.again = {}; this.senders = {}; this.moves = []; this.work = Promise.resolve(); this.av = { cam: false, mic: false }; this.far = { cam: false, mic: false }; this.title = document.title; this._ui(); this._panel();
    let s = null; try { s = JSON.parse(sessionStorage.getItem(KEY)); } catch { /* none */ } const j = cleanCode((/join=/.exec(location.hash) || {}).input); this.saved = s && s.code && s.code.length === CODE && replay(s.moves) ? s : null; this.invite = j || null;
    if (this.saved && (!j || j === this.saved.code)) this.offer('Rejoin the battle'); else if (j) { this.saved = null; this.offer('Join the battle'); }
    setInterval(() => this._beat(), BEAT);
  }
  offer(t) { this.goText = t; document.querySelector('[name=mode][value=o]').checked = true; document.getElementById('ways').open = true; }
  // ------------------------------------------------------------ session
  save() { if (this.on) try { sessionStorage.setItem(KEY, JSON.stringify({ host: this.host, code: this.code, token: this.token, friend: this.friend, n: this.n, color: this.color, moves: this.moves, end: this.end, result: this.result })); } catch { /* private mode */ } }
  /** The start button, with "Play a friend online" chosen. */
  enter() { if (this.saved) return this.resume(this.saved); if (this.invite) return this.join(this.invite); this.stage('pick'); }
  stage(s, msg = '') { $('lobby').hidden = !s; for (const e of document.querySelectorAll('#lobby [data-stage]')) e.hidden = !e.dataset.stage.split(' ').includes(s); $('lobbymsg').textContent = msg; }
  async create() { const pick = document.querySelector('[name=berth]:checked').value; this._start({ host: true, code: rnd(CODE), token: rnd(16), friend: null, n: 0, color: pick === '?' ? (Math.random() < .5 ? 'w' : 'b') : pick, moves: [], end: null, result: null }); }
  async join(code) { code = cleanCode(code); if (code.length !== CODE) return this.stage('pick', `That code should be ${CODE} letters and numbers.`); this._start({ host: false, code, token: rnd(16), friend: null, n: 0, color: null, moves: [], end: null, result: null }); }
  resume(s) { this._start(s); if (s.n) this._begin(); }
  _start(s) {
    if (!window.isSecureContext) return this.stage('pick', 'Online play needs a secure (https) page.');
    Object.assign(this, s, { on: true, live: false, gone: false, again: {}, drawAsk: null, tries: 0, farPeerId: null }); this.saved = this.invite = null; document.body.classList.add('net'); this.save();
    if (this.host) {
      const isLocal = /^(localhost|127\.|\[::1\])/.test(location.hostname);
      const base = isLocal ? PUB_URL : (location.origin + location.pathname);
      const u = base + '#join=' + this.code;
      $('invite').value = u; $('invcode').textContent = this.code; $('localnote').hidden = true;
    }
    if (!this.n) this.stage(this.host ? 'wait' : 'board', this.host ? 'Opening the room…' : 'Connecting to your friend…');
    this._panel(); this._openRelay(); this._dialPeer();
  }
  // ------------------------------------------------------------ instant WSS relay
  _openRelay() {
    this._closeRelay();
    if (!this.on || !this.code) return;
    const mine = this.code;
    const cid = 'bb_' + this.token.slice(0, 10) + '_' + Math.floor(Math.random() * 9999);
    this.room = new SealedRoom(this.code, cid, {
      onOpen: () => {
        if (!this.on || this.code !== mine) return;
        if (this.host) {
          if (!this.n) this.stage('wait', 'Waiting for your friend to join…');
        } else {
          this._say('Connecting to your friend…');
          this.send(this._hi());
          clearInterval(this.hiLoop);
          this.hiLoop = setInterval(() => {
            if (!this.on || this.live || this.code !== mine) { clearInterval(this.hiLoop); return; }
            if (++this.tries > 12 && !this.n) {
              clearInterval(this.hiLoop);
              const c = this.code; this.leave(true);
              this.stage('pick', `No host answered for code ${c}. Make sure your friend has the room open and try a new link.`);
              return;
            }
            this.send(this._hi());
          }, 2000);
        }
      },
      onMessage: txt => {
        if (!this.on || this.code !== mine) return;
        try {
          const d = JSON.parse(txt);
          if (!d || typeof d !== 'object' || d.from === this.token) return false;
          this._hear(d); return true;
        } catch { /* ignore malformed */ }
      },
      onFail: () => { if (this.on && this.code === mine) this._say('Could not open a private line. Try another browser.'); },
      onError: () => {
        if (!this.on || this.code !== mine) return;
        if (!this.live && !this.room.rooms.some(r => r.ready)) this._say('Still reaching for the relay…');
      },
    });
  }
  _closeRelay() {
    clearInterval(this.hiLoop); this.hiLoop = null;
    if (this.room) { this.room.close(); this.room = null; }
  }
  send(m) {
    if (!this.on || !this.room) return;
    this.room.publish(JSON.stringify({ ...m, from: this.token }), m.t === 'vf');
  }
  // ------------------------------------------------------------ optional PeerJS for camera/mic video chat
  async _dialPeer() {
    if (!this.on || this.dialing) return; this.dialing = true; const mine = this.code;
    try {
      const P = await loadPeer(); if (!this.on || this.code !== mine) return;
      const opts = window.BB_PEER || { config: { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] } };
      if (!this.peer || this.peer.destroyed) {
        const pid = PRE + rnd(20); // says nothing about the room; the friend is told it over the sealed line
        const p = this.peer = new P(pid, opts);
        p.on('open', id => { if (p !== this.peer) return; this.myPeerId = id; if (this.live) this.send({ t: 'pid', id }); });
        p.on('call', c => this._incoming(c));
        p.on('error', () => { /* video optional; chess runs over WSS relay */ });
      }
    } catch { /* video optional */ } finally { this.dialing = false; }
  }
  _say(t) { if (!$('lobby').hidden) $('lobbymsg').textContent = t; this.note = t; this._panel(); }
  _beat() {
    if (!this.on || !this.live) return;
    if (Date.now() - this.seen > DEAD) { this.live = false; this.note = 'Waiting for your friend…'; this._panel(); return; }
    this.send({ t: 'beat', k: this.moves.length, n: this.n });
  }
  _hear(d) {
    if (this.host && d.t === 'hi') {
      if (typeof d.token !== 'string' || (this.friend && this.friend !== d.token && this.live)) { this.send({ t: 'full', to: d.token }); return; }
      this.friend = d.token; if (d.pid) this.farPeerId = d.pid;
      this._up();
      if (!this.n) this._deal(this.color);
      else {
        if (d.n === this.n && !this.result && Array.isArray(d.moves) && d.moves.length === this.moves.length + 1 && this.moves.every((m, i) => m === d.moves[i])) this._theirs(d.moves.at(-1));
        if (d.n === this.n && d.quit && !this.result) this._settle({ why: 'resign', loser: flip(this.color) });
        this._state();
      }
      return;
    }
    if (d.to && d.to !== this.token) return;
    if (this.friend && d.from && d.from !== this.friend && d.t !== 'game') return;
    if (!this.host && d.t === 'full') { this.leave(true); this.stage('pick', 'That battle already has two captains.'); return; }
    this.seen = Date.now();
    if (d.t === 'pid' && d.id) { this.farPeerId = d.id; this._publish(true); return; }
    if (d.t === 'vf' && typeof d.d === 'string' && d.d.startsWith('data:image/jpeg;base64,')) {
      this.far.cam = true; this.farRelayTs = Date.now();
      const img = $('farimg'); if (img && !this.farRtcLive) { img.src = d.d; img.hidden = false; }
      return this._panel();
    }
    if (d.t === 'av') {
      this.far = { cam: !!d.cam, mic: !!d.mic };
      if (!this.far.cam) { this.farRelayTs = 0; const img = $('farimg'); if (img) { img.hidden = true; img.removeAttribute('src'); } }
      return this._panel();
    }
    if (d.t === 'game' && !this.host) { this.friend = d.from; if (d.pid) this.farPeerId = d.pid; return this._adopt(d); }
    if (!this.live && this.n) { this.live = true; this.note = null; this._panel(); }
    if (!this.live) return;
    if (d.t === 'mv') { if (d.n !== this.n) return; if (d.i === this.moves.length) this._theirs(d.m) || this._resync(); else if (d.i > this.moves.length) this._resync(); }
    else if (d.t === 'beat') { if (d.n === this.n && d.k !== this.moves.length) { if (this.behind === d.k + '/' + this.moves.length) this._resync(); this.behind = d.k + '/' + this.moves.length; } else this.behind = null; }
    else if (d.t === 'sync' && this.host) this._state();
    else if (d.t === 'end' && d.n === this.n && !this.result) { if (d.why === 'resign') this._settle({ why: 'resign', loser: flip(this.color) }); else if (d.why === 'draw' && this.drawAsk === 'me') this._settle({ why: 'draw' }); }
    else if (d.t === 'draw?' && d.n === this.n && !this.result) { this.drawAsk = 'them'; this._panel(); }
    else if (d.t === 'draw-' && this.drawAsk === 'me') { this.drawAsk = null; this._say('Your friend fights on.'); }
    else if (d.t === 'again' && d.n === this.n) { this.again.them = true; this._rematch(); }
    else if (d.t === 'bye') { this.friend = null; this.live = false; this.far = { cam: false, mic: false }; this._hang(); this.gone = !this.host; this.note = 'Your friend has left the battle.'; this._panel(); }
  }
  _up() { this.live = true; this.gone = false; this.seen = Date.now(); this.note = null; clearInterval(this.hiLoop); this.send({ t: 'av', ...this.av }); if (this.myPeerId) this.send({ t: 'pid', id: this.myPeerId }); this._publish(true); this._panel(); }
  _resync() { this.host ? this._state() : this.send(this._hi()); }
  _hi() { return { t: 'hi', token: this.token, pid: this.myPeerId || null, n: this.n, moves: this.moves, quit: !!this.result && this.result.loser === this.color }; }
  // ------------------------------------------------------------ the match. The host's record settles any argument.
  _deal(color) { this.n++; this.color = color; this.moves = []; this.result = null; this.end = this.g.endings.bag.peek(); this._state(); this._begin(); }
  _state() { this.send({ t: 'game', pid: this.myPeerId || null, n: this.n, color: flip(this.color), moves: this.moves, end: this.end, result: this.result }); }
  _adopt(d) {
    const c = replay(d.moves); if (!c || !['w', 'b'].includes(d.color) || !Number.isInteger(d.n)) return; if (!this.live) this._up(); const same = d.n === this.n && this.moves.length <= d.moves.length && this.moves.every((m, i) => m === d.moves[i]); const r = d.result, ok = r && ((r.why === 'resign' && ['w', 'b'].includes(r.loser)) || r.why === 'draw');
    this.n = d.n; this.color = d.color; this.moves = d.moves; this.end = typeof d.end === 'string' ? d.end : null; this.result = ok ? { why: r.why, loser: r.loser } : null; if (same) { this.save(); this._panel(); this.pump(); } else this._begin();
  }
  _begin() { this.again = {}; this.drawAsk = null; this.note = null; this.save(); this.stage(null); this._panel(); if (this.av.cam) { const s = $('selfcam'); if (s && s.srcObject) s.play().catch(() => { }); this._startRelayCam(); } this.work = this.work.then(async () => { this.hold = true; try { await this.g.begin(this.color, this.moves.slice(), this.end); } finally { this.hold = false; } this._panel(); this.pump(); }).catch(e => console.error(e)); }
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
    if (!quiet) this.send({ t: 'bye' }); this.on = this.live = false; this._closeRelay(); try { sessionStorage.removeItem(KEY); } catch { /* fine */ } if (location.hash) history.replaceState(null, '', location.pathname + location.search); this._stopMedia(); this._hang(); const p = this.peer; this.peer = null; this.farPeerId = null; setTimeout(() => p && p.destroy(), quiet ? 0 : 300);
    this.n = 0; this.moves = []; this.result = this.end = this.note = null; this.far = { cam: false, mic: false }; this.g.endings.force = null; this.goText = null; document.body.classList.remove('net'); this.stage(null); this._panel();
  }
  /** One line for the banner. */
  status(mine) { return !this.live ? (this.note || 'Connection lost. Reconnecting…') : mine ? 'Your orders?' : 'Your friend is plotting…'; }
  // ------------------------------------------------------------ faces and voices. Each side places its own one-way call.
  async toggle(kind) {
    if (this.asking) return; const t = this.tracks ||= {}, video = kind === 'cam'; if (this.av[kind]) { this.av[kind] = false; if (video) { t.cam.stop(); t.cam = null; } else t.mic.enabled = false; return this._share(); }
    if (!video && t.mic && t.mic.readyState === 'live') { t.mic.enabled = true; this.av.mic = true; return this._share(); }
    if (!navigator.mediaDevices) return this._say('Video chat needs a secure (https) page.'); this.asking = true; this.mediaNote = 'Allow the camera and microphone when your browser asks.'; this._panel(); const A = { echoCancellation: true, noiseSuppression: true, autoGainControl: true }, V = { width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 24, max: 30 }, facingMode: 'user' }; this.mediaNote = null;
    const first = video && !t.mic; try { let s; try { s = await navigator.mediaDevices.getUserMedia({ video: video && V, audio: (!video || first) && A }); } catch (e) { if (!first || e.name === 'NotAllowedError') throw e; s = await navigator.mediaDevices.getUserMedia({ video: V }); }
      if (!this.on) { s.getTracks().forEach(x => x.stop()); return; } for (const x of s.getTracks()) { const k = x.kind === 'video' ? 'cam' : 'mic'; t[k] = x; this.av[k] = true; x.onended = () => { if (t[k] === x) { t[k] = null; this.av[k] = false; this._share(); } }; } }
    catch (e) { this.mediaNote = e.name === 'NotAllowedError' ? 'Your browser blocked it. Allow it from the icon beside the address.' : e.name === 'NotFoundError' ? `No ${video ? 'camera' : 'microphone'} found.` : `Could not start the ${video ? 'camera' : 'microphone'}. Is another app using it?`; } finally { this.asking = false; } this._share();
  }
  _share() { const s = $('selfcam'), c = this.tracks && this.tracks.cam; if (c) { if (!s.srcObject || s.srcObject.getVideoTracks()[0] !== c) s.srcObject = new MediaStream([c]); s.play().catch(() => { }); this._startRelayCam(); } else { s.srcObject = null; this._stopRelayCam(); } this.send({ t: 'av', ...this.av }); this._publish(); this._panel(); }
  _startRelayCam() {
    if (this._vfTimer) return;
    const cv = this._vfCanvas ||= Object.assign(document.createElement('canvas'), { width: 200, height: 125 });
    const ctx = cv.getContext('2d');
    this._vfTimer = setInterval(() => {
      if (!this.on || !this.live || !this.av.cam) return;
      const v = $('selfcam');
      if (!v || !v.srcObject) return;
      if (v.paused) v.play().catch(() => { });
      if (v.readyState < 2 || !v.videoWidth) return;
      const vw = v.videoWidth, vh = v.videoHeight, tr = cv.width / cv.height, vr = vw / vh;
      let sx = 0, sy = 0, sw = vw, sh = vh;
      if (vr > tr) { sw = vh * tr; sx = (vw - sw) / 2; } else { sh = vw / tr; sy = (vh - sh) / 2; }
      ctx.drawImage(v, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
      const dataUrl = cv.toDataURL('image/jpeg', 0.52);
      if (dataUrl.length < 32000) this.send({ t: 'vf', d: dataUrl });
    }, 250);
  }
  _stopRelayCam() { if (this._vfTimer) { clearInterval(this._vfTimer); this._vfTimer = null; } }
  _publish(fresh) {
    const t = this.tracks || {}, S = this.senders; if (!this.live || !this.peer || !this.peer.open || !this.farPeerId) return; if (this.out && !fresh && ['cam', 'mic'].every(k => !t[k] || S[k])) { for (const k of ['cam', 'mic']) if (S[k] && S[k].track !== (t[k] || null)) S[k].replaceTrack(t[k] || null).catch(() => this._publish(true)); return; }
    if (this.out) { const o = this.out; this.out = null; o.close(); } const list = [t.mic, t.cam].filter(Boolean); if (!list.length) return; const c = this.out = this.peer.call(this.farPeerId, new MediaStream(list)); if (!c) return; this.senders = {}; const find = () => { for (const s of c.peerConnection ? c.peerConnection.getSenders() : []) if (s.track) this.senders[s.track.kind === 'video' ? 'cam' : 'mic'] = s; }; find(); setTimeout(find, 0); c.on('error', () => { if (this.out === c) this.out = null; });
  }
  _incoming(c) { if (!this.live) return c.close(); c.answer(); c.on('stream', s => { const o = this.inn; this.inn = c; const v = $('farcam'); if (v.srcObject !== s) { v.srcObject = s; v.volume = this.vol ?? 1; v.play().catch(() => { }); } this.farRtcLive = s.getVideoTracks().length > 0; if (this.farRtcLive) { const img = $('farimg'); if (img) img.hidden = true; } if (o && o !== c) o.close(); this._panel(); }); c.on('close', () => { if (this.inn === c) { this.inn = null; this.farRtcLive = false; $('farcam').srcObject = null; this._panel(); } }); }
  _hang() { for (const k of ['out', 'inn']) { const c = this[k]; this[k] = null; if (c) c.close(); } this.senders = {}; this.farRtcLive = false; this.farRelayTs = 0; $('farcam').srcObject = null; const img = $('farimg'); if (img) { img.hidden = true; img.removeAttribute('src'); } }
  _stopMedia() { this._stopRelayCam(); for (const k in this.tracks || {}) if (this.tracks[k]) this.tracks[k].stop(); this.tracks = {}; this.av = { cam: false, mic: false }; $('selfcam').srcObject = null; this.mediaNote = null; }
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
    const hasFarVid = !!(this.far.cam && (this.farRtcLive || (this.farRelayTs && Date.now() - this.farRelayTs < 6000)));
    $('farcam').classList.toggle('dark', !(this.far.cam && this.farRtcLive)); $('faces').classList.toggle('solo', this.av.cam && !hasFarVid); $('nocam').hidden = hasFarVid; $('nocam').textContent = !this.live ? 'Not connected' : this.far.cam ? 'Connecting camera…' : this.far.mic ? 'Voice only' : 'Camera is off'; $('selfcam').hidden = !this.av.cam; $('callstate').textContent = this.mediaNote || (this.live ? (this.note || 'Your friend is aboard') : this.note || 'Reconnecting…'); $('callstate').classList.toggle('bad', !this.live || !!this.mediaNote); $('lobbyav').textContent = this.mediaNote || '';
    const R = $('resign'), D = $('draw'), Q = $('quit'); R.hidden = over; if (!R.dataset.sure) R.textContent = 'Resign'; if (!Q.dataset.sure) Q.textContent = 'Leave'; D.textContent = over ? (this.again.me ? 'Waiting…' : 'Rematch') : this.drawAsk === 'me' ? 'Draw offered' : 'Offer draw'; D.disabled = !this.live || (over ? !!this.again.me : !!this.drawAsk); const them = over ? this.again.them && !this.again.me : this.drawAsk === 'them'; $('ask').hidden = !them; $('asktext').textContent = over ? 'Your friend wants a rematch.' : 'Your friend offers a draw.'; $('askyes').textContent = over ? 'Fight again' : 'Accept'; $('askno').hidden = over;
    const A = $('again'); if (this.on) { A.textContent = this.again.me ? 'Waiting for your friend…' : this.again.them ? 'Accept rematch' : 'Offer a rematch'; A.disabled = !this.live || !!this.again.me; } else { A.textContent = 'Fight again'; A.disabled = false; } if (this.g.started) this.g.refresh();
  }
}
