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
  var GLIFI = '0123456789012345678901234567890123456789ABCDEF' +
    'ｱｲｳｴｵｶｷｸΔΞΣΨΩλ∑∂∞¥§#%&';
  var NG = GLIFI.length;

  function liscio(a, b, x) { x = (x - a) / (b - a); x = x < 0 ? 0 : x > 1 ? 1 : x; return x * x * (3 - 2 * x); }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }

  var CSS = '' +
    '#liminal .bocca{position:absolute;inset:0;z-index:3;cursor:pointer;-webkit-tap-highlight-color:transparent;background:#000}' +
    '#liminal .bocca canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '#liminal .bocca .bt{position:absolute;top:calc(18px + env(safe-area-inset-top,0px));left:22px;right:22px;display:flex;justify-content:space-between;gap:16px;font:11px/1.5 Consolas,"Lucida Console",monospace;letter-spacing:.14em;color:#e6e0d6;text-transform:uppercase;text-align:left;pointer-events:none;text-shadow:0 0 6px #000;opacity:.8}' +
    '#liminal .bocca .bt b{font-weight:400;color:#ff3b2b}' +
    '#liminal .bocca .bt span{opacity:.5;font-size:10px;text-align:right}' +
    /* il login: la foto, EB, Accedi, al centro sopra la bocca */
    '#liminal .bocca .log2{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:flex;flex-direction:column;align-items:center;gap:14px;pointer-events:none}' +
    '#liminal .bocca .log2 .avatar{pointer-events:auto}' +
    '#liminal .bocca .log2 .utente{text-shadow:0 0 14px #000,0 0 4px #000}' +
    '#liminal .bocca .acc{pointer-events:auto;position:relative;padding:9px 36px;background:rgba(8,8,8,.78);border:1px solid rgba(255,255,255,.35);color:#f1ece4;font:14px "Segoe UI",system-ui,sans-serif;letter-spacing:.12em;box-shadow:0 0 0 1px #000,0 6px 30px rgba(0,0,0,.8);text-shadow:1.5px 0 rgba(255,40,30,.7),-1.5px 0 rgba(63,216,255,.6);animation:lmAccedi 3.6s steps(1) infinite}' +
    '#liminal .bocca .acc:hover,#liminal .bocca .acc:focus-visible{outline:none;background:rgba(196,33,28,.45);border-color:#c4211c}' +
    '@keyframes lmAccedi{0%,88%,100%{clip-path:none;transform:none}90%{clip-path:inset(0 0 55% 0);transform:translateX(-5px)}92%{clip-path:inset(45% 0 0 0);transform:translateX(4px)}94%{clip-path:none;transform:skewX(-8deg)}}' +
    '#liminal .bocca .ora{z-index:2;pointer-events:none;text-shadow:0 0 10px #000}' +
    '#liminal .bocca.aperta .bt,#liminal .bocca.aperta .log2,#liminal .bocca.aperta .ora{animation:lmViaTesto .45s steps(4) forwards;pointer-events:none}' +
    '#liminal .bocca.aperta .log2 *{pointer-events:none}' +
    '@keyframes lmViaTesto{0%{opacity:1}30%{opacity:.2;translate:-9px 0}60%{opacity:.7}100%{opacity:0}}' +
    '@media (max-width:600px){#liminal .bocca .bt{font-size:9.5px;letter-spacing:.05em;right:64px}#liminal .bocca .bt span{display:none}#liminal .bocca .log2 .avatar{width:92px;height:92px}}' +
    /* il codice rosso dopo il video */
    '#liminal .rosso{position:fixed;inset:0;z-index:48;overflow:hidden;background:#050000;font:12px/1.35 Consolas,"Lucida Console",monospace;color:#ff3b2b;text-align:left;white-space:pre;padding:10px 14px;text-shadow:0 0 6px rgba(255,30,15,.7);transition:opacity .35s}' +
    '#liminal .rosso::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,.4) 0 1px,transparent 1px 3px)}' +
    '#liminal .rosso b{font-weight:400;color:#fff;background:#c4211c}' +
    '#liminal .rosso i{font-style:normal;color:#7a1410}' +
    '#liminal .rosso.trema{animation:lmTremaRosso .1s steps(2) infinite}' +
    '@keyframes lmTremaRosso{0%{transform:translate(-4px,1px);filter:contrast(1.4)}50%{transform:translate(5px,-1px)}}' +
    '@media (max-width:600px){#liminal .rosso{font-size:10px}}' +
    /* il «tieni premuto per saltare» del video, rosso */
    '#liminal .pres-salta{color:#ff3b2b!important;text-shadow:0 0 10px rgba(255,30,15,.75),0 0 2px #000!important}' +
    '#liminal .pres-salta::after{color:#ff3b2b!important}' +
    '#liminal .pres-salta i{background:rgba(255,59,43,.25)!important}' +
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
    x.font = '700 ' + Math.round(gs * 1.05) + 'px Consolas,"DejaVu Sans Mono","Lucida Console",monospace';
    for (var g = 0; g < NG; g++) x.fillText(GLIFI[g], g * gs + gs / 2, gs / 2 + gs * 0.05);
    return c;
  }

  /* ============================================================
     LA PITTURA. Ogni funzione scrive in P = [r, g, b, forza]
     (colori 0..1; forza: quanto si accende il simbolo, 0 = niente)
     ============================================================ */
  var P = [0, 0, 0, 0];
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
          var R = (0.62 + 0.3 * tubo + piega) * base + lucido * 0.9, G = (0.1 + 0.06 * tubo) * base + lucido * 0.62, B = (0.08 + 0.05 * tubo) * base + lucido * 0.52;
          if (tt > 0.88) { R *= 0.6; G *= 0.6; B *= 0.6; }
          metti(R, G, B, 0.6 + 0.35 * base + lucido * 0.3); return;
        }
        // ---- dentro: denti, gengive, palato, lingua, gola ----
        var hT = yIB - yIT;
        var Ht = (0.16 + 0.06 * o) * Math.pow(Math.max(0, 1 - Math.pow(ax / (Wi * 0.95), 2)), 0.35);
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
    // ---- fuori: un alone verde di codice intorno alle labbra, poi il nero ----
    var e = Math.sqrt(x * x / 1.1 + (y - 0.06) * (y - 0.06) / Math.pow(0.42 + 0.72 * o, 2));
    if (e < 1.3) {
      var kk = cl((1.3 - e) / 0.3) * cl((e - 0.75) / 0.2 + 0.4);   // un alone sottile intorno alle labbra, che si sfrangia
      if (hh < 0.3 * kk) { metti(0.22 + 0.2 * hh, 0.72, 0.32, 0.18 + 0.45 * kk * hh); return; }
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
     MONTA LA BOCCA. opt: { base, ora, data }
     ============================================================ */
  function monta(L, opt) {
    stile();
    var box = document.createElement('div'); box.className = 'bocca';
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'accesso a liminal.exe');
    box.innerHTML = '<canvas aria-hidden="true"></canvas>' +
      '<div class="bt"><div>liminal.exe <b>//</b> kaoss <b>//</b> interferenze rilevate</div><span>sessione 0x03:33<br>segnale: non tuo</span></div>' +
      '<div class="log2"><div class="avatar" style="background-image:url(' + opt.base + 'liminal/artista.jpg)"></div><div class="utente">EB</div><button type="button" class="acc">Accedi</button></div>' +
      '<div class="ora"><b>' + opt.ora + '</b>' + opt.data + '</div>';
    L.appendChild(box);
    var cv = box.querySelector('canvas'), c = cv.getContext('2d', { alpha: false });
    var acc = box.querySelector('.acc'), oraB = box.querySelector('.ora b'), nomeB = box.querySelector('.utente');
    // l'ora, ogni tanto, dice un'altra ora
    var tStrano = setInterval(function () {
      if (!box.isConnected) { clearInterval(tStrano); return; }
      if (Math.random() < 0.3) { oraB.textContent = '03:33'; nomeB.textContent = 'EB?'; setTimeout(function () { oraB.textContent = opt.ora; nomeB.textContent = 'EB'; }, 240); }
    }, 2100);

    var S = { o: 0.03, k: 1, g: 0, e: 0, pr: 1, ey: 0, Z: 1, zx: 0, zy: 0, sc: 1, sc0: 1 };
    var aperta = false;

    /* ---- la griglia ---- */
    var W, H, dpr, cs, gs, cols, rows, N, atl, h1, h2, h3, cx, cy, A, col, cctx, img, dat, gl, gctx, alfa;
    function misura() {
      W = innerWidth; H = innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cs = W < 600 ? 6 : (W < 1100 ? 7 : 8);
      gs = Math.max(6, Math.round(cs * dpr));
      cols = Math.ceil(W / cs) + 1; rows = Math.ceil(H / cs) + 1; N = cols * rows;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      atl = atlante(gs);
      col = document.createElement('canvas'); col.width = cols; col.height = rows; cctx = col.getContext('2d');
      img = cctx.createImageData(cols, rows); dat = img.data;
      gl = document.createElement('canvas'); gl.width = cols * gs; gl.height = rows * gs; gctx = gl.getContext('2d');
      alfa = new Float32Array(N);
      h1 = new Uint8Array(N); h2 = new Float32Array(N); h3 = new Float32Array(N);
      for (var i = 0; i < N; i++) { h1[i] = (Math.random() * NG) | 0; h2[i] = 0.3 + Math.random() * 2.2; h3[i] = Math.random(); }
      cx = W / 2;
      A = Math.min(W * (W < 600 ? 0.46 : 0.36), H * 0.36);
      cy = H * 0.47;
      S.sc0 = W < 600 ? 1.05 : 1.25;   // a riposo la bocca e' piu' vicina; aprendosi la camera arretra
      if (!aperta) S.sc = S.sc0;
    }
    misura();
    var tRid = 0;
    function ridim() { clearTimeout(tRid); tRid = setTimeout(misura, 120); }
    addEventListener('resize', ridim);

    var bande = [];
    var vivo = true, t0 = performance.now(), ultimo = 0;
    function disegna(now) {
      if (!vivo) return;
      requestAnimationFrame(disegna);
      if (now - ultimo < (aperta ? 15 : 32)) return;   // a riposo basta mezzo frame
      ultimo = now;
      var t = (now - t0) / 1000;
      if (!aperta) {   // il respiro, e ogni tanto un ghigno
        S.o = 0.03 + 0.02 * Math.sin(t * 1.2) + (Math.sin(t * 0.37) > 0.97 ? 0.05 : 0);
        S.k = 1 + 0.08 * Math.sin(t * 0.7);
      } else passo(now);

      if (!calmo && Math.random() < (aperta ? 0.1 : 0.04)) {
        var y0 = (Math.random() * rows) | 0;
        bande.push({ y0: y0, y1: y0 + 1 + ((Math.random() * (aperta ? 8 : 5)) | 0), dx: ((Math.random() - 0.5) * (aperta ? 22 : 12)) | 0, fino: t + 0.05 + Math.random() * 0.16, c: Math.random() < 0.5 });
      }
      for (var b = bande.length - 1; b >= 0; b--) if (bande[b].fino < t) bande.splice(b, 1);

      // 1 · la pittura, una casella per pixel
      var Z = S.Z, zx = S.zx, zy = S.zy, AA = A * S.sc, i = 0;
      for (var r = 0; r < rows; r++) {
        var sy = r * cs + cs / 2, yy = (zy + (sy - zy) / Z - cy) / AA, cb = -1;
        for (var bi = 0; bi < bande.length; bi++) { var B = bande[bi]; if (r >= B.y0 && r < B.y1) cb = B.c ? 1 : 0; }
        for (var q = 0; q < cols; q++, i++) {
          var sx = q * cs + cs / 2, xx = (zx + (sx - zx) / Z - cx) / AA, hh = h3[i];
          bocca(xx, yy, S, hh);
          var R = P[0], G = P[1], Bb = P[2], f = P[3];
          if (cb >= 0 && f > 0) { if (cb) { R = R * 0.3; G = G * 0.6 + 0.3; Bb = 0.95; } else { R = 1; G *= 0.4; Bb *= 0.3; } }
          var j = i * 4;
          dat[j] = R > 1 ? 255 : R * 255; dat[j + 1] = G > 1 ? 255 : G * 255; dat[j + 2] = Bb > 1 ? 255 : Bb * 255; dat[j + 3] = 255;
          alfa[i] = f;
        }
      }
      cctx.putImageData(img, 0, 0);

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
          gctx.globalAlpha = a > 1 ? 1 : a;
          gctx.drawImage(atl, gi * gs, 0, gs, gs, (q2 + dxr) * gs, r2 * gs, gs, gs);
        }
      }
      gctx.globalAlpha = 1; gctx.globalCompositeOperation = 'source-in'; gctx.imageSmoothingEnabled = false;
      gctx.drawImage(col, 0, 0, gl.width, gl.height);
      gctx.globalCompositeOperation = 'source-over';

      // 3 · sotto, l'immagine sfocata e scura; sopra, i simboli
      c.globalAlpha = 1; c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height);
      var sc = cv.width / W;   // dalle caselle ai pixel del canvas
      c.imageSmoothingEnabled = true;
      c.globalAlpha = 0.42; c.drawImage(col, 0, 0, cols * cs * sc, rows * cs * sc);
      c.globalAlpha = 1; c.drawImage(gl, 0, 0, cols * cs * sc, rows * cs * sc);
    }
    requestAnimationFrame(disegna);

    /* ---- l'apertura ---- */
    var tA = 0, cb = null, rivelato = null, finito = false;
    function passo(now) {
      var t = (now - tA) / 1000;
      // 1 · il sorriso si allarga
      S.k = lerp(1, 1.35, liscio(0, 0.5, t));
      // 2 · la bocca si spalanca, a scatti
      S.o = lerp(0.03, 1, liscio(0.35, 1.45, t)) + (t > 0.35 && t < 1.5 && Math.random() < 0.25 ? (Math.random() - 0.5) * 0.06 : 0);
      if (S.o > 1) S.o = 1;
      S.sc = lerp(S.sc0, 1, liscio(0.2, 1.4, t));
      // 3 · dalla gola sale l'occhio, e si apre (con un battito storto)
      var oo = Math.min(1, S.o), hiT = 0.1 + 0.48 * oo, hiB = 0.1 + 0.52 * oo, yc = 0.02;
      S.g = liscio(1.25, 2.15, t);
      S.ey = (yc - hiT + yc + hiB) / 2 + 0.04 * oo - 0.02;
      var ee = liscio(1.75, 2.35, t); if (t > 2.4 && t < 2.52) ee = 0.2;
      S.e = ee;
      S.pr = 1 - 0.3 * liscio(2.0, 2.4, t) + 1.1 * liscio(2.6, 3.4, t);
      // 4 · la camera entra nella pupilla
      var Ew = 0.62 * S.g, Ri = 0.47;
      S.zx = cx + 0.04 * Ew * A * S.sc; S.zy = cy + (S.ey - 0.03 * Ew) * A * S.sc;
      var Rpx = 0.3 * S.pr * Ri * Ew * A * S.sc;
      var zz = liscio(2.6, 4.1, t);
      var Zmax = Math.hypot(W, H) / Math.max(3, Rpx) * 1.15;
      S.Z = Math.exp(Math.log(Zmax) * zz * zz);
      // 5 · nella pupilla, il video
      var rv = Rpx * S.Z;
      if (t > 2.95 && !rivelato && cb && cb.iride) { rivelato = cb.iride() || 'niente'; }
      if (rivelato && rivelato !== 'niente') {
        var clip = 'circle(' + Math.max(0, rv * 0.97).toFixed(1) + 'px at ' + S.zx.toFixed(1) + 'px ' + S.zy.toFixed(1) + 'px)';
        rivelato.style.clipPath = clip; rivelato.style.webkitClipPath = clip;
      }
      if (t > 4.15 && !finito) {
        finito = true;
        if (rivelato && rivelato !== 'niente') { rivelato.style.clipPath = ''; rivelato.style.webkitClipPath = ''; rivelato.classList.remove('iride'); }
        smonta();
        if (cb && cb.fine) cb.fine(rivelato && rivelato !== 'niente');
      }
    }
    function apri(callbacks) {
      if (aperta) return;
      cb = callbacks || {};
      if (calmo) {   // movimento ridotto: niente viaggio, si passa oltre
        rivelato = cb.iride ? cb.iride() || 'niente' : 'niente';
        if (rivelato !== 'niente') rivelato.classList.remove('iride');
        smonta(); if (cb.fine) cb.fine(rivelato !== 'niente');
        return;
      }
      aperta = true; tA = performance.now();
      box.classList.add('aperta');
    }
    function smonta() {
      vivo = false; clearInterval(tStrano); removeEventListener('resize', ridim);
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
