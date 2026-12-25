/* =========================================================
   LE ARMI FATTE IN CASA — nel fanciullo le armi del museo cambiano
   pelle: latta di scatole di biscotti, matite mangiucchiate, bachelite
   di vecchi bottoni; e addosso elastici, nastro, bottoni, spille.
   Sono gli stessi modelli (e le stesse mani): si scambiano i materiali
   entrando, si rimettono i loro uscendo.
   ========================================================= */
import * as T from 'three';
import { materia } from './casa.js?v=2';

export const NOMI_CASA = { pistola: 'la molletta', fucile: 'doppia matita', katana: 'la lametta', revolver: 'il ditale a sei', piccone: 'la forchetta', mitra: 'la cucitrice', carabina: 'l\'ago lungo', mazza: 'il batticarne', lanciagranate: 'lancia-bottoni', balestra: 'l\'elastico', lanciafiamme: 'il fiammifero', occhio: 'l\'occhio' };
const TINTE = { pistola: [0xa8261c, 0xe0cfa0], fucile: [0x1f5a58, 0xdcc894], revolver: [0xc08a1e, 0x6a1a14], mitra: [0x9a2a20, 0xd8c8a0], carabina: [0x2a4a6a, 0xd8caa0], lanciagranate: [0x4a6a34, 0xe0c890], balestra: [0x7a2a4a, 0xd8c090], lanciafiamme: [0xb0381a, 0xf0d070], occhio: [0x5a1a1a, 0xc8b088], piccone: [0x8a8e90, 0x5a5c60], mazza: [0x9a6a34, 0x5a2a18], katana: [0x9aa0a4, 0x5a5c60] };

