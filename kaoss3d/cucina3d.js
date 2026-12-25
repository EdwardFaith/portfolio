/* =========================================================
   LA CUCINA (Chi sono), IL GUSCIO FATTO IN BLENDER.
   Gli stessi muri gialli, le stesse piastrelle e lo stesso soffitto di
   prima, i mobili giganti, il tavolo, le sedie e il frigo; sopra, il
   ferro dell'hangar a misura di casa gigante: pilastri a H chiodati,
   tre travi sul soffitto, il corrente in alto, la lamiera ondulata al
   posto del battiscopa, i tubi della corrente fino alle luci.
   Il modello lo fa Blender: kaoss3d/live3d/blender/cucina.py ->
   kaoss3d/cucina3d/ (cucina.glb, cucina-colore.webp, cucina-luce.webp).
   Come la sala: le luci vere restano (la plafoniera fa le ombre, il
   neon sfarfalla); da Blender arrivano il colore e la luce che rimbalza.
   Tutto il resto (le ante, la tana del topo, l'inchiostro, le scritte,
   i ragni, la porticina) lo fa cucina.js come prima.
   Se il modello non arriva, si torna alla cucina di prima.
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { buildCucina as cucinaVecchia, Y } from './cucina.js?v=10';
export { Y };

const CARTELLA = new URL('./cucina3d/', import.meta.url).href, VER = '?v=2';
const RIMBALZO = 0.75;
const SEMPLICI = { chiodi: 0x2a2a2a, cavo: 0x0c0c0c };

function carica(quality) {
  const draco = new DRACOLoader().setDecoderPath(new URL('../vendor/three/examples/jsm/libs/draco/gltf/', import.meta.url).href);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const tl = new THREE.TextureLoader();
  const img = n => new Promise((ok, no) => tl.load(CARTELLA + n + '.webp' + VER, t => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = quality.high ? 8 : 2; ok(t);
  }, undefined, no));
  return Promise.all([loader.loadAsync(CARTELLA + 'cucina.glb' + VER), img(quality.high ? 'cucina-colore' : 'cucina-colore-2k'), img('cucina-luce')])
    .finally(() => draco.dispose());
}

export async function buildCucina(scene, ctx) {
  if (new URLSearchParams(location.search).get('cuoci')) return cucinaVecchia(scene, ctx);   // la cottura delle texture vuole la stanza intera
  let gltf, colore, luce;
  try { [gltf, colore, luce] = await carica(ctx.quality); }
  catch (e) { console.warn('cucina in Blender non caricata:', e); return cucinaVecchia(scene, ctx); }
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
  const stanza = await cucinaVecchia(scene, ctx, { guscio3d: gltf.scene });
  stanza.guscio3d = { mat };
  return stanza;
}
