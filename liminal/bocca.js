/* ============================================================
   liminal.exe — la bocca di codice, l'occhio, l'avvio perturbante.
   Lo usa liminal/avvio.js (va caricato prima di lui, in index.html).

   1 · L'INGRESSO. Lo schermo è pieno di simboli strani (cifre,
       katakana, greco, segni di cassa e di matematica): da lontano
       fanno una bocca che sorride, labbra rosse, denti verdi. Respira,
       si guasta a strisce (le interferenze del KaOsS). Sopra: la
       testata del programma, il registro che scrive da solo, EB e
       l'ora, e «Accedi».
   2 · IL CLICK. Il sorriso si allarga, poi la bocca spalanca le fauci
       (i denti si fanno zanne); nel buio dentro si apre un occhio. La
       camera entra nell'iride, la pupilla si allarga e dentro c'è il
       video di presentazione, che cresce fino a riempire lo schermo.
   3 · DOPO IL VIDEO. L'avvio di liminal.exe: finestre che si aprono
       da sole, codice, tracciati, un radar, la memoria in esadecimale,
       avvisi rossi; al centro «INTERFERENZA ATTIVA · ACCESSO
       CONSENTITO». Tre secondi e mezzo, poi si strappa e sotto c'è la
       scelta.

   Tutto è disegnato su un canvas, simbolo per simbolo: ogni casella
   della griglia chiede alla forma «chi sei qui?» (labbro, dente,
   gengiva, buio, bianco dell'occhio, iride, pupilla, pelle) e prende
   un colore e un simbolo che ogni tanto cambia. Lo zoom nell'occhio
   è solo un cambio di coordinate: più si entra, più l'iride è fatta
   di simboli piccoli rispetto a lei.
   ============================================================ */
