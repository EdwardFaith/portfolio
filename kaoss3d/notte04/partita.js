/* =========================================================
   NOTTE 04 · LA PARTITA
   · prima e' in pace: si cammina fino in piazza e si attacca l'antenna.
     La festa sta in festa.js; quando finisce si chiama S.comincia()
   L'occhio in cielo guarda la citta' attraverso cinque ripetitori.
   Dove ce n'e' uno acceso la luce e' rossa e la gente non esce.
   · trovi il ripetitore, lo forzi, parte una canzone: quando finisce e'
     tuo (S.assalto segue FS.canzone, festa.js). Intanto ti vengono
     addosso a ondate; se ti allontani o cadi, la canzone si spegne e si
     ricomincia. Preso: va in onda Memorie del Cosmo (transizione.js) e
     quando torna l'immagine la citta' e' peggio di prima
   · le armi sono tre da subito: pistola, mitra, fucile. Le altre dal
     robot gentile. Dove il ripetitore e' tuo hai torretta, negozio e viaggio rapido. Ma la citta' si
     rovina: ogni ripetitore che prendi si spegne un pezzo, crescono le
     margherite grandi (rovina.js), e chi ti cerca e' di piu' e piu' forte
   · la gente non torna: sono tutti margherite (festa.js)
   · presi tutti e cinque si apre il portone della EDWARD INDUSTRIES:
     tre turni di fabbrica, chi sta nelle vasche si sveglia, poi Edward
   · dopo, la notte infinita: ondate senza fine in piazza, col record
   La moneta sono le teste di margherita. Si salva da solo.
   ========================================================= */
import * as T from 'three';
import { NODI, NOMI, quartiere, BUNKER, VALLE } from './citta.js?v=11';
import { MAPPA } from './luce.js?v=9';

const CHIAVE = 'kaoss/notte04b', VUOTO = { v: 1, festa: 0, nodi: [0, 0, 0, 0, 0], teste: 0, armi: [], pot: {}, casse: [], capo: 0, record: 0, uccisi: 0, visti: [] };
const NEGOZIO = [
  ['katana', 'la katana', 'taglia di netto, nessuna ricarica', 30, 'arma'], ['revolver', 'il revolver', 'uno in testa basta', 45, 'arma'], ['carabina', 'la carabina', 'col cannocchiale, trapassa i corpi', 70, 'arma'], ['lanciagranate', 'il lanciagranate', 'per quando sono troppi', 110, 'arma'],
  ['corazza', 'la corazza', 'meno danni · fino a tre volte', 40, 'pot', 3], ['scatto', 'il secondo scatto', 'due scatti di fila', 45, 'pot', 1], ['gancio', 'il cavo lungo', 'il gancio arriva a sessanta metri', 35, 'pot', 1], ['torretta', 'una torretta da portare', 'la metti dove vuoi, spara da sola', 20, 'cosa']
];

