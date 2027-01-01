// Dev helper: node tests/fade.mjs <outdir>   board right after three captures, then 15 s and 35 s later
import { chromium } from 'playwright'; import { serve } from '../serve.mjs';
const out = process.argv[2], s = await serve(0), b = await chromium.launch({ channel: 'chrome', args: ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 960, height: 600 } });
await p.goto(`http://127.0.0.1:${s.address().port}/`); await p.waitForFunction(() => window.BB && !document.getElementById('go').disabled, null, { timeout: 40000 });
await p.evaluate(() => { document.querySelector('[name=mode][value="2"]').checked = true; document.getElementById('go').click(); }); await p.waitForFunction(() => BB.started && !BB.busy); await p.selectOption('#kc', 'fast', { force: true });
for (const [from, to] of [['e2', 'e4'], ['d7', 'd5'], ['e4', 'd5'], ['d8', 'd5'], ['b1', 'c3'], ['a7', 'a6'], ['c3', 'd5']]) { await p.evaluate(m => { BB.play(m); }, { from, to }); await p.waitForTimeout(150); await p.waitForFunction(() => !BB.busy && !BB.dir.active); }
for (const [t, w] of [[0, 1200], [15, 13800], [35, 20000]]) { await p.waitForTimeout(w); await p.screenshot({ path: `${out}/fade_${t}.png` }); console.log(t, 'body parts', await p.evaluate(() => BB.gibs.bodies.filter(g => !g.dead).length)); }
await b.close(); s.close(); process.exit(0);
