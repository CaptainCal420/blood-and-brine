// The party has to flow: no limb may jump from one frame to the next when a dance, a prank or a partner changes. node tests/dance.mjs [root]
import { chromium } from 'playwright'; import { pathToFileURL } from 'node:url';
const root = process.argv[2], { serve } = await import(root ? pathToFileURL(root + '/serve.mjs').href : '../serve.mjs'), s = await serve(0), b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 640, height: 400 } }); let bad = 0; const ok = (c, m) => { console.log(c ? '  ok  ' : '  FAIL', m); if (!c) bad++; }, errs = [];
p.on('pageerror', e => errs.push(e.stack.slice(0, 400))); await p.goto(`http://127.0.0.1:${s.address().port}/`, { timeout: 30000 }); await p.waitForFunction(() => window.BB && !document.getElementById('go').disabled, null, { timeout: 30000 });
for (const side of ['w', 'b']) {
  const r = await p.evaluate(async side => {
    document.getElementById('start').hidden = true; await BB.newGame('2'); while (BB.pieces.some(x => x.plain)) await new Promise(r => setTimeout(r, 50)); BB.renderer.setAnimationLoop(null); const { Vector3 } = await import('three'), E = BB.endings, was = E.moved; E.moved = BB.pieces; BB.dir.skipping = true; E.extras ||= []; E.party(side, BB.pieces.find(q => q.key === side + 'k'));
    const men = BB.pieces.filter(q => !q.bast), last = new Map(), v = new Vector3(); let top = 0, where = '', n = 0, jolts = 0; for (let f = 0; f < 60 * 32; f++) { E.fetePose(1 / 60); for (const q of men) { q.root.updateMatrixWorld(true); for (const k of ['head', 'foreR', 'foreL', 'shR', 'shL', 'lower']) { if (!q.j[k]) continue; v.setFromMatrixPosition(q.j[k].matrixWorld); const id = q.key + q.sq + k, o = last.get(id); if (o) { const d = o.distanceTo(v); n++; if (d > .16) jolts++; if (d > top) { top = d; where = `${q.key} ${k} at ${(f / 60).toFixed(1)}s`; } o.copy(v); } else last.set(id, v.clone()); } } }
    E.feteOver(); E.moved = was; BB.dir.skipping = false; return { top, where, n, jolts };
  }, side);
  ok(r.jolts === 0, `${side === 'w' ? 'pirate' : 'Navy'} party: biggest step in one frame ${r.top.toFixed(3)} (${r.where}), ${r.jolts} jolts in ${r.n}`);
}
ok(!errs.length, 'no errors ' + (errs[0] || '')); await b.close(); s.close(); process.exit(bad ? 1 : 0);
