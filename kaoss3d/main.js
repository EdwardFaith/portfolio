/* =========================================================
   RADIO KAOSS — la sala del museo, in uno spazio 3D espanso.
   Punta e clicca a 360°: computer col mouse, telefono muovendo il
   telefono. La sentinella (fotocamera) veglia mentre cammini.
   ========================================================= */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Q, cacheTexture, ambito, registraCottura, registro } from '../stanza/tex.js';
import { fontsReady } from '../stanza/graffiti.js';
import { KAOSS } from '../stanza/dati.js';
import { buildCantina, Y0 as CANTINA_Y, portaRadio } from './cantina.js?v=5';
import { buildPiazza, Y as CORR_Y } from './piazza.js?v=9';
import { openWindow, closeWindow } from '../stanza/video.js';
import { createViaggio } from './viaggio.js?v=5';
import { creaComandi } from './comandi.js?v=7';
import { createSentinella } from './sentinella.js';
import { creaSuoni } from './suoni.js?v=7';
import { creaPassi } from './passi.js?v=1';
import { creaMix } from './mix.js';
import { creaMenu } from './menu.js?v=19';
import { creaCorpo } from './corpo.js?v=6';
import { patina } from './patina.js?v=1';
import { creaPacchi, vetriSemplici } from './impacchetta.js?v=1';
import { controlla as controllaPacco, perChi as paccoPer } from './pacco.js?v=3';   // il sito 3D scaricato tutto insieme (lo offre il fattorino, in piazza)

const $ = id => document.getElementById(id);
// ?cuoci=desktop|telefono: si cuociono le texture (vedi tools/cuoci-server.js)
const COTTURA = new URLSearchParams(location.search).get('cuoci');
const mobile = COTTURA ? COTTURA === 'telefono' : (matchMedia('(pointer: coarse)').matches || innerWidth < 820);
// i tasti a schermo (levetta, sparo, ricarica): solo dove si gioca col dito. Su un computer, anche con la finestra stretta, mai
const touch = COTTURA ? COTTURA === 'telefono' : (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || matchMedia('(hover: none)').matches || (navigator.maxTouchPoints > 1 && matchMedia('(pointer: coarse)').matches));   // telefoni e tablet: anche quelli che dicono di avere un puntatore fine
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const risparmio = !COTTURA && (window.leggero3D || navigator.connection?.saveData || /^(slow-)?2g$/.test(navigator.connection?.effectiveType) || navigator.deviceMemory <= 2 || (!mobile && window.Peso?.senza));
// un computer con la grafica integrata non e' un fisso da gioco: parte dalla versione leggera (peso.js guarda la scheda video)
const leggero = mobile || risparmio || (!COTTURA && !!window.Peso?.leggero);
const quality = { high: !leggero };
function densita() {
  const budget = window.Peso?.senza && !mobile ? 300000 : risparmio ? 550000 : leggero ? 900000 : 2000000;
  return Math.min(devicePixelRatio, leggero ? 1 : 1.5, Math.sqrt(budget / Math.max(1, innerWidth * innerHeight)));
}
const leggiQ = () => { try { return mobile ? 0 : sessionStorage.getItem('eb3d.gradino'); } catch (e) { return 0; } }, scriviQ = l => { try { sessionStorage.setItem('eb3d.gradino', l); } catch (e) { /* niente */ } };
Q.ppm = quality.high ? 170 : 72; Q.aniso = quality.high ? 8 : 2;
const status = t => { $('loading-step').textContent = t; if (window.Attesa && window.Attesa.aperta) window.Attesa.stato(t); };
const tick = () => new Promise(r => { requestAnimationFrame(() => r()); setTimeout(r, 60); });

let renderer;
try {
  renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: leggero ? 'default' : 'high-performance', alpha: true });   // alpha: gli schermi della citta' bucano la scena e dietro c'e' il video vero
} catch (errore) {
  window.alternativa3D();
  throw errore;
}
  renderer.debug.checkShaderErrors = /[?&]auto\b/.test(location.search);   // il controllo degli errori ferma tutto finche' lo shader non e' pronto: serve solo nelle prove
renderer.setPixelRatio(densita());
renderer.setSize(innerWidth, innerHeight);
renderer.shadowMap.enabled = !risparmio; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = mobile ? 1.6 : 1.35;
renderer.outputColorSpace = THREE.SRGBColorSpace;
$('scena').appendChild(renderer.domElement);
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x050203);
const camera = new THREE.PerspectiveCamera(mobile ? 74 : 68, innerWidth / innerHeight, 0.03, 900); scene.add(camera);
const listener = new THREE.AudioListener(); camera.add(listener);
const mix = creaMix(listener);   // tutti i suoni passano da un mix solo: volume comune, compressore, un po' di stanza

const label = $('etichetta'), sub = $('sottotitolo'), velo = $('velo');
let subTimer = 0;
// la scritta in basso non c'e' piu' (basta il tutorial): le stanze continuano a chiamare ctx.say, che tace.
// Resta solo l'avviso quando qualcosa si rompe davvero.
function avviso(text) { sub.textContent = text; sub.classList.add('on'); clearTimeout(subTimer); subTimer = setTimeout(() => sub.classList.remove('on'), 4600); }
function say() { }
const view = (pos, look) => ({ pos, look });

