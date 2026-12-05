/* =========================================================
   I LAVORI, FUORI — la citta' si libera un posto alla volta.
   Nessuna bandierina: un posto e' libero quando hai fatto la cosa.
   · il ROBOT GENTILE della piazza da' i lavori (nel negozio, in cima)
   · i BIGLIETTI ne raccontano altri (quello bagnato, nelle fogne)
   I lavori:
   1. IL FARO DEL CAMPANILE — alla base della torre c'e' la centralina:
      la saboti (resti vicino mentre salta tutto) e il faro si spegne.
      La chiesa e' libera: niente piu' droni chiamati dal faro.
   2. LO SCHERMO GIGANTE — tre ripetitori (sul palazzo, sotto lo
      schermo, sul palo degli altoparlanti): si abbattono sparando.
      Lo schermo muore, le margherite che lo fissavano si svegliano.
      Quando la piazza e' pulita e' libera: non arriva piu' nessuno.
   3. IL NIDO — nelle fogne, sotto il mercato: tre bozzoli da
      bruciare. Poi dai tombini non sale piu' niente.
   4. L'ULTIMO GIGANTE — nel piazzale della Edward Industries dorme
      un gigante di ferro. Il boss: il martello che fa l'onda (si salta),
      la fornace che sputa fuoco, le valvole e l'occhio da colpire.
   E poi:
   · I TOMBINI sono le stazioni: quelli che conosci (ci passi vicino)
     sono collegati dalle fogne. Vicino a un tombino T (sul telefono il
     tasto VIAGGIA) e scegli dove riemergere.
   · LO SPORTELLO LUCIDUS nel quartiere dei neon: le teste diventano
     lampade, e le lampade (il conto Lucidus, che si riempie giocando
     a Lucidus) tornano teste.
   Tutto si salva con le teste (mondo.js). Niente texture del registro:
   le tele sono fatte qui, cosi' la cottura non si sposta.
   ========================================================= */
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { COLORI } from './guerra.js';
import { PB as PB_E } from './edward.js';

export const CONTO = 'kaoss/lucidus-conto';   // le lampade che passano fra Lucidus e la citta'
export const leggiConto = () => { const c = { lampade: 0, sblocchi: {} }; try { Object.assign(c, JSON.parse(localStorage.getItem(CONTO) || '{}')); } catch (e) { } c.sblocchi = c.sblocchi || {}; return c; };
export const scriviConto = c => { try { localStorage.setItem(CONTO, JSON.stringify(c)); } catch (e) { } };

