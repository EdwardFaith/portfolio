/* =========================================================
   L'IMPACCHETTATORE — le stanze del sito 3D sono fatte di centinaia di pezzi
   (la sala: piu' di 1200), e ogni pezzo e' un ordine a parte per la scheda video:
   il computer passava il tempo a dare ordini. Qui, dopo che la stanza e' in piedi,
   i pezzi fermi con la stessa materia diventano un pezzo solo.

   I pezzi veri restano dove sono (si toccano, si usano, fermano i colpi): non si
   disegnano piu', e basta. E si guardano: se uno si muove, si nasconde o cambia
   colore, il suo pacco si apre subito e lui resta fuori per sempre. Quindi una
   porta che si apre dopo dieci minuti si apre come prima.
   ========================================================= */
import * as T from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// i raggi (il dito, i colpi) vedono anche i pezzi che non si disegnano: stanno sul piano 7
const PIANO = 7, R = T.Raycaster.prototype;
for (const k of ['set', 'setFromCamera']) { const f = R[k]; R[k] = function (...a) { this.layers.enable(PIANO); return f.apply(this, a); }; }

const liscio = T.Material.prototype.onBeforeCompile, chiaveBase = T.Material.prototype.customProgramCacheKey, MAPPE = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'lightMap', 'emissiveMap', 'bumpMap', 'alphaMap', 'envMap', 'displacementMap'];
const patinato = m => m.onBeforeCompile !== liscio && /^patina/.test(m.customProgramCacheKey());
const adatto = o => {
  if (!o.isMesh || o.isSkinnedMesh || o.isInstancedMesh || o.isBatchedMesh || o.userData.pacco || o.userData.solo || o.renderOrder || o.customDepthMaterial || o.customDistanceMaterial || !o.geometry || !o.geometry.attributes.position || o.morphTargetInfluences) return false;
  if (o.onBeforeRender !== T.Object3D.prototype.onBeforeRender || o.layers.mask !== 1 || !o.frustumCulled && o.geometry.attributes.position.count > 20000) return false;
  const m = o.material; if (!m || Array.isArray(m) || m.transparent || m.visible === false || m.isShaderMaterial || m.isRawShaderMaterial || m.displacementMap || m.transmission > 0 || m.wireframe) return false;
  if (!(m.isMeshStandardMaterial || m.isMeshBasicMaterial || m.isMeshLambertMaterial || m.isMeshPhongMaterial)) return false;
  if (m.onBeforeCompile !== liscio && !patinato(m)) return false;
  const p = o.geometry.attributes.position; return p.count <= 30000 && !p.isInterleavedBufferAttribute && p.usage === T.StaticDrawUsage;
};
const n3 = x => x === undefined ? '' : Math.round(x * 1000) / 1000;
/* due materie uguali in tutto tranne il colore fanno lo stesso pacco: il colore passa nei punti */
function firma(m) {
  return [patinato(m) ? m.customProgramCacheKey() : '', m.type, m.side, n3(m.roughness), n3(m.metalness), n3(m.opacity), n3(m.alphaTest), m.flatShading, m.vertexColors, m.toneMapped, m.fog, m.depthWrite, m.depthTest, m.blending, m.polygonOffset, m.polygonOffsetFactor, m.colorWrite, m.emissive ? m.emissive.getHexString() + n3(m.emissiveIntensity) : '', n3(m.envMapIntensity), n3(m.bumpScale), n3(m.lightMapIntensity), n3(m.aoMapIntensity), m.normalScale ? n3(m.normalScale.x) + ',' + n3(m.normalScale.y) : '',
    n3(m.clearcoat), n3(m.clearcoatRoughness), n3(m.sheen), n3(m.iridescence), n3(m.ior), n3(m.specularIntensity), n3(m.reflectivity), n3(m.shininess), ...MAPPE.map(k => m[k] ? m[k].uuid : '')].join('|');
}
const polso = m => (m.color ? m.color.r * 3.1 + m.color.g * 7.7 + m.color.b * 13.3 : 0) + (m.emissive ? (m.emissive.r + m.emissive.g * 2.3 + m.emissive.b * 5.1) * 17 : 0) + (m.emissiveIntensity || 0) * 31 + m.opacity * 101 + (m.roughness || 0) * 211 + (m.visible ? 0 : 1000) + (m.transparent ? 2000 : 0) + (m.map ? m.map.id * 4001 : 0) + (m.emissiveMap ? m.emissiveMap.id * 5003 : 0);
const visibile = (o, su) => { for (; o && o !== su; o = o.parent) if (!o.visible) return false; return true; };

