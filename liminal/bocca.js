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
    /* l'accesso di un computer, e per sfondo la bocca (davanti al corridoio). Ogni tanto lo schermo bugga e per un attimo la bocca e' piena */
    '#liminal .bocca:not(.mini){background:transparent}' +
    /* all'ingresso la bocca non si vede: compare solo nei lampi (.bug) e quando si preme Accedi (.aperta) */
    '#liminal .bocca:not(.mini):not(.bug):not(.aperta) canvas.b{visibility:hidden}' +
    '#liminal .bocca:not(.mini).bug canvas.b{transform:translateX(var(--bx,0px))}' +
    '#liminal .bocca:not(.mini).bug .acc-box{filter:drop-shadow(3px 0 0 rgba(255,40,30,.7)) drop-shadow(-3px 0 0 rgba(60,255,120,.5))}' +
        '#liminal .bocca.mini{background:transparent;cursor:pointer}' +
    /* niente fronzoli: solo la bocca, le due barre, la foto, EB e ACCEDI */
    '#liminal .bocca .fin,#liminal .bocca .icone,#liminal .bocca .scritte,#liminal .bocca .kaoss,#liminal .bocca .barra,#liminal .bocca .barra2,#liminal .bocca .ver{display:none!important}' +
    /* il login di un computer, come quello di prima: la foto grande, EB, Accedi; l'ora in basso a sinistra. Dietro, la bocca */
    '#liminal .bocca .hud .lm-tel.lm-tel{display:none!important}' +
    /* impaginato come l'accesso di Windows: in mezzo allo schermo la foto tonda, sotto il nome, sotto «Accedi»; l'ora in basso
       a sinistra, i tasti piccoli in basso a destra. Nessun'altra scritta */
    '#liminal .bocca:not(.mini)::after{content:"";position:absolute;inset:0;pointer-events:none;background:radial-gradient(34% 46% at 50% 50%,rgba(3,1,1,.66),rgba(3,1,1,.34) 62%,rgba(3,1,1,0)),linear-gradient(0deg,rgba(3,1,1,.62),rgba(3,1,1,0) 30%);transition:opacity .4s}#liminal .bocca.aperta::after{opacity:0!important}#liminal .bocca .hud{z-index:2}' +
    '#liminal .bocca:not(.mini) .acc-box{gap:0;top:50%;bottom:auto!important;transform:translate(-50%,-54%)}' +
    '#liminal .bocca .chi2{flex-direction:column;gap:22px;letter-spacing:0}' +
    '#liminal .bocca .chi2 em{width:clamp(150px,22vh,216px)!important;height:clamp(150px,22vh,216px)!important;filter:grayscale(.45) contrast(1.1);box-shadow:0 14px 60px rgba(0,0,0,.75);animation-name:lmDoppioC}' +
    '@keyframes lmDoppioC{0%,90%,100%{transform:none}93%{transform:translate(-14px,3px)}}' +
    '#liminal .bocca .chi2 .nome{font:300 clamp(38px,5.4vh,54px)/1.1 "Segoe UI",system-ui,sans-serif;letter-spacing:-.01em;color:#fff;text-shadow:0 1px 18px rgba(0,0,0,.8)}' +
    '#liminal .bocca .acc{margin-top:26px;min-width:172px;min-height:44px;padding:9px 34px!important;font:400 17px/1.4 "Segoe UI",system-ui,sans-serif!important;letter-spacing:0!important;color:#fff;background:rgba(255,255,255,.20)!important;border:2px solid transparent!important;border-radius:0;box-shadow:none!important;text-shadow:none!important;animation:none!important;transition:border-color .12s,background .12s}' +
    '#liminal .bocca .acc::before,#liminal .bocca .acc::after,#liminal .bocca .acc u{display:none}' +
    '#liminal .bocca .acc:hover,#liminal .bocca .acc:focus-visible{border-color:rgba(255,255,255,.62)!important}#liminal .bocca .acc:active{background:rgba(255,255,255,.38)!important}' +
    '#liminal .bocca .ora3{position:absolute;left:clamp(24px,2.6vw,52px);bottom:calc(clamp(20px,3.6vh,40px) + env(safe-area-inset-bottom,0px));text-align:left;color:#fff;font:400 16px "Segoe UI",system-ui,sans-serif;text-shadow:0 0 12px #000}' +
    '#liminal .bocca .ora3 b{display:block;font:200 60px/1 "Segoe UI",system-ui,sans-serif;margin-bottom:4px}' +
    '#liminal .bocca .tasti{position:absolute;right:clamp(14px,1.6vw,32px);bottom:calc(clamp(14px,2.6vh,30px) + env(safe-area-inset-bottom,0px));display:flex;gap:4px;pointer-events:auto}#liminal .bocca .tasti button{width:48px;height:48px;padding:0;display:flex;align-items:center;justify-content:center;background:none;border:0;color:#fff;cursor:pointer;transition:background .12s}#liminal .bocca .tasti button:hover,#liminal .bocca .tasti button:focus-visible{background:rgba(255,255,255,.18);outline:none}#liminal .bocca .tasti svg{width:22px;height:22px;filter:drop-shadow(0 0 5px #000)}' +
    '@media (max-width:760px){#liminal .bocca .ora3 b{font-size:44px}#liminal .bocca .ora3{left:20px;font-size:14px}#liminal .bocca .chi2 em{width:min(38vw,20vh)!important;height:min(38vw,20vh)!important}}#liminal.con-striscia .bocca .ora3,#liminal.con-striscia .bocca .tasti{transition:transform .3s}' +
    '@media (max-width:760px){#liminal .bocca .lm-desk{display:none!important}#liminal .bocca .lm-tel{display:block!important}#liminal .bocca .barra.lm-tel,#liminal .bocca .barra2.lm-tel{display:flex!important}' +
    '#liminal .bocca .barra{font-size:12px;padding:0 12px;gap:10px}#liminal .bocca .barra.su{height:52px}' +
    '#liminal .bocca .kaoss{font-size:13px}}' +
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
    x.font = '700 ' + Math.round(gs * 1.05) + 'px Consolas,"DejaVu Sans Mono","Lucida Console",monospace';
    for (var g = 0; g < NG; g++) x.fillText(GLIFI[g], g * gs + gs / 2, gs / 2 + gs * 0.05);
    return c;
  }

  /* ============================================================
     LA PITTURA. Ogni funzione scrive in P = [r, g, b, forza]
     (colori 0..1; forza: quanto si accende il simbolo, 0 = niente)
     ============================================================ */
  var P = [0, 0, 0, 0], PELLE = false;
  var SOSPESO = false;   // l'occhio piccolo a riposo, appeso ai fili: niente alone intorno (sarebbe tagliato dal suo riquadro)
  var NUDO = false, VIS = 1, NERO_A = 0;   // NERO_A: quanto nero pieno sta sotto la casella (la mandorla resta nera anche quando l'occhio sparisce)   // l'occhio di liminal.exe: senza palpebre, esce dal nero e ci torna (VIS: 0 tutto nero, 1 tutto acceso)
  var GX = 0, GY = 0;   // dove guarda l'occhio piccolo: l'iride si sposta (la palpebra la taglia da sola)   // PELLE: la casella e' faccia o fondo (sotto non c'e' il lucido)
  function metti(r, g, b, f) {
    if (SOSPESO && false) {   // tolto: l'occhio di liminal ha i colori dell'occhio nella bocca (l'iride verde e arancio)
      /* l'occhio appeso, in cima a liminal.exe: negli stessi colori della storia che c'e' sotto
         (il bianco caldo del disegno, il verde del terminale, il rosso di liminal solo per le vene) */
      var l = Math.max(r, g, b);
      if (r > 0.8 && g < 0.2 && b < 0.2) { r = 0.77; g = 0.13; b = 0.11; }            // le vene: il rosso di liminal
      else if (g > r + 0.12 && g >= b) { r = 0.92 * l; g = 0.17 * l; b = 0.14 * l; }               // l'iride: il rosso di liminal
      else { var y = 0.3 * r + 0.59 * g + 0.11 * b; y = Math.min(1, y * 1.15); r = 0.91 * y; g = 0.885 * y; b = 0.84 * y; }   // tutto il resto: bianco e grigi, come il disegno
    }
    P[0] = r; P[1] = g; P[2] = b; P[3] = f;
  }

  /* l'occhio, in coordinate sue: x da -1 a 1 da un angolo all'altro.
     ap: quanto e' aperto (0..1), pr: la pupilla (1 normale), hh: un numero a caso della casella */
  function occhio(x, y, ap, pr, hh) {
    var ax = Math.abs(x);
    if (ax > 1.25) return false;
    var q = 1 - x * x, qq = q > 0 ? q : 0;
    var su = -0.56 * Math.pow(qq, 0.85) * ap - 0.04 * x;        // la palpebra di sopra
    var giu = 0.44 * Math.pow(qq, 1.05) * ap + 0.03 * x;        // quella di sotto
    var dentro = q > 0 && y > su && y < giu;
    if (NUDO) {
      /* niente palpebre, niente ciglia: l'occhio affiora dal buio. Verso i bordi si spegne nel nero,
         e quando VIS cala il nero se lo mangia dai bordi verso la pupilla */
      if (!dentro) { NERO_A = 0; return false; }
      var vs = (y - su) / Math.max(0.01, giu - su), cc = Math.min(1, Math.min(vs, 1 - vs) / 0.32) * Math.min(1, (1 - ax) / 0.3);
      cc = cc * cc * (3 - 2 * cc); NERO_A = Math.min(1, cc * 2.2);
      var vis = cl((VIS * 1.7 - (1 - cc) - 0.2 * hh) / 0.5);
      var k3 = cc * vis;
      if (k3 <= 0.01) return false;
      occhioDentro(x, y, ax, ap, pr, hh, su, giu);
      P[0] *= k3; P[1] *= k3; P[2] *= k3; P[3] *= Math.min(1, k3 * 1.3);
      return true;
    }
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
      if (e2 < 1.25 && !SOSPESO) {
        var k = cl(1.25 - e2) * 0.9;
        if (hh < 0.12 * (1.3 - e2)) { metti(0.25, 0.75, 0.35, 0.45 * k + 0.1); return true; }
        metti(0.32 * k, 0.15 * k, 0.12 * k, 0.35 * k); return true;
      }
      return false;
    }
    return occhioDentro(x, y, ax, ap, pr, hh, su, giu);
  }
  function occhioDentro(x, y, ax, ap, pr, hh, su, giu) {
    var vicinoSu = (y - su) / Math.max(0.01, giu - su);           // 0 sotto la palpebra di sopra, 1 sopra quella di sotto
    var ox = 0.04 + GX, oy = -0.03 + GY, Ri = 0.47;
    var dx = x - ox, dy = y - oy, r = Math.sqrt(dx * dx + dy * dy), rr = r / Ri, ang = Math.atan2(dy, dx);
    var ombra = NUDO ? 1 : 1 - 0.65 * Math.exp(-vicinoSu / 0.16);   // l'ombra della palpebra (senza palpebre: niente)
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

  /* ============================================================
     LA BOCCA, in coordinate sue: x da -1 a 1 da un angolo all'altro, y in giu'.
     S.o: apertura (0 quasi chiusa, 1 spalancata), S.k: sorriso, S.g/S.e: l'occhio nella gola.
     FINE: la casella e' un dettaglio (labbra, denti, gengive, occhio) e si disegna con
     quattro simboli piccoli invece di uno grande: e' cosi' che nelle reference i denti
     e le labbra sembrano fatti di codice piu' fitto della faccia.
     ============================================================ */
  var FINE = false;
  function colonna(x) { var v = Math.sin(Math.floor(x * 34) * 12.9898) * 43758.5453; return v - Math.floor(v); }

  /* un dente: a da -1 a 1 attraverso, b da 0 (gengiva) a 1 (punta); dep: quanto e' davanti (1) o in fondo (0) */
  function dente(a, b, dep, hh, sotto) {
    var aa = Math.abs(a);
    if (aa > 0.94) { metti(0.05, 0.09, 0.05, 0.25); return; }                // lo spazio fra due denti
    var tondo = Math.pow(Math.cos(a * 1.35), 0.7);
    var lu = 0.42 + 0.58 * tondo;
    lu *= 0.8 + 0.2 * Math.sin(Math.min(1, b) * Math.PI * 0.9 + 0.3);
    if (b < 0.12) lu *= 0.55 + 3.7 * b;                                    // l'ombra alla radice
    var lampo = Math.exp(-Math.pow((a + 0.32) / 0.11, 2)) * (0.35 + 0.65 * (1 - b)) * (0.7 + 0.3 * hh);
    var lampo2 = Math.exp(-Math.pow((a - 0.45) / 0.07, 2)) * 0.25 * (1 - b);
    var punta = b > 0.82 ? 0.75 : 1;                                       // la punta un po' trasparente
    var d = 0.3 + 0.7 * Math.pow(dep, 1.4);
    if (sotto) d *= 0.85;
    var R = (0.72 * lu * punta) * d + (lampo + lampo2) * 1.0, G = (0.9 * lu) * d + (lampo + lampo2) * 1.0, B = (0.66 * lu * punta) * d + (lampo + lampo2) * 0.92;
    metti(R, G, B, 0.55 + 0.45 * lu * d + lampo * 0.4); FINE = true;
  }

  function bocca(x, y, S, hh) {
    PELLE = false; FINE = false;
    var o = S.o, ax = Math.abs(x);
    var xs = x, qo = 1 - Math.pow(Math.abs(xs), 2.4);
    var yc = -S.k * 0.17 * xs * xs * (1 - 0.45 * o) + 0.02;                    // gli angoli in su: ghigna
    var Wi = 0.86 - 0.06 * o;
    if (qo > 0) {
      var so = Math.pow(qo, 0.5);
      var xi = x / Wi, qi = 1 - Math.pow(Math.abs(xi), 2.5), si = qi > 0 ? Math.pow(qi, 0.55) : 0;
      var arco = 0.05 * Math.exp(-x * x / 0.02) * (1 - 0.4 * o);                // l'arco di cupido
      var yOT = yc - (0.33 + 0.5 * o) * so + arco, yOB = yc + (0.38 + 0.62 * o) * so;
      var yIT = yc - (0.13 + 0.44 * o) * si, yIB = yc + (0.12 + 0.52 * o) * si;
      if (y >= yOT && y <= yOB) {
        // ================= le labbra: un tubo bagnato =================
        if (qi <= 0 || y < yIT || y > yIB) {
          var sopra = y < yc, tt;
          if (qi <= 0) tt = cl(Math.abs(y - yc) / Math.max(0.01, (sopra ? yc - yOT : yOB - yc)));
          else tt = sopra ? (yIT - y) / Math.max(0.01, yIT - yOT) : (y - yIB) / Math.max(0.01, yOB - yIB);
          tt = cl(tt);
          var n = Math.sin(tt * Math.PI), base = 0.3 + 0.7 * Math.pow(n, 0.8);
          if (tt < 0.1) base *= 0.45 + 5.5 * tt;                                 // l'ombra sul bordo di dentro
          var piega = 0.86 + 0.14 * Math.sin(x * 74 + tt * 5 + Math.sin(x * 9) * 2);   // le pieghe verticali
          var striscia = Math.pow(0.5 + 0.5 * Math.sin(x * 29 + Math.sin(x * 6.3) * 3), 3);
          var luce = sopra
            ? Math.exp(-Math.pow((tt - 0.5) / 0.08, 2)) * striscia * 1.1
            : Math.exp(-Math.pow((tt - 0.36) / 0.1, 2)) * (0.5 + 0.7 * striscia) + Math.exp(-Math.pow((tt - 0.66) / 0.05, 2)) * striscia * 0.6;
          luce *= (1 - 0.55 * ax * ax);
          var R = (0.86 * base * piega) + luce * 1.0, G = (0.1 * base) + luce * 0.78, B = (0.08 * base) + luce * 0.7;
          if (tt > 0.93) { R *= 0.55; G *= 0.55; B *= 0.55; }
          metti(R, G, B, 0.7 + 0.3 * base + luce * 0.3); FINE = true; return;
        }
        // ================= dentro =================
        var th = Math.asin(Math.max(-1, Math.min(1, x / (Wi * 0.985))));
        var dep = Math.cos(th);
        // ---- i denti di sopra ----
        var sU = th / (Math.PI / 2) * 4.7, iU = Math.floor(sU), aU = (sU - iU) * 2 - 1;
        var tipoU = iU === -1 || iU === 0 ? 1 : (iU === -2 || iU === 1 ? 0.86 : (iU === -3 || iU === 2 ? 2 : 0.7));
        var canU = tipoU === 2;
        var gengU = 0.03 + 0.07 * aU * aU;          // la gengiva scende fra i denti
        var topU = yIT + gengU * (0.5 + 0.5 * o);
        var HU = (0.24 + 0.08 * o) * Math.pow(dep, 0.55) * (canU ? 1.02 : tipoU);
        var bottomU = canU ? topU + HU * (0.72 + (0.28 + 0.5 * o) * (1 - Math.abs(aU))) : topU + HU * (1 - 0.24 * Math.pow(Math.abs(aU), 2.5));
        if (y >= yIT && y < topU) { var gk = 0.5 + 0.35 * Math.cos(aU * 1.4); metti(0.72 * gk + 0.1, 0.18 * gk, 0.18 * gk, 0.75); FINE = true; return; }
        if (y >= topU && y < bottomU) { dente(aU, (y - topU) / Math.max(0.01, bottomU - topU), dep, hh, false); return; }
        // ---- i denti di sotto ----
        var sL = th / (Math.PI / 2) * 5.3, iL = Math.floor(sL), aL = (sL - iL) * 2 - 1;
        var canL = iL === -3 || iL === 2;
        var gengL = 0.025 + 0.06 * aL * aL;
        var botL = yIB - gengL * (0.5 + 0.5 * o);
        var HL = (0.17 + 0.06 * o) * Math.pow(dep, 0.6) * (canL ? 1.05 : 1);
        var topL = canL ? botL - HL * (0.7 + (0.3 + 0.55 * o) * (1 - Math.abs(aL))) : botL - HL * (1 - 0.24 * Math.pow(Math.abs(aL), 2.5));
        if (y <= yIB && y > botL) { var gk2 = 0.45 + 0.35 * Math.cos(aL * 1.4); metti(0.66 * gk2 + 0.08, 0.16 * gk2, 0.16 * gk2, 0.7); FINE = true; return; }
        if (y <= botL && y > topL) { dente(aL, (botL - y) / Math.max(0.01, botL - topL), dep, hh, true); return; }
        // ---- la bocca dentro: buia, la lingua in fondo, le gocce di codice ----
        var cy0 = (yIT + yIB) / 2 + 0.05 * o, hT = yIB - yIT;
        if (S.g > 0.001) {
          var Ew = 0.62 * S.g;
          if (occhio(x / Ew, (y - S.ey) / Ew, S.e, S.pr, hh)) {
            FINE = true;
            var fusione = cl((1 - Math.max(Math.abs(x) / (Ew * 1.2), Math.abs(y - S.ey) / (Ew * 0.75))) * 3 + S.g * 2 - 1);
            if (fusione > 0.98) return;
            var r0 = P[0], g0 = P[1], b0 = P[2], f0 = P[3];
            gola(x, y, cy0, hT, Wi, o, hh, yIT, yIB);
            P[0] = lerp(P[0], r0, fusione); P[1] = lerp(P[1], g0, fusione); P[2] = lerp(P[2], b0, fusione); P[3] = lerp(P[3], f0, fusione);
            return;
          }
        }
        gola(x, y, cy0, hT, Wi, o, hh, yIT, yIB);
        // le gocce: sottili colonne verdi che colano dai denti di sopra
        var cc = colonna(x);
        if (cc < 0.06 && y > topU + HU && y < topU + HU + 0.35 * o) { var kd = 1 - (y - topU - HU) / (0.35 * o + 0.01); metti(0.3, 1, 0.45, 0.12 + 0.3 * cl(kd)); }
        return;
      }
    }
    // ================= fuori: la faccia, colonne di codice rosse e verdi =================
    var fx = x / 1.6, fy = (y - 0.15) / 1.35, e = Math.sqrt(fx * fx + fy * fy);
    if (e < 1.1) {
      var vicino = Math.exp(-Math.pow((Math.sqrt(x * x / 1.05 + (y - 0.08) * (y - 0.08) / Math.pow(0.42 + 0.66 * o, 2)) - 1) / 0.12, 2));   // il riflesso delle labbra sulla pelle
      var naso = Math.exp(-(x * x) / 0.04 - Math.pow((y + 1.0) / 0.2, 2));
      var mento = Math.exp(-(x * x) / 0.3 - Math.pow((y - 1.3) / 0.22, 2)) * 0.4;
      var guance = 0.3 * Math.exp(-Math.pow((Math.abs(x) - 1.12) / 0.25, 2) - Math.pow((y + 0.1) / 0.6, 2));
      var k = cl(1.1 - e) * 0.65 + guance + mento + vicino * 0.35 - naso * 0.5;
      PELLE = true;
      if (hh < 0.9) {
        if (colonna(x) < 0.42) metti(0.95 * k + 0.1, 0.16 * k, 0.1 * k, 0.18 + 0.62 * k);
        else metti(0.3 * k, 0.95 * k + 0.1, 0.4 * k, 0.16 + 0.58 * k);
        return;
      }
    }
    metti(0, 0, 0, 0);
  }

  function gola(x, y, cy0, hT, Wi, o, hh, yIT, yIB) {
    var gx = x / Math.max(0.05, Wi * 0.7), gy = (y - cy0) / Math.max(0.03, hT * 0.5);
    var rg = Math.sqrt(gx * gx + gy * gy);
    var bordo = cl((rg - 0.55) / 0.45);                                       // vicino ai bordi un rosso scuro, al centro il nero
    // la lingua: una cupola rossa in fondo, col solco
    var lx = x / (Wi * 0.66), ly = (y - (yIB - hT * 0.16)) / (hT * 0.3);
    var dl = lx * lx + ly * ly;
    if (dl < 1 && o > 0.25) {
      var kl = (1 - dl) * 0.7 + 0.2, solco = Math.exp(-x * x / 0.0018) * 0.5;
      var cima = Math.exp(-Math.pow((ly + 0.55) / 0.25, 2)) * 0.35;
      var R = 0.55 * kl - solco * 0.3 + cima, G = 0.1 * kl + cima * 0.35, B = 0.08 * kl + cima * 0.3;
      metti(R, G, B, hh < 0.75 ? 0.3 + 0.45 * kl : 0); return;
    }
    if (rg < 0.5) { metti(0.08, 0.02, 0.02, hh < 0.05 ? 0.2 : 0); return; }    // la gola, nera
    metti(0.5 * bordo, 0.07 * bordo, 0.06 * bordo, hh < 0.55 ? 0.15 + 0.35 * bordo : 0);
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

  /* IL PENNELLO. La pittura (che colore c'e' in ogni casella) la fa sempre il processore, ed e' poca; stampare diecimila simboli,
     colorarli, sfocarli e sommarli lo fa la scheda video, in un colpo solo. Prima li stampava il processore uno per uno, su tele
     grandi quanto lo schermo: sul computer bastava quello a bloccare tutto. Senza WebGL2 resta il modo di prima.
     tA: colore e forza di ogni quarto di casella. tB: il lucido, se la casella e' un dettaglio, quanto scivola la riga, il nero */
  function pennello(cv) {
    var g = null; try { g = cv.getContext('webgl2', { alpha: true, antialias: false, depth: false, premultipliedAlpha: true }); } catch (e) { /* niente */ } if (!g) return null;
    var VS = '#version 300 es\nvoid main(){ gl_Position = vec4(gl_VertexID == 1 ? 3. : -1., gl_VertexID == 2 ? 3. : -1., 0., 1.); }';
    var FS = '#version 300 es\nprecision highp float; precision highp int; uniform sampler2D uA, uB, uH, uV, uAt; uniform vec4 uM; uniform vec2 uN; uniform vec3 uF; uniform float uT; out vec4 o;' +
      'void main(){ vec2 p = vec2(gl_FragCoord.x, uM.y - gl_FragCoord.y) / uM.z, q = p / uM.w; ivec2 c = ivec2(floor(q)); vec2 f = fract(q), u = q / uN;' +
      ' vec4 L = texture(uA, u), S = texture(uB, u); int dx = int(texelFetch(uB, c * 2, 0).b * 255. + .5) - 128; ivec2 s = ivec2(c.x - dx, c.y); float a = 0.;' +
      ' if (s.x >= 0 && s.x < int(uN.x)) { bool fi = texelFetch(uB, s * 2, 0).g > .5; ivec2 k = fi ? ivec2(floor(f * 2.)) : ivec2(0); vec2 l = fi ? fract(f * 2.) : f; ivec2 w = s * 2 + k; float fo = texelFetch(uA, w, 0).a * (fi ? 1. : 1.1);' +
      '  if (fo > .03) { vec4 v = texelFetch(uV, s, 0); float n = mod(floor(texelFetch(uH, w, 0).r * 255. + .5) + floor(uT * v.r * 2.55 + v.g * 7.), ' + NG + '.); a = textureLod(uAt, vec2((n + clamp(l.x, .02, .98)) / ' + NG + '., l.y), fi ? 1. : 0.).a * min(1., fo); } }' +
      ' vec3 K = texelFetch(uA, ivec2(floor(q * 2.)), 0).rgb; float so = S.r, ne = uF.x > .5 ? 1. - (1. - S.a) * (1. - S.a) : uF.z;' +
      // sotto il lucido, sopra i simboli, poi l'alone. La copertura (A) dice quanto si nasconde quello che c'e' dietro
      ' vec3 r = mix(vec3(0.), L.rgb, so); float A = mix(ne, 1., so); r = mix(r, K, a); A = mix(A, 1., a); r += L.rgb * L.a * .17; if (uF.x < .5) A = max(A, L.a * .55); o = vec4(min(r, vec3(1.)), min(1., A)) * uF.y; }';
    var p = g.createProgram(); [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]].forEach(function (a) { var s = g.createShader(a[0]); g.shaderSource(s, a[1]); g.compileShader(s); g.attachShader(p, s); }); g.linkProgram(p);
    if (!g.getProgramParameter(p, g.LINK_STATUS)) { if (!g.isContextLost()) console.warn('bocca', g.getAttachedShaders(p).map(function (s) { return g.getShaderInfoLog(s); }).join(' ')); return null; }
    var U = {}, T = {}, co, ri, cs, A, Bb, morto = false; ['uA', 'uB', 'uH', 'uV', 'uAt', 'uM', 'uN', 'uF', 'uT'].forEach(function (n) { U[n] = g.getUniformLocation(p, n); });
    function trama(n, i, filtro) { if (!T[n]) T[n] = g.createTexture(); g.activeTexture(g.TEXTURE0 + i); g.bindTexture(g.TEXTURE_2D, T[n]); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, filtro); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, filtro === g.NEAREST ? filtro : g.LINEAR); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE); }
    function carica(w, h, d) { g.pixelStorei(g.UNPACK_ALIGNMENT, 1); g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); g.texImage2D(g.TEXTURE_2D, 0, d.length === w * h ? g.R8 : g.RGBA, w, h, 0, d.length === w * h ? g.RED : g.RGBA, g.UNSIGNED_BYTE, d); }
    cv.addEventListener('webglcontextlost', function () { morto = true; });
    return {
      misura: function (c, r, k, at) { co = c; ri = r; cs = k; A = new Uint8Array(c * r * 16); Bb = new Uint8Array(c * r * 16); trama('at', 4, g.LINEAR_MIPMAP_LINEAR); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, at); g.generateMipmap(g.TEXTURE_2D); },
      caso: function (h1, h2, h3) {   // h1 sono quattro per casella: vanno rimessi in fila, riga per riga
        var H = new Uint8Array(co * ri * 4), V = new Uint8Array(co * ri * 4), i, s;
        for (i = 0; i < co * ri; i++) { var x = (i % co) * 2, y = ((i / co) | 0) * 2; for (s = 0; s < 4; s++) H[(y + (s >> 1)) * co * 2 + x + (s & 1)] = h1[i * 4 + s]; V[i * 4] = h2[i] * 100; V[i * 4 + 1] = h3[i] * 255; }
        trama('h', 2, g.NEAREST); carica(co * 2, ri * 2, H); trama('v', 3, g.NEAREST); carica(co, ri, V);
      },
      disegna: function (dat, sdat, ndat, alfa, fin, bande, t, sosp, forza, nero) {
        if (morto) return; var r, q, i = 0, W2 = co * 2, b, s;
        for (r = 0; r < ri; r++) {
          var dx = 128; for (b = 0; b < bande.length; b++) if (r >= bande[b].y0 && r < bande[b].y1) dx = 128 + bande[b].dx;
          for (q = 0; q < co; q++, i++) for (s = 0; s < 4; s++) {
            var j = ((r * 2 + (s >> 1)) * W2 + q * 2 + (s & 1)) * 4, f = alfa[fin[i] ? i * 4 + s : i * 4];
            A[j] = dat[j]; A[j + 1] = dat[j + 1]; A[j + 2] = dat[j + 2]; A[j + 3] = f > 1 ? 255 : f * 255; Bb[j] = sdat[j + 3]; Bb[j + 1] = fin[i] ? 255 : 0; Bb[j + 2] = dx; Bb[j + 3] = ndat[j + 3];
          }
        }
        g.viewport(0, 0, cv.width, cv.height); g.useProgram(p); trama('a', 0, g.LINEAR); carica(W2, ri * 2, A); trama('b', 1, g.LINEAR); carica(W2, ri * 2, Bb); g.activeTexture(g.TEXTURE2); g.bindTexture(g.TEXTURE_2D, T.h); g.activeTexture(g.TEXTURE3); g.bindTexture(g.TEXTURE_2D, T.v); g.activeTexture(g.TEXTURE4); g.bindTexture(g.TEXTURE_2D, T.at);
        ['uA', 'uB', 'uH', 'uV', 'uAt'].forEach(function (n, k) { g.uniform1i(U[n], k); }); g.uniform4f(U.uM, cv.width, cv.height, cv.height / (cv.__h || cv.height), cs); g.uniform2f(U.uN, co, ri); g.uniform3f(U.uF, sosp ? 1 : 0, forza, nero); g.uniform1f(U.uT, t % 5000); g.drawArrays(g.TRIANGLES, 0, 3);
      },
      via: function () { morto = true; var e = g.getExtension('WEBGL_lose_context'); if (e) e.loseContext(); }
    };
  }

  function monta(L, opt) {
    stile();
    var muto = false; try { muto = localStorage.getItem('liminal/suono') === '0'; } catch (e) { }
    var PIC = !!opt.piccola;   // la bocca piccola, dentro il monitor della stanza: niente login intorno
    var box = document.createElement('div'); box.className = 'bocca' + (PIC ? ' mini' : '');
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', PIC ? 'la bocca' : 'accesso');
    var sotto = innerWidth < 760 ? 'calc(120px + env(safe-area-inset-bottom,0px))' : '9vh';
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
      '<div class="ora3"><b>' + opt.ora + '</b>' + opt.data + '</div>' +
      '<div class="acc-box" style="bottom:' + sotto + '"><div class="chi2"><em style="background-image:url(' + opt.base + 'liminal/artista.jpg)"></em><span class="nome">EB</span></div>' +
        '<button type="button" class="acc">Accedi</button><div class="kaoss lm-tel">KAOSS: 98.4% // ENCRYPTED</div></div>' +
      '<div class="tasti"><button type="button" class="t-suono"></button><button type="button" class="t-spegni" aria-label="riavvia il computer" title="riavvia"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"><path d="M12 3v9M7 6.4a8 8 0 1 0 10 0"/></svg></button></div>' +
      '</div>';
    if (PIC) box.innerHTML = '<canvas class="b" aria-hidden="true"></canvas>';
    L.appendChild(box);
    var cv = box.querySelector('canvas.b'), GP = pennello(cv), c = GP ? null : cv.getContext('2d', { alpha: PIC });   // l'occhio piccolo ha il fondo trasparente: sta sospeso
    var acc = box.querySelector('.acc'), nomeB = box.querySelector('.nome'), ora2 = box.querySelector('.ora3 b'), orologio = box.querySelector('.orologio');
    var mini = [];   // i grafici delle finestre: tolti, solo la bocca

    /* [ AUDIO: ON ] spegne e riaccende la musica di sottofondo (come il tasto «suono» dell'inferno) */
    function scriviAudio() {
      Array.prototype.forEach.call(box.querySelectorAll('.audio'), function (b) {
        b.innerHTML = '[ AUDIO: <b class="' + (muto ? 'r' : 'v') + '">' + (muto ? 'OFF' : 'ON') + '</b> ' + (muto ? '🔇' : '🔊') + ' ]';
        if (b.classList.contains('tel')) { b.style.color = muto ? '#ff3b2b' : '#8dff8a'; b.style.borderColor = b.style.color; }
      });
    }
    scriviAudio();
    /* i due tasti in basso a destra: il suono, e il riavvio (rifa' tutta l'accensione) */
    var tS = box.querySelector('.t-suono'), tR = box.querySelector('.t-spegni');
    function scriviSuono() { if (tS) { tS.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z"/>' + (muto ? '<path d="M16 9.5l5 5M21 9.5l-5 5"/>' : '<path d="M15.5 9a4.4 4.4 0 0 1 0 6M18.2 6.4a8.2 8.2 0 0 1 0 11.2"/>') + '</svg>'; tS.setAttribute('aria-label', tS.title = muto ? 'accendi il suono' : 'spegni il suono'); } }
    scriviSuono();
    if (tS) tS.addEventListener('click', function (e) { e.stopPropagation(); muto = !muto; scriviAudio(); scriviSuono(); try { localStorage.setItem('liminal/suono', muto ? '0' : '1'); } catch (er) { } if (window.Sottofondo) window.Sottofondo.muto(muto); });
    if (tR) tR.addEventListener('click', function (e) { e.stopPropagation(); location.href = location.pathname + '?riavvio'; });
    Array.prototype.forEach.call(box.querySelectorAll('.audio'), function (b) {
      b.addEventListener('click', function (e) {
        e.stopPropagation(); muto = !muto; scriviAudio();
        try { localStorage.setItem('liminal/suono', muto ? '0' : '1'); } catch (er) { }
        if (window.Sottofondo) window.Sottofondo.muto(muto);
      });
    });

    // l'orologio, e ogni tanto un'altra ora
    function batti() {
      if (!box.isConnected || !orologio || !ora2) return;
      var d = new Date(), p2 = function (n) { return ('0' + n).slice(-2); };
      orologio.textContent = d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + ':' + p2(d.getMinutes()) + ':' + p2(d.getSeconds());
      if (Math.random() < 0.12) { ora2.textContent = '03:33'; nomeB.textContent = 'EB?'; setTimeout(function () { ora2.textContent = opt.ora; nomeB.textContent = 'EB'; }, 240); }
    }
    batti(); var tOra = setInterval(batti, 1000);

    // IL BUG: la bocca dietro il login e' nascosta; ogni tanto si vede per un lampo, a volte due
    var tBug = 0;
    function bug() {
      if (PIC || !box.isConnected || box.classList.contains('aperta') || calmo) return;
      var lampi = Math.random() < 0.45 ? 2 : 1;
      (function lampo(n) {
        box.style.setProperty('--bx', ((Math.random() - 0.5) * 14).toFixed(1) + 'px');
        box.classList.add('bug');
        setTimeout(function () {
          box.classList.remove('bug');
          if (n > 1) setTimeout(function () { lampo(n - 1); }, 70 + Math.random() * 90);
        }, 130 + Math.random() * 200);
      })(lampi);
      tBug = setTimeout(bug, 5000 + Math.random() * 7000);   // ogni tanto, non di continuo
    }
    if (!PIC) tBug = setTimeout(bug, 3500 + Math.random() * 2500);

    var S = { v: 1, o: 0.5, k: 1.3, g: 0, e: 0, pr: 1, ey: 0, Z: 1, zx: 0, zy: 0, sc: 1, sc0: 1, dx: 0, dy: 0, gx: 0, gy: 0 };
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
    /* L'OCCHIO PICCOLO SEGUE IL CURSORE (e il dito): l'iride va verso di te, ovunque sia il puntatore
       nella pagina. Fermo da un po' (o sul telefono, senza cursore), si guarda intorno da solo */
    var guardo = { x: 0, y: 0, t: -1e9 }, giro = { x: 0, y: 0, t: 0 };
    function mira2(px, py) {
      var r = box.getBoundingClientRect(); if (!r.width) return;
      var sc = r.width / (W || r.width);   // con l'inferno lo schermo e' rimpicciolito
      var ex = r.left + (cx + 0.04 * 0.9 * A) * sc, ey = r.top + (cy - 0.03 * 0.9 * A) * sc;   // la pupilla, a riposo, nella pagina
      var dx = px - ex, dy = py - ey, d = Math.hypot(dx, dy) || 1, k = Math.min(1, d / Math.max(140, A * 1.4 * sc));
      guardo.x = dx / d * k * 0.36; guardo.y = dy / d * k * 0.17; guardo.t = performance.now();
    }
    function motoOcchio(e) { if (!aperta) mira2(e.clientX, e.clientY); }
    function ditoOcchio(e) { if (!aperta && e.touches && e.touches[0]) mira2(e.touches[0].clientX, e.touches[0].clientY); }
    if (PIC) {
      addEventListener('pointermove', motoOcchio, { passive: true });
      addEventListener('pointerdown', motoOcchio, { passive: true });
      addEventListener('touchmove', ditoOcchio, { passive: true });
    }
    function sguardo(now) {
      var tx, ty;
      if (now - guardo.t < 4000) { tx = guardo.x; ty = guardo.y; }
      else {   // nessuno lo guida: occhiate qua e la', a scatti
        if (now > giro.t) { giro.x = (Math.random() - 0.5) * 0.6; giro.y = (Math.random() - 0.5) * 0.24; giro.t = now + 900 + Math.random() * 2600; }
        tx = giro.x; ty = giro.y;
      }
      var v = now - guardo.t < 4000 ? 0.32 : 0.22;
      S.gx += (tx - S.gx) * v; S.gy += (ty - S.gy) * v;
    }

    if (!PIC) {   // anche quasi invisibile, la bocca segue il cursore e il dito (piu' giu' = piu' aperta)
      box.addEventListener('pointermove', moto);
      box.addEventListener('pointerdown', moto);
      box.addEventListener('touchmove', function (e) { if (!aperta && e.touches[0]) segui(e.touches[0].clientX, e.touches[0].clientY); }, { passive: true });
    }

    /* ---- la griglia: caselle grandi per la faccia, e ogni casella di dettaglio divisa in quattro ---- */
    var W, H, dpr, cs, gs, gh, cols, rows, N, atl, atlP, h1, h2, h3, cx, cy, A, col, cctx, img, dat, gl, gctx, alfa, pioggia, sot, sctx, simg, sdat, fin4, alone, actx, nero, nctx, nimg, ndat;
    function misura() {
      W = PIC ? box.clientWidth : innerWidth; H = PIC ? box.clientHeight : innerHeight;
      if (!W || !H) { W = W || 1; H = H || 1; }
      dpr = (window.Peso ? Peso.densita(W, H, 2, PIC ? .5 : .8) : Math.min(window.devicePixelRatio || 1, 2));   // il tetto dei pixel: quanto regge il computer (peso.js)
      cs = PIC ? Math.max(5, Math.round(W / 104)) : (W < 760 ? 11 : Math.max(13, Math.round(W / 150)));   // lo schermo grande: stessa trama, simboli piu' grandi
      gs = Math.max(12, Math.round(cs * dpr / 2) * 2); gh = gs / 2;
      cols = Math.ceil(W / cs) + 1; rows = Math.ceil(H / cs) + 1; N = cols * rows;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); cv.__h = H;
      if (GP) GP.misura(cols, rows, cs, atlante(Math.min(64, gs)), Math.min(64, gs));
      else { atl = atlante(gs); atlP = atlante(gh); }
      col = document.createElement('canvas'); col.width = cols * 2; col.height = rows * 2; cctx = col.getContext('2d');
      img = cctx.createImageData(cols * 2, rows * 2); dat = img.data;
      sot = document.createElement('canvas'); sot.width = cols * 2; sot.height = rows * 2; sctx = sot.getContext('2d');
      simg = sctx.createImageData(cols * 2, rows * 2); sdat = simg.data;
      nero = document.createElement('canvas'); nero.width = cols * 2; nero.height = rows * 2; nctx = nero.getContext('2d');   // l'occhio sospeso: il nero pieno sotto di lui
      nimg = nctx.createImageData(cols * 2, rows * 2); ndat = nimg.data;
      if (!GP) {
      gl = document.createElement('canvas'); gl.width = cols * gs; gl.height = rows * gs; gctx = gl.getContext('2d');
      alone = document.createElement('canvas'); alone.width = Math.ceil(gl.width / 6); alone.height = Math.ceil(gl.height / 6); actx = alone.getContext('2d');
      }
      alfa = new Float32Array(N * 4); fin4 = new Uint8Array(N);
      h1 = new Uint8Array(N * 4); h2 = new Float32Array(N); h3 = new Float32Array(N);
      for (var i = 0; i < N; i++) { h2[i] = 0.3 + Math.random() * 2.2; h3[i] = Math.random(); }
      for (var i2 = 0; i2 < N * 4; i2++) h1[i2] = (Math.random() * NG) | 0;
      if (GP) GP.caso(h1, h2, h3);
      pioggia = new Float32Array(cols * 3);
      for (var k = 0; k < cols; k++) { pioggia[k * 3] = 4 + Math.random() * 14; pioggia[k * 3 + 1] = Math.random() * 80; pioggia[k * 3 + 2] = Math.random(); }
      cx = W / 2;
      var tel = W < 760;
      // l'occhio piccolo sta tutto nel suo riquadro, ciglia comprese (senza schermo, un taglio dritto si vedrebbe)
      A = PIC ? Math.min(W * 0.52, H * 0.6) : (tel ? Math.min(W * 0.44, H * 0.26) : Math.min(W * 0.36, H * 0.37));
      cy = H * (PIC ? 0.56 : 0.47);
      S.sc0 = 1;
      if (!aperta) S.sc = 1;
      segui(W / 2, H * 0.55);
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

    function scrivi(j, R, G, B, sotto) {
      dat[j] = R > 1 ? 255 : R * 255; dat[j + 1] = G > 1 ? 255 : G * 255; dat[j + 2] = B > 1 ? 255 : B * 255; dat[j + 3] = 255;
      sdat[j] = dat[j]; sdat[j + 1] = dat[j + 1]; sdat[j + 2] = dat[j + 2]; sdat[j + 3] = sotto;
      ndat[j + 3] = sotto ? 255 : 0;
    }

    /* niente verde nella bocca: solo rosso, osso, nero. Resta verde l'iride che sale dalla gola */
    function senzaVerde(x, y) {
      if (S.g > 0.01) { var ex = x / (0.64 * S.g), ey = (y - S.ey) / (0.40 * S.g); if (ex * ex + ey * ey < 1) return; }
      var m = P[0] * 0.35 + P[1] * 0.5 + P[2] * 0.15; P[0] = m * 1.04; P[1] = m * 0.97; P[2] = m * 0.9;
    }
    var bande = [], forza = 0, buioG = 0;
    var vivo = true, t0 = performance.now(), ultimo = 0, ultimoMini = 0;
    var ferma = false;
    function disegna(now) {
      if (!vivo) return;
      requestAnimationFrame(disegna);
      if (PIC) {   // nel monitor: si disegna solo se si vede, e alla misura che ha
        if (ferma) return;
        var cw = box.clientWidth, ch = box.clientHeight;
        if (!cw || !ch) return;
        var rb = box.getBoundingClientRect();
        if (!aperta && (rb.bottom < 0 || rb.top > innerHeight)) return;   // scrollato via (giu' nella storia): non si disegna
        if (Math.abs(cw - W) > 1 || Math.abs(ch - H) > 1) misura();
      }
      if (document.hidden || now - ultimo < (aperta ? 15 : window.Peso && Peso.leggero ? 46 : PIC ? 30 : 38)) return;
      ultimo = now;
      var t = (now - t0) / 1000;
      if (PIC && !aperta) {   // l'occhio a riposo: guarda, ogni tanto sbatte, la pupilla respira
        // niente battito: ogni tanto l'occhio sprofonda nel nero e ne riesce (all'inizio, esce dal buio)
        var bt = (t + 9) % 12; S.e = 1; S.v = t < 1.6 ? liscio(0, 1.6, t) : (bt < 1.3 ? 1 - liscio(0, 1.3, bt) : bt < 2.1 ? 0 : bt < 3.9 ? liscio(2.1, 3.9, bt) : 1);
        S.pr = 1 + 0.12 * Math.sin(t * 0.9);
        S.g = 1; S.Z = 1; S.zx = cx; S.zy = cy;
        sguardo(now);
      } else if (!aperta) {
        var fermo = now - ultimoMovimento > 2500;
        var vo = fermo ? 0.72 + 0.1 * Math.sin(t * 1.1) : mira.o, vk = fermo ? 1.3 + 0.08 * Math.sin(t * 0.6) : mira.k;
        S.o += (vo - S.o) * 0.12; S.k += (vk - S.k) * 0.12;
        S.dx += ((fermo ? 0.04 * Math.sin(t * 0.4) : mira.dx) - S.dx) * 0.08; S.dy += ((fermo ? 0 : mira.dy) - S.dy) * 0.08;
      } else passo(now);
      if (!PIC && !aperta && !box.classList.contains('bug')) return;   // nascosta: non si dipinge (e il telefono riposa)
      if (now - ultimoMini > 60 && !aperta) { ultimoMini = now; disegnaMini(t); }

      if (!calmo && Math.random() < (aperta ? 0.1 : 0.06)) {
        var y0 = (Math.random() * rows) | 0;
        bande.push({ y0: y0, y1: y0 + 1 + ((Math.random() * (aperta ? 7 : 3)) | 0), dx: ((Math.random() - 0.5) * (aperta ? 20 : 9)) | 0, fino: t + 0.05 + Math.random() * 0.14, c: Math.random() < 0.5 });
      }
      for (var b = bande.length - 1; b >= 0; b--) if (bande[b].fino < t) bande.splice(b, 1);

      // 1 · la pittura. Ogni casella chiede il colore; se e' un dettaglio, lo chiede quattro volte
      var Z = S.Z, zx = S.zx, zy = S.zy, AA = A * S.sc, i = 0, ocx = cx + S.dx * AA, ocy = cy + S.dy * AA, W2 = cols * 2;
      GX = PIC ? S.gx : 0; GY = PIC ? S.gy : 0; SOSPESO = PIC; NUDO = PIC; VIS = S.v;
      var q4 = cs / 4;
      for (var r = 0; r < rows; r++) {
        var cb = -1;
        for (var bi = 0; bi < bande.length; bi++) { var B = bande[bi]; if (r >= B.y0 && r < B.y1) cb = B.c ? 1 : 0; }
        var sy = r * cs + cs / 2;
        for (var q = 0; q < cols; q++, i++) {
          var sx = q * cs + cs / 2, hh = h3[i];
          var yy = (zy + (sy - zy) / Z - ocy) / AA, xx = (zx + (sx - zx) / Z - ocx) / AA;
          if (PIC) { PELLE = false; FINE = false; NERO_A = 0; if (!occhio(xx / 0.9, yy / 0.9, S.e, S.pr, hh)) metti(0, 0, 0, 0); }   // nel monitor: solo l'occhio
          else { bocca(xx - S.dx * yy * 0.3, yy, S, hh); if (P[1] > P[0]) senzaVerde(xx, yy); }
          var j0 = ((r * 2) * W2 + q * 2) * 4;
          if (FINE && !PIC) {
            fin4[i] = 1;
            for (var sub = 0; sub < 4; sub++) {
              var ox = (sub & 1) ? q4 : -q4, oy = (sub & 2) ? q4 : -q4;
              var y2 = (zy + (sy + oy - zy) / Z - ocy) / AA, x2 = (zx + (sx + ox - zx) / Z - ocx) / AA;
              bocca(x2 - S.dx * y2 * 0.3, y2, S, (hh + sub * 0.37) % 1); if (P[1] > P[0]) senzaVerde(x2, y2);
              var R = P[0], G = P[1], Bb = P[2];
              if (cb >= 0) { if (!aperta) { if (cb) { R = R * 0.5 + 0.5; G *= 0.3; Bb *= 0.3; } else { R = R * 0.5 + 0.5; G = G * 0.5 + 0.48; Bb = Bb * 0.5 + 0.45; } } else if (cb) { R *= 0.3; G = G * 0.6 + 0.3; Bb = 0.95; } else { R = 1; G *= 0.4; Bb *= 0.3; } }   // appeso: le bande del guasto verdi o bianche, come la storia
              scrivi(j0 + ((sub & 2) ? W2 * 4 : 0) + ((sub & 1) ? 4 : 0), R, G, Bb, PELLE || P[3] <= 0.02 ? 0 : 85);
              alfa[i * 4 + sub] = P[3];
            }
            continue;
          }
          fin4[i] = 0;
          var Rr = P[0], Gg = P[1], Bc = P[2], f = P[3], corpo = !PELLE && f > 0.02;
          if (f <= 0.02 && Z < 1.5 && !(PIC && !aperta)) {   // l'occhio sospeso: intorno niente pioggia, solo buio
            var pv = pioggia[q * 3], fase = (t * pv + pioggia[q * 3 + 1]) % (rows + 40), dist = fase - r;
            if (dist > 0 && dist < 22) {
              var kk = (1 - dist / 22) * 0.55;
              if (pioggia[q * 3 + 2] < 0.2) { Rr = 0.9; Gg = 0.16; Bc = 0.12; } else { Rr = 0.62; Gg = 0.58; Bc = 0.54; }
              f = dist < 1 ? 0.9 : kk * 0.6;
            } else if (hh < 0.05) { Rr = 0.6; Gg = 0.58; Bc = 0.55; f = 0.12; }
          }
          if (cb >= 0 && f > 0) { if (!aperta) { if (cb) { Rr = Rr * 0.5 + 0.5; Gg *= 0.3; Bc *= 0.3; } else { Rr = Rr * 0.5 + 0.5; Gg = Gg * 0.5 + 0.48; Bc = Bc * 0.5 + 0.45; } } else if (cb) { Rr *= 0.3; Gg = Gg * 0.6 + 0.3; Bc = 0.95; } else { Rr = 1; Gg *= 0.4; Bc *= 0.3; } }
          var so2 = corpo ? 60 : 0;
          scrivi(j0, Rr, Gg, Bc, so2); scrivi(j0 + 4, Rr, Gg, Bc, so2); scrivi(j0 + W2 * 4, Rr, Gg, Bc, so2); scrivi(j0 + W2 * 4 + 4, Rr, Gg, Bc, so2);
          if (PIC) { var na = NERO_A * 255; ndat[j0 + 3] = ndat[j0 + 7] = ndat[j0 + W2 * 4 + 3] = ndat[j0 + W2 * 4 + 7] = na; }   // la mandorla: nera piena, sfumata ai bordi
          alfa[i * 4] = f;
        }
      }
      var sosp = SOSPESO && !aperta; SOSPESO = false; NUDO = false;
      if (GP) {   // la scheda video fa tutto il resto: i simboli, il colore, il lucido, l'alone
        forza += ((aperta ? 1 : box.classList.contains('bug') ? 1 : 0.62) - forza) * (aperta ? 0.16 : 0.5); buioG += ((aperta ? 1 : 0) - buioG) * 0.14;
        GP.disegna(dat, sdat, ndat, alfa, fin4, bande, t, sosp, PIC ? 1 : forza, PIC ? 0 : buioG); return;
      }
      cctx.putImageData(img, 0, 0); sctx.putImageData(simg, 0, 0);
      if (sosp) nctx.putImageData(nimg, 0, 0);

      // 2 · i simboli bianchi (grandi o quattro piccoli), poi colorati col colore della loro casella
      gctx.globalCompositeOperation = 'source-over'; gctx.globalAlpha = 1;
      gctx.clearRect(0, 0, gl.width, gl.height);
      i = 0;
      for (var r2 = 0; r2 < rows; r2++) {
        var dxr = 0;
        for (var bj = 0; bj < bande.length; bj++) { var B2 = bande[bj]; if (r2 >= B2.y0 && r2 < B2.y1) dxr = B2.dx; }
        for (var q2 = 0; q2 < cols; q2++, i++) {
          var px0 = (q2 + dxr) * gs, py0 = r2 * gs, cam = (t * h2[i] + h3[i] * 7) | 0;
          if (fin4[i]) {
            for (var s2 = 0; s2 < 4; s2++) {
              var a4 = alfa[i * 4 + s2]; if (a4 <= 0.03) continue;
              gctx.globalAlpha = a4 > 1 ? 1 : a4;
              gctx.drawImage(atlP, ((h1[i * 4 + s2] + cam) % NG) * gh, 0, gh, gh, px0 + ((s2 & 1) ? gh : 0), py0 + ((s2 & 2) ? gh : 0), gh, gh);
            }
            continue;
          }
          var a = alfa[i * 4]; if (a <= 0.03) continue;
          a *= 1.1; gctx.globalAlpha = a > 1 ? 1 : a;
          gctx.drawImage(atl, ((h1[i * 4] + cam) % NG) * gs, 0, gs, gs, px0, py0, gs, gs);
        }
      }
      gctx.globalAlpha = 1; gctx.globalCompositeOperation = 'source-in'; gctx.imageSmoothingEnabled = false;
      gctx.drawImage(col, 0, 0, gl.width, gl.height);
      gctx.globalCompositeOperation = 'source-over';

      // 3 · sotto il lucido, poi i simboli, poi un alone che li fa brillare
      c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
      var sc = cv.width / W, ww = cols * cs * sc, hh2 = rows * cs * sc;
      c.imageSmoothingEnabled = true;
      if (sosp) { c.clearRect(0, 0, cv.width, cv.height); c.drawImage(nero, 0, 0, ww, hh2); c.drawImage(nero, 0, 0, ww, hh2); }   // intorno niente: solo l'occhio, pieno di nero
      else { c.fillStyle = '#000'; c.fillRect(0, 0, cv.width, cv.height); }
      c.drawImage(sot, 0, 0, ww, hh2);
      c.drawImage(gl, 0, 0, ww, hh2);
      actx.clearRect(0, 0, alone.width, alone.height); actx.imageSmoothingEnabled = true;
      actx.drawImage(gl, 0, 0, alone.width, alone.height);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.4;
      c.drawImage(alone, 0, 0, ww, hh2);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    requestAnimationFrame(disegna);

    /* ---- l'apertura ---- */
    var v0 = 0, tA = 0, cb = null, rivelato = null, finito = false, o0 = 0.5, k0 = 1.3, dx0 = 0, dy0 = 0;
    function passo(now) {
      var t = (now - tA) / 1000;
      // la testa torna al centro; il sorriso si allarga, la bocca si spalanca a scatti
      S.dx = lerp(dx0, 0, liscio(0, 0.6, t)); S.dy = lerp(dy0, 0, liscio(0, 0.6, t));
      S.k = lerp(k0, 1.4, liscio(0, 0.5, t));
      S.o = lerp(o0, 1, liscio(0.2, 1.2, t)) + (t > 0.2 && t < 1.3 && Math.random() < 0.25 ? (Math.random() - 0.5) * 0.06 : 0);
      if (S.o > 1) S.o = 1;
      var oo = Math.min(1, S.o);
      if (PIC) {
        // nel monitor: la pupilla si allarga, la camera ci entra, dentro c'e' lo spot
        S.e = 1; S.v = Math.max(v0, liscio(0.05, 0.85, t)); S.pr = 1 + 1.3 * liscio(0.6, 1.4, t);   // al tocco l'occhio esce dal nero, poi la pupilla si apre
        var Ae = 0.9 * A;
        S.zx = cx + (0.04 + S.gx) * Ae; S.zy = cy + (-0.03 + S.gy) * Ae;   // si entra nella pupilla dov'e' adesso
        var Rp2 = 0.3 * S.pr * 0.47 * Ae, zz2 = liscio(0.85, 2.1, t);
        S.Z = Math.exp(Math.log(Math.hypot(W, H) / Math.max(2, Rp2) * 1.15) * zz2 * zz2);
        if (t > 1.0 && !rivelato && cb && cb.iride) rivelato = cb.iride() || 'niente';
        if (rivelato && rivelato !== 'niente') { var cl2 = 'circle(' + Math.max(0, Rp2 * S.Z * 0.97).toFixed(1) + 'px at ' + S.zx.toFixed(1) + 'px ' + S.zy.toFixed(1) + 'px)'; rivelato.style.clipPath = cl2; rivelato.style.webkitClipPath = cl2; }
        if (t > 2.2 && !finito) { finito = true; if (rivelato && rivelato !== 'niente') { rivelato.style.clipPath = ''; rivelato.style.webkitClipPath = ''; } smonta(); if (cb && cb.fine) cb.fine(true); }
        return;
      }
      if (!cb || !cb.iride) {
        // IL TUFFO: niente occhio; la camera entra nel buio della gola, e di la' c'e' la stanza
        S.ey = 0.02 + (-(0.13 + 0.44 * oo) + (0.12 + 0.52 * oo)) / 2 + 0.05 * oo;
        var ocx0 = cx + S.dx * A * S.sc, ocy0 = cy + S.dy * A * S.sc;
        S.zx = ocx0; S.zy = ocy0 + S.ey * A * S.sc;
        var zt = liscio(1.25, 2.55, t);
        S.Z = Math.exp(Math.log(18) * zt * zt);
        if (t > 2.6 && !finito) { finito = true; smonta(); if (cb && cb.fine) cb.fine(false); }
        return;
      }
      // dalla gola sale l'occhio, e si apre (con un battito storto)
      S.g = liscio(1.0, 1.9, t);
      S.ey = 0.02 + (-(0.13 + 0.44 * oo) + (0.12 + 0.52 * oo)) / 2 + 0.05 * oo;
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
      o0 = S.o; k0 = S.k; dx0 = S.dx; dy0 = S.dy; v0 = 0; S.v = 0;
      if (!PIC && !box.classList.contains('bug')) forza = 0;   // era nascosta: affiora dal buio mentre si spalanca
      aperta = true; tA = performance.now();
      clearTimeout(tBug); box.classList.remove('bug');
      box.classList.add('aperta');
    }
    function smonta() {
      vivo = false; if (GP) GP.via(); clearInterval(tOra); clearTimeout(tBug); removeEventListener('resize', ridim);
      removeEventListener('pointermove', motoOcchio); removeEventListener('pointerdown', motoOcchio); removeEventListener('touchmove', ditoOcchio);
      box.remove();
    }
    /* il dotto lacrimale (l'angolo interno, a sinistra, sulla palpebra di sotto), in pixel del contenitore:
       di li' esce l'inchiostro (liminal/avvio.js) */
    function lacrima() { return { x: cx - 0.86 * 0.9 * A, y: cy + 0.1 * 0.9 * A, A: A, chiuso: S.e < 0.5 }; }
    /* il bordo di sotto dell'iride, dove la palpebra la taglia, in pixel del contenitore. u va da -1 a 1
       da un lato all'altro dell'iride; segue lo sguardo. Di li' cola il codice (liminal/avvio.js) */
    function iride(u) {
      var k = 0.9 * A * S.sc, ox = 0.04 + S.gx, oy = -0.03 + S.gy, Ri = 0.47;
      var xe = ox + u * Ri * 0.9, dx = xe - ox;
      var yi = oy + Math.sqrt(Math.max(0, Ri * Ri - dx * dx));            // il bordo dell'iride
      var q = Math.max(0, 1 - xe * xe), giu = 0.44 * Math.pow(q, 1.05) * Math.max(0.05, S.e) + 0.03 * xe;   // la palpebra di sotto
      var ye = Math.min(yi, giu) - 0.012;
      return { x: cx + S.dx * A * S.sc + xe * k, y: cy + S.dy * A * S.sc + ye * k, A: A, chiuso: S.e < 0.5 };
    }
    /* il tocco e' sull'occhio? (x, y in pixel del contenitore). Solo la mandorla, con un poco di margine
       per il dito: il buio intorno non fa partire niente */
    function tocca(px, py) {
      var k = 0.9 * A * S.sc, x = (px - cx - S.dx * A * S.sc) / k, y = (py - cy - S.dy * A * S.sc) / k;
      var m = 0.1, ax = Math.abs(x);
      if (ax > 1 + m) return false;
      var q = Math.max(0, 1 - Math.min(1, ax) * Math.min(1, ax)), ap = Math.max(0.7, S.e);
      var su = -0.56 * Math.pow(q, 0.85) * ap - 0.04 * x, giu = 0.44 * Math.pow(q, 1.05) * ap + 0.03 * x;
      return y > su - m && y < giu + m;
    }
    return { apri: apri, smonta: smonta, el: box, accedi: acc, lacrima: lacrima, iride: iride, tocca: tocca,
      // dove sta l'occhio, in pixel del contenitore: il centro, mezza larghezza, la casella; e adesso dove guarda e quanto e' uscito dal nero
      misure: function () { return { cx: cx, cy: cy, k: 0.9 * A, cs: cs, fx: ((0.5 - cx / cs) % 1 + 1) % 1, fy: ((0.5 - cy / cs) % 1 + 1) % 1, gx: S.gx, gy: S.gy, v: S.v }; }, guarda: function (x, y) { guardo.x = x; guardo.y = y; guardo.t = performance.now(); }, pausa: function (p) { ferma = !!p; } };
  }
  /* la bocca piccola, in un contenitore qualsiasi (il monitor della stanza) */
  function mini(el) { return monta(el, { piccola: true, base: '', ora: '', data: '' }); }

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

  /* LA PITTURA, per chi la vuole usare altrove (Radio KaOsS live: RadioKaoSs/volto.js).
     Restituisce [r, g, b, forza] e se la casella e' un dettaglio (fine) o pelle. */
  var PITT = { P: P, fine: false, pelle: false };
  var pittura = {
    bocca: function (x, y, S, hh, gx, gy) { GX = gx || 0; GY = gy || 0; bocca(x, y, S, hh); GX = 0; GY = 0; PITT.fine = FINE; PITT.pelle = PELLE; return PITT; },
    occhio: function (x, y, ap, pr, hh, gx, gy) {
      GX = gx || 0; GY = gy || 0; PELLE = false; FINE = false;
      if (!occhio(x, y, ap, pr, hh)) metti(0, 0, 0, 0);
      GX = 0; GY = 0; PITT.fine = FINE; PITT.pelle = PELLE; return PITT;
    },
    /* solo quello che c'e' dentro l'occhio, senza palpebre e senza buio ai bordi (il pozzo di liminal/corridoio.js).
       lontano: sposta l'iride via di li', e resta il bianco */
    dentro: function (x, y, hh, lontano) { GX = lontano || 0; GY = 0; NUDO = true; metti(0, 0, 0, 0); occhioDentro(x, y, Math.abs(x), 1, 1, hh, -1, 1); NUDO = false; GX = 0; return P; },
    atlante: atlante, GLIFI: GLIFI
  };

  window.LiminalBocca = { monta: monta, avvio: avvio, mini: mini, pittura: pittura };
})();