export function creaPelle() {
  let fatta = false; const mia = new WeakMap(), addobbi = [];
  const legno = materia('matita', 0xd8a01c, { b: 0x8a1c14, v: [1, 1], scala: 9 }), righello = materia('matita', 0xb8925a, { b: 0x5a2a14, v: [1, 1], scala: 9 }), bach = materia('plastica', 0x1c1210, { scala: 9 }), allu = materia('metallo', 0x9ca0a2, { v: [0, .35], scala: 9 }), ottone = materia('metallo', 0xa87c2c, { v: [0, .5], scala: 9 }), rosso = materia('plastica', 0x9a1c12, { scala: 9 }), nastro = materia('carta', 0xc8b486, { scala: 9 }), gomma = materia('plastica', 0xb06a3a, { scala: 9 }), filo = materia('stoffa', 0x8a1a18, { scala: 14 });
  const latte = {}, latta = n => latte[n] ||= materia('latta', (TINTE[n] || TINTE.pistola)[0], { b: (TINTE[n] || TINTE.pistola)[1], scala: 11 });
  const mano = o => { for (; o; o = o.parent) if (o.name === 'impugnatura in prima persona') return true; return false; };
  /* di che cosa e' fatto, in casa, quel pezzo */
  function scegli(m, nome, o) {
    if (!m || !m.isMeshStandardMaterial || m.transparent || m.emissiveIntensity > 1 && m.emissive.r > .3) return null; const c = m.color, l = c.r * .3 + c.g * .6 + c.b * .1;
    if (m.metalness > .5) { if (nome === 'katana' || nome === 'piccone') return allu; if (c.r > c.b * 1.5 && l > .12) return ottone; o.geometry.boundingBox || o.geometry.computeBoundingBox(); const s = o.geometry.boundingBox.getSize(new T.Vector3()), g = s.x * s.y * s.z; return g > 6e-5 ? latta(nome) : l > .15 ? ottone : allu; }
    if (m.map || c.r > c.b * 1.25 && l < .4) return nome === 'carabina' || nome === 'mazza' || nome === 'piccone' ? righello : legno; return l < .05 ? bach : null;
  }
  /* bottoni, elastici, nastro: si appoggiano dove l'arma e' davvero (un raggio di lato) */
  function addobba(m, nome) {
    m.updateWorldMatrix(true, true); const inv = m.matrixWorld.clone().invert(), corpi = [], b = new T.Box3(), v = new T.Vector3(); m.traverse(o => { if (o.isMesh && !mano(o) && o.visible && o.raycast.length) { corpi.push(o); o.geometry.boundingBox || o.geometry.computeBoundingBox(); b.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld).applyMatrix4(inv)); } }); if (!corpi.length || b.max.z - b.min.z < .12) return;
    const g = new T.Group(); g.name = 'addobbi'; const ray = new T.Raycaster(), Q = m.matrixWorld, L = b.max.z - b.min.z, posa = (y, z, lato) => { ray.set(v.set(lato * .3, y, z).applyMatrix4(Q).clone(), new T.Vector3(-lato, 0, 0).transformDirection(Q)); const h = ray.intersectObjects(corpi, false)[0]; return h ? inv.clone() && h.point.applyMatrix4(inv) : null; };
    const metti = (ge, ma, x, y, z, rx = 0, ry = 0, rz = 0) => { const o = new T.Mesh(ge, ma); o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.renderOrder = 10; o.raycast = () => { }; g.add(o); return o; };
    const bot = new T.LatheGeometry([[0, .0016], [.0085, .0016], [.0095, .0034], [.0125, .0034], [.0135, .002], [.0135, 0]].map(p => new T.Vector2(...p)), 26), foro = new T.CylinderGeometry(.0013, .0013, .001, 8);
    for (const [y, k, lato, ma] of [[.022, .16, 1, rosso], [.024, .16, -1, ottone], [.020, .30, -1, rosso]]) { const z = b.max.z - L * k - .05, p = posa(y, z, lato); if (!p) continue; const o = metti(bot, ma, p.x, y, z, 0, 0, -lato * Math.PI / 2); for (const [a, c] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) { const f = new T.Mesh(foro, bach); f.position.set(a * .003, .0018, c * .003); f.renderOrder = 10; f.raycast = () => { }; o.add(f); } }
    // l'elastico, girato due volte intorno alla canna; il nastro di carta
    for (const [k, r0, che] of [[.62, .0022, gomma], [.645, .0020, gomma], [.80, 0, nastro], [.50, .0016, filo], [.51, .0016, filo], [.52, .0016, filo]]) { const z = b.max.z - L * k, D = posa(.030, z, 1), S = posa(.030, z, -1); if (!D || !S) continue; const rx = Math.min(.045, (D.x - S.x) / 2 + .001), cx = (D.x + S.x) / 2; if (rx < .006) continue; ray.set(v.set(cx, .3, z).applyMatrix4(Q).clone(), new T.Vector3(0, -1, 0).transformDirection(Q)); const su = ray.intersectObjects(corpi, false)[0]; ray.set(v.set(cx, -.3, z).applyMatrix4(Q).clone(), new T.Vector3(0, 1, 0).transformDirection(Q)); const gi = ray.intersectObjects(corpi, false)[0]; if (!su || !gi) continue; const y1 = su.point.applyMatrix4(inv).y, y0 = gi.point.applyMatrix4(inv).y, ry = Math.min(.05, (y1 - y0) / 2 + .001); const o = che === nastro ? metti(new T.CylinderGeometry(1.03, 1.03, .024, 26, 1, true), che, cx, (y1 + y0) / 2, z, Math.PI / 2) : metti(new T.TorusGeometry(1, r0 / rx, 7, 34), che, cx, (y1 + y0) / 2, z, 0, .06 * (k * 37 % 1 - .5)); if (che === nastro) o.scale.set(rx, 1, ry); else o.scale.set(rx, ry, rx); }
    m.add(g); addobbi.push(g);
  }
  return {
    /* lente: il gruppo «lente dell'arma»; si: vesti o spoglia */
    metti(lente, A, si) {
      if (!lente || !A || !A.modelli || si === fatta) return; fatta = si; A.nomi = si ? NOMI_CASA : null;
      for (const nome in A.modelli) { const m = A.modelli[nome]; m.traverse(o => { if (!o.isMesh || mano(o) || Array.isArray(o.material)) return; if (si) { const k = scegli(o.material, nome, o); if (k) { mia.set(o, o.material); o.material = k; } } else if (mia.has(o)) { o.material = mia.get(o); mia.delete(o); } }); if (si && !m.userData.addobbato) { m.userData.addobbato = 1; if (!/katana|piccone|mazza/.test(nome)) try { const v = m.visible; m.visible = true; addobba(m, nome); m.visible = v; } catch (e) { console.warn('addobbi', nome, e); } } }
      for (const g of addobbi) g.visible = si; A.hud && A.arma && A.hud();
    }
  };
}
