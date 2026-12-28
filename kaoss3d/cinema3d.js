/* =========================================================
   IL CINEMA (Visual & AI), IL GUSCIO FATTO IN BLENDER.
   Gli stessi muri con la carta rosso scuro e gli stessi buchi (la
   forma esce dallo stesso rng di cinema.js), la stessa moquette, lo
   stesso soffitto, il palco e la cornice dello schermo; sopra, il
   ferro dell'hangar: quattro capriate reticolari sotto il soffitto,
   i pilastri a H dove il muro e' intero, le mensole chiodate sopra i
   buchi, la lamiera ondulata in basso.
   Il modello lo fa Blender: kaoss3d/live3d/blender/cinema.py ->
   kaoss3d/cinema3d/ (cinema.glb, cinema-colore.webp, cinema-luce.webp).
   Le luci vere restano (le candele tremano, le lampade sfarfallano);
   da Blender arrivano il colore e la luce che rimbalza.
   Tutto il resto (lo schermo, il sipario, le poltrone, le candele, la
   ballerina, i conigli, le scritte, i ragni, la porta, fuori) lo fa
   cinema.js come prima. Se il modello non arriva, si torna a prima.
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { buildCinema as cinemaVecchio, Y } from './cinema.js?v=10';
export { Y };

const CARTELLA = new URL('./cinema3d/', import.meta.url).href, VER = '?v=1';
const RIMBALZO = 0.75;
const SEMPLICI = { chiodi: 0x2a2a2a, cavo: 0x0c0c0c };

function carica(quality) {
  const draco = new DRACOLoader().setDecoderPath(new URL('../vendor/three/examples/jsm/libs/draco/gltf/', import.meta.url).href);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const tl = new THREE.TextureLoader();
  const img = n => new Promise((ok, no) => tl.load(CARTELLA + n + '.webp' + VER, t => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = quality.high ? 8 : 2; ok(t);
  }, undefined, no));
  return Promise.all([loader.loadAsync(CARTELLA + 'cinema.glb' + VER), img(quality.high ? 'cinema-colore' : 'cinema-colore-2k'), img('cinema-luce')])
    .finally(() => draco.dispose());
}

export async function buildCinema(scene, ctx) {
  if (new URLSearchParams(location.search).get('cuoci')) return cinemaVecchio(scene, ctx);   // la cottura delle texture vuole la stanza intera
  let gltf, colore, luce;
  try { [gltf, colore, luce] = await carica(ctx.quality); }
  catch (e) { console.warn('cinema in Blender non caricato:', e); return cinemaVecchio(scene, ctx); }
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
  const stanza = await cinemaVecchio(scene, ctx, { guscio3d: gltf.scene });
  stanza.guscio3d = { mat };
  return stanza;
}
