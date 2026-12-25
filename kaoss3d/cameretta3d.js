/* =========================================================
   LA CAMERETTA (Memorie del Cosmo), IL GUSCIO FATTO IN BLENDER.
   La stessa carta blu dei muri, lo stesso pavimento e soffitto di
   prima; il letto, la scrivania, il comodino, le mensole, i telai di
   ferro delle finestre; sopra, il ferro dell'hangar in piccolo:
   pilastrini a H negli angoli, due travi chiodate sul soffitto, il
   listello in alto, la lamiera ondulata in basso, il tubo della
   corrente che scende alla scrivania.
   Il modello lo fa Blender: kaoss3d/live3d/blender/cameretta.py ->
   kaoss3d/cameretta3d/ (cameretta.glb, cameretta-colore.webp,
   cameretta-luce.webp).
   Le luci vere restano (i neon sfarfallano, il faro passa dalle
   finestre); da Blender arrivano il colore e la luce che rimbalza.
   Tutto il resto (la citta' fuori, gli schermi, il computer, i
   manifesti, i giocattoli, la porta) lo fa cameretta.js come prima.
   Se il modello non arriva, si torna alla cameretta di prima.
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { buildCameretta as camerettaVecchia, Y } from './cameretta.js?v=8';
export { Y };

const CARTELLA = new URL('./cameretta3d/', import.meta.url).href, VER = '?v=1';
const RIMBALZO = 0.75;
const SEMPLICI = { chiodi: 0x2a2a2a, cavo: 0x0c0c0c };

function carica(quality) {
  const draco = new DRACOLoader().setDecoderPath(new URL('../vendor/three/examples/jsm/libs/draco/gltf/', import.meta.url).href);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const tl = new THREE.TextureLoader();
  const img = n => new Promise((ok, no) => tl.load(CARTELLA + n + '.webp' + VER, t => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = quality.high ? 8 : 2; ok(t);
  }, undefined, no));
  return Promise.all([loader.loadAsync(CARTELLA + 'cameretta.glb' + VER), img(quality.high ? 'cameretta-colore' : 'cameretta-colore-2k'), img('cameretta-luce')])
    .finally(() => draco.dispose());
}

export async function buildCameretta(scene, ctx) {
  if (new URLSearchParams(location.search).get('cuoci')) return camerettaVecchia(scene, ctx);   // la cottura delle texture vuole la stanza intera
  let gltf, colore, luce;
  try { [gltf, colore, luce] = await carica(ctx.quality); }
  catch (e) { console.warn('cameretta in Blender non caricata:', e); return camerettaVecchia(scene, ctx); }
  let guad = 1;
  gltf.scene.traverse(o => { if (o.userData && o.userData.luce_guadagno) guad = o.userData.luce_guadagno; });
  const mat = new THREE.MeshStandardMaterial({ map: colore, lightMap: luce, lightMapIntensity: Math.PI / guad * RIMBALZO, roughness: 0.8, metalness: 0 });
  const semplici = {};
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const tipo = Object.keys(SEMPLICI).find(k => o.name.startsWith(k));
    if (tipo) o.material = semplici[tipo] = semplici[tipo] || new THREE.MeshStandardMaterial({ color: SEMPLICI[tipo], roughness: 0.7, metalness: tipo === 'chiodi' ? 0.4 : 0 });
    else o.material = mat;
    o.castShadow = true; o.receiveShadow = true;
    o.updateMatrix(); o.matrixAutoUpdate = false;
  });
  const stanza = await camerettaVecchia(scene, ctx, { guscio3d: gltf.scene });
  stanza.guscio3d = { mat };
  return stanza;
}
