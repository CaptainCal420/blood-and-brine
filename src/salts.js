// Old salts: what both crews have to say as the sky turns, and the lightning that gets them talking.
import * as THREE from 'three';
import { V3, rand, clamp, WATER_Y } from './util.js';
/** [who, line, who answers, answer]. a-h are the pawns, k the pirate king, r the pirate gun-tower. Said once the storm has got that far. */
export const STORM = {
  rising: [ // the wind gets up
    ['wa', "My knees are aching. That's a big one coming.", 'wh', "Your knees said that yesterday, Fenwick."], ['wa', "Smell that? That's lightning, that is. Smells like Tuesday."],
    ['wk', "Wind's turnin', lads. Good. I fight better wet."], ['we', "Not the rain. I just did my hair.", 'wg', "I'll do your hair in a minute!"], ['wf', "Is the sky supposed to be that colour?", 'wb', "Sky angry. Gibbens not angry. Pip is fine."],
    ['bd', "Weather from the west. Nobody gave it permission.", 'bc', "Could you ask it to stop, Sergeant?"], ['bb', "I rounded the Horn in worse than this. In a bathtub."], ['be', "Ooh! Chapter nine! Storms! I've read about these!", 'bd', "Then reef that sail, lad, and read later."],
    ['ba', "One does not get rained on. One has people for that.", 'bh', "You're the people now, Percy."], ['bf', "The wind, it howls. The sea, it growls. I have lost my hat."] ],
  rain: [ // and now it is raining
    ['wh', "We sailed through worse off Tortuga. Backwards.", 'wa', "And on fire!"], ['wg', "Is that all you've got, sky? Is that all you've got?", 'wc', "Don't shout at it, Owen. It likes that."], ['wd', "The rain is cold. Like everyone I know."],
    ['wb', "Gibbens had a bath now. Gibbens good until summer."], ['wk', "Rum in one hand, sword in the other, and let it blow!"], ['wr', "Keep the powder dry, or I'm just a very angry shed."],
    ['bb', "Lean into it, boys. Let the sea do the walking.", 'bc', "The sea is walking on me, sir!"], ['bg', "The glue is running. I mean, my moustache is fine.", 'bd', "Chin down, Private. Nobody saw."], ['bh', "You call this rain? In Boston, this is a picnic."],
    ['bd', "Wet boots are no excuse. Hold that line!", 'be', "Holding, Sergeant! It's very slippery, Sergeant!"] ],
  full: [ // the worst of it, late on, with not many left
    ['wa', "Forty years at sea, and I've only seen a sky like that once. We lost.", 'wf', "Did you have to tell us that part?"], ['wk', "This is it, ye dogs! Storm at our backs, and no way home but through 'em!"], ['wg', "Thunder's just the sea cheering for me!"],
    ['wc', "Gerald loves a storm. He's made of metal.", 'we', "Mary, hold him lower. Much lower."], ['wh', "One hand for the ship, one hand for the killing!"], ['wd', "The sea is hungry tonight. I can hear it chewing."],
    ['bb', "I have seen ships go down in less. Chins up. Die tidy.", 'ba', "I should rather not die at all, thank you."], ['bd', "Lash yourselves down! The Navy does not blow away!"], ['bc', "I'm not frightened anymore. Is that bad? I think that's bad."],
    ['bf', "If I drown, tell them it rhymed.", 'bh', "You got it, pal."] ],
  bolt: [ // straight after a close one
    ['wf', "Mother!"], ['wg', "Missed me! Try again!"], ['wa', "That one had my name on it. Spelled wrong."], ['wb', "Sky make big noise. Gibbens make bigger one."], ['wd', "Beautiful."], ['wk', "Ha! Even the heavens can't shoot straight!"],
    ['bc', "I've been hit! No. No, I'm just wet."], ['be', "Again! Again!"], ['bd', "Two miles off. Stop flinching."], ['bb', "In my day, thunder had manners."], ['bh', "Hey! Franklin's gonna love this one."], ['bg', "Good heavens! I mean, a manly grunt."] ]
};
const STAGE = [['full', .78], ['rain', .55], ['rising', .32]];
export const stormClips = () => Object.keys(STORM).flatMap(k => STORM[k].flatMap(([a, x, b, y], i) => [{ id: `storm_${k}${i + 1}a`, who: a, text: x }, ...(y ? [{ id: `storm_${k}${i + 1}b`, who: b, text: y }] : [])]));
export class Salts {
  constructor(game) {
    this.g = game; this.was = ''; this.used = new Set(); this.wait = 0; this.gap = 9; this.t = 9; this.v = V3();
    const u = this.u = { k: { value: 0 } }; this.mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, vertexShader: 'attribute float e,s;varying float vE,vS;void main(){vE=e;vS=s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float vE,vS;uniform float k;void main(){float c=1.-abs(vE),g=pow(c,3.);gl_FragColor=vec4((vec3(.35,.5,1.)*g*1.1+vec3(2.2,2.4,2.8)*smoothstep(.72,.95,c))*k*vS,1.);}' });
    this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), this.mat); this.mesh.frustumCulled = false; this.mesh.visible = false; this.mesh.renderOrder = 3; game.scene.add(this.mesh);
  }
  reset() { this.was = ''; this.used.clear(); this.wait = 0; this.t = 9; this.mesh.visible = false; }
  /** A fork of lightning comes down on the sea behind the ship. */
  strike() {
    const C = this.g.camera, f = C.getWorldDirection(V3()).setY(0).normalize(), r = V3(-f.z, 0, f.x), far = rand(17, 34), side = (Math.random() < .5 ? -1 : 1) * rand(4, far * .62), foot = V3().addScaledVector(f, far).addScaledVector(r, side).setY(WATER_Y), top = foot.clone().addScaledVector(r, rand(-7, 7)).addScaledVector(f, rand(0, 8)).setY(34), P = [], E = [], S = [], I = [];
    const limb = (a, b, w, s, deep) => { const n = Math.max(5, Math.round(a.distanceTo(b) / 1.3)), L = []; for (let i = 0; i <= n; i++) { const k = i / n, q = a.clone().lerp(b, k); if (i && i < n) q.addScaledVector(r, rand(-.75, .75)).add(V3(0, rand(-.3, .3), 0)); L.push(q); } const o = P.length / 3; L.forEach((q, i) => { const d = (L[i + 1] || q).clone().sub(L[i - 1] || q), c = d.cross(C.position.clone().sub(q)).normalize().multiplyScalar(w * (deep ? 1 - .7 * i / n : 1)); for (const e of [-1, 1]) { P.push(q.x + c.x * e, q.y + c.y * e, q.z + c.z * e); E.push(e); S.push(s * (deep ? 1 - i / n : 1)); } if (i) I.push(o + i * 2 - 2, o + i * 2 - 1, o + i * 2, o + i * 2, o + i * 2 - 1, o + i * 2 + 1); });
      if (deep < 2) for (let i = 3; i < n - 2; i += 3 + Math.floor(rand(4))) { const q = L[i]; limb(q, q.clone().addScaledVector(r, rand(-5, 5)).add(V3(0, -rand(2, 6), 0)), w * .6, s * .55, deep + 1); } };
    limb(top, foot, .34, 1, 0); const G = this.mesh.geometry; G.dispose(); const N = this.mesh.geometry = new THREE.BufferGeometry(); N.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); N.setAttribute('e', new THREE.Float32BufferAttribute(E, 1)); N.setAttribute('s', new THREE.Float32BufferAttribute(S, 1)); N.setIndex(I); this.life = .62; this.mesh.visible = true; this.bolts = (this.bolts || 0) + 1; this.g.vfx.splash?.(foot, 1.1, 0); return foot;
  }
  /** Somebody says something about it. Never the same thing twice in a game. */
  talk(stage) {
    const g = this.g, L = g.pieces.filter(p => !p.dead && !p.busy && p.root.visible), who = id => id && L.find(p => p.color === id[0] && ('kr'.includes(id[1]) && id.length === 2 && id !== 'bk' ? p.type === id[1] : p.type === 'p' && p.who === 'abcdefgh'.indexOf(id[1]))), B = g.bonds; if (g.quips.talk === 'off' || B.waiting || !g.quips.el.hidden) return null;
    const pool = STORM[stage].map((l, i) => [l, i]).filter(([l, i]) => !this.used.has(stage + i) && who(l[0])), full = pool.filter(([l]) => l[2] && who(l[2])), from = full.length && Math.random() < .65 ? full : pool; if (!from.length) return null; const [[a, x, b, y], i] = from[Math.floor(Math.random() * from.length)], A = who(a), R = who(b); this.used.add(stage + i); B.pieces = L; B.say(A, `storm_${stage}${i + 1}a`, x, R ? { to: R } : {}); if (R) B.say(R, `storm_${stage}${i + 1}b`, y, { to: A, after: A }); this.said = (this.said || 0) + 1; return [a, x];
  }
  tick(dt) {
    const g = this.g, x = g.weather?.power || 0; g.world.stormy = x; if (this.mesh.visible) { this.life -= dt; const k = clamp(this.life / .62); this.u.k.value = k * k * (.75 + .25 * Math.sin(k * 9)); if (k <= 0) this.mesh.visible = false; }
    if (!g.started || g.over || g.dir.active || g.endings.on || g.world.isPlain || g.hushed) return; const s = STAGE.find(q => x >= q[1])?.[0] || '';
    if (this.wait > 0 && (this.wait -= dt) <= 0 && Math.random() < .6) { if (this.talk('bolt')) this.t = Math.max(this.t, 7); }
    if (!s) return; if (s !== this.was) { this.was = s; this.t = Math.min(this.t, 1.5); } if ((this.t -= dt) > 0) return; this.t = this.talk(s) ? rand(13, 24) / (s === 'full' ? 1.35 : 1) : 4;
  }
}
