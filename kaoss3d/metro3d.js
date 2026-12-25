/* =========================================================
   LA METROPOLITANA, LE FORME FATTE IN BLENDER.
   La stazione LIMINAL e' lunga 60 metri: qui non si cuoce il colore
   (verrebbe sfocato). Le piastrelle, il cemento, la graniglia e lo
   sporco restano quelli di metro.js, ripetuti come prima; da Blender
   arrivano le forme (muri, volta, testate, banchina, scale) con una
   seconda UV e la luce che rimbalza sopra (metro-luce.webp), e il
   ferro dell'hangar: le colonne verdi chiodate, la trave lunga, i
   costoloni chiodati sotto la volta, le lesene sul muro di fronte,
   col suo colore cotto (metro-ferro.webp).
   Il modello lo fa Blender: kaoss3d/live3d/blender/metro.py ->
   kaoss3d/metro3d/. Le luci vere restano (i neon, quello guasto, il
   treno che passa). Tutto il resto lo fa metro.js come prima.
   Se il modello non arriva, si torna alla stazione di prima.
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { buildMetro as metroVecchia, Y } from './metro.js?v=13';
export { Y };

const CARTELLA = new URL('./metro3d/', import.meta.url).href, VER = '?v=1';
const RIMBALZO = 0.75;

function carica(quality) {
  const draco = new DRACOLoader().setDecoderPath(new URL('../vendor/three/examples/jsm/libs/draco/gltf/', import.meta.url).href);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const tl = new THREE.TextureLoader();
  const img = n => new Promise((ok, no) => tl.load(CARTELLA + n + '.webp' + VER, t => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = quality.high ? 8 : 2; t.channel = 1; ok(t);   // sulla seconda UV
  }, undefined, no));
  return Promise.all([loader.loadAsync(CARTELLA + 'metro.glb' + VER), img('metro-ferro'), img('metro-luce')])
    .finally(() => draco.dispose());
}

export async function buildMetro(scene, ctx) {
  if (new URLSearchParams(location.search).get('cuoci')) return metroVecchia(scene, ctx);
  let gltf, ferroT, luce;
  try { [gltf, ferroT, luce] = await carica(ctx.quality); }
  catch (e) { console.warn('metro in Blender non caricata:', e); return metroVecchia(scene, ctx); }
  let guad = 1;
  gltf.scene.traverse(o => { if (o.userData && o.userData.luce_guadagno) guad = o.userData.luce_guadagno; });
  const forza = Math.PI / guad * RIMBALZO;
  const pezzi = {}, ferro = [];
  const ferroM = new THREE.MeshStandardMaterial({ map: ferroT, lightMap: luce, lightMapIntensity: forza, roughness: 0.55, metalness: 0.3 });
  const chiodiM = new THREE.MeshStandardMaterial({ color: 0x2c4234, roughness: 0.5, metalness: 0.45 });
  const meshes = []; gltf.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
  meshes.forEach(o => {
    o.removeFromParent(); o.updateMatrix(); o.matrixAutoUpdate = false;
    if (o.name.startsWith('ferro')) { o.material = ferroM; o.castShadow = o.receiveShadow = true; ferro.push(o); }
    else if (o.name.startsWith('chiodi')) { o.material = chiodiM; ferro.push(o); }
    else {   // la prima UV e' quella delle piastrelle di metro.js (texture disegnate, flipY): il glTF la gira, si rigira
      const uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
      pezzi[o.name] = o;
    }
  });
  return metroVecchia(scene, ctx, { guscio3d: { pezzi, ferro, luce, forza } });
}
