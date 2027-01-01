// Half the crew, and most of the Navy, are in love with Bloody Anne. One person is not taking it well. Clips: quips/s_<id>.mp3
import * as THREE from 'three';
import { rand } from './util.js';
/** [who, line, who answers, answer]. a-h are pawns, k the captain, r the gun-tower, q a queen. */
export const SMITTEN = [
  ['be', "Is it wrong that I waved at her? I waved at her.", 'bq', "Eyes front, Dudley. I have buried better men for less."], ['bf', "Her hair is fire, her eyes are sea. I do hope she stabs me personally.", 'bq', "Burn it. I married a poet once. He is under the roses."],
  ['bc', "She looked at me! I think she looked at me. I'm going to be sick.", 'bd', "Breathe, lad. We have all been there."], ['bd', "She is the enemy. A magnificent, radiant enemy. Carry on."],
  ['ba', "Do you suppose she likes money? I have heaps of money.", 'wq', "Bring it over here, darling, and we'll see."], ['bb', "If I were sixty years younger, I'd surrender immediately."],
  ['bg', "What a woman! I mean, phwoar. As a man, I say phwoar."], ['bh', "Crossed a whole ocean for this war. Saw her. Worth it."],
  ['wa', "She smiled at me once. In March. I've not washed this eye since."], ['wb', "Gibbens pick flower for Anne. Flower was a crab.", 'wq', "It's the nicest crab I've ever had, Gibbens."],
  ['wc', "I don't want to marry her. I want to be her."], ['wd', "I wrote Anne a love letter. In blood. Mostly mine.", 'wq', "Lovely handwriting, Hands."],
  ['we', "She'll fall for me in the end. They all do.", 'wq', "Keep dreaming, pretty boy."], ['wf', "I tried to say hello to Anne. I said helmet."],
  ['wg', "Who's looking at Anne? Nobody looks at Anne! Except me!"], ['wh', "I'd give her my last two teeth.", 'wq', "Keep them, Tom. They suit you."],
  ['wk', "Stop makin' eyes at the enemy, Anne. They keep surrenderin'.", 'wq', "I can't help it, Captain. It's just my face."], ['wr', "I fired a heart-shaped hole in a fort for her once. She said it was lopsided."]
];
/** What a marine says on finding out who has come to kill him. */
export const WILLING = {
  ba: ["Me? She chose me? Tell Father I died popular!", "Do go ahead, madam. I was only going to inherit a bank."], bb: ["At my age? Best day I've had in forty years!", "Mind the wig, my dear. Otherwise, carry on."],
  bc: ["She knows I exist!", "I'm not even frightened! Hello, Anne!"], bd: ["Permission to die happy, ma'am.", "An honour, ma'am. Make it a clean one."],
  be: ["It's my turn! It's my turn! Hello, Miss Anne!", "Best day ever!"], bf: ["At last! My poem has an ending!", "Take your time. I'm still rhyming."],
  bg: ["I love your boots! Where did you get them?", "I've always wanted to meet you!"], bh: ["Ma'am, dump me in any harbor you like.", "Worth the boat ride!"]
};
/** Afterwards: Anne, whoever was hoping to be next, and the Queen. */
export const AFTER = {
  wq: ["Another happy customer.", "Aw. He was sweet.", "Somebody write to his mother. Tell her he was smiling.", "They do make it easy."],
  next: [['be', "No fair! I wanted to be next!"], ['bf', "Some fellows get all the luck."], ['bh', "What's he got that I haven't? Apart from the hole."], ['ba', "I was ahead of him in the queue!"]],
  bq: ["He was smiling. Forty years I have waited for a man to smile at me like that.", "Dying happily is treason. Nobody in my family has ever managed it.", "Nobody has ever thanked me for stabbing them. Not one.", "The next man who blushes at that woman walks home."]
};
/** The Queen has just killed somebody herself. */
export const ENVY = [["There. Did anybody swoon? No. Of course not.", "Bless her. She's trying."], ["I was killing pirates before you had teeth, girl.", "Very scary, Your Majesty. Mind your hem."], ["That is how a lady does it. Then she has a drink.", "Is it? I've never met one."]];
/** [who starts, line, line, line]: they take it in turns. */
export const BANTER = [
  ['wq', "Your boys keep waving at me, Majesty.", "They are swatting flies."], ['bq', "One does not wear red before noon.", "One does when it's stolen."],
  ['wq', "How do you move in that dress?", "I do not move. I have people to be tired for me.", "Then let me bring you something sharp."], ['bq', "My portrait hangs in every house in England.", "And mine hangs in every barracks, darling. Yours."],
  ['wq', "I like your crown. Does it come in my size?", "It comes with forty years of misery. So, yes. Do take it."], ['bq', "In my youth, this face launched a thousand ships.", "And I sank them, sweetheart."],
  ['wq', "Your sergeant winked at me.", "The sergeant has something in his eye. He will shortly have my thumb in it.", "Yes. Me."], ['bq', "They are not in love with her. They have scurvy.", "Then it's catching. Your Admiral's got it too."],
  ['wq', "No hard feelings, Majesty?", "Only hard ones, dear. I have a cabinet for them."], ['bq', "Who does your hair? The wind?", "The wind, the sea, and three of your lieutenants."],
  ['wq', "Jealous looks good on you.", "Everyone who ever said otherwise is dead, dear."], ['bq', "I have a navy, an empire, and forty palaces.", "And not one of them writes you poetry."],
  ['bq', "What has she got that I have not?", "Your fleet, by teatime."], ['wq', "We could have been friends, you and me.", "I do not make friends. I outlive them."]
];
const other = q => q === 'wq' ? 'bq' : 'wq';
export const heartClips = () => [...SMITTEN.flatMap(([a, x, b, y], i) => [{ id: `heart_${i + 1}a`, who: a, text: x }, ...(y ? [{ id: `heart_${i + 1}b`, who: b, text: y }] : [])]), ...Object.keys(WILLING).flatMap(k => WILLING[k].map((text, i) => ({ id: `will_${k}${i + 1}`, who: k, text }))), ...AFTER.wq.map((text, i) => ({ id: `had_wq${i + 1}`, who: 'wq', text })), ...AFTER.bq.map((text, i) => ({ id: `had_bq${i + 1}`, who: 'bq', text })), ...AFTER.next.map(([who, text]) => ({ id: `had_${who}`, who, text })),
  ...ENVY.flatMap(([x, y], i) => [{ id: `envy_${i + 1}a`, who: 'bq', text: x }, { id: `envy_${i + 1}b`, who: 'wq', text: y }]), ...BANTER.flatMap(([q, ...L], i) => L.map((text, k) => ({ id: `duel_${i + 1}${'abc'[k]}`, who: k % 2 ? other(q) : q, text })))];
