// Battle damage: everybody who kills comes away from it bloodier, and keeps it until the end of the game.
import * as THREE from 'three';
import { materials, Part, inst, cyl } from './models.js?v=6';
const LEVELS = 5, M = [];
/** How far gone somebody is after n kills. A pawn shows it sooner: fewer of them live to tell of it. */
export const levelOf = (n, type) => Math.max(0, Math.min(LEVELS, Math.round(type === 'p' ? n * 1.25 : n)));
const NOISE = `float wh(vec3 p){return fract(sin(dot(p,vec3(12.99,78.23,37.72)))*43758.55);}
float wn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(wh(i),wh(i+vec3(1,0,0)),f.x),mix(wh(i+vec3(0,1,0)),wh(i+vec3(1,1,0)),f.x),f.y),mix(mix(wh(i+vec3(0,0,1)),wh(i+vec3(1,0,1)),f.x),mix(wh(i+vec3(0,1,1)),wh(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
/** The shared materials again, soaked. torn: cloth that hangs, which frays from the hem up. */
function soaked(k, l, torn) {
  const id = k + (torn ? 't' : ''), S = M[l] ||= {}; if (S[id]) return S[id]; const src = materials()[k], m = src.clone(), before = src.onBeforeCompile, key = src.customProgramCacheKey?.() || k, a = l / LEVELS;
  m.onBeforeCompile = (s, r) => {
    before?.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vWear; varying vec3 vOff;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWear = position; vOff = vec3( fract( modelMatrix[3].x * .5 + .5 ) * 3. );');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWear; varying vec3 vOff;\n${NOISE}`)
      .replace('#include <color_fragment>', `#include <color_fragment>
        vec3 wq = vWear; float wb = wn( wq * 7. ) * .6 + wn( wq * 19. ) * .28 + wn( wq * 47. ) * .12, wet = smoothstep( ${(.8 - a * .3).toFixed(3)}, ${(.84 - a * .28).toFixed(3)}, wb ), dots = smoothstep( .86, .9, wn( wq * 42. + 9. ) ) * ${a.toFixed(2)};
        ${torn ? `float hem = smoothstep( -.22, -.72, wq.y ), rag = wn( vec3( wq.x * 15., wq.y * 4., wq.z * 15. ) ); if ( hem > .01 && rag < hem * ${(a * .6).toFixed(3)} ) discard;` : ''}
        diffuseColor.rgb *= 1. - ${(a * .24).toFixed(3)} * wn( wq * 4. + 3. ); diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .2, .006, .008 ), max( wet, dots ) * .9 );`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, .24, wet );');
  };
  m.customProgramCacheKey = () => `${key}|wear${l}${torn ? 't' : ''}`; m.userData.wear = id; return S[id] = m;
}
let WRAP; /** A bandage round the head, and one for the arm. */
const wraps = () => WRAP ||= (() => {
  const h = new Part(), a = new Part(), c = 0xd9cfb8; for (const [y, t] of [[.0, .1], [.035, -.07], [.068, .05]]) h.add(cyl(.2, .205, .05, 26), c, 'm', [0, y - .05, -.01], [t, 0, t * .6], [1, 1, 1.07]); h.add(cyl(.05, .05, .012, 14), 0x6a060a, 'm', [.1, -.02, .18], [Math.PI / 2, 0, -.5]);
  for (const y of [-.1, -.145, -.19]) a.add(cyl(.088, .085, .05, 18), c, 'm', [0, y, 0], [.1, 0, .12 - y]); a.add(cyl(.034, .034, .012, 12), 0x6a060a, 'm', [.0, -.145, .085], [Math.PI / 2, 0, 0]); return { h: h.tpl(), a: a.tpl() };
})();
const PARTS = ['lower', 'upper', 'head', 'armR', 'armL', 'foreR', 'foreL', 'thR', 'thL', 'shR', 'shL', 'hat', 'wR', 'wL'];
/** Make piece P look as though it has killed n times. Safe to call again with any n, up or down. */
export function wear(P, n) {
  const l = levelOf(n, P.type), B = materials(); if (P.worn === l && !P.rewear) return false; P.worn = l; P.rewear = false;
  for (const j of PARTS) { const g = P.j[j]; if (!g) continue; for (const o of g.children) { if (!o.isMesh) continue; if (o.material.userData.chestBlade) continue; const now = o.userData.cloth ||= ['m', 'k', 'b'].find(k => o.material === B[k]) || '-'; if (now === '-') continue; o.material = l && j !== 'hat' ? soaked(now, l, j === 'lower' && now === 'm') : B[now]; } }
  const J = P.j, H = J.hat; if (!P.gone.has('hat')) H.rotation.set(l >= 2 ? -.06 - l * .02 : 0, 0, l >= 2 ? (P.who % 2 ? 1 : -1) * (.05 + l * .03) : 0); // hats are how a piece is known from above, so they only slip
  const bare = P.type === 'p' && l >= 4; if (bare !== !!P.bandage) { if (bare) { const b = P.bandage = [inst(wraps().h), inst(wraps().a)]; b[0].position.set(0, .35, 0); b[0].rotation.z = P.who % 2 ? .42 : -.42; J.head.add(b[0]); J.armL.add(b[1]); } else { for (const b of P.bandage) b.removeFromParent(); P.bandage = null; } }
  return true;
}
/** Everybody on deck, from the record of this game. live: career's tally. */
export function wearAll(pieces, live) { for (const p of pieces) if (!p.dead) wear(p, live[p.color]?.[p.born]?.[0] || 0); }
