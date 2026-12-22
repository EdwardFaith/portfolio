/* =========================================================
   FUORI, IL FERRO DELL'HANGAR FATTO IN BLENDER.
   Il mondo resta quello di fuori.js: i palazzi li fa il codice e si
   rompono, il sole scende e risale (la luce resta tutta dal vivo).
   Da Blender arrivano solo pezzi di ferro nei punti chiave, col colore
   e le ombre di contatto cotti (fuori-colore.webp):
   · la tettoia d'acciaio sulla botola del bunker (mensole chiodate a
     sbalzo, tiranti, lamiera ondulata arrugginita, lampada da hangar);
   · il traliccio dello schermo gigante (due torri, la trave reticolare
     in cima coi fari, la passerella grigliata sotto lo schermo);
   · le tre passerelle reticolari sopra la via dei manifesti;
   · nella chiesa sventrata: le colonne sul muro crollato, le centine
     d'acciaio fra gli archi di pietra, le catene coi capochiave.
   Il modello lo fa Blender: kaoss3d/live3d/blender/fuori.py ->
   kaoss3d/fuori3d/. Se non arriva, il mondo e' quello di prima.
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { buildFuori as fuoriVecchio } from './fuori.js?v=8';
export * from './fuori.js?v=8';

const CARTELLA = new URL('./fuori3d/', import.meta.url).href, VER = '?v=5';
const SEMPLICI = { chiodi: { color: 0x26262a, roughness: 0.5, metalness: 0.45 }, vetro: { basic: 0xffd8a0 } };

function carica(quality) {
  const draco = new DRACOLoader().setDecoderPath(new URL('../vendor/three/examples/jsm/libs/draco/gltf/', import.meta.url).href);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const colore = new Promise((ok, no) => new THREE.TextureLoader().load(CARTELLA + ('fuori-colore-2k') + '.webp' + VER, t => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = quality.high ? 4 : 2; ok(t);
  }, undefined, no));
  return Promise.all([loader.loadAsync(CARTELLA + 'fuori.glb' + VER), colore]).finally(() => draco.dispose());
}

export async function buildFuori(scene, ctx) {
  const vuoto = new URLSearchParams(location.search).get('cuoci');
  const [stanza, pezzi] = await Promise.all([fuoriVecchio(scene, ctx), vuoto ? null : carica(ctx.quality).catch(e => { console.warn('ferro di fuori in Blender non caricato:', e); return null; })]);
  if (!pezzi || !stanza || !stanza.group) return stanza;
  const [gltf, colore] = pezzi, hi = ctx.quality.high;
  const mat = new THREE.MeshStandardMaterial({ map: colore, roughness: 0.62, metalness: 0.25 });
  const semplici = {};
  const meshes = []; gltf.scene.traverse(o => { if (o.isMesh) meshes.push(o); });
  meshes.forEach(o => {
    const tipo = Object.keys(SEMPLICI).find(k => o.name.startsWith(k));
    if (tipo) { const d = SEMPLICI[tipo]; o.material = semplici[tipo] = semplici[tipo] || (d.basic ? new THREE.MeshBasicMaterial({ color: d.basic, toneMapped: false }) : new THREE.MeshStandardMaterial(d)); }
    else { o.material = mat; o.castShadow = hi && !o.name.startsWith("chiodi"); o.receiveShadow = true; }
    o.raycast = () => { };   // si guarda attraverso: non copre le cose da toccare
    o.removeFromParent(); o.updateMatrix(); o.matrixAutoUpdate = false; stanza.group.add(o);
  });
  return stanza;
}
