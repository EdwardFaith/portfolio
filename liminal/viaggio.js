/* ============================================================
   liminal.exe — IL VIAGGIO: la pagina delle scelte.
   Scorrendo si va avanti in un posto solo:
     1 · L'OCCHIO, da solo, con lo spazio intorno
     2 · LA PUPILLA: l'occhio e' un pozzo di codice, e ci si cade dentro
     3 · LA DESCRIZIONE: nel nero, in fondo alla pupilla, i segni si
         mettono in fila e diventano parole
     4 · IL CORRIDOIO: si accende la luce e si cammina. Un sito alla
         volta: l'immagine appesa davanti, il nome, che cos'e', «Entra»
   poi si spegne tutto e comincia la storia (liminal/storia.js).
   Chi ha fretta sceglie dalla sfera rossa in alto a destra (menu-rosso.js).
   Il mondo lo disegna liminal/corridoio.js; qui si decide dove sta la
   camera e dove cadono le scritte. I siti sono nella lista PORTE di
   avvio.js: togliendone uno il corridoio si accorcia da solo.

   Lo usa avvio.js:
     LiminalViaggio.html(porte, testo, firma) -> l'html della sezione
     LiminalViaggio.avvia({ L, sezione, porte, base, calmo, foto, occhio })     occhio(): l'occhio vero (liminal/bocca.js), o null
       -> { scorri(top), scelta(i) dove sta il sito i (px), fermata() davanti a quale sito si e' (-1 nessuno), fine(), tuffo(b) si entra, ... }
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalViaggio) return;
  var SANS = '"Segoe UI",system-ui,-apple-system,sans-serif';
  // in schermate: PAROLE quando comincia la descrizione, BUIO quando se n'e' andata, VIA quando si parte per il corridoio, PRIMO il primo sito; poi da un sito all'altro, e l'uscita
  var PAROLE = 0.92, LETTE = 1.46, BUIO = 1.86, VIA = 1.62, PRIMO = 2.72, PASSO = 0.96, USCITA = 0.72;
  var RITAGLIO = { classico: [0.09, 0, 0.82, 0.82] };   // la foto del sito classico in fondo e' vuota: si inquadra piu' stretta

  var CSS = '' +
    '#liminal section.lm-viaggio{--m:clamp(28px,4.2vw,88px);--t:clamp(18px,3.4vh,40px);display:block;padding:0;min-height:0;background:#030303}#liminal section.lm-viaggio::after{content:"";position:absolute;left:0;right:0;top:100%;height:46vh;background:linear-gradient(#030303,rgba(3,3,3,.72) 34%,rgba(3,3,3,0));pointer-events:none;z-index:2}' +
    '#liminal .lm-palco{position:sticky;top:0;height:100vh;height:100svh;overflow:hidden;z-index:1}#liminal .lm-palco>.lm-corr{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    /* 1 · l'occhio */
    '#liminal .lm-prima{position:absolute;inset:0;z-index:3;box-sizing:border-box;padding:var(--t) var(--m) 0;pointer-events:none}#liminal .lm-prima button{pointer-events:auto}#liminal.lm-fuori .lm-palco{overflow:visible}' +
    '#liminal .lm-testata{position:relative;z-index:2;display:flex;align-items:center;gap:14px;min-height:36px;padding-right:52px;color:#fff4e4}' +   // a destra c'e' la sfera rossa del menu
    'body:has(#liminal.in-cima) .mr-sfera.mr-fisso{--mr:36px!important;top:calc(clamp(18px,3.4vh,40px) + env(safe-area-inset-top,0px));right:clamp(28px,4.2vw,88px);opacity:1!important;pointer-events:auto}body:has(#liminal.lm-fuori) .mr-sfera,body:has(#liminal .lm-schermo.grande) .mr-sfera{display:none!important}' +
    '#liminal .lm-nome{flex:1;text-align:left;font:200 clamp(30px,2.7vw,48px)/1 ' + SANS + ';letter-spacing:-.04em;text-shadow:.02em 0 rgba(255,24,40,.7),-.02em 0 rgba(120,255,140,.3)}#liminal .lm-nome i{font-style:normal;color:#ff3b2b}' +
    '#liminal .lm-suono-posto{flex:none;width:36px;height:36px;pointer-events:auto}' +
    '#liminal .lm-cima{position:absolute;left:0;right:0;top:50%;height:0}#liminal .lm-cima .lm-schermo,#liminal .lm-cima .lm-posto{--w:min(118vh,82vw,1360px);position:absolute;left:50%;top:0;width:var(--w);max-width:none;margin:calc(var(--w)*-.40) 0 0 calc(var(--w)*-.5);pointer-events:auto}#liminal .lm-cima .lm-schermo:not(.su-occhio):not(.va){cursor:default}' +
    '#liminal .lm-cima .lm-schermo.grande{position:fixed;margin:0}' +
    '#liminal .lm-prima.nasce .lm-cima{animation:lmNasce 1.6s cubic-bezier(.15,.8,.2,1) backwards}@keyframes lmNasce{from{opacity:0;transform:scale(.86)}}' +
    '#liminal .lm-prima.nasce .lm-testata{animation:lmNasceT 1s .5s backwards}@keyframes lmNasceT{from{opacity:0}}' +
    '#liminal .lm-cima:has(.grande)~.lm-filo{visibility:hidden}#liminal .lm-filo{position:absolute;z-index:5;left:50%;bottom:0;width:min(420px,60vw);height:24%;margin:0;transform:translateX(-50%);padding:0;background:none;border:0;cursor:pointer;-webkit-tap-highlight-color:transparent}#liminal .lm-filo:focus-visible{outline:1px dashed rgba(255,116,99,.8);outline-offset:-10px}' +
    /* 2 · la descrizione: ogni parola arriva in codice, poi si legge */
    '#liminal .lm-lettera{position:absolute;inset:0;z-index:2;display:flex;align-items:center;justify-content:center;padding:0 var(--m);pointer-events:none;opacity:0;visibility:hidden}' +
    '#liminal .descr{max-width:23em;margin:0;text-align:left;font:200 clamp(24px,min(2.9vw,5.1vh),60px)/1.34 ' + SANS + ';letter-spacing:-.022em;color:#fff3e4;text-shadow:0 0 22px #030303,0 0 6px #030303}' +
    '#liminal .descr p{margin:0;text-wrap:pretty}#liminal .descr .firma{margin-top:1.1em;font-weight:300;font-size:.62em;letter-spacing:-.005em;color:#ff6a56}' +
    '#liminal .descr s{position:relative;display:inline-block;text-decoration:none;color:transparent;text-shadow:none;transition:color .28s .16s}#liminal .descr s.on{color:inherit;text-shadow:inherit}' +
    '#liminal .descr s::before{content:attr(data-c);position:absolute;left:0;top:0;bottom:0;width:100%;overflow:hidden;white-space:nowrap;font:700 .62em/2.16 Consolas,"DejaVu Sans Mono","Lucida Console",monospace;letter-spacing:.02em;color:#7dff8f;opacity:0}#liminal .descr s.on::before{animation:lmCod .42s steps(6) both}@keyframes lmCod{0%{opacity:0}18%{opacity:.9;color:#ffb02e}60%{opacity:.75;color:#7dff8f}100%{opacity:0}}' +
    /* 3 · il corridoio */
    '#liminal .lm-staz{position:absolute;inset:0;z-index:2;opacity:0;visibility:hidden;pointer-events:none}#liminal .lm-staz .testo{position:absolute;top:50%;width:min(44vw,820px);transform:translateY(-50%);text-align:left}' +
    '#liminal .lm-staz.sx .testo{left:var(--m)}#liminal .lm-staz.dx .testo{right:var(--m);width:min(40vw,740px)}' +
    '#liminal .lm-staz::before{content:"";position:absolute;inset:0;background:linear-gradient(90deg,rgba(4,1,1,.82),rgba(4,1,1,.68) 38%,rgba(4,1,1,.40) 47%,rgba(4,1,1,0) 60%)}#liminal .lm-staz.dx::before{transform:scaleX(-1)}' +
    '#liminal .lm-staz h2{margin:0;font:200 clamp(46px,min(6.4vw,12.5vh),124px)/.96 ' + SANS + ';letter-spacing:-.045em;color:#fff4e4;text-shadow:0 0 30px rgba(3,1,1,.9)}' +
    '#liminal .lm-staz p{margin:clamp(14px,2.6vh,30px) 0 0;max-width:21em;font:300 clamp(18px,min(1.55vw,2.9vh),29px)/1.46 ' + SANS + ';color:#ecdfd0;text-shadow:0 0 14px #030101,0 0 4px #030101;text-wrap:pretty}' +
    '#liminal .lm-staz .scelta.entra{position:relative;display:inline-flex;flex-direction:row;align-items:center;gap:16px;width:auto;min-height:52px;margin:clamp(12px,2.6vh,30px) 0 0 -4px;padding:0 6px 0 4px;background:none;border:0;border-radius:4px;overflow:visible;backdrop-filter:none;-webkit-backdrop-filter:none;color:#fff8ee;font:300 clamp(20px,1.75vw,31px)/1 ' + SANS + ';letter-spacing:-.01em;cursor:pointer}' +
    /* «Entra»: una riga rossa che si allunga */
    '#liminal .lm-staz .entra::before{content:"";width:46px;height:2px;background:#ff3b2b;transition:width .45s cubic-bezier(.2,.8,.2,1),box-shadow .3s}#liminal .lm-staz .entra::after{display:none}' +
    '#liminal .lm-staz .entra:hover,#liminal .lm-staz .entra:focus-visible{background:none;outline:none;animation:none}#liminal .lm-staz .entra:hover::before,#liminal .lm-staz .entra:focus-visible::before{width:88px;box-shadow:0 0 18px 1px rgba(255,70,50,.8)}#liminal .lm-staz .entra:focus-visible{box-shadow:0 0 0 2px #fff4e4}' +
    '#liminal .lm-staz .quadro{position:absolute;left:0;top:0;display:block;padding:0;margin:0;background:none!important;border:0;border-radius:0;overflow:visible;backdrop-filter:none;-webkit-backdrop-filter:none;cursor:pointer;animation:none!important}#liminal .lm-staz .quadro::after{display:none}#liminal .lm-staz.viva .scelta{pointer-events:auto}' +
    /* da lontano, nel monitor dell'inferno, resta solo l'immagine */
    '#liminal .lm-staz .testo,#liminal .lm-staz::before{transition:opacity .45s}#liminal.lm-fuori .lm-staz .testo,#liminal.lm-fuori .lm-staz::before{opacity:0}' +
    /* in piedi: l'immagine in alto e le parole sotto */
    '@media (max-aspect-ratio:115/100){#liminal section.lm-viaggio{--m:clamp(20px,5.6vw,60px)}#liminal section.lm-viaggio{--t:calc(max(14px,1.8vh) + env(safe-area-inset-top,0px))}body:has(#liminal.in-cima) .mr-sfera.mr-fisso{top:calc(max(14px,1.8vh) + env(safe-area-inset-top,0px));right:clamp(20px,5.6vw,60px)}#liminal .lm-testata{gap:12px;padding-right:48px}' +
    '#liminal .lm-cima .lm-schermo,#liminal .lm-cima .lm-posto{--w:min(148vw,88vh)}' +
    '#liminal .descr{max-width:none;font-size:clamp(22px,min(7vw,3.7vh),50px);line-height:1.34}#liminal .descr .firma{font-size:.72em}' +
    '#liminal .lm-staz .testo,#liminal .lm-staz.dx .testo{left:var(--m);right:var(--m);width:auto;top:auto;bottom:calc(4.4vh + env(safe-area-inset-bottom,0px));bottom:calc(4.4svh + env(safe-area-inset-bottom,0px));transform:none}#liminal .lm-staz::before,#liminal .lm-staz.dx::before{transform:none;background:linear-gradient(0deg,rgba(4,1,1,.94),rgba(4,1,1,.82) 30%,rgba(4,1,1,0) 50%)}' +
    '#liminal .lm-staz h2{font-size:clamp(44px,min(13.4vw,7.6vh),108px)}#liminal .lm-staz p{margin-top:1.4vh;font-size:clamp(16px,min(4.6vw,2.5vh),30px);max-width:none}#liminal .lm-staz .scelta.entra{margin-top:1vh;font-size:clamp(20px,5.4vw,34px)}}' +
    /* il telefono sdraiato */
    '@media (min-aspect-ratio:115/100) and (max-height:560px){#liminal section.lm-viaggio{--m:max(26px,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px));--t:12px}body:has(#liminal.in-cima) .mr-sfera.mr-fisso{top:12px;right:max(26px,env(safe-area-inset-left,0px),env(safe-area-inset-right,0px))}#liminal .lm-nome{font-size:26px}#liminal .descr{font-size:clamp(18px,6.2vh,30px);max-width:25em}#liminal .lm-staz .scelta.entra{min-height:44px;margin-top:8px}#liminal .lm-staz p{margin-top:10px;font-size:clamp(16px,4.6vh,22px)}}' +
    /* senza WebGL2 (o senza movimento da disegnare): le stesse cose, una sotto l'altra */
    '#liminal .lm-viaggio.senza-gl{height:auto!important;display:flex;flex-direction:column}#liminal .senza-gl .lm-prima{position:relative;inset:auto;height:100vh;height:100svh;margin:0 calc(var(--m)*-1)}#liminal .senza-gl .lm-lettera{position:relative;inset:auto;opacity:1!important;visibility:visible!important;min-height:80vh;padding:0}#liminal .senza-gl .descr s{color:inherit;text-shadow:inherit}' +
    '#liminal .senza-gl .lm-palco{position:relative;height:auto;overflow:visible;padding:0 var(--m) 80px}' +
    '#liminal .senza-gl .lm-staz{position:relative;inset:auto;opacity:1!important;visibility:visible!important;display:flex;gap:clamp(20px,4vw,70px);align-items:center;margin:0 0 70px;flex-wrap:wrap;pointer-events:auto}#liminal .senza-gl .lm-staz::before{display:none}#liminal .senza-gl .lm-staz .testo{position:static;transform:none;width:auto;flex:1 1 280px}#liminal .senza-gl .lm-staz .quadro{position:relative;transform:none!important;width:min(420px,86vw)!important;height:auto!important}#liminal .lm-staz .quadro img{display:block;width:100%;height:auto;border-radius:3px}' +
    '@media (prefers-reduced-motion:reduce){#liminal .lm-prima *,#liminal .descr s,#liminal .descr s::before{animation:none!important;transition:none!important}}';

  function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function liscio(a, b, x) { x = lim((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function mischia(a, b, k) { return a + (b - a) * k; }

  var scritto = ['', ''];
  var SEGNI = '0123456789ABCDEFGHKLMNPRSTUVXZ#%&?<>/=+*';
  function dice(t) { return window.tr ? tr(t) : t; }   // la frase si traduce intera, prima di spezzarla in parole
  function parole(t) { return dice(t).split(' ').map(function (w) { var c = ''; for (var i = 0; i < w.length + 1; i++) c += SEGNI[Math.random() * SEGNI.length | 0]; return '<s data-c="' + c.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '">' + w + '</s>'; }).join(' '); }
  function html(porte, testo, firma) {
    scritto = [testo, firma];
    return '<section class="entra lm-viaggio">' +
      '<div class="lm-palco">' +
      '<div class="lm-prima nasce">' +
      '<div class="lm-testata"><span class="lm-nome" aria-hidden="true">liminal<i>.</i>exe</span><span class="lm-suono-posto"></span></div>' +
      '<div class="lm-cima"><div class="lm-schermo" role="button" tabindex="0" aria-label="guarda lo spot"><div class="lm-occhio-box"></div><video playsinline webkit-playsinline preload="metadata"></video></div></div>' +
      '<button type="button" class="lm-filo" aria-label="scendi: la descrizione, poi i siti"></button></div>' +
      '<div class="lm-lettera"><div class="descr" data-no-lingua><p>' + parole(testo) + '</p><p class="firma">' + parole(firma) + '</p></div></div>' +
      porte.map(function (p, i) { return '<div class="lm-staz ' + (i % 2 ? 'dx' : 'sx') + '" data-v="' + p.v + '"><button type="button" class="scelta quadro" data-v="' + p.v + '" tabindex="-1" aria-hidden="true"></button><div class="testo"><h2>' + p.n + '</h2><p>' + p.d + '</p><button type="button" class="scelta entra" data-v="' + p.v + '" aria-label="entra: ' + p.n + '">Entra</button></div></div>'; }).join('') +
      '</div>' +
      '</section>';
  }
  function stile() { if (document.getElementById('lm-css-viaggio')) return; var s = document.createElement('style'); s.id = 'lm-css-viaggio'; s.textContent = CSS; document.head.appendChild(s); }

  function avvia(o) {
    var L = o.L, sez = o.sezione, N = o.porte.length, calmo = o.calmo;
    var palco = sez.querySelector('.lm-palco'), prima = sez.querySelector('.lm-prima'), testata = sez.querySelector('.lm-testata'), cima = sez.querySelector('.lm-cima'), filo = sez.querySelector('.lm-filo'), lettera = sez.querySelector('.lm-lettera'), descr = lettera.firstChild;
    var staz = [].slice.call(sez.querySelectorAll('.lm-staz')), quadri = staz.map(function (s) { return s.querySelector('.quadro'); }), parole_ = [].slice.call(sez.querySelectorAll('.descr s'));
    // chi cambia lingua dal menu mentre e' qui: la descrizione si riscrive
    addEventListener('profilo', function (e) { if (!e.detail || e.detail.che !== 'lingua') return; [].forEach.call(descr.children, function (p, i) { p.innerHTML = parole(scritto[i]); }); parole_ = [].slice.call(sez.querySelectorAll('.descr s')); ultimaParola = -1; });
    var u0 = PRIMO, uF = u0 + (N - 1) * PASSO + USCITA, C = window.LiminalCorridoio ? LiminalCorridoio.monta(palco) : null, INIZIO = window.LiminalCorridoio ? LiminalCorridoio.INIZIO : -14;
    if (!C) {
      sez.classList.add('senza-gl'); quadri.forEach(function (q, i) { q.innerHTML = '<img alt="" loading="lazy" src="' + o.foto(o.porte[i].v) + '">'; });
      function cimaDi(e) { return e.getBoundingClientRect().top + L.scrollTop; }
      return { scorri: function () { }, scelta: function (i) { return cimaDi(staz[i || 0]) - 90; }, fermata: function () { return -1; }, lettera: function () { return cimaDi(lettera); }, fine: function () { return sez.offsetTop + sez.offsetHeight; }, tuffo: function () { return false; }, riemergi: function () { }, riposa: function () { }, chiudi: function () { } };
    }
    sez.style.height = 'calc(' + (uF + 1).toFixed(3) + '*100vh)'; sez.style.height = 'calc(' + (uF + 1).toFixed(3) + '*100svh)';
    C.siti(o.porte.map(function (p) { return o.foto(p.v).replace(/^.*liminal\//, ''); })); C.luce(1);
    var Z0 = LiminalCorridoio.ALTURA, GIU = 9 * LiminalCorridoio.FONDO, vh = 1, vw = 1, alto = false, top = L.scrollTop, us = top / (palco.clientHeight || innerHeight), sopraQ = -1, tuffo = null, su = o.porte.map(function () { return 0; }), ultimaParola = -1, posa = 0, riposo = false, M = null, tM = -1e9, gocce = 0;
    function misura() { vh = palco.clientHeight || innerHeight; vw = palco.clientWidth || innerWidth; alto = vw / vh < 1.15; tM = -1e9; }
    misura(); addEventListener('resize', misura);
    /* dove sta l'occhio vero: il pozzo gli si mette sotto, casella per casella */
    function occhio(ora) {
      var e = o.occhio && o.occhio(), s = sez.querySelector('.lm-cima .lm-schermo'); if (!e || !s || !e.misure) return; var m = e.misure(); if (M) { M.gx = m.gx; M.gy = m.gy; M.v = m.v; } if (ora - tM < 400 || !(m.k > 4)) return; tM = ora;
      var x = 0, y = 0, n = s; while (n && n !== palco) { x += n.offsetLeft; y += n.offsetTop; n = n.offsetParent; } m.cx += x; m.cy += y; m.vw = vw; m.vh = vh; if (!M || ['cx', 'cy', 'k', 'cs', 'vw', 'vh'].some(function (a) { return Math.abs(M[a] - m[a]) > 0.3; })) C.pozzo(m); M = m;
    }

    /* dove sta appesa ogni immagine, e da dove la si guarda */
    var QW = 1.2, QH = 1.5, FOV = 1.12, FOV0 = 50 * Math.PI / 180;
    function posto(i) { var s = i % 2 ? -1 : 1; return { x: s * 0.72, y: 0.06, z: INIZIO - 9 - 8 * i, s: s }; }
    function sosta(i) {
      var p = posto(i), t = Math.tan(FOV / 2), asp = vw / vh, d;
      if (alto) { d = Math.max(QH / (2 * t * 0.42), QW / (2 * t * asp * 0.80)); return { x: p.x, z: p.z + d, sy: 0.43 }; }
      d = Math.max(QH / (2 * t * 0.70), QW / (2 * t * asp * 0.40)); return { x: p.x - p.s * d * t * asp * 0.47, z: p.z + d, sy: 0 };
    }
    /* la camera, per ogni punto della pagina (in schermate) */
    function strada(u, S) {
      var i, k, e, pr;
      S.rol = 0; S.yaw = 0; S.pitch = 0; S.sx = 0; S.sy = 0; S.fov = FOV0; S.x = 0; S.y = 0;
      if (u <= VIA) {   // si cade: lungo l'asse dell'iride, prima piano, poi di corsa; in fondo quasi fermi, nel nero
        var ax = M ? ((M.cx + (0.04 + S.gx) * M.k) - vw / 2) * 8.4 / vh / 9 : 0, ay = M ? (vh / 2 - (M.cy + (-0.03 + S.gy) * M.k)) * 8.4 / vh / 9 : 0, d;
        k = lim(u / 1.02); e = k < 0.42 ? 0.84 * k * k + 0.12 * k : 0; if (k >= 0.42) { var q = (k - 0.42) / 0.58, h0 = 0.84 * 0.42 * 0.42 + 0.12 * 0.42, v0 = (1.68 * 0.42 + 0.12) * 0.58; e = h0 + v0 * q + (3 * (1 - h0) - 2 * v0) * q * q + (v0 - 2 * (1 - h0)) * q * q * q; }
        d = e * (GIU + 3.5) + Math.max(0, u - 0.9) * 1.4; var asse = 1 - liscio(GIU + 1, GIU + 3.4, d); S.z = Z0 - d; S.x = ax * d * asse; S.y = ay * d * asse;
        S.fov = FOV0 + 0.42 * Math.sin(Math.PI * liscio(0.18, 1.05, u)); S.rol = calmo ? 0 : -0.30 * liscio(0.15, 0.95, u) * (1 - liscio(1.0, 1.5, u)); return;
      }
      pr = sosta(0); var zv = Z0 - (GIU + 3.5) - (VIA - 0.9) * 1.4; S.fov = mischia(FOV0, FOV, liscio(VIA, u0 - 0.35, u));
      if (u < u0 - 0.13) { k = (u - VIA) / (u0 - 0.13 - VIA); e = k * k * (1.9 - 0.9 * k); e = mischia(e, liscio(0, 1, k), 0.35); S.z = mischia(zv, pr.z + 0.32, e); S.x = pr.x * liscio(0.62, 1, k); S.y = 0.10 * liscio(0.4, 0.8, k); S.sy = pr.sy * liscio(0.6, 1, k); S.rol = Math.sin(k * Math.PI) * 0.05; return; }
      S.y = 0.10; i = Math.min(N - 1, Math.max(0, Math.round((u - u0) / PASSO))); var c = u0 + i * PASSO, qui = sosta(i), p = posto(i);
      if (Math.abs(u - c) <= 0.13) { S.z = qui.z - (u - c) / 0.13 * 0.32; S.x = qui.x; S.sy = qui.sy; return; }
      if (u < c) { i--; c -= PASSO; qui = sosta(i); p = posto(i); }
      if (i === N - 1) { k = lim((u - c - 0.13) / (USCITA - 0.13)); S.z = mischia(qui.z - 0.32, p.z - 9, mischia(k, k * k, 0.6)); S.x = mischia(qui.x, -p.s * 0.42, liscio(0, 0.30, k)) * (1 - liscio(0.5, 1, k)); S.sy = qui.sy * (1 - liscio(0, 0.4, k)); return; }
      var poi = sosta(i + 1); k = (u - c - 0.13) / (PASSO - 0.26); e = mischia(k, liscio(0, 1, k), 0.75); S.z = mischia(qui.z - 0.32, poi.z + 0.32, e);
      // si scansa l'immagine passandole accanto, dall'altra parte
      var g = (S.z - p.z), lato = -p.s * 0.44; S.x = g > -0.6 ? mischia(qui.x, lato, liscio(qui.z - p.z - 0.32, 0.45, g)) : mischia(lato, poi.x, liscio(-0.6, poi.z - p.z + 0.32, g)); S.sy = mischia(qui.sy, poi.sy, e) * (1 - 0.75 * Math.sin(Math.PI * k)); S.rol = -p.s * 0.022 * Math.sin(k * Math.PI);
    }
    C.guida(function (S, ora, dt) {
      var u = top / vh; us = calmo ? u : us + (u - us) * (1 - Math.exp(-dt * 7.5)); if (Math.abs(us - u) < 0.0004) us = u; if (us < 0.6) occhio(ora);
      // guardando giu' l'occhio si raddrizza: la pupilla viene incontro
      var dr = 1 - liscio(0, 0.34, us); S.gx = M ? M.gx * dr : 0; S.gy = M ? M.gy * dr : 0; S.occhio = us < BUIO + 0.7 && M ? 1 : 0; S.vis = Math.max(M ? M.v : 0, liscio(0, 0.12, us)); if (us < 0.002) S.vis = 0;
      S.dentro = liscio(0.10, 0.55, us); S.muro = liscio(0.06, 0.40, us); S.polvere = liscio(0.62, 0.95, us) * (1 - liscio(BUIO - 0.05, BUIO + 0.45, us)); gocce += ((riposo || !M || o.occhio && !o.occhio() ? 0 : 1) - gocce) * Math.min(1, dt * 3.2); S.gocce = gocce * (1 - liscio(0, 0.16, us)) * (M ? 0.35 + 0.65 * M.v : 0);
      S.infinito = false; strada(us, S); S.corridoio = liscio(BUIO - 0.06, BUIO + 0.16, us); if (!calmo && us > BUIO - 0.06 && us < BUIO + 0.18 && Math.sin(ora * 0.071) * Math.sin(ora * 0.023) > 0.25) S.corridoio *= 0.25; S.vign = us < VIA ? 0.6 : 0.72; S.alone = mischia(0.26, 0.95, liscio(VIA, BUIO + 0.1, us));   // i neon ci mettono un attimo ad accendersi
      S.buio = calmo ? liscio(uF - 0.42, uF - 0.02, us) : 0;   // il corridoio non si spegne piu': si scompone in caratteri, e i caratteri diventano il primo disegno (uscita(), storia.js)
      if (!calmo && us > VIA && !tuffo) { var pas = Math.abs(u - us); S.y += Math.sin(S.z * 3.4) * 0.014 * liscio(0, 0.05, pas); }
      S.siti = o.porte.map(function (p, n) { var q = posto(n), c = u0 + n * PASSO; su[n] += ((sopraQ === n ? 1 : 0) - su[n]) * Math.min(1, dt * 9); return { n: n, x: q.x, y: q.y, z: q.z, w: QW, h: QH, l: S.corridoio, rotto: liscio(c + 0.27, c + 0.52, us), su: su[n], r: RITAGLIO[p.v] }; });
      /* in fondo al corridoio, dopo l'ultimo sito, qualcuno sta in piedi al buio. Quando ci si avvicina saltano i neon e non c'e' piu' */
      if (!calmo) { var zc = posto(N - 1).z - 15, dz = S.z - zc, qui = liscio(8.6, 10.2, dz); if (dz < 10.4 && dz > 8.2) S.corridoio *= Math.sin(ora * 0.09) > -0.1 ? 0.12 : 1; S.chi = [zc, us > BUIO ? qui : 0, 0.52]; }
      if (tuffo) {   // si entra: la camera ci casca dentro
        var k = lim((ora - tuffo.t0) / tuffo.ms), e = k * k * k; if (!tuffo.da) tuffo.da = { x: S.x, y: S.y, z: S.z, sx: S.sx, sy: S.sy, fov: S.fov };
        ['x', 'y', 'z'].forEach(function (a) { S[a] = mischia(tuffo.da[a], tuffo.a[a], a === 'z' ? e : Math.min(1, e * 1.6)); }); S.sy = tuffo.da.sy * (1 - e); S.fov = tuffo.da.fov * (1 + 0.35 * Math.sin(k * Math.PI)); S.rol = 0.12 * e; S.siti[tuffo.q].rotto = 0;
      }
      requestAnimationFrame(scritte);
    });
    /* le scritte vanno dove il mondo dice */
    function scritte() {
      var u = us, a, v;
      // l'occhio vero lascia il posto a quello di codice nello spazio, che e' uguale e sta sotto
      v = 1 - liscio(0.002, 0.05, u); if (!riposo) { cima.style.opacity = v.toFixed(3); testata.style.opacity = (1 - liscio(0.04, 0.22, u)).toFixed(3); prima.style.visibility = u > 0.24 ? 'hidden' : ''; cima.style.pointerEvents = v < 0.5 ? 'none' : ''; }
      a = (1 - liscio(LETTE + 0.16, BUIO - 0.02, u)) * (u > PAROLE - 0.1 ? 1 : 0); lettera.style.opacity = a.toFixed(3); lettera.style.visibility = a > 0.004 ? 'visible' : 'hidden'; if (a > 0.004) { descr.style.transform = 'scale(' + (0.96 + 0.05 * liscio(PAROLE - 0.1, LETTE, u) + 0.16 * liscio(LETTE + 0.1, BUIO, u)).toFixed(4) + ')'; leggi(u); }
      staz.forEach(function (s, n) {
        var d = u - (u0 + n * PASSO), v = (1 - liscio(0.17, 0.33, Math.abs(d))) * (tuffo ? 0 : 1); s.style.opacity = v.toFixed(3); s.style.visibility = v > 0.004 ? 'visible' : 'hidden'; s.classList.toggle('viva', v > 0.5); if (v <= 0.004) return;
        s.lastChild.style.marginTop = (alto ? -d * 46 : -d * 130).toFixed(1) + 'px'; var q = posto(n), p0 = C.dove(q.x - QW / 2 - 0.05, q.y + QH / 2 + 0.05, q.z), p1 = C.dove(q.x + QW / 2 + 0.05, q.y - QH / 2 - 0.05, q.z);
        if (p0 && p1) { var b = quadri[n]; b.style.width = ((p1[0] - p0[0]) * vw).toFixed(1) + 'px'; b.style.height = ((p1[1] - p0[1]) * vh).toFixed(1) + 'px'; b.style.transform = 'translate(' + (p0[0] * vw).toFixed(1) + 'px,' + (p0[1] * vh).toFixed(1) + 'px)'; }
      });
    }
    // la descrizione: le parole arrivano una dopo l'altra, in fretta quanto si scorre
    function leggi(u) { var k = lim((u - PAROLE) / (LETTE - PAROLE)), n = Math.ceil(k * parole_.length); if (n === ultimaParola) return; ultimaParola = n; parole_.forEach(function (p, i) { p.classList.toggle('on', i < n); }); }
    function sul(e) { var b = e.target.closest && e.target.closest('.scelta'); sopraQ = b ? staz.indexOf(b.closest('.lm-staz')) : -1; }
    ['pointerover', 'focusin'].forEach(function (n) { sez.addEventListener(n, sul); }); ['pointerleave', 'focusout'].forEach(function (n) { sez.addEventListener(n, function () { sopraQ = -1; }); });
    var api = {
      /* L'USCITA: in fondo al corridoio l'immagine diventa codice (a: quanto), poi il codice si sparge e si rimette insieme nel
         primo disegno della storia (b: quanto). campione: il corridoio com'e' adesso, un colore per carattere */
      uscita: function () { var u = top / vh, s = Math.abs(u - us) > 1.6 ? u : us; return { a: liscio(uF - 0.60, uF - 0.24, s), b: lim((s - uF + 0.20) / 1.2), campione: C.campione }; },
      scorri: function (t) { top = t; }, scelta: function (i) { return Math.round((u0 + (i || 0) * PASSO) * vh); }, fine: function () { return uF * vh; }, altezza: function () { return vh; }, quanto: function () { return top / vh; }, lettera: function () { return Math.round((LETTE + 0.1) * vh); },
      fermata: function () { var i = Math.round((top / vh - u0) / PASSO); return i >= 0 && i < N && Math.abs(top / vh - u0 - i * PASSO) < 0.14 ? i : -1; },
      tuffo: function (b) {
        if (calmo) return false; var n = staz.indexOf(b.closest('.lm-staz')); if (n < 0) return false; var q = posto(n);
        tuffo = { t0: performance.now(), ms: 820, a: { x: q.x, y: q.y, z: q.z + 0.25 }, q: n, da: null }; return true;
      },
      riemergi: function () { tuffo = null; },
      // k: la pagina e' lontana, nel monitor dell'inferno. Le gocce sotto l'occhio si spengono, poi si smette di disegnare
      riposa: function (k) { riposo = !!k; clearTimeout(posa); if (k) posa = setTimeout(function () { C.riposa(true); }, 1100); else C.riposa(false); }, chiudi: function () { removeEventListener('resize', misura); C.guida(null); }
    };
    return api;
  }
  window.LiminalViaggio = { html: html, avvia: avvia, stile: stile };
})();