export function missioni(ctx, D) {
  /* LE QUEST SONO TOLTE (richiesta dell'artista): niente lavori, niente obiettivo, niente LUOGO LIBERATO.
     Restano i tombini, lo sportello Lucidus e il gigante della Edward come boss da combattere. */
  const LAVORI_ON = false;
  const { g, A, E, O, M, MV, stanza, interact, colliders, say, hi, telefono, terra, libero, FX, tombini, NOMI, view, at, faro, schermo, salto, aloneT, fiammaT, pianta } = D;
  const V3 = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
  const S = MV.stato;
  S.lavori = S.lavori || {}; S.liberi = S.liberi || {}; S.tombini = S.tombini || [0];
  const salva = () => { MV.salva && MV.salva(); MV.aggiorna && MV.aggiorna(); };
  // i posti gia' liberati restano liberi: il faro spento, lo schermo morto, nessuno davanti allo schermo ne' nel nido
  if (S.liberi.faro) faro.spegni(true);
  if (S.liberi.schermo) schermo.spegni(true);
  const togli = prova => { for (let i = O.nemici.length - 1; i >= 0; i--) { const n = O.nemici[i]; if (!n.morto && prova(n.g.position, n)) { g.remove(n.g); O.nemici.splice(i, 1); } } };
  if (S.liberi.schermo) togli((p, n) => n.stato === 'immobile' && Math.hypot(p.x - 12, p.z) < 14);
  if (S.liberi.nido) togli(p => p.x > FX - 52 && p.x < FX - 38 && p.z > 29 && p.z < 38.5);
  let attivo = false, cam = V3(), seme = 9100 + ((Math.random() * 500) | 0);
  const tmp = V3(), tmp2 = V3();
  const trova = (x, z, R = 3) => { if (libero(x, z)) return { x, z }; for (let r = 0.3; r <= R; r += 0.3) for (let a = 0; a < 6.28; a += 0.5) { const px = x + Math.cos(a) * r, pz = z + Math.sin(a) * r; if (libero(px, pz)) return { x: px, z: pz }; } return { x, z }; };
  const vicino = (x, z) => Math.hypot(cam.x - x, cam.z - z);
  const scuoti = k => { ctx.corpo && ctx.corpo.scuoti && ctx.corpo.scuoti(k); };

  /* ---------------- i suoni fatti qui ---------------- */
  const AC = ctx.listener.context, uscita = () => (ctx.listener.getInput ? ctx.listener.getInput() : AC.destination);
  function fanfara() {
    try { const t0 = AC.currentTime + 0.05; [[392, 0], [523.25, 0.15], [659.25, 0.3], [783.99, 0.48], [1046.5, 0.48]].forEach(([fr, dt], i) => { const o = AC.createOscillator(), gn = AC.createGain(), f = AC.createBiquadFilter(); o.type = i < 3 ? 'square' : 'sawtooth'; o.frequency.value = fr; f.type = 'lowpass'; f.frequency.value = 2200; const L = i >= 3 ? 1.8 : 0.42; gn.gain.setValueAtTime(0.0001, t0 + dt); gn.gain.exponentialRampToValueAtTime(i >= 3 ? 0.06 : 0.07, t0 + dt + 0.02); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dt + L); o.connect(f).connect(gn).connect(uscita()); o.start(t0 + dt); o.stop(t0 + dt + L + 0.05); }); } catch (e) { }
  }
  let ronzio = null;
  function ronza(si) {
    try {
      if (si && !ronzio) { const o = AC.createOscillator(), o2 = AC.createOscillator(), f = AC.createBiquadFilter(), gn = AC.createGain(); o.type = 'square'; o.frequency.value = 95; o2.type = 'sawtooth'; o2.frequency.value = 191; f.type = 'lowpass'; f.frequency.value = 700; gn.gain.value = 0.0001; gn.gain.exponentialRampToValueAtTime(0.035, AC.currentTime + 0.2); o.connect(f); o2.connect(f); f.connect(gn).connect(uscita()); o.start(); o2.start(); ronzio = { o, o2, f, gn }; }
      if (!si && ronzio) { const r = ronzio; ronzio = null; r.gn.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + 0.15); r.o.stop(AC.currentTime + 0.2); r.o2.stop(AC.currentTime + 0.2); }
    } catch (e) { }
  }
  const rumore = (() => { try { const b = AC.createBuffer(1, AC.sampleRate * 2, AC.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; } catch (e) { return null; } })();
  function ruggito(vol = 0.5, dur = 2) {   // il gigante: un motore che urla, ferro e vapore
    try { const t0 = AC.currentTime, o = AC.createOscillator(), n = AC.createBufferSource(), f = AC.createBiquadFilter(), gn = AC.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(70, t0); o.frequency.exponentialRampToValueAtTime(38, t0 + dur); n.buffer = rumore; n.loop = true; f.type = 'lowpass'; f.frequency.setValueAtTime(900, t0); f.frequency.exponentialRampToValueAtTime(160, t0 + dur); gn.gain.setValueAtTime(0.0001, t0); gn.gain.exponentialRampToValueAtTime(vol, t0 + 0.12); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + dur); o.connect(f); n.connect(f); f.connect(gn).connect(uscita()); o.start(t0); n.start(t0); o.stop(t0 + dur + 0.05); n.stop(t0 + dur + 0.05); } catch (e) { }
  }
  function sfiato(vol = 0.2) {   // il vapore di una valvola rotta
    try { const t0 = AC.currentTime, n = AC.createBufferSource(), f = AC.createBiquadFilter(), gn = AC.createGain(); n.buffer = rumore; f.type = 'highpass'; f.frequency.value = 2400; gn.gain.setValueAtTime(vol, t0); gn.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.6); n.connect(f).connect(gn).connect(uscita()); n.start(t0); n.stop(t0 + 1.7); } catch (e) { }
  }

  /* ---------------- l'aspetto: il lavoro in alto a sinistra, il cerchio del sabotaggio, la barra del boss, il cartello LIBERA ---------------- */
  if (!document.getElementById('kaoss-lavori')) {
    const st = document.createElement('style'); st.id = 'kaoss-lavori';
    st.textContent = `
    .kl-hud { position: fixed; left: max(14px, env(safe-area-inset-left)); top: 150px; z-index: 13; display: none; pointer-events: none; font: 600 13px Inconsolata, Consolas, monospace; color: #f4ecd8; text-shadow: 0 1px 3px #000; max-width: min(300px, 46vw); padding: 8px 12px 9px 12px; border-left: 2px solid #8aff6a; background: linear-gradient(90deg, rgba(8,20,8,.62), rgba(8,20,8,0)); }
    .kl-hud .kl-et { font-size: 10px; letter-spacing: .26em; color: #9aff7a; opacity: .9; }
    .kl-hud .kl-nome { font: 400 16px/1.15 "Arial Black", Arial, sans-serif; letter-spacing: -.01em; margin: 3px 0 4px; }
    .kl-hud .kl-passo { font-weight: 400; font-size: 12.5px; line-height: 1.35; opacity: .84; }
    .kl-hud .kl-dist { margin-top: 5px; color: #ffe27a; font-size: 12.5px; display: flex; align-items: center; gap: 7px; }
    .kl-hud .kl-freccia { display: inline-block; width: 0; height: 0; border-left: 6px solid transparent; border-right: 6px solid transparent; border-bottom: 13px solid #ffe27a; transform-origin: 50% 60%; filter: drop-shadow(0 0 3px rgba(0,0,0,.8)); }
    .kl-hud.nuovo { animation: klNuovo 1.4s ease-out; }
    @keyframes klNuovo { 0% { background: rgba(120,255,110,.5); transform: translateX(-10px); } 100% { transform: none; } }
    .kl-cerchio { position: fixed; left: 50%; top: 50%; width: 118px; height: 118px; margin: -59px 0 0 -59px; z-index: 14; display: none; pointer-events: none; }
    .kl-cerchio svg { width: 100%; height: 100%; transform: rotate(-90deg); overflow: visible; }
    .kl-cerchio .kl-cl { position: absolute; left: 50%; top: calc(100% + 6px); transform: translateX(-50%); white-space: nowrap; font: 700 12px Inconsolata, Consolas, monospace; letter-spacing: .2em; color: #ffe27a; text-shadow: 0 1px 4px #000; }
    .kl-boss { position: fixed; left: 50%; top: max(58px, calc(env(safe-area-inset-top) + 50px)); transform: translateX(-50%); width: min(560px, 64vw); z-index: 14; display: none; pointer-events: none; text-align: center; font-family: Inconsolata, Consolas, monospace; color: #f4ecd8; text-shadow: 0 1px 4px #000; }
    .kl-boss b { display: block; font: 400 clamp(15px, 2vw, 22px)/1 "Arial Black", Arial, sans-serif; letter-spacing: .08em; color: #ff5a3a; text-shadow: 2px 0 rgba(0,190,255,.25), -2px 0 rgba(255,0,90,.4), 0 2px 8px #000; }
    .kl-boss .kl-barra { position: relative; height: 10px; margin: 7px 0 4px; background: rgba(20,6,4,.8); border: 1px solid rgba(255,120,80,.5); box-shadow: 0 0 14px rgba(255,60,20,.35); overflow: hidden; }
    .kl-boss .kl-vita { position: absolute; inset: 0; transform-origin: 0 50%; background: linear-gradient(90deg, #8a1a0a, #ff5a1a 70%, #ffc040); transition: transform .12s; }
    .kl-boss .kl-ombra { position: absolute; inset: 0; transform-origin: 0 50%; background: rgba(255,230,200,.55); transition: transform .9s .25s; }
    .kl-boss .kl-tacche { position: absolute; inset: 0; background: repeating-linear-gradient(90deg, transparent 0 calc(33.33% - 1px), rgba(0,0,0,.8) calc(33.33% - 1px) 33.33%); }
    .kl-boss small { font-size: 11.5px; opacity: .72; letter-spacing: .08em; }
    .kl-libera { position: fixed; left: 0; right: 0; top: 34%; z-index: 16; display: none; pointer-events: none; text-align: center; padding: 22px 0 20px; background: linear-gradient(90deg, rgba(6,18,6,0), rgba(6,18,6,.86) 18%, rgba(6,18,6,.86) 82%, rgba(6,18,6,0)); border-top: 1px solid rgba(140,255,120,.25); border-bottom: 1px solid rgba(140,255,120,.25); }
    .kl-libera.on { display: block; animation: klLibera 5.2s cubic-bezier(.2,.8,.2,1) forwards; }
    .kl-libera .kl-sopra { font: 700 12px Inconsolata, Consolas, monospace; letter-spacing: .5em; color: #9aff7a; opacity: .85; }
    .kl-libera .kl-tit { font: 400 clamp(30px, 6.6vw, 78px)/1 "Arial Black", "Helvetica Neue", Arial, sans-serif; letter-spacing: -.02em; color: #d8ffc8; margin: 8px 0 8px; text-shadow: 4px 0 rgba(0,190,255,.3), -4px 0 rgba(255,0,90,.42), 0 0 30px rgba(120,255,100,.45); animation: klGlitch .18s steps(2) 6; }
    .kl-libera .kl-sotto { font: 400 15px Inconsolata, Consolas, monospace; color: #f4ecd8; opacity: .85; letter-spacing: .04em; }
    @keyframes klLibera { 0% { opacity: 0; transform: scaleY(.2); } 7% { opacity: 1; transform: none; } 86% { opacity: 1; } 100% { opacity: 0; } }
    @keyframes klGlitch { 0% { transform: translate(-6px, 0) skewX(-8deg); } 50% { transform: translate(5px, 0) skewX(6deg); } 100% { transform: none; } }
    .kl-viaggia { position: fixed; left: 50%; bottom: max(150px, calc(env(safe-area-inset-bottom) + 150px)); transform: translateX(-50%); z-index: 14; display: none; padding: 9px 16px; border-radius: 22px; font: 700 13px Inconsolata, Consolas, monospace; letter-spacing: .12em; color: #ffe9a8; background: rgba(40,30,6,.55); border: 1.5px solid rgba(255,210,74,.7); box-shadow: 0 0 16px rgba(255,190,40,.3); touch-action: none; user-select: none; -webkit-user-select: none; cursor: pointer; }
    .kl-mappa { position: fixed; inset: 0; z-index: 41; display: none; align-items: center; justify-content: center; flex-direction: column; gap: 10px; background: rgba(6,4,3,.78); font-family: Inconsolata, Consolas, monospace; color: #f4ecd8; touch-action: none; user-select: none; -webkit-user-select: none; }
    .kl-mappa canvas { max-width: 94vw; max-height: 74vh; box-shadow: 0 0 0 1px rgba(255,210,74,.5), 0 0 40px #000; cursor: pointer; }
    .kl-mappa b { font: 400 22px "Arial Black", Arial, sans-serif; letter-spacing: .04em; color: #ffd24a; }
    .kl-mappa .kl-chiudi { padding: 8px 18px; border: 1px solid rgba(235,228,209,.35); cursor: pointer; font-size: 14px; }
    .kl-negozio { position: fixed; inset: 0; z-index: 40; display: none; align-items: center; justify-content: center; background: rgba(4,8,4,.62); font-family: Inconsolata, Consolas, monospace; }
    .kl-negozio > div { width: min(520px, 94vw); max-height: 86vh; overflow: auto; background: linear-gradient(160deg, rgba(10,22,10,.97), rgba(6,10,6,.97)); border: 1px solid rgba(120,255,90,.4); border-radius: 10px; padding: 18px; color: #e8f0d8; box-shadow: 0 0 0 1px rgba(0,0,0,.6), 0 0 50px rgba(90,255,60,.18), 0 10px 40px #000; }
    .kl-negozio h4 { margin: 0; font: 400 26px "Arial Black", Arial, sans-serif; color: #9aff5a; letter-spacing: .04em; text-shadow: 0 0 18px rgba(120,255,80,.55); }
    .kl-negozio button { all: unset; box-sizing: border-box; cursor: pointer; display: flex; justify-content: space-between; gap: 10px; width: 100%; margin-top: 8px; padding: 11px 14px; border: 1px solid rgba(200,240,180,.28); border-radius: 7px; background: rgba(255,255,255,.035); font-size: 14px; touch-action: manipulation; }
    .kl-negozio button:hover { border-color: #9aff5a; background: rgba(120,255,80,.1); }
    .kl-negozio button[disabled] { opacity: .4; cursor: default; }
    `;
    document.head.appendChild(st);
  }
  const hud = document.createElement('div'); hud.className = 'kl-hud';
  hud.innerHTML = '<div class="kl-et">◆ LAVORO</div><div class="kl-nome"></div><div class="kl-passo"></div><div class="kl-dist"><span class="kl-freccia"></span><span class="kl-m"></span></div>';
  if (telefono) { hud.style.fontSize = '11px'; hud.style.maxWidth = 'min(230px, 52vw)'; }
  document.body.appendChild(hud);
  const $h = c => hud.querySelector('.kl-' + c);
  const cerchio = document.createElement('div'); cerchio.className = 'kl-cerchio';
  cerchio.innerHTML = '<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="44" fill="none" stroke="rgba(0,0,0,.55)" stroke-width="9"/><circle cx="50" cy="50" r="44" fill="none" stroke="rgba(255,226,122,.25)" stroke-width="6"/><circle class="kl-arco" cx="50" cy="50" r="44" fill="none" stroke="#ffe27a" stroke-width="6" stroke-linecap="round" stroke-dasharray="276.5" stroke-dashoffset="276.5" style="filter:drop-shadow(0 0 6px rgba(255,200,60,.8))"/></svg><div class="kl-cl"></div>';
  document.body.appendChild(cerchio);
  const arco = cerchio.querySelector('.kl-arco'), arcoL = cerchio.querySelector('.kl-cl');
  const barra = document.createElement('div'); barra.className = 'kl-boss';
  barra.innerHTML = '<b>IL GIGANTE DI EDWARD</b><div class="kl-barra"><div class="kl-ombra"></div><div class="kl-vita"></div><div class="kl-tacche"></div></div><small>davanti: l\'occhio e la fornace · quando alza il martello giragli dietro, alle valvole che bruciano · e salta l\'onda</small>';
  document.body.appendChild(barra);
  const banda = document.createElement('div'); banda.className = 'kl-libera';
  banda.innerHTML = '<div class="kl-sopra">LUOGO LIBERATO</div><div class="kl-tit"></div><div class="kl-sotto"></div>';
  document.body.appendChild(banda);
  function libera(titolo, sotto, sopra = 'LUOGO LIBERATO') {
    banda.querySelector('.kl-sopra').textContent = sopra; banda.querySelector('.kl-tit').textContent = titolo; banda.querySelector('.kl-sotto').textContent = sotto;
    banda.classList.remove('on'); void banda.offsetWidth; banda.classList.add('on'); fanfara();
    clearTimeout(banda._t); banda._t = setTimeout(() => banda.classList.remove('on'), 5300);
  }

  /* ---------------- i lavori ---------------- */
  const LAVORI = {
    faro: { nome: 'Il faro del campanile', luogo: 'la chiesa', premio: 12, chi: 'il robot', testo: 'il faro della chiesa ti cerca e chiama i droni. alla base del campanile c\'è la centralina che lo tiene acceso: sabotala.', libero: 'LA CHIESA È LIBERA', dopo: 'il faro è spento. i droni non ti vedono più dal campanile' },
    schermo: { nome: 'Lo schermo gigante', luogo: 'la piazza', premio: 16, chi: 'il robot', testo: 'lo schermo ipnotizza le margherite e le tiene in piazza. lo tengono acceso tre ripetitori: abbattili a colpi d\'arma.', libero: 'LA PIAZZA È LIBERA', dopo: 'lo schermo è morto. in piazza non arriva più nessuno' },
    nido: { nome: 'Il nido', luogo: 'le fogne', premio: 14, chi: 'un biglietto bagnato', testo: 'sotto il mercato, nelle fogne, c\'è il nido: tre bozzoli. bruciali, e dai tombini non salirà più niente.', libero: 'LE FOGNE SONO LIBERE', dopo: 'il nido brucia. dai tombini non sale più niente' },
    edward: { nome: 'L\'ultimo gigante', luogo: 'la Edward Industries', premio: 40, chi: 'il robot', testo: 'nella sala dei giganti della Edward Industries, davanti alle fornaci, dorme l\'ultimo gigante: è lui il padrone di casa. svegliato, distrugge tutto. abbattilo: le valvole e l\'occhio sono i punti deboli.', libero: 'LA EDWARD INDUSTRIES È LIBERA', dopo: 'il gigante è caduto. le ciminiere si spengono' }
  };
  const ORDINE = ['faro', 'schermo', 'nido', 'edward'];
  const fatto = id => S.lavori[id] === 'fatto', dato = id => S.lavori[id] === 'dato';
  // il prossimo lavoro che il robot offre: uno alla volta; il gigante solo dopo faro e schermo
  const offerto = () => ORDINE.find(id => !S.lavori[id] && (id !== 'edward' || (fatto('faro') && fatto('schermo'))) && (id !== 'nido' || fatto('faro')));
  function dai(id, da) {
    if (S.lavori[id]) return;
    S.lavori[id] = 'dato'; S.lavoro = id; salva();
    const L = LAVORI[id]; say('nuovo lavoro · ' + L.nome.toLowerCase() + ': ' + L.testo);
    A.suono('carrello', 0.5); aggiornaHud(true);
  }
  function compiuto(id) {
    if (fatto(id)) return;
    S.lavori[id] = 'fatto'; const L = LAVORI[id];
    S.liberi[id] = true; S.teste += L.premio; if (S.lavoro === id) S.lavoro = ORDINE.find(k => dato(k)) || null;
    salva(); A.suono('carrello', 0.7); libera(L.libero, L.dopo + ' · +' + L.premio + ' teste di margherita');
    setTimeout(() => { const o = offerto(); if (o && !fatto(o)) say('il robot della piazza ha un altro lavoro per te'); else if (ORDINE.every(fatto)) say('la città è libera. l\'occhio guarda ancora, ma nessuno ha più paura'); }, 6000);
    aggiornaHud(true);
  }

  /* ---------------- 1. IL FARO: la centralina alla base del campanile ---------------- */
  const ferroM = new THREE.MeshStandardMaterial({ color: 0x3e4a40, roughness: 0.55, metalness: 0.65 });
  const scuroM = new THREE.MeshStandardMaterial({ color: 0x16181a, roughness: 0.6, metalness: 0.5 });
  const cavoM = new THREE.MeshStandardMaterial({ color: 0x0c0c0c, roughness: 0.7 });
  const spiaR = new THREE.MeshStandardMaterial({ color: 0x300000, emissive: 0xff2a14, emissiveIntensity: 2.4, toneMapped: false });
  const spiaV = new THREE.MeshStandardMaterial({ color: 0x002a00, emissive: 0x4aff3a, emissiveIntensity: 2.4, toneMapped: false });
  const cartello = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 128; const f = c.getContext('2d'); f.fillStyle = '#e8c020'; f.beginPath(); f.moveTo(64, 8); f.lineTo(122, 116); f.lineTo(6, 116); f.closePath(); f.fill(); f.lineWidth = 7; f.strokeStyle = '#111'; f.stroke(); f.fillStyle = '#111'; f.beginPath(); f.moveTo(72, 34); f.lineTo(48, 78); f.lineTo(64, 78); f.lineTo(54, 104); f.lineTo(82, 62); f.lineTo(66, 62); f.lineTo(76, 34); f.closePath(); f.fill(); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  const pC = trova(-9.2, -15.45, 2.5);
  const centralina = new THREE.Group(); centralina.position.set(pC.x, terra(pC.x, pC.z), pC.z - 0.32); g.add(centralina);
  { const corpo = new THREE.Mesh(new RoundedBoxGeometry(0.9, 1.5, 0.42, 2, 0.04), ferroM); corpo.position.y = 0.95; centralina.add(corpo);
    const anta = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.36, 0.03), ferroM); anta.position.set(0, 0.95, 0.22); centralina.add(anta); centralina.userData.anta = anta;
    const piede = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.2, 0.48), scuroM); piede.position.y = 0.1; centralina.add(piede);
    const seg = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshStandardMaterial({ map: cartello, roughness: 0.6, transparent: true, alphaTest: 0.5 })); seg.position.set(0, 1.28, 0.24); centralina.add(seg);
    const spia = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), spiaR); spia.position.set(0.3, 1.58, 0.2); centralina.add(spia); centralina.userData.spia = spia;
    for (let k = 0; k < 4; k++) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.02), scuroM); l.position.set(0, 0.55 + k * 0.06, 0.24); centralina.add(l); }   // le feritoie
    centralina.traverse(o => { if (o.isMesh) o.castShadow = !!hi; }); }
  colliders.push({ x: pC.x, z: pC.z - 0.32, w: 1.0, d: 0.55 });
  // il cavo: dalla centralina su per il campanile fino al faro (cosi' si capisce cosa tiene acceso cosa)
  if (LAVORI_ON) { const F = faro.pos, base = centralina.position, zT = -16.12;
    const CX = F.x + 0.5;   // sulla faccia della torre, prima del contrafforte della facciata
    const punti = [V3(base.x, base.y + 1.6, base.z), V3(base.x, base.y + 2.2, zT + 0.02), V3(CX, 3.2, zT + 0.02), V3(CX, 12, zT + 0.02), V3(CX, 24.6, zT + 0.02), V3(F.x + 0.3, F.y - 0.3, F.z + 0.6)];
    const curva = new THREE.CatmullRomCurve3(punti, false, 'catmullrom', 0.2);
    const tubo = new THREE.Mesh(new THREE.TubeGeometry(curva, 90, 0.045, 6, false), cavoM); tubo.raycast = () => { }; g.add(tubo); centralina.userData.cavo = tubo;
    for (let y = 4; y < 24; y += 2.4) { const fasc = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.05, 0.06), ferroM); fasc.position.set(CX, y, zT + 0.04); fasc.raycast = () => { }; g.add(fasc); } }
  const sab = { t: 0, on: false, fine: false, DUR: 7, scintT: 0 };
  centralina.traverse(o => { if (o.isMesh) interact.push({ mesh: o, label: 'la centralina del faro · sabotala', view: null, action: () => {
    if (faro.spento) { say('la centralina è bruciata. il faro non si riaccende'); return; }
    if (!S.lavori.faro) dai('faro');
    if (sab.on) return;
    sab.on = true; sab.t = Math.max(0, sab.t); say('sabotaggio · strappi i fili uno a uno. resta vicino alla centralina finché non salta tutto: il faro ti vede');
    faro.cerca && faro.cerca(); centralina.userData.anta.rotation.y = -1.6; centralina.userData.anta.position.set(-0.4, 0.95, 0.6);
    for (let k = 0; k < 2; k++) { const p = trova(pC.x + 6 - k * 12, pC.z + 6, 3); O.nuova(seme++, { x: p.x, z: p.z }, 'scatto', { scatto: 1.4 + k * 0.6 }); }
  } }); });
  function aggiornaFaro(dt) {
    if (!LAVORI_ON) return;
    centralina.userData.spia.material = (Math.sin(performance.now() / 160) > 0 || faro.spento) ? (faro.spento ? scuroM : spiaR) : scuroM;
    if (!sab.on || faro.spento) return;
    const d = vicino(centralina.position.x, centralina.position.z + 0.5);
    if (d < 2.6 && !A.morto) { sab.t += dt; ronza(true); if ((sab.scintT -= dt) <= 0) { sab.scintT = 0.08 + Math.random() * 0.25; E.emetti(V3(centralina.position.x + (Math.random() - 0.5) * 0.5, centralina.position.y + 0.7 + Math.random() * 0.7, centralina.position.z + 0.35), V3(0, 0.6, 1), 6, 1.8, COLORI.SCINTILLA, 0.6); if (Math.random() < 0.35) A.suono('caricatore', 0.25); } }
    else { ronza(false); if (d > 6 && sab.t > 0) { sab.t = Math.max(0, sab.t - dt * 0.5); } }
    mostraCerchio(sab.t / sab.DUR, d < 2.6 ? 'SABOTAGGIO' : 'TORNA ALLA CENTRALINA');
    if (sab.t >= sab.DUR) {
      sab.on = false; ronza(false); mostraCerchio(-1);
      const p = centralina.position; E.emetti(V3(p.x, p.y + 1, p.z + 0.3), V3(0, 1.4, 0.4), hi ? 70 : 40, 5, COLORI.SCINTILLA, 2.4); E.emetti(V3(p.x, p.y + 1.2, p.z), V3(0, 1, 0), 30, 1.6, COLORI.FUMO, 2.2);
      A.suono('esplosione', 0.7); scuoti(0.5);
      // la scarica sale lungo il cavo, e lassu' la lampada scoppia
      const F = faro.pos; setTimeout(() => { E.emetti(V3(F.x, F.y, F.z), V3(0, -0.5, 0.6), hi ? 90 : 50, 6, COLORI.SCINTILLA, 3); A.suono('esplosione', 0.5); faro.spegni(); compiuto('faro'); }, 900);
      centralina.userData.spia.material = scuroM;
    }
  }

  /* ---------------- 2. LO SCHERMO: tre ripetitori da abbattere ---------------- */
  const ripM = new THREE.MeshStandardMaterial({ color: 0x2a2c2e, roughness: 0.45, metalness: 0.8 });
  const parabM = new THREE.MeshStandardMaterial({ color: 0x9a9a94, roughness: 0.35, metalness: 0.6, side: THREE.DoubleSide });
  const lampoRM = new THREE.SpriteMaterial({ map: aloneT, color: 0xff2a14, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const ripetitori = [];
  function ripetitore(x, y, z, ry, k) {
    const gr = new THREE.Group(); gr.position.set(x, y, z); gr.rotation.y = ry; gr.scale.setScalar(k); g.add(gr);
    const parti = [];
    const box = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.55, 0.55, 2, 0.05), ripM); parti.push(box); gr.add(box);
    const par = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 8, 0, Math.PI * 2, 0, 1.0), parabM); par.rotation.x = Math.PI / 2; par.position.set(0, 0.2, 0.38); parti.push(par); gr.add(par);
    const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.03, 1.5, 6), ripM); ant.position.set(0.25, 1.0, 0); parti.push(ant); gr.add(ant);
    const piede = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.4, 0.3), ripM); piede.position.y = -0.45; parti.push(piede); gr.add(piede);
    const luce = new THREE.Sprite(lampoRM.clone()); luce.scale.setScalar(2.4 / Math.sqrt(k)); luce.position.set(0.25, 1.78, 0); luce.raycast = () => { }; gr.add(luce);
    const R = { gr, parti, luce, vita: 2.6, morto: false, x, y, z, t: Math.random() * 3, raggio: null };
    if (k < 1.2) {   // quello sul palo e' lontano dallo schermo: un raggio di segnale lo lega allo schermo, cosi' si capisce cosa alimenta
      const { SX, SYc, SH } = schermo, a = V3(x + 0.25, y + 1.78, z), b = V3(SX - 0.6, SYc - SH / 2 + 1.5, z + 2), lung = a.distanceTo(b);
      const rg = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, lung, 6, 1, true), new THREE.MeshBasicMaterial({ color: 0xff4a2a, transparent: true, opacity: 0.6, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
      rg.position.copy(a).add(b).multiplyScalar(0.5); rg.quaternion.setFromUnitVectors(V3(0, 1, 0), b.clone().sub(a).normalize()); rg.raycast = () => { }; g.add(rg); R.raggio = rg;
    }
    parti.forEach(m => { m.userData.missione = R; m.castShadow = !!hi; });
    ripetitori.push(R); return R;
  }
  { const { SX, SYc, SW, SH } = schermo;
    ripetitore(SX - 1.1, SYc + SH / 2 + 0.9, -SW * 0.28, -Math.PI / 2, 1.7);   // sul bordo dello schermo, in alto
    ripetitore(SX - 1.1, SYc - SH / 2 - 0.4, SW * 0.3, -Math.PI / 2, 1.4);     // sotto lo schermo, a destra
    ripetitore(5.5, 6.4, 9, Math.PI * 0.75, 1.0); }                             // sul palo degli altoparlanti
  if (schermo.spento) ripetitori.forEach(R => { R.morto = true; R.gr.visible = false; if (R.raggio) R.raggio.visible = false; });
  function colpisciRip(R, p, d, forza) {
    if (R.morto) return;
    if (!S.lavori.schermo) dai('schermo');
    R.vita -= forza; tmp.copy(p); g.worldToLocal(tmp);
    E.emetti(tmp.clone(), d.clone().negate(), 10, 2.6, COLORI.SCINTILLA, 0.7); A.suono('tonfo', 0.25);
    if (R.vita > 0) return;
    R.morto = true; E.emetti(tmp.clone(), V3(0, 1, 0), hi ? 50 : 30, 5, COLORI.SCINTILLA, 2.2); E.emetti(tmp.clone(), V3(0, 0.6, 0), 24, 1.6, COLORI.FUMO, 2);
    A.suono('esplosione', 0.6);
    R.parti.forEach(m => { const w = m.getWorldPosition(V3()), q = m.getWorldQuaternion(new THREE.Quaternion()); g.worldToLocal(w); R.gr.remove(m); m.position.copy(w); m.quaternion.copy(q); m.scale.setScalar(R.gr.scale.x); g.add(m); delete m.userData.missione; m.raycast = () => { }; E.lancia && E.lancia(m, V3((Math.random() - 0.5) * 4, 3 + Math.random() * 3, (Math.random() - 0.5) * 4), V3((Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9, (Math.random() - 0.5) * 9), true); });
    R.luce.visible = false; if (R.raggio) R.raggio.visible = false;
    const vivi = ripetitori.filter(q => !q.morto).length;
    if (vivi) say('un ripetitore giù. ne ' + (vivi === 1 ? 'manca uno' : 'mancano ' + vivi));
    else spegniSchermo();
  }
  let piazzaT = -1;
  function spegniSchermo() {
    say('lo schermo trema, sfrigola… e muore. le margherite che lo fissavano si girano verso di te');
    const { SX, SYc, SW, SH } = schermo;
    for (let k = 0; k < 8; k++) setTimeout(() => { E.emetti(V3(SX - 0.4, SYc + (Math.random() - 0.5) * SH * 0.8, (Math.random() - 0.5) * SW * 0.8), V3(-1, 0.4, 0), 40, 5, COLORI.SCINTILLA, 2.2); if (k % 3 === 0) A.suono('esplosione', 0.4); }, k * 160);
    setTimeout(() => {
      schermo.spegni(); scuoti(0.3);
      // chi lo fissava si sveglia; e dai lati ne arrivano altre
      O.nemici.forEach((n, i) => { if (!n.morto && n.stato === 'immobile' && Math.hypot(n.g.position.x - 12, n.g.position.z) < 14) n.svegliata = 0.3 + (i % 6) * 0.25; });
      for (let k = 0; k < (hi ? 4 : 3); k++) { const a = k / 4 * Math.PI * 2, p = trova(Math.cos(a) * 15, Math.sin(a) * 13, 4); O.nuova(seme++, p, 'scatto', { scatto: 1 + k * 0.4 }); }
      piazzaT = 2.5;
    }, 1400);
  }
  function aggiornaSchermo(dt, t) {
    ripetitori.forEach(R => { if (R.morto) return; R.t += dt; R.luce.material.opacity = Math.sin(R.t * 4) > 0 ? 0.95 : 0.12; if (R.raggio) R.raggio.material.opacity = 0.3 + 0.5 * (0.5 + 0.5 * Math.sin(R.t * 9)); });
    // la piazza e' libera quando lo schermo e' spento e nessuna margherita viva e' rimasta li'
    if (piazzaT > 0) { piazzaT -= dt; if (piazzaT <= 0) { piazzaT = 0.5; const vive = O.nemici.filter(n => !n.morto && Math.hypot(n.g.position.x - 4, n.g.position.z) < 24).length; if (!vive) { piazzaT = -1; compiuto('schermo'); } else if (!fatto('schermo')) aggiornaHud(); } }
  }

  /* ---------------- 3. IL NIDO: tre bozzoli nelle fogne ---------------- */
  const bozzM = new THREE.MeshStandardMaterial({ color: 0xd8c0b0, roughness: 0.55, emissive: 0x5a2a1a, emissiveIntensity: 0.5, transparent: true, opacity: 0.94 });
  const venaM = new THREE.MeshStandardMaterial({ color: 0x6a1a1a, roughness: 0.6 });
  const bruciatoM = new THREE.MeshStandardMaterial({ color: 0x120c0a, roughness: 0.95 });
  const fiammaM = new THREE.SpriteMaterial({ map: fiammaT, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const bozzoli = [[-49.2, 31.6], [-45.5, 35.8], [-41.6, 32.2]].map(([x, z], i) => {
    const p = trova(FX + x, z, 2.5), gr = new THREE.Group(); gr.position.set(p.x, 0, p.z); g.add(gr);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.5, 18, 14), bozzM.clone()); b.scale.set(0.9, 1.45, 0.9); b.position.y = 0.68; gr.add(b);
    for (let k = 0; k < 6; k++) { const v = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.018, 4, 18, Math.PI * 1.1), venaM); v.position.y = 0.68; v.rotation.set(Math.PI / 2 + (Math.random() - 0.5) * 0.4, k / 6 * Math.PI * 2, Math.PI / 2); v.scale.set(0.95, 1.5, 0.95); gr.add(v); }
    const radici = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.85, 0.12, 12), venaM); radici.position.y = 0.06; gr.add(radici);
    const fl = new THREE.Sprite(fiammaM); fl.scale.set(1.4, 2.4, 1); fl.position.y = 1.45; fl.visible = false; fl.raycast = () => { }; gr.add(fl);
    const B = { gr, b, fl, x: p.x, z: p.z, t: 0, brucia: 0, bruciato: false, ph: i * 1.7 };
    colliders.push({ x: p.x, z: p.z, w: 0.9, d: 0.9 });
    gr.traverse(o => { if (o.isMesh) interact.push({ mesh: o, label: 'un bozzolo · dagli fuoco', view: null, action: () => {
      if (B.bruciato || B.brucia > 0) return;
      if (!S.lavori.nido) dai('nido');
      B.brucia = 0.001; say('dai fuoco al bozzolo. resta lì: qualcosa dentro si muove');
    } }); });
    return B;
  });
  if (S.liberi.nido) bozzoli.forEach(B => { B.bruciato = true; B.b.material = bruciatoM; B.b.scale.multiplyScalar(0.7); });
  if (!LAVORI_ON) {   // via i pezzi delle quest: la centralina, i ripetitori, i bozzoli
    const via = o => { const i = colliders.indexOf(o); if (i >= 0) colliders.splice(i, 1); };
    g.remove(centralina); colliders.filter(c => Math.abs(c.x - pC.x) < 0.01 && Math.abs(c.z - (pC.z - 0.32)) < 0.01).forEach(via);
    ripetitori.forEach(R => { R.morto = true; g.remove(R.gr); if (R.raggio) g.remove(R.raggio); });
    bozzoli.forEach(B => { B.bruciato = true; g.remove(B.gr); colliders.filter(c => c.x === B.x && c.z === B.z).forEach(via); });
    for (let i = interact.length - 1; i >= 0; i--) { const l = interact[i].label; if (typeof l === 'string' && (l.indexOf('centralina del faro') >= 0 || l.indexOf('bozzolo') >= 0)) interact.splice(i, 1); }
  }
  function aggiornaNido(dt, t) {
    bozzoli.forEach(B => {
      if (!B.bruciato) { const k = 1 + Math.sin(t * 2.2 + B.ph) * 0.04; B.b.scale.set(0.9 * k, 1.45 / k, 0.9 * k); }
      if (B.brucia > 0 && !B.bruciato) {
        const d = vicino(B.x, B.z);
        if (d < 3) B.brucia += dt; else if (d > 7) B.brucia = Math.max(0.001, B.brucia - dt * 0.5);
        B.fl.visible = true; const kb = Math.min(1, B.brucia / 2.4); B.fl.scale.set((1.0 + kb * 0.8) + Math.sin(t * 13) * 0.15, (1.6 + kb * 1.4) + Math.sin(t * 17) * 0.3, 1); B.fl.position.y = 1.2 + kb * 0.5; B.b.material.emissive.setRGB(0.35 + kb * 0.65, 0.17 + kb * 0.25, 0.1); B.b.material.emissiveIntensity = 0.5 + kb * 2.2 + Math.sin(t * 21) * 0.3;   // il bozzolo si arroventa
        if (Math.random() < dt * 14) E.emetti(V3(B.x + (Math.random() - 0.5) * 0.6, 0.9, B.z + (Math.random() - 0.5) * 0.6), V3(0, 1, 0), 2, 1.2, COLORI.SCINTILLA, 0.5);
        mostraCerchio(B.brucia / 2.4, d < 3 ? 'BRUCIA' : 'TORNA AL BOZZOLO');
        if (B.brucia >= 2.4) {
          B.bruciato = true; B.brucia = 0; mostraCerchio(-1); B.b.material = bruciatoM; B.b.scale.multiplyScalar(0.72);
          E.emetti(V3(B.x, 0.8, B.z), V3(0, 1, 0), 40, 3.5, COLORI.ROSSO, 1.6); E.emetti(V3(B.x, 1, B.z), V3(0, 1, 0), 26, 1.4, COLORI.FUMO, 2);
          A.suono('urlo', 0.6); A.suono('carne', 0.8);
          const p = trova(B.x + 1.2, B.z, 2); O.nuova(seme++, { x: p.x, z: p.z }, 'scatto', { scatto: 0.5 });   // ne esce una, furiosa
          setTimeout(() => { B.fl.visible = false; }, 4000);
          const restano = bozzoli.filter(q => !q.bruciato).length;
          if (restano) say('il bozzolo si spacca e brucia. ' + (restano === 1 ? 'ne resta uno' : 'ne restano ' + restano));
          else setTimeout(() => compiuto('nido'), 2600);
        }
      } else if (!B.bruciato) B.fl.visible = false;
    });
  }

  /* ---------------- 4. L'ULTIMO GIGANTE (il boss della Edward) ---------------- */
  const ruggineT = (() => { const c = document.createElement('canvas'); c.width = c.height = 256; const f = c.getContext('2d'); f.fillStyle = '#6a4a38'; f.fillRect(0, 0, 256, 256); for (let i = 0; i < 1400; i++) { const v = Math.random(); f.fillStyle = v < 0.5 ? `rgba(${120 + Math.random() * 60 | 0},${50 + Math.random() * 30 | 0},${20 + Math.random() * 20 | 0},${0.1 + Math.random() * 0.3})` : `rgba(20,16,14,${0.05 + Math.random() * 0.25})`; const r = 1 + Math.random() * 7; f.beginPath(); f.arc(Math.random() * 256, Math.random() * 256, r, 0, 7); f.fill(); } for (let i = 0; i < 30; i++) { const x = Math.random() * 256; const gr = f.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, 'rgba(90,40,16,0)'); gr.addColorStop(1, 'rgba(90,40,16,.5)'); f.fillStyle = gr; f.fillRect(x, Math.random() * 120, 2 + Math.random() * 5, 256); } f.fillStyle = 'rgba(20,16,12,.55)'; for (let y = 16; y < 256; y += 64) for (let x = 16; x < 256; x += 32) { f.beginPath(); f.arc(x, y, 3, 0, 7); f.fill(); } const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; })();
  const strisceT = (() => { const c = document.createElement('canvas'); c.width = 128; c.height = 32; const f = c.getContext('2d'); f.fillStyle = '#d0a018'; f.fillRect(0, 0, 128, 32); f.fillStyle = '#141414'; for (let x = -32; x < 160; x += 32) { f.beginPath(); f.moveTo(x, 32); f.lineTo(x + 16, 32); f.lineTo(x + 32, 0); f.lineTo(x + 16, 0); f.closePath(); f.fill(); } f.fillStyle = 'rgba(60,30,10,.35)'; for (let i = 0; i < 80; i++) f.fillRect(Math.random() * 128, Math.random() * 32, 2 + Math.random() * 6, 1 + Math.random() * 3); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.set(6, 1); return t; })();
  const GM = {
    ruggine: new THREE.MeshStandardMaterial({ map: ruggineT, color: 0xc8a890, roughness: 0.78, metalness: 0.55, bumpMap: ruggineT, bumpScale: 1.2 }),
    acciaio: new THREE.MeshStandardMaterial({ color: 0x34383a, roughness: 0.42, metalness: 0.85 }),
    strisce: new THREE.MeshStandardMaterial({ map: strisceT, roughness: 0.6, metalness: 0.3 }),
    fornace: new THREE.MeshStandardMaterial({ color: 0x200800, emissive: 0xff5a14, emissiveIntensity: 2.2, toneMapped: false }),
    valvola: new THREE.MeshStandardMaterial({ color: 0x301000, emissive: 0xff9a1a, emissiveIntensity: 2.6, toneMapped: false }),
    rotta: new THREE.MeshStandardMaterial({ color: 0x1a1410, roughness: 0.9, metalness: 0.4 }),
    occhio: new THREE.MeshStandardMaterial({ color: 0x302810, emissive: 0xfff0c0, emissiveIntensity: 3.2, toneMapped: false }),
    spento: new THREE.MeshStandardMaterial({ color: 0x18140e, roughness: 0.3, metalness: 0.6 })
  };
  const PB = { x: PB_E.x, z: PB_E.z };   // dove dorme: nella sala dei giganti, davanti alle fornaci (edward.js)
  const boss = { stato: LAVORI_ON && fatto('edward') ? 'relitto' : 'dorme', vita: 1, VITA: hi ? 150 : 130, x: PB.x, z: PB.z, ry: Math.PI / 2, fase: 0, t: 0, att: 0, cd: 3, chiamate: 0, danno: 0, valvole: [], occhioV: 32, lampo: 0, cade: 0, attesa: 0 };
  const G = new THREE.Group(); g.add(G);
  const gp = {};
  {
    const m = (geo, mat, par, x = 0, y = 0, z = 0, punto = 'corpo') => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = !!hi; o.userData.missione = boss; o.userData.punto = punto; par.add(o); return o; };
    // le gambe: coscia corazzata, ginocchio a sfera, stinco a pistone, il piede con tre artigli
    gp.gambe = [-1, 1].map(l => {
      const anca = new THREE.Group(); anca.position.set(l * 1.3, 4.45, 0); G.add(anca);
      const co = new THREE.BoxGeometry(1.0, 2.2, 1.05); co.translate(0, -1.1, 0); m(co, GM.ruggine, anca);
      const pl = new THREE.BoxGeometry(1.1, 1.5, 0.18); pl.translate(0, -1.0, 0.6); m(pl, GM.acciaio, anca);
      const gin = new THREE.Group(); gin.position.y = -2.2; anca.add(gin);
      m(new THREE.SphereGeometry(0.58, 16, 12), GM.acciaio, gin);
      const st = new THREE.CylinderGeometry(0.44, 0.52, 1.75, 14); st.translate(0, -0.9, 0); m(st, GM.ruggine, gin);
      const pist = new THREE.CylinderGeometry(0.11, 0.11, 1.7, 8); pist.translate(0, -0.85, -0.62); m(pist, GM.acciaio, gin);
      const cav = new THREE.Group(); cav.position.y = -1.78; gin.add(cav);
      const pd = new RoundedBoxGeometry(1.5, 0.5, 2.3, 2, 0.12); pd.translate(0, -0.18, 0.3); m(pd, GM.acciaio, cav);
      for (let k = -1; k <= 1; k++) { const ar = new THREE.ConeGeometry(0.16, 0.62, 6); ar.rotateX(Math.PI / 2); ar.translate(k * 0.48, -0.3, 1.65); m(ar, GM.ruggine, cav); }
      return { anca, gin, cav, l };
    });
    // il bacino e la fascia gialla e nera
    m(new THREE.BoxGeometry(3.0, 1.0, 1.75), GM.ruggine, G, 0, 4.5, 0);
    m(new THREE.BoxGeometry(3.12, 0.28, 1.86), GM.strisce, G, 0, 5.05, 0);
    // il busto: una caldaia con la fornace davanti, le valvole dietro, il camino
    const busto = new THREE.Group(); busto.position.y = 5.1; G.add(busto); gp.busto = busto;
    m(new THREE.CylinderGeometry(1.78, 1.6, 3.1, 22), GM.ruggine, busto, 0, 1.6, 0);
    for (const y of [0.35, 1.6, 2.85]) m(new THREE.TorusGeometry(1.74 - y * 0.03, 0.09, 6, 30), GM.acciaio, busto, 0, y, 0).rotation.x = Math.PI / 2;
    m(new THREE.TorusGeometry(0.74, 0.13, 8, 26), GM.acciaio, busto, 0, 1.35, 1.66);
    gp.fornace = m(new THREE.CircleGeometry(0.66, 26), GM.fornace, busto, 0, 1.35, 1.64, 'fornace');
    for (let k = -2; k <= 2; k++) m(new THREE.BoxGeometry(0.06, 1.2, 0.06), GM.acciaio, busto, k * 0.24, 1.35, 1.7);
    gp.valvole = [[-1.0, 2.6, -1.42, 0.34], [1.0, 2.6, -1.42, 0.34], [0, 1.1, -1.66, 0.4]].map(([x, y, z, r]) => {
      const tubo = m(new THREE.CylinderGeometry(0.12, 0.12, 0.5, 8), GM.acciaio, busto, x, y, z + 0.18); tubo.rotation.x = Math.PI / 2;
      const v = m(new THREE.SphereGeometry(r, 16, 12), GM.valvola.clone(), busto, x, y, z - 0.12, 'valvola');
      const ghiera = m(new THREE.TorusGeometry(r + 0.04, 0.05, 6, 20), GM.acciaio, busto, x, y, z - 0.12);
      const V = { m: v, vita: 16, rotta: false, x, y, z, t: 0 }; v.userData.valvola = V; return V;
    });
    boss.valvole = gp.valvole;
    const camino = m(new THREE.CylinderGeometry(0.34, 0.42, 2.6, 12), GM.ruggine, busto, 0.7, 3.9, -0.95); gp.camino = camino;
    m(new THREE.TorusGeometry(0.38, 0.08, 6, 16), GM.acciaio, busto, 0.7, 5.2, -0.95).rotation.x = Math.PI / 2;
    // le spalle
    for (const l of [-1, 1]) m(new RoundedBoxGeometry(1.1, 0.95, 1.3, 2, 0.12), GM.acciaio, busto, l * 2.0, 2.75, 0);
    // la testa: piccola, piantata nel busto, con un occhio solo (una lampada da fabbrica nella gabbia)
    const testa = new THREE.Group(); testa.position.set(0, 3.25, 0.4); busto.add(testa); gp.testa = testa;
    m(new RoundedBoxGeometry(1.45, 1.0, 1.3, 2, 0.16), GM.acciaio, testa, 0, 0.45, 0);
    m(new THREE.BoxGeometry(1.5, 0.18, 1.36), GM.strisce, testa, 0, 0.98, 0);
    gp.occhio = m(new THREE.SphereGeometry(0.4, 18, 14), GM.occhio, testa, 0, 0.42, 0.62, 'occhio');
    m(new THREE.TorusGeometry(0.46, 0.05, 6, 22), GM.acciaio, testa, 0, 0.42, 0.72);
    for (let k = -1; k <= 1; k++) m(new THREE.BoxGeometry(0.04, 0.9, 0.04), GM.acciaio, testa, k * 0.22, 0.42, 0.85);
    // il braccio destro: il martello; il sinistro: la pressa
    gp.braccia = [1, -1].map(l => {
      const spalla = new THREE.Group(); spalla.position.set(l * 2.25, 2.5, 0); busto.add(spalla);
      const br = new THREE.BoxGeometry(0.72, 2.0, 0.72); br.translate(0, -1.0, 0); m(br, GM.ruggine, spalla);
      const gom = new THREE.Group(); gom.position.y = -2.0; spalla.add(gom);
      m(new THREE.SphereGeometry(0.44, 12, 10), GM.acciaio, gom);
      const av = new THREE.BoxGeometry(0.82, 1.8, 0.82); av.translate(0, -0.9, 0); m(av, GM.ruggine, gom);
      if (l > 0) { const mt = new THREE.CylinderGeometry(0.78, 0.78, 1.6, 18); mt.rotateX(Math.PI / 2); mt.translate(0, -2.1, 0.15); m(mt, GM.acciaio, gom); m(new THREE.CylinderGeometry(0.8, 0.8, 0.12, 18), GM.strisce, gom, 0, -2.1, 0.95).rotation.x = Math.PI / 2; }
      else { for (const s of [-1, 1]) { const pz = new THREE.BoxGeometry(0.18, 1.3, 0.9); pz.translate(s * 0.34, -2.2, 0); m(pz, GM.acciaio, gom); } }
      return { spalla, gom, l };
    });
    G.traverse(o => { if (o.isMesh && !o.userData.punto) { o.userData.missione = boss; o.userData.punto = 'corpo'; } });
  }
  // niente luci vere in piu' (sul telefono costano): l'occhio e la fornace brillano col bagliore (il bloom fa il resto)
  const luceOcchio = new THREE.Sprite(new THREE.SpriteMaterial({ map: aloneT, color: 0xfff0c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); luceOcchio.scale.setScalar(4.5); luceOcchio.raycast = () => { }; g.add(luceOcchio);
  Object.defineProperty(luceOcchio, 'intensity', { set(v) { this.material.opacity = Math.min(1, v / 16); }, get() { return this.material.opacity * 16; } });
  const luceFuoco = { position: V3(), intensity: 0 };
  const bc = { x: PB.x, z: PB.z, w: 3.6, d: 3.6 }; colliders.push(bc);
  const partiBoss = []; G.traverse(o => { if (o.isMesh) partiBoss.push(o); });
  function posaBoss() { G.position.set(boss.x, terra(boss.x, boss.z), boss.z); G.rotation.set(0, boss.ry, 0); bc.x = boss.x; bc.z = boss.z; }
  posaBoss();
  if (boss.stato === 'relitto') { D.ciminiere && D.ciminiere(false); G.rotation.x = 1.42; G.position.y -= 0.4; gp.occhio.material = GM.spento; gp.fornace.material = GM.spento; gp.valvole.forEach(V => { V.m.material = GM.rotta; }); bc.w = 4; bc.d = 9; bc.x = boss.x + Math.sin(boss.ry) * 4.5; bc.z = boss.z + Math.cos(boss.ry) * 4.5; }
  else { gp.occhio.material = GM.spento; }
  // l'onda del martello: un anello che corre per terra
  const ondaM = new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
  const onda = new THREE.Mesh(new THREE.RingGeometry(0.86, 1, 56), ondaM); onda.rotation.x = -Math.PI / 2; onda.visible = false; onda.raycast = () => { }; g.add(onda);
  const ond = { on: false, r: 0, x: 0, z: 0, preso: false };
  // la palla di fuoco della fornace
  const pallaM = new THREE.SpriteMaterial({ map: aloneT, color: 0xff7a1a, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false });
  const palle = [];
  const vitaEl = barra.querySelector('.kl-vita'), ombraEl = barra.querySelector('.kl-ombra');
  function barraBoss() { const k = Math.max(0, boss.vita); vitaEl.style.transform = `scaleX(${k})`; ombraEl.style.transform = `scaleX(${k})`; }

  function colpisciBoss(m, p, d, forza) {
    if (boss.stato === 'dorme') { sveglia(); }
    if (boss.stato === 'cade' || boss.stato === 'relitto' || boss.stato === 'sveglia') return;
    const punto = m.userData.punto; tmp.copy(p); g.worldToLocal(tmp);
    // tre fasi: le valvole (dietro) e l'occhio (davanti) sono i punti deboli; rotte le valvole, la fornace resta scoperta e fa male davvero
    let k = 0.35;
    if (punto === 'valvola') { const V = m.userData.valvola; if (!V.rotta) { k = 1.2; V.vita -= forza * 1.6; if (V.vita <= 0) rompiValvola(V); } else k = 0.4; }
    else if (punto === 'occhio') { if (boss.occhioV > 0) { k = 1.2; boss.occhioV -= forza * 1.4; if (boss.occhioV <= 0) accecato(); } else k = 0.4; }
    else if (punto === 'fornace') k = boss.valvole.every(q => q.rotta) ? 2.2 : 0.8;
    const danno = Math.min(boss.danno < 26 ? 26 - boss.danno : 0, forza * k);   // un tetto per fotogramma: una granata non lo stende da sola
    boss.danno += danno; boss.vita -= danno / boss.VITA; boss.lampo = 0.12;
    E.emetti(tmp.clone(), d.clone().negate(), k > 1 ? 18 : 8, k > 1 ? 3.4 : 2.2, COLORI.SCINTILLA, k > 1 ? 1 : 0.6);
    A.suono(k > 1 ? 'carne' : 'tonfo', k > 1 ? 0.6 : 0.3);
    barraBoss();
    if (boss.vita <= 0) muore();
    else if (boss.chiamate === 0 && boss.vita < 0.66) { boss.chiamate = 1; chiama(); }
    else if (boss.chiamate === 1 && boss.vita < 0.33) { boss.chiamate = 2; chiama(); }
  }
  function rompiValvola(V) {
    V.rotta = true; V.m.material = GM.rotta; sfiato(0.3); A.suono('esplosione', 0.5);
    const w = V.m.getWorldPosition(V3()); g.worldToLocal(w); E.emetti(w, V3(0, 1, -0.5), 50, 4, COLORI.SCINTILLA, 1.8);
    boss.vita -= 0.05; barraBoss(); ruggito(0.35, 1.2);
    say(boss.valvole.every(q => q.rotta) ? 'tutte le valvole sono rotte: adesso la fornace è scoperta' : 'una valvola salta: il vapore fischia');
  }
  function accecato() { gp.occhio.material = GM.spento; luceOcchio.intensity = 0; ruggito(0.5, 1.6); say('l\'occhio è spento: adesso tira a caso'); boss.vita -= 0.05; barraBoss(); }
  function chiama() {
    ruggito(0.55, 2.2); say('il gigante chiama aiuto: droni dal cielo, margherite dalle strade');
    M.chiamaDroni && M.chiamaDroni(V3(cam.x, cam.y, cam.z), hi ? 2 : 1);
    for (let k = 0; k < 3; k++) { const a = Math.random() * 6.28, p = trova(boss.x + Math.cos(a) * 9, boss.z + Math.sin(a) * 9, 4); O.nuova(seme++, { x: p.x, z: p.z }, 'scatto', { scatto: 0.8 + k * 0.4 }); }
  }
  function sveglia() {
    if (boss.stato !== 'dorme') return;
    boss.stato = 'sveglia'; boss.t = 0; boss.vita = 1; boss.chiamate = 0; boss.occhioV = 32; boss.valvole.forEach(V => { V.rotta = false; V.vita = 16; V.m.material = GM.valvola.clone(); });
    gp.occhio.material = GM.occhio; barra.style.display = 'block'; barraBoss();
    ruggito(0.7, 2.6); scuoti(0.6);
    if (LAVORI_ON && !S.lavori.edward) { S.lavori.edward = 'dato'; S.lavoro = 'edward'; salva(); aggiornaHud(true); }
    say('il gigante di Edward si sveglia. l\'occhio si accende, la fornace ruggisce');
  }
  function muore() {
    boss.stato = 'cade'; boss.cade = 0; barra.style.display = 'none'; ruggito(0.8, 3.2);
    gp.occhio.material = GM.spento; luceOcchio.intensity = 0;
    for (let k = 0; k < 7; k++) setTimeout(() => { const pp = partiBoss[(Math.random() * partiBoss.length) | 0].getWorldPosition(V3()); g.worldToLocal(pp); E.emetti(pp, V3(0, 1, 0), hi ? 50 : 30, 5, COLORI.SCINTILLA, 2.4); E.emetti(pp, V3(0, 0.8, 0), 20, 2, COLORI.FUMO, 2.4); A.suono('esplosione', 0.6); }, k * 260);
  }
  function lanciaPalla() {
    const w = gp.fornace.getWorldPosition(V3()); g.worldToLocal(w);
    const cieco = boss.occhioV <= 0, mira = V3(cam.x + (cieco ? (Math.random() - 0.5) * 9 : 0), terra(cam.x, cam.z) + 0.4, cam.z + (cieco ? (Math.random() - 0.5) * 9 : 0));
    const dir = mira.clone().sub(w), L = dir.length(), T = L / 15;   // un tiro a parabola: arriva in L/15 secondi
    const v = V3(dir.x / T, (dir.y + 0.5 * 9.8 * T * T) / T, dir.z / T);
    const s = new THREE.Sprite(pallaM); s.scale.setScalar(1.6); s.position.copy(w); s.raycast = () => { }; g.add(s);
    palle.push({ s, v, t: 0 }); A.suono('granata', 0.7); ruggito(0.25, 0.6);
  }
  function scoppia(p) {
    E.emetti(p.clone(), V3(0, 1.2, 0), hi ? 50 : 30, 5, COLORI.SCINTILLA, 2.4); E.emetti(p.clone(), V3(0, 0.8, 0), 22, 2, COLORI.FUMO, 2.2);
    A.suono('esplosione', Math.max(0.25, 1 - vicino(p.x, p.z) / 30));
    const d = Math.hypot(cam.x - p.x, cam.z - p.z, (cam.y - 1.0) - p.y); if (d < 3.6 && !A.morto) { A.danneggia(Math.round(28 * (1 - d / 3.6) + 6)); scuoti(0.5); }
    else if (d < 12) scuoti(0.2);
  }
  function aggiornaBoss(dt, t) {
    boss.danno = 0;
    if (boss.lampo > 0) boss.lampo -= dt;
    if (boss.stato === 'relitto') {   // il relitto: dopo un quarto d'ora la fabbrica lo rimette in piedi, e dorme di nuovo
      if (boss.rinasce > 0 && (boss.rinasce -= dt) <= 0) { boss.stato = 'dorme'; boss.x = PB.x; boss.z = PB.z; boss.ry = Math.PI / 2; G.rotation.set(0, boss.ry, 0); gp.braccia.forEach(B => { B.spalla.rotation.set(0, 0, 0); }); bc.w = bc.d = 3.6; posaBoss(); gp.occhio.material = GM.spento; D.ciminiere && D.ciminiere(true); }
      return;
    }
    const dx = cam.x - boss.x, dz = cam.z - boss.z, d = Math.hypot(dx, dz);
    if (boss.stato === 'dorme') {
      G.position.y = terra(boss.x, boss.z) - 0.05 + Math.sin(t * 0.6) * 0.03; gp.busto.rotation.x = 0.22; gp.testa.rotation.x = 0.35;   // dorme chino in avanti
      if (Math.random() < dt * 0.6) E.emetti(V3(boss.x + Math.sin(boss.ry) * -0.9, 10.4, boss.z + Math.cos(boss.ry) * -0.9), V3(0.3, 1, 0), 2, 0.6, COLORI.FUMO, 2.4);
      if (d < 34 && cam.x < -120) sveglia();
      return;
    }
    // la luce dell'occhio, la fornace che pulsa, il fumo dal camino
    const ow = gp.occhio.getWorldPosition(tmp2); g.worldToLocal(ow); luceOcchio.position.copy(ow); luceOcchio.intensity = boss.occhioV > 0 && boss.stato !== 'cade' ? 14 + Math.sin(t * 9) * 3 : 0;
    const carica = boss.att === 'fornace' ? Math.min(1, boss.t / 1.1) : 0;
    gp.fornace.material.emissiveIntensity = 2.2 + carica * 5 + Math.sin(t * 7) * 0.4 + (boss.lampo > 0 ? 3 : 0);
    if (Math.random() < dt * 5) { const cw = gp.camino.getWorldPosition(V3()); g.worldToLocal(cw); cw.y += 1.4; E.emetti(cw, V3(0.2, 1, 0), 2, 1.1, COLORI.FUMO, 2.4); }
    boss.valvole.forEach(V => { if (V.rotta && Math.random() < dt * 10) { const w = V.m.getWorldPosition(V3()); g.worldToLocal(w); E.emetti(w, V3(0, 0.6, -1), 2, 2.4, COLORI.POLVERE, 0.8); } else if (!V.rotta) V.m.material.emissiveIntensity = 2.6 + Math.sin(t * 6 + V.x) * 0.8 + (boss.lampo > 0 ? 3 : 0); });
    // le palle di fuoco in volo
    for (let i = palle.length - 1; i >= 0; i--) { const P = palle[i]; P.t += dt; P.v.y -= 9.8 * dt; P.s.position.addScaledVector(P.v, dt); P.s.scale.setScalar(1.5 + Math.sin(P.t * 30) * 0.2); if (Math.random() < dt * 30) E.emetti(P.s.position.clone(), V3(0, 0.3, 0), 1, 0.6, COLORI.SCINTILLA, 0.4); const p = P.s.position; luceFuoco.position.copy(p); luceFuoco.intensity = 22; if (p.y < terra(p.x, p.z) + 0.2 || Math.hypot(p.x - cam.x, p.z - cam.z, p.y - (cam.y - 0.8)) < 1.2 || P.t > 5) { scoppia(p); g.remove(P.s); palle.splice(i, 1); } }
    if (!palle.length) luceFuoco.intensity = Math.max(0, luceFuoco.intensity - dt * 80);
    // l'onda
    if (ond.on) {
      ond.r += dt * 13; onda.scale.setScalar(ond.r); onda.position.set(ond.x, terra(ond.x, ond.z) + 0.08, ond.z); ondaM.opacity = Math.max(0, 0.9 * (1 - ond.r / 16));
      const dp = Math.hypot(cam.x - ond.x, cam.z - ond.z);
      if (!ond.preso && Math.abs(dp - ond.r) < 0.9) { ond.preso = true; if (salto() < 0.35 && !A.morto) { A.danneggia(22); scuoti(0.8); const k = 1.4 / Math.max(0.5, dp), nx = cam.x + (cam.x - ond.x) * k, nz = cam.z + (cam.z - ond.z) * k; if (libero(nx, nz)) { ctx.camera.position.x = nx; ctx.camera.position.z = nz; } say('l\'onda ti prende. salta quando batte il martello'); } else scuoti(0.25); }
      if (ond.r > 16) { ond.on = false; onda.visible = false; }
    }
    if (boss.stato === 'sveglia') {   // si raddrizza, l'occhio si accende
      boss.t += dt; const k = Math.min(1, boss.t / 2.6), e = k * k * (3 - 2 * k);
      gp.busto.rotation.x = 0.22 * (1 - e); gp.testa.rotation.x = 0.35 * (1 - e) + Math.sin(boss.t * 20) * 0.03 * (1 - k);
      G.position.y = terra(boss.x, boss.z) + e * 0.05;
      if (k >= 1) { boss.stato = 'combatte'; boss.cd = 1.5; }
      return;
    }
    if (boss.stato === 'cade') {
      boss.cade += dt; const k = Math.min(1, boss.cade / 2.4), e = k * k * k;
      G.rotation.x = e * 1.42; G.position.y = terra(boss.x, boss.z) - e * 0.4;
      gp.braccia.forEach(B => { B.spalla.rotation.x = -e * 1.2; });
      if (k >= 1 && boss.stato === 'cade') {
        boss.stato = 'relitto'; scuoti(1); A.suono('esplosione', 1); ruggito(0.4, 1);
        const fx = boss.x + Math.sin(boss.ry) * 6, fz = boss.z + Math.cos(boss.ry) * 6;
        E.emetti(V3(fx, 0.5, fz), V3(0, 1, 0), hi ? 120 : 60, 6, COLORI.POLVERE, 3.2); E.emetti(V3(fx, 1, fz), V3(0, 1, 0), 40, 2.4, COLORI.FUMO, 3);
        bc.w = 4; bc.d = 9; bc.x = boss.x + Math.sin(boss.ry) * 4.5; bc.z = boss.z + Math.cos(boss.ry) * 4.5;
        MV.lasciaTesta(boss.x + 2, boss.z + 2, 12);
        D.ciminiere && D.ciminiere(false);
        if (LAVORI_ON) setTimeout(() => compiuto('edward'), 1600); else { S.teste += 40; MV.premio('IL GIGANTE DI EDWARD È CADUTO', '+40 teste di margherita · le ciminiere si spengono'); boss.rinasce = 900; }
      }
      return;
    }
    // COMBATTE: se te ne vai lontano, torna a dormire (e guarisce)
    if (d > 90 || cam.x > -110) { boss.attesa += dt; if (boss.attesa > 8) { boss.stato = 'dorme'; boss.att = 0; barra.style.display = 'none'; boss.x = PB.x; boss.z = PB.z; posaBoss(); gp.occhio.material = GM.spento; luceOcchio.intensity = 0; } return; } else boss.attesa = 0;
    // si gira verso di te
    const vuole = Math.atan2(dx, dz); let da = Math.atan2(Math.sin(vuole - boss.ry), Math.cos(vuole - boss.ry));
    boss.ry += THREE.MathUtils.clamp(da, -1, 1) * dt * (boss.att ? 0.5 : 1.3);
    boss.cd -= dt;
    if (!boss.att) {
      if (boss.cd <= 0 && d < 8.5 && Math.abs(da) < 0.6) { boss.att = 'martello'; boss.t = 0; ruggito(0.3, 0.8); }
      else if (boss.cd <= 0 && d > 10 && d < 46) { boss.att = 'fornace'; boss.t = 0; }
      else if (d > 7) {   // cammina verso di te
        const sp = 1.6 * dt, nx = boss.x + Math.sin(boss.ry) * sp, nz = boss.z + Math.cos(boss.ry) * sp;
        bc.x = 1e5; const ok = libero(nx, nz) && libero(nx + Math.sin(boss.ry) * 1.6, nz + Math.cos(boss.ry) * 1.6); bc.x = boss.x;
        if (ok) { boss.x = nx; boss.z = nz; const f0 = boss.fase; boss.fase += dt * 2.3; if (Math.floor(f0 / Math.PI) !== Math.floor(boss.fase / Math.PI)) { const v = Math.max(0, 1 - d / 40); A.suono('tonfo', 0.25 + v * 0.6); scuoti(v * 0.35); E.emetti(V3(boss.x, 0.2, boss.z), V3(0, 0.5, 0), 8, 1.6, COLORI.POLVERE, 1.4); } }
      }
    } else boss.t += dt;
    // l'attacco del martello: lo alza (1 s), lo sbatte, l'onda corre
    const BM = gp.braccia[0];
    if (boss.att === 'martello') {
      const T1 = 1.05, T2 = 1.25;
      if (boss.t < T1) { const k = boss.t / T1; BM.spalla.rotation.x = -2.7 * k * k; BM.gom.rotation.x = -0.4 * k; gp.busto.rotation.x = -0.12 * k; }
      else if (boss.t < T2) { const k = (boss.t - T1) / (T2 - T1); BM.spalla.rotation.x = -2.7 + 3.4 * k; BM.gom.rotation.x = -0.4 + 0.4 * k; gp.busto.rotation.x = -0.12 + 0.3 * k; }
      else if (!ond.on && boss.t < T2 + 0.1) {
        ond.on = true; ond.preso = false; ond.r = 0.5; onda.visible = true;
        ond.x = boss.x + Math.sin(boss.ry) * 3.8 + Math.cos(boss.ry) * 1.6; ond.z = boss.z + Math.cos(boss.ry) * 3.8 - Math.sin(boss.ry) * 1.6;
        A.suono('esplosione', 0.9); scuoti(Math.max(0.3, 1 - d / 20)); E.emetti(V3(ond.x, 0.3, ond.z), V3(0, 1, 0), hi ? 60 : 30, 4, COLORI.POLVERE, 2.6);
      }
      if (boss.t > 2.2) { boss.att = 0; boss.cd = 1.4 + Math.random() * 1.2; }
    } else if (boss.att === 'fornace') {
      gp.busto.rotation.x = -0.08 * Math.min(1, boss.t / 1.1);
      if (boss.t > 1.1 && !boss.tirato) { boss.tirato = true; lanciaPalla(); if (boss.vita < 0.5) setTimeout(() => { if (boss.stato === 'combatte') lanciaPalla(); }, 420); }
      if (boss.t > 1.8) { boss.att = 0; boss.tirato = false; boss.cd = 2.4 + Math.random() * 1.6; }
    } else {
      BM.spalla.rotation.x += (-Math.sin(boss.fase) * 0.3 - BM.spalla.rotation.x) * Math.min(1, dt * 4); BM.gom.rotation.x *= 1 - Math.min(1, dt * 4); gp.busto.rotation.x *= 1 - Math.min(1, dt * 3);
    }
    gp.braccia[1].spalla.rotation.x = Math.sin(boss.fase) * 0.3;
    // le gambe
    gp.gambe.forEach((L, i) => { const f = boss.fase + i * Math.PI; L.anca.rotation.x = Math.sin(f) * 0.32; L.gin.rotation.x = -Math.max(0, Math.cos(f)) * 0.55; L.cav.rotation.x = -L.anca.rotation.x - L.gin.rotation.x; });
    G.position.set(boss.x, terra(boss.x, boss.z) + Math.abs(Math.sin(boss.fase)) * 0.14, boss.z); G.rotation.y = boss.ry; bc.x = boss.x; bc.z = boss.z;
    gp.busto.rotation.z = Math.sin(boss.fase) * 0.04;
  }

  /* ---------------- il robot da' i lavori (in cima al negozio) ---------------- */
  if (LAVORI_ON) MV.lavori = (el, voce) => {
    const o = offerto(), corso = ORDINE.filter(dato);
    let h = '';
    corso.forEach(id => { const L = LAVORI[id]; h += `<div style="padding:10px 12px;margin-bottom:8px;border:1px solid rgba(255,226,122,.35);border-radius:6px;background:rgba(255,226,122,.06)"><div style="font-size:10px;letter-spacing:.24em;color:#ffe27a">◆ IN CORSO · ${L.luogo.toUpperCase()}</div><b style="font-size:15px">${L.nome}</b><div style="opacity:.75;font-size:12px;margin-top:3px">${L.testo}</div></div>`; });
    if (o && !corso.includes(o)) { const L = LAVORI[o]; h += `<div style="padding:10px 12px;margin-bottom:8px;border:1px solid rgba(140,255,120,.5);border-radius:6px;background:rgba(120,255,90,.08)"><div style="font-size:10px;letter-spacing:.24em;color:#9aff7a">◆ UN LAVORO · ${L.luogo.toUpperCase()} · ${L.premio} 🌼</div><b style="font-size:15px">${L.nome}</b><div style="opacity:.78;font-size:12px;margin:3px 0 8px">${L.testo}</div><button data-lavoro="${o}" style="all:unset;cursor:pointer;padding:7px 14px;border:1px solid #9aff7a;border-radius:5px;color:#c8ffb0;font-size:13px;letter-spacing:.1em">ACCETTO</button></div>`; }
    if (!o && !corso.length && ORDINE.every(fatto)) h += '<div style="opacity:.75;font-size:12.5px;margin-bottom:8px">«la città è libera. adesso vendo e basta. bzz»</div>';
    el.innerHTML = h;
    const b = el.querySelector('[data-lavoro]'); if (b) b.addEventListener('click', e => { e.stopPropagation(); dai(b.dataset.lavoro, 'robot'); voce(['bzz. bravo. torna quando è fatto', 'lo sapevo che eri tu. bzz', 'non morire. mi servi'][(Math.random() * 3) | 0]); MV.ridisegna && MV.ridisegna(); });
  };
  function nota(id) { if (!S.lavori[id]) setTimeout(() => dai(id, 'biglietto'), 2200); }

  /* ---------------- il lavoro in alto a sinistra: cosa fare e dove ---------------- */
  function obiettivo() {
    if (!LAVORI_ON) return null;
    const id = S.lavoro && dato(S.lavoro) ? S.lavoro : ORDINE.find(dato); if (!id) return null;
    const sotto = cam.x > FX - 100;
    if (id === 'faro') return { id, x: centralina.position.x, z: centralina.position.z + 0.6, passo: sab.on ? 'resta vicino alla centralina finché non salta' : 'la centralina è alla base del campanile, a sinistra della chiesa. ' + (telefono ? 'toccala' : 'F') + ' per sabotarla' };
    if (id === 'schermo') { if (piazzaT > 0) return { id, x: 4, z: 0, passo: 'le margherite si sono svegliate: pulisci la piazza' }; const R = ripetitori.filter(q => !q.morto).sort((a, b) => vicino(a.x, a.z) - vicino(b.x, b.z))[0]; return R ? { id, x: R.x, z: R.z, passo: 'ripetitori rimasti: ' + ripetitori.filter(q => !q.morto).length + '. sparagli (la luce rossa che lampeggia)' } : null; }
    if (id === 'nido') { if (!sotto) { const tb = tombini[8] || tombini[0]; return { id, x: tb.x, z: tb.z, passo: 'scendi nelle fogne dal tombino della piazzetta del mercato' }; } const B = bozzoli.filter(q => !q.bruciato).sort((a, b) => vicino(a.x, a.z) - vicino(b.x, b.z))[0]; return B ? { id, x: B.x, z: B.z, passo: 'bozzoli rimasti: ' + bozzoli.filter(q => !q.bruciato).length + '. ' + (telefono ? 'toccali' : 'F') + ' per dargli fuoco' } : null; }
    if (id === 'edward') return { id, x: boss.x, z: boss.z, passo: boss.stato === 'dorme' ? 'scendi dalla rampa del belvedere, attraversa il piazzale della Edward Industries ed entra dal portone: dorme nella sala dei giganti' : 'abbattilo: valvole e occhio' };
    return null;
  }
  let hudId = null;
  function aggiornaHud(nuovo) {
    const o = attivo ? obiettivo() : null;
    hud.style.display = o ? 'block' : 'none'; if (!o) { hudId = null; return; }
    if (o.id !== hudId || nuovo) { hudId = o.id; $h('nome').textContent = LAVORI[o.id].nome; hud.classList.remove('nuovo'); void hud.offsetWidth; hud.classList.add('nuovo'); }
    $h('passo').textContent = o.passo;
    const d = vicino(o.x, o.z), yaw = ctx.viaggio.st.yaw, ang = Math.atan2(-(o.x - cam.x), -(o.z - cam.z)) - yaw;
    $h('m').textContent = d < 4 ? 'qui' : Math.round(d) + ' m';
    $h('freccia').style.transform = `rotate(${-ang}rad)`;
    const r = MV.hudRect && MV.hudRect(); if (r) hud.style.top = Math.round(r.bottom + 10) + 'px';
  }
  function mostraCerchio(k, testo) {
    if (k < 0) { cerchio.style.display = 'none'; return; }
    cerchio.style.display = 'block'; arco.style.strokeDashoffset = String(276.5 * (1 - Math.min(1, k))); arcoL.textContent = testo + ' ' + Math.floor(Math.min(1, k) * 100) + '%';
  }
  // i segni sulla mappa: il lavoro (un rombo verde che pulsa)
  function segni(f, x0, z0, s, sotto, grande) {
    if (!LAVORI_ON) return;
    if (!attivo) return;
    const o = obiettivo(); if (!o) return;
    if ((o.x > FX - 100) !== sotto) return;
    const X = (o.x - x0) * s, Z = (o.z - z0) * s, R = (grande ? 7 : 2.6 * s) * (1 + Math.sin(performance.now() / 180) * 0.18);
    f.save(); f.translate(X, Z); f.rotate(Math.PI / 4); f.fillStyle = 'rgba(140,255,110,.95)'; f.strokeStyle = '#0a1a08'; f.lineWidth = grande ? 2 : 0.5 * s; f.fillRect(-R / 2, -R / 2, R, R); f.strokeRect(-R / 2, -R / 2, R, R); f.restore();
  }

  /* ---------------- I TOMBINI: le stazioni delle fogne ---------------- */
  const conosciuto = i => S.tombini.includes(i);
  const nomeTombino = (x, z) => { let best = '', bd = 1e9; NOMI.forEach(([n, nx, nz]) => { const d = Math.hypot(nx - x, nz - z); if (d < bd) { bd = d; best = n; } }); return best; };
  const tasto = document.createElement('div'); tasto.className = 'kl-viaggia'; tasto.textContent = telefono ? '⛁ VIAGGIA' : 'T · viaggia coi tombini'; document.body.appendChild(tasto);
  tasto.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); apriMappa(); });
  const mappa = document.createElement('div'); mappa.className = 'kl-mappa';
  mappa.innerHTML = '<b>I TOMBINI</b><div style="font-size:13px;opacity:.75;text-align:center;max-width:90vw">scegli dove riemergere · le fogne collegano i tombini che hai trovato</div><canvas></canvas><div class="kl-chiudi">' + (telefono ? 'chiudi' : 'chiudi (T)') + '</div>';
  document.body.appendChild(mappa);
  const mC = mappa.querySelector('canvas'), mF = mC.getContext('2d');
  let mappaSu = false, puntiM = [], tastoVisto = false;
  function vicinoTombino() { const sotto = cam.x > FX - 100; let best = -1, bd = 3.6; tombini.forEach((tb, i) => { if (!conosciuto(i)) return; const d = Math.hypot(cam.x - (sotto ? FX + tb.x : tb.x), cam.z - tb.z); if (d < bd) { bd = d; best = i; } }); return sotto ? (best >= 0 ? best : -2) : best; }   // nelle fogne si viaggia anche lontano dalle scale: sei gia' dentro la rete
  function apriMappa() {
    if (!attivo || mappaSu || MV.aperto) return;
    if (vicinoTombino() === -1) { say('per viaggiare devi essere vicino a un tombino che conosci (o giù nelle fogne)'); return; }
    mappaSu = true; try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
    A.grilletto = false; A.stanza = null; ctx.viaggio.enable(false); mappa.style.display = 'flex'; disegnaMappa();
  }
  function chiudiMappa() { if (!mappaSu) return; mappaSu = false; mappa.style.display = 'none'; ctx.viaggio.enable(true); A.stanza = stanza; A.hud && A.hud(); }
  function disegnaMappa() {
    const P = pianta(), W = P.P.width, H = P.P.height, K = 2; mC.width = (W + 40) * K; mC.height = (H + 40) * K; mC.style.width = 'min(94vw, calc(74vh * ' + ((W + 40) / (H + 40)).toFixed(3) + '))';
    const f = mF; f.setTransform(K, 0, 0, K, 0, 0); f.fillStyle = '#080506'; f.fillRect(0, 0, W + 40, H + 40); f.globalAlpha = 0.75; f.drawImage(P.P, 20, 20); f.globalAlpha = 1;
    // le linee delle fogne fra i tombini conosciuti: tratteggiate, gialle
    const pos = tombini.map(tb => [20 + (tb.x - P.x0) * P.s, 20 + (tb.z - P.z0) * P.s]);
    const qui = vicinoTombino(); f.setLineDash([4, 4]); f.strokeStyle = 'rgba(255,210,74,.35)'; f.lineWidth = 1.2;
    S.tombini.forEach(i => S.tombini.forEach(j => { if (j <= i) return; f.beginPath(); f.moveTo(...pos[i]); f.lineTo(...pos[j]); f.stroke(); })); f.setLineDash([]);
    puntiM = [];
    tombini.forEach((tb, i) => {
      const [X, Z] = pos[i], k = conosciuto(i);
      f.beginPath(); f.arc(X, Z, k ? 7 : 4, 0, 7); f.fillStyle = i === qui ? '#ffffff' : k ? '#ffd24a' : 'rgba(150,140,120,.45)'; f.fill();
      if (k) { f.lineWidth = 2; f.strokeStyle = '#2a1a04'; f.stroke(); f.font = '11px Consolas, monospace'; f.textAlign = 'center'; f.fillStyle = 'rgba(0,0,0,.7)'; const n = i === qui ? 'sei qui' : nomeTombino(tb.x, tb.z); f.fillText(n, X + 1, Z - 11); f.fillStyle = i === qui ? '#fff' : '#ffe9a8'; f.fillText(n, X, Z - 12); puntiM.push({ i, X, Z }); }
      else { f.fillStyle = 'rgba(200,190,170,.6)'; f.font = 'bold 9px Consolas, monospace'; f.textAlign = 'center'; f.fillText('?', X, Z + 3); }
    });
    // dove sei
    const sotto = cam.x > FX - 100, cx = 20 + ((sotto ? cam.x - FX : cam.x) - P.x0) * P.s, cz = 20 + (cam.z - P.z0) * P.s;
    f.save(); f.translate(cx, cz); f.rotate(-ctx.viaggio.st.yaw); f.fillStyle = '#fff'; f.strokeStyle = '#ff2a1a'; f.lineWidth = 2; f.beginPath(); f.moveTo(0, -9); f.lineTo(6, 7); f.lineTo(0, 3); f.lineTo(-6, 7); f.closePath(); f.fill(); f.stroke(); f.restore();
    f.fillStyle = 'rgba(240,230,220,.6)'; f.font = '12px Consolas, monospace'; f.textAlign = 'left'; f.fillText('tombini trovati: ' + S.tombini.length + ' di ' + tombini.length + ' · passaci vicino per trovarne altri', 20, H + 34);
    mC._P = P; mC._K = K;
  }
  mC.addEventListener('pointerdown', e => {
    e.stopPropagation(); e.preventDefault();
    const r = mC.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width * mC.width / mC._K, sz = (e.clientY - r.top) / r.height * mC.height / mC._K;
    let best = null, bd = 16; puntiM.forEach(p => { const d = Math.hypot(p.X - sx, p.Z - sz); if (d < bd) { bd = d; best = p; } });
    if (!best) return;
    if (best.i === vicinoTombino()) { chiudiMappa(); return; }
    const tb = tombini[best.i]; chiudiMappa(); viaggia(tb, best.i);
  });
  mappa.querySelector('.kl-chiudi').addEventListener('pointerdown', e => { e.stopPropagation(); chiudiMappa(); });
  mappa.addEventListener('pointerdown', e => { if (e.target === mappa) chiudiMappa(); });
  function viaggia(tb, i) {
    say('scendi, corri nei cunicoli, risali…'); A.suono('tonfo', 0.4); ctx.suoni && ctx.suoni.evento && ctx.suoni.evento('porta');
    const da = vicinoTombino(); if (da >= 0 && tombini[da]) tombini[da].apre = 1.2;
    tb.apre = 1.2;
    // si riemerge accanto al tombino, guardando lungo la strada piu' aperta (mai col naso contro un muro)
    const p = trova(tb.x + 0.9, tb.z + 0.3, 2);
    let best = 0, bl = -1;
    for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2, cx = Math.cos(a), cz = Math.sin(a); let l = 0; while (l < 16 && libero(p.x + cx * (l + 0.5), p.z + cz * (l + 0.5))) l += 0.5; if (l > bl) { bl = l; best = a; } }
    ctx.viaggio.go(view(at(p.x, 1.6, p.z), at(p.x + Math.cos(best) * 4, 1.5, p.z + Math.sin(best) * 4)), () => say('riemergi: ' + nomeTombino(tb.x, tb.z)));
  }
  function aggiornaTombini() {
    const sotto = cam.x > FX - 100;
    tombini.forEach((tb, i) => { if (conosciuto(i)) return; const d = Math.hypot(cam.x - (sotto ? FX + tb.x : tb.x), cam.z - tb.z); if (d < 6) { S.tombini.push(i); salva(); say('hai trovato un tombino: ' + nomeTombino(tb.x, tb.z) + '. ' + (telefono ? 'vicino a un tombino, VIAGGIA' : 'vicino a un tombino, T') + ' per viaggiare fra quelli che conosci'); } });
    const q = vicinoTombino(), puo = q !== -1 && S.tombini.length > 1 && !MV.aperto && !mappaSu;
    tasto.style.display = puo && (telefono || !tastoVisto || q >= 0) ? 'block' : 'none';
  }

  /* ---------------- LO SPORTELLO LUCIDUS: nel quartiere dei neon ---------------- */
  const SP = trova(53.5, 57.5, 3);
  const lampOn = new THREE.MeshBasicMaterial({ color: 0xffe8a0, toneMapped: false }), lampOff = new THREE.MeshBasicMaterial({ color: 0x3a3020 });
  const sportello = new THREE.Group(); sportello.position.set(SP.x, terra(SP.x, SP.z), SP.z); sportello.rotation.y = Math.atan2(48 - SP.x, 61 - SP.z); g.add(sportello);
  const insegnaL = (() => { const c = document.createElement('canvas'); c.width = 512; c.height = 128; const f = c.getContext('2d'); f.fillStyle = '#041004'; f.fillRect(0, 0, 512, 128); f.font = '900 78px "Arial Black", Arial, sans-serif'; f.textAlign = 'center'; f.textBaseline = 'middle'; f.shadowColor = '#7aff4a'; f.shadowBlur = 24; f.fillStyle = '#c8ff9a'; f.fillText('LUCIDUS', 256, 60); f.shadowBlur = 0; f.font = '700 18px Consolas, monospace'; f.fillStyle = '#7aff4a'; f.fillText('· SPORTELLO · CAMBIO LAMPADE ·', 256, 112); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
  { const cab = new THREE.Mesh(new RoundedBoxGeometry(1.5, 2.3, 0.9, 2, 0.08), new THREE.MeshStandardMaterial({ color: 0x1a2a1a, roughness: 0.4, metalness: 0.6 })); cab.position.y = 1.15; sportello.add(cab);
    // la vetrina: dentro, gli scaffali di lampadine accese, la tenda verde, il riflesso sul vetro (dipinta una volta sola)
    const vetrinaT = (() => { const c = document.createElement('canvas'); c.width = 256; c.height = 208; const f = c.getContext('2d');
      const fondo = f.createLinearGradient(0, 0, 0, 208); fondo.addColorStop(0, '#020a03'); fondo.addColorStop(0.7, '#0a2a0c'); fondo.addColorStop(1, '#1e5a16'); f.fillStyle = fondo; f.fillRect(0, 0, 256, 208);
      for (let x = 0; x < 256; x += 10) { f.fillStyle = `rgba(90,200,70,${0.05 + (x / 10 % 2) * 0.05})`; f.fillRect(x, 0, 5, 208); }   // la tenda a pieghe
      for (const y of [62, 128]) { f.fillStyle = '#2a2418'; f.fillRect(14, y, 228, 6); for (let x = 30; x < 240; x += 26) { const gl = f.createRadialGradient(x, y - 14, 0, x, y - 14, 18); gl.addColorStop(0, 'rgba(255,230,150,.9)'); gl.addColorStop(0.3, 'rgba(255,200,90,.35)'); gl.addColorStop(1, 'rgba(255,200,90,0)'); f.fillStyle = gl; f.fillRect(x - 18, y - 32, 36, 36); f.fillStyle = '#fff4cc'; f.beginPath(); f.ellipse(x, y - 14, 6, 8, 0, 0, 7); f.fill(); f.fillStyle = '#6a6458'; f.fillRect(x - 3, y - 7, 6, 7); } }
      f.font = '700 15px Consolas, monospace'; f.textAlign = 'center'; f.fillStyle = '#c8ff9a'; f.shadowColor = '#7aff4a'; f.shadowBlur = 10; f.fillText('APERTO · CAMBIO', 128, 168); f.shadowBlur = 0;
      f.fillStyle = 'rgba(200,255,200,.16)'; f.beginPath(); f.moveTo(150, 0); f.lineTo(200, 0); f.lineTo(90, 208); f.lineTo(40, 208); f.closePath(); f.fill();   // il riflesso
      f.strokeStyle = 'rgba(0,0,0,.8)'; f.lineWidth = 8; f.strokeRect(0, 0, 256, 208);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t; })();
    const vetro = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.9), new THREE.MeshBasicMaterial({ map: vetrinaT, color: 0xd0d0d0, toneMapped: false })); vetro.position.set(0, 1.42, 0.455); sportello.add(vetro);
    const ins = new THREE.Mesh(new THREE.PlaneGeometry(1.9, 0.48), new THREE.MeshBasicMaterial({ map: insegnaL, toneMapped: false })); ins.position.set(0, 2.62, 0.2); sportello.add(ins);
    const cornice = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.6, 0.08), new THREE.MeshStandardMaterial({ color: 0x141a14, roughness: 0.5, metalness: 0.7 })); cornice.position.set(0, 2.62, 0.15); sportello.add(cornice);
    const banco = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.08, 0.35), new THREE.MeshStandardMaterial({ color: 0x8a8a80, roughness: 0.3, metalness: 0.8 })); banco.position.set(0, 0.95, 0.6); sportello.add(banco);
    // le lampadine intorno all'insegna, da luna park: si accendono in fila (due materiali che si scambiano, niente luci vere)
    sportello.userData.lampadine = [];
    for (let k = 0; k < 18; k++) { const u = k / 18, per = 2 * (1.9 + 0.5), s = u * per; let x, y; if (s < 1.9) { x = -0.95 + s; y = 2.88; } else if (s < 2.4) { x = 0.95; y = 2.88 - (s - 1.9); } else if (s < 4.3) { x = 0.95 - (s - 2.4); y = 2.38; } else { x = -0.95; y = 2.38 + (s - 4.3); }
      const lb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), lampOn); lb.position.set(x, y, 0.22); sportello.add(lb); sportello.userData.lampadine.push(lb); }
    sportello.traverse(o => { if (o.isMesh) { o.castShadow = !!hi && o.geometry.type !== 'SphereGeometry'; interact.push({ mesh: o, label: 'lo sportello Lucidus · cambia teste e lampade', view: null, action: apriSportello }); } }); }
  colliders.push({ x: SP.x, z: SP.z, w: 1.6, d: 1.6 });
  // un alone leggero davanti all'insegna (il bloom fa il resto)
  const luceSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: aloneT, color: 0x7aff4a, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); luceSp.scale.set(3.4, 1.5, 1); luceSp.position.set(0, 2.62, 0.5); luceSp.raycast = () => { }; sportello.add(luceSp);
  const neg = document.createElement('div'); neg.className = 'kl-negozio'; document.body.appendChild(neg);
  let spSu = false;
  const CAMBI = [
    { da: 'teste', n: 2, a: 'lampade', m: 5, nome: '2 teste → 5 lampade', desc: 'le lampade vanno sul conto: le trovi all\'atrio di Lucidus, alla prossima partita' },
    { da: 'teste', n: 10, a: 'lampade', m: 26, nome: '10 teste → 26 lampade', desc: 'il cambio grosso: conviene' },
    { da: 'lampade', n: 6, a: 'teste', m: 1, nome: '6 lampade → 1 testa', desc: 'dal conto Lucidus (si riempie quando finisci una partita a Lucidus)' },
    { da: 'lampade', n: 30, a: 'teste', m: 6, nome: '30 lampade → 6 teste', desc: 'il cambio grosso, all\'indietro' }
  ];
  function disegnaSportello(msg) {
    const C = leggiConto();
    neg.innerHTML = `<div><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px"><h4>LUCIDUS</h4><span style="font-size:13px;color:#ffe27a">🌼 ${S.teste} teste · 💡 ${C.lampade} lampade</span></div><div style="opacity:.78;font-size:12.5px;margin:6px 0 10px;font-style:italic">«${msg || 'la Lucidus Company è vicina a te. sempre. cambio teste in lampade, lampade in teste. zzz'}»</div>${CAMBI.map((c, i) => { const ha = c.da === 'teste' ? S.teste : C.lampade; return `<button data-c="${i}"${ha < c.n ? ' disabled' : ''}><span><b>${c.nome}</b><br><span style="opacity:.65;font-size:11.5px">${c.desc}</span></span><span style="color:#9aff5a;white-space:nowrap">cambia</span></button>`; }).join('')}<button data-x style="justify-content:center;margin-top:14px">chiudi (F)</button></div>`;
    neg.querySelectorAll('[data-c]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); cambia(CAMBI[+b.dataset.c]); }));
    neg.querySelector('[data-x]').addEventListener('click', e => { e.stopPropagation(); chiudiSportello(); });
  }
  function cambia(c) {
    const C = leggiConto();
    if (c.da === 'teste') { if (S.teste < c.n) return; S.teste -= c.n; C.lampade += c.m; }
    else { if (C.lampade < c.n) return; C.lampade -= c.n; S.teste += c.m; }
    scriviConto(C); salva(); A.suono('carrello', 0.6);
    disegnaSportello(['fatto. la luce è un diritto, non un regalo. zzz', 'grazie per aver scelto Lucidus', 'conto aggiornato. buona fortuna laggiù'][(Math.random() * 3) | 0]);
  }
  function apriSportello() {
    if (!attivo || spSu || MV.aperto) return; spSu = true;
    try { document.exitPointerLock && document.exitPointerLock(); } catch (e) { }
    A.grilletto = false; A.stanza = null; ctx.viaggio.enable(false); neg.style.display = 'flex'; disegnaSportello();
  }
  function chiudiSportello() { if (!spSu) return; spSu = false; neg.style.display = 'none'; ctx.viaggio.enable(true); A.stanza = stanza; A.hud && A.hud(); }
  neg.addEventListener('click', e => { if (e.target === neg) chiudiSportello(); });

  /* ---------------- i tasti: T i tombini; F ed Esc chiudono ---------------- */
  addEventListener('keydown', e => {
    if (!attivo) return;
    if (mappaSu) { if (e.code === 'KeyT' || e.code === 'Escape') { e.stopImmediatePropagation(); e.preventDefault(); chiudiMappa(); } return; }
    if (spSu) { if (e.code === 'KeyF' || e.code === 'Escape') { e.stopImmediatePropagation(); chiudiSportello(); } return; }
    if (e.code === 'KeyT' && ctx.viaggio.st.enabled) { tastoVisto = true; apriMappa(); }
  }, true);

  /* ---------------- le armi colpiscono anche i ripetitori e il gigante ---------------- */
  const bersagliPrima = stanza.bersagli, colpisciPrima = stanza.colpisci;
  stanza.bersagli = () => {
    const l = bersagliPrima();
    ripetitori.forEach(R => { if (!R.morto && vicino(R.x, R.z) < 70) l.push(...R.parti); });
    if (boss.stato !== 'relitto' && boss.stato !== 'cade' && vicino(boss.x, boss.z) < 80) l.push(...partiBoss);
    return l;
  };
  stanza.colpisci = (m, p, d, f, t2) => {
    const R = m.userData.missione;
    if (R === boss) colpisciBoss(m, p, d, f);
    else if (R) colpisciRip(R, p, d, f);
    else colpisciPrima(m, p, d, f, t2);
  };

  /* ---------------- la pagina del menu (Esc): i lavori, i posti liberi ---------------- */
  ctx.menuZona = ctx.menuZona || {};
  const pagina = {
    id: 'lavori', nome: 'il mondo',
    riassunto: () => `<p>Edward White ha ucciso Dio. Da quel giorno la realtà ha smesso di apparire com'era. Dio è morto, ed Edward è scomparso.</p><p style="opacity:.6">difenditi: ondate, margherite, robot, giganti · teste di margherita: ${S.teste}</p>`,
    disegna(el) {
      let h = `<h2>Il mondo</h2><p>Edward White ha ucciso Dio. Da quel giorno la realtà ha smesso di apparire com'era. Dio è morto, ed Edward è scomparso. Non ci sono lavori da fare: c'è da difendersi.</p>`;
      h += `<h3>le porte</h3><p>le porte con la lampada rossa si aprono. dietro non c'è una casa: c'è una stanza del sito, corrotta e vuota. la porta rossa alle spalle riporta fuori.</p><h3>i giganti</h3><p>con le ondate arrivano la Madre delle margherite e il Ragno di ferro: si vedono da lontano, dai fari rossi. sui muri ci sono i rampicanti: scendono a testa in giù e saltano in strada.</p>`;
      h += `<h3>il banco delle armi</h3><p>in piazza, accanto al robot gentile: con le teste di margherita rinforzi la canna, allunghi il caricatore, ti metti la corazza.</p>`;
      h += `<h3>i tetti</h3><p>dove c'è una scala antincendio si sale: ${telefono ? 'tocca la scala' : 'F sulla scala'}. sui tetti si cammina da un palazzo all'altro.</p>`;
      h += `<h3>i tombini</h3><p>ne hai trovati ${S.tombini.length} di ${tombini.length}. vicino a un tombino che conosci (o giù nelle fogne) ${telefono ? 'il tasto VIAGGIA' : 'il tasto T'} apre la mappa: scegli dove riemergere.</p>`;
      h += `<h3>lo sportello Lucidus</h3><p>nel quartiere dei neon, sotto l'insegna verde: le teste diventano lampade per Lucidus, e le lampade del conto tornano teste. sul conto adesso: ${leggiConto().lampade} lampade.</p>`;
      el.innerHTML = h;
    }
  };
  ctx.menuZona.fuori = (ctx.menuZona.fuori || []).filter(p => p.id !== 'lavori').concat([pagina]);

  /* ---------------- ogni fotogramma ---------------- */
  let hudT = 0;
  function update(t, dt, camL) {
    if (!attivo) return;
    cam.copy(camL);
    aggiornaFaro(dt); aggiornaSchermo(dt, t); aggiornaNido(dt, t); aggiornaBoss(dt, t); aggiornaTombini();
    luceSp.material.opacity = Math.random() < 0.03 ? 0.1 : 0.3;   // il neon dello sportello: ogni tanto sfarfalla
    if (Math.hypot(cam.x - SP.x, cam.z - SP.z) < 40) { const L = sportello.userData.lampadine, f = Math.floor(t * 7); for (let i = 0; i < L.length; i++) L[i].material = (i + f) % 3 ? lampOn : lampOff; }   // le lampadine corrono in fila
    if (!sab.on && !bozzoli.some(B => B.brucia > 0 && !B.bruciato)) mostraCerchio(-1);
    hudT -= dt; if (hudT <= 0) { hudT = 0.25; aggiornaHud(); }
  }
  function attiva(v) {
    attivo = v;
    if (!v) { hud.style.display = 'none'; tasto.style.display = 'none'; barra.style.display = 'none'; mostraCerchio(-1); chiudiMappa(); chiudiSportello(); ronza(false); }
    else { aggiornaHud(true); if (boss.stato === 'combatte' || boss.stato === 'sveglia') barra.style.display = 'block'; }
  }
  return { update, attiva, segni, nota, libero: id => !!S.liberi[id], get aperto() { return mappaSu || spSu; } };
}