async function build() {
  /* le texture già cotte per questo dispositivo: se ci sono, niente pennellate */
  const modoTex = quality.high ? 'desktop' : 'telefono';
  // in cottura: ?parte=base cuoce sala, stanza del live e corridoio; ?parte=<porta> una stanza sola
  // (la base è già cotta e arriva dalla cache: così la memoria basta)
  const PARTE = new URLSearchParams(location.search).get('parte') || 'base';
  const ZONE_PARTE = { base: ['sala', 'live', 'corridoio'], visual: ['cinema'], chi: ['cucina'], cosmo: ['cameretta'], codice: ['hotel'], lift: ['ascensore'], gioco1: ['gioco1'], gioco2: ['gioco2'], gioco3: ['gioco3'], fuori: ['fuori'], illustrazioni: ['mostra'] };
  /* la versione delle texture di una stanza: quando una stanza cambia i suoi canvas (ne aggiunge, li
     riordina), le immagini cotte prima non valgono piu'. Si alza il numero: il vecchio manifest per
     quella stanza non si usa (si disegna dal vivo, giusto) finche' non la si cuoce di nuovo. */
  const VERSIONE_TEX = { fuori: 3, gioco2: 2, ascensore: 2, corridoio: 7, live: 2 }, chiaveTex = z => VERSIONE_TEX[z] ? z + 'v' + VERSIONE_TEX[z] : z;
  paccoPer(modoTex); if (!COTTURA) await controllaPacco();   // chi ha il pacchetto: se il sito e' cambiato, via i file vecchi prima di usarli
  if (COTTURA) registraCottura((ZONE_PARTE[PARTE] || []).map(chiaveTex));
  if ((!COTTURA || PARTE !== 'base') && !/[?&]senzacache\b/.test(location.search)) {
    status('le immagini…');
    try { const r = await fetch(`kaoss3d/tex/${modoTex}/manifest.json`, { cache: 'no-cache' }); if (r.ok) cacheTexture(await r.json(), `kaoss3d/tex/${modoTex}/`); } catch (e) { }
  }
  scene.fog = new THREE.FogExp2(0x120305, 0.012);
  const interact = [], blockers = [{ x: -3.5, z: 5.3, w: 1.2, d: 0.6 }];
  let room, lights, notte, animateCurtain, sala, cantina, aperturaRadio;
  await fontsReady();

  const stops = {};
  const audio = { register(n, f) { stops[n] = f; }, claim(n) { Object.keys(stops).forEach(k => { if (k !== n) stops[k](); }); } };
  const ctx = {
    listener, quality, view, say, audio, mix,
    busy: () => viaggio.moving,
    onWindowOpen: () => { viaggio.enable(false); label.classList.remove('on'); },
    onWindowClose: () => viaggio.enable(true)
  };

  /* sul telefono: al massimo `max` luci per stanza (le più forti). Oltre un certo
     numero di luci molti telefoni non riescono a compilare lo shader e il 3D non parte. */
  function limitaLuci(group, max) {
    if (quality.high) return;
    const luci = [];
    group.traverse(o => { if ((o.isPointLight || o.isSpotLight) && !o.userData.virtuale) luci.push(o); });   // le virtuali (fuori.js: luciVere) non illuminano da sole: non contano
    // prima quelle segnate come importanti (userData.prio: le lampade che si accendono dopo, quando ci arrivi), poi le piu' forti
    luci.sort((a, b) => ((b.userData.prio || 0) - (a.userData.prio || 0)) || (b.intensity * (b.distance || 10)) - (a.intensity * (a.distance || 10)));
    luci.slice(max).forEach(l => { l.visible = false; l.castShadow = false; });
  }
  ctx.limitaLuci = limitaLuci;
  ctx.passi = creaPassi(listener, () => ((ctx.opz && ctx.opz.passi) ?? 100) / 100);   // i passi, uno solo per tutti i giochi (passi.js)
  const suoni = creaSuoni(listener, ctx.passi); ctx.suoni = suoni;   // il sound design: ambienti, passi, porte
  const davantiPorta = { pos: [4.5, 1.6, -0.95], look: [6, 1.35, -0.95] };
  // Il gruppo della radio nasce soltanto al primo ingresso. Non cambia la nebbia della stanza attiva.
  function preparaRadio() {
    if (!aperturaRadio) aperturaRadio = (async () => {
      const [stanza, { buildLights }, { buildNotte, SUN_FROM }, { buildSala }] = await Promise.all([
        import('../stanza/room.js'), import('../stanza/luce.js'), import('./notte.js'), import('./sala.js?v=4')
      ]);
      animateCurtain = stanza.animateCurtain;
      const radio = ctx.gruppoSala = new THREE.Group();
      ambito('sala');
      // il guscio della sala fatto in Blender (con la luce che rimbalza cotta); se non arriva, quello di prima.
      // In cottura delle texture (?cuoci) si fa quello di prima: le sue immagini si contano per numero
      room = null;
      if (!COTTURA) try { room = await (await import('./sala3d.js?v=2')).buildRoom3D(radio, quality); } catch (e) { console.warn('sala in Blender non caricata:', e); }
      if (!room) room = stanza.buildRoom(radio);
      const trap = room.interact.find(i => /botola/.test(i.label));
      if (trap) trap.mesh.parent.visible = false;
      const oggetti = room.interact.filter(i => i !== trap);
      const door = oggetti.find(i => /porta/.test(i.label));
      lights = buildLights(radio, quality, { sunFrom: SUN_FROM, sunColor: 0xff3a1a, sunIntensity: 2.8, rayColor: 0xff4a2a });
  lights.hemi.color.set(0x5a1a1a); lights.hemi.groundColor.set(0x120405); lights.hemi.intensity = 0.35;
      notte = buildNotte(radio, quality);
      sala = await buildSala(radio, ctx);
      blockers.push(...sala.colliders);
      interact.push(...oggetti, ...sala.interact);
      if (door) { door.label = 'la porta · torna in piazza'; door.action = () => tornaAtrio('kaoss'); }
      const portaL = portaRadio('LIVE');
      portaL.position.set(6 - 0.02, 0, -0.95); portaL.rotation.y = -Math.PI / 2; radio.add(portaL);
      portaL.traverse(m => { if (m.isMesh) interact.push({ mesh: m, label: 'la porta · la stanza del live', porta: true, view: davantiPorta, action: scendi }); });
      vetriSemplici(radio); patina(radio, 'sala', quality.high);
      radio.visible = false; radio.userData._vis = true;
      scene.add(radio);
      return sala;
    })().catch(e => { aperturaRadio = null; throw e; });
    return aperturaRadio;
  }
  // la stanza del live fatta in Blender (luce e ombre cotte); se non arriva, quella di prima disegnata qui
  let aperturaLive = null;
  function preparaLive() {
    if (!aperturaLive) aperturaLive = (async () => {
      ambito(chiaveTex('live'));
      let c = null;
      try { c = await (await import('./live3d.js?v=4')).buildLive3D(scene, ctx); }
      catch (e) { console.warn('stanza del live in Blender non caricata:', e); c = buildCantina(scene, ctx); }
      c.group.visible = false;
      vetriSemplici(c.group); limitaLuci(c.group, 6); patina(c.group, 'live', quality.high);
      interact.push(...c.interact);
      STANZE.live.obj = cantina = c;
      return c;
    })().catch(e => { aperturaLive = null; throw e; });
    return aperturaLive;
  }
  /* la porta del live e' una porta come le altre: si apre con la schermata d'attesa (attesa.js), e si arriva gia' dentro */
  const conCaricamento = async (luogo, nome, dove, benvenuto) => {
    if (!window.Attesa || pronta(luogo)) { viaggio.go(dove, () => say(benvenuto)); return; }   // il fattorino l'ha gia' montata: si entra e basta
    say('si apre la porta… ' + nome);
    try { await conAttesa({ luogo, nome, stato: 'si apre la porta… ' + nome }, async () => { arriva(dove); }); await chiudiA(); say(benvenuto); }
    catch (e) { console.error(e); window.Attesa.chiudi(); }
  };
  const scendi = async () => conCaricamento('live', 'radio kaoss live', (await preparaLive()).entry, 'la stanza del live. Sul telo verde c\'è Radio KaOsS live: toccalo per entrare');
  ctx.salire = async () => { await preparaRadio(); return conCaricamento('sala', 'radio kaoss', davantiPorta, 'di nuovo nella sala'); };
  ctx.alLive = scendi;   // la mappa della metropolitana del corridoio porta anche qui
  // Un link diretto alla strada non ha bisogno dei modelli dell'atrio.
  if (new URLSearchParams(location.search).get('stanza') === 'bunker') { const u = new URL(location.href); u.searchParams.set('stanza', 'hotel'); history.replaceState(null, '', u); }   // il bunker non c'e' piu': i vecchi link arrivano nella hall
  const direttaIniziale = new URLSearchParams(location.search).get('stanza');
  let corridoio=null, aperturaAtrio=null;
  const STANZE = { sala: { Y: 0, obj: null }, live: { Y: CANTINA_Y, obj: cantina }, corridoio: { Y: CORR_Y, obj: null } };
  async function preparaAtrio(){
    if(corridoio)return corridoio;
    if(!aperturaAtrio)aperturaAtrio=(async()=>{
      ambito(chiaveTex('corridoio'));
      const o=await buildPiazza(scene,ctx);
      limitaLuci(o.group,7);
      interact.push(...o.interact);
      o.group.visible=false;
      STANZE.corridoio.obj=corridoio=o;
      return o;
    })().finally(()=>{aperturaAtrio=null});
    return aperturaAtrio;
  }
  async function tornaAtrio(id,metro=false){
    try{
      const carica=!corridoio;
      if(carica)await conAttesa({luogo:'corridoio',nome:'la piazza',stato:'si apre la piazza…'},preparaAtrio);
      const e=id?corridoio.porta[id].view:metro&&corridoio.daMetro||corridoio.entry;
      if(carica){arriva(e);await chiudiA();say('la piazza')}
      else viaggio.go(e,()=>say('la piazza'));
    }catch(err){console.error(err);window.Attesa?.chiudi();avviso('Riprova ad aprire la piazza')}
  }
  /* Punkman aperto dal sito 2D (la terza porta della soffitta: ?stanza=gioco3&da=2d): la piazza non serve, non si carica. E uscendo si torna di la' */
  const soloPunk = !COTTURA && direttaIniziale === 'gioco3';
  if (soloPunk && /[?&]da=2d\b/.test(location.search)) { ctx.da2d = true; ctx.tornaAl2d = () => { const u = 'museo.html?stanza=soffitta&x=2080'; if (window.Passaggio && window.Passaggio.vai) window.Passaggio.vai(u); else location.href = u; }; }
  if(COTTURA||direttaIniziale!=='fuori'&&!soloPunk){
    status('la piazza…');await tick();await preparaAtrio();
  }else import('./notte04/notte.js?v=15').catch(()=>{});
  const MODULI = {
    visual: { zona: 'cinema', file: './cinema3d.js?v=6', fn: 'buildCinema', nome: 'il cinema' },
    chi: { zona: 'cucina', file: './cucina3d.js?v=6', fn: 'buildCucina', nome: 'la cucina' },
    cosmo: { zona: 'cameretta', file: './cameretta3d.js?v=6', fn: 'buildCameretta', nome: 'la cameretta' },
    codice: { zona: 'hotel', file: './hotel.js?v=12', fn: 'buildHotel', nome: 'la hall dell\'hotel' },   // la porta V: prima la hall, poi l'ascensore
    lift: { zona: 'ascensore', file: './ascensore.js?v=5', fn: 'buildAscensore', nome: 'l\'ascensore' },
    gioco1: { zona: 'gioco1', file: './gioco1.js?v=23', fn: 'buildGioco1', nome: 'il fanciullo' },
    gioco2: { zona: 'gioco2', file: './gioco2.js?v=19', fn: 'buildGioco2', nome: 'lucidus' },   // il bottone 1 dell'ascensore: le ondate della Lucidus Company
    gioco3: { zona: 'gioco3', file: './gioco3.js?v=5', fn: 'buildGioco3', nome: 'punkman 3d' },   // il bottone 3: il labirinto di denti, un posto nuovo a ogni livello
    illustrazioni: { zona: 'mostra', file: './mostra3d.js?v=4', fn: 'buildMostra', nome: 'la mostra devastata' },   // la porta VI: le illustrazioni, in un museo dopo il disastro
    fuori: { zona: 'fuori', file: './notte04/notte.js?v=15', fn: 'buildFuori', nome: 'fuori' },   // dal vault della hall: il mondo esterno, si carica solo quando ci arrivi
    metro: { zona: 'metro', file: './metro3d.js?v=8', fn: 'buildMetro', nome: 'la metropolitana' }   // sotto il corridoio: la stazione LIMINAL, il treno porta in tutte le stanze
  };
  const zona = () => {
    if (viaggio.st.fuori && viaggio.st.fuori()) return 'fuori';   // sui tetti della citta' si sale fino all'altezza di altre stanze: finche' non ti porta via una porta, sei fuori
    const y = camera.position.y - 1.6; let best = 'sala', bd = 1e9;
    for (const id in STANZE) { const d = Math.abs(y - STANZE[id].Y); if (d < bd) { bd = d; best = id; } }
    return best;
  };

  if (COTTURA || direttaIniziale === 'sala') await preparaRadio();
  if (COTTURA || direttaIniziale === 'live') await preparaLive();
  ctx.anticipa = id => { if (MODULI[id] && !STANZE[MODULI[id].zona]) import(MODULI[id].file).catch(() => {}); };
  const caricando = {};
  async function caricaStanza(id) {
    const m = MODULI[id];
    if (STANZE[m.zona]) return STANZE[m.zona].obj;
    if (!caricando[id]) caricando[id] = (async () => {
      const mod = await import(m.file);
      ambito(chiaveTex(m.zona));
      const obj = await mod[m.fn](scene, ctx);
      obj.group.visible = false;
      vetriSemplici(obj.group); limitaLuci(obj.group, 7); { const n = patina(obj.group, m.zona, quality.high); if (/[?&]auto\b/.test(location.search)) console.info('patina', m.zona, n); }
      interact.push(...obj.interact);
      STANZE[m.zona] = { Y: obj.Y, obj };
      return obj;
    })();
    try { return await caricando[id]; } finally { delete caricando[id]; }
  }
  /* LA SCHERMATA D'ATTESA (attesa.js): copre il lavoro, resta almeno il tempo di leggerla,
     e si chiude solo dopo che la stanza nuova e' stata disegnata un paio di volte (sotto, coperta) */
  const fotogrammi = n => new Promise(r => { const f = () => (n-- <= 0 ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); });
  async function conAttesa(opz, lavoro) {
    const A = window.Attesa; if (!A) return lavoro();
    const en = viaggio.st.enabled; viaggio.enable(false);
    const t0 = performance.now();
    try {
      await A.apri(opz);
      ctx.caricando = (ctx.caricando || 0) + 1;
      let out; try { out = await lavoro(); } finally { ctx.caricando--; }
      const resto = (opz.min ?? 480) - (performance.now() - t0); if (resto > 0) await new Promise(r => setTimeout(r, resto));
      return out;
    } finally { viaggio.enable(en); }
  }
  const presto = (p, ms) => Promise.race([p, new Promise(r => setTimeout(r, ms))]);   // con la scheda in secondo piano i fotogrammi non arrivano: non si resta appesi
  async function chiudiA() { await fotogrammi(3); try { await riscalda(zonaOra); } catch (e) { console.warn('prova generale', e); } await fotogrammi(2); if (window.Attesa) window.Attesa.chiudi(); }
  /* LA PROVA GENERALE: dietro la schermata d'attesa, la prima volta in una stanza. Quello che la scheda video deve preparare
     (gli shader, le immagini, le forme) lo prepara tutto adesso, anche delle cose nascoste e di quelle che arrivano dopo: i nemici,
     le armi, gli scoppi. La stanza le mette in scena con obj.prova(), che torna la funzione per toglierle. Senza, ogni cosa
     nuova fermava il gioco la prima volta che compariva. */
  const calde = new Set(), montate = new Set(), pronta = z => montate.has(z);
  /* avvia: fa solo partire la compilazione degli shader, senza aspettarla e senza disegnare (il fattorino, primo giro) */
  async function riscalda(z, avvia = false) {
    const o = z && (z === 'sala' ? { group: ctx.gruppoSala } : STANZE[z] && STANZE[z].obj);
    if (avvia && o && (o.scalda || o.disegna)) return;
    if (!COTTURA && o && o.scalda && !calde.has(z) && !risparmio) { calde.add(z); ctx.caricando = (ctx.caricando || 0) + 1; const T0 = performance.now(), P0 = renderer.info.programs.length; try { await presto(o.scalda(renderer, camera), 30000); } catch (e) { console.warn('prova generale', z, e); } finally { ctx.caricando--; clock.getDelta(); if (/[?&]auto\b/.test(location.search)) console.info('prova generale', z, Math.round(performance.now() - T0) + ' ms', P0 + ' → ' + renderer.info.programs.length + ' programmi'); } return; }   // chi si disegna da solo (Punkman) si prepara da solo
    if (COTTURA || !o || !o.group || o.disegna || calde.has(z) || risparmio) return; if (!avvia) calde.add(z); const T0 = performance.now(), P0 = renderer.info.programs.length;
    status('si prepara tutto, così poi non si ferma…'); if (z === 'corridoio' && !fattorinoVia && !/[?&]auto\b/.test(location.search)) { fattorinoVia = true; await presto(chiamaFattorino(o), 6000); }
    ctx.caricando = (ctx.caricando || 0) + 1; let via = null, viaA = null; const nascosti = [], tagliati = [], spente = []; const rt = composer.renderTarget1, vp = rt.viewport.clone(), sc = rt.scissor.clone(), st = rt.scissorTest, prima = renderer.getRenderTarget();
    try {
      try { via = typeof o.prova === 'function' ? o.prova() : null; } catch (e) { console.warn('prova', z, e); }
      try { viaA = ovunque && z === zonaOra ? ovunque.prova() : null; } catch (e) { console.warn('prova armi', z, e); }   // le armi in mano, gli spari, i buchi: in questa stanza, con le sue luci
      const salta = new Set(ovunque && z === zonaOra ? ovunque.altrui() : []), giraC = (q, f) => { if (salta.has(q)) return; f(q); for (const k of q.children.slice()) giraC(k, f); }; salta.forEach(q => { q.visible = false; });
      const vera = q => { for (; q; q = q.parent) if (!q.visible) return false; return true; };
      for (const R of [o.group, camera]) { giraC(R, q => { if (q.isLight && q.visible && !vera(q)) spente.push(q); }); }   // le luci nascoste restano spente: il loro numero decide gli shader
      spente.forEach(l => { l.visible = false; }); for (const R of [o.group, camera]) giraC(R, q => { if (q.isLight) return; if (!q.visible) { q.visible = true; nascosti.push(q); } if (q.frustumCulled) { q.frustumCulled = false; tagliati.push(q); } });
      const G = { traverse: f => { o.group.traverse(f); giraC(camera, f); }, traverseVisible() { } };
      const giro = async () => { renderer.setRenderTarget(rt); if (avvia) { renderer.compile(G, camera, scene); return; } if (renderer.compileAsync) await presto(renderer.compileAsync(G, camera, scene).catch(() => { }), 15000); renderer.setRenderTarget(rt); rt.viewport.set(0, 0, 32, 18); rt.scissor.set(0, 0, 32, 18); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.shadowMap.needsUpdate = true; renderer.render(scene, camera); rt.viewport.copy(vp); rt.scissor.copy(sc); rt.scissorTest = st; };
      await giro(); await new Promise(r => setTimeout(r, 0));
      const mie = spente.filter(l => { for (let q = l; q; q = q.parent) if (q === camera) return true; return false; }); if (mie.length) { mie.forEach(l => { l.visible = true; }); await giro(); mie.forEach(l => { l.visible = false; }); }   // e un'altra volta con la luce dell'arma in mano
    } finally {
      rt.viewport.copy(vp); rt.scissor.copy(sc); rt.scissorTest = st; renderer.setRenderTarget(prima); nascosti.forEach(q => { q.visible = false; }); tagliati.forEach(q => { q.frustumCulled = true; }); spente.forEach(l => { l.visible = true; });
      try { via && via(); viaA && viaA(); } catch (e) { console.warn('prova', z, e); } ctx.caricando--; clock.getDelta(); if (/[?&]auto\b/.test(location.search)) console.info('prova generale' + (avvia ? ' (via)' : ''), z, Math.round(performance.now() - T0) + ' ms', P0 + ' → ' + renderer.info.programs.length + ' programmi', nascosti.length + ' cose nascoste');
    }
  }
  function arriva(e) {
    const d = new THREE.Vector3(...e.look).sub(new THREE.Vector3(...e.pos));
    viaggio.place(e.pos, Math.atan2(-d.x, -d.z), Math.atan2(d.y, Math.hypot(d.x, d.z))); viaggio.align();
  }
  ctx.entra = async id => {
    /* Radio KaOsS e' una stanza del museo come le altre: dal corridoio ci si entra col caricamento */
    if (id === 'kaoss') {
      if (!sala && window.Attesa) {
        try {
          await conAttesa({ luogo:'sala',nome:'radio kaoss',stato:'si apre la porta… radio kaoss' }, async () => {
            const v = (await preparaRadio()).nodes[0].view;
            viaggio.place(v.pos,0,-0.05); viaggio.align();
          });
          await chiudiA(); say('la sala di Radio KaOsS');
        } catch(e) { console.error(e); window.Attesa.chiudi(); avviso('riprova ad aprire la sala'); }
        return;
      }
      const v = (await preparaRadio()).nodes[0].view;
      if (zona() === 'sala' || !window.Attesa || pronta('sala')) { viaggio.go(v, () => say('la sala di Radio KaOsS')); return; }
      say('si apre la porta… radio kaoss');
      try { await conAttesa({ luogo: 'sala', nome: 'radio kaoss', stato: 'si apre la porta… radio kaoss' }, async () => { viaggio.place(v.pos, 0, -0.05); viaggio.align(); }); await chiudiA(); say('la sala di Radio KaOsS. Al bancone c\'è chi trasmette'); }
      catch (e) { console.error(e); window.Attesa.chiudi(); }
      return;
    }
    if (!MODULI[id]) return;
    if (id === 'fuori' && zonaOra !== 'fuori' && fattorino && fattorino.consiglia('fuori')) return;   // chi non ha scaricato: il fattorino consiglia di farlo adesso, e poi la porta la apre lui
    // i giochi si ricordano da dove sei entrato: uscendo si torna li' (l'ascensore dell'hotel, o la fermata della metro)
    if (/^gioco/.test(id)) { const z0 = zona(); if (!/^gioco/.test(z0)) ctx.provenienza = { zona: z0, pos: camera.position.toArray(), yaw: viaggio.st.yaw, pitch: viaggio.st.pitch }; }
    say('si apre la porta… ' + MODULI[id].nome);
    // una stanza ancora da costruire: la schermata d'attesa (attesa.js), e si arriva gia' dentro
    if (!STANZE[MODULI[id].zona] && window.Attesa) {
      try {
        const o = await conAttesa({ luogo: MODULI[id].zona, nome: MODULI[id].nome, stato: 'si apre la porta… ' + MODULI[id].nome }, () => caricaStanza(id));
        arriva(o.entry); await chiudiA(); say(o.benvenuto || MODULI[id].nome);
      } catch (e) { console.error(e); window.Attesa.chiudi(); avviso('la porta non si apre: ' + e.message); }
      return;
    }
    velo.style.transition = 'opacity .4s'; velo.style.opacity = '0.85';
    try {
      const o = await caricaStanza(id);
      velo.style.opacity = '0'; setTimeout(() => { velo.style.transition = ''; }, 450);
      viaggio.go(o.entry, () => say(o.benvenuto || MODULI[id].nome));
    } catch (e) { console.error(e); velo.style.opacity = '0'; avviso('la porta non si apre: ' + e.message); }
  };
  ctx.esciDalGioco = (riserva = 'lift') => {
    const p = ctx.provenienza;
    if (!p || p.zona === 'ascensore' || !STANZE[p.zona]) { ctx.entra(riserva); return; }
    velo.style.transition = 'opacity .35s'; velo.style.opacity = '0.9';
    setTimeout(() => { viaggio.place(p.pos, p.yaw, p.pitch); velo.style.opacity = '0'; setTimeout(() => { velo.style.transition = ''; }, 400); }, 380);
  };
  /* LE STANZE CORROTTE: dalle porte delle case di "fuori" (fuori.js) si entra, col caricamento, in una stanza
     del sito rivista: vuota, senza nessuno, i colori malati, le luci che tremano, il nastro rovinato.
     Le cose della stanza non si toccano; si esce solo dalla porta rossa da cui si e' entrati, e si torna in strada. */
  const corr = { on: null, va: false }, hslC = {}, SANGUE = new THREE.Color(0x4a0608), ROSSO_C = new THREE.Color(0xff2a24), TMP_C = new THREE.Color();
  const caricamentoC = (testo, lavoro, nome) => conAttesa({ luogo: 'corrotta', corrotta: true, nome: nome || 'fuori', stato: testo }, lavoro);
  const chiudiC = () => chiudiA();
  const sotto = (o, G) => { for (let p = o; p; p = p.parent) if (p === G) return true; return false; };
  function corrompi(o, zonaC) {
    const G = o.group, s = { G, zona: zonaC, mat: new Map(), luci: [], nasc: [], tolte: [], vhs: {}, porta: null, tf: 0, giu: 1 };
    G.traverse(x => {
      if (x.userData.persona === true && x.visible) { s.nasc.push(x); x.visible = false; }
      if (x.isLight) { s.luci.push([x, x.intensity, x.color.getHex()]); x.color.lerp(ROSSO_C, 0.6); }
      if (x.material) for (const m of [].concat(x.material)) if (m && !s.mat.has(m)) {
        const v = {}; if (m.color) v.c = m.color.getHex(); if (m.emissive) v.e = m.emissive.getHex(); s.mat.set(m, v);
        if (m.color) { m.color.getHSL(hslC); m.color.setHSL(hslC.h, hslC.s * 0.3, hslC.l * 0.78).lerp(SANGUE, 0.2); }
        if (m.emissive) { const l = m.emissive.r * 0.3 + m.emissive.g * 0.59 + m.emissive.b * 0.11; if (l > 0.004) m.emissive.lerp(TMP_C.copy(ROSSO_C).multiplyScalar(l * 1.3), 0.6); }
      }
    });
    // niente si tocca: le cose della stanza (porte, schermi, persone) tornano solo quando si esce
    for (let i = interact.length - 1; i >= 0; i--) if (interact[i].mesh && sotto(interact[i].mesh, G)) s.tolte.push(interact.splice(i, 1)[0]);
    // il nastro rovinato
    const u = vhs.uniforms; ['split', 'grade', 'track', 'blocchi'].forEach(k => { s.vhs[k] = u[k].value; }); s.vhs.ca = u.ca.value.clone(); s.vhs.cb = u.cb.value.clone(); s.vhs.cc = u.cc.value.clone();
    u.split.value = Math.max(u.split.value, 0.0035); u.grade.value = Math.max(u.grade.value, 0.45); u.track.value = 1; u.blocchi.value = 1;
    u.ca.value.set(0.02, 0, 0.01); u.cb.value.set(0.55, 0.04, 0.1); u.cc.value.set(1, 0.82, 0.75);
    // la porta rossa da cui si e' entrati: alle spalle, un metro dietro l'arrivo
    const e = o.entry, P = new THREE.Vector3(...e.pos), D = new THREE.Vector3(...e.look).sub(P); D.y = 0; D.normalize();
    const pg = new THREE.Group(); G.updateMatrixWorld(true); pg.position.copy(G.worldToLocal(new THREE.Vector3(P.x - D.x * 0.9, P.y - 1.6, P.z - D.z * 0.9))); pg.rotation.y = Math.atan2(-D.x, -D.z) + Math.PI;
    const buio = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 2.2), new THREE.MeshBasicMaterial({ color: 0x0c0204, side: THREE.DoubleSide })); buio.position.y = 1.1; pg.add(buio);
    const bm = new THREE.MeshBasicMaterial({ color: 0xff2a1a, toneMapped: false });
    [[0.05, 2.3, -0.6, 1.15], [0.05, 2.3, 0.6, 1.15], [1.25, 0.05, 0, 2.27], [1.25, 0.03, 0, 0.015]].forEach(([w, h, x, y]) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.05), bm); m.position.set(x, y, 0); m.raycast = () => { }; pg.add(m); });
    G.add(pg); s.porta = pg;
    const it = { mesh: buio, label: 'la porta · torna fuori', view: {}, action: () => ctx.esciCorrotta() }; interact.push(it); s.it = it;
    return s;
  }
  function ripristina(s) {
    s.nasc.forEach(x => { x.visible = true; });
    s.luci.forEach(([x, i, c]) => { x.intensity = i; x.color.setHex(c); });
    s.mat.forEach((v, m) => { if (v.c !== undefined) m.color.setHex(v.c); if (v.e !== undefined) m.emissive.setHex(v.e); });
    const k = interact.indexOf(s.it); if (k >= 0) interact.splice(k, 1); interact.push(...s.tolte);
    const u = vhs.uniforms; ['split', 'grade', 'track', 'blocchi'].forEach(q => { u[q].value = s.vhs[q]; }); u.ca.value.copy(s.vhs.ca); u.cb.value.copy(s.vhs.cb); u.cc.value.copy(s.vhs.cc);
    s.G.remove(s.porta); s.porta.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) x.material.dispose(); });
  }
  // le luci tremano: col dt, cosi' il menu (Esc) le ferma
  function tremaC(t, dt) {
    const s = corr.on; if (!s) return;
    if (zona() !== s.zona && !corr.va) { ripristina(s); corr.on = null; return; }   // uscito in un altro modo (il menu): la stanza torna com'era
    if (s.msg) { s.msgT -= dt; if (s.msgT <= 0) { say(s.msg); s.msg = null; } }   // dopo i suggerimenti dei comandi, che arrivano entrando
    s.tf -= dt; if (s.tf <= 0) { s.tf = 0.06 + Math.random() * 0.25; s.giu = Math.random() < 0.15 ? 0.1 + Math.random() * 0.2 : 0.7 + Math.random() * 0.2; }
    s.luci.forEach(([x, i]) => { x.intensity = i * s.giu; });
  }
  ctx.entraCorrotta = async (id, ritorno) => {
    if (corr.on || corr.va) return;
    const vivo = id === 'live', nome = vivo ? 'la stanza del live' : MODULI[id] ? MODULI[id].nome : null; if (!nome) return;
    corr.va = true;
    try {
      const o = await caricamentoC('si apre la porta… ' + nome + ' · corrotta', () => vivo ? preparaLive() : caricaStanza(id), nome + ' · corrotta');
      corr.on = corrompi(o, vivo ? 'live' : MODULI[id].zona); corr.on.ritorno = ritorno;
      const e = o.entry, d = new THREE.Vector3(...e.look).sub(new THREE.Vector3(...e.pos));
      viaggio.place(e.pos, Math.atan2(-d.x, -d.z), 0);
      corr.on.msg = nome + '. ma non è la stessa: è vuota, non c\'è nessuno. la porta rossa alle spalle riporta fuori'; corr.on.msgT = 0.9;
    } catch (err) { console.error(err); avviso('la porta non si apre: ' + err.message); }
    corr.va = false; chiudiC();
  };
  ctx.esciCorrotta = async () => {
    const s = corr.on; if (!s || corr.va) return; corr.va = true;
    await conAttesa({ luogo: 'fuori', nome: 'fuori', stato: 'si torna fuori…' }, async () => { viaggio.place(s.ritorno.pos, s.ritorno.yaw, s.ritorno.pitch); ripristina(s); });
    corr.on = null; corr.va = false; chiudiC(); say('fuori. la porta alle spalle si è richiusa');
  };
  ctx.alCorridoio = id => tornaAtrio(id);
  ctx.vaiCorridoio = () => tornaAtrio(null,true);   // dalla metro si risale in cima alle scale
  /* LA METROPOLITANA (metro.js): la mappa del corridoio porta in stazione, con la fermata gia' scelta */
  ctx.metro = id => {
    if (zona() === 'metro' && STANZE.metro) { STANZE.metro.obj.chiama(id); return; }
    ctx.destinazioneMetro = id || null; ctx.entra('metro');
  };
  ctx.openWindow = openWindow; ctx.closeWindow = closeWindow;
  ctx.interact = interact;   // le stanze che cambiano (il gioco) aggiungono e tolgono le loro cose

  /* ---------- puntare e toccare ---------- */
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  // dove si può stare in piedi: dentro la stanza, fuori dai mobili

  function freeSpot(x, z) {
    const st = STANZE[zona()].obj;
    if (st && st.libero) return st.libero(x, z);   // le stanze con una forma loro (il mondo fuori)
    if (st) {   // nella stanza del live o nel corridoio: i suoi muri e le sue cose
      const b = st.bounds;
      if (x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1) return false;
      return !st.colliders.some(c => Math.abs(x - c.x) < c.w / 2 + 0.3 && Math.abs(z - c.z) < c.d / 2 + 0.3);
    }
    if (x < -5.4 || x > 5.4 || z < -4.4 || z > 4.4) return false;
    return !blockers.some(c => Math.abs(x - c.x) < c.w / 2 + 0.35 && Math.abs(z - c.z) < c.d / 2 + 0.35);
  }
  // cosa c'è sotto il dito: una cosa da toccare, oppure un punto del pavimento
  function pick(x, y) {
    const r = renderer.domElement.getBoundingClientRect();
    ndc.set((x - r.left) / r.width * 2 - 1, -(y - r.top) / r.height * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const visibile = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
    for (const h of ray.intersectObjects(scene.children.filter(o => o.visible && o !== camera), true)) {
      if (!visibile(h.object)) continue;   // le cose nascoste non fermano il dito
      if (h.object.isPoints || h.object.isSprite || h.object.isLine || (h.object.material && h.object.material.blending === THREE.AdditiveBlending)) continue;
      const it = interact.find(i => i.mesh === h.object);
      if (!it && h.object.isMesh && h.object.material && h.object.material.transparent && h.object.material.opacity < 0.6) continue;   // i vetri non fermano il dito
      if (it) return h.distance < 12 ? { it, punto: h.point.clone() } : null;
      // il pavimento: ci si trasporta lì
      const fy = STANZE[zona()].Y;
      if (Math.abs(h.point.y - fy) < 0.06 && h.face && h.face.normal && freeSpot(h.point.x, h.point.z)) return { floor: h.point.clone() };
      return null;
    }
    return null;
  }
  const marker = $('punto');
  const viaggio = createViaggio(camera, renderer.domElement, {
    veil: k => { velo.style.opacity = k.toFixed(3); },
    canStand: freeSpot,
    onTap(x, y, type, libero) {
      const p = pick(x, y); if (libero && !(p && p.it && p.it.porta)) return;
      if (type === 'mouse' && ovunque && ovunque.zittisci(p)) return;   // con l'arma in mano il clic spara (ovunque.js)
      // col dito e un'arma in mano: toccare lo schermo e' attaccare (tranne quando tocchi una cosa da usare, da vicino)
      if (type !== 'mouse' && ctx.sparaTocco && !(p && p.it && camera.position.distanceTo(p.punto) < 4) && ctx.sparaTocco(x, y)) return;
      if (!p) return;
      // non ci si teletrasporta più: si cammina (W A S D, frecce, levetta) e le cose si usano da vicino
      if (p.floor) return;
      const it = p.it;
      if (!it.view || it.porta || camera.position.distanceTo(p.punto) < 4) { say(it.label); suoni.evento('tocco'); const f = it.action || it.onArrive; if (f) f(); }
      else say('avvicinati · ' + it.label);
    },
    onHover(x, y) {
      const p = pick(x, y);
      renderer.domElement.style.cursor = p ? 'pointer' : 'grab';
      if (p && p.it) { label.textContent = p.it.label; label.style.transform = `translate(${x + 16}px, ${y + 14}px)`; label.classList.add('on'); } else label.classList.remove('on');
      marker.style.opacity = '0';   // niente più punto sul pavimento: non ci si teletrasporta
    }
  });
  ctx.viaggio = viaggio; ctx.camera = camera; ctx.renderer = renderer; ctx.touch = touch;
  /* I COMANDI DEL TELEFONO (kaoss3d/comandi.js): la levetta, lo sguardo, il fuoco, i tasti; classico o giroscopio */
  /* la cosa da usare che hai davanti: la piu' vicina al centro dello sguardo, a portata di mano. Si guardano le sfere
     delle cose toccabili, non tutti i triangoli della stanza: costa niente, si puo' rifare di continuo */
  const cS = new THREE.Vector3(), oS = new THREE.Vector3(), dS = new THREE.Vector3(), sfere = new WeakMap();
  function davanti() {
    camera.getWorldPosition(oS); camera.getWorldDirection(dS); let best = null, bs = 0.2;
    for (const it of interact) {
      const m = it.mesh; if (!m || !m.geometry || !it.label) continue; let s = sfere.get(m);
      if (!s) { m.geometry.boundingSphere || m.geometry.computeBoundingSphere(); m.updateWorldMatrix(true, false); s = { r: m.geometry.boundingSphere.radius * m.matrixWorld.getMaxScaleOnAxis() }; sfere.set(m, s); }
      cS.copy(m.geometry.boundingSphere.center).applyMatrix4(m.matrixWorld).sub(oS); const d = cS.length(); if (d - s.r > 3.6) continue;
      const t = cS.dot(dS); if (t < 0.05 && d > s.r) continue; const fuori = Math.sqrt(Math.max(0, d * d - t * t)) - Math.min(s.r, 1.1) * 0.75, q = Math.max(0, fuori) / Math.max(0.6, t) + Math.max(0, d - s.r) * 0.012; if (q >= bs) continue;
      let v = m; while (v && v.visible) v = v.parent; if (v) continue; bs = q; best = it;
    }
    return best;
  }
  const usaCosa = it => { suoni.evento('tocco'); const f = it.action || it.onArrive; if (f) f(); };
  ctx.avviso = avviso; let ovunque = null;
  if (touch) creaComandi(ctx, {
    viaggio, dom: renderer.domElement, camera, zona, davanti, usa: usaCosa,
    coperto: () => !$('entra').hidden || !$('loading').hidden || !!(window.Attesa && window.Attesa.aperta),
    tocca: (x, y) => { const p = zonaOra === 'fuori' ? null : pick(x, y); if (!p || !p.it) return false; if (!p.it.view || p.it.porta || camera.position.distanceTo(p.punto) < 4) { say(p.it.label); usaCosa(p.it); return true; } if (ovunque && ovunque.armato) return false; say('avvicinati · ' + p.it.label); return true; }
  });
  /* LE ARMI IN TUTTO IL MUSEO (kaoss3d/ovunque.js): arrivano quando la prima stanza e' gia' in piedi */
  let armiVia = null; const armi = () => armiVia || (armiVia = import('./ovunque.js?v=11').then(m => { ovunque = ctx.ovunque = m.creaOvunque(ctx, { scene, camera, renderer, zona, touch, stanza: q => STANZE[q] && STANZE[q].obj, puntata: () => { const r = renderer.domElement.getBoundingClientRect(); return pick(r.left + r.width / 2, r.top + r.height / 2); } }); ovunque.entra(zonaOra); }).catch(e => console.warn('armi', e)));
  if (!COTTURA) setTimeout(function su() { if (ctx.caricando > 0 || !zonaOra) { setTimeout(su, 600); return; } armi(); }, 1500);
  // si parte nel corridoio, l'atrio del museo: Radio KaOsS e' una delle sue stanze
  const start = corridoio?.entry || {pos:[0,CORR_Y+1.6,.6],look:[0,CORR_Y+1.45,-12]};
  viaggio.place(start.pos, Math.atan2(-(start.look[0] - start.pos[0]), -(start.look[2] - start.pos[2])), start.su ?? -0.05);

  const sentinella = null;   // niente fotocamera dietro: dal telefono si guarda solo la stanza

  /* ---------- post-produzione, misurata ---------- */
  const composer = new EffectComposer(renderer);
  composer.addPass(new RenderPass(scene, camera));
  // EffectComposer ridimensiona anche i pass disattivati. Su mobile non allocare la catena bloom finché non viene richiesta.
  let bloom, grafica = null;
  function bagliore(si) {
    if (si && !bloom) {
      bloom = new UnrealBloomPass(new THREE.Vector2(1, 1), 0.4, 0.45, 0.82);
      // un pixel senza numero (NaN) in un punto solo, sfocato dall'alone, anneriva tutto lo schermo per un fotogramma: qui si ferma
      { const m = bloom.materialHighPassFilter; m.fragmentShader = m.fragmentShader.replace('vec4 texel = texture2D( tDiffuse, vUv );', 'vec4 texel = texture2D( tDiffuse, vUv ); if (any(isnan(texel)) || any(isinf(texel))) texel = vec4(0., 0., 0., 1.);'); m.needsUpdate = true; }
      composer.insertPass(bloom, grafica ? 2 : 1);
    }
    if (!si && bloom) { composer.removePass(bloom); bloom.dispose(); bloom = null; }
  }
  bagliore(!leggero);
  /* ---------- LA GRAFICA MIGLIORE (grafica.js): la offre il fattorino in piazza, o si accende dal menu. Si carica solo se la vuoi ---------- */
  let graficaVuole = false, graficaT = 0; const suoloDi = z => STANZE[z] ? STANZE[z].Y : 0;
  const GRAF = { leggi: () => { try { return localStorage.getItem('kaoss/grafica') === 'si'; } catch (e) { return false; } }, scrivi: v => { try { localStorage.setItem('kaoss/grafica', v ? 'si' : 'no'); } catch (e) { /* niente */ } } };
  async function mettiGrafica(si, ricorda = true) {
    graficaVuole = si; if (ricorda) GRAF.scrivi(si);
    if (si && !grafica) { const { Grafica } = await import('./grafica.js?v=2'); if (!graficaVuole || grafica) return; grafica = new Grafica(camera, { debole: leggero, scena: scene }); grafica.attacca(composer); grafica.chiave = film.uniforms.chiave.value; grafica.zona(zonaOra, suoloDi(zonaOra), STANZE[zonaOra]?.obj?.aloni); composer.insertPass(grafica, 1); const m = renderer.getDrawingBufferSize(new THREE.Vector2()); grafica.setSize(m.x, m.y); }
    if (!si && grafica) { composer.removePass(grafica); grafica.stacca(composer); grafica.dispose(); grafica = null; }
  }
  ctx.grafica = { get si() { return graficaVuole; }, get pass() { return grafica; }, metti: mettiGrafica };
  /* ---------- IL FILTRO VHS ROSSO, su tutto il sito 3D ----------
     Uno solo, sempre acceso, leggero: il nastro rosso. Niente scelta, è il colore del posto.
     Sta DOPO il film (che buca il magenta degli schermi) e ne rispetta la trasparenza. */
  const VHS = { split: 0.0022, grade: 0.2, a: [0.045, 0.0, 0.025], b: [0.95, 0.07, 0.2], c: [1.0, 0.72, 0.62], scan: 0.035, track: 0.3, blocchi: 0.2, curva: 0.0, alone: 0.14 };
  const vhs = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, t: { value: 0 }, res: { value: new THREE.Vector2(innerWidth, innerHeight) }, split: { value: 0 }, grade: { value: 0 }, ca: { value: new THREE.Vector3() }, cb: { value: new THREE.Vector3() }, cc: { value: new THREE.Vector3() }, scan: { value: 0 }, track: { value: 0 }, blocchi: { value: 0 }, curva: { value: 0 }, alone: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float t, split, grade, scan, track, blocchi, curva, alone; uniform vec2 res; uniform vec3 ca, cb, cc; varying vec2 vUv;
      float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      vec3 neon(float l){ return l < 0.5 ? mix(ca, cb, l * 2.0) : mix(cb, cc, (l - 0.5) * 2.0); }
      void main(){
        float al = texture2D(tDiffuse, vUv).a;
        if (al < 0.01) { gl_FragColor = vec4(0.0); return; }                            // il buco dello schermo resta buco
        vec2 uv = vUv, d = uv - 0.5;
        uv += d * dot(d, d) * curva;                                                    // il vetro curvo del televisore
        float riga = floor(uv.y * res.y / 2.0);
        // il nastro: le righe tremano appena, e ogni tanto passa la banda di tracking che scivola
        float banda = smoothstep(0.035, 0.0, abs(uv.y - fract(t * 0.055))) * track;
        uv.x += (h(vec2(riga, mod(floor(t * 24.0), 997.0))) - 0.5) * 0.004 * banda + banda * 0.012 * sin(uv.y * 380.0 + t * 30.0);   // solo dove passa la banda: su tutto lo schermo faceva frizzare il legno e le righe sottili
        // i blocchi del glitch: rari, a scatti brevi
        float scatto = step(0.93, h(vec2(mod(floor(t * 3.0), 991.0), 7.0))) * blocchi;
        vec2 blk = floor(uv * vec2(10.0, 22.0)); float bh = h(blk + mod(floor(t * 14.0), 983.0));
        if (scatto > 0.0 && bh > 0.86) uv.x += (bh - 0.93) * 0.22 * scatto;
        // i colori che non stanno nel loro posto
        float s = split * (1.0 + banda * 3.0 + scatto * 2.0);
        vec3 c = vec3(texture2D(tDiffuse, uv + vec2(s, 0.0)).r, texture2D(tDiffuse, uv).g, texture2D(tDiffuse, uv - vec2(s, 0.0)).b);
        // l'alone del VHS: le luci sbavano in orizzontale
        vec3 sb = (texture2D(tDiffuse, uv + vec2(0.004, 0.0)).rgb + texture2D(tDiffuse, uv - vec2(0.004, 0.0)).rgb + texture2D(tDiffuse, uv + vec2(0.009, 0.0)).rgb) / 3.0;
        c = mix(c, max(c, sb), alone);
        // il colore al neon: la luminosita' diventa una sfumatura viola, magenta, ciano; si tiene un po' del colore vero
        c = max(c, vec3(0.0));   // mai sotto zero: pow() di un negativo e' NaN, e nei neri pieni diventava un rumore marrone
        float l = dot(c, vec3(0.299, 0.587, 0.114));
        vec3 n = neon(clamp(pow(l, 0.85) * 1.15, 0.0, 1.0)) * (0.35 + l * 1.1);
        c = mix(c, n, grade); c = mix(vec3(dot(c, vec3(0.333))), c, 1.25);   // un filo di saturazione in piu'
        // le righe del televisore, e la maschera dei fosfori sul CRT
        c *= 1.0 - scan * (0.5 + 0.5 * sin(uv.y * res.y * 3.14159));
        if (curva > 0.0) { float m = mod(gl_FragCoord.x, 3.0); c *= vec3(m < 1.0 ? 1.08 : 0.94, m >= 1.0 && m < 2.0 ? 1.08 : 0.94, m >= 2.0 ? 1.08 : 0.94); if (abs(d.x) > 0.5 - curva * 0.1 || abs(d.y) > 0.5 - curva * 0.1) c *= 0.0; }
        c += banda * 0.04 + (h(gl_FragCoord.xy + fract(t * 7.3) * 91.0) - 0.5) * 0.01 * (0.03 + l);                  // la neve del nastro
        c *= 1.0 - smoothstep(0.25, 0.75, dot(d, d) * 2.0) * 0.2;
        gl_FragColor = vec4(c, al);
      }`
  });
  { const u = vhs.uniforms; ['split', 'grade', 'scan', 'track', 'blocchi', 'curva', 'alone'].forEach(k => { u[k].value = VHS[k]; }); u.ca.value.set(...VHS.a); u.cb.value.set(...VHS.b); u.cc.value.set(...VHS.c); }

  ctx.filtroZona = () => { dispatchEvent(new CustomEvent('kaoss-filtro', { detail: { neon: 1 } })); };
  const film = new ShaderPass({
    uniforms: { tDiffuse: { value: null }, t: { value: 0 }, res: { value: new THREE.Vector2(innerWidth, innerHeight) }, amount: { value: reduced ? 0.01 : 0.018 }, chiave: { value: 0 }, distopia: { value: 0 } },
    vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform sampler2D tDiffuse; uniform float t; uniform vec2 res; uniform float amount; uniform float chiave; uniform float distopia; varying vec2 vUv;
      float rand(vec2 c){ return fract(sin(dot(c, vec2(12.9898,78.233))) * 43758.5453); }
      void main(){ vec2 d = vUv - 0.5; float r2 = dot(d,d); vec3 c = texture2D(tDiffuse, vUv).rgb;
        // il colore-chiave (magenta) degli schermi: li' la scena si buca e si vede il video che sta dietro
        if (chiave > 0.5) { float kr = c.r - c.g, kb = c.b - c.g, k = min(kr, kb); if (k > 0.2 && c.g < 0.6 * min(c.r, c.b)) { k = min(1.0, k * 1.15); gl_FragColor = vec4(max(c - k * vec3(1.0, 0.0, 1.0), 0.0) * 0.6, k > 0.75 ? 0.0 : 1.0 - k); return; } }   // schermo = k*magenta + quello che ci sta davanti (fumo, nebbia): si toglie il magenta e resta il velo sopra il video
        // il mondo fuori: l'aria distopica. Le aberrazioni ai bordi, i colori spenti verso l'ocra, il contrasto duro, la vignetta pesante, il respiro
        if (distopia > 0.5) { vec2 ab = d * (0.0015 + r2 * 0.012); c.r = texture2D(tDiffuse, vUv + ab).r; c.b = texture2D(tDiffuse, vUv - ab).b;
          float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 0.88); c *= vec3(1.02, 1.0, 0.95); c = mix(c, c * c * (3.0 - 2.0 * c), 0.16);
          c *= 1.0 - smoothstep(0.15, 0.65, r2) * (0.2 + 0.04 * sin(t * 0.7)); c += (rand(floor(gl_FragCoord.xy / 3.0) + mod(floor(t * 12.0), 977.0)) - 0.5) * 0.008 * (0.03 + l); }
        c *= 1.0 - smoothstep(0.2, 0.8, r2) * 0.5; c += (rand(gl_FragCoord.xy + fract(t * 3.1) * 97.0) - 0.5) * amount * (0.03 + dot(c, vec3(0.33))); gl_FragColor = vec4(max(c, vec3(0.0)), 1.0); }`   // la grana non porta mai sotto lo zero
  });
  const uscitaVideo=new OutputPass();
  composer.addPass(film); composer.addPass(vhs); composer.addPass(uscitaVideo);
  // All'esterno una lettura sola per controluce, ombre blu e schermi in trasparenza.
  const ottica=new ShaderPass({
    uniforms:{tDiffuse:{value:null},chiave:{value:0},t:{value:0},passo:{value:new THREE.Vector2(1/800,1/400)}},
    vertexShader:'varying vec2 vUv; void main(){vUv=uv; gl_Position=vec4(position.xy,0.,1.);}',
    fragmentShader:`varying vec2 vUv;
    uniform sampler2D tDiffuse;
    uniform float chiave, t;
    uniform vec2 passo;
    // i bordi lisci (FXAA, la versione corta): senza, sul telefono ogni spigolo e' una scaletta
    vec3 som,qmn,qmx;   // la somma, il minimo e il massimo dei quattro vicini: li legge gia' la lisciatura, l'incisione della casa li riusa (quattro letture in meno a pixel)
    float lu(vec2 p){vec3 q=max(texture2D(tDiffuse,p).rgb,0.);som+=q;qmn=min(qmn,q);qmx=max(qmx,q);float l=dot(q,vec3(.299,.587,.114));return l/(.25+l);}
    vec3 liscia(vec3 c0){
      float M0=dot(c0,vec3(.299,.587,.114));M0=M0/(.25+M0);som=vec3(0.);qmn=qmx=c0;
      float a=lu(vUv+vec2(-.5,-.5)*passo),b=lu(vUv+vec2(.5,-.5)*passo),e=lu(vUv+vec2(-.5,.5)*passo),f=lu(vUv+vec2(.5,.5)*passo);
      float mn=min(M0,min(min(a,b),min(e,f))),mx=max(M0,max(max(a,b),max(e,f)));
      if(mx-mn<max(.03,mx*.11))return c0;
      vec2 v=vec2(-((a+b)-(e+f)),(a+e)-(b+f));
      float r=1./(min(abs(v.x),abs(v.y))+max((a+b+e+f)*.03125,.0078));
      v=clamp(v*r,-6.,6.)*passo;
      vec3 A=.5*(texture2D(tDiffuse,vUv+v*(1./3.-.5)).rgb+texture2D(tDiffuse,vUv+v*(2./3.-.5)).rgb);
      vec3 B=A*.5+.25*(texture2D(tDiffuse,vUv-v*.5).rgb+texture2D(tDiffuse,vUv+v*.5).rgb);
      float lb=dot(max(B,0.),vec3(.299,.587,.114));lb=lb/(.25+lb);
      return (lb<mn||lb>mx)?A:B;
    }
    void main(){
      vec4 px=texture2D(tDiffuse,vUv);
      vec3 c=max(px.rgb,0.);
      if(!(chiave>.5 && min(c.r,c.b)-c.g>.06)) c=max(liscia(c),0.);
      float m=min(c.r,c.b);
      if(chiave>.5 && m-c.g>.06 && c.g<.6*m){   // anche i bordi sottili (i rami davanti al video in cielo): se no restano orlati di rosa
        float a=clamp((m-c.g)*1.15,0.,1.);
        px.a=max(0.,1.-a*1.06);
        c=max(c-vec3(a,0.,a),0.)*mix(1.,.6,smoothstep(.06,.4,a));
      }
      vec2 d=vUv-.5;
      float y=dot(c,vec3(.2126,.7152,.0722));
      float luce=smoothstep(.04,.66,y);
      c*=mix(vec3(.79,1.04,1.23),vec3(1.09,1.02,.92),luce);
      c+=vec3(.001,.0035,.006)*(1.-luce);
      c*=1.-.24*smoothstep(.095,.49,dot(d,d));
      gl_FragColor=vec4(c,px.a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
  });
  ottica.enabled=false;composer.addPass(ottica);
  ctx.chiave = si => { ottica.uniforms.chiave.value = film.uniforms.chiave.value = si ? 1 : 0; if (grafica) grafica.chiave = si ? 1 : 0; };
  if (!COTTURA && GRAF.leggi()) mettiGrafica(true, false).catch(() => { });
  ctx.distopia = si => { film.uniforms.distopia.value = si ? 1 : 0; };
  // lo schermo intero avvisa piu' volte con la stessa misura: rifare ogni volta tutte le tele costa memoria
  let misura = innerWidth + 'x' + innerHeight;
  addEventListener('resize', () => { const m = innerWidth + 'x' + innerHeight; if (m === misura) return; misura = m; camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); applicaLivello(true); film.uniforms.res.value.set(innerWidth, innerHeight); vhs.uniforms.res.value.set(innerWidth, innerHeight); });

  let muted = false;
  $('suono').addEventListener('click', () => { muted = !muted; listener.setMasterVolume(muted ? 0 : 1); $('suono').textContent = muted ? 'suono: no' : 'suono: sì'; });

  /* ---------- entrare ---------- */
  // niente schermata «entra»: finito il caricamento si è subito dentro. Il primo clic (o tocco) nella scena
  // dà quello che il browser concede solo dopo un gesto: il suono, il mouse, lo schermo intero
  const navTipo = (() => { try { return performance.getEntriesByType('navigation')[0].type; } catch (e) { return 'navigate'; } })();
  const qp0 = new URLSearchParams(location.search);
  const diretta = !!qp0.get('stanza') || navTipo === 'back_forward' || navTipo === 'reload';   // non e' la prima volta: il benvenuto senza i comandi
  $('istruzioni').innerHTML = touch
    ? 'trascina il dito per guardarti intorno<br>cammina con la levetta · tocca le cose da vicino'
    : 'clicca per prendere il mouse: muovi il mouse per guardarti intorno · W A S D o le frecce per camminare<br>clic su quello che hai al centro per usarlo · Esc libera il mouse';
  const benvenuto = { live: 'La stanza del live. Sulla parete c\'è lo schermo di Radio KaOsS live.', corridoio: 'La piazza. Ogni porta numerata è una stanza del sito; in fondo, sotto gli schermi, l\'hotel; alle tue spalle le scale scendono alla metro. I manifesti portano nel resto del sito.', sala: 'La sala di Radio KaOsS. Al bancone c\'è chi trasmette: vai a sentirlo.' };
  /* le cose che il browser concede solo dopo un gesto (schermo intero, giroscopio
     sugli iPhone, l'audio): si chiedono al primo tocco, una volta sola */
  let gestoFatto = false;
  async function dopoIlGesto() {
    if (gestoFatto) return; gestoFatto = true;
    if (touch && ctx.opz?.comandi === 'giro') await viaggio.enableGyro();   // lo schermo intero lo chiede schermo-intero.js, una volta sola per tocco
    try { await listener.context.resume(); } catch (e) { }
  }
  $('entra-btn').addEventListener('click', async () => {
    await dopoIlGesto();
    $('entra').classList.add('via'); setTimeout(() => { $('entra').hidden = true; }, 900);
    viaggio.enable(true);
    setTimeout(() => { const m = Object.values(MODULI).find(q => q.zona === zona()); say(benvenuto[zona()] || (m ? m.nome : '')); }, 1300);
  });
  /* entrare senza premere niente: finito il caricamento si è già dentro */
  function entraDaSolo() {
    $('entra').hidden = true;
    // chi arriva da liminal: il codice che carica si scompone e diventa la stanza
    const S = window.Scomponi, tela = $('loading').querySelector('canvas'), scopri = () => { $('loading').hidden = true; };
    if (S && S.inArrivo) S.basta();
    if (!(S && S.inArrivo && S.passa({ da: tela || 'liminal/siti/tre.webp?v=5', a: 'liminal/siti/tre.webp?v=5', copri: pronto => { scopri(); setTimeout(pronto, 300); } }))) scopri();
    viaggio.enable(true);
    if (touch && ctx.opz?.comandi === 'giro') viaggio.enableGyro();   // su Android il sensore parte subito; sugli iPhone al primo tocco
    const primo = () => { removeEventListener('pointerdown', primo, true); dopoIlGesto(); };
    addEventListener('pointerdown', primo, true);
    // appena accettati i cookie la pagina si e' ricaricata (preferenze.js): il clic su «Accetta» vale come gesto,
    // il suono prova a partire subito; se il browser non lo lascia, parte al primo tocco come sempre
    let suona = false; try { suona = sessionStorage.getItem('eb.consenso.suona') === '1'; sessionStorage.removeItem('eb.consenso.suona'); } catch (e) { }
    if (suona) listener.context.resume().catch(() => { });
    // la prima volta il benvenuto dice anche come ci si muove (prima lo diceva la schermata «entra»)
    const comandi = touch ? (diretta ? '' : ' Trascina il dito per guardarti intorno, la levetta per camminare.') : diretta ? ' Clicca per guardarti intorno col mouse.' : ' Clicca per guardarti intorno col mouse · W A S D per camminare · Esc il menu.';
    setTimeout(() => { const m = Object.values(MODULI).find(q => q.zona === zona()); say(((benvenuto[zona()] || (m ? m.nome + '.' : '')) + comandi).trim()); }, 700);
  }

  const clock = new THREE.Clock();
  /* IL FATTORINO (fattorino.js): il robot che in piazza ti chiede se vuoi scaricare tutto, e la grafica migliore. Arriva a piazza gia' disegnata */
  let fattorino = null, fattorinoVia = COTTURA;
  function chiamaFattorino(piazza) {
    return import('./fattorino.js?v=5').then(({ creaFattorino }) => { ctx.fattorino = fattorino = creaFattorino(ctx, { piazza, interact, mix, telefono: touch, inPiazza: () => zonaOra === 'corridoio', zonaQui: () => zonaOra, moduli: () => Object.values(MODULI).map(m => m.file), coperto: () => !$('entra').hidden || !$('loading').hidden || !!(window.Attesa && window.Attesa.aperta) || !!ctx.pausa || !!document.getElementById('sceltaC') || !!document.getElementById('tut3d') }); ctx.precompila(fattorino.gruppo); }).catch(e => console.warn('il fattorino non e\' arrivato', e));
  }
  let zonaOra = null, comandiChiesti = false, montando = false;
  /* LA STORIA DEL BROWSER: ogni passaggio da una stanza all'altra si ricorda.
     «indietro» non ti rimanda all'inizio del sito: ti riporta nella stanza di prima, davanti alla
     porta da cui eri uscito. E l'indirizzo dice dove sei (?stanza=...), cosi' ricaricando resti li'. */
  const campioni = []; let campT = 0, daStoria = false, tStoria = 0;
  const urlDi = z => { const u = new URL(location.href); u.searchParams.delete('cam'); if (!ctx.da2d) u.searchParams.delete('da'); if (z === 'corridoio') u.searchParams.delete('stanza'); else u.searchParams.set('stanza', z); return u.pathname + u.search + u.hash; };
  const moduloDi = z => Object.keys(MODULI).find(k => MODULI[k].zona === z);
  const segnaPassaggio = (prima, z) => {
    if (COTTURA) return;
    if (!prima) { history.replaceState({ stanza: z }, ''); return; }
    if (new URLSearchParams(location.search).get('stanza') === z && !history.state?.pos && prima === 'corridoio') { history.replaceState({ stanza: z }, ''); return; }   // aperto direttamente su una stanza (?stanza=): quella e' l'inizio
    if (daStoria) { daStoria = false; return; }
    const c = campioni.filter(s2 => s2.z === prima).slice(-4)[0];   // dove eri un paio di secondi prima di uscire: davanti alla porta
    history.replaceState({ stanza: prima, pos: c && c.pos, yaw: c && c.yaw }, '', urlDi(prima));
    history.pushState({ stanza: z }, '', urlDi(z));
  };
  addEventListener('popstate', async e => {
    if (window.Storia && window.Storia.consumato) return;   // quell'«indietro» ha chiuso una finestra sopra la scena
    const st = e.state || {}, z = st.stanza || new URLSearchParams(location.search).get('stanza') || 'corridoio';
    if (z === zonaOra) return;
    daStoria = z !== zonaOra; clearTimeout(tStoria); tStoria = setTimeout(() => { daStoria = false; }, 9000);
    try {
      if (z === 'sala') await preparaRadio();
      if (z === 'live') await preparaLive();
      if(z==='corridoio'&&st.pos&&!corridoio)await preparaAtrio();
      if (st.pos) {
        const id = moduloDi(z), yaw = st.yaw || 0;
        if (id && !STANZE[z]) {   // la stanza non c'e' ancora: si costruisce dietro la schermata d'attesa
          await conAttesa({ luogo: z, nome: MODULI[id].nome, stato: 'si torna dov\'eri…' }, () => caricaStanza(id));
          viaggio.place(st.pos, yaw, 0); viaggio.align(); await chiudiA(); say('di nuovo qui');
          return;
        } viaggio.go({ pos: st.pos, look: [st.pos[0] - Math.sin(yaw), st.pos[1], st.pos[2] - Math.cos(yaw)] }, () => say('di nuovo qui'));
        return;
      }
      if (z === 'sala') ctx.entra('kaoss');
      else if (z === 'live') scendi();
      else if (z === 'corridoio') tornaAtrio();
      else if (moduloDi(z)) ctx.entra(moduloDi(z));
    } catch (er) { console.error(er); daStoria = false; }
  });
  let frames = 0, fpsT = 0, livello = +leggiQ() || 0, lisci = 0, salite = 0, entratoA = 0;
  const pr0 = Infinity; // densita() ricalcola il limite anche dopo la rotazione
  const LIVELLI = leggero ? [{ pr: pr0 }, { pr: pr0, k: 0.85 }, { pr: pr0, k: 0.72, bloom: false }, { pr: pr0, k: 0.6, bloom: false, ombre: false }, ...(mobile ? [] : [{ pr: pr0, k: 0.48, bloom: false, ombre: false }])] : [{ pr: pr0 }, { pr: pr0, k: 0.86 }, { pr: pr0, k: 0.74 }, { pr: pr0, k: 0.74, bloom: false }, { pr: pr0, k: 0.6, bloom: false, ombre: false }];
  /* sul computer i gradini sono una FRAZIONE dei pixel che si disegnano davvero (k). Prima erano una densita' fissa (1, poi 0,85):
     in piazza su uno schermo 1920 si disegna gia' a 0,85, quindi scendere di gradino non cambiava niente e restava lento.
     L'ultimo gradino buono si ricorda: la pagina dopo parte da li', non rifa' tutta la discesa */
  livello = Math.min(livello, LIVELLI.length - 1);
  let daApplicare = false;
  function applicaLivello(resize = false) {
    const L = LIVELLI[livello];
    const fiaba = zonaOra === 'gioco1' && modoQ !== 'alta';
    const strada=(zonaOra==='fuori'||zonaOra==='corridoio')&&modoQ!=='alta';
    const pcL = leggero && !mobile && !risparmio;
    const limite = strada ? Math.sqrt((risparmio && !mobile ? 260000 : pcL ? 600000 : leggero ? 430000 : 1200000)/Math.max(1,innerWidth*innerHeight)) : Infinity;
    // Rispetta la scala dinamica anche su schermi 4K. Alta resta selezionabile.
    const tetto = risparmio || window.Peso?.senza ? 260000 : mobile ? 400000 : leggero ? 460000 : 860000;
    const fitta = Math.min(devicePixelRatio,L.pr,Math.sqrt(tetto/Math.max(1,innerWidth*innerHeight))) * (L.k || 1);
    const pr = fiaba ? fitta : Math.max(mobile ? 0 : 0.36, Math.min(densita(), L.pr, limite) * (L.k || 1)); ctx.livello = livello;
    if (!montando && pr !== renderer.getPixelRatio()) { renderer.setPixelRatio(pr); composer.setPixelRatio(pr); }
    if (resize) { renderer.setSize(innerWidth, innerHeight); composer.setSize(innerWidth, innerHeight); }
    ottica.uniforms.passo.value.set(1 / Math.max(1, innerWidth * pr), 1 / Math.max(1, innerHeight * pr));
    bagliore(!fiaba && L.bloom !== false && (!leggero || modoQ === 'alta'));
    const ombre = !fiaba && !(strada && leggero) && L.ombre !== false && (!risparmio || modoQ === 'alta');   // tornando su (dal menu) le ombre si riaccendono
    if (ombre !== renderer.shadowMap.enabled) { renderer.shadowMap.enabled = ombre; scene.traverse(o => { if (o.material) [].concat(o.material).forEach(m => { m.needsUpdate = true; }); }); }
  }
  /* la qualita' scelta nel menu: auto (si adatta, come sempre), oppure ferma su alta, media, bassa */
  let modoQ = 'auto';
  ctx.qualita = m => {
    const L = { alta: 0, media: Math.min(2, LIVELLI.length - 1), bassa: LIVELLI.length - 1 };
    if (m === modoQ) return; modoQ = m; livello = L[m] ?? 0; frames = 0; fpsT = 0; applicaLivello();
  };
  // tornando sulla pagina (cambio app, schermo spento) il primo secondo e' sempre lento: non conta
  document.addEventListener('visibilitychange', () => { frames = 0; fpsT = 0; clock.getDelta(); });
  /* appena si entra in una stanza, tutto quello che puo' comparire (le armi, le mani, gli schizzi,
     i pezzi nascosti in attesa) passa una volta dalla scheda video con le luci di quella stanza
     (renderer.compile prende tutti i materiali, anche dei pezzi nascosti): cosi' il primo sparo,
     la prima presa, il primo sangue non fanno scattare il gioco */
  function precompila(solo) {
    // la scena si disegna dentro il composer (non sullo schermo): gli shader vanno preparati per quel bersaglio,
    // se no tono e colori sono diversi e la scheda video li rifarebbe comunque al primo uso
    const prima = renderer.getRenderTarget();
    try {
      renderer.setRenderTarget(composer.renderTarget1);
      const gruppo = solo || STANZE[zona()]?.obj?.group || scene;
      /* compile() conta le luci di scene e poi, di nuovo, quelle del gruppo: stando gia' dentro scene erano il doppio, e gli shader
         uscivano tutti sbagliati (preparati per niente, e rifatti al primo fotogramma: ogni stanza si fermava). Cosi' le conta una volta sola */
      const G = gruppo === scene ? scene : { traverse: f => gruppo.traverse(f), traverseVisible() { } };
      if (renderer.compileAsync) renderer.compileAsync(G, camera, scene).catch(() => { }); else renderer.compile(G, camera, scene);
    } catch (e) { }
    renderer.setRenderTarget(prima);
  }
  ctx.precompila = g => { if (!COTTURA) precompila(g); };   // le stanze che finiscono di costruirsi dopo (fuori.js, a pezzi) lo richiamano
  /* IL MONDO FUORI SUL TELEFONO: e' grande, e le stanze gia' viste (la sala, il corridoio, l'hotel...)
     tenevano le loro immagini nella memoria della scheda video anche quando sei fuori: sul telefono e' quella che
     finisce, e il sito crasha. Entrando fuori si liberano (le immagini restano: se torni, si ricaricano da sole) */
  const raccogli = (root, set) => root.traverse(o => { if (!o.material) return; for (const m of [].concat(o.material)) { if (!m) continue; for (const k in m) { const t = m[k]; if (t && t.isTexture) set.add(t); } if (m.uniforms) for (const k in m.uniforms) { const v = m.uniforms[k].value; if (v && v.isTexture) set.add(v); } } });
  const butta = (via, tieni) => via.forEach(t => { if (!tieni.has(t) && !t.isRenderTargetTexture && !t.isVideoTexture && !t.isCubeTexture && t.image) t.dispose(); });
  /* poca memoria (telefoni, computer fino a 4 GB): il fattorino monta la stanza e poi toglie le sue immagini dalla scheda video. Tornano da sole quando entri */
  const stretto = mobile || navigator.deviceMemory <= 4;
  function alleggerisci(g) { const tieni = new Set(), via = new Set(); raccogli(g, via); raccogli(camera, tieni); if (corridoio) raccogli(corridoio.group, tieni); if (ctx.gruppoSala && g !== ctx.gruppoSala && zonaOra === 'sala') raccogli(ctx.gruppoSala, tieni); butta(via, tieni); }
  function liberaAltrove(qui) {
    const tieni = new Set(), via = new Set();
    raccogli(qui, tieni); raccogli(camera, tieni);   // il mondo fuori, e quello che hai in mano
    scene.children.forEach(o => { if (o !== qui && o !== camera && !o.visible) raccogli(o, via); });
    calde.clear();   // se ci torni si riscaldano di nuovo
    butta(via, tieni);
  }
  // IL CORPO (kaoss3d/corpo.js): guardando giu' ci sei, e il passo muove la testa
  const corpo = COTTURA ? null : creaCorpo(camera, { ombre: quality.high, opz: () => ctx.opz || {} });
  ctx.corpo = corpo;
  // Un accesso diretto non deve compilare l'hangar nel fotogramma precedente al gioco.
  let ingressoInCorso = !COTTURA && Object.values(MODULI).some(m=>m.zona===direttaIniziale);
  /* i pezzi fermi delle stanze diventano pochi pacchi (impacchetta.js). Non nei giochi e nella citta': li' e' tutto vivo, o e' gia' unito */
  const pacchi = COTTURA || /[?&]sfusi\b/.test(location.search) ? null : creaPacchi(), DA_PACCO = new Set(['sala', 'live', 'cinema', 'cucina', 'cameretta', 'hotel', 'mostra']); ctx.pacchi = pacchi; let giroOmbre = 0;
  /* si passa da una stanza a un'altra: chi si vede, la nebbia, il filtro, le armi, i suoni. La chiama il ciclo quando ti sposti, e il
     fattorino mentre monta le stanze (montando: niente cartelli, niente storia del browser, la misura dell'immagine non cambia) */
  function cambiaZona(z) {
    const prima = zonaOra; zonaOra = z; entratoA = performance.now(); if (prima === 'gioco3') ctx.da2d = false;   // se dal menu si va altrove nel 3D, da li' in poi si e' nel 3D
    ottica.enabled=z==='fuori'||z==='corridoio'||z==='gioco2'||z==='gioco3';   // le zone con un filtro solo. gioco1 e gioco3 si disegnano da soli (disegna)
    film.enabled=vhs.enabled=uscitaVideo.enabled=!ottica.enabled; if (!montando) segnaPassaggio(prima, z); if (grafica) grafica.zona(z, suoloDi(z), STANZE[z]?.obj?.aloni);
    if (['gioco1','gioco2','gioco3','ascensore'].includes(z)) document.body.dataset.rkGioco=z;
    else delete document.body.dataset.rkGioco;
    // Due nastri diversi, senza passaggi grafici extra. Le altre stanze mantengono il proprio filtro.
    if (/^gioco[123]$/.test(z) || /^gioco[123]$/.test(prima)) {
      const u=vhs.uniforms, casa=z==='gioco1', difesa=z==='gioco2', punk=z==='gioco3';
      u.ca.value.set(...(casa?[0.014,0.020,0.040]:difesa?[0.008,0.03,0.028]:punk?[0.012,0.006,0.024]:VHS.a));
      u.cb.value.set(...(casa?[0.55,0.29,0.24]:difesa?[0.72,0.49,0.12]:punk?[0.5,0.46,0.52]:VHS.b));
      u.cc.value.set(...(casa?[1,0.92,0.79]:difesa?[1,0.92,0.68]:punk?[1,0.98,0.96]:VHS.c));
      u.split.value = casa||difesa||punk ? 0.0007 : VHS.split;
      u.blocchi.value = casa||difesa||punk ? 0 : VHS.blocchi;
      u.track.value = casa||difesa||punk ? 0.05 : VHS.track;
    }
    if(z==='gioco1'||prima==='gioco1'||z==='fuori'||prima==='fuori'||z==='corridoio'||prima==='corridoio') applicaLivello();
    const gruppi = Object.values(STANZE).filter(s => s.obj).map(s => s.obj.group);
    scene.children.forEach(o => {
      if (gruppi.includes(o) || o === camera) return;
      if (z === 'sala') o.visible = o.userData._vis !== undefined ? o.userData._vis : true;   // anche entrando dritti nella sala (?stanza=sala): il suo gruppo nasce nascosto
      else if (prima === 'sala' || prima === null) { o.userData._vis = o.visible; o.visible = false; }
    });
    for (const id in STANZE) if (STANZE[id].obj) { const G = STANZE[id].obj.group; G.visible = G.matrixWorldAutoUpdate = id === z; }   // dove non sei non si fanno nemmeno i conti delle posizioni
    if (ctx.gruppoSala) ctx.gruppoSala.matrixWorldAutoUpdate = z === 'sala'; scene.matrixAutoUpdate = false;
    // la stanza che si lascia e quella in cui si entra lo sanno (nebbia, dialoghi, HUD)
    if (prima && STANZE[prima] && STANZE[prima].obj && STANZE[prima].obj.attiva) STANZE[prima].obj.attiva(false);
    if (ovunque) ovunque.esci();
    if (STANZE[z].obj && STANZE[z].obj.attiva) STANZE[z].obj.attiva(true);
    if (ovunque) ovunque.entra(z, montando);
    if (STANZE[z].obj && z !== 'sala' && !montando && !pronta(z) && !STANZE[z].obj.disegna) precompila();   // le stanze montate dal fattorino hanno gia' i loro shader
    if (z === 'fuori' && mobile && !COTTURA && !montando) liberaAltrove(STANZE[z].obj.group);
    mix.aria({ metro: 0.32, fuori: 0.22, fogne: 0.34, cinema: 0.26, mostra: 0.24, corridoio: 0.2, hotel: 0.2, cucina: 0.1, ascensore: 0.08, gioco2: 0.12, gioco3: 0.05 }[z] ?? 0.15);
    ctx.filtroZona && ctx.filtroZona(z);
    if (!COTTURA && !montando && ctx.comandi && !comandiChiesti && ctx.opz && !ctx.opz.comandi && !/[?&]auto\b/.test(location.search)) { comandiChiesti = true; const chiedi = () => { if (!$('loading').hidden || (window.Attesa && window.Attesa.aperta)) { setTimeout(chiedi, 250); return; } ctx.comandi.scegli(t => { ctx.opz.comandi = t; ctx.opz.giro = t === 'giro'; ctx.opzSalva(); }); }; setTimeout(chiedi, 500); }
    if (!COTTURA && !montando && window.Tutorial3D) window.Tutorial3D.zona(z, touch, ctx);   // la prima volta in un posto: due o tre cartelli, poi si gioca (kaoss3d/tutorial.js)
  }
  /* IN DUE GIRI. Prima le costruisce tutte e fa partire gli shader di ognuna senza aspettarli: la scheda video li prepara tutti
     insieme, in parallelo, mentre qui si costruisce la stanza dopo. Poi ripassa, aspetta quelli che mancano e disegna ogni stanza una
     volta. Prima si aspettava la fine di ogni stanza per cominciare quella dopo: ci voleva molto di piu'. */
  /* IL FATTORINO MONTA TUTTO (fattorino.js): dopo aver scaricato, e all'inizio di ogni visita di chi ha il pacchetto. Una stanza alla
     volta: la costruisce, ci entra di nascosto, la fa vivere un momento (cosi' impacchetta.js sa cosa sta fermo e fa i suoi pacchi),
     prepara shader, immagini e forme, e torna in piazza. L'immagine intanto resta sulla piazza, col robot e la sua barra.
     Dopo, ogni porta si apre e basta: nessuna schermata. avanza(fatte, quante, nome) · basta() true: si smette, e le stanze che
     mancano si caricano alla porta come prima */
  const GIRO = ['corridoio', 'kaoss', 'chi', 'visual', 'cosmo', 'codice', 'lift', 'illustrazioni', 'metro', 'gioco2', 'gioco1', 'gioco3', 'fuori', 'live'], NOMI_G = { corridoio: 'le armi e gli spari', kaoss: 'radio kaoss', live: 'la stanza del live', fuori: 'la città' }, zonaDi = id => id === 'kaoss' ? 'sala' : id === 'live' || id === 'corridoio' ? id : MODULI[id].zona, DA_QUI = z => z && !['gioco1', 'gioco2', 'gioco3', 'fuori', 'live'].includes(z) && !!(STANZE[z] || z === 'sala');
  function vive(z, passi) {
    const g = z === 'sala' ? ctx.gruppoSala : STANZE[z].obj.group, qui = STANZE[z].obj;
    for (let i = 0; i < passi; i++) { clock.elapsedTime += .1; const t = clock.elapsedTime; if (qui) qui.update(t, .1, camera, renderer); else { lights.update(t, .1, reduced); notte(t, .1, camera); animateCurtain(room.curtain, t); sala.update(t, .1, camera, renderer); } g.updateMatrixWorld(); if (pacchi && DA_PACCO.has(z)) pacchi.aggiorna(z, g, t); }
  }
  async function montaStanza(id, giro) {
    if (corpo) corpo.prima(); const casa = [camera.position.toArray(), viaggio.st.yaw, viaggio.st.pitch], da = zonaOra, tutti = [];   // prima di costruire: qualche gioco, nascendo, si prende la telecamera
    const z = zonaDi(id), T0 = performance.now(), qui = z === zonaOra, o = id === 'kaoss' ? await preparaRadio() : id === 'live' ? await preparaLive() : id === 'corridoio' ? await preparaAtrio() : await caricaStanza(id), T1 = performance.now(), e = id === 'kaoss' ? o.nodes[0].view : o.entry;
    await new Promise(k => setTimeout(k, 0)); if (z === 'fuori' && o.citta && o.citta.lavori) await presto(o.citta.lavori, 25000); const T2 = performance.now();
    montando = true;
    try {
      if (!qui) { cambiaZona(z); arriva(e); vive(z, giro === 1 && DA_PACCO.has(z) && !pronta(z) ? 40 : 2); }   // la stanza dove sei e' gia' in piedi: le mancano solo le armi in mano await new Promise(k => setTimeout(k, 0));
      if (giro === 1) { await riscalda(z, true); return; }
      calde.delete(z); await riscalda(z); if (z !== 'gioco1') vive(z, 1); else for (const q of o.group.children) q.traverse(k => { if (k.frustumCulled) { k.frustumCulled = false; tutti.push(k); } });
      disegnaZona(clock.elapsedTime);   // una volta per davvero, coi suoi specchi e i suoi filtri: e qui sotto, nello stesso istante, ci si ridisegna sopra la piazza
    } finally { tutti.forEach(k => { k.frustumCulled = true; }); if (!qui) cambiaZona(da); viaggio.place(...casa); if (giro !== 1) { vive(da, 1); disegnaZona(clock.elapsedTime); } montando = false; clock.getDelta(); if (giro === 1 && /[?&]auto\b/.test(location.search)) console.info('montata (1)', z, Math.round(T1 - T0) + ' ms costruita', Math.round(T2 - T1) + ' attesa', Math.round(performance.now() - T2) + ' avviata'); }
    if (stretto && !qui && id !== 'corridoio') alleggerisci(z === 'sala' ? ctx.gruppoSala : o.group); montate.add(z); if (/[?&]auto\b/.test(location.search)) console.info('montata', z, Math.round(T1 - T0) + ' ms costruita', Math.round(T2 - T1) + ' attesa', Math.round(performance.now() - T2) + ' preparata', JSON.stringify(renderer.info.memory));
  }
  ctx.montaQui = () => DA_QUI(zonaOra); ctx.zonaOra = () => zonaOra; ctx.pocaMemoria = !!risparmio; ctx.daMontare = () => COTTURA || risparmio ? 0 : GIRO.filter(id => !pronta(zonaDi(id))).length;
  ctx.montaTutto = async (avanza = () => { }, basta = () => false) => {
    if (COTTURA || risparmio || !DA_QUI(zonaOra)) return { bene: false, fatte: 0 }; const solo = /[?&]auto\b/.test(location.search) && (new URLSearchParams(location.search).get('solo') || '').split(',').filter(Boolean), L = GIRO.filter(id => !pronta(zonaDi(id)) && (!solo || !solo.length || solo.includes(id))), en = viaggio.st.enabled, G = mix.master && mix.master.context.state === 'running' ? mix.master.gain : null, v0 = G && G.value; let fatte = 0;
    viaggio.enable(false); document.body.classList.add('monta'); if (G) G.setTargetAtTime(0, mix.master.context.currentTime, .06);
    try {
      await presto(armi(), 6000);   // le armi portano le loro luci, e il numero delle luci decide gli shader: prima loro, poi le stanze
      const costruite = [], passo = async (id, giro, i) => {
        avanza(i, L.length * 2, NOMI_G[id] || MODULI[id].nome); await presto(fotogrammi(1), 140); if (basta()) return false;
        ctx.caricando = (ctx.caricando || 0) + 1; const K = [camera.position.toArray(), viaggio.st.yaw, viaggio.st.pitch]; try { await montaStanza(id, giro); if (giro === 1) costruite.push(id); else fatte++; } catch (e) { console.warn('non montata', id, e); viaggio.place(...K); } finally { ctx.caricando--; }
        return true;
      };
      let i = 0, via = true; for (const id of L) if (!(via = await passo(id, 1, i++))) break;
      i = L.length; if (via) for (const id of costruite) if (!await passo(id, 2, i++)) break;
      if (fatte) { const F = [ottica, film, vhs, uscitaVideo], q = F.map(p => p.enabled); F.forEach(p => { p.enabled = true; }); try { composer.render(); } finally { F.forEach((p, i) => { p.enabled = q[i]; }); } disegnaZona(clock.elapsedTime); }   // anche i filtri delle altre stanze
      avanza(L.length * 2, L.length * 2, ''); await presto(fotogrammi(2), 500);
    } finally { document.body.classList.remove('monta'); if (G) G.setTargetAtTime(v0, mix.master.context.currentTime, .25); viaggio.enable(en); }
    return { bene: fatte === L.length, fatte, quante: L.length };
  };
  /* si disegna la stanza dove sei */
  function disegnaZona(t) {
    const qui = STANZE[zonaOra].obj;
    if(qui?.disegna)qui.disegna(renderer,camera,t);   // la zona ha la sua mano (il fanciullo: cartone/tratto.js · punkman: punkman/ottanta.js)
    else if(qui?.primaDisegno){
      try{qui.primaDisegno(camera);composer.render()}finally{qui.dopoDisegno()}
    }else composer.render();
  }
  renderer.setAnimationLoop(() => {
    if (ingressoInCorso) { clock.getDelta(); return; }
    if (document.hidden || ctx.caricando > 0) { clock.getDelta(); return; }   // sotto la schermata d'attesa non si disegna niente: la costruzione va a tutta velocita'
    if (ctx.pausa) { clock.getDelta(); return; }   // dentro un cabinato (kaoss3d/cabinato.js): il 3D dietro non si disegna
    const reale = clock.getDelta(); let dt = Math.min(0.05, reale); const t = clock.elapsedTime;
    if (ctx.fermo > 0) { ctx.fermo -= dt; dt *= 0.07; }   // il colpo d'arresto (mischia.js): un istante quasi fermo, e il colpo pesa
    if (corpo) corpo.prima();   // la telecamera torna dov'e' davvero: il gioco ragiona senza l'ondeggiamento del passo
    viaggio.update(dt); if (ctx.comandi) ctx.comandi.aggiorna(dt);
    if (sala && zona() === 'sala') {
      lights.update(t, dt, reduced);
      notte(t, dt, camera);
      animateCurtain(room.curtain, t);
    }
    // si disegna solo la stanza dove si è: la sala (con la notte fuori) o una delle altre
    const z = zona();
    campT -= dt; if (campT <= 0 && zonaOra) { campT = 0.5; campioni.push({ z: zonaOra, pos: camera.position.toArray(), yaw: viaggio.st.yaw }); if (campioni.length > 8) campioni.shift(); }
    if (daApplicare) { daApplicare = false; applicaLivello(); }   // prima di disegnare: cambiare misura svuota la tela, e dopo si vedrebbe un lampo nero
    if (z !== zonaOra) cambiaZona(z);
    const qui = STANZE[z].obj;
    if (qui) qui.update(t, dt, camera, renderer); else sala?.update(t, dt, camera, renderer);
    if (ovunque) ovunque.update(t, dt);
    tremaC(t, dt);
    if (!COTTURA) suoni.update(dt, (qui && qui.ambiente) || z, qui && qui.suono, camera, !!viaggio.st.trip);
    if (sentinella) sentinella.update(t, dt);
    if (fattorino) fattorino.update(t, dt); else if (z === 'corridoio' && qui && !fattorinoVia && performance.now() - entratoA > 900 && (!/[?&]auto\b/.test(location.search) || /[?&]fattorino\b/.test(location.search))) { fattorinoVia = true; chiamaFattorino(qui); }
    if (corpo) corpo.dopo(t, dt, { yaw: viaggio.st.yaw, pitch: viaggio.st.pitch, esterno:z==="fuori"&&!reduced, mira:ctx.__armeria?.mira||0, viaggio: !!viaggio.st.trip });   // il corpo e il passo (kaoss3d/corpo.js)
    film.uniforms.t.value = t; vhs.uniforms.t.value = t; ottica.uniforms.t.value = t % 97;
    if (pacchi && DA_PACCO.has(z)) { const gr = z === 'sala' ? ctx.gruppoSala : STANZE[z].obj && STANZE[z].obj.group; if (gr) pacchi.aggiorna(z, gr, t); }
    // le ombre si rifanno un fotogramma si' e uno no: a occhio e' uguale, e sono mezzi disegni in meno
    renderer.shadowMap.autoUpdate = false; if (!(giroOmbre++ & 1)) renderer.shadowMap.needsUpdate = true;
    disegnaZona(t);
    /* la qualita' si adatta: sotto i 30 fps meno pixel, poi via le ombre; sul telefono si scende fino a 0,6 pixel per punto.
       I primi secondi in un posto non contano (la citta' si sta ancora costruendo: e' lenta lei, non il telefono): prima
       bastavano quelli per restare sgranati tutta la partita. E se poi va liscia si risale, due volte al massimo */
    if ((qui && qui.citta && !qui.citta.pronta) || (fattorino && fattorino.carico) || performance.now() - entratoA < (leggero ? 5000 : 3000)) { frames = 0; fpsT = 0; return; }
    frames++; fpsT += Math.min(0.25, reale);
    if (fpsT > (leggero ? 2 : 1.2)) {
      const fps = frames / fpsT; frames = 0; fpsT = 0;
      // la grafica migliore paga per prima, ma quello che si vede di piu' (nebbia, aloni, colori) resta sempre: chi l'ha chiesta deve vederla
      if (grafica && modoQ !== 'alta') { graficaT = fps < 32 ? graficaT + 1 : 0; if (graficaT > 2 && grafica.liv > 0) { graficaT = 0; grafica.liv--; return; } }   // non si spegne mai da sola: prima via i riflessi, poi le ombre degli angoli, poi meno pixel (qui sotto)
      // il primo gradino (solo meno pixel: il bagliore e le ombre restano) scatta gia' sotto i 50: si punta ai 60, non ai 30
      if (modoQ === 'auto' && (fps < 30 || (fps < 48 && livello === 0)) && livello < LIVELLI.length - 1) { livello = Math.min(LIVELLI.length - 1, livello + (fps < 18 ? 2 : 1)); lisci = 0; if (salite) salite = 2; daApplicare = true; scriviQ(livello); }
      else if (fps > 55) { if (modoQ === 'auto' && livello > 0 && salite < 2 && ++lisci > 4) { livello--; salite++; lisci = 0; daApplicare = true; scriviQ(livello); } }
      else lisci = 0;
    }
  });
  window.__kaoss = { scene, camera, viaggio, interact, get sala() { return sala; }, freeSpot, composer, renderer, get armeria() { return ctx.__armeria; }, get ctx() { return ctx; } };

  if (COTTURA) { cuoci(COTTURA).catch(e => { console.error(e); status('cottura fallita: ' + e.message); }); return; }

  /* IL MENU (kaoss3d/menu.js): Esc, come nei giochi, in tutto il sito 3D */
  const NOMI_Z = { sala: 'la sala di Radio KaOsS', live: 'la stanza del live', corridoio: 'la piazza' };
  const CONSIGLI = {
    sala: 'Al bancone c\'è chi trasmette: vai a sentirlo. La porta in fondo torna in piazza.',
    live: 'Sulla parete c\'è lo schermo di Radio KaOsS live.',
    corridoio: 'La piazza: ogni porta numerata è una stanza del sito (la II è Radio KaOsS), i manifesti portano nel resto. Le scale LIMINAL scendono alla metro, la mappa è lì accanto.',
    metro: 'Fai il biglietto alla macchinetta vicino alle scale, poi tocca una fermata sulla mappa grande: il treno arriva. Entra dalla porta aperta.',
    ascensore: 'Il bottone 1 è Lucidus, il 2 è il fanciullo, il 3 è Punkman 3D.'
  };
  creaMenu(ctx, {
    viaggio, camera, mix, dom: renderer.domElement, touch, zona,
    nomeZona: z => NOMI_Z[z] || (Object.values(MODULI).find(m => m.zona === z) || {}).nome || z,
    consiglio: z => CONSIGLI[z] || 'Guardati intorno: le cose si usano da vicino.',
    qualita: m => ctx.qualita(m),
    vaiCorridoio: () => tornaAtrio(),
    /* il teletrasporto rapido: l'atrio, Radio KaOsS, le porte del museo, la metro */
    mete: () => [
      { id: 'corridoio', nome: 'la piazza', dove: 'la partenza', zone: ['corridoio'] },
      { id: 'chi', n: 'I', nome: 'chi sono', dove: 'la cucina', zone: ['cucina'] },
      { id: 'kaoss', n: 'II', nome: 'radio kaoss', dove: 'la sala', zone: ['sala'] },
      { id: 'visual', n: 'III', nome: 'visual', dove: 'il cinema', zone: ['cinema'] },
      { id: 'cosmo', n: 'IV', nome: 'memorie del cosmo', dove: 'la cameretta', zone: ['cameretta'] },
      { id: 'codice', n: 'V', nome: 'codice', dove: 'la hall dell\'hotel', zone: ['hotel'] },
      { id: 'illustrazioni', n: 'VI', nome: 'illustrazioni', dove: 'la mostra', zone: ['mostra'] },
      { id: 'metro', n: 'M', nome: 'la metro', dove: 'stazione LIMINAL', zone: ['metro'] }
    ],
    vai: id => {
      if (id === 'corridoio') { if (zona() === 'corridoio') return; tornaAtrio(); return; }
      if (id === 'metro') { ctx.metro(null); return; }
      ctx.entra(id);
    },
    schermataSu: () => !$('entra').hidden || !$('loading').hidden || !!(window.Attesa && window.Attesa.aperta)
  });

  /* LA COTTURA: costruisce tutte le stanze, le visita una per una (così le texture
     che si animano si fanno riconoscere), poi manda al server le texture ferme come
     WebP, e il manifest. Le animate restano vive, le intermedie si saltano. */
  async function cuoci(modo) {
    const reg = registro(), v0 = new Map();
    const fotografa = () => { for (const a in reg) reg[a].forEach(v => { if (v && v.tex && !v0.has(v)) v0.set(v, v.tex.version); }); };
    const aspetta = ms => new Promise(r => setTimeout(r, ms));
    const PARTE = new URLSearchParams(location.search).get('parte') || 'base';
    $('loading').hidden = false; fotografa();
    if (MODULI[PARTE]) { status('cottura: costruisco ' + MODULI[PARTE].nome + '…'); await caricaStanza(PARTE); fotografa(); }
    viaggio.enable(true);
    const giri = PARTE === 'base' ? [['sala', sala.nodes[0].view], ['live', cantina.entry], ['corridoio', corridoio.entry]] : [[MODULI[PARTE].zona, STANZE[MODULI[PARTE].zona].obj.entry]];
    // si guarda ogni stanza almeno 6 secondi E almeno 240 fotogrammi: se la finestra e' nascosta i fotogrammi
    // non arrivano, le texture che si animano sembrano ferme e verrebbero cotte congelate. Allora si aspetta
    const guarda = async nome => {
      let n = 0, vivo = true; const conta = () => { n++; if (vivo) requestAnimationFrame(conta); }; requestAnimationFrame(conta);
      const t0 = performance.now();
      while ((performance.now() - t0 < 6000 || n < 240) && performance.now() - t0 < 180000) { status(n < 240 && performance.now() - t0 > 6000 ? 'cottura in pausa: la finestra deve restare visibile…' : 'cottura: guardo ' + nome + '…'); await aspetta(250); }
      vivo = false;
    };
    for (const [nome, v] of giri) { viaggio.place(v.pos, 0, 0); await guarda(nome); }
    const man = { modo, creato: new Date().toISOString(), stanze: {} };
    let n = 0, byte = 0;
    for (const a in reg) {
      man.stanze[a] = [];
      for (let i = 0; i < reg[a].length; i++) {
        const v = reg[a][i]; if (!v) { man.stanze[a][i] = { w: 0, h: 0, t: 'r' }; continue; }
        let t = !v.tex ? (v.c.width === 0 ? 'i' : 'r') : (v.tex.version === v0.get(v) ? 's' : 'd');
        const voce = { w: v.w, h: v.h, t };
        if (t === 's') {
          const blob = await new Promise(r => v.c.toBlob(r, 'image/webp', v.colore === false ? 0.8 : 0.86));
          if (!blob) { voce.t = 'r'; } else {
            voce.f = `${a}-${i}.webp`;
            const r = await fetch(`/__cuoci/${modo}/${voce.f}`, { method: 'PUT', body: blob });
            if (!r.ok) throw new Error('il server non salva ' + voce.f);
            v.c.width = 0; v.c.height = 0;   // salvata: la memoria torna libera
            n++; byte += blob.size; if (n % 20 === 0) status(`cottura: ${n} immagini, ${(byte / 1048576).toFixed(1)} MB…`);
          }
        }
        man.stanze[a][i] = voce;
      }
    }
    await fetch(`/__cuoci/${modo}/parte.json`, { method: 'PUT', body: JSON.stringify(man) });   // il server la unisce al manifest
    status(`cottura finita (${modo}): ${n} immagini, ${(byte / 1048576).toFixed(1)} MB`);
    window.__cotto = { n, byte, man };
  }

  // la prima stanza: sotto la schermata del caricamento, prima di scoprirla
  async function primaEntrata() { await presto(fotogrammi(3), 5000); try { await presto(riscalda(zonaOra), 25000); } catch (e) { console.warn('prova generale', e); } await presto(fotogrammi(2), 3000); }
  // per le prove: ?auto entra da solo; &cam=x,y,z,yaw,pitch; &caldo fa anche la prova generale
  const qp = new URLSearchParams(location.search);
  // ?stanza=live: si entra direttamente nella stanza del live
  const entrata = { live: cantina?.entry, corridoio: corridoio?.entry }[qp.get('stanza')];
  if (entrata) { const e = entrata; viaggio.place(e.pos, Math.atan2(-(e.look[0] - e.pos[0]), -(e.look[2] - e.pos[2])), e.su ?? -0.05); }
  if (qp.get('stanza') === 'sala') viaggio.place(sala.nodes[0].view.pos, 0, -0.05);   // ricaricando dentro Radio KaOsS si resta li'
  // ?stanza=<zona> di una stanza che si carica al momento (cinema, cucina, cameretta, ascensore, gioco1)
  const modDiretto = Object.keys(MODULI).find(k => MODULI[k].zona === qp.get('stanza'));
  if (modDiretto) {
    status('si apre ' + MODULI[modDiretto].nome + '…');
    try { const o = await caricaStanza(modDiretto); const e = o.entry; viaggio.place(e.pos, Math.atan2(-(e.look[0] - e.pos[0]), -(e.look[2] - e.pos[2])), -0.05); }
    catch (er) { console.error(er); if(!corridoio){await preparaAtrio();arriva(corridoio.entry)} }
    ingressoInCorso = false;
    if (!qp.has('auto') || qp.has('caldo')) await primaEntrata(); if (!qp.has('auto')) entraDaSolo();
  }
  else if (!qp.has('auto')) { await primaEntrata(); entraDaSolo(); }   // la sala: si entra sempre da soli, anche la prima volta
  if (qp.has('auto')) {
    if (qp.has('caldo') && !modDiretto) await primaEntrata();
    $('entra').hidden = true; $('loading').hidden = true; viaggio.enable(true);
    const c = (qp.get('cam') || '').split(',').map(Number);
    if (c.length >= 4 && c.every(n => !isNaN(n))) viaggio.place(c.slice(0, 3), c[3], c[4] || 0);
  }
}

$('testo-muri').innerHTML = `<h1>Radio KaOsS</h1><p>${KAOSS.motto}</p>` + KAOSS.concept.map(p => `<p>${p}</p>`).join('');
build().catch(e => { console.error(e); window.alternativa3D(); });
