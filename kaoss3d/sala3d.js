/* =========================================================
   LA SALA DI RADIO KAOSS, IL GUSCIO FATTO IN BLENDER.
   Le stesse carte da parati, lo stesso pavimento di assi, lo stesso
   soffitto crepato di prima (stanza/room.js), con dentro il ferro
   dell'hangar: pilastri a H chiodati, travi d'acciaio al posto di quelle
   di legno, il corrente in alto, la lamiera ondulata in basso, le
   finestre e la porta di ferro, il tubo che porta la corrente alla
   lampadina.
   Il modello lo fa Blender: kaoss3d/live3d/blender/sala.py ->
   kaoss3d/sala3d/ (sala.glb, sala-colore.webp, sala-luce.webp).
   Diversamente dalla stanza del live, qui la luce vera resta: la
   lampadina che oscilla e il sole rosso dalle finestre fanno le loro
   ombre (stanza/luce.js). Da Blender arriva il colore (con il buio
   negli angoli) e la luce che rimbalza (lightMap): il rosso del sole
   sul pavimento che risale sui muri, il caldo della lampadina.
   Vetri, tenda, porta e botola restano quelli di room.js.
   Se il modello non arriva, main.js torna alla sala di prima.
   ========================================================= */
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { buildRoom } from '../stanza/room.js';

const CARTELLA = new URL('./sala3d/', import.meta.url).href, VER = '?v=1';
const RIMBALZO = 0.75;   // quanto conta la luce che rimbalza (cotta) rispetto alle luci vere

function carica(quality) {
  const draco = new DRACOLoader().setDecoderPath(new URL('../vendor/three/examples/jsm/libs/draco/gltf/', import.meta.url).href);
  const loader = new GLTFLoader().setDRACOLoader(draco);
  const tl = new THREE.TextureLoader();
  const img = n => new Promise((ok, no) => tl.load(CARTELLA + n + '.webp' + VER, t => {
    t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = quality.high ? 8 : 2; ok(t);
  }, undefined, no));
  return Promise.all([loader.loadAsync(CARTELLA + 'sala.glb' + VER), img(quality.high ? 'sala-colore' : 'sala-colore-2k'), img('sala-luce')])
    .finally(() => draco.dispose());
}

// i pezzi piccoli non cotti: un colore pieno
const SEMPLICI = { chiodi: 0x2a2a2a, calcinacci: 0x3a332c, cavo: 0x0c0c0c };

export async function buildRoom3D(scene, quality) {
  const [gltf, colore, luce] = await carica(quality);
  const room = buildRoom(scene, { guscio: false });
  let guad = 1;
  gltf.scene.traverse(o => { if (o.userData && o.userData.luce_guadagno) guad = o.userData.luce_guadagno; });
  const mat = new THREE.MeshStandardMaterial({ map: colore, lightMap: luce, lightMapIntensity: Math.PI / guad * RIMBALZO, roughness: 0.86, metalness: 0 });
  const semplici = {};
  gltf.scene.traverse(o => {
    if (!o.isMesh) return;
    const tipo = Object.keys(SEMPLICI).find(k => o.name.startsWith(k));
    if (tipo) o.material = semplici[tipo] = semplici[tipo] || new THREE.MeshStandardMaterial({ color: SEMPLICI[tipo], roughness: 0.7, metalness: tipo === 'chiodi' ? 0.4 : 0 });
    else o.material = mat;
    o.castShadow = true; o.receiveShadow = true;
    o.updateMatrix(); o.matrixAutoUpdate = false;
  });
  gltf.scene.updateMatrixWorld(true);
  room.group.add(gltf.scene);
  room.guscio3d = { mat };
  return room;
}
