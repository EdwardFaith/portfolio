/* =========================================================
   LA MOSTRA DEVASTATA (Illustrazioni), IL GUSCIO FATTO IN BLENDER.
   Le tre sale con gli stessi muri, lo stesso marmo, lo stesso
   controsoffitto (col buco della stessa forma: esce dallo stesso
   rng di mostra.js), la finestra rotta, battiscopa, cornicioni,
   stipiti e binari; sopra, il ferro dell'hangar: quattro portali
   d'acciaio chiodati che tengono su le sale dopo il disastro.
   Il modello lo fa Blender: kaoss3d/live3d/blender/mostra.py ->
   kaoss3d/mostra3d/ (mostra.glb, mostra-colore.webp, mostra-luce.webp).
   Le luci vere restano (la luce dal buco, la finestra, i faretti che
   saltano); da Blender arrivano il colore e la luce che rimbalza.
   Tutto il resto (i quadri, le macerie, la pioggia, l'acqua, i conigli,
   le panche, i cordoni, la porta, fuori) lo fa mostra.js come prima.
   Se il modello non arriva, si torna alla mostra di prima.
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { buildMostra as mostraVecchia, Y } from './mostra.js?v=5';
export { Y };

const CARTELLA = new URL('./mostra3d/', import.meta.url).href, VER = '?v=1';
const RIMBALZO = 0.75;
const SEMPLICI = { chiodi: 0x2a2a2a, cavo: 0x0c0c0c };

function carica(quality) {
  const draco = new DRACOLoader().setDecoderPath(new URL('../vendor/three/examples/jsm/libs/draco/gltf/', import.meta.url).href);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const tl = new THREE.TextureLoader();
  const img = n => new Promise((ok, no) => tl.load(CARTELLA + n + '.webp' + VER, t => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = quality.high ? 8 : 2; ok(t);
  }, undefined, no));
  return Promise.all([loader.loadAsync(CARTELLA + 'mostra.glb' + VER), img(quality.high ? 'mostra-colore' : 'mostra-colore-2k'), img('mostra-luce')])
    .finally(() => draco.dispose());
}

export async function buildMostra(scene, ctx) {
  if (new URLSearchParams(location.search).get('cuoci')) return mostraVecchia(scene, ctx);   // la cottura delle texture vuole la stanza intera
  let gltf, colore, luce;
  try { [gltf, colore, luce] = await carica(ctx.quality); }
  catch (e) { console.warn('mostra in Blender non caricata:', e); return mostraVecchia(scene, ctx); }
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
  const stanza = await mostraVecchia(scene, ctx, { guscio3d: gltf.scene });
  stanza.guscio3d = { mat };
  return stanza;
}
