/* =========================================================
   IL MENU — Esc, come nei giochi. In tutto il sito 3D.
   · computer: Esc (anche quando libera il mouse) apre il menu e
     ferma tutto; Esc di nuovo, o «riprendi», e si torna dentro.
     Se e' aperta un'altra finestra (il negozio, un video, un
     cabinato) Esc chiude quella, non apre il menu.
   · telefono: il tasto ❚❚ in alto a destra.
   · dentro: riprendi · opzioni (volume, sensibilita', asse
     invertito, campo visivo, ondeggiamento, qualita', giroscopio)
     · comandi (quelli della stanza dove sei) · nome e lingua
     (lingua.js, vale per tutto il sito) · le pagine della
     stanza (il diario del mondo fuori, gli sblocchi di Lucidus)
     · vai a… (il teletrasporto rapido: l'atrio, Radio KaOsS, ogni stanza
     del museo, la metro) · esci dal sito 3D.
   Le opzioni restano (localStorage 'kaoss/opzioni') e le leggono
   tutti: ctx.opz.
   ========================================================= */
import * as PA from './pacco.js?v=3';   // il sito 3D scaricato tutto insieme
const SALVA = 'kaoss/opzioni';

export function creaMenu(ctx, D) {
  const { viaggio, camera, mix, dom, touch, zona, nomeZona, qualita, vaiCorridoio, schermataSu, mete, vai } = D;
  const BASE = { volume: 100, passi: 100, muto: false, sens: 1, invY: false, fov: Math.round(camera.fov), ondeggia: true, qualita: 'auto', giro: false, comandi: '', tasti: 1, assist: true, sensG: 1.4 };   // comandi: '' finche' non si sceglie (comandi.js)
  const O = Object.assign({}, BASE);
  try { Object.assign(O, JSON.parse(localStorage.getItem(SALVA) || '{}')); } catch (e) { }
  const salva = () => { try { localStorage.setItem(SALVA, JSON.stringify(O)); } catch (e) { } };
  ctx.opz = O; ctx.opzSalva = () => salva();
  ctx.menuZona = ctx.menuZona || {};   // le stanze aggiungono le loro pagine: ctx.menuZona[zona] = [{ id, nome, disegna(el) }]

  /* ---------------- applicare le opzioni ---------------- */
  const volume = () => { try { mix.volume(O.muto ? 0 : 0.62 * O.volume / 100); } catch (e) { } };

  /* ---------------- LA PAUSA: col menu aperto si ferma tutto, anche il suono ----------------
     Il 3D si ferma gia' da solo (ctx.pausa: main.js non disegna e non fa avanzare niente). Il suono:
     · i rumori del sito (Web Audio: un contesto solo, passano tutti dal mix) → il contesto si sospende
       e riparte esattamente da dove era
     · la radio della sala, la canzone della discoteca (elementi <audio>/<video>) → in pausa; al ritorno
       ripartono solo quelli che stavano suonando
     · la voce che parla (sintesi vocale) → in pausa
     · gli schermi coi video (YouTube): ogni stanza mette in ctx.alMenu la sua funzione (si) => ... */
  const AC = mix && mix.master ? mix.master.context : null;
  const media = new Set(), playVero = HTMLMediaElement.prototype.play;
  HTMLMediaElement.prototype.play = function (...a) { media.add(this); return playVero.apply(this, a); };
  ctx.alMenu = ctx.alMenu || new Set();
  let fermati = [], sospeso = false, voceFerma = false, sospendiT = 0;
  function fermaTutto(si) {
    clearTimeout(sospendiT);
    if (si) {
      fermati = [...media].filter(m => !m.paused && !m.ended);
      fermati.forEach(m => { try { m.pause(); } catch (e) { } });
      try { if (speechSynthesis.speaking && !speechSynthesis.paused) { speechSynthesis.pause(); voceFerma = true; } } catch (e) { }
      ctx.alMenu.forEach(f => { try { f(true); } catch (e) { } });
      // il contesto si sospende un attimo dopo: il «tic» del menu che si apre fa in tempo a suonare
      sospendiT = setTimeout(() => { if (aperto && AC && AC.state === 'running') { sospeso = true; AC.suspend().catch(() => { }); } }, 140);
    } else {
      if (sospeso && AC) AC.resume().catch(() => { });
      sospeso = false;
      fermati.forEach(m => { try { const p = playVero.call(m); if (p && p.catch) p.catch(() => { }); } catch (e) { } });
      fermati = [];
      if (voceFerma) { try { speechSynthesis.resume(); } catch (e) { } voceFerma = false; }
      ctx.alMenu.forEach(f => { try { f(false); } catch (e) { } });
    }
  }
  function fov() {
    const f = zona() === 'fuori' ? Math.max(O.fov, 76) : O.fov;   // il mondo fuori vuole almeno 76 gradi: e' grande
    const A = ctx.__armeria;
    if (A && A.fov0 != null) A.fov0 = f;   // l'arma, mirando, stringe a partire da qui
    if (!(A && A.mira > 0.01)) { camera.fov = f; camera.updateProjectionMatrix(); }
  }
  ctx.fovUtente = () => (zona() === 'fuori' ? Math.max(O.fov, 76) : O.fov);
  function applica() {
    volume();
    viaggio.st.sensU = O.sens; viaggio.st.invY = O.invY;
    fov(); qualita(O.qualita);
    viaggio.st.sensG = O.sensG; O.giro = O.comandi === 'giro';
    if (touch && ctx.comandi) { ctx.comandi.tipo = O.giro ? 'giro' : 'classico'; ctx.comandi.misura(); if (!O.giro) viaggio.disableGyro(); }   // riacceso solo dal menu (un tocco: sugli iPhone il permesso vuole un gesto)
    const b = document.getElementById('suono'); if (b) b.textContent = O.muto ? 'suono: no' : 'suono: sì';
  }

  /* ---------------- l'aspetto ---------------- */
  const css = document.createElement('style');
  css.textContent = `
  #menuK { position: fixed; inset: 0; z-index: 60; display: flex; color: #ebe4d1; font-family: Inconsolata, Consolas, monospace;
    background: radial-gradient(ellipse at 22% 45%, rgba(46,8,8,.62), rgba(4,2,2,.9) 70%); backdrop-filter: blur(4px) saturate(.6); -webkit-backdrop-filter: blur(4px) saturate(.6);
    opacity: 0; transition: opacity .2s; user-select: none; -webkit-user-select: none; }
  #menuK.on { opacity: 1; }
  #menuK::before { content: ""; position: absolute; inset: 0; pointer-events: none; background: repeating-linear-gradient(to bottom, rgba(0,0,0,.22) 0 1px, transparent 1px 3px); }
  #menuK::after { content: ""; position: absolute; left: 0; right: 0; height: 18%; top: -20%; pointer-events: none; background: linear-gradient(to bottom, transparent, rgba(255,255,255,.035), transparent); animation: mkBanda 7s linear infinite; }
  @keyframes mkBanda { to { top: 110%; } }
  .mk-col { position: relative; z-index: 1; flex: none; width: min(460px, 42vw); padding: max(7vh, env(safe-area-inset-top)) 0 5vh max(6vw, env(safe-area-inset-left)); display: flex; flex-direction: column; transform: translateX(-14px); transition: transform .25s cubic-bezier(.2,.8,.2,1); }
  #menuK.on .mk-col { transform: none; }
  .mk-titolo { font: 400 clamp(46px, 5.4vw, 84px)/.86 "Arial Black", "Helvetica Neue", Arial, sans-serif; letter-spacing: -.03em; color: #c4211c; text-shadow: 3px 0 rgba(0,190,255,.28), -3px 0 rgba(255,0,90,.42); margin: 0; }
  .mk-dove { margin: 12px 0 30px; font-size: 13px; letter-spacing: .28em; text-transform: uppercase; opacity: .62; }
  .mk-dove b { color: #ff6a52; font-weight: 400; }
  .mk-voce { all: unset; box-sizing: border-box; cursor: pointer; display: flex; align-items: center; gap: 12px; font-size: 23px; line-height: 1.15; padding: 8px 14px 8px 18px; border-left: 2px solid transparent; color: rgba(235,228,209,.86); transition: padding .14s, color .14s, background .14s, border-color .14s; }
  .mk-voce small { font-size: 13px; opacity: .5; letter-spacing: .08em; margin-left: auto; }
  .mk-voce:hover, .mk-voce:focus-visible, .mk-voce.on { border-left-color: #c4211c; padding-left: 28px; color: #fff; background: linear-gradient(90deg, rgba(196,33,28,.22), rgba(196,33,28,0) 85%); outline: none; }
  .mk-mete { display: flex; flex-direction: column; gap: 2px; margin-top: 10px; }
  .mk-metro { margin-top: 16px; max-width: 820px; background: rgba(244,236,216,.035); border: 1px solid rgba(244,236,216,.1); border-radius: 10px; padding: 10px; }
  .mk-metro svg { width: 100%; height: auto; display: block; overflow: visible; font-family: Inconsolata, Consolas, monospace; }
  .mk-metro .mk-linea { font: 700 22px 'Arial Black', Arial, sans-serif; }
  .mk-metro .mk-ferm { cursor: pointer; outline: none; }
  .mk-metro .mk-tocco { fill: transparent; }
  .mk-metro .mk-num { fill: #f4ecd8; font-size: 9px; text-anchor: middle; letter-spacing: .02em; pointer-events: none; }
  .mk-metro .mk-nome { fill: #ebe4d1; font-size: 15px; letter-spacing: .04em; text-transform: uppercase; }
  .mk-metro .mk-dove { fill: #ebe4d1; opacity: .45; font-size: 11px; letter-spacing: .08em; }
  .mk-metro .mk-ferm:hover .mk-nome, .mk-metro .mk-ferm:focus-visible .mk-nome { fill: #fff; }
  .mk-metro .mk-ferm:hover circle:not(.mk-tocco):not(.mk-onda), .mk-metro .mk-ferm:focus-visible circle:not(.mk-tocco):not(.mk-onda) { fill: #c4211c; }
  .mk-metro .mk-ferm.qui { cursor: default; }
  .mk-metro .mk-ferm.qui .mk-dove { fill: #ff6a52; opacity: 1; }
  .mk-metro .mk-onda { fill: none; stroke: #ff6a52; stroke-width: 2; animation: mkOnda 1.6s ease-out infinite; transform-box: fill-box; transform-origin: center; }
  @keyframes mkOnda { from { opacity: .9; transform: scale(.8); } to { opacity: 0; transform: scale(1.8); } }
  .mk-meta { all: unset; box-sizing: border-box; cursor: pointer; display: flex; align-items: baseline; gap: 12px; padding: 9px 14px; border-left: 2px solid rgba(235,228,209,.12); color: rgba(235,228,209,.86); font-size: 18px; transition: padding .14s, color .14s, background .14s, border-color .14s; }
  .mk-meta small { margin-left: auto; font-size: 12px; letter-spacing: .1em; text-transform: uppercase; opacity: .5; }
  .mk-meta b { font-weight: 400; color: #c4211c; min-width: 2.2em; font-size: 14px; letter-spacing: .08em; }
  .mk-meta:hover, .mk-meta:focus-visible { border-left-color: #c4211c; padding-left: 22px; color: #fff; background: linear-gradient(90deg, rgba(196,33,28,.22), rgba(196,33,28,0) 85%); outline: none; }
  .mk-meta.qui { opacity: .45; cursor: default; pointer-events: none; }
  .mk-sep { height: 1px; margin: 14px 18px; background: linear-gradient(90deg, rgba(235,228,209,.22), transparent); }
  .mk-piede { margin-top: auto; padding: 22px 18px 0; font-size: 13px; opacity: .45; letter-spacing: .06em; line-height: 1.5; }
  .mk-pann { position: relative; z-index: 1; flex: 1; min-width: 0; padding: max(9vh, env(safe-area-inset-top)) max(6vw, env(safe-area-inset-right)) 6vh 3vw; overflow-y: auto; opacity: 0; transform: translateY(8px); transition: opacity .2s .05s, transform .25s .05s; }
  #menuK.on .mk-pann { opacity: 1; transform: none; }
  .mk-pann h2 { margin: 0 0 6px; font: 400 30px/1.1 "Arial Black", Arial, sans-serif; letter-spacing: -.01em; color: #f4ecd8; }
  .mk-pann h3 { margin: 30px 0 10px; font-size: 12px; font-weight: 400; letter-spacing: .32em; text-transform: uppercase; color: #ff6a52; opacity: .85; }
  .mk-pann p { font-size: 17px; line-height: 1.55; opacity: .78; max-width: 620px; margin: 8px 0; }
  .mk-riga { display: flex; align-items: center; gap: 18px; max-width: 620px; padding: 11px 0; border-bottom: 1px solid rgba(235,228,209,.08); font-size: 18px; }
  .mk-riga > span:first-child { flex: 1; }
  .mk-riga output { min-width: 52px; text-align: right; font-size: 15px; opacity: .7; }
  .mk-riga input[type=range] { -webkit-appearance: none; appearance: none; width: min(240px, 38vw); height: 26px; background: transparent; cursor: pointer; }
  .mk-riga input[type=range]::-webkit-slider-runnable-track { height: 3px; background: linear-gradient(90deg, #c4211c var(--k, 50%), rgba(235,228,209,.2) var(--k, 50%)); }
  .mk-riga input[type=range]::-moz-range-track { height: 3px; background: rgba(235,228,209,.2); }
  .mk-riga input[type=range]::-moz-range-progress { height: 3px; background: #c4211c; }
  .mk-riga input[type=range]::-webkit-slider-thumb { -webkit-appearance: none; width: 16px; height: 16px; margin-top: -6.5px; border-radius: 50%; background: #ebe4d1; border: 2px solid #c4211c; box-shadow: 0 0 10px rgba(196,33,28,.6); }
  .mk-riga input[type=range]::-moz-range-thumb { width: 14px; height: 14px; border-radius: 50%; background: #ebe4d1; border: 2px solid #c4211c; }
  .mk-sino { all: unset; cursor: pointer; position: relative; width: 52px; height: 26px; border-radius: 13px; background: rgba(235,228,209,.16); transition: background .15s; flex: none; }
  .mk-sino::after { content: ""; position: absolute; top: 3px; left: 3px; width: 20px; height: 20px; border-radius: 50%; background: #ebe4d1; transition: transform .18s cubic-bezier(.2,.8,.2,1); }
  .mk-sino.si { background: #c4211c; } .mk-sino.si::after { transform: translateX(26px); }
  .mk-sino:focus-visible { box-shadow: 0 0 0 2px #fff; }
  .mk-scelte { display: flex; border: 1px solid rgba(235,228,209,.22); }
  .mk-scelte button { all: unset; cursor: pointer; padding: 5px 12px; font-size: 15px; opacity: .65; }
  .mk-scelte button.si { background: #c4211c; opacity: 1; color: #fff; }
  .mk-scelte button:focus-visible { outline: 1px solid #fff; }
  .mk-tasti { display: grid; grid-template-columns: minmax(120px, max-content) 1fr; gap: 9px 22px; max-width: 640px; font-size: 17px; align-items: baseline; }
  .mk-tasti kbd { font: inherit; font-size: 14px; padding: 2px 8px; border: 1px solid rgba(235,228,209,.35); border-bottom-width: 3px; border-radius: 4px; background: rgba(255,255,255,.04); white-space: nowrap; color: #fff; }
  .mk-tasti span { opacity: .78; }
  .mk-azione { all: unset; cursor: pointer; display: inline-block; margin-top: 26px; padding: 8px 20px; border: 1px solid rgba(235,228,209,.3); font-size: 16px; }
  .mk-azione:hover, .mk-azione:focus-visible { border-color: #c4211c; color: #fff; }
  #menuBtn.mr-sfera { z-index: 30; display: none; }
  #menuBtn:not(.mr-sfera) { position: fixed; top: max(12px, env(safe-area-inset-top)); right: max(14px, env(safe-area-inset-right)); z-index: 30; display: none; align-items: center; gap: 8px; height: 34px; padding: 0 12px; border: 1px solid rgba(235,228,209,.28); border-radius: 17px; background: rgba(10,8,7,.55); color: #ebe4d1; font: 14px Inconsolata, Consolas, monospace; letter-spacing: .06em; cursor: pointer; opacity: .75; transition: opacity .15s, border-color .15s; }
  #menuBtn:not(.mr-sfera):hover { opacity: 1; border-color: #c4211c; }
  #menuBtn.tondo { width: 44px; height: 44px; border-radius: 50%; padding: 0; justify-content: center; font-size: 15px; letter-spacing: -1px; }
  @media (max-width: 760px) {
    #menuK { flex-direction: column; overflow-y: auto; }
    .mk-col { width: auto; padding: max(18px, env(safe-area-inset-top)) 18px 6px max(18px, env(safe-area-inset-left)); }
    .mk-titolo { font-size: 46px; } .mk-dove { margin: 6px 0 12px; }
    .mk-voce { font-size: 19px; padding: 6px 10px 6px 14px; }
    .mk-piede { display: none; } .mk-sep { margin: 8px 14px; }
    .mk-pann { padding: 8px 18px max(24px, env(safe-area-inset-bottom)); overflow: visible; }
    .mk-pann.vuoto { display: none; }
    .mk-riga { font-size: 16px; } .mk-riga input[type=range] { width: 42vw; }
  }`;
  document.head.appendChild(css);

  const el = document.createElement('div'); el.id = 'menuK'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', 'menu');
  el.innerHTML = `<div class="mk-col"><h1 class="mk-titolo">PAUSA</h1><div class="mk-dove"></div><nav class="mk-voci"></nav><div class="mk-piede"></div></div><section class="mk-pann"></section>`;
  document.body.appendChild(el);
  const $v = el.querySelector('.mk-voci'), $p = el.querySelector('.mk-pann'), $dove = el.querySelector('.mk-dove'), $piede = el.querySelector('.mk-piede');
  // i tasti non arrivano al gioco mentre il menu e' aperto (ma Esc si')
  el.addEventListener('keydown', e => { if (e.code !== 'Escape') e.stopPropagation(); });
  ['pointerdown', 'mousedown', 'click', 'wheel', 'touchstart'].forEach(t => el.addEventListener(t, e => e.stopPropagation(), { passive: t === 'wheel' || t === 'touchstart' }));

  // IL MENU ROSSO: le tre lineette nella sfera rossa, come in tutti i siti. Qui piccola, in alto a destra
  let bottone;
  if (window.MenuRosso) { bottone = window.MenuRosso.sfera({ misura: touch ? 38 : 34, fisso: true, titolo: 'menu (Esc)' }); bottone.id = 'menuBtn'; }
  else {
    bottone = document.createElement('button'); bottone.id = 'menuBtn'; bottone.type = 'button';
    bottone.setAttribute('aria-label', 'menu'); bottone.title = 'menu (Esc)';
    if (touch) { bottone.classList.add('tondo'); bottone.textContent = '❚❚'; } else bottone.innerHTML = '<span style="opacity:.6">Esc</span> menu';
  }
  bottone.addEventListener('pointerdown', e => e.stopPropagation());
  bottone.addEventListener('click', e => { e.stopPropagation(); aperto ? chiudi(true) : apri(); });
  document.body.appendChild(bottone);
  const vecchio = document.getElementById('suono'); if (vecchio) vecchio.style.display = 'none';   // il suono adesso sta nel menu
  setInterval(() => { bottone.style.display = !aperto && viaggio.st.enabled && !schermataSu() && !document.pointerLockElement ? (bottone.classList.contains('mr-sfera') ? 'grid' : 'flex') : 'none'; }, 250);

  /* ---------------- le pagine ---------------- */
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const tasti = righe => `<div class="mk-tasti">${righe.map(([k, v]) => `<div>${k.split(' / ').map(x => `<kbd>${esc(x)}</kbd>`).join(' ')}</div><span>${esc(v)}</span>`).join('')}</div>`;
  /* LA MAPPA DELLA METRO: le stanze sono fermate. La linea rossa (la linea K) attraversa il museo,
     l'atrio e' lo scambio grande al centro, e da li' la linea blu scende alla stazione LIMINAL (la metro).
     Larga: la linea corre in orizzontale; stretta (telefono): in verticale. */
  function metroMappa(M, z, stretta) {
    const atrio = M.find(m => m.id === 'corridoio'), metro = M.find(m => m.id === 'metro');
    const linea = M.filter(m => m !== atrio && m !== metro);
    const meta = Math.ceil(linea.length / 2);
    const rossa = [...linea.slice(0, meta), atrio, ...linea.slice(meta)].filter(Boolean);
    const W = stretta ? 340 : 800, H = stretta ? 40 + rossa.length * 64 : 330;
    const P = new Map();
    rossa.forEach((m, i) => P.set(m, stretta ? { x: 130, y: 50 + i * 64 } : { x: 70 + i * ((W - 140) / (rossa.length - 1)), y: 120 }));
    const pa = P.get(atrio);
    if (metro && pa) P.set(metro, stretta ? { x: 58, y: pa.y + 96 } : { x: pa.x, y: 270 });
    let s = `<div class="mk-metro"><svg viewBox="0 0 ${W} ${H}" role="list" aria-label="mappa della metro">`;
    // le linee
    const pts = rossa.map(m => P.get(m)).map(p => `${p.x},${p.y}`).join(' ');
    s += `<polyline points="${pts}" fill="none" stroke="#c4211c" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
    if (metro && pa) {
      const pm = P.get(metro);
      const d = stretta ? `M${pa.x},${pa.y} L${pm.x + 22},${pa.y} Q${pm.x},${pa.y} ${pm.x},${pa.y + 22} L${pm.x},${pm.y}` : `M${pa.x},${pa.y} L${pm.x},${pm.y}`;
      s += `<path d="${d}" fill="none" stroke="#2b6cd9" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
    }
    // le targhe delle linee
    s += stretta ? `<text class="mk-linea" x="20" y="28" fill="#c4211c">K</text>` : `<text class="mk-linea" x="${W - 40}" y="60" fill="#c4211c">K</text>`;
    if (metro && pa) s += stretta ? `<text class="mk-linea" x="${P.get(metro).x - 40}" y="${pa.y + 8}" fill="#2b6cd9">L</text>` : `<text class="mk-linea" x="${pa.x + 24}" y="210" fill="#2b6cd9">L</text>`;
    // le fermate
    [...rossa, metro].filter(Boolean).forEach((m, i) => {
      const p = P.get(m), qui = m.zone.includes(z), grande = m === atrio || m === metro;
      const r = grande ? 15 : 11;
      const su = !stretta && m !== metro && (rossa.indexOf(m) % 2 === 0);   // le scritte una sopra, una sotto: non si pestano
      const tx = stretta ? (m === metro ? p.x + 4 : p.x + 26) : p.x, ty = stretta ? (m === metro ? p.y + 36 : p.y + 5) : (m === metro ? p.y + 36 : su ? p.y - 30 : p.y + 40);
      const an = stretta ? (m === metro ? 'middle' : 'start') : 'middle';
      s += `<g class="mk-ferm${qui ? ' qui' : ''}" data-m="${esc(m.id)}" role="listitem" tabindex="0" aria-label="${esc(m.nome)}">` +
        `<circle class="mk-tocco" cx="${p.x}" cy="${p.y}" r="30"/>` +
        (qui ? `<circle class="mk-onda" cx="${p.x}" cy="${p.y}" r="${r + 6}"/>` : '') +
        `<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="#0c0606" stroke="${m === metro ? '#2b6cd9' : '#f4ecd8'}" stroke-width="${grande ? 5 : 4}"/>` +
        (m.n && !grande ? `<text class="mk-num" x="${p.x}" y="${p.y + 4}">${esc(m.n)}</text>` : '') +
        `<text class="mk-nome" x="${tx}" y="${ty}" text-anchor="${an}">${esc(m.nome)}</text>` +
        `<text class="mk-dove" x="${tx}" y="${ty + 15}" text-anchor="${an}">${qui ? 'sei qui' : esc(m.dove || '')}</text></g>`;
    });
    return s + '</svg></div>';
  }
  function comandi() {
    const z = zona(), A = ctx.__armeria, armi = A && A.visibile;
    let h = '<h2>Comandi</h2>';
    if (touch) {
      const G = O.comandi === 'giro';
      h += '<h3>muoversi</h3>' + tasti([['levetta', 'camminare · in fondo: corri · spinta fino al lucchetto resta a correre da sola'], G ? ['telefono', 'muovilo per guardarti intorno'] : ['trascina', 'a destra, ovunque: ti guardi intorno'], ...(G ? [['strisciata', 'gira la visuale di colpo']] : []), ['le cose', 'si toccano da vicino: schermi, casse, manifesti. Le porte anche da lontano'], ['☰', 'questo menu']]);
      if (armi) h += '<h3>combattere</h3>' + tasti([G ? ['tocco', 'spari dove hai toccato · dito giù: a ripetizione'] : ['FUOCO', 'il tasto grande · tenuto: a ripetizione · trascinalo: tieni la mira'], ['MIRA', 'mirare · di nuovo: smetti'], ['RICARICA', 'compare quando manca qualche colpo'], ['l\'arma', 'in basso: tocco la prossima · tenuta: scegli'], ['RIPONI', 'metti via l\'arma · tocca di nuovo la scheda per riprenderla'], ['AFFERRA', 'prendi chi hai davanti · poi: lancialo · tenuto: strappalo']]);
      else h += '<h3>le armi</h3>' + tasti([['prendi l\'arma', 'in basso: in tutto il museo puoi sparare a tutto']]);
      if (z === 'fuori') h += '<h3>il mondo fuori</h3>' + tasti([['SALTA', 'saltare · due volte: più in alto'], ['SCATTO', 'scansarsi: mentre scatti non ti colpiscono'], ['GANCIO', 'compare quando guardi un aggancio: ti tira sui tetti'], ['TORRETTA', 'mettere quella che hai comprato o trovato'], ['mappa', 'tocca la mappa: da lì torni nei posti che hai liberato']]);
      if (z === 'gioco3') h += '<h3>punkman 3d</h3><p>mangia tutti i denti. Gli occhi grandi ti danno la mascella: i mostri diventano blu e si mordono.</p>' + tasti([['SPUTA', 'tira un boccone: chi lo prende resta fermo']]);
      if (z === 'gioco1') h += '<h3>il fanciullo</h3><p>in ogni stanza c\'è da trovare l\'uscita: un buco nel muro. La fiamma in alto si piega da quella parte. Le provviste sono per terra e sui mobili: ci sali col rampino. Lassù scarafaggi e ratti ci mettono di più ad arrivare, ma arrivano. Dalla quarta stanza lui ti cerca: non si ammazza. Si scappa, o si va sotto un mobile: in alto ti prende.</p>' + tasti([['PUNGE', 'lo stuzzicadenti, da vicino'], ['RAMPINO', 'ti porta via, o ti porta qui chi agganci'], ['GOMITOLO', 'chi ci passa resta impigliato; il gatto gli corre dietro']]);
      h += '<p style="font-size:14px;opacity:.6">classico o giroscopio, e la grandezza dei tasti: nelle opzioni.</p>';
      return h;
    }
    h += '<h3>muoversi</h3>' + tasti([['mouse', 'guardarti intorno'], ['W A S D / frecce', 'camminare'], ['Shift', 'correre'], [z === 'fuori' ? 'frecce' : 'Q / E', z === 'fuori' ? 'camminare anche così' : 'girarti'], ['clic', 'usare quello che hai al centro'], ['Esc', 'questo menu']]);
    if (armi || z === 'fuori' || z === 'gioco2') h += '<h3>combattere</h3>' + tasti([['clic', 'sparare · colpire'], ['tasto destro / C', 'mirare'], ['R', 'ricaricare'], ['1 – 9 / 0 / rotella', 'cambiare arma'], ['X', 'riporre l\'arma · riprenderla'], ['G', 'pugno (tre di fila: la spinta) · tenuto: afferra'], ['G guardando giù', 'pestone · con uno in mano: lo schianti'], ['clic con uno in mano', 'lo strappi in due']]);
    else h += '<h3>le armi</h3>' + tasti([['1 – 9 / X', 'prendere un\'arma: in tutto il museo puoi sparare a tutto'], ['X', 'riporla']]);
    if (z === 'fuori') h += '<h3>il mondo fuori</h3>' + tasti([['Spazio', 'saltare · due volte: più in alto · contro un bordo: ci si tira su'], ['Q', 'scatto: mentre scatti non ti colpiscono'], ['E', 'il gancio, quando guardi un aggancio azzurro'], ['F', 'ripetitori, casse, negozio, porte'], ['B', 'mettere una torretta'], ['M', 'la mappa: da lì torni nei posti che hai liberato']]);
    if (z === 'gioco2') h += '<h3>lucidus</h3>' + tasti([['Shift', 'correre'], ['Spazio', 'saltare, anche due volte · salire'], ['Q', 'lo scatto'], ['E', 'aprire le casse'], ['F', 'il negozio dell\'uomo lanterna'], ['B', 'costruire'], ['V', 'mettere'], ['M', 'la mappa'], ['T', 'la torcia']]);
    if (z === 'gioco3') h += '<h3>punkman 3d</h3><p>mangia tutti i denti. Gli occhi grandi ti danno la mascella: i mostri diventano blu e si mordono.</p>' + tasti([['clic / Spazio', 'sputare un boccone: chi lo prende resta fermo'], ['Q / E', 'girarti'], ['portali', 'ai due lati: sono la stessa porta']]);
    if (z === 'gioco1') h += '<h3>il fanciullo</h3><p>in ogni stanza c\'è da trovare l\'uscita: un buco nel muro. La fiamma in alto si piega da quella parte. Le provviste sono per terra e sui mobili: ci sali col rampino. Lassù scarafaggi e ratti ci mettono di più ad arrivare, ma arrivano. Dalla quarta stanza lui ti cerca: non si ammazza. Si scappa, o si va sotto un mobile: in alto ti prende.</p>' + tasti([['clic / Spazio', 'lo stuzzicadenti'], ['tasto destro / F', 'il rampino: se il puntino si accende sali fin lì; una bestia piccola la porta a te'], ['G', 'il gomitolo: chi ci passa resta impigliato'], ['X', 'prendere e riporre la balestrina, quando l\'hai trovata'], ['Shift', 'correre']]);
    return h;
  }
  function opzioni() {
    const r = (id, nome, ctrl) => `<div class="mk-riga" data-id="${id}"><span>${nome}</span>${ctrl}</div>`;
    const sl = (id, min, max, step, v, fmt) => `<input type="range" min="${min}" max="${max}" step="${step}" value="${v}" data-o="${id}" aria-label="${id}"><output>${fmt(v)}</output>`;
    const sn = (id, v) => `<button class="mk-sino${v ? ' si' : ''}" data-o="${id}" role="switch" aria-checked="${v}"></button>`;
    const q = ['auto', 'alta', 'media', 'bassa'];
    let h = '<h2>Opzioni</h2>';
    if (touch) {
      h += '<h3>comandi</h3>' + r('comandi', 'come si gioca', `<div class="mk-scelte">${[['classico', 'classico'], ['giro', 'giroscopio']].map(([k, n]) => `<button data-c="${k}" class="${(O.comandi || 'classico') === k ? 'si' : ''}">${n}</button>`).join('')}</div>`);
      h += `<p style="font-size:14px;opacity:.6">${O.comandi === 'giro' ? 'muovi il telefono per guardare; tocchi, e spari dove hai toccato.' : 'levetta a sinistra, trascini a destra per guardare, tasto per sparare. niente giroscopio.'}</p>`;
      h += r('tasti', 'grandezza dei tasti', sl('tasti', 0.8, 1.35, 0.05, O.tasti, v => Math.round(v * 100) + '%'));
      if (O.comandi === 'giro') h += r('sensG', 'quanto gira il giroscopio', sl('sensG', 0.6, 3, 0.1, O.sensG, v => (+v).toFixed(1)));
      else h += r('assist', 'la mira aiuta un poco', sn('assist', O.assist));
    }
    h += '<h3>suono</h3>';
    h += r('volume', 'volume', sl('volume', 0, 150, 5, O.volume, v => v + '%'));
    h += r('passi', 'volume dei passi', sl('passi', 0, 200, 10, O.passi, v => v + '%'));
    h += r('muto', 'muto', sn('muto', O.muto));
    h += '<h3>visuale</h3>';
    h += r('sens', touch ? 'sensibilità del dito' : 'sensibilità del mouse', sl('sens', 0.3, 2.5, 0.05, O.sens, v => (+v).toFixed(2)));
    h += r('invY', 'inverti su e giù', sn('invY', O.invY));
    h += r('fov', 'campo visivo', sl('fov', 55, 100, 1, O.fov, v => v + '°'));
    h += r('ondeggia', 'il passo muove la visuale', sn('ondeggia', O.ondeggia));
    h += '<h3>grafica</h3>';
    h += r('qualita', 'qualità', `<div class="mk-scelte">${q.map(x => `<button data-q="${x}" class="${O.qualita === x ? 'si' : ''}">${x}</button>`).join('')}</div>`);
    h += '<p style="font-size:14px;opacity:.5">auto: si abbassa da sola se il gioco rallenta.</p>';
    if (ctx.grafica) h += r('migliore', 'ombre, riflessi, luce nell\'aria', `<div class="mk-scelte">${[[1, 'sì'], [0, 'no']].map(([k, n]) => `<button data-g="${k}" class="${!!k === ctx.grafica.si ? 'si' : ''}">${n}</button>`).join('')}</div>`);
    if (PA.possibile()) h += r('pacco', 'tutto il sito 3D sul dispositivo', `<div class="mk-scelte"><button data-pacco class="${PA.scelta() === 'si' ? 'si' : ''}">${PA.scelta() === 'si' ? 'c\'è · libera lo spazio' : 'scarica'}</button></div>`);
    h += '<button class="mk-azione" data-ripristina>ripristina tutto</button>';
    return h;
  }
  function legaOpzioni() {
    $p.querySelectorAll('input[type=range]').forEach(i => {
      const out = i.nextElementSibling, k = i.dataset.o;
      const pinta = () => i.style.setProperty('--k', ((i.value - i.min) / (i.max - i.min) * 100) + '%'); pinta();
      i.addEventListener('input', () => { O[k] = +i.value; out.textContent = k === 'volume' || k === 'passi' ? i.value + '%' : k === 'tasti' ? Math.round(i.value * 100) + '%' : k === 'fov' ? i.value + '°' : (+i.value).toFixed(2); pinta(); if (k === 'volume') volume(); else if (k !== 'passi') applica(); salva(); });
      i.addEventListener('change', () => { if (k === 'volume') volume(); });
    });
    $p.querySelectorAll('.mk-sino').forEach(b => b.addEventListener('click', () => { const k = b.dataset.o; O[k] = !O[k]; b.classList.toggle('si', O[k]); b.setAttribute('aria-checked', O[k]); applica(); salva(); }));
    $p.querySelectorAll('.mk-scelte button[data-c]').forEach(b => b.addEventListener('click', () => { O.comandi = b.dataset.c; applica(); salva(); ctx.comandi && ctx.comandi.usaTipo(O.comandi, true); mostra('opzioni'); }));
    $p.querySelectorAll('.mk-scelte button[data-g]').forEach(b => b.addEventListener('click', () => { ctx.grafica.metti(b.dataset.g === '1').catch(() => { }); $p.querySelectorAll('.mk-scelte button[data-g]').forEach(x => x.classList.toggle('si', x === b)); }));
    { const b = $p.querySelector('[data-pacco]'); if (b) b.addEventListener('click', async () => { if (b.disabled) return; if (PA.scelta() === 'si') { await PA.cancella(); b.textContent = 'scarica'; b.classList.remove('si'); return; } b.disabled = true; try { const e = await PA.scarica(q => { b.textContent = 'scarico… ' + Math.floor(q * 100) + '%'; }); b.textContent = e.bene ? 'c\'è · libera lo spazio' : 'interrotto · riprova'; b.classList.toggle('si', e.bene); } catch (e) { b.textContent = 'non riesce · riprova'; } b.disabled = false; }); }
    $p.querySelectorAll('.mk-scelte button[data-q]').forEach(b => b.addEventListener('click', () => { O.qualita = b.dataset.q; $p.querySelectorAll('.mk-scelte button[data-q]').forEach(x => x.classList.toggle('si', x === b)); applica(); salva(); }));
    const rip = $p.querySelector('[data-ripristina]'); if (rip) rip.addEventListener('click', () => { Object.assign(O, BASE, { comandi: O.comandi }); applica(); salva(); mostra('opzioni'); });
  }
  function qui() {
    const z = zona(), extra = (ctx.menuZona[z] || []).find(p => p.riassunto);
    let h = `<h2>${esc(nomeZona(z))}</h2>`;
    h += extra ? extra.riassunto() : `<p>${esc(D.consiglio ? D.consiglio(z) : '')}</p>`;
    return h;
  }

  let aperto = false, pausaPrima = false, pagina = 'qui';
  function voci() {
    const z = zona(), V = [['qui', 'riprendi', touch ? '' : 'Esc']];
    (ctx.menuZona[z] || []).forEach(p => V.push(['z:' + p.id, p.nome, '']));
    V.push(['opzioni', 'opzioni', ''], ['comandi', 'comandi', '']); if (window.Profilo) V.push(['profilo', 'nome e lingua', '']);
    V.push(['sep']);
    if (mete && vai) V.push(['vai', 'vai a…', '']);
    else if (z !== 'corridoio') V.push(['corridoio', 'torna in piazza', '']);
    V.push(['siti', 'gli altri siti', '']);
    if (window.Consenso) V.push(['consenso', 'schermi e cookie', '']);
    V.push(['esci', 'esci · torna a liminal.exe', '']);
    $v.innerHTML = V.map(([id, n, k]) => id === 'sep' ? '<div class="mk-sep"></div>' : `<button class="mk-voce${pagina === id ? ' on' : ''}" data-v="${id}">${esc(n)}${k ? `<small>${k}</small>` : ''}</button>`).join('');
    $v.querySelectorAll('.mk-voce').forEach(b => {
      b.addEventListener('click', () => {
        const id = b.dataset.v;
        if (id === 'qui') { if (pagina === 'qui') chiudi(true); else mostra('qui'); return; }
        if (id === 'corridoio') { chiudi(false); vaiCorridoio(); return; }
        if (id === 'consenso') { window.Consenso.apri(); return; }
        if (id === 'esci') { location.href = 'index.html'; return; }   // a liminal.exe, alla scelta
        mostra(id);
      });
      b.addEventListener('mouseenter', () => b.focus({ preventScroll: true }));
    });
  }
  function mostra(id) {
    pagina = id; voci();
    $p.classList.remove('vuoto');
    if (id === 'opzioni') { $p.innerHTML = opzioni(); legaOpzioni(); }
    else if (id === 'comandi') $p.innerHTML = comandi();
    else if (id === 'profilo') { window.Profilo.riempi($p, { ricarica: () => { const z = zona(); location.href = 'radio-kaoss.html' + (/^gioco[123]$/.test(z) ? '?stanza=' + z : ''); } }); }   // i cartelli dipinti rinascono nell'altra lingua
    else if (id === 'vai') {   // IL TELETRASPORTO RAPIDO: l'atrio, Radio KaOsS, le stanze del museo, la metro
      const z = zona();
      $p.innerHTML = '<h2>vai a…</h2><p>la mappa della metro: tocca una fermata e ci sei.</p>' + metroMappa(mete(), z, $p.clientWidth < 560);
      $p.querySelectorAll('[data-m]').forEach(b => {
        b.addEventListener('click', () => { chiudi(false); vai(b.dataset.m); });
        b.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); chiudi(false); vai(b.dataset.m); } });
      });
    }
    else if (id === 'siti') {   // gli altri siti: lo stesso elenco che c'e' nel menu rosso di tutti i siti
      const S = window.MenuRosso ? window.MenuRosso.siti('', '3d') : [];
      $p.innerHTML = '<h2>gli altri siti</h2><p>lo stesso artista, in modi diversi di entrarci.</p><div class="mk-mete">' +
        S.map(s => `<button class="mk-meta${s.qui ? ' qui' : ''}" data-h="${esc(s.href)}">${esc(s.nome)}<small>${s.qui ? 'sei qui' : esc(s.sub)}</small></button>`).join('') + '</div>';
      $p.querySelectorAll('.mk-meta').forEach(b => b.addEventListener('click', () => { location.href = b.dataset.h; }));
    }
    else if (id.startsWith('z:')) { const pg = (ctx.menuZona[zona()] || []).find(p => 'z:' + p.id === id); $p.innerHTML = ''; if (pg) pg.disegna($p); }
    else { $p.innerHTML = qui(); if (touch && innerWidth < 760) $p.classList.add('vuoto'); }
    // riprendi: il primo bottone ha la riga "riprendi" in evidenza
    const b = $v.querySelector(`[data-v="${id}"]`); if (b && id !== 'qui') b.focus({ preventScroll: true });
  }
  ctx.menuRidisegna = () => { if (aperto) mostra(pagina); };

  function testata() {
    $dove.innerHTML = `${window.Profilo && window.Profilo.nome ? `<span data-no-lingua>${esc(window.Profilo.nome)}</span> · ` : ''}<span>sei in</span> <b>${esc(nomeZona(zona()))}</b>`;
    $piede.innerHTML = touch ? '' : 'Esc riprende · le opzioni restano anche la prossima volta';
  }
  addEventListener('profilo', () => { if (aperto) { testata(); voci(); } });   // cambiati il nome o la lingua: il menu si riscrive

  function apri(pg = 'qui') {
    if (aperto || schermataSu()) return;
    aperto = true; pausaPrima = !!ctx.pausa; ctx.pausa = true;
    viaggio.st.keys = {}; viaggio.st.joy.x = 0; viaggio.st.joy.y = 0;
    if (document.pointerLockElement) { uscitaProg = performance.now(); try { realeExit(); } catch (e) { } }
    testata();
    el.hidden = false; mostra(pg); requestAnimationFrame(() => el.classList.add('on'));
    const b = $v.querySelector('[data-v="qui"]'); if (b) b.focus({ preventScroll: true });
    ctx.suoni && ctx.suoni.evento && ctx.suoni.evento('tocco');
    fermaTutto(true);   // il gioco e' gia' fermo (ctx.pausa): adesso anche il suono
  }
  function chiudi(rientra) {
    if (!aperto) return;
    aperto = false; ctx.pausa = pausaPrima;
    el.classList.remove('on'); setTimeout(() => { if (!aperto) el.hidden = true; }, 220);
    fermaTutto(false);
    if (rientra && !touch) { try { const p = dom.requestPointerLock(); if (p && p.catch) p.catch(() => { }); } catch (e) { } }
    else if (!touch) ctx.say && ctx.say('clicca per tornare a guardarti intorno');
  }
  ctx.menu = { apri, chiudi, get aperto() { return aperto; } };

  /* ---------------- Esc ----------------
     Quando il mouse e' catturato il browser si tiene l'Esc: lo libera e basta. Allora si guarda
     quando il mouse torna libero: se non l'ha liberato il gioco (un negozio, un video che si apre
     chiamano exitPointerLock), e' stato Esc → il menu. */
  const realeExit = document.exitPointerLock ? document.exitPointerLock.bind(document) : () => { };
  let uscitaProg = 0;
  document.exitPointerLock = function () { uscitaProg = performance.now(); return realeExit(); };
  // c'e' gia' un'altra finestra sopra la scena? (il negozio, un video, un cabinato): Esc e' suo
  const sopra = () => { const e = document.elementFromPoint(innerWidth / 2, innerHeight / 2); return !!(e && e !== dom && !dom.contains(e) && !el.contains(e) && e !== document.body && e !== document.documentElement && e.id !== 'scena'); };
  let eraPreso = false;
  document.addEventListener('pointerlockchange', () => {
    const preso = document.pointerLockElement === dom;
    if (!preso && eraPreso && !aperto && performance.now() - uscitaProg > 450 && viaggio.st.enabled && !schermataSu() && !sopra()) apri();
    eraPreso = preso;
  });
  addEventListener('keydown', e => {
    if (e.code !== 'Escape') return;
    if (aperto) { e.preventDefault(); e.stopImmediatePropagation(); if (pagina !== 'qui') mostra('qui'); else chiudi(false); return; }
    if (document.pointerLockElement || !viaggio.st.enabled || schermataSu() || sopra()) return;
    e.preventDefault(); e.stopImmediatePropagation(); apri();
  }, true);
  // cambiando stanza (dalla metro, da una porta) il campo visivo torna quello scelto
  let zPrima = null; setInterval(() => { const z = zona(); if (z !== zPrima) { zPrima = z; setTimeout(fov, 50); } }, 400);

  applica();
  return ctx.menu;
}
