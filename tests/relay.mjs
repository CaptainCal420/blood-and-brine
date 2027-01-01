// A tiny MQTT-over-WebSocket relay for the tests. It keeps everything it is handed, as a nosy public relay could.
import { WebSocketServer } from 'ws';
export function relay() {
  return new Promise(done => {
    const w = new WebSocketServer({ port: 0, host: '127.0.0.1' }), seen = [], subs = new Map();
    w.on('connection', c => c.on('message', raw => {
      const b = Buffer.from(raw); let i = 1, n = 0, m = 1, x; do { x = b[i++]; n += (x & 127) * m; m *= 128; } while (x & 128); const t = b[0] >> 4;
      if (t === 1) c.send(Buffer.from([0x20, 2, 0, 0]));
      else if (t === 8) { const l = b.readUInt16BE(i + 2); subs.set(c, b.subarray(i + 4, i + 4 + l).toString()); c.send(Buffer.from([0x90, 3, b[i], b[i + 1], 0])); }
      else if (t === 12) c.send(Buffer.from([0xD0, 0]));
      else if (t === 3) { const l = b.readUInt16BE(i), topic = b.subarray(i + 2, i + 2 + l).toString(); seen.push({ topic, text: b.subarray(i + 2 + l).toString() }); for (const [o, s] of subs) if (s === topic && o.readyState === 1) o.send(b); }
    }).on('close', () => subs.delete(c)));
    w.on('listening', () => done({ port: w.address().port, seen, close: () => { for (const c of w.clients) c.terminate(); w.close(); } }));
  });
}
/** Runs in the page before anything else: the public relays become this one. */
export const divert = port => { const W = window.WebSocket; window.WebSocket = class extends W { constructor(u, p) { super(/broker\.(emqx|hivemq)/.test(u) ? `ws://127.0.0.1:${port}/mqtt` : u, p); } }; };
