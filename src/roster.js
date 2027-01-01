// The Crew panel: every pawn's record, friends and favourites, and a medal on the chest of each royal's favourite.
import * as THREE from 'three'; import { CREW } from './cast.js?v=3'; import { CALL } from './banter.js?v=2'; import { RIVALS } from './rivals.js?v=1';
const F = 'abcdefgh', $ = i => document.getElementById(i), el = (t, x, c) => { const e = document.createElement(t); if (c) e.className = c; if (x !== undefined) e.append(x); return e; };
let geo; const mat = (c, m = .9) => new THREE.MeshStandardMaterial({ color: c, metalness: m, roughness: .28, emissive: c, emissiveIntensity: m ? .25 : .1 }), GOLD = mat(0xffc84a), RIB = { k: mat(0xc01f2c, 0), q: mat(0x8a2fc0, 0) };
/** A gold medal on a ribbon: red from the king, purple from the queen. */
function medal(r) { geo ||= { disc: new THREE.CylinderGeometry(.05, .05, .018, 20).rotateX(Math.PI / 2), rib: new THREE.BoxGeometry(.05, .085, .012) }; const g = new THREE.Group(), d = new THREE.Mesh(geo.disc, GOLD), b = new THREE.Mesh(geo.rib, RIB[r]); b.position.y = .075; g.add(b, d); g.position.set(.1, .33, .215); g.rotation.x = -.06; return g; }
export class Roster {
  constructor(game) { this.g = game; this.c = null; $('crewb').onclick = () => this.show($('crew').hidden); }
  show(on) { $('crew').hidden = !on; $('crewb').setAttribute('aria-expanded', on); if (on) this.draw(); }
  /** Call whenever the record or the pieces have changed. */
  draw() {
    const g = this.g, B = g.bonds; B.refresh(); for (const p of g.pieces) { if (p.type !== 'p') continue; const R = B.ring(p.color), f = F[p.who], r = R.known && !p.dead ? R.pet.k === f ? 'k' : R.pet.q === f ? 'q' : null : null; if (p.medal?.r !== r) { p.medal?.m?.removeFromParent(); const m = r && medal(r); if (m) p.j.upper.add(m); p.medal = { r, m }; } }
    if ($('crew').hidden) return; const c = this.c || (g.mode === 'b' ? 'b' : 'w'), R = B.ring(c), box = $('crew'), h = el('h2', c === 'w' ? 'Pirate crew' : 'Navy crew'), sw = el('button', c === 'w' ? 'See the Navy' : 'See the pirates'); sw.onclick = () => { this.c = c === 'w' ? 'b' : 'w'; this.draw(); }; h.append(' ', sw); const ul = el('ul'), alive = new Set(g.pieces.filter(p => !p.dead && p.type === 'p' && p.color === c).map(p => F[p.who])), boss = c === 'w' ? { k: "Calico's favorite", q: "Anne's favorite" } : { k: "The Admiral's favorite", q: "The Queen's favorite" };
    for (const f of R.rank) { const n = R.of(f)[0], li = el('li', undefined, alive.has(f) ? '' : 'gone'), top = el('div'), fr = R.friends[f].map(x => CALL[c + x]), fav = R.pet.k === f ? 'k' : R.pet.q === f ? 'q' : ''; top.append(el('b', CREW[c][F.indexOf(f)].name), el('em', `${n} kill${n === 1 ? '' : 's'}`)); li.append(top); if (fav) li.append(el('span', boss[fav], 'fav ' + fav)); li.append(el('small', fr.length ? `Friends: ${fr.join(', ')}` : 'No friends yet')); const o = c === 'w' ? 'b' : 'w', rv = RIVALS.find(r => r[c] === f); if (rv) li.append(el('small', `Rival: ${CREW[o][F.indexOf(rv[o])].name}`, 'rival')); ul.append(li); }
    box.replaceChildren(h, ul);
  }
}