export const TRE = ['pistola', 'mitra', 'fucile'];   // le armi che hai gia'
export function creaPartita({ C, N, E, L, A, P, ctx, hi, suono, Y, sbarra, transizione }) {
  const touch = ctx.touch, D = leggi(), U = L.U, say = () => { }; const v = new T.Vector3(); let salvaT = 0;
  function leggi() { try { const q = JSON.parse(localStorage.getItem(CHIAVE)); if (q && q.v === 1) return { ...JSON.parse(JSON.stringify(VUOTO)), ...q }; } catch (e) { } return JSON.parse(JSON.stringify(VUOTO)); }
  const salva = () => { try { localStorage.setItem(CHIAVE, JSON.stringify(D)); } catch (e) { } }, presi = () => D.nodi.filter(Boolean).length;
  let FS = { fase: 'quiete', canzone: { t: 0, dur: 1, tace() { }, suona() { }, sotto() { } }, restano: () => 0 }; const S = { D, festa(z) { FS = z; if (D.festa) z.gioco(); if (S.finale) z.notte = .12; }, comincia() { D.festa = 1; salva(); assalta(0, true); }, assalto: null, infinita: null, capo: false, vista: 0, tempoLampo: 9, menu: false, finale: D.capo ? 1 : 0 };
  NODI.forEach((n, i) => U.uNodi.value[i].set(n.x, n.z, n.r, D.festa ? D.nodi[i] : 1));
  D.nodi.forEach((q, i) => q && torrettaNodo(i)); if (presi() === 5) apri(true);
  function torrettaNodo(i) { const n = NODI[i], a = i * 1.3 + .6; N.torrette.push({ x: n.x + Math.cos(a) * 6.6, z: n.z + Math.sin(a) * 6.6, y: C.altezza(n.x + Math.cos(a) * 6.6, n.z + Math.sin(a) * 6.6, 1.4), yaw: a, t: 0, n: null, fissa: 1 }); }
  function apri() { sbarra(false); }

  /* ================= lo schermo ================= */
  const el = document.createElement('div'); el.id = 'notte04'; el.hidden = true;
  const css = document.createElement('style'); css.textContent = `
  #notte04{position:fixed;inset:0;z-index:12;pointer-events:none;font:13px Inconsolata,Consolas,monospace;color:#efe8d6;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.6);user-select:none;-webkit-user-select:none}
  #notte04 .ob{position:absolute;left:max(18px,env(safe-area-inset-left));top:max(18px,env(safe-area-inset-top));max-width:min(300px,46vw);line-height:1.35}
  #notte04 .lu{font-size:11px;letter-spacing:.18em;opacity:.75}#notte04 .co{font-size:16px;margin:3px 0 7px;font-weight:600}
  #notte04 .no{display:flex;gap:6px;margin:6px 0}#notte04 .no i{width:13px;height:13px;transform:rotate(45deg);border:1.5px solid #ff4b38;background:rgba(255,60,40,.18)}#notte04 .no i.si{border-color:#7ff3ff;background:#7ff3ff;box-shadow:0 0 9px #4fe0ff}#notte04 .no i.va{animation:n4b .5s infinite alternate}@keyframes n4b{to{background:#ff4b38}}
  #notte04 .te{font-size:14px}#notte04 .te b{font-size:19px;margin-right:5px}
  #notte04 .mm{position:absolute;right:max(16px,env(safe-area-inset-right));top:max(70px,calc(env(safe-area-inset-top) + 64px));width:118px;height:118px;border-radius:50%;border:1.5px solid rgba(239,232,214,.5);background:rgba(4,8,12,.72)}
  #notte04 .me{position:absolute;left:0;top:0;text-align:center;font-size:11px;white-space:nowrap;will-change:transform}#notte04 .me i{display:block;width:12px;height:12px;margin:0 auto 5px;transform:rotate(45deg);border:2px solid #ffd27a;box-shadow:0 0 9px rgba(255,180,80,.7)}
  #notte04 .gg{position:absolute;left:0;top:0;width:30px;height:30px;margin:-15px 0 0 -15px;border:2px solid #7ff3ff;border-radius:50%;box-shadow:0 0 12px #38d6ff;will-change:transform}#notte04 .gg b{position:absolute;left:36px;top:6px;white-space:nowrap;color:#bff8ff}
  #notte04 .us{position:absolute;left:50%;bottom:23%;transform:translateX(-50%);padding:7px 14px;background:rgba(5,8,12,.72);border-left:3px solid #ffb35c;font-size:15px;white-space:nowrap}#notte04 .us kbd{font:700 13px Inconsolata,monospace;border:1px solid #efe8d6;padding:0 6px;margin-right:9px}
  #notte04 .ass{position:absolute;left:50%;top:max(34px,calc(env(safe-area-inset-top) + 32px));transform:translateX(-50%);width:min(430px,60vw);text-align:center}#notte04 .ass b{font-size:15px;letter-spacing:.08em}#notte04 .bar{height:7px;margin:6px 0;background:rgba(0,0,0,.6);border:1px solid rgba(239,232,214,.4)}#notte04 .bar i{display:block;height:100%;width:0;background:linear-gradient(90deg,#ff4b38,#ffb35c)}
  #notte04 .gr{position:absolute;left:0;right:0;top:27%;text-align:center;opacity:0;transition:opacity .45s}#notte04 .gr.on{opacity:1}#notte04 .gr b{display:block;font:italic 400 clamp(30px,6vw,64px)/1.05 Georgia,serif}#notte04 .gr span{font-size:14px;letter-spacing:.14em}
  #notte04 .sc{position:absolute;left:50%;bottom:max(26px,env(safe-area-inset-bottom));transform:translateX(-50%);display:flex;gap:6px}#notte04 .sc i{width:34px;height:4px;background:rgba(239,232,214,.22)}#notte04 .sc i b{display:block;height:100%;background:#7ff3ff}
  #notte04.pace .no,#notte04.pace .te,#notte04.pace .sc{display:none}
  #notte04 .fe{position:absolute;left:50%;top:50%;width:0;height:0}#notte04 .fe i{position:absolute;left:-26px;top:-132px;width:52px;height:16px;border-radius:50% 50% 0 0;background:radial-gradient(ellipse at 50% 100%,rgba(255,50,30,.95),transparent 70%);transform-origin:26px 132px;opacity:0}
  /* sul telefono: la mappa in alto a sinistra e l'obiettivo accanto, cosi' il pollice destro ha tutto il suo angolo (i tasti: comandi.js) */
  #notte04.dito .mm{left:max(12px,env(safe-area-inset-left));right:auto;top:max(12px,env(safe-area-inset-top));width:84px;height:84px;touch-action:none}#notte04.dito .ob{left:calc(max(12px,env(safe-area-inset-left)) + 98px);top:max(14px,env(safe-area-inset-top));max-width:min(230px,30vw)}#notte04.dito .co{font-size:14px;margin:2px 0 4px}#notte04.dito .lu{font-size:9.5px}#notte04.dito .no{margin:4px 0;gap:5px}#notte04.dito .no i{width:10px;height:10px}#notte04.dito .te{font-size:12px}#notte04.dito .te b{font-size:15px}#notte04.dito .ass{top:calc(44px + env(safe-area-inset-top,0px));width:min(270px,34vw)}#notte04.dito .ass b{font-size:12px}#notte04.dito .ass span{font-size:11.5px}#notte04.dito .bar{height:5px;margin:4px 0}#notte04.dito .sc,#notte04.dito .us{display:none!important}
  @media(orientation:portrait){#notte04.dito .mm{top:calc(max(12px,env(safe-area-inset-top)) + 22px)}#notte04.dito .ob{max-width:46vw;top:calc(max(14px,env(safe-area-inset-top)) + 22px)}}
  #n4pan{position:fixed;inset:0;z-index:66;display:flex;align-items:center;justify-content:center;background:rgba(2,5,9,.72);font:14px Inconsolata,Consolas,monospace;color:#efe8d6;padding:max(14px,env(safe-area-inset-top)) 14px}#n4pan[hidden]{display:none}#n4pan .ca{width:min(780px,100%);max-height:100%;overflow:auto;background:#0a0f15;border-top:3px solid #ff4b38;padding:20px 22px;box-sizing:border-box}
  #n4pan h2{font:italic 400 30px Georgia,serif;margin:0 0 4px}#n4pan .so{opacity:.75;margin-bottom:14px}#n4pan .li{display:grid;grid-template-columns:repeat(auto-fill,minmax(228px,1fr));gap:8px}#n4pan button{font:inherit;color:inherit;cursor:pointer}#n4pan .li button{display:grid;grid-template-columns:1fr auto;gap:2px 10px;text-align:left;background:#121a23;border:1px solid #2b3946;padding:10px 12px}#n4pan .li button:hover,#n4pan .li button:focus-visible{border-color:#ffb35c;outline:0}#n4pan .li button small{grid-column:1/3;opacity:.7;font-size:12px}#n4pan .li button em{font-style:normal;color:#ffd27a}#n4pan .li button[disabled]{opacity:.45;cursor:default}#n4pan .ch{float:right;background:none;border:1px solid #55636f;padding:6px 14px;min-height:36px}#n4pan canvas{display:block;width:100%;max-width:560px;margin:0 auto;touch-action:manipulation}
  @media (max-width:760px) and (orientation:portrait){#notte04 .mm{width:88px;height:88px}#notte04 .co{font-size:14px}#notte04 .ob{max-width:52vw}#notte04 .sc{bottom:max(8px,env(safe-area-inset-bottom))}#notte04 .ass{top:max(176px,calc(env(safe-area-inset-top) + 172px));width:min(300px,70vw)}#notte04 .gr{top:33%}#notte04 .us{bottom:33%;font-size:13px}#n4pan .ca{padding:14px}}
  @media (prefers-reduced-motion:reduce){#notte04 .no i.va{animation:none}}`;
  document.head.appendChild(css);
  el.innerHTML = `<div class="ob"><div class="lu"></div><div class="co"></div><div class="no">${NODI.map(() => '<i></i>').join('')}</div><div class="te"><b></b><span>teste</span></div></div><canvas class="mm" width="236" height="236"></canvas><div class="me"><i></i><span></span></div><div class="gg" hidden><b>${touch ? '' : 'E · gancio'}</b></div><div class="us" hidden></div><div class="ass" hidden><b></b><div class="bar"><i></i></div><span></span></div><div class="gr"><b></b><span></span></div><div class="sc"><i><b></b></i><i><b></b></i></div><div class="fe">${'<i></i>'.repeat(4)}</div>`;
  document.body.appendChild(el); const $ = s => el.querySelector(s), nn = [...el.querySelectorAll('.no i')], fe = [...el.querySelectorAll('.fe i')], sc = [...el.querySelectorAll('.sc i')], TC = ctx.comandi;
  const scrivi = (n, t) => { if (n._t !== t) { n._t = t; n.textContent = t; } }, mostra = (n, si) => { if (n.hidden === si) n.hidden = !si; };
  if (touch && TC) {   // i tasti di qui, attorno al pollice destro (comandi.js)
    el.classList.add('dito'); const z = 'fuori';
    TC.metti('salta', { zona: z, nome: 'salta', su: () => P.salta() });
    TC.metti('scatto', { zona: z, nome: 'scatto', su: () => P.scatta(), carica: () => Math.min(P.ricarica[0], D.pot.scatto ? P.ricarica[1] : 9) / 1.25 });
    TC.metti('gancio', { zona: z, nome: 'gancio', classe: 'azzurro', su: () => P.aggancia(), mostra: () => !!P.bersaglio && !P.gancio });
    TC.metti('torretta', { zona: z, nome: 'torretta', posto: 'extra1', su: () => piazza(), mostra: () => !!D.pot.torretta && D.festa, numero: () => D.pot.torretta });
    TC.usaDi(z, null);
  }
  let grT = 0; function grande(a, b, t = 3.2) { $('.gr b').textContent = a; $('.gr span').textContent = b || ''; $('.gr').classList.add('on'); grT = t; }

  /* ================= la mappa ================= */
  const MW = 512, MH = Math.round(MW * MAPPA.d / MAPPA.w), base = document.createElement('canvas'); base.width = MW; base.height = MH; const mk = MW / MAPPA.w, X = x => (x - MAPPA.x) * mk, Z = z => (z - MAPPA.z) * mk;
  S.ridisegna = () => { N.torrette.forEach(q => { if (q.fissa) q.y = C.altezza(q.x, q.z, 1.4); }); const f = base.getContext('2d'); f.fillStyle = '#0b1219'; f.fillRect(0, 0, MW, MH); f.fillStyle = '#17242f'; const { xs, zs } = C.isolati; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) f.fillRect(X(xs[i * 2]), Z(zs[j * 2 + 1]), X(xs[i * 2 + 1]) - X(xs[i * 2]), Z(zs[j * 2]) - Z(zs[j * 2 + 1])); f.fillStyle = '#0d3442'; f.fillRect(0, Z(-118), X(-137), Z(126) - Z(-118)); f.fillStyle = '#1d2c38'; f.fillRect(X(-57.5), Z(-53), X(55) - X(-57.5), Z(17.5) - Z(-53)); for (const p of C.palazzi) { f.fillStyle = p.H < 24 ? '#3d5262' : '#4d6577'; f.fillRect(X(p.x - p.w / 2), Z(p.z - p.d / 2), p.w * mk, p.d * mk); } f.fillStyle = 'rgba(127,243,255,.4)'; f.fillRect(X(57), Z(-108), 6 * mk, 230 * mk); }; S.ridisegna();
  const mm = $('.mm'), fm = mm.getContext('2d');
  function segni(f, s, tutto) {
    NODI.forEach((n, i) => { f.save(); f.translate(X(n.x), Z(n.z)); f.rotate(tutto ? 0 : ctx.viaggio.st.yaw); if (!D.nodi[i]) { f.fillStyle = 'rgba(255,60,40,.13)'; f.beginPath(); f.arc(0, 0, n.r * mk * .8, 0, 7); f.fill(); } f.rotate(Math.PI / 4); f.fillStyle = D.nodi[i] ? '#7ff3ff' : '#ff4b38'; f.fillRect(-s, -s, s * 2, s * 2); f.restore(); });
    f.fillStyle = '#ffd27a'; for (const [x, z] of [[-3, 143], [0, 160]]) { f.beginPath(); f.arc(X(x), Z(z), s * .8, 0, 7); f.fill(); } C.casse.forEach((c, i) => { if (D.casse.includes(c.id) || (!tutto && Math.hypot(c.x - P.x, c.z - P.z) > 45) || (tutto && !D.visti.includes(c.id))) return; f.fillStyle = '#ffb35c'; f.fillRect(X(c.x) - s * .6, Z(c.z) - s * .6, s * 1.2, s * 1.2); });
    f.fillStyle = presi() === 5 && !D.capo ? '#ff4b38' : '#5d6a75'; f.fillRect(X(VALLE.x) - s, Z(VALLE.z) - s, s * 2, s * 2);
  }
  let mmT = 0; function minimappa(dt) { if ((mmT -= dt) > 0) return; mmT = hi ? .06 : .12; const w = 236, k = 1.55; fm.setTransform(1, 0, 0, 1, 0, 0); fm.clearRect(0, 0, w, w); fm.save(); fm.beginPath(); fm.arc(w / 2, w / 2, w / 2, 0, 7); fm.clip(); fm.translate(w / 2, w / 2); fm.rotate(ctx.viaggio.st.yaw); fm.scale(k, k); fm.translate(-X(P.x), -Z(P.z)); fm.drawImage(base, 0, 0); segni(fm, 4, false); fm.fillStyle = '#ff5b46'; for (const n of N.lista) if (!n.morto && n.stato !== 'gira') { fm.beginPath(); fm.arc(X(n.x), Z(n.z), 2.3, 0, 7); fm.fill(); } fm.restore(); fm.fillStyle = '#fff'; fm.beginPath(); fm.moveTo(w / 2, w / 2 - 11); fm.lineTo(w / 2 + 8, w / 2 + 8); fm.lineTo(w / 2, w / 2 + 4); fm.lineTo(w / 2 - 8, w / 2 + 8); fm.fill(); }

  /* ================= i pannelli: negozio e mappa. Il gioco si ferma ================= */
  const pan = document.createElement('div'); pan.id = 'n4pan'; pan.hidden = true; pan.setAttribute('role', 'dialog'); document.body.appendChild(pan); let pausa0 = false;
  function pannello(fn) { if (!pan.hidden) return chiudi(); if (ctx.pausa) return; pausa0 = !!ctx.pausa; S.menu = true; ctx.pausa = true; try { document.pointerLockElement && document.exitPointerLock(); } catch (e) { } ctx.viaggio.st.keys = {}; A.grilletto = false; A.miraSu = false; pan.hidden = false; aperto0 = performance.now(); fn(); }
  let aperto0 = 0; for (const k of ['click', 'pointerdown']) pan.addEventListener(k, e => { if (performance.now() - aperto0 < 450) { e.stopPropagation(); e.preventDefault(); } }, true);   // sul telefono il tocco che apre non deve anche comprare
  function chiudi() { if (pan.hidden) return; pan.hidden = true; S.menu = false; ctx.pausa = pausa0; if (!touch) { try { const p = ctx.renderer.domElement.requestPointerLock(); p && p.catch && p.catch(() => { }); } catch (e) { } } }
  pan.addEventListener('pointerdown', e => { if (e.target === pan) chiudi(); }); addEventListener('keydown', e => { if (!pan.hidden && (e.key === 'Escape' || e.code === 'KeyM' || e.code === 'KeyF')) { e.stopImmediatePropagation(); e.preventDefault(); chiudi(); } }, true);
  function costo(q) { return q[4] === 'pot' ? q[3] * (1 + (D.pot[q[0]] || 0)) : q[3]; }
  function negozio() {
    const dis = () => { pan.innerHTML = `<div class="ca"><button class="ch">${touch ? '✕' : 'Esc ✕'}</button><h2>il robot gentile</h2><div class="so">«prenda quello che le serve. pago io? no. paga lei.» · hai <b>${D.teste}</b> teste di margherita</div><div class="li">${NEGOZIO.map((q, i) => { const ha = q[4] === 'arma' ? A.armi[q[0]].presa : q[4] === 'pot' ? (D.pot[q[0]] || 0) >= q[5] : false; return `<button data-i="${i}" ${ha || D.teste < costo(q) ? 'disabled' : ''}><b>${q[1]}${q[0] === 'corazza' && D.pot.corazza ? ' ' + D.pot.corazza + '/3' : ''}${q[0] === 'torretta' && D.pot.torretta ? ' · ne hai ' + D.pot.torretta : ''}</b><em>${ha ? 'è tua' : costo(q)}</em><small>${q[2]}</small></button>`; }).join('')}</div></div>`;
      pan.querySelector('.ch').onclick = chiudi; pan.querySelectorAll('.li button').forEach(b => b.onclick = () => { const q = NEGOZIO[b.dataset.i], c = costo(q); if (D.teste < c) return suono('no'); D.teste -= c; suono('compra'); if (q[4] === 'arma') { D.armi.push(q[0]); A.prendi(q[0]); } else D.pot[q[0]] = (D.pot[q[0]] || 0) + 1; salva(); dis(); }); }; dis();
  }
  function mappa() {
    pan.innerHTML = `<div class="ca"><button class="ch">${touch ? '✕' : 'M ✕'}</button><h2>la città</h2><div class="so">${presi() ? 'tocca un ripetitore tuo, o l\'hotel, per andarci' : 'i rombi rossi sono i ripetitori dell\'occhio'}</div><canvas width="${MW * 2}" height="${MH * 2}"></canvas></div>`; pan.querySelector('.ch').onclick = chiudi; const c = pan.querySelector('canvas'), f = c.getContext('2d'); c.style.maxHeight = '66vh'; c.style.width = 'auto'; c.style.maxWidth = '100%';
    f.scale(2, 2); f.drawImage(base, 0, 0); segni(f, 6, true); f.textAlign = 'center'; f.font = '600 12px Inconsolata,monospace'; f.lineWidth = 3; f.strokeStyle = '#0b1219'; const t = (s, x, z) => { f.strokeText(s, X(x), Z(z)); f.fillText(s, X(x), Z(z)); }; f.fillStyle = '#efe8d6'; NODI.forEach(n => t(n.nome, n.x, n.z + 13)); t('HOTEL · NEGOZIO', 0, 136); t('EDWARD INDUSTRIES', 0, -128); f.save(); f.translate(X(P.x), Z(P.z)); f.rotate(-ctx.viaggio.st.yaw); f.fillStyle = '#fff'; f.beginPath(); f.moveTo(0, -9); f.lineTo(6, 7); f.lineTo(0, 3); f.lineTo(-6, 7); f.fill(); f.restore();
    c.onclick = e => { const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * MAPPA.w + MAPPA.x, z = (e.clientY - r.top) / r.height * MAPPA.d + MAPPA.z; if (S.assalto || S.infinita || S.fab || N.boss.vivo) { chiudi(); return say('non adesso: ti stanno addosso.'); } if (Math.hypot(x - BUNKER.x, z - BUNKER.z) < 20) { chiudi(); viaggia(0, .2, 147, 0); return; } NODI.forEach((n, i) => { if (D.nodi[i] && Math.hypot(x - n.x, z - n.z) < 18) { chiudi(); arrivo(i); } }); };
  }
  function viaggia(x, y, z, yaw) { N.pulisci(); E.lampo(x, 1, z, 3, .6, [.4, 1.5, 1.6]); P.vai(x, y, z, yaw); suono('gancio'); }
  function arrivo(i) { const n = NODI[i], s = n.z > -20 ? 1 : 1; viaggia(n.x, n.y, n.z + 8.6 * s, 0); }

  /* ================= usare le cose ================= */
  let scelta = null;
  const capoNodo = n => ({ x: n.x, z: n.z });
  function guarda() {
    let s = null; const d = (x, z) => Math.hypot(P.x - x, P.z - z);
    if (!A.morto && !N.boss.vivo) {
      if (d(0, 160) < 4) s = ['l\'hotel', () => ctx.allaVault ? ctx.allaVault() : ctx.entra('codice'), [0, 1.5, 162, 1.6]]; else if (D.festa && d(-3.2, 143.5) < 2.6) s = ['il robot gentile · compra', () => pannello(negozio), [-3.2, 1.4, 143.5, .9]]; else if (d(11.5, 100) < 2.6) s = ['la metropolitana', () => ctx.metro ? ctx.metro() : ctx.entra('metro'), [11.5, 1.3, 100, 1.4]];
      else if (!D.festa) { if (FS.fase === 'quiete' && d(NODI[0].x, NODI[0].z) < 4.6) s = ['attacca l\'antenna', () => FS.attacca(), [NODI[0].x, NODI[0].y + 1.6, NODI[0].z, 1.6]]; for (const p of C.porte) if (d(p.x, p.z) < 1.9 && P.y < 1.5) s = ['una porta rossa · entra', () => ctx.entraCorrotta && ctx.entraCorrotta(p.id, { pos: [p.x + p.nx * .6, Y + .16 + P.OCCHI, p.z + p.nz * .6], yaw: Math.atan2(-p.nx, -p.nz), pitch: 0 }), [p.x, 1.2, p.z, 1]]; }
      else if (!S.assalto && !S.infinita && !S.fab) { NODI.forEach((n, i) => { if (d(n.x, n.z) < 4.4 && Math.abs(P.y - n.y) < 2.5) { s = !D.nodi[i] ? ['forza il ripetitore', () => assalta(i)] : i === 0 && D.capo ? [`la notte infinita${D.record ? ' · record: ondata ' + D.record : ''}`, infinita] : ['il robot gentile · compra', () => pannello(negozio)]; s[2] = [n.x, n.y + 1.6, n.z, 1.6]; } }); if (D.capo && !N.boss.morente && d(VALLE.x, VALLE.z) < 7) s = ['sveglia Edward di nuovo', chiamaCapo, [VALLE.x, 1.5, VALLE.z, 2]]; for (const p of C.porte) if (d(p.x, p.z) < 1.9 && P.y < 1.5) s = ['una porta rossa · entra', () => ctx.entraCorrotta && ctx.entraCorrotta(p.id, { pos: [p.x + p.nx * .6, Y + .16 + P.OCCHI, p.z + p.nz * .6], yaw: Math.atan2(-p.nx, -p.nz), pitch: 0 }), [p.x, 1.2, p.z, 1]]; }
      C.casse.forEach((c, i) => { if (!D.casse.includes(c.id) && d(c.x, c.z) < 2.2 && Math.abs(P.y - c.y) < 2.2) s = ['apri la cassa', () => cassa(i), [c.x, c.y + .4, c.z, .7]]; });
    } scelta = s; mostra($('.us'), !!s && !touch); if (s && !touch) { const t = s[0]; if ($('.us')._t !== t) { $('.us')._t = t; $('.us').innerHTML = `<kbd>F</kbd>${t}`; } } if (touch && TC) TC.usaDi('fuori', s ? { fn: s[1], dove: s[2] && [s[2][0], s[2][1] + Y, s[2][2]], r: s[2] && s[2][3] } : null);
  }
  const usa = () => { if (scelta) scelta[1](); }, vitaE = document.querySelector('[data-k="vita"]') || el;   // in pace la barra della vita non serve
  function cassa(i) { D.casse.push(C.casse[i].id); const t = 14 + D.casse.length * 3; D.teste += t; suono('cassa'); const c = C.casse[i]; E.lampo(c.x, c.y + .5, c.z, 2.6, .7, [1.6, 1, .4]); if (D.casse.length % 3 === 0) { D.pot.torretta = (D.pot.torretta || 0) + 1; grande(`+${t} teste`, 'E UNA TORRETTA', 2.6); } else grande(`+${t} teste`, `CASSA ${D.casse.length} DI ${C.casse.length}`, 2.4); salva(); }
  function piazza() { if (!D.pot.torretta) return; const y = ctx.viaggio.st.yaw, x = P.x - Math.sin(y) * 1.6, z = P.z - Math.cos(y) * 1.6; if (C.ostacolo(x, z, P.y, 1.2, .4)) return suono('no'); const mie = N.torrette.filter(q => !q.fissa); if (mie.length >= 4) N.torrette.splice(N.torrette.indexOf(mie[0]), 1); D.pot.torretta--; N.torrette.push({ x, z, y: C.altezza(x, z, P.y + .4), yaw: y + Math.PI, t: 0, n: null }); suono('compra'); salva(); }

  /* ================= le ondate ================= */
  const MISTI = liv => { const m = ['margherita', 'margherita', 'margherita', 'rossa']; if (liv > 0) m.push('guardia', 'drone'); if (liv > 1) m.push('guardia', 'rossa', 'drone'); return m; };
  function coda(liv, onda) { const n = Math.round(3 + onda * 2.6 + liv * 2.9), m = MISTI(liv + (onda > 1 ? 1 : 0)), q = []; for (let i = 0; i < n; i++) q.push(m[(Math.random() * m.length) | 0]); if (onda >= 2 && liv > 0) for (let i = 0; i < Math.ceil(liv * .7); i++) q.splice((q.length * .5) | 0, 0, 'bruto'); return q; }
  function assalta(i, festa) {
    S.assalto = { i, prog: 0, onda: 0, prima: festa ? 1 : 0, coda: [], t: 0, fuori: 0, calma: 0 }; if (!festa) { suono('carica', 1); FS.canzone.suona(presi()); }
    suono('allarme'); grande('resisti', 'FINCHÉ SUONA LA CANZONE', 3.6); N.rumore(60); U.uLampo.value = .8; FS.tetto = tetto(S.assalto);
  }
  /* quanti insieme: pochi all'inizio, di piu' man mano che la canzone va avanti e i ripetitori presi crescono */
  const tetto = a => Math.min(N.MAX, Math.round((hi ? 7 : 5) + presi() * (hi ? 2.6 : 1.4) + a.prog * (hi ? 9 : 5)));
  function sforna(q, x, z, dt, max, duro = 1) { q.t -= dt; if (q.t > 0 || !q.coda.length || N.vivi >= max) return; q.t = .34; const s = N.postoNascosto(x, z, 17, 34); if (s) N.nasce(q.coda.shift(), s, duro); }
  const QUANDO = [.012, .22, .42, .63, .845], minuti = s => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.floor(Math.max(0, s) % 60)).padStart(2, '0')}`;   // le ondate, in frazioni di canzone
  function aggiornaAssalto(dt) {
    const a = S.assalto, n = NODI[a.i], liv = presi(), Q = FS.canzone, d = Math.hypot(P.x - n.x, P.z - n.z), dentro = d < 24; a.fuori = dentro ? Math.max(0, a.fuori - dt * 2) : a.fuori + dt; a.prog = Math.min(1, Q.t / Q.dur); Q.sotto(!dentro);
    if (a.fuori > 14) return perso('troppo lontano: il ripetitore si è riacceso.'); if (Q.finita) { a.prog = 1; return preso(a.i); }
    FS.tetto = tetto(a); const folla = FS.restano(); a.calma = a.coda.length || N.inCaccia > 1 + liv || folla ? 0 : a.calma + dt;
    if (a.onda < 5 && a.prog >= QUANDO[a.onda]) { a.onda++; if (a.prima && a.onda <= 2) { /* bastano quelli della festa */ } else { a.coda.push(...coda(liv, a.prima ? 1 + a.onda * .3 : 1 + a.onda * .4)); suono('allarme', .6); if (a.onda === 5) grande('ancora poco', 'NON MOLLARE ADESSO', 2.6); } }
    else if (a.calma > 3.5 && a.prog < .97) { a.calma = 0; a.coda.push(...['margherita', 'margherita', liv ? 'rossa' : 'margherita', liv > 1 ? 'guardia' : 'margherita', 'margherita'].slice(0, 3 + (liv > 1 ? 2 : liv))); }
    sforna(a, n.x, n.z, dt, FS.tetto);
    mostra($('.ass'), !!S.assalto); scrivi($('.ass b'), n.nome); $('.ass .bar i').style.width = a.prog * 100 + '%'; scrivi($('.ass span'), dentro ? `la canzone finisce fra ${minuti(Q.dur - Q.t)} · ${N.inCaccia + folla} addosso` : `TORNA AL RIPETITORE · ${Math.ceil(14 - a.fuori)}`);
    if (Math.random() < dt * 9) E.tratto({ x: n.x, y: n.y + 9, z: n.z }, { x: n.x + (Math.random() - .5) * 5, y: n.y + Math.random() * 6, z: n.z + (Math.random() - .5) * 5 }, .06, [1.8, .3, .15], .12);
  }
  function perso(t) { S.assalto = null; FS.canzone.tace(); mostra($('.ass'), false); N.pulisci(true); if (t) say(t); }
  function preso(i) {
    const n = NODI[i]; S.assalto = null; FS.canzone.tace(); FS.tetto = 0; mostra($('.ass'), false); D.nodi[i] = 1; if (!A.armi.occhio.presa) setTimeout2(6, () => A.prendi('occhio'));   /* la prima antenna: l'occhio e' tuo, qui e in tutto il museo */
    if (presi() >= 2 && !A.armi.lanciafiamme.presa) setTimeout2(9, () => A.prendi('lanciafiamme')); const pr = 20 + presi() * 6; D.teste += pr; suono('preso'); S.onda = { x: n.x, z: n.z, r: 0 }; ctx.corpo?.scuoti?.(.9); for (const m of [...N.lista]) if (!m.morto && Math.hypot(m.x - n.x, m.z - n.z) < 70) { m.hp = 0; N.muori(m, { x: 0, y: 0, z: 0 }, true); } for (let k = 0; k < 4; k++) E.lampo(n.x, n.y + 1 + k * 3, n.z, 9 + k * 3, .9 + k * .15, [.4, 1.5, 1.6]); torrettaNodo(i); salva(); A.vita = 100; A.hud();
    const m = presi(); grande('è tuo', `${n.nome} · +${pr} TESTE · ${m} SU 5`, 4.5);
    /* poi salta il segnale: un pezzo di Memorie del Cosmo; quando torna l'immagine la citta' e' un altro posto */
    setTimeout2(2.6, () => transizione(m, () => { crollo(); if (m === 5) { setTimeout2(2.2, () => { apri(); suono('allarme', 1.2); grande('Edward Industries', 'IL PORTONE È APERTO', 5); }); } else setTimeout2(1.2, () => grande(...[['', ''], ['la città si spacca', 'SOTTO L\'ASFALTO CRESCE QUALCOSA'], ['si spengono i quartieri', 'SONO DI PIÙ, E PIÙ SVELTI'], ['non c\'è più nessuno', 'SOLO MARGHERITE'], ['l\'occhio sanguina', 'NE MANCA UNO']][m] || ['', ''], 4)); }));
  }
  /* la citta' cede: la terra trema, la luce va e viene, e in strada escono i fiori */
  function crollo() { suono('pesta', 1.4); suono('bum', .5); suono('tuono', 1); ctx.corpo?.scuoti?.(1.2); U.uLampo.value = 1.2; for (let i = 0; i < (hi ? 9 : 5); i++) { const a = Math.random() * 6.28, r = 5 + Math.random() * 16, x = P.x + Math.cos(a) * r, z = P.z + Math.sin(a) * r; if (!C.aperto(x, z)) continue; const y = C.altezza(x, z, P.y + 1); E.lampo(x, y + .2, z, 3, .7, [1.2, .5, .3], 1); E.emetti(v.set(x, y + .2, z), { x: 0, y: 1, z: 0 }, 12, 5, [[.35, .3, .26], [.18, .15, .14]], 1.6); E.petali(v, { x: 0, y: 1, z: 0 }, 6); } }
  const attese = []; const setTimeout2 = (t, f) => attese.push({ t, f });   // coi secondi del gioco: in pausa si fermano
  function infinita() { S.infinita = { onda: 0, coda: [], t: 0, attesa: 1.5, uccisi: 0 }; suono('allarme'); }
  function aggiornaInfinita(dt) { const a = S.infinita, n = NODI[0]; if (a.coda.length) a.ferma = 0; else if ((a.ferma = (a.ferma || 0) + dt) > 22) { a.ferma = 12; for (const q of N.lista) if (!q.morto && Math.hypot(q.x - P.x, q.z - P.z) > 9 && !C.vede({ x: P.x, y: P.y + 1.6, z: P.z }, { x: q.x, y: q.y + 1.2, z: q.z })) { const p = N.postoNascosto(P.x, P.z, 12, 26, true); if (p) { q.x = p.x; q.z = p.z; q.y = Math.max(p.y || 0, .1); } } }   // chi si e' perso per strada torna sotto: l'ondata non resta appesa a uno solo
    if (!a.coda.length && N.inCaccia === 0) { a.attesa -= dt; if (a.attesa < 0) { a.onda++; a.attesa = 5; a.coda = coda(Math.min(6, 1 + a.onda * .5), Math.min(9, a.onda)); grande(`ondata ${a.onda}`, a.onda > 1 ? `+${a.onda * 3} TESTE` : 'LA NOTTE INFINITA'); if (a.onda > 1) D.teste += a.onda * 3; if (a.onda > D.record) { D.record = a.onda; salva(); } suono('allarme', .8); A.vita = 100; A.hud(); } } sforna(a, P.x, P.z, dt, N.MAX, 1 + a.onda * .06); mostra($('.ass'), true); scrivi($('.ass b'), `LA NOTTE INFINITA · ONDATA ${a.onda}`); $('.ass .bar i').style.width = Math.min(100, D.record ? a.onda / D.record * 100 : 100) + '%'; scrivi($('.ass span'), a.coda.length + N.inCaccia ? `ne restano ${a.coda.length + N.inCaccia} · record ${D.record}` : `la prossima fra ${Math.ceil(Math.max(0, a.attesa))}`); if (Math.hypot(P.x - n.x, P.z - n.z) > 75) { S.infinita = null; mostra($('.ass'), false); say('hai lasciato la piazza: la notte si ferma qui.'); } }
  /* ---- LA EDWARD INDUSTRIES: entri, il portone si chiude, tre turni; poi lui ---- */
  function fabbrica(dt) {
    if (!S.fab) { if (presi() < 5 || D.capo || S.assalto || S.infinita || N.boss.vivo || N.boss.morente || A.morto || P.z > -123) return; S.fab = { onda: 0, coda: [], t: 0, attesa: 2.6 }; N.pulisci(); sbarra(true); suono('allarme', 1.2); suono('pesta', .8); grande('Edward Industries', 'QUI NASCONO LE MARGHERITE', 4.5); return; }
    const a = S.fab; a.t -= dt;
    if (!a.coda.length && N.inCaccia === 0) { a.attesa -= dt; if (a.attesa < 0) { a.attesa = 3; if (++a.onda > 3) { S.fab = null; mostra($('.ass'), false); chiamaCapo(); return; } a.coda = coda(5, a.onda + 1); suono('allarme', .8); if (a.onda > 1) grande(`turno ${a.onda}`, a.onda === 3 ? 'L\'ULTIMO' : ''); A.vita = Math.min(100, A.vita + 45); A.hud(); } }
    if (a.t <= 0 && a.coda.length && N.vivi < Math.min(N.MAX, 11 + a.onda * 3)) {   // si apre una vasca, non troppo vicina
      a.t = .42; const q = C.vasche.map(w => [Math.hypot(w.x - P.x, w.z - P.z), w]).filter(w => w[0] > 11).sort((x, y) => x[0] - y[0]).slice(0, 7), w = q.length && q[(Math.random() * q.length) | 0][1]; if (w) { const x = w.x - w.k * 3, z = w.z + (Math.random() - .5) * 1.6, n = N.nuovo(a.coda.shift(), x, .16, z, { caccia: true, onda: true }); if (n) { E.lampo(w.x, 3, w.z, 3.4, .5, [.5, 1.7, .6]); E.emetti(v.set(w.x - w.k * 1.6, 2.4, w.z), { x: -w.k, y: .6, z: 0 }, 14, 5, [[.4, 1.5, .5], [.7, 1.6, .8]], 1.3); suono('graffio', .5); } } }
    mostra($('.ass'), true); scrivi($('.ass b'), 'EDWARD INDUSTRIES'); $('.ass .bar i').style.width = Math.min(100, (a.onda - (N.inCaccia + a.coda.length ? 1 : 0)) / 3 * 100) + '%'; scrivi($('.ass span'), a.onda ? `turno ${a.onda} di 3 · ${N.inCaccia + a.coda.length}` : 'NON SEI IN LISTA');
  }
  function chiamaCapo() { N.pulisci(); N.boss.steso = 0; N.boss.nasci(); sbarra(true); S.capo = true; grande('Edward White', 'HA UCCISO DIO. ORA GUARDA TE.', 4.5); }
  function capoMorto() { const prima = !D.capo; D.capo = 1; D.teste += prima ? 150 : 60; salva(); setTimeout2(1.5, () => { suono('preso', 1.3); S.finale = 1; S.onda = { x: N.boss.x, z: N.boss.z, r: 0 }; grande('l\'occhio si chiude', prima ? 'LA CITTÀ RESPIRA' : '+60 TESTE', 7); }); setTimeout2(8.6, () => { if (prima) transizione(6, () => { }); }); setTimeout2(9, () => { N.boss.morente = 0; S.capo = false; sbarra(false); say('in piazza, al ripetitore, c\'è la notte infinita: ondate senza fine.'); }); }

  /* ================= quello che succede ================= */
  S.morto = (n, testa) => { D.uccisi++; if (!A.morto && A.vita < 100) { A.vita = Math.min(100, A.vita + (testa ? 8 : 5) * (1 - presi() * .09)); A.hud(); } /* chi spinge avanti si cura */
    const t = n.D.teste + (testa && n.tipo !== 'drone' ? 1 : 0); D.teste += t; suono('teste', .7); salvaT = Math.min(salvaT || 9, 3); };
  S.capoMorto = capoMorto; S.livello = () => D.festa && !S.finale ? presi() : 0;
  S.danno = (d, x, z) => { if (A.morto || P.invuln > 0) return; A.danneggia(d * [1, .8, .64, .5][D.pot.corazza || 0] * (.55 + presi() * .14)); /* all'inizio i colpi pesano la meta', alla fine un quarto in piu' */ const a = Math.atan2(x - P.x, z - P.z), y = ctx.viaggio.st.yaw, i = fe.reduce((b, q, k) => +q.style.opacity < +fe[b].style.opacity ? k : b, 0); fe[i].style.opacity = 1; fe[i].style.transform = `rotate(${(-(a - y) + Math.PI)}rad)`; ctx.corpo?.scuoti?.(Math.min(.7, d / 40)); };
  S.morte = () => { if (S.assalto) perso('ti hanno preso. il ripetitore è ancora loro.'); if (S.infinita) { say(`sei caduto all'ondata ${S.infinita.onda}. record: ${D.record}.`); S.infinita = null; mostra($('.ass'), false); } if (N.boss.vivo) { N.boss.via(); S.capo = false; sbarra(false); say('Edward è ancora lì. riprova quando sei pronto.'); } if (S.fab) { S.fab = null; sbarra(false); mostra($('.ass'), false); } N.pulisci(); let best = null, bd = 1e9; NODI.forEach((n, i) => { if (D.nodi[i]) { const d = Math.hypot(P.x - n.x, P.z - n.z); if (d < bd) { bd = d; best = i; } } }); if (P.z < -112 && presi() === 5) P.vai(0, .2, -106, 0); else if (best != null && bd < 130) arrivo(best); else P.vai(0, .2, 147, 0); salva(); };
  const tasto = e => { if (el.hidden || S.menu || e.repeat || ctx.pausa || /INPUT|TEXTAREA/.test(e.target?.tagName || '')) return; const f = { Space: P.salta, KeyQ: P.scatta, KeyE: P.aggancia, KeyF: usa, KeyM: () => pannello(mappa), KeyB: piazza }[e.code]; if (f) { if (e.code === 'Space') e.preventDefault(); f(); } }; addEventListener('keydown', tasto);
  mm.style.pointerEvents = 'auto'; mm.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (touch) setTimeout(() => pannello(mappa), 30); }); 

  /* ---- il segnale: dove andare ---- */
  function meta() { if (!D.festa) return FS.fase === 'quiete' ? { ...NODI[0], t: 'l\'antenna' } : null; if (S.assalto) return { ...NODI[S.assalto.i], t: '' }; if (N.boss.vivo || S.infinita) return null; if (presi() === 5) return D.capo ? { x: 0, z: -18, y: .6, t: 'la notte infinita' } : S.fab ? null : { x: 0, z: -120, y: 0, t: 'la Edward Industries' }; if (presi() === 0) return { ...NODI[0], t: 'il primo ripetitore' }; let b = null, bd = 1e9; NODI.forEach((n, i) => { const d = Math.hypot(P.x - n.x, P.z - n.z); if (!D.nodi[i] && d < bd) { bd = d; b = n; } }); return { ...b, t: b.nome.toLowerCase() }; }
  const me = $('.me'), gg = $('.gg'), cam = ctx.camera; function proietta(x, y, z, e, bordo) { v.set(x, Y + y, z).project(cam); const w = innerWidth, h = innerHeight; let X1 = (v.x * .5 + .5) * w, Y1 = (-v.y * .5 + .5) * h; const dietro = v.z > 1; if (bordo) { if (dietro) { X1 = w - X1; Y1 = h * .62; X1 = X1 < w / 2 ? 0 : w; } X1 = Math.max(54, Math.min(w - (touch ? 60 : 150), X1)); Y1 = Math.max(h * .2, Math.min(h * .72, Y1)); } else if (dietro) return false; e.style.transform = `translate(${X1.toFixed(1)}px,${Y1.toFixed(1)}px)${bordo ? ' translateX(-50%)' : ''}`; return true; }
  let hudT = 0, qPrima = '', luogoT = 0;
  function schermo(dt) {
    minimappa(dt); for (const q of fe) if (+q.style.opacity > 0) q.style.opacity = Math.max(0, +q.style.opacity - dt * 1.3); if (grT > 0 && (grT -= dt) <= 0) $('.gr').classList.remove('on');
    const m = meta(); mostra(me, !!m); if (m) { proietta(m.x, m.y + 5.5, m.z, me, true); scrivi(me.lastChild, `${m.t ? m.t + ' · ' : ''}${Math.round(Math.hypot(P.x - m.x, P.z - m.z))} m`); } const b = P.bersaglio && !P.gancio; let ok = false; if (b) ok = proietta(b.x, b.y + .8, b.z, gg, false); mostra(gg, ok); 
    sc.forEach((q, i) => { const si = i === 0 || D.pot.scatto; q.style.display = si ? '' : 'none'; if (si) q.firstChild.style.width = (1 - P.ricarica[i] / 1.25) * 100 + '%'; });
    if ((hudT -= dt) > 0) return; hudT = .2; guarda(); const q = quartiere(P.x, P.z); if (q !== qPrima) { qPrima = q; luogoT = 0; } scrivi($('.lu'), NOMI[q]);
    el.classList.toggle('pace', !D.festa); vitaE.style.visibility = D.festa ? '' : 'hidden'; $('.ob').style.visibility = D.festa || FS.fase === 'quiete' ? '' : 'hidden'; scrivi($('.co'), !D.festa ? (Math.hypot(P.x - NODI[0].x, P.z - NODI[0].z) < 24 ? 'attacca l\'antenna' : 'raggiungi l\'antenna in piazza') : N.boss.vivo ? 'colpisci l\'occhio e il cuore' : S.assalto ? 'difendi il ripetitore' : S.infinita ? 'resisti finché puoi' : S.fab ? 'resisti ai tre turni' : presi() === 5 ? (D.capo ? 'la città è tua' : 'entra nella Edward Industries') : presi() ? 'spegni gli altri ripetitori' : 'raggiungi la piazza e spegni il ripetitore'); nn.forEach((e, i) => { e.className = D.nodi[i] ? 'si' : S.assalto?.i === i ? 'va' : ''; }); scrivi($('.te b'), String(D.teste)); scrivi($('.te span'), 'teste di margherita' + (D.pot.torretta ? ` · torrette ${D.pot.torretta}${touch ? '' : ' (B)'}` : ''));
    C.casse.forEach((c, i) => { if (!D.visti.includes(c.id) && Math.hypot(c.x - P.x, c.z - P.z) < 34) D.visti.push(c.id); });
    if (N.boss.vivo) { mostra($('.ass'), true); scrivi($('.ass b'), 'EDWARD WHITE'); $('.ass .bar i').style.width = Math.max(0, N.boss.hp / N.boss.max * 100) + '%'; scrivi($('.ass span'), N.boss.atto === 'pesta' ? 'salta l\'onda' : N.boss.atto === 'raggio' ? 'corri, o mettiti al riparo' : N.boss.atto === 'razzi' ? 'via dai cerchi rossi' : ''); } else if (!S.assalto && !S.infinita && !S.fab) mostra($('.ass'), false);
  }

  /* ---- la vita di strada: chi ti cerca. Piu' ripetitori hai, piu' sono, e piu' grossi ---- */
  let patT = 3; function pattuglie(dt) {
    if (!D.festa || S.finale || S.assalto || S.infinita || S.fab || N.boss.vivo || N.boss.morente) return; const l = presi(); if ((patT -= dt) > 0) return; patT = 2.4 - l * .28; if (N.vivi > (hi ? 9 + l * 3 : 6 + l * 1.7)) return;
    const s = N.postoNascosto(P.x, P.z, 28, 60); if (!s || Math.hypot(s.x, s.z - 146) < 32 || Math.random() < .5 - l * .1) return;
    const t = Math.random(), g = t < .42 ? Array(3 + (l > 2)).fill('margherita') : t < .60 ? ['margherita', 'rossa', ...(l > 2 ? ['rossa'] : [])] : t < .80 ? (l ? ['guardia', 'drone', ...(l > 3 ? ['guardia'] : [])] : ['margherita', 'margherita']) : l > 1 ? ['bruto', ...(l > 3 ? ['margherita', 'rossa'] : [])] : ['drone', 'margherita'];
    g.forEach((q, k) => { const x = s.x + (k % 3 - 1) * 1.4, z = s.z + (k % 2) * 1.5; if (C.aperto(x, z)) N.nuovo(q, x, C.altezza(x, z, 1.2), z); });
  }

  let sguardo = 0;
  S.update = (t, dt) => {
    for (let i = attese.length - 1; i >= 0; i--) if ((attese[i].t -= dt) <= 0) { const f = attese.splice(i, 1)[0].f; f(); }
    if (S.assalto) aggiornaAssalto(dt); if (S.infinita) aggiornaInfinita(dt); fabbrica(dt); pattuglie(dt); FS.pace = !!S.finale; schermo(dt);
    NODI.forEach((n, i) => { const q = U.uNodi.value[i], m = D.nodi[i] || !D.festa && FS.fase !== 'guarda' ? 1 : S.assalto?.i === i ? S.assalto.prog * .25 : 0; q.w += (m - q.w) * Math.min(1, dt * 1.1); });
    if (S.onda) { S.onda.r += dt * 42; U.uOnda.value.set(S.onda.x, S.onda.z, S.onda.r, 0); if (S.onda.r > 240) { S.onda = null; U.uOnda.value.z = -1; } }
    if (salvaT > 0 && (salvaT -= dt) <= 0) salva();
    // l'occhio: ti segue; se lo fissi troppo, manda qualcuno
    const o = U.uOcchio.value, y = ctx.viaggio.st.yaw, a = Math.atan2(Math.sin(y), Math.cos(y)), chiuso = S.finale ? 1 : (Math.sin(t * .37) * Math.sin(t * .83) > .93 ? 1 : 0); o.x += (Math.max(-1, Math.min(1, P.x / 90)) - o.x) * dt; o.y += ((-.35 + Math.sin(t * .21) * .3) - o.y) * dt; o.z += (chiuso - o.z) * Math.min(1, dt * (S.finale ? .5 : 9)); o.w += ((S.finale || !D.festa && FS.fase !== 'guarda' ? 0 : 1) - o.w) * dt; if (S.finale) FS.notte = .12; U.uAlba.value += ((S.finale ? .55 : 0) - U.uAlba.value) * dt * .25;
    if (D.festa && !S.finale && !S.assalto && !N.boss.vivo && Math.abs(a) < .22 && ctx.viaggio.st.pitch > .3 && ctx.viaggio.st.pitch < .75) { sguardo += dt; if (sguardo > 4.5) { sguardo = -25; say('hai guardato in alto troppo a lungo. adesso lui guarda te.'); suono('allarme', .7); U.uLampo.value = 1; for (let i = 0; i < 2 + presi() / 2; i++) { const s = N.postoNascosto(P.x, P.z, 14, 30, true); if (s) N.nasce('drone', s); } } } else if (sguardo > 0) sguardo -= dt; else if (sguardo < 0) sguardo = Math.min(0, sguardo + dt);
    if (U.uNotte.value > .8 && (S.tempoLampo -= dt) < 0) { S.tempoLampo = 16 + Math.random() * 34; U.uLampo.value = .75; setTimeout2(.9 + Math.random() * 2, () => suono('tuono', .8)); } U.uLampo.value *= Math.exp(-dt * (3.2 + 5 * (Math.sin(t * 60) > 0 ? 1 : 0)));
  };
  S.attiva = si => { el.hidden = !si; if (!si) { vitaE.style.visibility = ''; chiudi(); if (S.assalto) perso(); S.infinita = null; if (S.fab) { S.fab = null; sbarra(false); } if (N.boss.vivo) { N.boss.via(); sbarra(false); } S.capo = false; FS.tetto = 0; N.pulisci(); salva(); } else [...TRE, ...D.armi].forEach(a => { if (A.armi[a]) A.armi[a].presa = true; }); };
  S.pericolo = () => N.boss.vivo ? 1 : S.fab ? .92 : S.assalto ? .8 : S.infinita ? .85 : Math.min(.6, N.inCaccia * .16);
  /* quanto dev'essere rovinata la citta' (rovina.js) */
  S.rovina = () => !D.festa ? 0 : S.finale ? .34 : FS.fase !== 'gioco' ? 0 : .10 + .18 * presi();
  S.grande = grande; S.presi = presi; S.salva = salva; S.assalta = assalta; S.chiamaCapo = chiamaCapo; S.usa = usa; Object.defineProperty(S, 'scelta', { get: () => scelta }); S.mappa = () => pannello(mappa); S.negozio = () => pannello(negozio); S.preso = preso;
  S.pagina = { id: 'citta', nome: 'la città', riassunto: () => `<p>ripetitori presi: <b>${presi()} su 5</b> · teste di margherita: <b>${D.teste}</b> · casse: <b>${D.casse.length}</b>${D.record ? ` · record: ondata <b>${D.record}</b>` : ''}</p><p>attacca l'antenna in piazza, e balla. la canzone è l'orologio: quando finisce il ripetitore è tuo. così per tutti e cinque. alla fine la valle, a nord.</p>`, disegna(e) { e.innerHTML = `<h2>la città</h2>${S.pagina.riassunto()}<p><button class="mk-voce" data-zero>ricomincia da capo la notte</button></p>`; const b = e.querySelector('[data-zero]'); b.onclick = () => { if (b.dataset.si) { try { localStorage.removeItem(CHIAVE); } catch (er) { } S.salva = () => { }; location.reload(); } else { b.dataset.si = 1; b.textContent = 'sicuro? tocca ancora: si perde tutto'; } }; } };
  return S;
}
