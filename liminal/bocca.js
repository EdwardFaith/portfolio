/* ============================================================
   liminal.exe — la bocca di codice, l'occhio, il codice rosso.
   Lo usa liminal/avvio.js (va caricato prima di lui, in index.html).

   1 · L'INGRESSO. Lo schermo nero, e una bocca fatta di migliaia di
       simboli (cifre soprattutto, e segni strani): labbra lucide,
       denti con i riflessi. A riposo e' quasi chiusa e sorride. Al
       centro, sopra, come un vero accesso: la foto, EB, «Accedi».
   2 · IL CLICK. Il sorriso si allarga, la bocca si spalanca: il
       palato a cerchi, l'ugola, la lingua, la gola nera. Dalla gola
       sale un occhio (ciglia, iride a raggi verdi e arancio, riflesso
       sulla cornea) che si apre; la camera entra nell'iride, la
       pupilla si allarga e dentro c'e' il video di presentazione.
   3 · DOPO IL VIDEO. Un getto corto di codice rosso, e parte tutto.

   COME E' FATTA. Ogni casella della griglia chiede all'illustrazione
   «di che colore sei qui?» (una piccola pittura fatta di formule:
   luci, ombre, lucido delle labbra, fibre dell'iride). I colori
   finiscono in un'immagine minuscola, una casella = un pixel. Poi:
   · sotto, quell'immagine sfocata e scura (la pelle lucida);
   · sopra, un simbolo bianco per casella, piu' forte dove e' chiaro,
     e colorato col colore della sua casella (source-in).
   Lo zoom nell'occhio e' solo un cambio di coordinate.
   ============================================================ */