export function creaPacchi() {
  const stanze = new Map(), M = new T.Matrix4(), I = new T.Matrix4();
  function guarda(g) {   // la fotografia di un pezzo: dov'e', com'e'
    const L = []; g.updateMatrixWorld(true); g.traverse(o => { if (adatto(o)) L.push({ o, e: new Float32Array(o.matrixWorld.elements), v: visibile(o, g), g: o.geometry, gv: o.geometry.attributes.position.version, m: o.material, p: polso(o.material), pacco: null, mai: false }); }); return L;
  }
  function cambiato(q, su) {
    const o = q.o; if (o.material !== q.m || o.geometry !== q.g || q.g.attributes.position.version !== q.gv || polso(q.m) !== q.p || visibile(o, su) !== q.v || !o.parent) return true;
    const a = o.matrixWorld.elements, b = q.e; for (let i = 0; i < 15; i++) if (Math.abs(a[i] - b[i]) > 1e-5) return true; return false;
  }
  function apri(S, P) { for (const q of P.L) { q.o.layers.set(0); q.pacco = null; } P.mesh.removeFromParent(); P.mesh.geometry.dispose(); if (P.suo) P.mesh.material.dispose(); S.pacchi.delete(P); }
  function chiudi(S) {
    const G = new Map(); I.copy(S.g.matrixWorld).invert();
    for (const q of S.L) {
      if (q.mai || q.pacco || !q.v) continue; const A = q.g.attributes, m = q.m;
      const k = firma(m) + '#' + Object.keys(A).sort().map(n => n + A[n].itemSize + (A[n].normalized ? 'n' : '') + A[n].array.constructor.name).join() + '#' + q.o.castShadow + q.o.receiveShadow + !!q.g.index; let l = G.get(k); if (!l) G.set(k, l = []); l.push(q);
    }
    for (const l of G.values()) for (let i = 0; i < l.length;) {
      const L = []; let n = 0; while (i < l.length && n + l[i].g.attributes.position.count < 60000) { n += l[i].g.attributes.position.count; L.push(l[i++]); } if (!L.length) { i++; continue; } if (L.length < 2) continue;
      const m0 = L[0].m, tinta = !m0.vertexColors && !!m0.color && L.some(q => q.m !== m0 && !q.m.color.equals(m0.color)), geo = [];
      for (const q of L) {
        const c = q.g.clone(); c.morphAttributes = {}; c.clearGroups(); M.multiplyMatrices(I, q.o.matrixWorld); c.applyMatrix4(M);
        if (q.g.drawRange.count !== Infinity) { q.mai = true; continue; }
        if (M.determinant() < 0) { const x = c.index; if (x) for (let j = 0; j < x.count; j += 3) { const a = x.getX(j); x.setX(j, x.getX(j + 2)); x.setX(j + 2, a); } else { q.mai = true; continue; } }
        if (tinta) { const N = c.attributes.position.count, a = new Float32Array(N * 3), z = q.m.color; for (let j = 0; j < N; j++) { a[j * 3] = z.r; a[j * 3 + 1] = z.g; a[j * 3 + 2] = z.b; } c.setAttribute('color', new T.BufferAttribute(a, 3)); }
        geo.push(c);
      }
      const buoni = L.filter(q => !q.mai); if (buoni.length < 2) continue; let G1; try { G1 = mergeGeometries(geo, false); } catch (e) { G1 = null; } geo.forEach(c => c.dispose()); if (!G1) { buoni.forEach(q => { q.mai = true; }); continue; }
      let mat = m0; if (tinta) { mat = m0.clone(); mat.color.set(0xffffff); mat.vertexColors = true; if (patinato(m0)) { mat.onBeforeCompile = m0.onBeforeCompile; mat.customProgramCacheKey = m0.customProgramCacheKey; } }
      const mesh = new T.Mesh(G1, mat); mesh.castShadow = L[0].o.castShadow; mesh.receiveShadow = L[0].o.receiveShadow; mesh.userData.pacco = true; mesh.raycast = () => { }; mesh.matrixAutoUpdate = false; mesh.name = 'pacco';
      const P = { L: buoni, mesh, suo: tinta }; for (const q of buoni) { q.pacco = P; q.o.layers.set(PIANO); } S.g.add(mesh); mesh.updateMatrixWorld(true); S.pacchi.add(P);
    }
  }
  return {
    stanze,
    /* si chiama a ogni fotogramma con la stanza dove sei. Prima si guarda per un po' chi si muove da solo, poi si impacchetta */
    aggiorna(id, g, t) {
      let S = stanze.get(id); if (S === null || !g) return;
      if (!S) { S = { g, L: null, pacchi: new Set(), t0: t, fase: 0, ultimo: t }; stanze.set(id, S); }
      if (t - S.ultimo > 1) S.salta = 2; S.ultimo = t;   // appena rientrati: le posizioni sono vecchie di un fotogramma
      if (S.salta > 0) { S.salta--; return; }
      if (S.fase === 0) { if (t - S.t0 > 1.2) { S.L = guarda(g); S.fase = 1; S.t0 = t; } return; }
      if (S.fase === 1) {
        for (const q of S.L) if (!q.mai && cambiato(q, g)) q.mai = true;
        if (t - S.t0 > 2.4) { chiudi(S); S.fase = 2; } return;
      }
      let aperti = false;
      for (const q of S.L) { if (q.mai || !cambiato(q, g)) continue; q.mai = true; if (q.pacco) { apri(S, q.pacco); aperti = true; } }
      if (aperti) S.rifai = t + 3; else if (S.rifai && t > S.rifai) { S.rifai = 0; chiudi(S); }
    },
    apriTutto() { for (const S of stanze.values()) if (S) for (const P of [...S.pacchi]) apri(S, P); stanze.clear(); }
  };
}

/* i vetri: la «trasmissione» vera obbliga a disegnare tutta la stanza una seconda volta, a ogni fotogramma, per vederla
   attraverso un bicchiere. Qui il vetro e' trasparente e basta */
export function vetriSemplici(gruppo) {
  const visti = new Set(); gruppo.traverse(o => { for (const m of [].concat(o.material || [])) if (m && m.transmission > 0 && !visti.has(m)) { visti.add(m); const k = m.transmission; m.transmission = 0; m.thickness = 0; m.opacity = Math.min(m.opacity, 1 - k * .78); m.transparent = true; m.depthWrite = false; m.needsUpdate = true; } }); return visti.size;
}
