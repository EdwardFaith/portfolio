/* ============================================================
   Radio KaOsS live — LA BOCCA. La bocca di codice di liminal.exe
   (la pittura di liminal/bocca.js), grande, in sovrimpressione,
   a tempo di musica. Un giro che si ripete:
   1 · CANTA. La bocca grande al centro: le labbra si aprono sulle
       sillabe e sugli attacchi della voce, il ghigno si allarga coi
       bassi. Dura un po' (15-25 s, o meno se la musica esplode).
   2 · SI SPALANCA. Il sorriso si allarga, la bocca si apre tutta e
       dalla gola sale l'occhio, che si apre.
   3 · L'OCCHIO. La camera entra e inquadra l'occhio: la pupilla si
       allarga coi bassi, sbatte sui colpi, guarda a scatti; sui colpi
       forti l'inquadratura da' un piccolo strappo.
   4 · TORNA. La camera esce, l'occhio si chiude e riscende in gola,
       la bocca si richiude: di nuovo la bocca che canta.
   Sta in dissolvenza con quello che c'e' sotto (mix-blend-mode:
   screen, il nero non copre niente): affiora quando la musica sale
   e si scioglie quando cala. Usa l'analyser di app.js (si carica
   dopo di lui). Non si spegne. Sui colpi forti la bocca si trasmuta
   in una figura (figure.js: ballerini, ragno, lumaca, carro, coniglio,
   margherita); le foto e i video dietro si vedono solo nei glitch.
   ============================================================ */