(function () {
  'use strict';

  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  // soprattutto cifre, come nelle immagini di riferimento, e qualche segno strano
  var GLIFI = '0123456789012345678901234567890123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789' +
    '\u0394\u039E\u03A3\u03A8\u03A9\u03BB\u00A5\u00A7#%&?<>/\\|=+*';
  var NG = GLIFI.length;

  function liscio(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  var V = '#8dff8a', R = '#ff3b2b';
  var CSS = '' +
    '#liminal .bocca{position:absolute;inset:0;z-index:3;cursor:crosshair;-webkit-tap-highlight-color:transparent;background:#000;font-family:Consolas,"Lucida Console",ui-monospace,monospace;text-align:left}' +
    '#liminal .bocca canvas.b{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '#liminal .bocca .hud{position:absolute;inset:0;pointer-events:none;color:#d8e2d8}' +
    '#liminal .bocca .hud b{font-weight:400}' +
    '#liminal .bocca .v{color:' + V + '}#liminal .bocca .r{color:' + R + '}' +
    /* le barre in alto e in basso */
    '#liminal .bocca .barra{position:absolute;left:0;right:0;display:flex;align-items:center;gap:14px;padding:0 18px;background:rgba(8,12,10,.86);border-color:#1f2a24;border-style:solid;border-width:0;font-size:14px;letter-spacing:.06em;white-space:nowrap}' +
    '#liminal .bocca .barra.su{top:0;height:46px;border-bottom-width:1px;padding-top:env(safe-area-inset-top,0px);box-sizing:content-box}' +
    '#liminal .bocca .barra.giu{bottom:0;height:40px;border-top-width:1px;font-size:13px;color:#9aa69c;padding-bottom:env(safe-area-inset-bottom,0px);box-sizing:content-box}' +
    '#liminal .bocca .barra .sp{flex:1}' +
    '#liminal .bocca .barra .sep{width:1px;align-self:stretch;background:#1f2a24}' +
    '#liminal .bocca .barra svg{width:22px;height:22px;flex:none}' +
    '#liminal .bocca .audio{pointer-events:auto;background:none;border:0;color:#e6ece6;font:inherit;letter-spacing:inherit;padding:6px 4px;cursor:pointer}' +
    '#liminal .bocca .audio:focus-visible{outline:1px solid ' + V + '}' +
    '#liminal .bocca .ver{position:absolute;top:58px;left:18px;font-size:12px;color:#9aa69c;letter-spacing:.06em}' +
    /* le finestre */
    '#liminal .bocca .fin{position:absolute;background:rgba(8,12,10,.82);border:1px solid #2b3630;box-shadow:0 10px 30px rgba(0,0,0,.6);font-size:10.5px;line-height:1.45;overflow:hidden}' +
    '#liminal .bocca .fin .ti{display:flex;gap:5px;align-items:center;height:16px;padding:0 6px;border-bottom:1px solid #222c26;color:#6f7a72;font-size:9px}' +
    '#liminal .bocca .fin .ti i{width:6px;height:6px;border-radius:50%;background:#e04a3a}#liminal .bocca .fin .ti i+i{background:#e0b23a}#liminal .bocca .fin .ti i+i+i{background:#46c25a}' +
    '#liminal .bocca .fin .ti s{margin-left:auto;text-decoration:none;letter-spacing:.3em}' +
    '#liminal .bocca .fin .co{padding:6px 9px;white-space:pre;color:#c9d3ca}' +
    '#liminal .bocca .fin canvas{display:block;width:100%}' +
    '#liminal .bocca .fin .tt{padding:7px 10px 2px;font-size:12.5px;letter-spacing:.05em;color:#e6ece6}' +
    '#liminal .bocca .fin.av{display:flex;gap:10px;align-items:center;padding:8px 10px;border-color:#3a2a28}' +
    '#liminal .bocca .fin.av svg{width:34px;height:34px;flex:none}' +
    '#liminal .bocca .icone{position:absolute;display:flex;gap:10px}' +
    '#liminal .bocca .icone span{width:62px;height:62px;display:flex;align-items:center;justify-content:center;background:rgba(8,12,10,.82);border:1px solid #2b3630}' +
    '#liminal .bocca .icone svg{width:34px;height:34px}' +
    '#liminal .bocca .perc{display:block;height:8px;margin:6px 10px;border:1px solid #3a2a28}' +
    '#liminal .bocca .perc i{display:block;height:100%;width:98.4%;background:' + R + ';box-shadow:0 0 8px ' + R + '}' +
    '#liminal .bocca .scritte{position:absolute;inset:0;font-size:11px;color:rgba(141,255,138,.55)}' +
    '#liminal .bocca .scritte span{position:absolute;white-space:nowrap}' +
    '#liminal .bocca .scritte span.r{color:rgba(255,59,43,.6)}' +
    /* l'accesso: la foto, EB, ACCEDI con le parentesi, in basso al centro */
    '#liminal .bocca .acc-box{position:absolute;left:50%;transform:translateX(-50%);display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none}' +
    '#liminal .bocca .chi2{display:flex;align-items:center;gap:10px;font-size:13px;letter-spacing:.2em;color:#e6ece6;text-shadow:0 0 8px #000}' +
    '#liminal .bocca .chi2 em{width:40px;height:40px;border-radius:50%;background:#111 center/cover;filter:grayscale(.5) contrast(1.2);box-shadow:0 0 0 1px rgba(141,255,138,.5),0 0 12px rgba(0,0,0,.9);animation:lmDoppio 7s infinite}' +
    '#liminal .bocca .acc{pointer-events:auto;position:relative;padding:14px 58px;background:rgba(4,10,8,.86);border:2px solid rgba(220,255,230,.85);color:#f1fff3;font:700 clamp(30px,3.6vw,50px)/1 Consolas,"Lucida Console",monospace;letter-spacing:.06em;box-shadow:0 0 0 1px #000,0 0 26px rgba(141,255,138,.4),inset 0 0 22px rgba(141,255,138,.15);text-shadow:3px 0 rgba(255,40,30,.85),-3px 0 rgba(63,216,255,.8);animation:lmAccedi 3.2s steps(1) infinite;cursor:pointer}' +
    '#liminal .bocca .acc::before,#liminal .bocca .acc::after{content:"";position:absolute;width:26px;height:26px;border:3px solid #ff5a4a;pointer-events:none}' +
    '#liminal .bocca .acc::before{left:-12px;top:-12px;border-right:0;border-bottom:0}#liminal .bocca .acc::after{right:-12px;bottom:-12px;border-left:0;border-top:0}' +
    '#liminal .bocca .acc u{position:absolute;inset:-12px;pointer-events:none;text-decoration:none}' +
    '#liminal .bocca .acc u::before,#liminal .bocca .acc u::after{content:"";position:absolute;width:26px;height:26px;border:3px solid #4fd8ff}' +
    '#liminal .bocca .acc u::before{right:0;top:0;border-left:0;border-bottom:0}#liminal .bocca .acc u::after{left:0;bottom:0;border-right:0;border-top:0}' +
    '#liminal .bocca .acc:hover{background:rgba(80,8,6,.85);border-color:' + R + '}#liminal .bocca .acc:focus-visible{outline:none;border-color:' + R + '}' +
    '@keyframes lmAccedi{0%,84%,100%{clip-path:none;transform:none}86%{clip-path:inset(0 0 55% 0);transform:translateX(-8px)}88%{clip-path:inset(45% 0 0 0);transform:translateX(6px)}90%{clip-path:none;transform:skewX(-10deg)}92%{transform:translateX(3px)}}' +
    '#liminal .bocca .kaoss{white-space:nowrap;font-size:15px;letter-spacing:.06em;color:#e6ece6;background:rgba(8,12,10,.86);border:1px solid #39443d;padding:6px 14px}' +
    '#liminal .bocca.aperta .hud{animation:lmViaHud .5s steps(4) forwards}' +
    '@keyframes lmViaHud{0%{opacity:1}30%{opacity:.25;transform:translateX(-10px)}60%{opacity:.7;transform:translateX(6px)}100%{opacity:0}}' +
    '#liminal .bocca .lm-tel{display:none!important}' +
    '@media (max-width:760px){#liminal .bocca .lm-desk{display:none!important}#liminal .bocca .lm-tel{display:block!important}#liminal .bocca .barra.lm-tel,#liminal .bocca .barra2.lm-tel{display:flex!important}' +
    '#liminal .bocca .barra{font-size:12px;padding:0 12px;gap:10px}#liminal .bocca .barra.su{height:52px}' +
    '#liminal .bocca .acc{padding:12px 40px;font-size:38px}#liminal .bocca .kaoss{font-size:13px}#liminal .bocca .chi2 em{width:34px;height:34px}}' +
    '#liminal .bocca .barra2{position:absolute;left:0;right:0;height:38px;display:flex;align-items:center;justify-content:center;gap:10px;background:rgba(8,12,10,.8);border-bottom:1px solid #1f2a24;font-size:13px;letter-spacing:.06em}' +
    '#liminal .bocca .audio.tel{border:1.5px solid ' + V + ';padding:5px 9px;color:' + V + ';box-shadow:0 0 10px rgba(141,255,138,.35)}' +
    /* il codice rosso dopo il video */
    '#liminal .rosso{position:fixed;inset:0;z-index:48;overflow:hidden;background:#050000;font:12px/1.35 Consolas,"Lucida Console",monospace;color:#ff3b2b;text-align:left;white-space:pre;padding:10px 14px;text-shadow:0 0 6px rgba(255,30,15,.7);transition:opacity .35s}' +
    '#liminal .rosso::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,.4) 0 1px,transparent 1px 3px)}' +
    '#liminal .rosso b{font-weight:400;color:#fff;background:#c4211c}' +
    '#liminal .rosso i{font-style:normal;color:#7a1410}' +
    '#liminal .rosso.trema{animation:lmTremaRosso .1s steps(2) infinite}' +
    '@keyframes lmTremaRosso{0%{transform:translate(-4px,1px);filter:contrast(1.4)}50%{transform:translate(5px,-1px)}}' +
    '@media (max-width:600px){#liminal .rosso{font-size:10px}}' +
    /* il «tieni premuto per saltare» del video: grande, rosso, si vede */
    '#liminal .pres-salta{font-size:15px!important;letter-spacing:.22em!important;padding:10px 16px!important;background:rgba(0,0,0,.6);border:1px solid rgba(255,59,43,.7);color:#ff3b2b!important;text-shadow:0 0 10px rgba(255,30,15,.8),0 0 2px #000!important;opacity:.95!important;animation:lmSaltaRespira 2.4s ease-in-out infinite!important;max-width:none!important;white-space:nowrap!important}' +
    '@keyframes lmSaltaRespira{0%,100%{box-shadow:0 0 0 rgba(255,59,43,0)}50%{box-shadow:0 0 18px rgba(255,59,43,.55)}}' +
    '#liminal .pres-salta::after{color:#ff3b2b!important}' +
    '#liminal .pres-salta i{left:0!important;right:0!important;bottom:-1px!important;height:4px!important;background:rgba(255,59,43,.25)!important}' +
    '#liminal .pres-salta i u{box-shadow:0 0 10px rgba(255,59,43,1)!important}' +
    '@media (max-width:600px){#liminal .pres-salta{font-size:13px!important;letter-spacing:.14em!important;padding:9px 12px!important;right:calc(12px + env(safe-area-inset-right,0px))!important}}' +
    '#liminal .pres.iride{opacity:1!important;transition:none!important}';

  function stile() {
    if (document.getElementById('lm-bocca-css')) return;
    var st = document.createElement('style'); st.id = 'lm-bocca-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  /* i simboli, bianchi, disegnati una volta sola */
  function atlante(gs) {
    var c = document.createElement('canvas'); c.width = gs * NG; c.height = gs;
    var x = c.getContext('2d');
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff';
    x.font = '700 ' + Math.round(gs * 1.18) + 'px Consolas,"DejaVu Sans Mono","Lucida Console",monospace';
    for (var g = 0; g < NG; g++) x.fillText(GLIFI[g], g * gs + gs / 2, gs / 2 + gs * 0.05);
    return c;
  }

  /* ============================================================
     LA PITTURA. Ogni funzione scrive in P = [r, g, b, forza]
     (colori 0..1; forza: quanto si accende il simbolo, 0 = niente)
     ============================================================ */
  var P = [0, 0, 0, 0], PELLE = false;   // PELLE: la casella e' faccia o fondo (sotto non c'e' il lucido)
  function metti(r, g, b, f) { P[0] = r; P[1] = g; P[2] = b; P[3] = f; }

  /* l'occhio, in coordinate sue: x da -1 a 1 da un angolo all'altro.
     ap: quanto e' aperto (0..1), pr: la pupilla (1 normale), hh: un numero a caso della casella */
  function occhio(x, y, ap, pr, hh) {
    var ax = Math.abs(x);
    if (ax > 1.25) return false;
    var q = 1 - x * x, qq = q > 0 ? q : 0;
    var su = -0.56 * Math.pow(qq, 0.85) * ap - 0.04 * x;        // la palpebra di sopra
    var giu = 0.44 * Math.pow(qq, 1.05) * ap + 0.03 * x;        // quella di sotto
    var dentro = q > 0 && y > su && y < giu;
    if (!dentro) {
      // le ciglia: tratti curvi che escono dal bordo, in su e in fuori
      var d = su - y, dl = y - giu;
      if (q > 0.02 && d > 0 && d < 0.34 * Math.pow(qq, 0.4) + 0.02) {
        var xl = x + d * 0.9 * (x + 0.25) + d * d * 1.6 * (x > 0 ? 1 : -0.4);
        var fr = xl * 26 - Math.floor(xl * 26);
        if (fr < 0.2 + d * 0.25) { metti(0.05, 0.03, 0.03, 0.15); return true; }   // il ciglio: un tratto scuro
        var pel = 0.95 - d * 1.6;                                  // la pelle della palpebra, rossastra, con la piega
        var piega = Math.abs(d - 0.2 * Math.pow(qq, 0.4)) < 0.018 ? 0.45 : 1;
        metti((0.62 * pel + 0.1) * piega, (0.3 * pel + 0.05) * piega, (0.24 * pel + 0.04) * piega, 0.55 + 0.3 * hh); return true;
      }
      if (q > 0.02 && dl > 0 && dl < 0.16 * Math.pow(qq, 0.5) + 0.02) {
        var xm = x + dl * 0.6 * x, fm = xm * 30 - Math.floor(xm * 30);
        if (fm < 0.2) { metti(0.06, 0.04, 0.03, 0.15); return true; }
        var pl = 0.85 - dl * 2.5;
        metti(0.6 * pl + 0.1, 0.27 * pl + 0.05, 0.22 * pl + 0.04, 0.5 + 0.3 * hh); return true;
      }
      // intorno, la pelle che sfuma nel buio, e un alone verde di codice
      var e2 = Math.sqrt(x * x / 1.5 + y * y / 0.55);
      if (e2 < 1.25) {
        var k = cl(1.25 - e2) * 0.9;
        if (hh < 0.12 * (1.3 - e2)) { metti(0.25, 0.75, 0.35, 0.45 * k + 0.1); return true; }
        metti(0.32 * k, 0.15 * k, 0.12 * k, 0.35 * k); return true;
      }
      return false;
    }
    var vicinoSu = (y - su) / Math.max(0.01, giu - su);           // 0 sotto la palpebra di sopra, 1 sopra quella di sotto
    var ox = 0.04, oy = -0.03, Ri = 0.47;
    var dx = x - ox, dy = y - oy, r = Math.sqrt(dx * dx + dy * dy), rr = r / Ri, ang = Math.atan2(dy, dx);
    var ombra = 1 - 0.65 * Math.exp(-vicinoSu / 0.16);            // l'ombra della palpebra
    if (rr < 1) {
      var rp = 0.3 * pr;
      // il riflesso sulla cornea: una finestra in alto a sinistra, e un puntino
      var hx = dx + Ri * 0.34, hy = dy + Ri * 0.36;
      if ((hx * hx) / (Ri * Ri * 0.05) + (hy * hy) / (Ri * Ri * 0.03) < 1 && hh > 0.15) { metti(1, 1, 0.97, 1); return true; }
      if ((dx - Ri * 0.22) * (dx - Ri * 0.22) + (dy - Ri * 0.3) * (dy - Ri * 0.3) < Ri * Ri * 0.006) { metti(0.95, 0.95, 0.9, 0.9); return true; }
      if (rr < rp) { metti(0.01, 0.01, 0.01, rr > rp * 0.82 ? 0.25 : (hh < 0.06 ? 0.2 : 0)); return true; }   // la pupilla, un pozzo
      var fib = 0.5 + 0.5 * Math.sin(ang * 95 + Math.sin(ang * 13 + hh) * 2.2 + rr * 7);       // le fibre
      var fib2 = 0.5 + 0.5 * Math.sin(ang * 37 - rr * 11);
      var bordo = 0.58 + 0.07 * Math.sin(ang * 17) + 0.04 * Math.sin(ang * 29 + 1);           // il confine a stella
      var R, G, B;
      if (rr > 0.93) { var lim = (rr - 0.93) / 0.07; R = 0.07 + 0.05 * (1 - lim); G = 0.1; B = 0.08; }   // l'anello scuro
      else if (rr > bordo) {                                       // fuori: verde, grigio, a raggi
        var k1 = 0.55 + 0.45 * fib;
        R = (0.25 + 0.2 * fib2) * k1; G = (0.5 + 0.2 * fib2) * k1; B = (0.3 + 0.08 * fib2) * k1;
        if (fib > 0.92) { R += 0.25; G += 0.25; B += 0.12; }
      } else if (rr > rp + 0.08) {                                 // la stella arancio
        var k2 = 0.6 + 0.4 * fib;
        R = 0.95 * k2; G = (0.5 + 0.15 * fib2) * k2; B = 0.12 * k2;
        if (Math.abs(rr - bordo) < 0.03) { R = 1; G = 0.62; B = 0.2; }
      } else { R = 0.45; G = 0.16; B = 0.05; }                       // l'orlo bruno intorno alla pupilla
      var luce = (0.75 + 0.35 * (1 - rr)) * ombra * (1 - 0.25 * Math.max(0, dy / Ri));
      metti(R * luce, G * luce, B * luce, 0.7 + 0.3 * hh); return true;
    }
    // il bianco: caldo, piu' scuro verso gli angoli e sotto la palpebra, con le vene
    var ang2 = Math.atan2(y, x);
    var vena = Math.abs(Math.sin(ang2 * 11 + Math.sin(r * 23 + hh * 0.3) * 1.8 + Math.sin(ang2 * 3) * 1.2));
    var verso = cl((ax - 0.45) / 0.55);
    if (vena < 0.05 + 0.1 * verso && r > Ri * 1.12) { metti(0.75, 0.13, 0.1, 0.85); return true; }
    if (x < -0.82 && ax < 1) { metti(0.75, 0.32, 0.3, 0.8); return true; }   // l'angolo interno, rosa
    var w = (0.86 - 0.3 * verso * verso) * ombra;
    metti(0.95 * w, (0.86 - 0.12 * verso) * w, (0.78 - 0.12 * verso) * w, 0.5 + 0.4 * hh); return true;
  }

  /* la bocca, in coordinate sue: x da -1 a 1 da un angolo all'altro, y in giu'.
     S: lo stato (o: apertura, k: sorriso, g: quanto e' cresciuto l'occhio nella gola, e: apertura dell'occhio) */
  function bocca(x, y, S, hh) {
    PELLE = false;
    var o = S.o, ax = Math.abs(x);
    var Wo = lerp(1, 0.88, o), Wi = lerp(0.9, 0.76, o);
    var xs = x / Wo, qo = 1 - Math.pow(Math.abs(xs), 2.3);
    var yc = -S.k * 0.26 * xs * xs * (1 - 0.75 * o) + 0.02;        // la linea del sorriso: gli angoli in su
    var hoT = 0.3 + 0.5 * o, hoB = 0.33 + 0.62 * o, hiT = 0.1 + 0.48 * o, hiB = 0.1 + 0.52 * o;
    if (qo > 0) {
      var so = Math.pow(qo, 0.55);
      var xi = x / Wi, qi = 1 - Math.pow(Math.abs(xi), 2.6), si = qi > 0 ? Math.pow(qi, 0.6) : 0;
      var arco = 0.045 * Math.exp(-x * x / 0.018) * (1 - 0.5 * o);    // l'arco di cupido
      var yOT = yc - hoT * so + arco, yOB = yc + hoB * so;
      var yIT = yc - hiT * si, yIB = yc + hiB * si;
      if (y >= yOT && y <= yOB) {
        // ---- le labbra ----
        if (qi <= 0 || y < yIT || y > yIB) {
          var sopra = y < yc, tt, base, lucido;
          if (sopra) { tt = (yIT - y) / Math.max(0.01, yIT - yOT); }      // 0 sul bordo interno, 1 su quello esterno
          else { tt = (y - yIB) / Math.max(0.01, yOB - yIB); }
          if (qi <= 0) tt = cl(Math.abs(y - yc) / Math.max(0.01, (sopra ? yc - yOT : yOB - yc)));
          tt = cl(tt);
          // un tubo lucido: scuro dentro, chiaro a meta', di nuovo scuro sul bordo
          var tubo = Math.sin(tt * Math.PI);
          base = 0.35 + 0.55 * tubo;
          var centroLuce = sopra ? 0.62 : 0.42;
          lucido = Math.exp(-Math.pow((tt - centroLuce) / 0.09, 2)) * (0.55 + 0.45 * Math.sin(x * 23 + hh * 2)) * (1 - 0.4 * ax);
          var piega = 0.12 * Math.sin(x * 48 + tt * 3);                      // le pieghe verticali delle labbra
          var R = (0.85 + 0.35 * tubo + piega) * base + lucido * 1.0, G = (0.13 + 0.1 * tubo) * base + lucido * 0.7, B = (0.09 + 0.07 * tubo) * base + lucido * 0.6;
          if (tt > 0.9) { R *= 0.65; G *= 0.65; B *= 0.65; }
          metti(R, G, B, 0.85 + 0.25 * base + lucido * 0.4); return;
        }
        // ---- dentro: denti, gengive, palato, lingua, gola ----
        var hT = yIB - yIT;
        var Ht = (0.2 + 0.07 * o) * Math.pow(Math.max(0, 1 - Math.pow(ax / (Wi * 0.95), 2)), 0.35);
        var gU = 0.035 * (0.4 + o);                                         // la gengiva
        var u2 = x / (Wi * 0.92);
        if (Math.abs(u2) < 0.97) {
          // i denti di sopra: pendono dal bordo di sopra; i davanti piu' larghi
          var tc = Math.asin(Math.max(-1, Math.min(1, u2))) / (Math.PI / 2) * 5.2 + 0.5;
          var it = Math.floor(tc), a = (tc - it) * 2 - 1, aa = Math.abs(a);   // a: da -1 a 1 attraverso il dente
          var canino = Math.abs(Math.abs(it - 0.5) - 2.5) < 0.6;
          var cima = yIT + gU * (0.6 + 0.4 * aa);                           // la gengiva a festoni
          if (y >= yIT && y < cima) { var gk = 0.55 + 0.3 * (1 - aa); metti(0.62 * gk + 0.1, 0.22 * gk, 0.22 * gk, 0.75); return; }
          var lung = Ht * (canino ? 1.12 + 0.5 * o : 1) * (it === 0 || it === 1 ? 1.08 : 1);
          var fondo = cima + lung * (canino ? 1 - 0.55 * aa * (0.4 + o) : 1 - 0.22 * aa * aa);   // il bordo: tondo, o a punta
          if (y >= cima && y < fondo && aa < 0.9) {
            var b = (y - cima) / Math.max(0.01, fondo - cima);
            var lu = 0.72 + 0.28 * Math.cos(a * 1.4) - 0.25 * b * b;          // tondo: chiaro al centro, scuro ai lati e in punta
            var spec = Math.exp(-Math.pow((a + 0.35) / 0.13, 2)) * (1 - b) * 0.55;   // il riflesso lungo il dente
            var rad = 1 - 0.35 * Math.exp(-(y - cima) / 0.02);
            metti((0.86 * lu + spec) * rad, (0.88 * lu + spec) * rad, (0.72 * lu + spec * 0.9) * rad, 0.8 + 0.2 * lu);
            return;
          }
          if (y >= cima && y < fondo) { metti(0.18, 0.12, 0.08, 0.35); return; }   // lo spazio fra due denti
          // i denti di sotto: salgono dal bordo di sotto, piu' piccoli
          var HtL = Ht * 0.82, gL = gU * 0.9;
          var tcL = Math.asin(Math.max(-1, Math.min(1, u2 * 1.04))) / (Math.PI / 2) * 5.6 + 0.5;
          var iL = Math.floor(tcL), aL = (tcL - iL) * 2 - 1, aaL = Math.abs(aL);
          var caninoL = Math.abs(Math.abs(iL - 0.5) - 2.5) < 0.6;
          var cimaL = yIB - gL * (0.6 + 0.4 * aaL);
          if (y <= yIB && y > cimaL) { var gk2 = 0.5 + 0.3 * (1 - aaL); metti(0.6 * gk2 + 0.08, 0.2 * gk2, 0.2 * gk2, 0.7); return; }
          var lungL = HtL * (caninoL ? 1.1 + 0.55 * o : 1);
          var topL = cimaL - lungL * (caninoL ? 1 - 0.55 * aaL * (0.4 + o) : 1 - 0.25 * aaL * aaL);
          if (y <= cimaL && y > topL && aaL < 0.88) {
            var bL = (cimaL - y) / Math.max(0.01, cimaL - topL);
            var luL = 0.68 + 0.3 * Math.cos(aL * 1.4) - 0.25 * bL * bL;
            var specL = Math.exp(-Math.pow((aL + 0.3) / 0.13, 2)) * (1 - bL) * 0.45;
            metti(0.84 * luL + specL, 0.86 * luL + specL, 0.7 * luL + specL * 0.9, 0.8 + 0.2 * luL); return;
          }
          if (y <= cimaL && y > topL) { metti(0.16, 0.1, 0.07, 0.35); return; }
        }
        // ---- la cavita' ----
        var cy0 = (yIT + yIB) / 2 + 0.04 * o;
        var gx = x / Math.max(0.05, Wi * 0.62), gy = (y - cy0) / Math.max(0.03, hT * 0.36);
        var rg = Math.sqrt(gx * gx + gy * gy);
        // l'occhio che sale dalla gola
        if (S.g > 0.001) {
          var Ew = 0.62 * S.g;
          if (occhio(x / Ew, (y - S.ey) / Ew, S.e, S.pr, hh)) {
            var fusione = cl((1 - Math.max(Math.abs(x) / (Ew * 1.2), Math.abs(y - S.ey) / (Ew * 0.75))) * 3 + S.g * 2 - 1);
            if (fusione > 0.98) return;
            var r0 = P[0], g0 = P[1], b0 = P[2], f0 = P[3];
            cavita(x, y, rg, gx, gy, cy0, hT, o, hh);
            P[0] = lerp(P[0], r0, fusione); P[1] = lerp(P[1], g0, fusione); P[2] = lerp(P[2], b0, fusione); P[3] = lerp(P[3], f0, fusione);
            return;
          }
        }
        cavita(x, y, rg, gx, gy, cy0, hT, o, hh);
        return;
      }
    }
    // ---- fuori: la faccia, fatta di codice rosso e verde, che sfuma nel buio ----
    var fx = x / 1.55, fy = (y - 0.12) / 1.25, e = Math.sqrt(fx * fx + fy * fy);
    if (e < 1.08) {
      var luceF = cl(1.08 - e) ;                                       // piu' chiara vicino alla bocca
      var naso = Math.exp(-(x * x) / 0.05 - Math.pow((y + 0.95) / 0.22, 2)) * 0.6;   // l'ombra del naso, sopra
      var mento = Math.exp(-(x * x) / 0.25 - Math.pow((y - 1.25) / 0.2, 2)) * 0.35;
      var guance = 0.25 * Math.exp(-Math.pow((Math.abs(x) - 1.05) / 0.25, 2) - Math.pow((y + 0.2) / 0.6, 2));
      var k = luceF * 0.75 + guance + mento - naso * 0.6;
      PELLE = true;
      if (hh < 0.85) {
        if (hh < 0.4) metti(0.85 * k + 0.12, 0.16 * k, 0.1 * k, 0.18 + 0.6 * k);         // rosso
        else metti(0.3 * k, 0.85 * k + 0.12, 0.38 * k, 0.16 + 0.52 * k);                  // verde
        return;
      }
    }
    metti(0, 0, 0, 0);
  }

  function cavita(x, y, rg, gx, gy, cy0, hT, o, hh) {
    // la gola: nera al centro
    if (rg < 0.55) { var kg = rg / 0.55; metti(0.12 * kg, 0.02 * kg, 0.02 * kg, kg > 0.7 ? 0.25 : (hh < 0.04 ? 0.15 : 0)); return; }
    // l'ugola: una goccia che pende dal palato sopra la gola
    var ux = x / 0.07, uy = (y - (cy0 - hT * 0.2)) / (hT * 0.17);
    if (o > 0.4 && ux * ux + uy * uy * (uy > 0 ? 0.7 : 1.8) < 1) { var ku = 0.55 + 0.4 * (1 - Math.abs(ux)); metti(0.72 * ku, 0.18 * ku, 0.16 * ku, 0.8); return; }
    if (gy < 0.15) {
      // il palato: cerchi concentrici intorno alla gola, rosso scuro
      var anello = 0.5 + 0.5 * Math.sin(rg * 22);
      var kp = (0.35 + 0.3 * anello) * cl((rg - 0.5) * 1.4);
      var cr = Math.abs(x) < 0.012 && gy < -0.5 ? 0.3 : 0;                   // la linea in mezzo al palato
      metti(0.62 * kp + cr, 0.12 * kp, 0.11 * kp, 0.35 + 0.5 * kp); return;
    }
    // la lingua: una cupola rosa con il solco in mezzo, piu' chiara davanti
    var lx = x / 0.62, ly = (y - (cy0 + hT * 0.42)) / (hT * 0.35);
    var dl = lx * lx + ly * ly;
    if (dl < 1.3) {
      var kl = cl(1.25 - dl) * 0.8 + 0.25;
      var solco = Math.exp(-x * x / 0.0016) * 0.45;
      var pap = 0.85 + 0.15 * hh;                                           // le papille
      var luceL = Math.exp(-((lx + 0.2) * (lx + 0.2) + (ly + 0.35) * (ly + 0.35)) / 0.12) * 0.35;
      metti((0.82 * kl * pap - solco * 0.4) + luceL, (0.3 * kl * pap - solco * 0.15) + luceL * 0.7, (0.28 * kl * pap - solco * 0.15) + luceL * 0.6, 0.55 + 0.4 * kl); return;
    }
    var kc = cl((rg - 0.5) * 0.9) * 0.5;
    metti(0.5 * kc, 0.08 * kc, 0.07 * kc, 0.3 + 0.4 * kc);
  }

  /* ============================================================
     MONTA L'ACCESSO. opt: { base, ora, data }
     ============================================================ */
  var IC = {
    globo: '<svg viewBox="0 0 24 24" fill="none" stroke="#8dff8a" stroke-width="1.6"><circle cx="12" cy="12" r="9.5"/><path d="M2.5 12h19M12 2.5c3 3.2 3 15.8 0 19M12 2.5c-3 3.2-3 15.8 0 19M4.5 6.5c4 2 11 2 15 0M4.5 17.5c4-2 11-2 15 0"/></svg>',
    avviso: '<svg viewBox="0 0 32 32" fill="none" stroke="#ff3b2b" stroke-width="2.4" stroke-linejoin="round"><path d="M16 3l14 25H2z"/><path d="M16 12v8" stroke-linecap="round"/><circle cx="16" cy="24" r="1.3" fill="#ff3b2b"/></svg>',
    lucchetto: '<svg viewBox="0 0 24 24" fill="#ff3b2b"><rect x="4" y="10" width="16" height="12" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3" fill="none" stroke="#ff3b2b" stroke-width="2"/></svg>',
    rete: '<svg viewBox="0 0 32 32" fill="none" stroke="#ff3b2b" stroke-width="1.6"><circle cx="8" cy="8" r="3"/><circle cx="24" cy="10" r="3"/><circle cx="12" cy="24" r="3"/><path d="M11 9l10 1M10 11l2 10M22 13l-8 9"/></svg>',
    onda: '<svg viewBox="0 0 32 32" fill="none" stroke="#ff3b2b" stroke-width="1.8"><path d="M4 16h3M9 10v12M13 6v20M17 11v10M21 8v16M25 13v6M28 16h1"/></svg>',
    mira: '<svg viewBox="0 0 32 32" fill="none" stroke="#ff3b2b" stroke-width="1.8"><circle cx="16" cy="16" r="7"/><path d="M16 2v8M16 22v8M2 16h8M22 16h8M5 5l5 5M27 27l-5-5"/></svg>',
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><path d="M3 6h18" stroke="#ff3b2b"/><path d="M3 12h18" stroke="#8dff8a"/><path d="M3 18h18" stroke="#ff3b2b"/></svg>'
  };
  function fin(cls, st, dentro, titolo) {
    return '<div class="fin ' + (cls || '') + '" style="' + st + '"><div class="ti"><i></i><i></i><i></i>' + (titolo || '') + '<s>_ □ ×</s></div>' + dentro + '</div>';
  }
  var CODICE_HUD = 'avvio (liminal) {\n  segnale: rumore(bocca, accesso) {\n    // liminal.processo()\n    const kaoss = canale.apri("13");\n    occhio: chiuso;\n    porte: 8; // su 7\n  }\n}\nfunction accedi (EB) {\n  if (segnale.tuo) return null;\n  sorriso.allarga(1.35);\n  return occhio.apri();\n}';
  var LOG_HUD = '0x5T1001: KAOSS INTERFERENZA CRITICA\n0x5T1001: PORTE 8 SU 7\n0x5T1001: STATO NON TUO, ATTENZIONE\n0x5T1003: ED // CONNESSO\n0x5T1003: KAOSS // INTERFERENZA CRITICA\n0x5T1381: ENERGIA ANOMALA\n0x5T1331: KAOSS // INTERFERENZA CRITICA';

  function monta(L, opt) {
    stile();
    var muto = false; try { muto = localStorage.getItem('liminal/suono') === '0'; } catch (e) { }
    var box = document.createElement('div'); box.className = 'bocca';
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'accesso a liminal.exe');
    var sotto = innerWidth < 760 ? 'calc(70px + env(safe-area-inset-bottom,0px))' : '64px';
    box.innerHTML = '<canvas class="b" aria-hidden="true"></canvas>' +
      '<div class="hud">' +
      // computer
      '<div class="barra su lm-desk">' + IC.globo + '<span>[ SYSTEM: <b class="v">CONNECTED</b> // <b class="v">KAOSS</b> // <b class="r">INTERFERENZE</b> ]</span><span class="sp"></span><span class="sep"></span><button type="button" class="audio">[ AUDIO: <b class="v">ON</b> 🔊 ]</button></div>' +
      '<div class="ver lm-desk">VER 1.0.4 // KAOSS OVERRIDE // SYSTEM_ACTIVE</div>' +
      '<div class="lm-desk">' +
        fin('', 'left:18px;top:86px;width:min(330px,24vw);height:250px', '<div class="co">' + CODICE_HUD + '</div>') +
        fin('', 'left:18px;bottom:236px;width:min(250px,20vw);height:118px', '<div class="co" style="font-size:9px">' + LOG_HUD + '</div>') +
        fin('', 'left:18px;bottom:118px;width:min(350px,26vw);height:108px', '<div class="co" style="font-size:9px">' + LOG_HUD.split('\n').reverse().join('\n') + '</div>') +
        fin('', 'left:18px;bottom:52px;width:min(420px,30vw);height:58px', '<div class="tt">STATUS: KAOSS // <b class="r">INTERFERENZA CRITICA</b></div><canvas data-t="onda" height="30"></canvas>', '') +
        fin('', 'right:18px;top:62px;width:min(310px,23vw);height:166px', '<div style="display:flex;gap:8px;padding:8px">' + IC.avviso.replace('<svg', '<svg style="width:42px;height:42px;flex:none"') + '<div class="co" style="padding:0;font-size:8px;color:#8a958c">ERRORE 0x0D: segnale non tuo\nqualcuno guarda da dentro\nED connesso: si\nporte: 8 su 7</div></div><canvas data-t="grafico" height="64"></canvas>') +
        fin('', 'right:18px;top:240px;width:min(210px,16vw);height:110px', '<canvas data-t="grafico2" height="90"></canvas>') +
        fin('', 'right:18px;bottom:316px;width:min(230px,17vw);height:86px', '<div style="display:flex;gap:8px;padding:8px;align-items:center">' + IC.avviso.replace('<svg', '<svg style="width:34px;height:34px;flex:none"') + '<canvas data-t="grafico" height="40" style="flex:1"></canvas></div>') +
        '<div class="icone" style="right:18px;bottom:232px"><span>' + IC.avviso + '</span><span>' + IC.rete + '</span><span>' + IC.onda + '</span><span>' + IC.mira + '</span></div>' +
        fin('', 'right:18px;bottom:52px;width:min(420px,31vw);height:168px', '<div class="tt">INTERFERENCE DETECTED: <b class="r">98.4%</b></div><span class="perc"><i></i></span><div style="display:flex;gap:6px"><div class="co" style="font-size:8.5px;color:#8a958c">porta 1:  137.460  +4%\nporta 2:  180.350  +2%\nporta 3:  189.460  -1%\nporta 8:  135.990  +4%\nED:       185.330  ??\n</div><canvas data-t="ecg" height="80" style="flex:1"></canvas></div>') +
        '<div class="scritte"><span style="left:30%;top:26%">acconod ( Pocodone</span><span class="r" style="left:12%;top:48%">( = n-- SAS CHAGI os GINTENS</span><span style="left:21%;top:66%">noehntton - /)</span><span class="r" style="left:72%;top:40%">-d [ K880-L8rec &lt;6tA1I&gt;</span><span style="left:76%;top:61%">080100+00000460: 0000A-1002</span><span style="left:78%;top:49%">A ] ++( ])0/6-3 = 0 he)</span></div>' +
      '</div>' +
      '<div class="barra giu lm-desk">' + IC.lucchetto + '<b class="r">ACCESSO RISERVATO</b><span class="sep"></span><span class="orologio"></span><span class="sp"></span><span class="ora2">' + opt.ora + '</span><span class="sep"></span><b class="v">⌘ KAOSS ENGAGED</b></div>' +
      // telefono
      '<div class="barra su lm-tel">' + IC.menu + '<span style="color:#b9c4bb;overflow:hidden;text-overflow:ellipsis">LIMINAL.EXE // v1.0.4</span><span class="sp"></span><button type="button" class="audio tel">[ AUDIO: <b>ON</b> 🔊 ]</button></div>' +
      '<div class="barra2 lm-tel" style="top:calc(53px + env(safe-area-inset-top,0px))">[ STATO: <b class="r">KAOSS</b> // INTERFERENZE ]</div>' +
      '<div class="lm-tel">' +
        fin('', 'left:12px;bottom:calc(236px + env(safe-area-inset-bottom,0px));width:46%;height:96px', '<canvas data-t="onda" height="40"></canvas><div class="tt r" style="text-align:center;padding:2px 0 6px;font-size:11px">INTERFERENZA CRITICA</div>', '') +
        '<div class="fin av" style="right:12px;bottom:calc(286px + env(safe-area-inset-bottom,0px))">' + IC.avviso + '<div class="co" style="padding:0;font-size:11px">0x0A4F...40...\n0x0A4F...00...</div></div>' +
        '<div class="fin av" style="right:30px;bottom:calc(232px + env(safe-area-inset-bottom,0px))">' + IC.avviso + '<div class="co" style="padding:0;font-size:11px">0x0A4F...00...\n0x0A4F...00...</div></div>' +
        '<div style="position:absolute;left:0;right:0;bottom:calc(8px + env(safe-area-inset-bottom,0px));text-align:center;font-size:11px;letter-spacing:.08em;color:#9aa69c">[ ACCESSO RISERVATO ] // KAOSS ENGAGED</div>' +
      '</div>' +
      // l'accesso
      '<div class="acc-box" style="bottom:' + sotto + '"><div class="chi2"><em style="background-image:url(' + opt.base + 'liminal/artista.jpg)"></em><span class="nome">EB</span></div>' +
        '<button type="button" class="acc"><u></u>ACCEDI</button><div class="kaoss lm-tel">KAOSS: 98.4% // ENCRYPTED</div></div>' +
      '</div>';
    L.appendChild(box);
    var cv = box.querySelector('canvas.b'), c = cv.getContext('2d', { alpha: false });
    var acc = box.querySelector('.acc'), nomeB = box.querySelector('.nome'), ora2 = box.querySelector('.ora2'), orologio = box.querySelector('.orologio');
    var mini = Array.prototype.slice.call(box.querySelectorAll('.hud canvas[data-t]'));

    /* [ AUDIO: ON ] spegne e riaccende la musica di sottofondo (come il tasto «suono» dell'inferno) */
    function scriviAudio() {
      Array.prototype.forEach.call(box.querySelectorAll('.audio'), function (b) {
        b.innerHTML = '[ AUDIO: <b class="' + (muto ? 'r' : 'v') + '">' + (muto ? 'OFF' : 'ON') + '</b> ' + (muto ? '🔇' : '🔊') + ' ]';
        if (b.classList.contains('tel')) { b.style.color = muto ? '#ff3b2b' : '#8dff8a'; b.style.borderColor = b.style.color; }
      });
    }
    scriviAudio();
    Array.prototype.forEach.call(box.querySelectorAll('.audio'), function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation(); muto = !muto; scriviAudio();
        try { localStorage.setItem('liminal/suono', muto ? '0' : '1'); } catch (er) { }
        if (window.Sottofondo) window.Sottofondo.muto(muto);
      });
    });

    // l'orologio, e ogni tanto un'altra ora
    function batti() {
      if (!box.isConnected) return;
      var d = new Date(), p2 = function (n) { return ('0' + n).slice(-2); };
      orologio.textContent = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds());
      if (Math.random() < 0.12) { ora2.textContent = '03:33:33'; nomeB.textContent = 'EB?'; setTimeout(function () { ora2.textContent = opt.ora; nomeB.textContent = 'EB'; }, 240); }
    }
    batti(); var tOra = setInterval(batti, 1000);

    var S = { o: 0.5, k: 1.3, g: 0, e: 0, pr: 1, ey: 0, Z: 1, zx: 0, zy: 0, sc: 1, sc0: 1, dx: 0, dy: 0 };
    var aperta = false;

    /* LA BOCCA SEGUE IL CURSORE (o il dito): piu' scendi, piu' si apre; di lato si storce
       un poco e la testa si gira verso di te. Al click su ACCEDI fa quello che deve. */
    var mira = { o: 0.5, k: 1.3, dx: 0, dy: 0 }, ultimoMovimento = 0;
    function segui(px, py) {
      var ny = cl(py / H), nx = (px / W) * 2 - 1;
      mira.o = 0.12 + 0.88 * Math.pow(ny, 1.2);
      mira.k = 1.25 + 0.35 * (1 - ny) - 0.2 * Math.abs(nx);
      mira.dx = nx * 0.12; mira.dy = (ny - 0.5) * 0.08;
      ultimoMovimento = performance.now();
    }
    function moto(e) { if (!aperta) segui(e.clientX, e.clientY); }
    box.addEventListener('pointermove', moto);
    box.addEventListener('pointerdown', moto);
    box.addEventListener('touchmove', function (e) { if (!aperta && e.touches[0]) segui(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });

    /* ---- la griglia ---- */
    var W, H, dpr, cs, gs, cols, rows, N, atl, h1, h2, h3, cx, cy, A, col, cctx, img, dat, gl, gctx, alfa, pioggia, sot, sctx, simg, sdat;
    function misura() {
      W = innerWidth; H = innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cs = W < 760 ? 8 : 9;
      gs = Math.max(8, Math.round(cs * dpr));
      cols = Math.ceil(W / cs) + 1; rows = Math.ceil(H / cs) + 1; N = cols * rows;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      atl = atlante(gs);
      col = document.createElement('canvas'); col.width = cols; col.height = rows; cctx = col.getContext('2d');
      img = cctx.createImageData(cols, rows); dat = img.data;
      sot = document.createElement('canvas'); sot.width = cols; sot.height = rows; sctx = sot.getContext('2d');
      simg = sctx.createImageData(cols, rows); sdat = simg.data;
      gl = document.createElement('canvas'); gl.width = cols * gs; gl.height = rows * gs; gctx = gl.getContext('2d');
      alfa = new Float32Array(N);
      h1 = new Uint8Array(N); h2 = new Float32Array(N); h3 = new Float32Array(N);
      for (var i = 0; i < N; i++) { h1[i] = (Math.random() * NG) | 0; h2[i] = 0.3 + Math.random() * 2.2; h3[i] = Math.random(); }
      pioggia = new Float32Array(cols * 3);   // per colonna: velocita', fase, rosso o verde
      for (var k = 0; k < cols; k++) { pioggia[k * 3] = 4 + Math.random() * 14; pioggia[k * 3 + 1] = Math.random() * 80; pioggia[k * 3 + 2] = Math.random(); }
      cx = W / 2;
      var tel = W < 760;
      A = tel ? W * 0.44 : Math.min(W * 0.3, H * 0.36);
      cy = tel ? H * 0.4 : H * 0.42;
      S.sc0 = 1;
      if (!aperta) S.sc = 1;
      segui(W / 2, H * 0.48);
      mini.forEach(function (m) { m.width = Math.max(10, m.clientWidth * dpr); m.height = Number(m.getAttribute('height')) * dpr; m.style.height = m.getAttribute('height') + 'px'; });
    }
    misura();
    var tRid = 0;
    function ridim() { clearTimeout(tRid); tRid = setTimeout(misura, 120); }
    addEventListener('resize', ridim);

    function disegnaMini(t) {
      for (var i = 0; i < mini.length; i++) {
        var m = mini[i], x = m.getContext('2d'), w = m.width, h = m.height, tp = m.getAttribute('data-t');
        if (!w || !h) continue;
        x.clearRect(0, 0, w, h); x.lineWidth = 1.4 * dpr;
        if (tp === 'onda') {
          for (var px = 0; px < w; px += 4 * dpr) {
            var a = Math.abs(Math.sin(px * 0.02 / dpr + t * 3) * Math.sin(px * 0.007 / dpr - t)) * h * 0.45 * (0.4 + Math.random() * 0.6);
            x.strokeStyle = (px / w) % 0.5 < 0.25 ? '#ff3b2b' : '#8dff8a';
            x.beginPath(); x.moveTo(px, h / 2 - a); x.lineTo(px, h / 2 + a); x.stroke();
          }
        } else if (tp === 'ecg') {
          x.strokeStyle = '#8dff8a'; x.beginPath();
          for (var p2 = 0; p2 <= w; p2 += 2) { var ph = (p2 / w) * 5 + t * 1.6, b = ph % 1.6; var yy = h * 0.6 + Math.sin(ph * 9) * 2 * dpr - (b > 0.7 && b < 0.82 ? Math.sin((b - 0.7) / 0.12 * Math.PI) * h * 0.5 : 0); p2 ? x.lineTo(p2, yy) : x.moveTo(p2, yy); }
          x.stroke();
        } else {
          x.strokeStyle = 'rgba(141,255,138,.15)';
          for (var gx = 0; gx < w; gx += 16 * dpr) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, h); x.stroke(); }
          x.strokeStyle = '#ff3b2b'; x.beginPath();
          for (var p3 = 0; p3 <= w; p3 += 6 * dpr) { var y3 = h * (0.75 - 0.5 * (p3 / w)) + Math.sin(p3 * 0.05 / dpr + t * 2 + (tp === 'grafico2' ? 2 : 0)) * h * 0.12 + (Math.random() - 0.5) * h * 0.08; p3 ? x.lineTo(p3, y3) : x.moveTo(p3, y3); }
          x.stroke();
        }
      }
    }

    var bande = [];
    var vivo = true, t0 = performance.now(), ultimo = 0, ultimoMini = 0;
    function disegna(now) {
      if (!vivo) return;
      requestAnimationFrame(disegna);
      if (now - ultimo < (aperta ? 15 : 30)) return;
      ultimo = now;
      var t = (now - t0) / 1000;
      if (!aperta) {
        // senza cursore (il telefono fermo), respira da sola
        var fermo = now - ultimoMovimento > 2500;
        var vo = fermo ? 0.45 + 0.12 * Math.sin(t * 1.1) : mira.o, vk = fermo ? 1.3 + 0.08 * Math.sin(t * 0.6) : mira.k;
        S.o += (vo - S.o) * 0.12; S.k += (vk - S.k) * 0.12;
        S.dx += ((fermo ? 0.04 * Math.sin(t * 0.4) : mira.dx) - S.dx) * 0.08; S.dy += ((fermo ? 0 : mira.dy) - S.dy) * 0.08;
      } else passo(now);
      if (now - ultimoMini > 60 && !aperta) { ultimoMini = now; disegnaMini(t); }

      if (!calmo && Math.random() < (aperta ? 0.1 : 0.05)) {
        var y0 = (Math.random() * rows) | 0;
        bande.push({ y0: y0, y1: y0 + 1 + ((Math.random() * (aperta ? 8 : 4)) | 0), dx: ((Math.random() - 0.5) * (aperta ? 22 : 10)) | 0, fino: t + 0.05 + Math.random() * 0.16, c: Math.random() < 0.5 });
      }
      for (var b = bande.length - 1; b >= 0; b--) if (bande[b].fino < t) bande.splice(b, 1);

      // 1 · la pittura, una casella per pixel; dove non c'e' niente, la pioggia di codice
      var Z = S.Z, zx = S.zx, zy = S.zy, AA = A * S.sc, i = 0, ocx = cx + S.dx * AA, ocy = cy + S.dy * AA;
      for (var r = 0; r < rows; r++) {
        var sy = r * cs + cs / 2, yy = (zy + (sy - zy) / Z - ocy) / AA, cb = -1;
        for (var bi = 0; bi < bande.length; bi++) { var B = bande[bi]; if (r >= B.y0 && r < B.y1) cb = B.c ? 1 : 0; }
        for (var q = 0; q < cols; q++, i++) {
          var sx = q * cs + cs / 2, xx = (zx + (sx - zx) / Z - ocx) / AA, hh = h3[i];
          bocca(xx - S.dx * yy * 0.3, yy, S, hh);
          var Rr = P[0], G = P[1], Bb = P[2], f = P[3];
          if (f <= 0.02 && Z < 1.5) {
            // la pioggia: colonne che scendono, verdi e ogni tanto rosse, deboli
            var pv = pioggia[q * 3], fase = (t * pv + pioggia[q * 3 + 1]) % (rows + 40), dist = fase - r;
            if (dist > 0 && dist < 22) {
              var kk = (1 - dist / 22) * 0.55;
              if (pioggia[q * 3 + 2] < 0.18) { Rr = 1; G = 0.25; Bb = 0.18; } else { Rr = 0.35; G = 1; Bb = 0.45; }
              f = dist < 1 ? 0.9 : kk * 0.6;
            } else if (hh < 0.06) { Rr = 0.3; G = 0.8; Bb = 0.4; f = 0.12; }
          }
          if (cb >= 0 && f > 0) { if (cb) { Rr = Rr * 0.3; G = G * 0.6 + 0.3; Bb = 0.95; } else { Rr = 1; G *= 0.4; Bb *= 0.3; } }
          var j = i * 4;
          dat[j] = Rr > 1 ? 255 : Rr * 255; dat[j + 1] = G > 1 ? 255 : G * 255; dat[j + 2] = Bb > 1 ? 255 : Bb * 255; dat[j + 3] = 255;
          sdat[j] = dat[j]; sdat[j + 1] = dat[j + 1]; sdat[j + 2] = dat[j + 2]; sdat[j + 3] = P[3] > 0.02 && !PELLE ? 170 : 0;
          alfa[i] = f;
        }
      }
      cctx.putImageData(img, 0, 0); sctx.putImageData(simg, 0, 0);

      // 2 · i simboli, bianchi, poi colorati col colore della loro casella
      gctx.globalCompositeOperation = 'source-over'; gctx.globalAlpha = 1;
      gctx.clearRect(0, 0, gl.width, gl.height);
      i = 0;
      for (var r2 = 0; r2 < rows; r2++) {
        var dxr = 0;
        for (var bj = 0; bj < bande.length; bj++) { var B2 = bande[bj]; if (r2 >= B2.y0 && r2 < B2.y1) dxr = B2.dx; }
        for (var q2 = 0; q2 < cols; q2++, i++) {
          var a = alfa[i]; if (a <= 0.03) continue;
          var gi = (h1[i] + ((t * h2[i] + h3[i] * 7) | 0)) % NG;
          a = a * 1.15; gctx.globalAlpha = a > 1 ? 1 : a;
          gctx.drawImage(atl, gi * gs, 0, gs, gs, (q2 + dxr) * gs, r2 * gs, gs, gs);
        }
      }
      gctx.globalAlpha = 1; gctx.globalCompositeOperation = 'source-in'; gctx.imageSmoothingEnabled = false;
      gctx.drawImage(col, 0, 0, gl.width, gl.height);
      gctx.globalCompositeOperation = 'source-over';

      // 3 · sotto, appena, l'immagine sfocata (il lucido); sopra, i simboli
      c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height);
      var sc = cv.width / W;
      c.imageSmoothingEnabled = true;
      c.globalAlpha = 1; c.drawImage(sot, 0, 0, cols * cs * sc, rows * cs * sc);
      c.globalAlpha = 1; c.drawImage(gl, 0, 0, cols * cs * sc, rows * cs * sc);
    }
    requestAnimationFrame(disegna);

    /* ---- l'apertura ---- */
    var tA = 0, cb = null, rivelato = null, finito = false, o0 = 0.5, k0 = 1.3, dx0 = 0, dy0 = 0;
    function passo(now) {
      var t = (now - tA) / 1000;
      // la testa torna al centro; il sorriso si allarga, la bocca si spalanca a scatti
      S.dx = lerp(dx0, 0, liscio(0, 0.6, t)); S.dy = lerp(dy0, 0, liscio(0, 0.6, t));
      S.k = lerp(k0, 1.4, liscio(0, 0.5, t));
      S.o = lerp(o0, 1, liscio(0.2, 1.2, t)) + (t > 0.2 && t < 1.3 && Math.random() < 0.25 ? (Math.random() - 0.5) * 0.06 : 0);
      if (S.o > 1) S.o = 1;
      // dalla gola sale l'occhio, e si apre (con un battito storto)
      var oo = Math.min(1, S.o), hiT = 0.1 + 0.48 * oo, hiB = 0.1 + 0.52 * oo, yc = 0.02;
      S.g = liscio(1.0, 1.9, t);
      S.ey = (yc - hiT + yc + hiB) / 2 + 0.04 * oo - 0.02;
      var ee = liscio(1.5, 2.1, t); if (t > 2.15 && t < 2.27) ee = 0.2;
      S.e = ee;
      S.pr = 1 - 0.3 * liscio(1.75, 2.15, t) + 1.1 * liscio(2.35, 3.15, t);
      // la camera entra nella pupilla
      var Ew = 0.62 * S.g, Ri = 0.47, ocx = cx + S.dx * A * S.sc, ocy = cy + S.dy * A * S.sc;
      S.zx = ocx + 0.04 * Ew * A * S.sc; S.zy = ocy + (S.ey - 0.03 * Ew) * A * S.sc;
      var Rpx = 0.3 * S.pr * Ri * Ew * A * S.sc;
      var zz = liscio(2.35, 3.85, t);
      var Zmax = Math.hypot(W, H) / Math.max(3, Rpx) * 1.15;
      S.Z = Math.exp(Math.log(Zmax) * zz * zz);
      // nella pupilla, il video
      var rv = Rpx * S.Z;
      if (t > 2.7 && !rivelato && cb && cb.iride) { rivelato = cb.iride() || 'niente'; }
      if (rivelato && rivelato !== 'niente') {
        var clip = 'circle(' + Math.max(0, rv * 0.97).toFixed(1) + 'px at ' + S.zx.toFixed(1) + 'px ' + S.zy.toFixed(1) + 'px)';
        rivelato.style.clipPath = clip; rivelato.style.webkitClipPath = clip;
      }
      if (t > 3.9 && !finito) {
        finito = true;
        if (rivelato && rivelato !== 'niente') { rivelato.style.clipPath = ''; rivelato.style.webkitClipPath = ''; rivelato.classList.remove('iride'); }
        smonta();
        if (cb && cb.fine) cb.fine(rivelato && rivelato !== 'niente');
      }
    }
    function apri(callbacks) {
      if (aperta) return;
      cb = callbacks || {};
      if (calmo) {
        rivelato = cb.iride ? cb.iride() || 'niente' : 'niente';
        if (rivelato !== 'niente') rivelato.classList.remove('iride');
        smonta(); if (cb.fine) cb.fine(rivelato !== 'niente');
        return;
      }
      o0 = S.o; k0 = S.k; dx0 = S.dx; dy0 = S.dy;
      aperta = true; tA = performance.now();
      box.classList.add('aperta');
    }
    function smonta() {
      vivo = false; clearInterval(tOra); removeEventListener('resize', ridim);
      box.remove();
    }
    return { apri: apri, smonta: smonta, el: box, accedi: acc };
  }

  /* ============================================================
     DOPO IL VIDEO: un getto corto di codice rosso, poi la scelta
     ============================================================ */
  var RIGHE = [
    'liminal.exe --kaoss', 'carico bocca.sys ............ ok', 'carico occhio.dll ........... <b>trovato</b>', 'monto /EB', 'interferenza.attiva = true;',
    'porte = 8; // su 7', 'ascolta(canale.KAOSS);', 'ED.connesso ................ <b>si</b>', 'segnale: non tuo', 'for (i = 0; i < 13; i++) segnale[i] = rumore();',
    '<i>0x03:33  ff 3b 2b 00 13 07 0d 1e 08 07</i>', 'accesso.consenti(EB);', '<b>ACCESSO CONSENTITO</b>', 'non chiudere gli occhi'];
  function avvio(L, fine) {
    stile();
    var lay = document.createElement('div'); lay.className = 'rosso'; lay.setAttribute('aria-hidden', 'true');
    L.appendChild(lay);
    var testo = [], n = 0, vivo = true, quante = Math.ceil(innerHeight / (innerWidth < 600 ? 13.5 : 16.2));
    function rumore() { var s = ''; for (var k = 0; k < 18; k++) s += ((Math.random() * 256) | 0).toString(16).padStart(2, '0') + ' '; return '<i>' + s + '</i>'; }
    var tm = setInterval(function () {
      if (!vivo) return;
      for (var k = 0; k < 3; k++) { testo.push(n < RIGHE.length * 2 && n % 2 === 0 ? RIGHE[(n / 2) % RIGHE.length] : (Math.random() < 0.5 ? rumore() : RIGHE[(Math.random() * RIGHE.length) | 0])); n++; }
      if (testo.length > quante) testo = testo.slice(testo.length - quante);
      lay.innerHTML = testo.join('\n');
    }, calmo ? 200 : 45);
    setTimeout(function () { if (!calmo) lay.classList.add('trema'); }, 900);
    setTimeout(function () {
      vivo = false; clearInterval(tm); lay.classList.remove('trema');
      if (fine) fine();
      L.appendChild(lay);   // la scelta si e' appena costruita sotto: il codice torna sopra e svanisce
      lay.style.opacity = '0';
      setTimeout(function () { lay.remove(); }, 380);
    }, calmo ? 600 : 1250);
    return lay;
  }

  window.LiminalBocca = { monta: monta, avvio: avvio };
})();