(function () {
  'use strict';

  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);

  var GLIFI = '0123456789ABCDEF' +
    'ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆ' +
    'ΔΞΠΣΦΨΩλμ' +
    '∑∫∂≠≈∞√' +
    '¥§¤†¶#@%&*+=<>/\\|';
  var NG = GLIFI.length;

  /*   0 fondo verde   1 fondo grigio   2 pelle   3 labbro scuro   4 labbro   5 labbro chiaro
       6 gengiva   7 dente   8 dente chiaro   9 bordo del dente   10 buio della bocca
       11 bianco dell'occhio   12 vena   13 iride verde   14 iride ambra   15 ciano (interferenza)
       16 bianco   17 palpebra   18 rosso interferenza   19 verde acceso */
  var COLORI = ['#1f6a30', '#56605a', '#3f9a52', '#9c1510', '#e8291f', '#ff7a55',
    '#c01e14', '#7dff8c', '#eefee8', '#2fa344', '#5a0a08',
    '#f2ecdf', '#ff3b2b', '#4ee36c', '#ffb23a', '#3fd8ff',
    '#ffffff', '#3a1611', '#ff2a1a', '#b4ff9e'];
  var NC = COLORI.length;

  function liscio(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function lerp(a, b, k) { return a + (b - a) * k; }

  /* ============================================================
     LA BOCCA
     ============================================================ */
  var CSS = '' +
    '#liminal .bocca{position:absolute;inset:0;z-index:3;cursor:pointer;-webkit-tap-highlight-color:transparent}' +
    '#liminal .bocca canvas{position:absolute;inset:0;width:100%;height:100%;display:block}' +
    '#liminal .bocca .bt{position:absolute;top:calc(18px + env(safe-area-inset-top,0px));left:22px;right:22px;display:flex;justify-content:space-between;gap:16px;font:12px/1.5 Consolas,"Lucida Console",monospace;letter-spacing:.14em;color:#e6e0d6;text-transform:uppercase;text-align:left;pointer-events:none;text-shadow:0 0 6px #000}' +
    '#liminal .bocca .bt b{font-weight:400;color:#ff3b2b}' +
    '#liminal .bocca .bt span{opacity:.45;font-size:10px;text-align:right}' +
    '#liminal .bocca .reg{position:absolute;top:calc(46px + env(safe-area-inset-top,0px));left:22px;width:min(330px,70vw);font:10px/1.55 Consolas,"Lucida Console",monospace;color:#5fbf6a;text-align:left;white-space:pre-wrap;pointer-events:none;opacity:.75;text-shadow:0 0 4px #000}' +
    '#liminal .bocca .reg b{font-weight:400;color:#ff3b2b}' +
    '#liminal .bocca .chi{position:absolute;left:22px;bottom:calc(20px + env(safe-area-inset-bottom,0px));text-align:left;color:#f1ece4;pointer-events:none;font:11px Consolas,"Lucida Console",monospace;letter-spacing:.16em;text-transform:uppercase;text-shadow:0 0 8px #000}' +
    '#liminal .bocca .chi b{display:block;font:200 52px/1 "Segoe UI",system-ui,sans-serif;letter-spacing:0;text-transform:none;margin-bottom:4px}' +
    '#liminal .bocca .chi i{font-style:normal;color:#ff3b2b}' +
    '#liminal .bocca .utente2{position:absolute;right:22px;bottom:calc(20px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;gap:10px;pointer-events:none;font:11px Consolas,"Lucida Console",monospace;letter-spacing:.2em;color:#cfcac2;text-transform:uppercase;text-shadow:0 0 8px #000}' +
    '#liminal .bocca .utente2 em{width:34px;height:34px;border-radius:50%;background:#111 center/cover;filter:grayscale(1) contrast(1.4);box-shadow:0 0 0 1px rgba(255,59,43,.6);animation:lmDoppio 7s infinite}' +
    '#liminal .bocca .utente2 strong{font:300 20px "Segoe UI",system-ui,sans-serif;letter-spacing:.06em;color:#f1ece4}' +
    /* «Accedi»: una targhetta che non regge il segnale */
    '#liminal .bocca .acc{position:absolute;left:50%;transform:translate(-50%,-50%);padding:10px 38px;background:rgba(6,10,7,.82);border:1px solid #d9f7d2;color:#f1ece4;font:700 clamp(20px,3.2vw,30px)/1 Consolas,"Lucida Console",monospace;letter-spacing:.12em;text-transform:uppercase;box-shadow:0 0 0 1px #000,0 0 22px rgba(141,255,138,.35),inset 0 0 18px rgba(141,255,138,.12);text-shadow:2px 0 rgba(255,40,30,.85),-2px 0 rgba(63,216,255,.75);animation:lmAccedi 3.2s steps(1) infinite}' +
    '#liminal .bocca .acc::before,#liminal .bocca .acc::after{content:"";position:absolute;top:50%;height:60%;width:46px;margin-top:-15%;background:repeating-linear-gradient(90deg,rgba(217,247,210,.75) 0 2px,transparent 2px 5px);opacity:.55}' +
    '#liminal .bocca .acc::before{right:100%;margin-right:8px}#liminal .bocca .acc::after{left:100%;margin-left:8px}' +
    '#liminal .bocca .acc:hover,#liminal .bocca .acc:focus-visible{outline:none;border-color:#ff3b2b;box-shadow:0 0 0 1px #000,0 0 30px rgba(255,42,26,.55),inset 0 0 18px rgba(255,42,26,.2)}' +
    '@keyframes lmAccedi{0%,86%,100%{clip-path:none;transform:translate(-50%,-50%)}88%{clip-path:inset(0 0 55% 0);transform:translate(calc(-50% - 7px),-50%)}90%{clip-path:inset(45% 0 0 0);transform:translate(calc(-50% + 5px),-50%)}92%{clip-path:none;transform:translate(-50%,-50%) skewX(-8deg)}}' +
    '#liminal .bocca.aperta .bt,#liminal .bocca.aperta .reg,#liminal .bocca.aperta .chi,#liminal .bocca.aperta .utente2,#liminal .bocca.aperta .acc{animation:lmViaTesto .5s steps(4) forwards;pointer-events:none}' +
    '@keyframes lmViaTesto{0%{opacity:1}30%{opacity:.2;transform:translate(-50%,-50%) translateX(-9px)}60%{opacity:.7}100%{opacity:0}}' +
    '#liminal .bocca.aperta .bt,#liminal .bocca.aperta .reg,#liminal .bocca.aperta .chi,#liminal .bocca.aperta .utente2{animation-name:lmViaTesto2}' +
    '@keyframes lmViaTesto2{0%{opacity:1}30%{opacity:.2;transform:translateX(-9px)}60%{opacity:.7}100%{opacity:0}}' +
    '@media (max-width:600px){#liminal .bocca .bt{font-size:9.5px;letter-spacing:.05em;right:64px}#liminal .bocca .bt span{display:none}#liminal .bocca .reg{font-size:9px;width:78vw}#liminal .bocca .chi b{font-size:38px}#liminal .bocca .acc{padding:9px 26px}#liminal .bocca .acc::before,#liminal .bocca .acc::after{width:24px}#liminal .bocca .utente2 strong{font-size:16px}}' +
    /* ============ l'avvio perturbante ============ */
    '#liminal .avvio{position:fixed;inset:0;z-index:48;overflow:hidden;background:radial-gradient(ellipse at center,#121614 0,#070908 70%,#020202 100%);font:11px/1.45 Consolas,"Lucida Console",monospace;color:#7fe08a;text-align:left;transition:opacity .45s}' +
    '#liminal .avvio::after{content:"";position:absolute;inset:0;pointer-events:none;background:repeating-linear-gradient(to bottom,rgba(0,0,0,.35) 0 1px,transparent 1px 3px)}' +
    '#liminal .avvio .fin{position:absolute;background:rgba(10,13,11,.94);border:1px solid #39413b;box-shadow:0 18px 50px rgba(0,0,0,.75),0 0 0 1px #000;overflow:hidden;animation:lmFin .26s steps(3) both}' +
    '@keyframes lmFin{0%{opacity:0;transform:scale(.7,.04)}40%{opacity:1;transform:scale(1.03,.5) translateX(6px)}70%{transform:scale(.99,1.02) translateX(-3px)}100%{transform:none}}' +
    '#liminal .avvio .fin .ti{display:flex;align-items:center;gap:6px;height:20px;padding:0 6px;background:#1b201d;border-bottom:1px solid #2d342f;color:#9aa49c;font-size:9.5px;letter-spacing:.12em;white-space:nowrap;overflow:hidden}' +
    '#liminal .avvio .fin .ti i{width:7px;height:7px;border-radius:50%;background:#e04a3a;flex:none}#liminal .avvio .fin .ti i+i{background:#e0b23a}#liminal .avvio .fin .ti i+i+i{background:#46c25a}' +
    '#liminal .avvio .fin .ti s{margin-left:auto;text-decoration:none;opacity:.6;letter-spacing:.3em}' +
    '#liminal .avvio .fin .co{position:absolute;inset:20px 0 0 0;padding:6px 8px;white-space:pre;overflow:hidden}' +
    '#liminal .avvio .fin canvas{position:absolute;left:0;top:20px;width:100%;height:calc(100% - 20px)}' +
    '#liminal .avvio .fin.rossa{border-color:#ff2a1a;background:rgba(26,4,3,.95);box-shadow:0 0 0 1px #000,0 0 40px rgba(255,30,15,.35)}' +
    '#liminal .avvio .fin.rossa .ti{background:#8c130c;color:#ffd6cf;border-color:#ff2a1a}' +
    '#liminal .avvio .fin.rossa .co{color:#ffb3a8;white-space:pre-wrap;display:flex;gap:10px;align-items:flex-start}' +
    '#liminal .avvio .fin.rossa svg{width:30px;height:30px;flex:none}' +
    '#liminal .avvio .fin.centro{z-index:5;border-color:#6d756f;background:rgba(8,10,9,.97);box-shadow:0 0 0 1px #000,0 30px 90px rgba(0,0,0,.9),0 0 60px rgba(141,255,138,.08)}' +
    '#liminal .avvio .fin.centro .ti{height:30px;font-size:clamp(9px,1.4vw,13px);color:#e6e0d6;letter-spacing:.14em}' +
    '#liminal .avvio .fin.centro .co{inset:30px 0 0 0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:.25em;white-space:normal;text-align:center;color:#f1ece4;font:700 clamp(19px,4.2vw,46px)/1.1 Consolas,"Lucida Console",monospace;letter-spacing:.06em;text-shadow:3px 0 rgba(255,40,30,.6),-3px 0 rgba(63,216,255,.5)}' +
    '#liminal .avvio .fin.centro .co u{text-decoration:none;animation:lmCursore .7s steps(1) infinite;color:#ff3b2b}' +
    '#liminal .avvio .fin.centro .co .ok{color:#8dff8a}' +
    '#liminal .avvio .fin.centro .co .lampeggia{animation:lmLampeggia .5s steps(1) 3}' +
    '@keyframes lmLampeggia{50%{opacity:.15}}' +
    '#liminal .avvio .strappo{position:absolute;left:0;right:0;z-index:9;pointer-events:none;background:inherit;mix-blend-mode:difference}' +
    '#liminal .avvio.trema{animation:lmTremaAvvio .12s steps(2) infinite}' +
    '@keyframes lmTremaAvvio{0%{transform:translate(-5px,1px);filter:hue-rotate(40deg) contrast(1.3)}50%{transform:translate(6px,-2px);filter:none}}' +
    '#liminal .avvio .bianco{position:absolute;inset:0;z-index:10;background:#fff;opacity:0;pointer-events:none}' +
    '#liminal .avvio .fondo-cod{position:absolute;inset:0;padding:8px 12px;color:rgba(127,224,138,.12);font-size:10px;line-height:1.3;white-space:pre;overflow:hidden;pointer-events:none}' +
    /* il «tieni premuto per saltare» del video, rosso */
    '#liminal .pres-salta{color:#ff3b2b!important;text-shadow:0 0 10px rgba(255,30,15,.75),0 0 2px #000!important}' +
    '#liminal .pres-salta::after{color:#ff3b2b!important}' +
    '#liminal .pres-salta i{background:rgba(255,59,43,.25)!important}' +
    '#liminal .pres.iride{opacity:1!important;transition:none!important}';

  function stile() {
    if (document.getElementById('lm-bocca-css')) return;
    var st = document.createElement('style'); st.id = 'lm-bocca-css'; st.textContent = CSS; document.head.appendChild(st);
  }

  /* l'atlante: ogni simbolo in ogni colore, disegnato una volta sola */
  function atlante(gs) {
    var c = document.createElement('canvas'); c.width = gs * NG; c.height = gs * NC;
    var x = c.getContext('2d');
    x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = '700 ' + Math.round(gs * 1.2) + 'px Consolas,"DejaVu Sans Mono","Lucida Console",monospace';
    for (var ci = 0; ci < NC; ci++) {
      x.fillStyle = COLORI[ci];
      for (var g = 0; g < NG; g++) x.fillText(GLIFI[g], g * gs + gs / 2, ci * gs + gs / 2 + gs * 0.04);
    }
    return c;
  }

  /* monta la bocca dentro L. opt: { base, ora, data, accedi() } */
  function monta(L, opt) {
    stile();
    var box = document.createElement('div'); box.className = 'bocca';
    box.setAttribute('role', 'group'); box.setAttribute('aria-label', 'accesso a liminal.exe');
    box.innerHTML = '<canvas aria-hidden="true"></canvas>' +
      '<div class="bt"><div>liminal.exe <b>//</b> kaoss <b>//</b> interferenze rilevate</div><span>sessione 0x03:33<br>segnale: non tuo</span></div>' +
      '<div class="reg" aria-hidden="true"></div>' +
      '<div class="chi"><b>' + opt.ora + '</b>' + opt.data + ' <i>·</i> rec</div>' +
      '<div class="utente2"><em style="background-image:url(' + opt.base + 'liminal/artista.jpg)"></em><div>utente<br><strong>EB</strong></div></div>' +
      '<button type="button" class="acc">Accedi</button>';
    L.appendChild(box);
    var cv = box.querySelector('canvas'), cx2 = cv.getContext('2d', { alpha: false });
    var reg = box.querySelector('.reg'), acc = box.querySelector('.acc'), oraB = box.querySelector('.chi b'), nomeB = box.querySelector('.utente2 strong');

    /* il registro che scrive da solo */
    var RIGHE = ['interferenze rilevate: 3 · 7 · 13', 'canale KAOSS aperto', 'bocca.sys ............ <b>sveglia</b>', 'denti: 32 su 32', 'occhio.dll non trovato', 'cerco ED ............... ?', 'qualcuno sorride', 'segnale: <b>non tuo</b>', 'premi ACCEDI per entrare', 'premi ACCEDI per entrare', 'non avere paura'];
    var nr = 0, testoReg = '', tReg = setInterval(function () {
      if (!box.isConnected) { clearInterval(tReg); return; }
      if (nr < RIGHE.length) { testoReg += (nr ? '\n' : '') + '> ' + RIGHE[nr++]; }
      else { testoReg = testoReg.split('\n').slice(1).join('\n') + '\n> ' + RIGHE[(Math.random() * RIGHE.length) | 0]; }
      reg.innerHTML = testoReg;
    }, 640);
    // l'ora, ogni tanto, dice un'altra ora
    var tStrano = setInterval(function () {
      if (!box.isConnected) { clearInterval(tStrano); return; }
      if (Math.random() < 0.3) { oraB.textContent = '03:33'; nomeB.textContent = 'EB?'; setTimeout(function () { oraB.textContent = opt.ora; nomeB.textContent = 'EB'; }, 240); }
    }, 2100);

    /* lo stato della forma */
    var S = { k: 0.55, o: 0.1, w: 1, e: 0, pr: 1, Z: 1, zx: 0, zy: 0, eyc: 0, sc: 1.3, sc0: 1.3 };
    var aperta = false;

    /* ---- la griglia ---- */
    var W, H, dpr, cs, gs, cols, rows, N, atl, h1, h2, h3, cx, cy, A;
    function misura() {
      W = innerWidth; H = innerHeight;
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      cs = W < 600 ? 8 : (W < 1100 ? 9 : 10);
      gs = Math.round(cs * dpr);
      cols = Math.ceil(W / cs) + 1; rows = Math.ceil(H / cs) + 1; N = cols * rows;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      atl = atlante(gs);
      h1 = new Uint8Array(N); h2 = new Float32Array(N); h3 = new Float32Array(N);
      for (var i = 0; i < N; i++) { h1[i] = (Math.random() * NG) | 0; h2[i] = 0.4 + Math.random() * 2.6; h3[i] = Math.random(); }
      cx = W / 2;
      A = Math.min(W * (W < 600 ? 0.44 : 0.37), H * 0.4);
      cy = H * 0.44;
      S.sc0 = W < 600 ? 1.08 : 1.3;   // a riposo la bocca e' piu' vicina; aprendosi la camera arretra
      if (!aperta) S.sc = S.sc0;
      acc.style.top = Math.min(H - 64, cy + A * S.sc0 * 0.62 + 34) + 'px';
    }
    misura();
    var tRid = 0;
    function ridim() { clearTimeout(tRid); tRid = setTimeout(misura, 120); }
    addEventListener('resize', ridim);

    var bande = [];   // le interferenze: strisce di righe che saltano

    /* chi sei, tu, qui? -> [colore, forza, velocita'] (colore -1: niente) */
    var OUT = [0, 0, 0];
    function forma(u, v, hh) {
      var w = S.w, uu = u / w, q = 1 - uu * uu, qq = q > 0 ? q : 0;
      var k = S.k, o = S.o;
      var yb = -k * 0.3 * uu * uu + 0.03;
      var g = o * 0.66 * Math.pow(qq, 0.7) + 0.012;
      var Ht = 0.18 * Math.pow(qq, 0.45) * (1 + 0.25 * o);
      var lipU = 0.1 * Math.pow(qq, 0.6) + 0.025 - 0.028 * Math.exp(-uu * uu / 0.004);
      var lipL = 0.15 * Math.pow(qq, 0.6) + 0.03;
      var gum = 0.035 * Math.pow(qq, 0.5) * (0.6 + o);
      var upTB = yb - g, upTT = upTB - Ht, upG = upTT - gum, upLI = upG + 0.012, upLO = upLI - lipU;
      var loTT = yb + g * 1.3, loTB = loTT + Ht * 0.82, loG = loTB + gum, loLI = loG - 0.012, loLO = loLI + lipL;

      if (q > 0) {
        // labbra
        if (v >= upLO && v < upLI) {
          var d1 = (v - upLO) / (upLI - upLO);
          OUT[0] = d1 < 0.16 ? 3 : (d1 > 0.35 && d1 < 0.6 && hh > 0.3 ? 5 : 4); OUT[1] = 0.88 + 0.2 * hh; OUT[2] = 0.6; return;
        }
        if (v > loLI && v <= loLO) {
          var d2 = (v - loLI) / (loLO - loLI);
          OUT[0] = d2 > 0.84 ? 3 : (d2 > 0.2 && d2 < 0.5 && hh > 0.25 ? 5 : 4); OUT[1] = 0.88 + 0.2 * hh; OUT[2] = 0.6; return;
        }
        if (v >= upLI && v <= loLI) {
          var au = Math.abs(uu);
          if (au < 0.84) {
            var tc = uu * (1.25 - 0.35 * uu * uu) * 4.6 + 0.5, fr = tc - Math.floor(tc), dd = Math.abs(fr - 0.5) * 2;
            var zanna = 1 + 1.3 * Math.exp(-(au - 0.47) * (au - 0.47) / 0.006);
            var punta = o > 0.15 ? (o - 0.15) * Ht * 0.7 * (1 - dd) * zanna : 0;
            if (v >= upG && v < upTT) { OUT[0] = 6; OUT[1] = 0.8; OUT[2] = 0.5; return; }
            if (v > loTB && v <= loG) { OUT[0] = 6; OUT[1] = 0.8; OUT[2] = 0.5; return; }
            if (v >= upTT && v < upTB + punta && dd < 0.93) {
              OUT[0] = dd > 0.8 ? 9 : (dd > 0.55 && hh < 0.6 ? 7 : 8); OUT[1] = 1; OUT[2] = 0.25; return;
            }
            if (v > loTT - punta && v <= loTB && dd < 0.93) {
              OUT[0] = dd > 0.8 ? 9 : (dd > 0.55 && hh < 0.6 ? 7 : 8); OUT[1] = 1; OUT[2] = 0.25; return;
            }
          }
          // il buio, e dentro l'occhio
          if (S.e > 0.001 && occhio(u, v, S.eyc, hh)) return;
          OUT[0] = 10; OUT[1] = hh < 0.35 ? 0.5 : 0; OUT[2] = 1.4; return;
        }
      }
      // la pelle intorno, e piu' in la' il fondo
      var dist = Math.sqrt(u * u / 2.6 + (v - 0.1) * (v - 0.1) / 1.1);
      if (dist < 1) {
        var a = 1 - dist;
        if (dist < 0.7 && hh < 0.22 * (1 - dist)) { OUT[0] = hh < 0.07 ? 4 : 3; OUT[1] = 0.45 + a * 0.5; OUT[2] = 1; return; }   // il rosso che cola dalle labbra
        if (hh < 0.35 + a * 0.5) { OUT[0] = hh < 0.12 ? 1 : 2; OUT[1] = 0.22 + a * 0.55; OUT[2] = 1; return; }
        OUT[0] = 0; OUT[1] = 0.2 + a * 0.3; OUT[2] = 1.2; return;
      }
      OUT[0] = hh < 0.62 ? 0 : (hh < 0.7 ? 1 : -1); OUT[1] = 0.17 + 0.16 * hh; OUT[2] = 1.6;
    }

    function occhio(u, v, eyc, hh) {
      var e = S.e, Ew = 0.72, Eh = 0.34;
      var ex = u / Ew, ey = (v - eyc) / Eh;
      var lim = (1 - ex * ex);
      if (lim <= 0) return false;
      var apre = lim * e;
      if (Math.abs(ey) > apre + 0.09) return false;
      if (Math.abs(ey) > apre) { OUT[0] = hh < 0.5 ? 17 : 3; OUT[1] = 0.9; OUT[2] = 0.8; return true; }   // la palpebra, le ciglia
      var dx = u, dy = v - eyc, r = Math.sqrt(dx * dx + dy * dy), Ri = 0.25, Rp = 0.09 * S.pr;
      var ang = Math.atan2(dy, dx);
      if (r < Rp) { OUT[0] = 10; OUT[1] = hh < 0.12 ? 0.35 : 0; OUT[2] = 2; return true; }   // la pupilla: un pozzo
      // il riflesso
      var hx = dx + Ri * 0.38, hy = dy + Ri * 0.4;
      if (hx * hx + hy * hy < Ri * Ri * 0.03) { OUT[0] = 16; OUT[1] = 1; OUT[2] = 0.3; return true; }
      if (r < Ri) {
        var rr = (r - Rp) / (Ri - Rp);
        var raggio = Math.sin(ang * 41 + Math.sin(ang * 7) * 3 + hh * 2);
        if (rr > 0.93) { OUT[0] = 9; OUT[1] = 0.8; OUT[2] = 0.6; return true; }      // il bordo scuro dell'iride
        if (rr < 0.32) { OUT[0] = raggio > -0.2 ? 14 : 18; OUT[1] = 0.95; OUT[2] = 1.2; return true; }   // l'anello ambra intorno alla pupilla
        OUT[0] = raggio > 0.55 ? 19 : (raggio > -0.5 ? 13 : 9); OUT[1] = 0.85 + 0.15 * hh; OUT[2] = 1; return true;
      }
      // il bianco, con le vene verso i bordi
      var vena = Math.abs(Math.sin(ang * 9 + Math.sin(r * 31) * 2.4 + Math.sin(ang * 3) * 1.3));
      var bordo = Math.abs(ey) / apre;
      if (vena < 0.07 + 0.12 * (r / Ew) && r > Ri * 1.15) { OUT[0] = 12; OUT[1] = 0.85; OUT[2] = 0.7; return true; }
      OUT[0] = bordo > 0.86 || ex * ex > 0.86 ? 1 : (hh > 0.85 ? 16 : 11); OUT[1] = 0.85 + 0.15 * hh - bordo * 0.3; OUT[2] = 0.45; return true;
    }

    /* ---- disegna ---- */
    var vivo = true, t0 = performance.now(), ultimo = t0;
    function disegna(now) {
      if (!vivo) return;
      requestAnimationFrame(disegna);
      if (now - ultimo < 28 && !aperta) return;   // a riposo basta mezzo frame
      ultimo = now;
      var t = (now - t0) / 1000;
      if (!aperta) {   // il respiro
        S.o = 0.1 + 0.03 * Math.sin(t * 1.3) + (Math.random() < 0.004 ? 0.06 : 0);
        S.k = 0.55 + 0.05 * Math.sin(t * 0.7);
      } else passo(now);
      S.eyc = 0.03 + 0.15 * (Math.min(1, S.o) * 0.66 + 0.012);   // il centro del buio, dove sta l'occhio

      // le interferenze
      if (!calmo && Math.random() < (aperta ? 0.12 : 0.05)) {
        var y0 = (Math.random() * rows) | 0;
        bande.push({ y0: y0, y1: y0 + 1 + ((Math.random() * (aperta ? 10 : 6)) | 0), dx: ((Math.random() - 0.5) * (aperta ? 26 : 14)) | 0, fino: t + 0.06 + Math.random() * 0.18, c: Math.random() < 0.5 ? 15 : 18 });
      }
      for (var b = bande.length - 1; b >= 0; b--) if (bande[b].fino < t) bande.splice(b, 1);

      var c = cx2;
      c.globalAlpha = 1; c.fillStyle = '#020302'; c.fillRect(0, 0, cv.width, cv.height);
      var Z = S.Z, zx = S.zx, zy = S.zy, AA = A * S.sc;
      for (var r = 0; r < rows; r++) {
        var dxr = 0, cb = -1;
        for (var bi = 0; bi < bande.length; bi++) { var B = bande[bi]; if (r >= B.y0 && r < B.y1) { dxr = B.dx; cb = B.c; } }
        var sy = r * cs + cs / 2;
        var v = (zy + (sy - zy) / Z - cy) / AA;
        var row = r * cols;
        for (var col = 0; col < cols; col++) {
          var i = row + col, hh = h3[i];
          var sx = col * cs + cs / 2;
          var u = (zx + (sx - zx) / Z - cx) / AA;
          forma(u, v, hh);
          var ci = OUT[0], al = OUT[1];
          if (ci < 0 || al <= 0.02) continue;
          if (cb >= 0 && hh < 0.4) ci = cb;
          var gi = (h1[i] + ((t * h2[i] * OUT[2] + hh * 9) | 0) * (cb >= 0 ? 7 : 1)) % NG;
          c.globalAlpha = al > 1 ? 1 : al;
          c.drawImage(atl, gi * gs, ci * gs, gs, gs, (col + dxr) * gs, r * gs, gs, gs);
        }
      }
    }
    requestAnimationFrame(disegna);

    /* ---- l'apertura ---- */
    var tA = 0, cb = null, rivelato = null, finito = false;
    function passo(now) {
      var t = (now - tA) / 1000;
      // 1 · il sorriso si allarga
      S.k = lerp(0.55, 1.15, liscio(0, 0.6, t));
      S.w = lerp(1, 1.1, liscio(0, 0.7, t));
      // 2 · spalanca le fauci (a scatti)
      var oo = liscio(0.45, 1.55, t);
      S.o = lerp(0.1, 1, oo) + (t > 0.45 && t < 1.6 && Math.random() < 0.25 ? (Math.random() - 0.5) * 0.08 : 0);
      // 3 · si apre l'occhio, con un battito storto
      var ee = liscio(1.15, 1.9, t);
      if (t > 1.9 && t < 2.05) ee = 0.25;
      S.e = ee;
      S.pr = 1 - 0.35 * liscio(1.6, 2.1, t) + 0.9 * liscio(2.25, 3.2, t);
      // 4 · la camera entra nella pupilla
      S.sc = lerp(S.sc0, 1, liscio(0.3, 1.6, t));
      S.zx = cx; S.zy = cy + S.eyc * A * S.sc;
      var zz = liscio(2.2, 3.9, t), Rpx = 0.09 * S.pr * A * S.sc;
      var Zmax = Math.hypot(W, H) / Math.max(4, Rpx) * 1.15;
      S.Z = Math.exp(Math.log(Zmax) * zz * zz);
      // 5 · nella pupilla, il video
      var rv = Rpx * S.Z;
      if (t > 2.7 && !rivelato && cb && cb.iride) { rivelato = cb.iride() || 'niente'; }
      if (rivelato && rivelato !== 'niente') {
        var clip = 'circle(' + Math.max(0, rv * 0.98).toFixed(1) + 'px at ' + S.zx.toFixed(1) + 'px ' + S.zy.toFixed(1) + 'px)';
        rivelato.style.clipPath = clip; rivelato.style.webkitClipPath = clip;
      }
      if (t > 3.95 && !finito) {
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
      vivo = false; clearInterval(tReg); clearInterval(tStrano); removeEventListener('resize', ridim);
      box.remove();
    }
    return { apri: apri, smonta: smonta, el: box, accedi: acc };
  }

  /* ============================================================
     L'AVVIO PERTURBANTE (dopo il video, 3,5 secondi)
     ============================================================ */
  var CODICE = [
    'avvio(liminal) {', '  carica("bocca.sys");', '  carica("occhio.dll");  // trovato', '  if (ED.connesso) {', '    porte = 8; // su 7', '    ascolta(canale.KAOSS);', '  }',
    '  memoria.monta("/EB");', '  for (i = 0; i < 13; i++)', '    segnale[i] = rumore();', '  interferenza.attiva = true;', '  accesso.consenti(utente);', '}', '/* non chiudere gli occhi */'];
  var AVVISO = '<svg viewBox="0 0 32 32"><path d="M16 3l14 25H2z" fill="none" stroke="#ff3b2b" stroke-width="2.4" stroke-linejoin="round"/><path d="M16 12v8" stroke="#ff3b2b" stroke-width="2.6" stroke-linecap="round"/><circle cx="16" cy="24" r="1.6" fill="#ff3b2b"/></svg>';

  function finestra(par, cls, titolo, st) {
    var f = document.createElement('div'); f.className = 'fin ' + (cls || '');
    f.innerHTML = '<div class="ti"><i></i><i></i><i></i>' + titolo + '<s>_ □ ×</s></div>';
    for (var k in st) f.style[k] = st[k];
    par.appendChild(f);
    return f;
  }

  function avvio(L, fine) {
    stile();
    var lay = document.createElement('div'); lay.className = 'avvio'; lay.setAttribute('aria-hidden', 'true');
    var fondo = document.createElement('div'); fondo.className = 'fondo-cod';
    var righe = []; for (var i = 0; i < 80; i++) { var s = ''; for (var j = 0; j < 24; j++) s += ((Math.random() * 256) | 0).toString(16).padStart(2, '0') + ' '; righe.push(s); }
    fondo.textContent = righe.join('\n'); lay.appendChild(fondo);
    L.appendChild(lay);
    var stretto = innerWidth < 700;
    var tela = [], timers = [], vivo = true, T0 = performance.now();
    function dopo(ms, f) { timers.push(setTimeout(f, calmo ? Math.min(ms, 300) : ms)); }

    // il codice che scrive da solo
    dopo(60, function () {
      var f = finestra(lay, '', 'avvio.lmx', stretto ? { left: '3%', top: '7%', width: '62%', height: '30%' } : { left: '6%', top: '12%', width: '34%', height: '44%' });
      var co = document.createElement('div'); co.className = 'co'; f.appendChild(co);
      var n = 0, tx = setInterval(function () { if (!vivo || n >= CODICE.length) { clearInterval(tx); return; } co.textContent += (n ? '\n' : '') + CODICE[n++]; }, 120);
    });
    // i tracciati
    function onda(st, rossa, ritardo) {
      dopo(ritardo, function () {
        var f = finestra(lay, '', rossa ? 'segnale_2 · instabile' : 'segnale_1 · vitale', st);
        var c = document.createElement('canvas'); f.appendChild(c); tela.push({ c: c, tipo: 'onda', ph: Math.random() * 10, rossa: rossa });
      });
    }
    onda(stretto ? { left: '8%', top: '62%', width: '50%', height: '17%' } : { left: '16%', top: '52%', width: '28%', height: '36%' }, false, 330);
    // il radar
    dopo(520, function () {
      var f = finestra(lay, '', 'scansione · presenze: 2', stretto ? { right: '3%', top: '4%', width: '44%', height: '22%' } : { right: '7%', top: '10%', width: '27%', height: '38%' });
      var c = document.createElement('canvas'); f.appendChild(c); tela.push({ c: c, tipo: 'radar' });
    });
    // la memoria in esadecimale
    dopo(720, function () {
      var f = finestra(lay, '', 'memoria /EB', stretto ? { right: '4%', bottom: '5%', width: '58%', height: '20%' } : { right: '5%', bottom: '8%', width: '25%', height: '32%' });
      var co = document.createElement('div'); co.className = 'co'; f.appendChild(co);
      var th = setInterval(function () {
        if (!vivo) { clearInterval(th); return; }
        var s = ''; for (var r = 0; r < 14; r++) { s += ('000' + (r * 16).toString(16)).slice(-4) + '  '; for (var q = 0; q < 8; q++) s += (Math.random() < 0.08 ? '??' : ((Math.random() * 256) | 0).toString(16).padStart(2, '0')) + ' '; s += '\n'; }
        co.textContent = s;
      }, 90);
    });
    // gli avvisi
    function avviso(testo, titolo, st, ms) {
      dopo(ms, function () {
        var f = finestra(lay, 'rossa', titolo, st);
        var co = document.createElement('div'); co.className = 'co'; co.innerHTML = AVVISO + '<div>' + testo + '</div>'; f.appendChild(co);
      });
    }
    avviso('segnale non tuo.<br>qualcuno guarda da dentro.', 'avviso', stretto ? { left: '4%', top: '40%', width: '52%', height: '15%' } : { left: '41%', top: '6%', width: '22%', height: '17%' }, 900);
    onda(stretto ? { right: '5%', top: '30%', width: '40%', height: '14%' } : { left: '48%', top: '64%', width: '23%', height: '27%' }, true, 1080);
    avviso('ED è ancora connesso.<br>non chiudere gli occhi.', 'errore 0x0D', stretto ? { right: '3%', top: '79%', width: '48%', height: '14%' } : { right: '4%', top: '52%', width: '20%', height: '16%' }, 1380);

    // la finestra al centro
    dopo(1000, function () {
      var f = finestra(lay, 'centro', 'liminal.exe // avvio sistema // stato: kaoss', { left: '50%', top: '50%', width: stretto ? '90%' : 'min(640px,52%)', height: stretto ? '26%' : 'min(300px,38%)', transform: 'translate(-50%,-50%)' });
      f.style.animation = 'none';
      var co = document.createElement('div'); co.className = 'co'; f.appendChild(co);
      var l1 = document.createElement('div'), l2 = document.createElement('div'); l2.className = 'ok'; co.appendChild(l1); co.appendChild(l2);
      scrivi(l1, 'INTERFERENZA ATTIVA', 0, function () { dopo(160, function () { scrivi(l2, 'ACCESSO CONSENTITO', 0, function () { l2.classList.add('lampeggia'); }); }); });
    });
    function scrivi(el, s, n, poi) {
      if (!vivo) return;
      el.innerHTML = s.slice(0, n) + (n < s.length ? '<u>█</u>' : '');
      if (n < s.length) timers.push(setTimeout(function () { scrivi(el, s, n + 1, poi); }, calmo ? 0 : 34)); else if (poi) poi();
    }

    // gli strappi
    var tStr = setInterval(function () {
      if (!vivo || calmo) return;
      if (Math.random() < 0.5) {
        var s = document.createElement('div'); s.className = 'strappo';
        var y = Math.random() * 100, h = 0.3 + Math.random() * 2.5;
        s.style.top = y + '%'; s.style.height = h + '%'; s.style.background = Math.random() < 0.5 ? 'rgba(255,40,30,.22)' : 'rgba(63,216,255,.16)';
        s.style.transform = 'translateX(' + ((Math.random() - 0.5) * 40) + 'px)';
        lay.appendChild(s); setTimeout(function () { s.remove(); }, 60 + Math.random() * 110);
      }
    }, 90);

    // le tele animate
    (function giro() {
      if (!vivo) return;
      requestAnimationFrame(giro);
      var t = (performance.now() - T0) / 1000, dp = Math.min(devicePixelRatio || 1, 2);
      for (var i = 0; i < tela.length; i++) {
        var o = tela[i], c = o.c, w = c.clientWidth, h = c.clientHeight;
        if (!w || !h) continue;
        if (c.width !== Math.round(w * dp)) { c.width = Math.round(w * dp); c.height = Math.round(h * dp); }
        var x = c.getContext('2d'); x.setTransform(dp, 0, 0, dp, 0, 0); x.clearRect(0, 0, w, h);
        x.strokeStyle = 'rgba(70,194,90,.18)'; x.lineWidth = 1;
        for (var gx = 0; gx < w; gx += 18) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, h); x.stroke(); }
        for (var gy = 0; gy < h; gy += 18) { x.beginPath(); x.moveTo(0, gy); x.lineTo(w, gy); x.stroke(); }
        if (o.tipo === 'onda') {
          x.strokeStyle = o.rossa ? '#ff3b2b' : '#8dff8a'; x.lineWidth = 1.4; x.shadowColor = x.strokeStyle; x.shadowBlur = 6; x.beginPath();
          for (var px = 0; px <= w; px += 2) {
            var ph = (px / w) * 6 + t * 2.4 + o.ph, b = ph % 3;
            var yy = h / 2 + Math.sin(ph * 7) * 2 + (b > 1.2 && b < 1.42 ? -Math.sin((b - 1.2) / 0.22 * Math.PI) * h * 0.38 : 0) + (b > 1.42 && b < 1.55 ? h * 0.18 : 0);
            if (o.rossa) yy += (Math.random() - 0.5) * h * 0.25 * (Math.sin(t * 9) > 0.3 ? 1 : 0.15);
            px ? x.lineTo(px, yy) : x.moveTo(px, yy);
          }
          x.stroke(); x.shadowBlur = 0;
        } else {
          var R = Math.min(w, h) * 0.44, X = w / 2, Y = h / 2;
          x.strokeStyle = 'rgba(141,255,138,.45)';
          for (var rr = 1; rr <= 3; rr++) { x.beginPath(); x.arc(X, Y, R * rr / 3, 0, 7); x.stroke(); }
          x.beginPath(); x.moveTo(X - R, Y); x.lineTo(X + R, Y); x.moveTo(X, Y - R); x.lineTo(X, Y + R); x.stroke();
          var a = t * 2.6;
          var gr = x.createLinearGradient(X, Y, X + Math.cos(a) * R, Y + Math.sin(a) * R);
          x.fillStyle = 'rgba(141,255,138,.22)'; x.beginPath(); x.moveTo(X, Y); x.arc(X, Y, R, a - 0.7, a); x.closePath(); x.fill();
          x.strokeStyle = '#8dff8a'; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * R, Y + Math.sin(a) * R); x.stroke(); void gr;
          x.fillStyle = '#ff3b2b'; x.beginPath(); x.arc(X + R * 0.42, Y - R * 0.3, 2.5 + Math.sin(t * 8), 0, 7); x.fill();
          x.fillStyle = (t * 3 % 1) < 0.5 ? '#ff3b2b' : 'rgba(255,59,43,.2)'; x.beginPath(); x.arc(X - R * 0.55, Y + R * 0.4, 2.5, 0, 7); x.fill();
        }
      }
    })();

    // la fine: trema, lampo, e sotto c'e' la scelta
    dopo(3000, function () { lay.classList.add('trema'); });
    dopo(3380, function () {
      var bi = document.createElement('div'); bi.className = 'bianco'; lay.appendChild(bi);
      bi.animate ? bi.animate([{ opacity: 0 }, { opacity: 0.85 }, { opacity: 0 }], { duration: 220 }) : null;
    });
    dopo(3550, function () {
      vivo = false; clearInterval(tStr); lay.classList.remove('trema');
      if (fine) fine();
      L.appendChild(lay);   // la scelta si e' appena costruita sotto: questo strato torna sopra e svanisce
      lay.style.opacity = '0';
      setTimeout(function () { timers.forEach(clearTimeout); lay.remove(); }, 500);
    });
    return lay;
  }

  window.LiminalBocca = { monta: monta, avvio: avvio };
})();