let HEART; const heart = () => HEART ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), f = g.createRadialGradient(46, 40, 6, 64, 64, 66); f.addColorStop(0, '#ffd0d8'); f.addColorStop(.35, '#ff3d5c'); f.addColorStop(1, '#8e0620'); g.beginPath(); g.moveTo(64, 112); g.bezierCurveTo(4, 70, 10, 14, 42, 16); g.bezierCurveTo(58, 17, 64, 32, 64, 38); g.bezierCurveTo(64, 32, 70, 17, 86, 16); g.bezierCurveTo(118, 14, 124, 70, 64, 112); g.fillStyle = f; g.fill(); g.lineWidth = 5; g.strokeStyle = '#3a0410'; g.stroke(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
export class Hearts {
  constructor(g) { this.g = g; this.fly = []; this.reset(); }
  reset() { for (const h of this.fly || []) { h.s.removeFromParent(); h.s.material.dispose(); } this.fly = []; this.t = rand(16, 26); this.b = rand(20, 34); this.used = new Set(); this.said = 0; this.duels = 0; }
  who(id) { return id && this.g.pieces.find(p => !p.dead && p.root.visible && p.color === id[0] && ('krq'.includes(id[1]) ? p.type === id[1] : p.type === 'p' && p.who === 'abcdefgh'.indexOf(id[1]))); }
  /** Something from a list that has not been used this game. */
  fresh(tag, L, ok = () => true) { const all = L.map((l, i) => i).filter(i => ok(L[i])), left = all.filter(i => !this.used.has(tag + i)), from = left.length ? left : tag === 'had' ? all : []; if (!from.length) return -1; const i = from[Math.floor(Math.random() * from.length)]; this.used.add(tag + i); return i; }
  get quiet() { const g = this.g; return g.quips.talk !== 'off'; }
  love(P, n = 3) { if (!P || this.g.world.isPlain || this.g.dir.active && !P.busy) return; for (let i = 0; i < n; i++) { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: heart(), transparent: true, depthWrite: false })); s.scale.setScalar(.001); s.renderOrder = 7; this.g.scene.add(s); this.fly.push({ s, P, t: -i * .32, x: rand(-.16, .16), k: rand(.8, 1.2) }); } }
  /** Anne has come for somebody, and he could not be happier. */
  doomed(A, V) { if (A.key !== 'wq' || V.key !== 'bp' || !this.quiet || Math.random() > .8) return null; const k = 'b' + 'abcdefgh'[V.who], n = this.turn = (this.turn ?? Math.floor(rand(2))) + 1, i = n % 2, l = { id: `will_${k}${i + 1}`, text: WILLING[k][i] }; if (this.g.audio.ctx) this.g.audio._quip(l.id); this.love(V, 5); this.will = l; return l; }
  /** And then everyone else has an opinion. */
  after(A, V) {
    const B = this.g.bonds, Q = this.who('bq'), W = this.who('wq'); if (!this.quiet || B.queue.some(l => /grief|mate/.test(l.id))) return;
    if (A.key === 'bq' && W && Math.random() < .75) { const i = this.fresh('envy', ENVY); if (i < 0) return; B.queue = []; B.say(A, `envy_${i + 1}a`, ENVY[i][0], { to: W }); B.say(W, `envy_${i + 1}b`, ENVY[i][1], { to: A, after: A }); this.said++; return; }
    if (A.key !== 'wq' || V.color !== 'b' || Math.random() > .8) return; B.queue = []; const i = this.fresh('had', AFTER.wq), n = AFTER.next.map(([w, t]) => [this.who(w), w, t]).filter(x => x[0]), pick = n[Math.floor(Math.random() * n.length)]; this.said++;
    if (pick && Math.random() < .5) { B.say(pick[0], `had_${pick[1]}`, pick[2], { to: A }); B.looks.set(pick[0], { at: A, t: 0, secs: 4 }); this.love(pick[0], 2); } else B.say(A, `had_wq${i + 1}`, AFTER.wq[i]); if (Q) { const k = this.fresh('had', AFTER.bq); B.say(Q, `had_bq${k + 1}`, AFTER.bq[k], { to: A, after: A }); }
  }
  smitten() { const B = this.g.bonds, W = this.who('wq'); if (!W) return null; const i = this.fresh('heart', SMITTEN, l => this.who(l[0])); if (i < 0) return null; const [a, x, b, y] = SMITTEN[i], A = this.who(a), R = this.who(b); B.pieces = this.g.pieces; B.say(A, `heart_${i + 1}a`, x, { to: W }); if (R) B.say(R, `heart_${i + 1}b`, y, { to: A, after: A }); if (a !== 'bd') this.love(A); this.said++; return a; }
  /** The two of them, across the whole length of the deck. */
  duel() { const B = this.g.bonds, W = this.who('wq'), Q = this.who('bq'); if (!W || !Q) return null; const i = this.fresh('duel', BANTER); if (i < 0) return null; const [q, ...L] = BANTER[i]; B.pieces = this.g.pieces; L.forEach((t, k) => { const P = (q === 'wq') === !(k % 2) ? W : Q; B.say(P, `duel_${i + 1}${'abc'[k]}`, t, { to: P === W ? Q : W }); }); this.duels++; return i; }
  tick(dt) {
    const g = this.g; for (const h of this.fly) { h.t += dt; if (h.t < 0) continue; const k = h.t / 1.9; if (k >= 1 || h.P.gone.has('head')) { h.s.removeFromParent(); h.s.material.dispose(); h.gone = true; continue; } const q = h.P.world('head'); h.s.position.set(q.x + h.x + Math.sin(h.t * 4 + h.x * 20) * .07, q.y + .34 + k * .75, q.z); h.s.scale.setScalar(.17 * h.k * Math.min(1, k * 6)); h.s.material.opacity = Math.min(1, (1 - k) * 2.2); } if (this.fly.some(h => h.gone)) this.fly = this.fly.filter(h => !h.gone);
    if (!g.started || g.over || g.dir.active || g.endings.on || g.hushed || !this.quiet || g.bonds.waiting || !g.quips.el.hidden || g.drama?.k) return; const n = g.chess.history().length;
    if (n >= 12 && (this.b -= dt) <= 0) { this.b = this.duel() === null ? 15 : rand(42, 70); this.t = Math.max(this.t, 14); return; } if (n >= 4 && (this.t -= dt) <= 0) this.t = this.smitten() === null ? 15 : rand(30, 52);
  }
}