(function () {
  'use strict';
  var PT = window.LiminalBocca && window.LiminalBocca.pittura;
  if (!PT) return;

  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  // leggero solo su un telefono davvero debole: la connessione lenta (che app.js conta come «low-end») non c'entra col disegno
  var debole = !!(window.matchMedia && matchMedia('(pointer: coarse)').matches) && (navigator.deviceMemory || 4) < 4;
  var acceso = true;   // non si spegne: il volto e' la trasmissione
  // le figure in scena; i ballerini (lampadine e margherite) non stanno piu' da soli: ballano nelle transizioni (il corteo)
  var FIG = window.RKFigure || null, NOMI_FIG = FIG ? Object.keys(FIG).filter(function (n) { return n !== 'corteo' && n !== 'lampadine' && n !== 'margherite'; }) : [];

  var box = document.getElementById('vhs-container');
  var cv = document.createElement('canvas');
  cv.id = 'rk-volto';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:8;pointer-events:none;mix-blend-mode:screen;opacity:0;transition:opacity .6s linear';
  box.appendChild(cv);
  var c = cv.getContext('2d');

  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function liscio(a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function lerp(a, b, k) { return a + (b - a) * k; }

  /* ---- la griglia ---- */
  var W, H, dpr, cs, gs, gh, cols, rows, N, atl, atlP, col, cctx, img, dat, sot, sctx, simg, sdat, gl, gctx, alone, actx, alfa, fin4, h1, h2, h3;
  var cx, cy, A;
  var NG = PT.GLIFI.length;
  function misura() {
    // dentro un televisore (tv.js): la misura e' quella del suo schermo, e la figura si compone per quello schermo
    var D = window.RK_VOLTO_DIM;
    W = D ? D.w : (box.clientWidth || innerWidth); H = D ? D.h : (box.clientHeight || innerHeight);
    dpr = Math.min(window.devicePixelRatio || 1, debole ? 1 : 1.5);
    cs = Math.max(D ? 4 : 8, Math.min(debole ? 16 : 14, Math.round(Math.min(W, H) / (debole ? 46 : 60))));
    gs = Math.max(10, Math.round(cs * dpr / 2) * 2); gh = gs / 2;
    cols = Math.ceil(W / cs) + 1; rows = Math.ceil(H / cs) + 1; N = cols * rows;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    atl = PT.atlante(gs); atlP = PT.atlante(gh);
    col = document.createElement('canvas'); col.width = cols * 2; col.height = rows * 2; cctx = col.getContext('2d');
    img = cctx.createImageData(cols * 2, rows * 2); dat = img.data;
    sot = document.createElement('canvas'); sot.width = cols * 2; sot.height = rows * 2; sctx = sot.getContext('2d');
    simg = sctx.createImageData(cols * 2, rows * 2); sdat = simg.data;
    gl = document.createElement('canvas'); gl.width = cols * gs; gl.height = rows * gs; gctx = gl.getContext('2d');
    alone = document.createElement('canvas'); alone.width = Math.ceil(gl.width / 6); alone.height = Math.ceil(gl.height / 6); actx = alone.getContext('2d');
    alfa = new Float32Array(N * 4); fin4 = new Uint8Array(N);
    FW = cols * 2; FH = rows * 2; TG = new Float32Array(FW * FH); TSS = new Float32Array(FW * FH);   // la griglia fine dei fili
    h1 = new Uint8Array(N * 4); h2 = new Float32Array(N); h3 = new Float32Array(N);
    for (var i = 0; i < N; i++) { h2[i] = 0.3 + Math.random() * 2.2; h3[i] = Math.random(); }
    for (var k = 0; k < N * 4; k++) h1[k] = (Math.random() * NG) | 0;
    // la bocca grande, al centro (come il login di liminal.exe, ma piu' grande)
    A = H > W ? Math.min(W * 0.64, H * 0.38) : Math.min(W * 0.6, H * 0.62);   // grande: le labbra quasi da un bordo all'altro
    cx = W / 2; cy = H * 0.5;
  }
  misura();
  window.__voltoMisura = function () { misura(); };
  var tRid = 0;
  addEventListener('resize', function () { clearTimeout(tRid); tRid = setTimeout(misura, 150); });

  /* ---- l'ascolto ---- */
  var M = { bassi: 0, voce: 0, sillaba: 0, alti: 0, vf: 0, vs: 0.1, bf: 0, bs: 0.1, prima: 0, colpo: 0, prec: null, piena: 0 };
  function ascolta(dt) {
    var an = typeof analyser !== 'undefined' ? analyser : null;
    var da = typeof dataArray !== 'undefined' ? dataArray : null;
    var b = 0, v = 0, a = 0, flusso = 0;
    if (an && da) {
      an.getByteFrequencyData(da);
      if (!M.prec || M.prec.length !== da.length) M.prec = new Uint8Array(da.length);
      for (var i = 1; i < 5; i++) b += da[i]; b /= 4 * 255;
      // la voce (300 Hz - 3,5 kHz): il livello, e quanto e' appena salita (le sillabe, gli attacchi)
      for (var j = 4; j < 40; j++) { v += da[j]; var d = da[j] - M.prec[j]; if (d > 0) flusso += d; }
      v /= 36 * 255; flusso /= 36 * 255;
      for (var k = 60; k < 120; k++) a += da[k]; a /= 60 * 255;
      M.prec.set(da);
    }
    // non conta quanto e' forte il pezzo, ma come si muove: la busta veloce contro la media lenta
    var kL = 1 - Math.pow(0.97, dt);
    M.vf += (v - M.vf) * (v > M.vf ? 0.6 : 0.3);
    M.vs += (v - M.vs) * kL;
    M.bf += (b - M.bf) * (b > M.bf ? 0.7 : 0.25);
    M.bs += (b - M.bs) * kL;
    var sopra = cl((M.vf - M.vs * 0.88) / Math.max(0.035, M.vs * 0.45));
    var sill = cl(sopra * 0.75 + cl(flusso * 14) * 0.55);
    M.sillaba += (sill - M.sillaba) * (sill > M.sillaba ? 0.65 : 0.22);
    M.voce += (cl(M.vs / 0.22) - M.voce) * 0.05;
    var spinta = cl((M.bf - M.bs * 0.92) / (M.bs * 0.35 + 0.03));
    M.colpo = spinta > 0.8 && spinta - M.prima > 0.25 ? 1 : M.colpo * 0.85;
    M.prima = spinta;
    M.bassi += (spinta - M.bassi) * (spinta > M.bassi ? 0.7 : 0.15);
    M.alti += (a - M.alti) * 0.2;
    M.piena += (cl((b + v) * 1.5) - M.piena) * 0.01;   // quanto e' piena la musica, lento: decide quando la bocca si spalanca
    return cl(b * 1.4 + v * 1.6);
  }

  /* ---- I COLPI. L'analizzatore di app.js e' liscio (va bene per l'energia, non per gli attacchi):
     se ne attacca un altro allo stesso suono, rapido, e si guarda di quanto sale lo spettro da un
     fotogramma all'altro (cassa a parte, il resto a parte). E' un colpo quando supera la soglia
     dell'ultimo secondo e mezzo (mediana + un pezzo della distanza dall'85%), ed e' un picco. ---- */
  var A2 = null, D2 = null, P2 = null, FLX = [], flPrima = 0, ultOn = -9;
  function analizzatore() {
    if (A2) return A2;
    if (typeof gainNode === 'undefined' || !gainNode || typeof audioCtx === 'undefined' || !audioCtx) return null;
    try { A2 = audioCtx.createAnalyser(); A2.fftSize = 1024; A2.smoothingTimeConstant = 0.15; gainNode.connect(A2); } catch (e) { A2 = null; return null; }
    D2 = new Uint8Array(A2.frequencyBinCount); P2 = new Uint8Array(A2.frequencyBinCount);
    return A2;
  }
  function colpoVero(t) {
    var an = analizzatore(); if (!an) return 0;
    an.getByteFrequencyData(D2);
    var fb = 0, fl = 0, i, d;
    for (i = 1; i < 4; i++) { d = D2[i] - P2[i]; if (d > 0) fb += d; }      // la cassa (40-180 Hz)
    for (i = 4; i < 90; i++) { d = D2[i] - P2[i]; if (d > 0) fl += d; }     // il resto (rullante, attacchi)
    P2.set(D2);
    var x = fb / (3 * 255) * 1.4 + fl / (86 * 255) * 1.6;
    FLX.push(x); if (FLX.length > 48) FLX.shift();
    var so = FLX.slice().sort(function (a, b) { return a - b; }), med = so[so.length >> 1], q = so[(so.length * 0.85) | 0];
    var picco = x > med + (q - med) * 1.1 + 0.012 && x >= flPrima && t - ultOn > 0.17;
    flPrima = x;
    if (picco) { ultOn = t; return x; }
    return 0;
  }

  /* ---- LE NOTE, una per una. Un terzo ascolto, senza nessuna media (smoothing 0): lo spettro diviso in
     24 bande, un quarto d'ottava l'una, da 80 Hz a 5 kHz. Una nota e' una banda che sale di colpo sopra
     il suo solito (la media e lo scarto degli ultimi istanti di quella banda); dopo, quella banda sta
     zitta per un attimo (non si conta due volte la stessa nota). In un fotogramma possono partire piu'
     note insieme (un accordo): se ne tengono le quattro piu' forti.
     Ogni nota: { b: la banda (0 grave, 23 acuta), p: l'altezza 0..1, f: la forza 0..1 } ---- */
  var NB = 24, A3 = null, D3 = null, NE = new Float32Array(NB), NP = new Float32Array(NB), NM = new Float32Array(NB), NS = new Float32Array(NB), NU = new Float32Array(NB), BANDE = null;
  var NOTA = { bocca: 0, gravi: 0, tutte: 0, p: 0.5, ult: -9, conta: 0, appena: [] };
  function orecchio() {
    if (A3) return A3;
    if (typeof gainNode === 'undefined' || !gainNode || typeof audioCtx === 'undefined' || !audioCtx) return null;
    try { A3 = audioCtx.createAnalyser(); A3.fftSize = 2048; A3.smoothingTimeConstant = 0; A3.minDecibels = -90; A3.maxDecibels = -15; gainNode.connect(A3); } catch (e) { A3 = null; return null; }
    D3 = new Uint8Array(A3.frequencyBinCount);
    var hz = audioCtx.sampleRate / A3.fftSize; BANDE = [];
    for (var b = 0; b <= NB; b++) BANDE.push(Math.max(1, Math.round(80 * Math.pow(2, b / 4) / hz)));
    for (b = 0; b < NB; b++) if (BANDE[b + 1] <= BANDE[b]) BANDE[b + 1] = BANDE[b] + 1;
    return A3;
  }
  function note(t, dts) {
    NOTA.appena.length = 0;
    var an = orecchio(); if (!an) return NOTA.appena;
    var suona = typeof guiElements !== 'undefined' && guiElements.audioElement && !guiElements.audioElement.paused;
    an.getByteFrequencyData(D3);
    var cand = [], b, i;
    for (b = 0; b < NB; b++) {
      var e = 0, n = 0;
      for (i = BANDE[b]; i < BANDE[b + 1] && i < D3.length; i++) { e += D3[i]; n++; }
      e = n ? e / n : 0;
      var d = e - NP[b]; NP[b] = e; NE[b] = e;
      var su = d > 0 ? d : 0;
      // il solito di questa banda: quanto sale di norma da un fotogramma all'altro
      var soglia = NM[b] + 2.2 * NS[b] + 7;
      if (suona && su > soglia && e > 40 && t - NU[b] > 0.09) cand.push({ b: b, p: b / (NB - 1), f: cl((su - soglia) / 40 + 0.35) * cl(e / 160 + 0.2) });
      NM[b] += (su - NM[b]) * 0.08; NS[b] += (Math.abs(su - NM[b]) - NS[b]) * 0.08;
    }
    // le bande vicine che salgono insieme sono la stessa nota (i suoi armonici): si tiene la piu' forte del gruppo
    cand.sort(function (x, y) { return y.f - x.f; });
    var prese = [];
    for (i = 0; i < cand.length && prese.length < 4; i++) {
      var vicina = false;
      for (var j = 0; j < prese.length; j++) if (Math.abs(prese[j].b - cand[i].b) <= 1) vicina = true;
      if (!vicina) { prese.push(cand[i]); NU[cand[i].b] = t; }
    }
    // le buste: si accendono sulla nota, si spengono subito (la bocca sta aperta quanto la nota)
    NOTA.bocca *= Math.exp(-dts / 0.13); NOTA.gravi *= Math.exp(-dts / 0.16); NOTA.tutte *= Math.exp(-dts / 0.1);
    for (i = 0; i < prese.length; i++) {
      var q = prese[i];
      if (q.b >= 5 && q.b <= 19) NOTA.bocca = Math.max(NOTA.bocca, 0.35 + 0.65 * q.f);   // la voce, le melodie (190 Hz - 2,5 kHz)
      if (q.b < 6) NOTA.gravi = Math.max(NOTA.gravi, 0.4 + 0.6 * q.f);
      NOTA.tutte = Math.max(NOTA.tutte, q.f);
      NOTA.p = q.p; NOTA.ult = t; NOTA.conta++;
      NOTA.appena.push(q);
    }
    return NOTA.appena;
  }

  /* ---- IL PENNELLO: l'immagine si fa nota per nota. Ogni casella ha una luce; senza note si spegne
     piano (resta appena un fantasma), e ogni nota la riaccende a macchia: le note gravi in basso e
     larghe, le acute in alto e strette, dove c'e' qualcosa da dipingere. Sulla macchia, nell'attimo
     della nota, i simboli si riscrivono e si accendono bianchi; poi prendono il colore dell'immagine. ---- */
  var LUCE = null, ATT = null, PIENO = null, FANTASMA = 0.1;
  function pennello(notes, dts) {
    if (!LUCE || LUCE.length !== N) { LUCE = new Float32Array(N); ATT = new Float32Array(N); PIENO = new Uint8Array(N); }
    var spegni = Math.exp(-dts / (0.9 + 2.6 * (1 - FOGA))), lampo = Math.exp(-dts / 0.09), i;
    for (i = 0; i < N; i++) { LUCE[i] *= spegni; ATT[i] *= lampo; }
    for (var n = 0; n < notes.length; n++) {
      var q = notes[n];
      // la riga dall'altezza della nota, la colonna dove l'immagine c'e'
      var r0 = Math.round((0.93 - 0.86 * q.p) * (rows - 1) + (Math.random() - 0.5) * rows * 0.08), c0 = -1;
      for (var prova = 0; prova < 24 && c0 < 0; prova++) {
        var cc = (Math.random() * cols) | 0, rr = Math.max(0, Math.min(rows - 1, r0 + (((Math.random() - 0.5) * 6) | 0)));
        if (PIENO[rr * cols + cc]) { c0 = cc; r0 = rr; }
      }
      if (c0 < 0) c0 = (Math.random() * cols) | 0;
      var R = (2.2 + 5.5 * q.f + 5 * (1 - q.p)) * (60 / Math.max(30, Math.min(cols, rows) * 1.0)) * 0.9, ang = Math.random() * Math.PI, ca = Math.cos(ang), sa = Math.sin(ang);
      var Rx = R * 1.5, Ry = R * 0.75, Rm = Math.ceil(Rx) + 1;
      for (var dy = -Rm; dy <= Rm; dy++) {
        var y = r0 + dy; if (y < 0 || y >= rows) continue;
        for (var dx = -Rm; dx <= Rm; dx++) {
          var x = c0 + dx; if (x < 0 || x >= cols) continue;
          var u = (dx * ca + dy * sa) / Rx, v = (-dx * sa + dy * ca) / Ry, k = y * cols + x;
          var dd = Math.sqrt(u * u + v * v) + (h3[k] - 0.5) * 0.5;   // il bordo sfrangiato, come una pennellata
          if (dd >= 1) continue;
          var val = (1 - dd * dd) * (0.55 + 0.45 * q.f);
          if (val > LUCE[k]) LUCE[k] = Math.min(1, LUCE[k] + val);
          if (val > ATT[k]) { ATT[k] = val; h1[k * 4] = (Math.random() * NG) | 0; h1[k * 4 + 1] = (Math.random() * NG) | 0; h1[k * 4 + 2] = (Math.random() * NG) | 0; h1[k * 4 + 3] = (Math.random() * NG) | 0; }
        }
      }
    }
  }

  /* ---- il giro: canta -> si spalanca -> l'occhio -> torna ---- */
  // S come in liminal/bocca.js: o apertura, k sorriso, g l'occhio in gola, e quanto e' aperto, pr la pupilla, ey dove sta
  var S = { o: 0.15, k: 1.2, g: 0, e: 0, pr: 1, ey: 0 };
  var cam = { Z: 1, zx: 0, zy: 0, strappo: 0 };
  var sguardo = { x: 0, y: 0, tx: 0, ty: 0, prossimo: 0 };
  var battito = { fino: 0, prossimo: 0 };
  var fase = { nome: 'canta', t0: 0, dura: 10 + Math.random() * 6 };
  var T = { apre: 2.2, entra: 1.5, esce: 1.4, chiude: 1.6 };
  function vai(nome, t, dura) { fase.nome = nome; fase.t0 = t; fase.dura = dura; }
  var presenza = 0;
  var trasm = { nome: null, ultimo: null, A: null, B: null, eff: 'dissolvi', specN: 5, seme: 0 };   // nome: la figura in scena; A -> B: il passaggio (null = la bocca)
  var scossa = { eff: null, t0: -9, dur: 0.3, picco: 0, seme: 0 };   // la scomposizione breve sui colpi, mentre una figura balla
  var BEAT = { P: 0.5, iv: [], fast: 0, slow: 0, ultDrop: -9, colpi: [] };   // il tempo: la battuta (s), gli intervalli fra i colpi, il drop
  /* LA FOGA del pezzo (0 lento e melodico, 1 tirato): quanti colpi negli ultimi 8 secondi, e che tempo ha.
     Tutto si regola su questa: quanto durano i passaggi e le figure, le scosse, i lampi, il ballo, i fili. */
  var FOGA = 0.5;
  var MORBIDI = ['dissolvi', 'onda', 'vortice', 'specchio', 'zoom', 'battuta', 'risucchio'];
  // i modi di scomporsi e ricomporsi
  var EFF = ['esplode', 'fette', 'pioggia', 'vortice', 'blocchi', 'specchio', 'risucchio', 'zoom', 'onda', 'battuta', 'dissolvi'];
  var EFF_SCOSSA = ['esplode', 'fette', 'pioggia', 'vortice', 'blocchi', 'specchio', 'risucchio', 'zoom', 'onda'];
  function hs(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function sceltaFig(escludi) { var sc = NOMI_FIG.filter(function (n) { return n !== escludi && n !== trasm.ultimo; }); return sc[(Math.random() * sc.length) | 0]; }
  function passa(t, A, B, forte) {
    trasm.A = A; trasm.B = B;
    var lista = FOGA < 0.4 && !forte ? MORBIDI : EFF;   // sul lento: niente esplosioni, niente blocchi
    trasm.eff = lista[(Math.random() * lista.length) | 0];
    if (forte && (trasm.eff === 'dissolvi' || trasm.eff === 'battuta')) trasm.eff = 'esplode';   // sul drop: qualcosa che si rompe davvero
    // spesso passa il corteo: le sagome nere con la testa a lampadina e a margherita attraversano ballando,
    // e dove sono passate la cosa e' cambiata
    if (FIG && FIG.corteo && Math.random() < 0.4) trasm.eff = 'ballo';
    trasm.dir = Math.random() < 0.5 ? 1 : -1;
    trasm.specN = 3 + ((Math.random() * 5) | 0); trasm.seme = Math.random() * 100;
    if (B) trasm.ultimo = B;
    var battute = trasm.eff === 'battuta' ? 4 : forte ? 2 : (Math.random() < 0.5 ? 2 : 4);   // dura un numero intero di battute
    if (FOGA < 0.4) battute *= 2;   // sul lento il doppio
    if (trasm.eff === 'ballo') { vai('passa', t, Math.max(3.2, Math.min(8, BEAT.P * (FOGA < 0.4 ? 16 : 8)))); M.mossa = (Math.random() * 4) | 0; return; }
    vai('passa', t, Math.max(0.7, Math.min(3 + (1 - FOGA) * 4, BEAT.P * battute)));
  }
  /* LA DISCESA, come la storia di liminal.exe: ogni tanto, invece di trasformarsi, l'immagine scorre in giu'
     e sotto ci sono altre figure, una dopo l'altra (una schermata ciascuna). Scende a scatti sul battere
     (un quarto di schermo a colpo) e piano fra un colpo e l'altro; arrivata all'ultima, si ferma li'. */
  var SC = { lista: [], off: 0, tgt: 0 };
  function scendi(t, da) {
    var l = [da || 'bocca'], prec = da;
    for (var k = 0; k < 3; k++) { var f = sceltaFig(prec); l.push(f); prec = f; }
    if (Math.random() < 0.3) l.push('bocca');   // a volte in fondo c'e' di nuovo la bocca
    SC.lista = l; SC.off = 0; SC.tgt = 0;
    vai('scende', t, 99);
  }
  var FA = 1;   // la misura delle figure
  function FA0() { return Math.min(W * 0.36, H * 0.38); }
  var BALLO = { ult: -9, y: 0, v: 0 };   // il rimbalzo sui colpi
  /* LE MOSSE DELLA BOCCA: partono su un colpo, durano qualche battuta, e la bocca intanto canta.
     risata (si apre e chiude a scatti), ghigno storto (un angolo su), broncio (gli angoli giu'), bacio (si stringe),
     morso (batte i denti a tempo), mastica (la mascella di lato), urlo (sul drop). E sempre un dondolio leggero. */
  var EYE = { px: 0, py: 0, tx: 0, ty: 0, n: 2, split: 0, target: 1 };   // l'occhio: dove si e' spostato, in quanti si e' sdoppiato
  var BM = { tipo: null, t0: 0, dur: 1, lato: 1, tilt: 0, asym: 0, strz: 1, pulse: 1 };
  var MOSSE = ['risata', 'ghigno', 'broncio', 'bacio', 'morso', 'mastica', 'sorriso', 'stupore', 'smorfia', 'denti', 'sghignazza'];

  function mossa(t) {
    var r = { o: null, k: null }, env = 0, b = 0;
    if (BM.tipo) {
      var q = (t - BM.t0) / BM.dur; if (q >= 1) BM.tipo = null;
      else {
        env = Math.sin(Math.PI * q); b = (t - BM.t0) / BEAT.P;   // b: le battute passate
        switch (BM.tipo) {
          case 'risata': r.o = 0.15 + 0.55 * Math.abs(Math.sin(Math.PI * b * 2)); r.k = 1.5; break;
          case 'ghigno': r.k = 1.25 + 0.35 * env; break;
          case 'broncio': r.k = 1.15 - 1.75 * env; r.o = 0.12; break;
          case 'bacio': r.o = 0.13; r.k = 0.6; break;
          case 'morso': r.o = 0.02 + 0.5 * Math.pow(Math.max(0, Math.sin(Math.PI * b * 2)), 3); break;
          case 'mastica': r.o = 0.12 + 0.3 * Math.abs(Math.sin(Math.PI * b)); break;
          case 'urlo': r.o = 1; r.k = 0.9; break;
          case 'sorriso': r.k = 1.45 + 0.35 * env + 0.12 * Math.pow(Math.abs(Math.cos(Math.PI * b)), 6); r.o = 0.1; break;   // si allarga, e scatta sul battere
          case 'stupore': r.o = 0.12 + 0.4 * env; r.k = 0.55; break;
          case 'smorfia': r.k = 1.2; r.o = 0.08; break;   // la bocca storta, che cambia lato a ogni battuta (sotto)
          case 'denti': r.o = 0.18 + 0.06 * Math.abs(Math.sin(Math.PI * b * 2)); r.k = 1.75; break;   // il ghigno largo coi denti, che pulsa
          case 'sghignazza': r.o = 0.1 + 0.3 * Math.pow(Math.abs(Math.sin(Math.PI * b * 2)), 2); r.k = 1.55 + 0.2 * env; break;
        }
      }
    }
    // il dondolio di sempre, e la mossa sopra
    var latoB = Math.floor(b) % 2 ? -1 : 1;
    var tiltM = BM.tipo === 'ghigno' ? BM.lato * 0.09 * env : BM.tipo === 'mastica' ? Math.sin(Math.PI * b) * 0.07 : BM.tipo === 'urlo' ? (Math.random() - 0.5) * 0.05 : BM.tipo === 'smorfia' ? latoB * BM.lato * 0.07 * env : 0;
    // la testa dondola a tempo: un lato per battuta
    var dondolo = Math.sin(Math.PI * (M.passo || 0)) * 0.04 * (0.4 + FOGA);
    BM.tilt += ((dondolo + tiltM) - BM.tilt) * 0.25;
    BM.asym += ((BM.tipo === 'ghigno' ? BM.lato * 0.9 * env : BM.tipo === 'smorfia' ? latoB * BM.lato * 0.9 * env : 0) - BM.asym) * 0.3;
    BM.strz += ((BM.tipo === 'bacio' ? 1 - 0.38 * env : 1) - BM.strz) * 0.25;
    BM.pulse += ((1 + 0.035 * M.bassi + (BM.tipo === 'urlo' ? 0.08 : 0)) - BM.pulse) * 0.3;
    return r;
  }
  function eyCentro(o) { return 0.02 + (-(0.13 + 0.44 * o) + (0.12 + 0.52 * o)) / 2 + 0.05 * o; }   // il centro della gola, dove sale l'occhio

  function anima(t, dt, energia) {
    var suona = typeof guiElements !== 'undefined' && guiElements.audioElement && !guiElements.audioElement.paused;
    var ft = t - fase.t0;
    // la bocca che canta (quando non e' spalancata)
    // la bocca che canta (quando non e' spalancata): si apre e si chiude con la voce, ondeggiando (morbida, niente scatti)
    // la bocca non canta: sta chiusa e fa le sue espressioni a tempo (le mosse, qui sotto); a riposo appena un respiro
    var oCanto = 0.1 + (suona ? 0.05 * NOTA.gravi : 0);
    var kCanto = 1.15 + 0.12 * M.bassi + 0.06 * Math.sin(t * 0.37);
    // l'occhio, quando c'e': pupilla coi bassi, battito, sguardo a scatti
    // la pupilla si allarga su ogni nota grave e torna; lo sguardo salta verso l'altezza di ogni nota
    var tPr = 0.85 + 0.55 * NOTA.gravi + 0.15 * NOTA.tutte;
    S.pr += (tPr - S.pr) * 0.45;
    if (t > battito.prossimo || (M.colpo > 0.95 && Math.random() < 0.2 && t > battito.fino + 0.8)) {
      battito.fino = t + 0.18; battito.prossimo = t + 2.2 + Math.random() * 4.5;
    }
    var chiuso = t < battito.fino ? Math.abs((battito.fino - t) / 0.18 - 0.5) * 2 : 1;
    if (NOTA.ult === t && t > sguardo.prossimo - 2.0 && t - (sguardo.ultN || 0) > 0.12) {
      sguardo.ultN = t;
      sguardo.tx = (Math.random() - 0.5) * 0.3; sguardo.ty = (0.5 - NOTA.p) * 0.14;
    } else if (t > sguardo.prossimo || (M.colpo > 0.95 && Math.random() < 0.3)) {
      sguardo.tx = (Math.random() - 0.5) * 0.3; sguardo.ty = (Math.random() - 0.5) * 0.12;
      sguardo.prossimo = t + 0.6 + Math.random() * (2.4 - 1.4 * M.bassi);
    }
    sguardo.x += (sguardo.tx - sguardo.x) * 0.55; sguardo.y += (sguardo.ty - sguardo.y) * 0.55;

    // l'inquadratura dell'occhio: grande, che riempie lo schermo senza uscirne
    var Ew = 0.62, eyS = eyCentro(1);
    var zOcchio = Math.min(0.48 * W / (Ew * A), 0.42 * H / (0.56 * Ew * A));
    var exS = cx + 0.04 * Ew * A, eyPx = cy + eyS * A;

    var parla = fase.nome === 'canta' && typeof window.__voltoParla === 'function' ? window.__voltoParla() : null;
    if (parla) {
      // LA VOCE DI CHI PARLA (il montatore, modo voce): la bocca segue le sillabe, una per una; niente mosse, niente cambi
      BM.tipo = null;
      S.o += (parla.o - S.o) * 0.55; S.k += ((parla.k != null ? parla.k : 1.1) - S.k) * 0.3;
      S.g += (0 - S.g) * 0.2; S.e = 0; cam.Z += (1 - cam.Z) * 0.2;
    } else if (fase.nome === 'canta') {
      // una mossa nuova, sul colpo
      // un'espressione dopo l'altra, sempre sul battere
      if (!BM.tipo && M.colpo > 0.95 && ft > 0.6 && Math.random() < 0.75 + 0.25 * FOGA) { BM.tipo = M.drop ? 'urlo' : MOSSE[(Math.random() * MOSSE.length) | 0]; BM.t0 = t; BM.lato = Math.random() < 0.5 ? -1 : 1; BM.dur = BEAT.P * (BM.tipo === 'mastica' || BM.tipo === 'smorfia' || BM.tipo === 'sghignazza' || BM.tipo === 'denti' ? 4 : BM.tipo === 'ghigno' || BM.tipo === 'broncio' ? 3 : 2) * (1 + (1 - FOGA)); }
      if (M.drop && BM.tipo !== 'urlo') { BM.tipo = 'urlo'; BM.t0 = t; BM.dur = BEAT.P * 2; }
      var mo = mossa(t);
      if (mo.o != null) oCanto = mo.o;
      if (mo.k != null) kCanto = mo.k;
      S.o += (oCanto - S.o) * (BM.tipo ? 0.45 : 0.15); S.k += (kCanto - S.k) * (BM.tipo ? 0.35 : 0.15);
      S.g += (0 - S.g) * 0.2; S.e = 0; cam.Z += (1 - cam.Z) * 0.2;
      // dopo un po' (aspettando il battere) si spalanca e sale l'occhio, o si scompone in una figura; sul drop subito
      var battere = M.colpo > 0.95 || ft > fase.dura + 1.6;
      if (suona && ((ft > fase.dura && battere) || (M.drop && ft > 3))) {
        if (FIG && !M.drop && Math.random() < 0.2) scendi(t, null);
        else if (FIG && (M.drop || Math.random() < 0.5)) passa(t, null, sceltaFig(null), M.drop);
        else vai('apre', t, T.apre);
      }
    } else if (fase.nome === 'passa') {
      S.o += (oCanto - S.o) * 0.3; cam.Z = 1;
      if (ft >= fase.dura) {
        trasm.nome = trasm.B; M.mossa = FOGA < 0.35 ? (Math.random() < 0.6 ? 3 : 0) : (Math.random() * 4) | 0;   // sul lento si balla in onda
        var lento = 1 + (1 - FOGA) * 1.4;
        if (trasm.B) vai('figura', t, (4 + Math.random() * 5) * lento); else vai('canta', t, (7 + Math.random() * 7) * lento);
      }
    } else if (fase.nome === 'figura') {
      S.o += (oCanto - S.o) * 0.3;
      if (M.drop) M.mossa = (M.mossa + 1 + ((Math.random() * 3) | 0)) % 4;   // sul drop i ballerini cambiano passo
      var battere2 = M.colpo > 0.95 || ft > fase.dura + 1.6;
      if (!suona) passa(t, trasm.nome, null, false);
      else if ((ft > fase.dura && battere2) || (M.drop && ft > 2.5)) {
        // si passa a un'altra figura (piu' spesso) o si torna bocca
        if (!M.drop && Math.random() < 0.22) scendi(t, trasm.nome);
        else if (M.drop || Math.random() < 0.6) passa(t, trasm.nome, sceltaFig(trasm.nome), M.drop);
        else passa(t, trasm.nome, null, false);
      }
    } else if (fase.nome === 'scende') {
      S.o += (oCanto - S.o) * 0.3; cam.Z = 1;
      var span = H, fine = (SC.lista.length - 1) * span, dts2 = dt * 16.7 / 1000;
      if (M.colpo > 0.95) SC.tgt += span * (0.18 + 0.14 * FOGA);   // a scatti sul battere
      SC.tgt += dts2 * span * (0.05 + 0.08 * FOGA);                  // e piano fra un colpo e l'altro
      if (SC.tgt > fine) SC.tgt = fine;
      SC.off += (SC.tgt - SC.off) * 0.14;
      if (!suona || fine - SC.off < 1.5) {
        var ult = SC.lista[SC.lista.length - 1];
        trasm.nome = ult === 'bocca' ? null : ult; if (trasm.nome) trasm.ultimo = trasm.nome;
        var lento2 = 1 + (1 - FOGA) * 1.4;
        if (trasm.nome) vai('figura', t, (4 + Math.random() * 5) * lento2); else vai('canta', t, (7 + Math.random() * 7) * lento2);
      }
    } else if (fase.nome === 'apre') {
      var k = ft / T.apre;
      S.k = lerp(S.k, 1.4, 0.15);
      S.o = lerp(S.o, 1, liscio(0, 0.45, k) * 0.35 + 0.02) + (k < 0.5 && Math.random() < 0.25 ? (Math.random() - 0.5) * 0.06 : 0);
      if (S.o > 1) S.o = 1;
      S.g = liscio(0.35, 0.8, k);
      S.e = liscio(0.65, 1, k) * chiuso;
      if (ft >= T.apre) vai('entra', t, T.entra);
    } else if (fase.nome === 'entra') {
      S.o += (1 - S.o) * 0.3; S.g = 1; S.e = chiuso;
      var z = liscio(0, 1, ft / T.entra);
      cam.Z = Math.exp(Math.log(zOcchio) * z);
      if (ft >= T.entra) vai('occhio', t, (14 + Math.random() * 8) * (1 + (1 - FOGA) * 0.5));
    } else if (fase.nome === 'occhio') {
      S.o = 1; S.g = 1; S.e = (0.92 + 0.12 * M.alti) * chiuso;
      // sui colpi l'inquadratura da' uno strappo in avanti, poi torna
      cam.strappo += ((M.colpo > 0.9 ? 0.07 : 0) - cam.strappo) * (M.colpo > 0.9 ? 0.6 : 0.12);
      cam.Z = zOcchio * (1 + cam.strappo + 0.02 * Math.sin(t * 0.7));
      // sui colpi l'occhio salta in un altro punto, e ogni tanto si sdoppia (due, quattro) e poi torna uno
      if (M.colpo > 0.95 && ft > 0.8) {
        if (Math.random() < 0.35 + 0.3 * FOGA) { EYE.tx = (Math.random() - 0.5) * W * 0.3; EYE.ty = (Math.random() - 0.5) * H * 0.14; }
        if (Math.random() < 0.3 + 0.35 * FOGA) { var nn = EYE.target > 1 ? 1 : (Math.random() < 0.6 ? 2 : 4); EYE.target = nn; if (nn > 1) EYE.n = nn; }
      }
      // sul lento il movimento e' lento anche lui
      var vEye = 0.06 + 0.14 * FOGA;
      EYE.px += (EYE.tx - EYE.px) * vEye; EYE.py += (EYE.ty - EYE.py) * vEye;
      EYE.split += ((EYE.target > 1 ? 1 : 0) - EYE.split) * (0.08 + 0.17 * FOGA);
      if (ft >= fase.dura || !suona) vai('esce', t, T.esce);
    } else if (fase.nome === 'esce') {
      S.e = chiuso;
      EYE.tx = EYE.ty = 0; EYE.target = 1; EYE.px *= 0.85; EYE.py *= 0.85; EYE.split *= 0.8;
      var z2 = 1 - liscio(0, 1, ft / T.esce);
      cam.Z = Math.exp(Math.log(zOcchio) * z2);
      if (ft >= T.esce) vai('chiude', t, T.chiude);
    } else if (fase.nome === 'chiude') {
      var k2 = ft / T.chiude;
      S.e = 1 - liscio(0, 0.4, k2);
      S.g = 1 - liscio(0.25, 0.75, k2);
      S.o = lerp(1, oCanto, liscio(0.45, 1, k2)); S.k = lerp(1.4, kCanto, liscio(0.45, 1, k2));
      cam.Z = 1;
      if (ft >= T.chiude) vai('canta', t, 9 + Math.random() * 8);
    }
    S.ey = eyCentro(Math.min(1, S.o));
    cam.zx = exS; cam.zy = cy + S.ey * A;
    if (cam.Z < 1) cam.Z = 1;

    // la dissolvenza: respira lento (onde di ~20 s) e sale con la musica; quando inquadra l'occhio viene piu' avanti
    var onda = 0.5 + 0.5 * Math.sin(t * 0.31) * Math.sin(t * 0.13 + 1);
    var dentro = cl((cam.Z - 1) / 2);
    var tP = suona ? 0.62 + 0.18 * onda + 0.25 * energia + 0.1 * dentro : 0.3;
    presenza += (Math.min(0.95, tP) - presenza) * 0.04;
  }

  /* ---- LE IMMAGINI DIETRO: si vedono solo per un guasto ----
     Le foto, i video e la webcam di app.js restano al loro posto, ma spenti
     (body.rk-buio). Ogni tanto, e sui colpi, il segnale si rompe: per un
     attimo passano, a fette, spostate, coi colori sbagliati (body.rk-lampo). */
  var st = document.createElement('style');
  st.textContent =
    'body.rk-buio #content-container,body.rk-buio #song-bg,body.rk-buio #fixed-glitch-video,body.rk-buio #glitch-canvas{opacity:0!important;transition:opacity var(--rk-tr,0s)!important}' +
    'body.rk-buio.rk-lampo #content-container,body.rk-buio.rk-lampo #song-bg,body.rk-buio.rk-lampo #fixed-glitch-video{opacity:var(--rk-op,1)!important;clip-path:var(--rk-clip,none);filter:contrast(1.7) saturate(1.5) hue-rotate(var(--rk-hue,0deg))!important;translate:var(--rk-dx,0) 0;z-index:9!important;mix-blend-mode:screen!important}' +
    'body.rk-buio.rk-lampo #glitch-canvas{opacity:.8!important;clip-path:var(--rk-clip2,none)}';
  document.head.appendChild(st);
  document.body.classList.add('rk-buio');
  var L = { on: false, fino: 0, prossimo: 2, ultimo: 0 };
  function lampi(t, dt) {
    if (window.RK_TV) return;   // le immagini ora stanno nei televisori (tv.js): niente lampi a tutto schermo
    var suona = typeof guiElements !== 'undefined' && guiElements.audioElement && !guiElements.audioElement.paused;
    if (L.on && t > L.fino) { L.on = false; document.body.classList.remove('rk-lampo'); }
    var colpo = M.colpo > 0.95 && t - L.ultimo > 0.3 + (1 - FOGA) * 2.5 && Math.random() < 0.6 * (0.3 + 0.7 * FOGA);
    if (!L.on && suona && (t > L.prossimo || colpo)) {
      // tre misure: il lampo (un attimo), il colpo (mezza battuta), la sovrapposizione (qualche battuta, intera, coi neri tolti)
      var tipo = Math.random(), lungo = tipo < 0.3 + 0.55 * (1 - FOGA);   // sul lento quasi sempre la sovrapposizione lunga
      L.on = true; L.ultimo = t;
      L.fino = t + (lungo ? BEAT.P * (2 + ((Math.random() * 3) | 0)) : tipo < 0.65 ? BEAT.P * 0.5 : 0.08 + Math.random() * 0.15);
      L.prossimo = t + (0.8 + Math.random() * 2.2) * (1 + (1 - FOGA) * 2);
      document.body.style.setProperty('--rk-tr', FOGA < 0.45 && lungo ? (0.5 + (1 - FOGA) * 0.9).toFixed(2) + 's' : '0s');   // sul lento le immagini sfumano, non scattano
      var a = Math.random() * 70, b = Math.random() * (90 - a), a2 = Math.random() * 80;
      var B = document.body.style;
      B.setProperty('--rk-op', lungo ? (0.55 + Math.random() * 0.35).toFixed(2) : '1');
      B.setProperty('--rk-clip', lungo || Math.random() < 0.35 ? 'none' : 'inset(' + a.toFixed(0) + '% 0 ' + b.toFixed(0) + '% 0)');
      B.setProperty('--rk-clip2', 'inset(' + a2.toFixed(0) + '% 0 ' + (90 - a2).toFixed(0) + '% 0)');
      B.setProperty('--rk-dx', lungo ? '0px' : ((Math.random() - 0.5) * 60).toFixed(0) + 'px');
      B.setProperty('--rk-hue', (Math.random() < 0.5 ? 0 : (Math.random() * 360) | 0) + 'deg');
      document.body.classList.add('rk-lampo');
      // anche il volto si spezza: una banda grossa
      bande.push({ y0: (Math.random() * rows) | 0, y1: 0, dx: ((Math.random() - 0.5) * 30) | 0, fino: L.fino, c: Math.random() < 0.5 });
      var bb = bande[bande.length - 1]; bb.y1 = bb.y0 + 3 + ((Math.random() * 10) | 0);
    }
  }

  /* ---- la pittura nella griglia ---- */
  var bande = [];
  // sotto i simboli, il lucido: lo stesso colore sfocato (labbra bagnate, l'iride), mai sulla pelle
  function scrivi(j, R, G, B, sotto) {
    dat[j] = R > 1 ? 255 : R * 255; dat[j + 1] = G > 1 ? 255 : G * 255; dat[j + 2] = B > 1 ? 255 : B * 255; dat[j + 3] = 255;
    sdat[j] = dat[j]; sdat[j + 1] = dat[j + 1]; sdat[j + 2] = dat[j + 2]; sdat[j + 3] = sotto;
  }
  var OUT = new Float32Array(6);
  // un punto dello schermo -> [r,g,b,forza, fine, pelle], con lo zoom della camera
  var OF = new Float32Array(6), OF2 = new Float32Array(6);
  var CORTEO = { x: 0, lungo: 0, passo: 0.62, n: 7 };
  var TT = 0, DX = 0, DY = 0, SEME = 0;
  /* LA SCOMPOSIZIONE: dove va a prendere il colore questa casella, quando la cosa si rompe di a (0 intera, 1 a pezzi).
     Restituisce quanto resta forte (0: la casella e' vuota) e mette in DX, DY il punto da cui pescare. */
  function deforma(eff, sx, sy, a, hh) {
    DX = sx; DY = sy;
    if (!eff || a <= 0.001) return 1;
    var px = sx - cx, py = sy - cy, aa = a * a;
    switch (eff) {
      case 'esplode':   // coriandoli di codice: ogni simbolo vola per conto suo, lontano dal centro
        var sp = aa * (0.5 + hh * 2.2);
        DX = sx - px * sp - (hh - 0.5) * aa * W * 0.3; DY = sy - py * sp - (hs(hh * 91 + SEME) - 0.5) * aa * H * 0.3; return hh < 0.25 + 0.75 * (1 - a) ? 1 - a * 0.5 : 0;
      case 'fette':     // fette orizzontali che scorrono in versi opposti
        var band = Math.floor(sy / (cs * (2 + hs(SEME) * 3))), dir = band % 2 ? 1 : -1;
        DX = sx - dir * aa * W * (0.3 + hs(band + SEME) * 0.9); return 1 - a * 0.25;
      case 'pioggia':   // i simboli cadono (e poi risalgono al loro posto)
        DY = sy - aa * H * (0.15 + hh * 1.2); DX = sx + (hh - 0.5) * a * 24; return 1 - a * 0.35;
      case 'vortice':   // tutto gira, piu' forte al centro
        var r = Math.sqrt(px * px + py * py), ang = aa * 7 * (1 - Math.min(1, r / (Math.max(W, H) * 0.6))), c = Math.cos(ang), s2 = Math.sin(ang);
        DX = cx + px * c - py * s2; DY = cy + px * s2 + py * c; return 1;
      case 'blocchi':   // si staccano a blocchi, e qualcuno sparisce
        var bsz = cs * 6, bx = Math.floor(sx / bsz), by = Math.floor(sy / bsz), hb = hs(bx * 13.1 + by * 7.7 + SEME);
        if (hb < a * 0.65) return 0;
        DX = sx - (hs(hb * 31) - 0.5) * aa * W * 0.7; DY = sy - (hs(hb * 57) - 0.5) * aa * H * 0.7; return 1;
      case 'specchio':  // il caleidoscopio: la cosa si ripiega su se stessa
        if (hh < a * 1.3) {
          var r3 = Math.sqrt(px * px + py * py), an = Math.atan2(py, px), sg = Math.PI * 2 / trasm.specN, af = Math.abs((((an % sg) + sg) % sg) - sg / 2) + aa * 1.5;
          DX = cx + r3 * Math.cos(af); DY = cy + r3 * Math.sin(af);
        }
        return 1;
      case 'risucchio': // risucchiata in un punto
        var f = 1 + aa * 7 * (0.3 + hh); DX = cx + px * f; DY = cy + py * f; return 1 - a * 0.3;
      case 'zoom':      // ci si entra dentro
        var f2 = 1 / (1 + aa * 5); DX = cx + px * f2; DY = cy + py * f2; return 1 - a * 0.35;
      case 'onda':      // un'onda la attraversa
        DX = sx + Math.sin(sy * 0.025 + TT * 9 + SEME) * a * W * 0.18; DY = sy + Math.sin(sx * 0.02 + TT * 6) * a * H * 0.06; return 1;
    }
    return 1;
  }
  // il colore di una casella, da una sorgente: una figura, o (null) la bocca con l'occhio
  function sorgente(nome, sx, sy, hh) {
    if (nome) {
      FIG[nome].pinta((sx - cx) / FA, (sy - cy) / FA, hh, OF);
      OUT[0] = OF[0]; OUT[1] = OF[1]; OUT[2] = OF[2]; OUT[3] = OF[3] * 1.1; OUT[4] = OF[3] > 0.02 ? 1 : 0; OUT[5] = OF[5];   // le figure sempre col dettaglio fine, come le labbra
      return;
    }
    bocca(sx, sy, hh);
  }
  function campiona(sx, sy, hh) {
    var a, f, usaB, src;
    if (fase.nome === 'scende') {
      var yy = sy + SC.off, k = Math.floor(yy / H);
      if (k < 0 || k >= SC.lista.length) { OUT[3] = 0; OUT[4] = 0; OUT[5] = 0; return; }
      var nm = SC.lista[k];
      sorgente(nm === 'bocca' ? null : nm, sx, yy - k * H, hh);
      // fra una schermata e l'altra, una sottile linea di codice che scorre (il taglio fra i disegni)
      var d = yy - k * H;
      if (OUT[3] < 0.05 && (d < cs * 0.6 || d > H - cs * 0.6) && hh < 0.5) { OUT[0] = 0.3; OUT[1] = 0.9; OUT[2] = 0.5; OUT[3] = 0.35; OUT[4] = 0; OUT[5] = 0; }
      return;
    }
    if (fase.nome === 'passa') {
      // A si scompone (prima meta'), B si ricompone (seconda meta'); al centro le caselle si scambiano una a una
      var k = Math.min(1, (TT - fase.t0) / fase.dura), eff = trasm.eff; SEME = trasm.seme;
      if (eff === 'ballo') {
        // il corteo: dove la fila e' gia' passata c'e' B; le sagome nere bucano tutto, solo il contorno e la testa si accendono
        var fx = (sx - cx) / FA, fy = (sy - cy) / FA, Xc = CORTEO.x + CORTEO.lungo / 2 + (hh - 0.5) * 0.25;
        usaB = trasm.dir > 0 ? fx < Xc : fx > Xc;
        sorgente(usaB ? trasm.B : trasm.A, sx, sy, hh);
        FIG.corteo.pinta(fx, fy, hh, OF2);
        if (OF2[5] === 2) { OUT[3] = 0; OUT[4] = 0; OUT[5] = 0; return; }
        if (OF2[3] > 0.02 && !(OF2[5] === 1 && OUT[3] > 0.2)) { OUT[0] = OF2[0]; OUT[1] = OF2[1]; OUT[2] = OF2[2]; OUT[3] = OF2[3] * 1.1; OUT[4] = 1; OUT[5] = OF2[5]; }
        return;
      }
      if (eff === 'battuta') { usaB = hh < (Math.floor(k * 4) + (k > 0.999 ? 1 : 0)) / 4 * 1.02; a = 0; }   // a scatti, una battuta alla volta
      else if (eff === 'dissolvi') { usaB = hh < k * 1.15 - 0.075; a = 0; }
      else { usaB = k > 0.5 + (hh - 0.5) * 0.3; a = usaB ? cl(1 - (k - 0.5) * 2) : cl(k * 2); a = a * a * (3 - 2 * a); }
      src = usaB ? trasm.B : trasm.A;
      f = deforma(eff, sx, sy, a, hh);
      if (f <= 0) { OUT[3] = 0; OUT[4] = 0; OUT[5] = 0; return; }
      sorgente(src, DX, DY, hh); OUT[3] *= f;
      // dove la cosa si sta rompendo, i simboli si accendono; a meta' passaggio un lampo (il momento in cui si ricompone)
      var lampoK = Math.exp(-Math.pow((k - 0.5) / 0.07, 2)) * 0.45;
      if (OUT[3] > 0.02 && ((a > 0.15 && a < 0.85 && hh < 0.3) || lampoK > 0.05)) { var piu = (a > 0.15 && a < 0.85 && hh < 0.3 ? 0.4 : 0) + lampoK; OUT[0] = Math.min(1, OUT[0] + piu); OUT[1] = Math.min(1, OUT[1] + piu); OUT[2] = Math.min(1, OUT[2] + piu); }
      return;
    }
    if (trasm.nome) {
      // la figura in scena: sui colpi si scompone un attimo e si ricompone
      var sa = 0;
      if (scossa.eff && TT - scossa.t0 < scossa.dur) { var q = (TT - scossa.t0) / scossa.dur; sa = scossa.picco * (q < 0.25 ? q / 0.25 : Math.pow(1 - (q - 0.25) / 0.75, 2)); }
      SEME = scossa.seme;
      f = deforma(scossa.eff, sx, sy, sa, hh);
      if (f <= 0) { OUT[3] = 0; OUT[4] = 0; OUT[5] = 0; return; }
      sorgente(trasm.nome, DX, DY, hh); OUT[3] *= f;
      return;
    }
    bocca(sx, sy, hh);
  }
  function bocca(sx, sy, hh) {
    var Z = cam.Z;
    if (Z < 1.05) {
      // la mossa: la bocca si inclina, si stringe, pulsa coi bassi (si ruota il punto all'indietro)
      var mx = sx - cx, my = sy - cy, ct = Math.cos(-BM.tilt), st2 = Math.sin(-BM.tilt);
      var rx = (mx * ct - my * st2) / (BM.strz * BM.pulse), ry = (mx * st2 + my * ct) / BM.pulse;
      sx = cx + rx; sy = cy + ry - rx * BM.asym * 0.18;   // il ghigno storto: un angolo piu' su dell'altro
    } else if (EYE.split > 0.01 || EYE.px || EYE.py) {
      // l'occhio si sposta, e si sdoppia (due o quattro, piu' piccoli)
      sx -= EYE.px; sy -= EYE.py;
      var sp = EYE.split, scS = 1 - (EYE.n === 4 ? 0.5 : 0.42) * sp;
      var dxS = sp * W * (EYE.n === 4 ? 0.22 : 0.25), dyS = EYE.n === 4 ? sp * H * 0.23 : 0;
      var ccx = cx + (sx < cx ? -dxS : dxS), ccy = cy + (EYE.n === 4 ? (sy < cy ? -dyS : dyS) : 0);
      sx = cx + (sx - ccx) / scS; sy = cy + (sy - ccy) / scS;
    }
    var xx = (cam.zx + (sx - cam.zx) / Z - cx) / A, yy = (cam.zy + (sy - cam.zy) / Z - cy) / A;
    var q = PT.bocca(xx, yy, S, hh, sguardo.x, sguardo.y);
    var k = q.pelle ? 0.3 : 1.12;
    OUT[0] = q.P[0]; OUT[1] = q.P[1]; OUT[2] = q.P[2]; OUT[3] = q.P[3] * k; OUT[4] = q.fine ? 1 : 0; OUT[5] = q.pelle ? 1 : 0;
    // i fili di codice che escono dalla bocca e si aggrappano ai bordi (sopra la pelle, sotto le labbra)
    if (FILI.on && (q.pelle || OUT[3] < 0.35)) {
      var fi = (sx / (cs / 2)) | 0, fj = (sy / (cs / 2)) | 0;
      if (fi >= 0 && fj >= 0 && fi < FW && fj < FH) {
        var v = TG[fj * FW + fi];
        if (v > 0.03) {
          var ss = TSS[fj * FW + fi], rr = 1 - ss;   // vicino alla bocca rosso come le labbra, poi verde di codice
          var lu = (0.45 + 0.55 * v) * (hh < 0.12 ? 1.4 : 1);
          OUT[0] = (0.95 * rr + 0.3 * ss) * lu; OUT[1] = (0.14 * rr + 0.95 * ss) * lu; OUT[2] = (0.1 * rr + 0.5 * ss) * lu;
          OUT[3] = (0.55 + 0.45 * v) * FILI.on; OUT[4] = 1; OUT[5] = 0;
        }
      }
    }
  }

  /* I FILI DI CODICE: dagli angoli e dal bordo delle labbra partono tentacoli che si allungano fino ai
     lati dello schermo e ci si aggrappano (in fondo si aprono in tre dita). Ondeggiano, si allungano
     coi bassi, frustano sui colpi. Si disegnano ogni fotogramma su una griglia fine (mezza casella). */
  var FW, FH, TG, TSS, FILI = { on: 0, ext: 0.6, frusta: 0 };   // (FW..TSS si riempiono in misura(): qui solo dichiarati, senza rimetterli a zero)
  var PART = [   // [x, y sulla bocca (y: 0 angoli, -1 labbro di sopra, 1 di sotto), dove si aggrappa: lato, posizione lungo il lato]
    [-1, 0, 'l', 0.18], [-1, 0, 'l', 0.86], [1, 0, 'r', 0.2], [1, 0, 'r', 0.84],
    [-0.75, -1, 't', 0.1], [-0.3, -1, 't', 0.36], [0.3, -1, 't', 0.62], [0.75, -1, 't', 0.9],
    [-0.6, 1, 'b', 0.16], [0.1, 1, 'b', 0.52], [0.65, 1, 'b', 0.86]
  ];
  function timbra(px, py, r, sv) {
    var c2 = cs / 2, i0 = Math.max(0, ((px - r) / c2) | 0), i1 = Math.min(FW - 1, ((px + r) / c2) | 0), j0 = Math.max(0, ((py - r) / c2) | 0), j1 = Math.min(FH - 1, ((py + r) / c2) | 0);
    for (var j = j0; j <= j1; j++) for (var i = i0; i <= i1; i++) {
      var dx = (i + 0.5) * c2 - px, dy = (j + 0.5) * c2 - py, d = Math.sqrt(dx * dx + dy * dy);
      if (d < r) { var v = 1 - d / r, k = j * FW + i; if (v > TG[k]) { TG[k] = v; TSS[k] = sv; } }
    }
  }
  function fili(t) {
    var vuole = (fase.nome === 'canta' || fase.nome === 'apre' || fase.nome === 'chiude' || (fase.nome === 'passa' && (!trasm.A || !trasm.B))) && cam.Z < 1.05 ? 1 : 0;
    FILI.on += (vuole - FILI.on) * 0.08;
    if (FILI.on < 0.02 || !TG) { FILI.on = Math.max(0, FILI.on); return; }
    TG.fill(0);
    FILI.ext += ((0.55 + 0.45 * Math.min(1, M.piena * 1.6 + M.bassi * 0.5)) - FILI.ext) * 0.05;
    FILI.frusta += ((M.colpo > 0.9 ? 1 : 0) - FILI.frusta) * (M.colpo > 0.9 ? 0.7 : 0.08);
    var o = Math.min(1, S.o);
    FILI.fase = (FILI.fase || 0) + (FILI.ult ? Math.min(0.1, t - FILI.ult) : 0) * (2.4 + 2 * M.bassi) * (0.35 + 0.65 * FOGA); FILI.ult = t;   // sul lento ondeggiano piano
    for (var n = 0; n < PART.length; n++) {
      var P = PART[n], u = P[0];
      // da dove parte, sul bordo esterno delle labbra
      var ly = P[1] === 0 ? -S.k * 0.17 * (1 - 0.45 * o) + 0.02 : P[1] < 0 ? -0.36 - 0.48 * o : 0.4 + 0.6 * o;
      var x0 = cx + u * A * (P[1] === 0 ? 0.98 : 1), y0 = cy + ly * A * (P[1] === 0 ? 1 : 1 - Math.abs(u) * 0.35);
      // dove si aggrappa
      var x3, y3, nx, ny;
      if (P[2] === 'l') { x3 = 2; y3 = H * P[3]; nx = -1; ny = 0; } else if (P[2] === 'r') { x3 = W - 2; y3 = H * P[3]; nx = 1; ny = 0; }
      else if (P[2] === 't') { x3 = W * P[3]; y3 = 2; nx = 0; ny = -1; } else { x3 = W * P[3]; y3 = H - 2; nx = 0; ny = 1; }
      var Lx = x3 - x0, Ly = y3 - y0, L = Math.sqrt(Lx * Lx + Ly * Ly) || 1;
      // le maniglie della curva: esce dalla bocca verso fuori, arriva al bordo di traverso
      var ox = P[1] === 0 ? u : u * 0.3, oy = P[1];
      var x1 = x0 + ox * L * 0.35, y1 = y0 + oy * L * 0.35, x2 = x3 - nx * L * 0.3 + (P[2] === 'l' || P[2] === 'r' ? 0 : (u > 0 ? -1 : 1) * L * 0.15), y2 = y3 - ny * L * 0.3 + (P[2] === 't' || P[2] === 'b' ? 0 : (P[3] < 0.5 ? 1 : -1) * L * 0.15);
      var ext = Math.min(1, FILI.ext + 0.05 * Math.sin(t * 0.7 + n * 1.3)), passi = Math.max(8, (L * ext / (cs * 0.35)) | 0);
      var amp = A * (0.05 + 0.05 * M.bassi + 0.12 * FILI.frusta * FOGA), ph = n * 1.9, r0 = A * 0.045, r1 = A * 0.012;
      var px = x0, py = y0;
      for (var k = 0; k <= passi; k++) {
        var sv = k / passi * ext, iv = 1 - sv;
        var bx = iv * iv * iv * x0 + 3 * iv * iv * sv * x1 + 3 * iv * sv * sv * x2 + sv * sv * sv * x3;
        var by = iv * iv * iv * y0 + 3 * iv * iv * sv * y1 + 3 * iv * sv * sv * y2 + sv * sv * sv * y3;
        // l'onda, perpendicolare alla direzione, nulla agli estremi
        var dx = bx - px, dy = by - py, dl = Math.sqrt(dx * dx + dy * dy) || 1;
        FILI.fase = (FILI.fase || 0);
        var w = Math.sin(sv * 9 - FILI.fase + ph) * amp * Math.sin(Math.PI * Math.min(1, sv / Math.max(0.3, ext)));
        var qx = bx - dy / dl * w, qy = by + dx / dl * w;
        timbra(qx, qy, r0 + (r1 - r0) * sv * (1 + 0.6 * FILI.frusta * Math.sin(sv * 20 - t * 12)), sv);
        px = bx; py = by;
      }
      // in fondo, quando arriva al bordo: tre dita che si aprono e si aggrappano
      if (ext > 0.93) {
        var stretta = (ext - 0.93) / 0.07;
        for (var d = -1; d <= 1; d++) {
          var tx = nx !== 0 ? 0 : 1, ty = nx !== 0 ? 1 : 0;   // lungo il lato
          for (var kk = 0; kk <= 6; kk++) {
            var f = kk / 6 * stretta;
            timbra(x3 - nx * A * 0.06 * (1 - f) + tx * d * A * 0.09 * f + Math.sin(t * 3 + d + n) * 1.5, y3 - ny * A * 0.06 * (1 - f) + ty * d * A * 0.09 * f, r1 * 1.4, 1);
          }
        }
      }
    }
  }

  var t0 = performance.now(), ultimo = 0, tPrima = 0, SPESA = { ms: 0 };
  function disegna(now) {
    requestAnimationFrame(disegna);
    var visibile = acceso && box.style.display !== 'none' && !document.hidden;
    if (!visibile) { if (cv.style.opacity !== '0') cv.style.opacity = '0'; return; }
    if (now - ultimo < (debole || calmo ? 50 : 33)) return;
    ultimo = now;
    var tMis = performance.now();
    var t = (now - t0) / 1000, dt = Math.min(3, (now - (tPrima || now)) / 16.7 || 1); tPrima = now;
    var en = ascolta(dt), dts = dt * 16.7 / 1000;
    TT = t;
    if (colpoVero(t)) M.colpo = 1;   // i colpi veri (cassa, rullante, attacchi) valgono come quelli dei bassi
    var adesso = note(t, dts);
    pennello(adesso, dts);
    for (var nn = 0; nn < adesso.length; nn++) BALLO.v += 0.35 + 0.6 * adesso[nn].f;   // le figure fanno un passo su ogni nota, non solo sui colpi
    M.nota = NOTA.tutte; M.altezza = NOTA.p;
    /* IL TEMPO DELLA MUSICA. La battuta si stima dagli intervalli fra i colpi dei bassi (riportati fra
       0,33 e 1 s, la mediana); il passo del ballo avanza di uno a battuta e si riallinea su ogni colpo.
       Il drop: quando l'energia veloce supera di molto quella lenta (la musica esplode). */
    M.drop = 0;
    BEAT.fast += (en - BEAT.fast) * 0.15; BEAT.slow += (en - BEAT.slow) * 0.006;
    while (BEAT.colpi.length && t - BEAT.colpi[0] > 8) BEAT.colpi.shift();
    var densita = BEAT.colpi.length / 8;                                   // colpi al secondo
    var fogaQ = cl((densita - 0.7) / 2.3) * 0.65 + cl((0.8 - BEAT.P) / 0.4) * 0.2 + cl(BEAT.fast * 1.6) * 0.15;
    FOGA += (fogaQ - FOGA) * 0.015; M.foga = FOGA;
    if (M.colpo > 0.95 && t - BALLO.ult > 0.22) {
      var iv = t - BALLO.ult;
      if (iv < 2.4) { while (iv < 0.33) iv *= 2; while (iv > 1.0) iv /= 2; BEAT.iv.push(iv); if (BEAT.iv.length > 14) BEAT.iv.shift(); var so = BEAT.iv.slice().sort(function (x, y) { return x - y; }); BEAT.P += (so[so.length >> 1] - BEAT.P) * 0.3; }
      BEAT.colpi.push(t);
      BALLO.ult = t; M.passo = (M.passo || 0) + (Math.round(M.passo || 0) - (M.passo || 0)) * 0.6; BALLO.v += 1.2 + 2.4 * FOGA;   // sul lento il salto e' appena un respiro
      if (BEAT.fast > BEAT.slow * 1.35 + 0.04 && BEAT.fast > 0.28 && t - BEAT.ultDrop > 7) { M.drop = 1; BEAT.ultDrop = t; }
      // la figura in scena si scompone un attimo, sul colpo (non sempre: piu' spesso quando i bassi pestano)
      if (trasm.nome && fase.nome === 'figura' && t - scossa.t0 > 0.35 + (1 - FOGA) * 2 && Math.random() < (0.3 + 0.5 * M.bassi) * (0.25 + 0.75 * FOGA)) {
        var lsc = FOGA < 0.4 ? ['onda', 'vortice', 'specchio', 'zoom'] : EFF_SCOSSA;
        scossa.eff = lsc[(Math.random() * lsc.length) | 0]; scossa.t0 = t; scossa.dur = Math.min(0.6 + (1 - FOGA) * 1.6, BEAT.P * (0.5 + Math.random() * 0.5) * (1 + (1 - FOGA) * 2));
        scossa.picco = (0.2 + 0.45 * M.bassi + (Math.random() < 0.15 ? 0.3 : 0)) * (0.45 + 0.55 * FOGA); scossa.seme = Math.random() * 100;
      }
    }
    M.passo = (M.passo || 0) + dts / BEAT.P; M.battuta = BEAT.P;
    BALLO.v += (-BALLO.y * 70 - BALLO.v * 9) * dts; BALLO.y += BALLO.v * dts;
    M.salto = BALLO.y > 0 ? Math.min(1, BALLO.y) : 0; M.dalColpo = t - BALLO.ult;
    anima(t, dt, en);
    if (FIG) {   // le figure in gioco si preparano (quella in scena, e le due del passaggio)
      var fatte = {};
      [trasm.nome, trasm.A, trasm.B].forEach(function (n) { if (n && !fatte[n] && (n === trasm.nome || fase.nome === 'passa')) { fatte[n] = 1; FIG[n].prepara(t, M); } });
      if (fase.nome === 'scende') SC.lista.forEach(function (n) { if (n !== 'bocca' && !fatte[n] && FIG[n]) { fatte[n] = 1; FIG[n].prepara(t, M); } });
      if (fase.nome === 'passa' && trasm.eff === 'ballo' && FIG.corteo) {
        // la fila attraversa lo schermo da un lato all'altro, in tutto il passaggio
        var Wu = W / 2 / Math.max(1, FA0()), kc = Math.min(1, (t - fase.t0) / fase.dura);
        CORTEO.lungo = (CORTEO.n - 1) * CORTEO.passo;
        var da = -Wu - CORTEO.lungo - 0.6, aa = Wu + 0.6;
        CORTEO.x = trasm.dir > 0 ? da + (aa - da) * kc : aa - (aa - da) * kc;
        M.corteoX = CORTEO.x; M.corteoPasso = CORTEO.passo;
        FIG.corteo.prepara(t, M);
      }
      FA = FA0() * (1 + 0.03 * M.bassi + 0.05 * NOTA.tutte + (M.colpo > 0.9 ? 0.03 : 0));   // respira su ogni nota
    }
    lampi(t, dt);
    fili(t);
    cv.style.opacity = presenza.toFixed(3);   // il volto resta: le immagini gli passano sopra, col nero tolto

    // le bande del glitch, piu' fitte sui colpi e mentre la camera si muove
    var muove = fase.nome === 'entra' || fase.nome === 'esce' || fase.nome === 'apre';
    if (!calmo && Math.random() < (0.04 + 0.25 * M.colpo + (muove ? 0.12 : 0)) * (0.25 + 0.75 * FOGA)) {
      var y0 = (Math.random() * rows) | 0;
      bande.push({ y0: y0, y1: y0 + 1 + ((Math.random() * (2 + 6 * M.colpo)) | 0), dx: ((Math.random() - 0.5) * (6 + 20 * M.colpo)) | 0, fino: t + 0.05 + Math.random() * 0.12, c: Math.random() < 0.5 });
    }
    for (var b = bande.length - 1; b >= 0; b--) if (bande[b].fino < t) bande.splice(b, 1);

    // 1 · ogni casella chiede il colore; se e' un dettaglio (labbra, denti, occhio), lo chiede quattro volte
    var W2 = cols * 2, q4 = cs / 4;
    sdat.fill(0);
    for (var r = 0; r < rows; r++) {
      var cb = -1;
      for (var bi = 0; bi < bande.length; bi++) { var B = bande[bi]; if (r >= B.y0 && r < B.y1) cb = B.c ? 1 : 0; }
      var sy = r * cs + cs / 2;
      for (var q = 0; q < cols; q++) {
        var i = r * cols + q, sx = q * cs + cs / 2, hh = h3[i];
        var j0 = ((r * 2) * W2 + q * 2) * 4;
        campiona(sx, sy, hh);
        fin4[i] = 0; alfa[i * 4] = 0;
        PIENO[i] = OUT[3] > 0.05 ? 1 : 0;
        if (OUT[3] <= 0.02) continue;
        // quanto di questa casella hanno gia' dipinto le note; e il lampo bianco dell'attacco
        var lu = FANTASMA + (1 - FANTASMA) * LUCE[i], at = ATT[i];
        if (OUT[4] && !debole) {
          fin4[i] = 1;
          for (var sub = 0; sub < 4; sub++) {
            campiona(sx + ((sub & 1) ? q4 : -q4), sy + ((sub & 2) ? q4 : -q4), (hh + sub * 0.37) % 1);
            var R = OUT[0] + (1 - OUT[0]) * at * 0.85, G = OUT[1] + (1 - OUT[1]) * at * 0.85, Bb = OUT[2] + (1 - OUT[2]) * at * 0.85;
            OUT[3] = OUT[3] * lu + at * 0.5;
            if (cb >= 0) { if (cb) { R *= 0.3; G = G * 0.6 + 0.3; Bb = 0.95; } else { R = 1; G *= 0.4; Bb *= 0.3; } }
            scrivi(j0 + ((sub & 2) ? W2 * 4 : 0) + ((sub & 1) ? 4 : 0), R, G, Bb, OUT[5] ? 0 : 100 * cl(OUT[3]));
            alfa[i * 4 + sub] = OUT[3];
          }
          continue;
        }
        var Rr = OUT[0] + (1 - OUT[0]) * at * 0.85, Gg = OUT[1] + (1 - OUT[1]) * at * 0.85, Bc = OUT[2] + (1 - OUT[2]) * at * 0.85;
        OUT[3] = OUT[3] * lu + at * 0.5;
        if (cb >= 0) { if (cb) { Rr *= 0.3; Gg = Gg * 0.6 + 0.3; Bc = 0.95; } else { Rr = 1; Gg *= 0.4; Bc *= 0.3; } }
        var so = OUT[5] ? 0 : 70 * cl(OUT[3]);
        scrivi(j0, Rr, Gg, Bc, so); scrivi(j0 + 4, Rr, Gg, Bc, so); scrivi(j0 + W2 * 4, Rr, Gg, Bc, so); scrivi(j0 + W2 * 4 + 4, Rr, Gg, Bc, so);
        alfa[i * 4] = OUT[3];
      }
    }
    cctx.putImageData(img, 0, 0); sctx.putImageData(simg, 0, 0);

    // 2 · i simboli, bianchi, poi colorati col colore della loro casella
    gctx.globalCompositeOperation = 'source-over'; gctx.globalAlpha = 1;
    gctx.clearRect(0, 0, gl.width, gl.height);
    var vel = 0.25;   // i simboli quasi fermi: li riscrivono le note (il pennello)
    for (var r2 = 0; r2 < rows; r2++) {
      var dxr = 0;
      for (var bj = 0; bj < bande.length; bj++) { var B2 = bande[bj]; if (r2 >= B2.y0 && r2 < B2.y1) dxr = B2.dx; }
      for (var q2 = 0; q2 < cols; q2++) {
        var ii = r2 * cols + q2, px0 = (q2 + dxr) * gs, py0 = r2 * gs, cg = (t * vel * h2[ii] + h3[ii] * 7) | 0;
        if (fin4[ii]) {
          for (var s2 = 0; s2 < 4; s2++) {
            var a4 = alfa[ii * 4 + s2]; if (a4 <= 0.03) continue;
            gctx.globalAlpha = a4 > 1 ? 1 : a4;
            gctx.drawImage(atlP, ((h1[ii * 4 + s2] + cg) % NG) * gh, 0, gh, gh, px0 + ((s2 & 1) ? gh : 0), py0 + ((s2 & 2) ? gh : 0), gh, gh);
          }
          continue;
        }
        var a = alfa[ii * 4]; if (a <= 0.03) continue;
        a *= 1.1; gctx.globalAlpha = a > 1 ? 1 : a;
        gctx.drawImage(atl, ((h1[ii * 4] + cg) % NG) * gs, 0, gs, gs, px0, py0, gs, gs);
      }
    }
    gctx.globalAlpha = 1; gctx.globalCompositeOperation = 'source-in'; gctx.imageSmoothingEnabled = false;
    gctx.drawImage(col, 0, 0, gl.width, gl.height);
    gctx.globalCompositeOperation = 'source-over';

    // 3 · il lucido, i simboli, e un alone che li fa brillare (piu' forte sui colpi)
    c.clearRect(0, 0, cv.width, cv.height);
    var sc = cv.width / W, ww = cols * cs * sc, hh2 = rows * cs * sc;
    c.imageSmoothingEnabled = true;
    c.drawImage(sot, 0, 0, ww, hh2);
    c.drawImage(gl, 0, 0, ww, hh2);
    if (!debole) {
      actx.clearRect(0, 0, alone.width, alone.height);
      actx.drawImage(gl, 0, 0, alone.width, alone.height);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 + 0.4 * M.bassi;
      c.drawImage(alone, 0, 0, ww, hh2);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    SPESA.ms = SPESA.ms * 0.9 + (performance.now() - tMis) * 0.1;
  }
  requestAnimationFrame(disegna);
  // per le prove: lo stato, e salta(fase) per vedere subito il pezzo dell'occhio
  window.__volto = { SC: SC, scendi: function (da) { scendi((performance.now() - t0) / 1000, da || null); }, NOTA: NOTA, S: S, M: M, cam: cam, fase: fase, trasm: trasm, BEAT: BEAT, spesa: SPESA, BM: BM, EYE: EYE, get foga() { return FOGA; },
    salta: function (n, fig) { var t = (performance.now() - t0) / 1000; if (n === 'figura') { trasm.nome = trasm.ultimo = fig; vai('figura', t, 12); } else vai(n || 'apre', t, T[n] || 12); },
    passa: function (A, B, eff) { passa((performance.now() - t0) / 1000, A, B, false); if (eff) { trasm.eff = eff; if (eff === 'ballo') fase.dura = Math.max(fase.dura, 4); } } };

})();
