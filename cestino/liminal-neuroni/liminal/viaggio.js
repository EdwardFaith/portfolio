/* ============================================================
   liminal.exe — IL VIAGGIO: la pagina delle scelte.
   Scorrendo si scende lungo un filo solo:
     1 · L'OCCHIO, da solo, con lo spazio intorno
     2 · LA LETTERA: il nervo dell'occhio le corre accanto
     3 · I NEURONI: il nervo si apre in quattro cellule, e ogni
         cellula e' il tasto di un sito
     4 · IL CORRIDOIO: si passa in mezzo ai neuroni e si cammina.
         Un sito alla volta: l'immagine appesa davanti, il nome, che cos'e'
   poi si spegne tutto e comincia la storia (liminal/storia.js).
   Il mondo lo disegna liminal/corridoio.js; qui si decide dove sta la
   camera e dove cadono le scritte. I siti sono nella lista PORTE di
   avvio.js: togliendone uno, qui il corridoio si accorcia da solo (la
   cellula invece va tolta anche in tools/liminal-forgia/neuroni.py).

   Lo usa avvio.js:
     LiminalViaggio.html(porte, testo, firma) -> l'html della sezione
     LiminalViaggio.avvia({ L, sezione, porte, base, calmo, foto })
       -> { scorri(top), scelta() dove si sceglie (px), fine() dove finisce, tuffo(b) si entra, guasto(k) }
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalViaggio) return;
  var SANS = '"Segoe UI",system-ui,-apple-system,sans-serif';
  // quanto dura ogni pezzo, in schermate: l'occhio, la lettera, la sosta ai neuroni, il volo fino alla prima immagine, da un'immagine all'altra, l'uscita
  var OCCHIO = 1, LETTERA = 0.95, SOSTA = 0.32, VOLO = 1.12, PASSO = 0.86, USCITA = 0.72;
  var RITAGLIO = { classico: [0.09, 0, 0.82, 0.82] };   // la foto del sito classico in fondo e' vuota: si inquadra piu' stretta
  var ALTO8 = 8.4;                                  // lo schermo davanti ai neuroni e' alto 8.4 metri

  var CSS = '' +
    '#liminal section.lm-viaggio{--m:clamp(28px,4.2vw,88px);display:block;padding:0;min-height:0;background:#030303}#liminal section.lm-viaggio::after{content:"";position:absolute;left:0;right:0;top:100%;height:46vh;background:linear-gradient(#030303,rgba(3,3,3,.72) 34%,rgba(3,3,3,0));pointer-events:none;z-index:2}' +
    '#liminal .lm-palco{position:sticky;top:0;height:100vh;height:100svh;overflow:hidden;z-index:1}#liminal .lm-palco>.lm-corr{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    /* 1 · l'occhio */
    '#liminal .lm-prima{position:relative;z-index:2;box-sizing:border-box;height:100vh;height:100svh;margin-top:-100vh;margin-top:-100svh;padding:clamp(18px,3.4vh,40px) var(--m) 0;pointer-events:none}#liminal .lm-prima button{pointer-events:auto}' +
    '#liminal .lm-testata{position:relative;z-index:2;display:flex;align-items:center;gap:18px;min-height:34px;color:#fff4e4}' +
    '#liminal .lm-nome{flex:1;text-align:left;font:200 clamp(30px,2.7vw,48px)/1 ' + SANS + ';letter-spacing:-.04em;text-shadow:.02em 0 rgba(255,24,40,.7),-.02em 0 rgba(120,255,140,.3)}#liminal .lm-nome i{font-style:normal;color:#ff3b2b}' +
    '#liminal .lm-testata .orolo{font:300 clamp(15px,1.15vw,20px)/1 ' + SANS + ';font-variant-numeric:tabular-nums;color:#e3d6c7}#liminal .lm-suono-posto{flex:none;width:34px;height:34px;pointer-events:auto}' +
    '#liminal .lm-cima{position:absolute;left:0;right:0;top:50%;height:0}#liminal .lm-cima .lm-schermo,#liminal .lm-cima .lm-posto{--w:min(118vh,82vw,1360px);position:absolute;left:50%;top:0;width:var(--w);max-width:none;margin:calc(var(--w)*-.40) 0 0 calc(var(--w)*-.5);pointer-events:auto}#liminal .lm-cima .lm-schermo:not(.su-occhio):not(.va){cursor:default}' +
    '#liminal .lm-cima .lm-schermo.grande{position:fixed;margin:0}' +
    '#liminal .lm-prima.nasce .lm-cima{animation:lmNasce 1.6s cubic-bezier(.15,.8,.2,1) backwards}@keyframes lmNasce{from{opacity:0;transform:scale(.86)}}' +
    '#liminal .lm-prima.nasce .lm-testata{animation:lmNasceT 1s .5s backwards}@keyframes lmNasceT{from{opacity:0}}' +
    '#liminal .lm-filo{position:absolute;left:50%;bottom:0;width:min(420px,60vw);height:17%;margin:0;transform:translateX(-50%);padding:0;background:none;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent}#liminal .lm-filo:focus-visible{outline:1px dashed rgba(255,116,99,.8);outline-offset:-10px}' +
    /* 2 · la lettera: le parole si accendono mentre scendi */
    '#liminal .lm-lettera{position:relative;z-index:2;box-sizing:border-box;height:calc(' + LETTERA + '*100vh);height:calc(' + LETTERA + '*100svh);display:flex;align-items:center;pointer-events:none;padding-right:var(--m);padding-left:calc(50% - 31.5vh);padding-left:max(var(--m),calc(50% - 31.5svh))}' +
    '#liminal .descr{pointer-events:auto;max-width:21em;margin:0;text-align:left;font:200 clamp(23px,min(2.55vw,4.5vh),50px)/1.36 ' + SANS + ';letter-spacing:-.018em;color:#fff3e4;text-shadow:0 0 18px #030303,0 0 5px #030303}' +
    '#liminal .descr p{margin:0;text-wrap:pretty}#liminal .descr .firma{margin-top:1.05em;font-weight:300;font-size:.82em;color:#ff6a56}' +
    '#liminal .descr s{text-decoration:none;opacity:.10;transition:opacity .55s}#liminal .descr s.on{opacity:1}' +
    /* 3 · i neuroni: la cellula e' disegnata nel mondo, il tasto e' il suo corpo */
    '#liminal .lm-cellule{position:absolute;inset:0;z-index:2;pointer-events:none;opacity:0}' +
    '#liminal .lm-cellule .scelta{position:absolute;left:0;top:0;display:flex;align-items:center;justify-content:center;gap:0;padding:0;margin:0;background:none;border:0;border-radius:50%;overflow:visible;backdrop-filter:none;-webkit-backdrop-filter:none;color:#fff8ee;font:300 clamp(21px,min(2.4vw,4.2vh),46px)/1 ' + SANS + ';letter-spacing:-.02em;white-space:nowrap;text-shadow:0 0 16px #0b0202,0 0 6px #0b0202,0 1px 2px #0b0202;cursor:pointer;-webkit-tap-highlight-color:transparent;transition:color .25s,letter-spacing .5s cubic-bezier(.2,.8,.2,1)}' +
    '#liminal .lm-cellule .scelta::after{display:none}#liminal .lm-cellule .scelta:hover,#liminal .lm-cellule .scelta:focus-visible{background:none;outline:none;animation:none;color:#fff;letter-spacing:.012em}#liminal .lm-cellule .scelta:focus-visible{box-shadow:0 0 0 2px #fff4e4}' +
    '#liminal .lm-cellule.vive .scelta{pointer-events:auto}' +
    /* 4 · il corridoio */
    '#liminal .lm-staz{position:absolute;inset:0;z-index:2;opacity:0;visibility:hidden;pointer-events:none}#liminal .lm-staz .testo{position:absolute;top:50%;width:min(44vw,820px);transform:translateY(-50%);text-align:left}' +
    '#liminal .lm-staz.sx .testo{left:var(--m)}#liminal .lm-staz.dx .testo{right:var(--m);width:min(40vw,740px)}' +
    '#liminal .lm-staz::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,1,1,.82),rgba(4,1,1,.68) 38%,rgba(4,1,1,.40) 47%,rgba(4,1,1,0) 60%)}#liminal .lm-staz.dx::before{transform:scaleX(-1)}' +
    '#liminal .lm-staz h2{margin:0;font:200 clamp(46px,min(6.4vw,12.5vh),124px)/.96 ' + SANS + ';letter-spacing:-.045em;color:#fff4e4;text-shadow:0 0 30px rgba(3,1,1,.9)}' +
    '#liminal .lm-staz p{margin:clamp(14px,2.6vh,30px) 0 0;max-width:19em;font:300 clamp(18px,min(1.6vw,3vh),29px)/1.42 ' + SANS + ';color:#ecdfd0;text-shadow:0 0 14px #030101,0 0 4px #030101;text-wrap:pretty}' +
    '#liminal .lm-staz .scelta.entra{position:relative;display:inline-flex;flex-direction:row;align-items:center;gap:16px;width:auto;min-height:52px;margin:clamp(12px,2.6vh,30px) 0 0 -4px;padding:0 6px 0 4px;background:none;border:0;border-radius:4px;overflow:visible;backdrop-filter:none;-webkit-backdrop-filter:none;color:#fff8ee;font:300 clamp(20px,1.75vw,31px)/1 ' + SANS + ';letter-spacing:-.01em;cursor:pointer}' +
    /* «Entra» e' una sinapsi: il filo si allunga verso il nome */
    '#liminal .lm-staz .entra::before{content:"";width:46px;height:2px;border-radius:2px;background:linear-gradient(90deg,#ff3b2b,#ff8a6a);transition:width .45s cubic-bezier(.2,.8,.2,1),box-shadow .3s}#liminal .lm-staz .entra::after{content:"";position:absolute;left:0;top:50%;right:auto;height:9px;width:9px;margin:-4.5px 0 0 0;border-radius:50%;background:#ff4a38;opacity:1;transform:none;animation:none!important;transition:none}' +
    '#liminal .lm-staz .entra:hover,#liminal .lm-staz .entra:focus-visible{background:none;outline:none;animation:none}#liminal .lm-staz .entra:hover::before,#liminal .lm-staz .entra:focus-visible::before{width:84px;box-shadow:0 0 18px 1px rgba(255,70,50,.8)}#liminal .lm-staz .entra:focus-visible{box-shadow:0 0 0 2px #fff4e4}' +
    '#liminal .lm-staz .quadro{position:absolute;left:0;top:0;display:block;padding:0;margin:0;background:none!important;border:0;border-radius:0;overflow:visible;backdrop-filter:none;-webkit-backdrop-filter:none;cursor:pointer;animation:none!important}#liminal .lm-staz .quadro::after{display:none}#liminal .lm-staz.viva .scelta{pointer-events:auto}' +
    /* in piedi: la lettera accanto al nervo, l'immagine in alto e le parole sotto */
    '@media (max-aspect-ratio:115/100){#liminal section.lm-viaggio{--m:clamp(20px,5.6vw,60px)}#liminal .lm-prima{padding-top:calc(max(14px,1.8vh) + env(safe-area-inset-top,0px))}#liminal .lm-testata{gap:12px}' +
    '#liminal .lm-cima .lm-schermo,#liminal .lm-cima .lm-posto{--w:min(148vw,88vh)}' +
    '#liminal .lm-lettera{padding-left:calc(50% - 11.2vh);padding-left:max(18vw,calc(50% - 11.2svh))}#liminal .descr{max-width:none;font-size:clamp(20px,min(6vw,3.05vh),40px);line-height:1.36}' +
    '#liminal .lm-cellule .scelta{font-size:clamp(21px,min(6.5vw,3.15vh),42px)}' +
    '#liminal .lm-staz .testo,#liminal .lm-staz.dx .testo{left:var(--m);right:var(--m);width:auto;top:auto;bottom:calc(5.5vh + env(safe-area-inset-bottom,0px));bottom:calc(5.5svh + env(safe-area-inset-bottom,0px));transform:none}#liminal .lm-staz::before,#liminal .lm-staz.dx::before{transform:none;background:linear-gradient(0deg,rgba(4,1,1,.94),rgba(4,1,1,.82) 30%,rgba(4,1,1,0) 50%)}' +
    '#liminal .lm-staz h2{font-size:clamp(44px,min(13.4vw,7.6vh),108px)}#liminal .lm-staz p{margin-top:1.4vh;font-size:clamp(17px,min(4.7vw,2.5vh),30px);max-width:none}#liminal .lm-staz .scelta.entra{margin-top:1vh;font-size:clamp(20px,5.4vw,34px)}}' +
    /* il telefono sdraiato */
    '@media (min-aspect-ratio:115/100) and (max-height:560px){#liminal .lm-cellule .scelta{font-size:clamp(17px,4.7vh,24px)}#liminal section.lm-viaggio{--m:max(26px,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))}#liminal .lm-prima{padding-top:12px}#liminal .lm-nome{font-size:26px}#liminal .descr{font-size:clamp(17px,5.1vh,26px);max-width:25em}#liminal .lm-staz .scelta.entra{min-height:44px;margin-top:8px}#liminal .lm-staz p{margin-top:10px;font-size:clamp(16px,4.6vh,22px)}}' +
    /* senza WebGL2 (o senza movimento da disegnare): le stesse cose, una sotto l'altra */
    '#liminal .lm-viaggio.senza-gl{height:auto!important;display:flex;flex-direction:column}#liminal .senza-gl .lm-prima{order:1;margin-top:0}#liminal .senza-gl .lm-lettera{order:2;padding-left:var(--m)}#liminal .senza-gl .descr s{opacity:1}' +
    '#liminal .senza-gl .lm-palco{order:3;position:relative;height:auto;overflow:visible;padding:0 var(--m) 80px}#liminal .senza-gl .lm-cellule{position:relative;inset:auto;opacity:1!important;display:grid;grid-template-columns:repeat(auto-fit,minmax(max(150px,22%),1fr));gap:22px;margin-bottom:90px}#liminal .senza-gl .lm-cellule .scelta{position:relative;transform:none!important;width:auto!important;height:auto!important;min-height:120px;pointer-events:auto;background:radial-gradient(closest-side,#2a0806,#120303 70%,#4a120c 96%,transparent)}' +
    '#liminal .senza-gl .lm-staz{position:relative;inset:auto;opacity:1!important;visibility:visible!important;display:flex;gap:clamp(20px,4vw,70px);align-items:center;margin:0 0 70px;flex-wrap:wrap;pointer-events:auto}#liminal .senza-gl .lm-staz::before{display:none}#liminal .senza-gl .lm-staz .testo{position:static;transform:none;width:auto;flex:1 1 280px}#liminal .senza-gl .lm-staz .quadro{position:relative;transform:none!important;width:min(420px,86vw)!important;height:auto!important}#liminal .lm-staz .quadro img{display:block;width:100%;height:auto;border-radius:3px}' +
    '@media (prefers-reduced-motion:reduce){#liminal .lm-prima *,#liminal .descr s{animation:none!important;transition:none!important}}';

  function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function liscio(a, b, x) { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function mischia(a, b, k) { return a + (b - a) * k; }

  function html(porte, testo, firma) {
    function parole(t) { return t.split(' ').map(function (w) { return '<s>' + w + '</s>'; }).join(' '); }
    return '<section class="entra lm-viaggio">' +
      '<div class="lm-palco">' +
      '<div class="lm-cellule lm-quattro" role="group" aria-label="scegli il sito">' + porte.map(function (p) { return '<button type="button" class="scelta" data-v="' + p.v + '">' + p.n + '</button>'; }).join('') + '</div>' +
      porte.map(function (p, i) { return '<div class="lm-staz ' + (i % 2 ? 'dx' : 'sx') + '" data-v="' + p.v + '"><button type="button" class="scelta quadro" data-v="' + p.v + '" tabindex="-1" aria-hidden="true"></button><div class="testo"><h2>' + p.n + '</h2><p>' + p.d + '</p><button type="button" class="scelta entra" data-v="' + p.v + '" aria-label="entra: ' + p.n + '">Entra</button></div></div>'; }).join('') +
      '</div>' +
      '<div class="lm-prima nasce">' +
      '<div class="lm-testata"><span class="lm-nome" aria-hidden="true">liminal<i>.</i>exe</span><span class="orolo" aria-hidden="true">--:--</span><span class="lm-suono-posto"></span></div>' +
      '<div class="lm-cima"><div class="lm-schermo" role="button" tabindex="0" aria-label="guarda lo spot"><div class="lm-occhio-box"></div><video playsinline webkit-playsinline preload="metadata"></video></div></div>' +
      '<button type="button" class="lm-filo" aria-label="scendi: la lettera, poi i siti"></button></div>' +
      '<div class="lm-lettera"><div class="descr"><p>' + parole(testo) + '</p><p class="firma">' + parole(firma) + '</p></div></div>' +
      '</section>';
  }
  function stile() { if (document.getElementById('lm-css-viaggio')) return; var s = document.createElement('style'); s.id = 'lm-css-viaggio'; s.textContent = CSS; document.head.appendChild(s); }

  function avvia(o) {
    var L = o.L, sez = o.sezione, N = o.porte.length, calmo = o.calmo;
    var palco = sez.querySelector('.lm-palco'), cellule = sez.querySelector('.lm-cellule'), tasti = [].slice.call(cellule.children), staz = [].slice.call(sez.querySelectorAll('.lm-staz')), quadri = staz.map(function (s) { return s.querySelector('.quadro'); }), parole = [].slice.call(sez.querySelectorAll('.descr s'));
    var uN = OCCHIO + LETTERA, uV = uN + SOSTA, u0 = uV + VOLO, uF = u0 + (N - 1) * PASSO + USCITA, C = window.LiminalCorridoio ? LiminalCorridoio.monta(palco) : null;
    var INIZIO = window.LiminalCorridoio ? LiminalCorridoio.INIZIO : -14;
    if (!C) {
      sez.classList.add('senza-gl'); quadri.forEach(function (q, i) { q.innerHTML = '<img alt="" loading="lazy" src="' + o.foto(o.porte[i].v) + '">'; });
      return { scorri: function () { }, scelta: function () { return cellule.getBoundingClientRect().top + L.scrollTop - 90; }, lettera: function () { var q = sez.querySelector('.descr').getBoundingClientRect(); return q.top + L.scrollTop - (innerHeight - q.height) / 2; }, fine: function () { return sez.offsetTop + sez.offsetHeight; }, tuffo: function () { return false; }, inizioScelta: function () { return 1e9; }, riemergi: function () { }, riposa: function () { }, chiudi: function () { } };
    }
    sez.style.height = 'calc(' + (uF + 1).toFixed(3) + '*100vh)'; sez.style.height = 'calc(' + (uF + 1).toFixed(3) + '*100svh)';
    C.siti(o.porte.map(function (p) { return o.foto(p.v).replace(/^.*liminal\//, ''); })); C.luce(1);
    var vh = 1, vw = 1, alto = false, top = L.scrollTop, us = 0, scelta = [0, 0, 0, 0], sopra = -1, sopraQ = -1, tuffo = null, su = [0, 0, 0, 0], ultimaParola = -1, scossa = 0;
    function misura() { vh = palco.clientHeight || innerHeight; vw = palco.clientWidth || innerWidth; alto = vw / vh < 1.15; C.neuroni(alto); }
    misura(); addEventListener('resize', misura);

    /* dove sta appesa ogni immagine, e da dove la si guarda */
    var QW = 1.2, QH = 1.5, FOV = 1.12, FOV0 = 50 * Math.PI / 180;
    function posto(i) { var s = i % 2 ? -1 : 1; return { x: s * 0.72, y: 0.06, z: INIZIO - 9 - 8 * i, s: s }; }
    function sosta(i) {
      var p = posto(i), t = Math.tan(FOV / 2), asp = vw / vh, d;
      if (alto) { d = Math.max(QH / (2 * t * 0.50), QW / (2 * t * asp * 0.80)); return { x: p.x, z: p.z + d, sy: 0.30 }; }
      d = Math.max(QH / (2 * t * 0.70), QW / (2 * t * asp * 0.40)); return { x: p.x - p.s * d * t * asp * 0.47, z: p.z + d, sy: 0 };
    }
    /* la camera, per ogni punto della pagina (in schermate) */
    function strada(u, S) {
      var a = alto ? 1 : lim((vw / vh) / 1.70), scala = alto ? Math.min(1.12, (vw / vh) / 0.462) : Math.min(1.06, a), i, k, e;
      S.scala = scala; S.rol = 0; S.yaw = 0; S.pitch = 0; S.sx = 0; S.sy = 0; S.fov = FOV0; S.x = 0; S.y = 0;
      if (u <= uV) { S.y = Math.max(0, (uN - u) * ALTO8); S.z = 9 - 0.7 * liscio(uN - 0.15, uV, u); return; }
      var pr = sosta(0); S.fov = mischia(FOV0, FOV, liscio(uV, u0 - 0.35, u));
      if (u < u0 - 0.13) { k = (u - uV) / (u0 - 0.13 - uV); e = k * k * (1.9 - 0.9 * k); e = mischia(e, liscio(0, 1, k), 0.35); S.z = mischia(8.3, pr.z + 0.32, e); S.x = pr.x * liscio(0.62, 1, k); S.y = 0.10 * liscio(0.4, 0.8, k); S.sy = pr.sy * liscio(0.6, 1, k); S.rol = Math.sin(k * Math.PI) * 0.05; return; }
      S.y = 0.10; i = Math.min(N - 1, Math.max(0, Math.round((u - u0) / PASSO))); var c = u0 + i * PASSO, qui = sosta(i), p = posto(i);
      if (Math.abs(u - c) <= 0.13) { S.z = qui.z - (u - c) / 0.13 * 0.32; S.x = qui.x; S.sy = qui.sy; return; }
      if (u < c) { i--; c -= PASSO; qui = sosta(i); p = posto(i); }
      if (i === N - 1) { k = lim((u - c - 0.13) / (USCITA - 0.13)); S.z = mischia(qui.z - 0.32, p.z - 9, mischia(k, k * k, 0.6)); S.x = mischia(qui.x, -p.s * 0.42, liscio(0, 0.30, k)) * (1 - liscio(0.5, 1, k)); S.sy = qui.sy * (1 - liscio(0, 0.4, k)); return; }
      var poi = sosta(i + 1), q = posto(i + 1); k = (u - c - 0.13) / (PASSO - 0.26); e = mischia(k, liscio(0, 1, k), 0.75); S.z = mischia(qui.z - 0.32, poi.z + 0.32, e);
      // si scansa l'immagine passandole accanto, dall'altra parte
      var g = (S.z - p.z), lato = -p.s * 0.44; S.x = g > -0.6 ? mischia(qui.x, lato, liscio(qui.z - p.z - 0.32, 0.45, g)) : mischia(lato, poi.x, liscio(-0.6, poi.z - p.z + 0.32, g)); S.sy = mischia(qui.sy, poi.sy, e) * (1 - 0.75 * Math.sin(Math.PI * k)); S.rol = -p.s * 0.022 * Math.sin(k * Math.PI);
    }
    C.guida(function (S, ora, dt) {
      var u = top / vh, i; us = u < uV && us < uV + 0.02 || calmo ? u : us + (u - us) * (1 - Math.exp(-dt * 7.5)); if (Math.abs(us - u) < 0.0004) us = u;
      S.infinito = false; strada(us, S); S.neuroni = 1 - liscio(uV + 0.55, uV + 0.85, us); S.corridoio = liscio(uN - 0.42, uN - 0.02, us); S.vign = us < uV ? 0.55 : 0.72;
      S.buio = liscio(uF - 0.42, uF - 0.02, us);
      if (!calmo && us > uV && !tuffo) { var pas = Math.abs(u - us); S.y += Math.sin(S.z * 3.4) * 0.014 * liscio(0, 0.05, pas); }
      S.siti = o.porte.map(function (p, n) { var q = posto(n), c = u0 + n * PASSO; su[n] += ((sopraQ === n ? 1 : 0) - su[n]) * Math.min(1, dt * 9); return { n: n, x: q.x, y: q.y, z: q.z, w: QW, h: QH, l: 1, rotto: liscio(c + 0.27, c + 0.52, us), su: su[n], r: RITAGLIO[p.v] }; });
      for (i = 0; i < 4; i++) { scelta[i] += ((sopra === i ? 1 : 0) - scelta[i]) * Math.min(1, dt * 7); S.accese[i] = scelta[i]; }
      if (tuffo) {   // si entra: la camera ci casca dentro
        var k = lim((ora - tuffo.t0) / tuffo.ms), e = k * k * k; if (!tuffo.da) tuffo.da = { x: S.x, y: S.y, z: S.z, sx: S.sx, sy: S.sy, fov: S.fov };
        ['x', 'y', 'z'].forEach(function (a) { S[a] = mischia(tuffo.da[a], tuffo.a[a], a === 'z' ? e : Math.min(1, e * 1.6)); }); S.sy = tuffo.da.sy * (1 - e); S.fov = tuffo.da.fov * (1 + 0.35 * Math.sin(k * Math.PI)); S.rol = 0.12 * e; if (tuffo.cel >= 0) S.accese[tuffo.cel] = 1; else S.siti[tuffo.q].rotto = 0;
      }
      requestAnimationFrame(scritte);
    });
    /* le scritte vanno dove il mondo dice */
    function scritte() {
      var u = us, cel = C.cellule(), i, a = liscio(uN - 0.62, uN - 0.22, u) * (1 - liscio(uV + 0.02, uV + 0.26, u)) * (tuffo ? 0 : 1);
      cellule.style.opacity = a.toFixed(3); cellule.classList.toggle('vive', a > 0.5); cellule.style.visibility = u > uV + 0.4 ? 'hidden' : '';
      if (cel && a > 0) tasti.forEach(function (b, n) { var c = cel[n], s = C.stato.scala, p = C.dove(c[0] * s, c[1] * s, c[2]), q = C.dove((c[0] + c[3]) * s, (c[1] + c[4]) * s, c[2]); if (!p || !q) return; var w = (q[0] - p[0]) * vw, h = (p[1] - q[1]) * vh; b.style.width = (2 * w).toFixed(1) + 'px'; b.style.height = (2 * h).toFixed(1) + 'px'; b.style.transform = 'translate(' + (p[0] * vw - w).toFixed(1) + 'px,' + (p[1] * vh - h).toFixed(1) + 'px)'; });
      staz.forEach(function (s, n) {
        var d = u - (u0 + n * PASSO), v = (1 - liscio(0.17, 0.33, Math.abs(d))) * (tuffo ? 0 : 1); s.style.opacity = v.toFixed(3); s.style.visibility = v > 0.004 ? 'visible' : 'hidden'; s.classList.toggle('viva', v > 0.5); if (v <= 0.004) return;
        s.lastChild.style.marginTop = (alto ? -d * 46 : -d * 130).toFixed(1) + 'px'; var q = posto(n), p0 = C.dove(q.x - QW / 2 - 0.05, q.y + QH / 2 + 0.05, q.z), p1 = C.dove(q.x + QW / 2 + 0.05, q.y - QH / 2 - 0.05, q.z);
        if (p0 && p1) { var b = quadri[n]; b.style.width = ((p1[0] - p0[0]) * vw).toFixed(1) + 'px'; b.style.height = ((p1[1] - p0[1]) * vh).toFixed(1) + 'px'; b.style.transform = 'translate(' + (p0[0] * vw).toFixed(1) + 'px,' + (p0[1] * vh).toFixed(1) + 'px)'; }
      });
    }
    // la lettera: ogni parola si accende quando arriva all'altezza degli occhi
    function leggi() { var k = lim((top / vh - 0.42) / 0.46), n = calmo ? parole.length : Math.ceil(k * parole.length); if (n === ultimaParola) return; ultimaParola = n; parole.forEach(function (p, i) { p.classList.toggle('on', i < n); }); }
    function sul(e) { var b = e.target.closest && e.target.closest('.scelta'); sopra = b ? tasti.indexOf(b) : -1; sopraQ = b && sopra < 0 ? staz.indexOf(b.closest('.lm-staz')) : -1; }
    ['pointerover', 'focusin'].forEach(function (n) { sez.addEventListener(n, sul); }); ['pointerleave', 'focusout'].forEach(function (n) { sez.addEventListener(n, function () { sopra = sopraQ = -1; }); });
    var api = {
      scorri: function (t) { top = t; leggi(); }, scelta: function () { return Math.round((uN + 0.08) * vh); }, fine: function () { return uF * vh; }, altezza: function () { return vh; },
      quanto: function () { return top / vh; }, neuroni: uN, sosta: uV, lettera: function () { return Math.round(0.93 * vh); },
      tuffo: function (b) {
        if (calmo) return false; var i = tasti.indexOf(b), n = i < 0 ? staz.indexOf(b.closest('.lm-staz')) : -1, cel = C.cellule(); if (i < 0 && n < 0) return false; if (i >= 0 && !cel) return false;
        var s = C.stato.scala, a = i >= 0 ? { x: cel[i][0] * s, y: cel[i][1] * s, z: cel[i][2] + 0.75 } : (function (q) { return { x: q.x, y: q.y, z: q.z + 0.25 }; })(posto(n)); tuffo = { t0: performance.now(), ms: 820, a: a, cel: i, q: n, da: null }; return true;
      },
      riemergi: function () { tuffo = null; }, riposa: function (k) { C.riposa(k); }, chiudi: function () { removeEventListener('resize', misura); C.guida(null); }
    };
    leggi(); return api;
  }
  window.LiminalViaggio = { html: html, avvia: avvia, stile: stile };
})();
