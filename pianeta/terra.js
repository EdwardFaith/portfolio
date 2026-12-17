/* ============================================================
   IL PIANETA — LA TERRA (terra.js)
   Il mondo in memoria, come nasce, e come cambia.

   Il pianeta è un anello di 8000 × 720 blocchi (P.LW × P.LH): due
   strati (davanti e il muro di fondo) e i liquidi (il mare nero, il
   latte, il sangue). Nasce da un seme, sempre uguale a sé stesso:
   quello che si salva è solo il seme e quello che è stato cambiato
   (scavato, costruito), più i liquidi, che si muovono da soli.

   IL MONDO NASCE A PEZZI. Tutto insieme costerebbe secondi (sul
   telefono, molti). Allora:
     · all'inizio si calcola solo la linea della superficie (W.alto) e
       dove stanno la metro e il risveglio: pochi millisecondi;
     · la regione dove sei, e quelle accanto, nascono subito
       (W.assicura); le altre nascono mentre giochi, un pezzo per
       fotogramma, dalla più vicina alla più lontana (W.lavora);
     · ogni regione nasce in due tempi: la roccia, colonna per colonna
       (terreno), e poi le sue costruzioni tutte insieme (finisci).
       Le costruzioni non escono mai dalla propria regione: così
       l'ordine in cui le regioni nascono non cambia il mondo;
     · quando una regione è nata le si rimettono addosso i cambiamenti
       salvati (scavi, muri, liquidi, casse aperte).

   IL GIRO, da ovest a est (e poi si ricomincia): diciassette regioni.
     mare nero · spiaggia di cenere (LA METRO) · palude delle bambole ·
     bosco rosso (il nido del ragno) · foresta di capelli · campi di
     grano bianco · rovine (il tempio) · LUCIDUS CITY · città allagata ·
     luna park spento · fabbriche Latte Materno · valle del latte
     ghiacciato · deserto dei televisori · balena spiaggiata · cimitero
     delle antenne · montagne dei denti · piana di cenere.
   SOTTO, a strati: cantine, fogne, miniere, la città sepolta, il lago,
   lo stomaco, la cameretta. In fondo, l'inchiostro.
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, B = P.B, D = B.def, ID = B.id;
  var TS = P.TS, LW = P.LW, LH = P.LH;
  var N = LW * LH;

  var W = P.W = {
    seme: 1,
    fgA: new Uint8Array(N),
    bgA: new Uint8Array(N),
    lq: new Uint8Array(N),   /* quanto liquido: 0..8 */
    lt: new Uint8Array(N),   /* che liquido: 1 mare, 2 latte, 3 sangue */
    alto: new Int16Array(LW), /* dove stava la superficie quando è nato */
    casse: {},               /* indice → { liv, bioma, c: contenuto } */
    luoghi: {},
    diff: { fg: {}, bg: {} }
  };
  var fgA = W.fgA, bgA = W.bgA, lq = W.lq, lt = W.lt;

  W.idx = function (x, y) { return y * LW + u.giraT(x); };
  W.fg = function (x, y) {
    if (y < 0) return 0;
    if (y >= LH) return 19;
    return fgA[y * LW + u.giraT(x)];
  };
  W.bg = function (x, y) {
    if (y < 0) return 0;
    if (y >= LH) return 19;
    return bgA[y * LW + u.giraT(x)];
  };
  W.liq = function (x, y) {
    if (y < 0 || y >= LH) return 0;
    return lq[y * LW + u.giraT(x)];
  };
  W.liqT = function (x, y) {
    if (y < 0 || y >= LH) return 0;
    return lt[y * LW + u.giraT(x)];
  };
  W.solido = function (x, y) { return B.solido(W.fg(x, y)); };
  /* in pixel di mondo */
  W.tAt = function (px) { return Math.floor(px / TS); };

  /* ============================================================
     LE REGIONI — diciassette tratti in fila sull'anello
     w     quanto è larga su un giro di 8000 (si riscala col giro)
     fam   la "famiglia" vecchia a cui somiglia: i fogli che non
           conoscono ancora la regione (mostri, sagome lontane) la
           trattano come quella
     acqua il mare nero ci entra
     col   il colore sulla striscia della mappa
     ============================================================ */
  var BIOMI = W.BIOMI = [
    { id: "mare", w: 420, nome: "il mare nero", fam: "mare", acqua: 1, col: "#1c2830" },
    { id: "spiaggia", w: 380, nome: "la spiaggia di cenere", fam: "spiaggia", col: "#6a665c" },
    { id: "palude", w: 420, nome: "la palude delle bambole", fam: "bosco", acqua: 1, col: "#2e2a22" },
    { id: "bosco", w: 520, nome: "il bosco rosso", fam: "bosco", col: "#6a1612" },
    { id: "capelli", w: 420, nome: "la foresta di capelli", fam: "bosco", col: "#2a1a1c" },
    /* le altre tre città: lo stesso modo di fare le case, un'altra impostazione (citta.js) */
    { id: "biblos", w: 700, nome: "Biblos, la città di carta", fam: "citta", col: "#d8ccac", citta: 1 },
    { id: "grano", w: 440, nome: "i campi di grano bianco", fam: "piana", col: "#b8b29c" },
    { id: "rovine", w: 440, nome: "le rovine", fam: "rovine", col: "#8a7a5a" },
    { id: "citta", w: 1100, nome: "Lucidus City", fam: "citta", col: "#a8a090", citta: 1 },
    { id: "allagata", w: 480, nome: "la città allagata", fam: "mare", acqua: 1, col: "#243440" },
    { id: "lunapark", w: 400, nome: "il luna park spento", fam: "citta", col: "#5a2a4a" },
    { id: "fabbriche", w: 520, nome: "le fabbriche Latte Materno", fam: "fabbriche", col: "#5a5e4a" },
    { id: "ghiaccio", w: 440, nome: "la valle del latte ghiacciato", fam: "piana", col: "#d8d4c8" },
    { id: "televisori", w: 460, nome: "il deserto dei televisori", fam: "piana", col: "#4a5a5c" },
    { id: "partita", w: 700, nome: "Nuova Partita", fam: "citta", col: "#3a6ad8", citta: 1 },
    { id: "balena", w: 400, nome: "la balena spiaggiata", fam: "piana", col: "#3a3436" },
    { id: "antenne", w: 400, nome: "il cimitero delle antenne", fam: "fabbriche", col: "#3a3e4a" },
    { id: "veglia", w: 700, nome: "Veglia, la città che non dorme", fam: "citta", col: "#e8d8a0", citta: 1 },
    { id: "denti", w: 440, nome: "le montagne dei denti", fam: "rovine", col: "#cfc4a0" },
    { id: "piana", w: 320, nome: "la piana di cenere", fam: "piana", col: "#8a7448" }
  ];
  (function () {
    var tot = 0, acc = 0, i;
    for (i = 0; i < BIOMI.length; i++) tot += BIOMI[i].w;
    for (i = 0; i < BIOMI.length; i++) {
      var b = BIOMI[i];
      b.i = i;
      b.x0 = acc;
      acc = i === BIOMI.length - 1 ? LW : Math.round((acc + b.w * LW / tot) / 2) * 2;
      b.x1 = acc;
      b.w = b.x1 - b.x0;
    }
  })();
  W.BIOMA = {};
  BIOMI.forEach(function (b) { W.BIOMA[b.id] = b; });

  /* quale regione: una tabella per colonna, così chi genera la roccia
     non cerca ogni volta */
  var regioneDi = new Uint8Array(LW);
  BIOMI.forEach(function (b) { for (var x = b.x0; x < b.x1; x++) regioneDi[x] = b.i; });
  function biomaDi(x) { return BIOMI[regioneDi[u.giraT(Math.floor(x))]]; }
  W.regione = biomaDi;
  W.bioma = function (tx) { return biomaDi(tx).id; };
  W.biomaNome = function (tx) { return biomaDi(tx).nome; };
  /* per i fogli che conoscono solo le sette terre di prima */
  W.famiglia = function (tx) { return biomaDi(tx).fam; };
  W.fam = function (id) { var b = W.BIOMA[id]; return b ? b.fam : id; };
  /* per il cielo: in che bioma si è, il prossimo, e quanto si è vicini
     al confine (k va da 0 a 1 negli ultimi SFUMA blocchi) */
  var SFUMA = 36;
  W.biomaK = function (tx) {
    tx = u.giraT(tx);
    var b = biomaDi(tx), i = BIOMI.indexOf(b);
    var prossimo = BIOMI[(i + 1) % BIOMI.length], prima = BIOMI[(i + BIOMI.length - 1) % BIOMI.length];
    if (tx > b.x1 - SFUMA / 2) return { a: b.id, b: prossimo.id, k: (tx - (b.x1 - SFUMA / 2)) / SFUMA };
    if (tx < b.x0 + SFUMA / 2) return { a: prima.id, b: b.id, k: 0.5 + (tx - b.x0) / SFUMA };
    return { a: b.id, b: b.id, k: 0 };
  };

  /* il livello del mare (riga), e la forma di ogni regione.
     Sopra il mare ci sono più di duecento righe di cielo: i tetti, le
     gru, le isole sospese e, in cima, la pupilla (verranno). Le forme
     sono scritte rispetto al mare: base 0 = a pelo d'acqua, base
     positiva = sotto (il mare ci entra), negativa = più in alto. */
  var MARE = W.MARE = Math.round(LH * 0.37);
  var FORMA = {
    mare: { base: 30, amp: 8, cella: 35 },
    spiaggia: { base: -2, amp: 3, cella: 25 },
    palude: { base: 1.5, amp: 2.5, cella: 18 },
    bosco: { base: -5, amp: 9, cella: 28 },
    capelli: { base: -9, amp: 12, cella: 40 },
    grano: { base: -4, amp: 4, cella: 50 },
    rovine: { base: -7, amp: 7, cella: 20 },
    citta: { base: -4, amp: 0.6, cella: 50 },
    biblos: { base: -5, amp: 0.6, cella: 50 },
    partita: { base: -4, amp: 0.6, cella: 50 },
    veglia: { base: -6, amp: 0.6, cella: 50 },
    allagata: { base: 10, amp: 1.2, cella: 50 },
    lunapark: { base: -4, amp: 2, cella: 40 },
    fabbriche: { base: -2, amp: 1.5, cella: 50 },
    ghiaccio: { base: -8, amp: 10, cella: 40 },
    televisori: { base: -4, amp: 9, cella: 25 },
    balena: { base: -4, amp: 3, cella: 50 },
    antenne: { base: -8, amp: 8, cella: 30 },
    denti: { base: -42, amp: 36, cella: 45 },
    piana: { base: -3, amp: 7, cella: 35 }
  };
  function altezzaPura(x, id, s) {
    var f = FORMA[id];
    var n = u.rumore1(x, f.cella, s + 3) * 0.7 + u.rumore1(x, f.cella / 5, s + 9) * 0.3;
    return MARE + f.base + (n - 0.5) * 2 * f.amp;
  }

  /* GLI STRATI, dall'alto verso il fondo. Le righe sono frazioni di
     quello che c'è fra il mare e l'inchiostro, così reggono anche se
     il mondo è più basso o più alto */
  var STRATI = W.STRATI = [
    { id: "cantine", nome: "le cantine e i rifugi", k: 0.11 },
    { id: "fogne", nome: "le fogne", k: 0.23 },
    { id: "miniere", nome: "le miniere", k: 0.41 },
    { id: "sepolta", nome: "la città sepolta", k: 0.56 },
    { id: "lago", nome: "il lago sotterraneo", k: 0.69 },
    { id: "stomaco", nome: "lo stomaco del mondo", k: 0.87 },
    { id: "cameretta", nome: "la cameretta", k: 1 }
  ];
  (function () {
    var prof = LH - 6 - MARE, y = MARE;
    STRATI.forEach(function (s) { s.y0 = y; s.y1 = Math.round(MARE + prof * s.k); y = s.y1; });
  })();
  W.STRATO = {};
  STRATI.forEach(function (s) { W.STRATO[s.id] = s; });
  /* in che strato è una riga (sotto la superficie) */
  W.strato = function (ty) {
    for (var i = 0; i < STRATI.length; i++) if (ty < STRATI[i].y1) return STRATI[i];
    return STRATI[STRATI.length - 1];
  };
  function altezza(x, s) {
    var b = biomaDi(x), i = BIOMI.indexOf(b);
    var h = altezzaPura(x, b.id, s);
    var SF = 26;
    if (x - b.x0 < SF) {
      var pr = BIOMI[(i + BIOMI.length - 1) % BIOMI.length];
      var k = u.liscio(0.5 + (x - b.x0) / (2 * SF));
      h = u.lerp(altezzaPura(x, pr.id, s), h, k);
    } else if (b.x1 - x < SF) {
      var nx = BIOMI[(i + 1) % BIOMI.length];
      var k2 = u.liscio(0.5 + (b.x1 - x) / (2 * SF));
      h = u.lerp(altezzaPura(x, nx.id, s), h, k2);
    }
    return Math.round(h);
  }

  var SUOLO = {
    mare: [41, 2], spiaggia: [1, 2], palude: [57, 41], bosco: [3, 4], capelli: [4, 3],
    grano: [1, 3], rovine: [2, 5], citta: [2, 9], biblos: [2, 9], partita: [2, 9], veglia: [2, 9], allagata: [41, 9], lunapark: [2, 9],
    fabbriche: [2, 2], ghiaccio: [58, 2], televisori: [1, 2], balena: [41, 4],
    antenne: [2, 6], denti: [59, 7], piana: [1, 2]
  };
  /* le bocche delle grotte: dove la terra è morbida si aprono più in alto */
  var BOCCA = { bosco: 4, rovine: 4, piana: 4, capelli: 4, denti: 3, televisori: 6 };

  /* ============================================================
     LA NASCITA
     ============================================================ */
  function metti(x, y, id) { if (y >= 0 && y < LH) fgA[y * LW + u.giraT(x)] = id; }
  function fondo(x, y, id) { if (y >= 0 && y < LH) bgA[y * LW + u.giraT(x)] = id; }
  function liquido(x, y, t) {
    if (y < 0 || y >= LH) return;
    var i = y * LW + u.giraT(x);
    lq[i] = 8; lt[i] = t;
  }
  function g(x, y) { return W.fg(x, y); }

  /* ---- l'inizio: solo la superficie e i posti che servono subito ---- */
  var NR = BIOMI.length;
  var colFatta = new Uint8Array(LW);   /* la roccia di questa colonna c'è */
  var statoR = new Uint8Array(NR);     /* 0 niente · 2 nata del tutto */
  var attesa = { fg: [], bg: [], lq: {} }; /* i cambiamenti salvati, per regione */
  /* i liquidi già messi in fila per il salvataggio, regione per regione:
     si rifanno solo se lì qualcosa è scorso (lqSporco) */
  var lqCache = [], lqSporco = new Uint8Array(NR);
  W.nate = function () { var n = 0; for (var i = 0; i < NR; i++) if (statoR[i] === 2) n++; return n; };
  W.pronta = function (tx) { return statoR[regioneDi[u.giraT(Math.floor(tx))]] === 2; };

  W.genera = function (seme) {
    W.seme = seme;
    fgA.fill(0); bgA.fill(0); lq.fill(0); lt.fill(0);
    W.casse = {}; W.luoghi = {}; W.citta = null; W.citte = {};
    W.diff = { fg: {}, bg: {} };
    colFatta.fill(0); statoR.fill(0);
    lqCache = []; lqSporco.fill(1);
    attesa = { fg: [], bg: [], lq: {} };
    for (var r = 0; r < NR; r++) { attesa.fg[r] = []; attesa.bg[r] = []; }
    LQ.svuota();
    B.svuota();
    var s = seme % 9973;
    for (var x = 0; x < LW; x++) W.alto[x] = altezza(x, s);
    /* la metro e il risveglio si sanno subito: il treno e chi rinasce
       li cercano anche quando la spiaggia non è ancora nata */
    geoStazione();
  };

  /* dove il mare nero arriva: nelle regioni d'acqua, e nelle buche
     sotto il livello del mare a meno di quaranta blocchi da una di
     loro (così la riva non fa un muro d'acqua dritto) */
  var distAcqua = null;
  function calcolaAcqua() {
    distAcqua = new Uint16Array(LW);
    var x, k, INF = 9999;
    for (x = 0; x < LW; x++) distAcqua[x] = BIOMI[regioneDi[x]].acqua ? 0 : INF;
    for (k = 0; k < 2; k++) {
      for (x = 0; x < LW * 2; x++) { var a = x % LW, p = (a + LW - 1) % LW; distAcqua[a] = Math.min(distAcqua[a], distAcqua[p] + 1); }
      for (x = LW * 2; x >= 0; x--) { var b2 = x % LW, q = (b2 + 1) % LW; distAcqua[b2] = Math.min(distAcqua[b2], distAcqua[q] + 1); }
    }
  }
  calcolaAcqua();

  /* ---- 1. LA ROCCIA di una colonna: strati, vene, grotte, il mare ---- */
  function terreno(x) {
    x = u.giraT(x);
    if (colFatta[x]) return;
    colFatta[x] = 1;
    var s = W.seme % 9973;
    var h = W.alto[x], b = BIOMI[regioneDi[x]], bio = b.id;
    var su = SUOLO[bio] || SUOLO.spiaggia;
    var y, i, id, d;
    /* quello che c'era (aria, o liquido arrivato scorrendo) si toglie */
    for (y = 0; y < LH; y++) { i = y * LW + x; fgA[i] = 0; bgA[i] = 0; lq[i] = 0; lt[i] = 0; }
    var sd = 4 + Math.floor(u.rumore1(x, 14, s + 31) * 5);
    var sd2 = sd + (b.fam === "bosco" ? 10 + Math.floor(u.rumore1(x, 20, s + 37) * 10) : 3);
    var M = W.STRATO;
    var nero = M.miniere.y0 + 10 + Math.floor(u.rumore1(x, 40, s + 41) * 22);
    var fondoInk = LH - 5 - Math.floor(u.rumore1(x, 10, s + 43) * 3);
    var vicinoSpawn = W.luoghi.risveglio && Math.abs(u.dxT(x, W.luoghi.risveglio.x)) < 40;
    var bocca = BOCCA[bio] || 12;
    for (y = h; y < LH; y++) {
      d = y - h;
      if (y >= fondoInk || y === LH - 1) id = 19;
      else if (d < sd) id = su[0];
      else if (d < sd2) id = su[1];
      else if (y < nero) id = 5;
      else id = 6;
      /* lo stomaco: carne e carne viva, a sacche */
      if (id === 6 && y >= M.stomaco.y0 - 12 && y < M.cameretta.y0) {
        var cn = u.fbm2(x, y, 35, 24, s + 51);
        if (cn > 0.56) id = 18; else if (cn > 0.42 && y >= M.stomaco.y0) id = 4;
      } else if (id === 6 && y > M.cameretta.y0 && u.fbm2(x, y, 35, 24, s + 51) > 0.66) id = 18;
      i = y * LW + x;
      fgA[i] = id;
      if (d >= 2) bgA[i] = id === 19 ? 6 : id;
      /* le vene: solo nella pietra. Nelle miniere ce ne sono il doppio */
      if (id === 5 || id === 6) {
        var mn = y >= M.miniere.y0 && y < M.miniere.y1 ? 0.06 : 0;
        if (d > 8 && y < M.sepolta.y1 && u.rumore2(x, y, 8, 8, s + 61) > 0.8 - mn) fgA[i] = 15;
        else if (d > 28 && u.rumore2(x, y, 8, 8, s + 67) > 0.82 - mn) fgA[i] = 16;
        else if (y > M.miniere.y0 + 20 && u.rumore2(x, y, 8, 8, s + 71) > 0.83 - mn) fgA[i] = 17;
        else if (u.ih(x, y, s + 73) < 0.0035) fgA[i] = 40;
      }
      /* le grotte: gallerie (rumore a cresta) e caverne (bolle) */
      if (d >= bocca && id !== 19 && y < LH - 6 && !(vicinoSpawn && d < 22)) {
        var larg = 0.028 + Math.min(0.03, d / 6000);
        var buco = Math.abs(u.fbm2(x, y, 40, 26, s + 81) - 0.5) < larg;
        if (!buco && d > 40) buco = Math.abs(u.fbm2(x, y, 56, 18, s + 87) - 0.5) < larg * 0.8;
        /* il lago sotterraneo: le caverne sono più grandi */
        var soglia = y >= M.lago.y0 && y < M.lago.y1 ? 0.62 : 0.665;
        if (!buco && d > 26) buco = u.fbm2(x, y, 70, 40, s + 91) > soglia;
        if (buco) fgA[i] = 0;
      }
    }
    /* il mare nero */
    if (h > MARE && distAcqua[x] <= 40) {
      for (y = MARE; y < h; y++) { i = y * LW + x; if (!fgA[i]) { lq[i] = 8; lt[i] = 1; } }
    }
  }

  /* ---- 2. LE COSTRUZIONI di una regione: tutte insieme ---- */
  var COSTRUISCI = {
    mare: function (R, b) { grattacieli(R, b); },
    bosco: function (R, b, s) { nido(R, b); alberi(R, s, b); },
    rovine: function (R, b) { rovine(R, b); },
    /* Lucidus City: citta.js */
    citta: function (R, b) { if (W.costruisciCitta) W.costruisciCitta(R, b, W.attrezzi); },
    biblos: function (R, b) { if (W.costruisciCitta) W.costruisciCitta(R, b, W.attrezzi); },
    partita: function (R, b) { if (W.costruisciCitta) W.costruisciCitta(R, b, W.attrezzi); },
    veglia: function (R, b) { if (W.costruisciCitta) W.costruisciCitta(R, b, W.attrezzi); },
    fabbriche: function (R, b) { fabbriche(R, b); },
    piana: function (R, b) { piana(R, b); }
  };
  function finisci(r) {
    if (statoR[r] === 2) return;
    var b = BIOMI[r], x, y, i, k;
    for (x = b.x0; x < b.x1; x++) terreno(x);
    var s = W.seme % 9973;
    /* ogni regione ha i suoi numeri a caso: l'ordine in cui nascono
       non cambia niente */
    var R = u.mulberry(W.seme * 7919 + 17 + r * 104729);
    superficie(b, s);
    if (COSTRUISCI[b.id]) COSTRUISCI[b.id](R, b, s);
    /* le regioni che hanno le loro cose (regioni.js): il luna park, il
       deserto dei televisori, la balena... e quello che si aggiunge
       alla spiaggia e alla piana */
    if (W.regioni && W.regioni[b.id]) W.regioni[b.id](R, b, s, W.attrezzi);
    /* la natura e le costruzioni piccole, per tutte (regioni.js) */
    if (W.regioni && W.regioni["*"]) W.regioni["*"](R, b, s, W.attrezzi);
    cantine(R, s, b);
    pozze(R, s, b);
    /* la fermata della metro per ultima: passa sopra a tutto */
    stazione(W.fermate[r]);
    assesta(b.x0, b.x1);
    /* i cambiamenti salvati */
    var L = attesa.fg[r];
    for (k = 0; k < L.length; k += 2) fgA[L[k]] = L[k + 1];
    L = attesa.bg[r];
    for (k = 0; k < L.length; k += 2) bgA[L[k]] = L[k + 1];
    attesa.fg[r] = []; attesa.bg[r] = [];
    if (attesa.lq[r]) { derleRegione(attesa.lq[r], b); delete attesa.lq[r]; }
    /* le casse salvate che non ci sono più (rotte) si dimenticano */
    for (var kc in W.casse) {
      if (!W.casse.hasOwnProperty(kc)) continue;
      i = +kc; x = i % LW;
      if (x >= b.x0 && x < b.x1 && fgA[i] !== 27) delete W.casse[kc];
    }
    statoR[r] = 2;
    lqSporco[r] = 1;
    B.sporcaColonne(b.x0, b.x1 - 1);
    LUCE.sporco = true;
    void y;
  }

  /* la regione di questa colonna, e le vicine fino a `raggio` blocchi,
     nascono adesso (all'avvio, quando si rinasce, quando si scende
     alla metro, e se qualcuno corre più veloce del lavoro di fondo) */
  W.assicura = function (tx, raggio) {
    raggio = raggio == null ? 90 : raggio;
    var fatto = false;
    for (var dx = -raggio; dx <= raggio; dx += 30) {
      var r = regioneDi[u.giraT(Math.floor(tx) + dx)];
      if (statoR[r] !== 2) { finisci(r); fatto = true; }
    }
    var r2 = regioneDi[u.giraT(Math.floor(tx) + raggio)];
    if (statoR[r2] !== 2) { finisci(r2); fatto = true; }
    return fatto;
  };

  /* il lavoro di fondo: un pezzo per fotogramma, al massimo `ms`
     millisecondi, dalla regione più vicina a chi guarda. La roccia si
     fa a colonne (si ferma quando il tempo finisce); le costruzioni di
     una regione si fanno insieme, ma solo quando la roccia c'è già */
  var ora = (root.performance && root.performance.now) ? function () { return root.performance.now(); } : function () { return Date.now(); };
  W.lavora = function (tx, ms) {
    var t0 = ora();
    var r0 = regioneDi[u.giraT(Math.floor(tx))];
    for (var k = 0; k < NR; k++) {
      /* r0, r0+1, r0-1, r0+2, r0-2, ... */
      var off = (k + 1) >> 1, r = (r0 + (k % 2 ? off : NR - off)) % NR;
      if (statoR[r] === 2) continue;
      var b = BIOMI[r];
      for (var x = b.x0; x < b.x1; x++) {
        if (colFatta[x]) continue;
        terreno(x);
        if (ora() - t0 > ms) return true;
      }
      finisci(r);
      return true;
    }
    return false;
  };

  /* ---- la superficie: ciuffi, funghi, lampioni, rovi ----------- */
  function superficie(b, s) {
    var bio = b.fam;
    for (var x = b.x0; x < b.x1; x++) {
      var h = W.alto[x];
      if (g(x, h - 1) || !B.solido(g(x, h)) || W.liq(x, h - 1)) continue;
      var r = u.ih(x, 3, s + 101);
      if (b.id === "grano") {
        /* il grano bianco: fitto, a file */
        if (r < 0.55) metti(x, h - 1, 33);
      } else if (bio === "spiaggia" || bio === "piana") {
        if (r < 0.12) metti(x, h - 1, 33);
        else if (b.id === "spiaggia" && r > 0.985 && x > b.x0 + 4 && x < b.x1 - 4) lampione(x, h);
      } else if (bio === "bosco") {
        if (r < 0.07) metti(x, h - 1, 26);
        else if (r < 0.14) metti(x, h - 1, 31);
        else if (r < 0.3) metti(x, h - 1, 33);
      } else if (bio === "rovine") {
        if (r < 0.15) metti(x, h - 1, 33);
        else if (r < 0.19) metti(x, h - 1, 31);
      }
    }
  }
  function lampione(x, h) {
    var alt = 5;
    for (var k = 1; k < alt; k++) metti(x, h - k, 37);
    metti(x, h - alt, 25);
  }

  /* ---- LA BUCA DELLA METRO -------------------------------------
     A pochi passi da dove ci si sveglia la sabbia si apre: nove gradini
     di piastrelle verdi scendono a una banchina murata, e in fondo c'è
     il cartello. Da lì (tasto E) si scende alla stazione delle terre,
     che è rimasta com'era. */
  /* LA STAZIONE, rifatta. Non è più una banchina murata con un cartello
     che ti porta altrove: è un posto vero, sotto la sabbia, fatto degli
     stessi blocchi del pianeta. Quindici gradini scendono dalla cenere
     dentro una sala lunga ottantaquattro blocchi; il soffitto ha i neon,
     le colonne stanno in fila, alle pareti le maioliche sporche, e dietro
     la banchina c'è la fossa dei binari, che continua nella roccia dai due
     lati. Il treno (metro.js) esce dalla galleria di sinistra, si ferma
     dietro la banchina, e se ne va da quella di destra.

        sabbia ▁▁▁╲
                   ╲  gradini             soffitto, neon
          ┌─────────╲──────────────────────────────────┐
          │ maioliche ╲  ║      ║      ║      ║        │
     ═════╡ fossa dei binari: il treno passa qui dietro ╞═════
          └─ banchina ─────────────────────────────────┘

     Le misure le legge metro.js da W.luoghi.metro. */
  var SCALINI = 15;     /* i gradini dalla cenere alla banchina */
  var SALA = 84;        /* quanto è lunga la sala */
  var GALLERIA = 50;    /* quanto la fossa continua nella roccia, per lato
                           (non di più: a sinistra c'è il mare) */
  /* LE FERMATE: una per regione, sulla stessa linea. Le misure si
     sanno prima che le regioni nascano: dipendono solo dalla linea
     della superficie. La fermata della spiaggia sta dove è sempre
     stata; le altre cercano, verso un terzo della regione, il tratto
     di terra più piano (la discesa vuole un bordo dritto).
     Nelle regioni d'acqua non si scende per gradini: si scende da un
     POZZO di cemento che esce dal mare nero, con la scala a pioli. */
  function misureFermata(b, x0) {
    var h = W.alto[x0];
    var by = h + SCALINI;          /* la riga dove si sta in piedi in banchina */
    var cielo = by - 10;           /* il soffitto della sala */
    var f0 = by - 5;               /* dove comincia la fossa dei binari */
    var hx0 = x0 + 4, hx1 = hx0 + SALA;
    var colonne = [];
    for (var x = hx0 + 17; x < hx1 - 4; x += 12) colonne.push(x);
    return {
      r: b.i, id: b.id, nome: b.nome,
      pozzo: !!b.acqua,
      x0: x0, h: h, by: by, cielo: cielo, f0: f0, hx0: hx0, hx1: hx1,
      gx0: hx0 - GALLERIA, gx1: hx1 + GALLERIA,
      colonne: colonne,
      /* dove si ferma la porta buona del treno: a metà sala */
      porta: hx0 + Math.floor(SALA * 0.55)
    };
  }
  function geoStazione() {
    W.fermate = BIOMI.map(function (b) {
      var x0;
      if (b.id === "spiaggia") x0 = b.x0 + 58;
      /* a Lucidus la fermata è il cuore del quartiere della stazione */
      else if (b.citta) x0 = b.x0 + Math.round(b.w * (b.id === "citta" ? 0.26 : W.stazioneK ? W.stazioneK(b.id) : 0.26));
      else {
        var meta = b.x0 + Math.round(b.w * 0.3), best = 1e9;
        for (var x = b.x0 + 52; x <= b.x1 - 146; x++) {
          var lo = 1e9, hi = -1e9;
          for (var k = -8; k < 14; k++) { var a = W.alto[x + k]; if (a < lo) lo = a; if (a > hi) hi = a; }
          var pt = (hi - lo) * 4 + Math.abs(x - meta) * 0.05;
          if (pt < best) { best = pt; x0 = x; }
        }
      }
      return misureFermata(b, x0);
    });
    W.luoghi.metro = W.fermate[W.BIOMA.spiaggia.i];
    W.luoghi.stazione = { x: W.luoghi.metro.porta, y: W.luoghi.metro.by, nome: "la metro" };
    var sp = W.BIOMA.spiaggia, xr = sp.x0 + 30;
    W.luoghi.risveglio = { x: xr, y: W.alto[xr] - 1, nome: "la spiaggia" };
  }
  /* la fermata più vicina a una colonna (e quanti blocchi dista) */
  W.fermataVicina = function (tx) {
    var f = null, d = 1e9;
    for (var i = 0; i < W.fermate.length; i++) {
      var m = W.fermate[i], dd = Math.abs(u.dxT(tx, (m.hx0 + m.hx1) >> 1));
      if (dd < d) { d = dd; f = m; }
    }
    return { f: f, d: d };
  };
  /* le costruzioni grandi lasciano libero il posto della discesa */
  function riservato(b, xa, xb) {
    var f = W.fermate && W.fermate[b.i];
    return !!f && xb >= f.x0 - 10 && xa <= f.x0 + 16;
  }
  function stazione(m) {
    var x0 = m.x0, h = m.h;
    var i, x, y;
    /* il terreno intorno si spiana: la discesa ha un bordo dritto */
    if (!m.pozzo) {
      for (i = -8; i < 14; i++) {
        var xx = x0 + i, hh = W.alto[u.giraT(xx)];
        for (y = Math.min(h, hh) - 8; y < h; y++) metti(xx, y, 0);
        for (y = h; y < hh; y++) metti(xx, y, 1);
        W.alto[u.giraT(xx)] = h;
      }
    }
    var by = m.by, cielo = m.cielo, f0 = m.f0;
    var hx0 = m.hx0, hx1 = m.hx1;
    var gx0 = m.gx0, gx1 = m.gx1;

    /* 1. il guscio: cemento tutto intorno alla sala */
    for (x = hx0 - 3; x < hx1 + 3; x++) {
      for (y = cielo - 2; y <= by + 4; y++) { metti(x, y, 21); fondo(x, y, 21); }
    }
    /* 2. la fossa dei binari: un muro di buio che il sole non passa.
       Fuori dalla sala sta dietro la roccia, e chi scava la ritrova */
    for (x = gx0; x < gx1; x++) {
      for (y = f0; y <= by + 1; y++) fondo(x, y, 42);
    }
    /* 3. la sala: aria, maioliche, una fascia verde sopra la fossa */
    for (x = hx0; x < hx1; x++) {
      for (y = cielo + 1; y <= by; y++) metti(x, y, 0);
      for (y = cielo + 1; y < f0; y++) fondo(x, y, y === f0 - 1 ? 20 : 44);
      metti(x, by + 1, 43);
    }
    /* 4. le bocche della galleria: cinque blocchi di buio per lato, col
       suo architrave e il letto dei binari */
    for (i = 1; i <= 5; i++) {
      [hx0 - i, hx1 - 1 + i].forEach(function (xg) {
        for (var yy = f0; yy <= by; yy++) metti(xg, yy, 0);
        metti(xg, by + 1, 21);
      });
    }
    /* 5. i gradini: un blocco ciascuno. Quelli che entrano nella sala
       stanno sospesi, e il treno ci passa dietro */
    for (i = 0; i < SCALINI && !m.pozzo; i++) {
      var xs = x0 + i, ys = h + i + 1;
      for (y = Math.min(h - 1, ys - 4); y < ys; y++) { metti(xs, y, 0); if (y >= h && y <= cielo) fondo(xs, y, 20); }
      metti(xs, ys, 21);
      if (ys <= cielo) { for (y = ys + 1; y <= cielo; y++) metti(xs, y, 21); }
    }
    /* 6. le colonne, i neon, le panche, gli orologi */
    var colonne = m.colonne;
    for (x = hx0 + 17; x < hx1 - 4; x += 12) {
      metti(x, cielo + 1, 45);
      for (y = cielo + 2; y < by; y++) metti(x, y, 46);
      metti(x, by, 47);
    }
    metti(hx0 + 13, cielo + 1, 48);
    colonne.forEach(function (cx, k) {
      /* un neon ogni sei blocchi: la sala deve vedersi da un capo all'altro */
      if (cx + 3 < hx1 - 2) metti(cx + 3, cielo + 1, 48);
      if (cx + 9 < hx1 - 2) metti(cx + 9, cielo + 1, 48);
      if (k % 2 === 0 && cx + 7 < hx1 - 2) { metti(cx + 6, f0 - 1, 50); metti(cx + 7, f0 - 1, 50); }
      if (k % 2 === 1 || k === 0) { metti(cx + 3, by, 49); metti(cx + 4, by, 49); }
    });
    /* la biglietteria in fondo alle scale, e un neon sopra la discesa */
    metti(hx0 + 12, by - 1, 51);
    metti(hx0 + 12, by, 52);
    /* nella sala e nelle bocche non resta acqua (né le pozze, né il
       mare di un mondo che lì aveva roccia) */
    for (y = cielo - 3; y <= by + 2; y++) for (x = hx0 - 6; x < hx1 + 6; x++) {
      var iq = y * LW + u.giraT(x); lq[iq] = 0; lt[iq] = 0;
    }
    if (m.pozzo) { pozzo(m); return; }
    metti(x0 + 7, h + 4, 48);
    /* 7. in superficie: la tettoia, il cartello e il lampione */
    for (x = x0 - 1; x < x0 + 5; x++) metti(x, h - 5, 10);
    for (y = h - 4; y < h; y++) metti(x0 - 1, y, 37);
    metti(x0 - 3, h - 1, 37); metti(x0 - 3, h - 2, 37);
    metti(x0 - 3, h - 3, 36);
    metti(x0 + 2, h - 4, 48);
    lampione(x0 - 7, h);
  }
  /* IL POZZO: un camino di cemento largo quattro, dal pelo dell'acqua
     (o dalla terra, se lì la terra sta più in alto) fino al soffitto
     della sala. Dentro, asciutto, la scala a pioli; in cima il neon e
     il cartello verde, così lo si vede dal mare */
  function pozzo(m) {
    var sx = m.hx0 + 2, T = Math.min(m.h, MARE) - 2, y, k;
    for (y = T; y <= m.cielo; y++) {
      metti(sx, y, 21); metti(sx + 3, y, 21);
      metti(sx + 1, y, 0); metti(sx + 2, y, 0);
      for (k = 0; k < 4; k++) { fondo(sx + k, y, 21); var i = y * LW + u.giraT(sx + k); lq[i] = 0; lt[i] = 0; }
    }
    for (y = T; y <= m.by; y++) metti(sx + 1, y, 35);
    /* il bordo: due gradini fuori, perché chi nuota ci si arrampichi */
    [sx - 1, sx + 4].forEach(function (xb) {
      metti(xb, T + 2, 21);
      var ib = (T + 2) * LW + u.giraT(xb); lq[ib] = 0; lt[ib] = 0;
    });
    metti(sx, T - 1, 48);
    metti(sx + 3, T - 1, 36);
  }

  /* ---- I GRATTACIELI AFFONDATI nel mare nero ------------------ */
  function grattacieli(R, b) {
    var x = b.x0 + 14;
    while (x < b.x1 - 20) {
      var w = 6 + Math.floor(R() * 5);
      if (riservato(b, x - 2, x + w + 2)) { x += 6; continue; }
      var fondo0 = W.alto[u.giraT(x + Math.floor(w / 2))];
      var cima = MARE - 6 - Math.floor(R() * 14);
      var rotto = R() < 0.5;
      for (var i = 0; i < w; i++) {
        var xx = x + i;
        var top = cima + (rotto ? Math.floor(Math.abs(i - w * 0.3) * 0.9 + R() * 2) : 0);
        for (var y = top; y < fondo0 + 2; y++) {
          var bordo = i === 0 || i === w - 1;
          var piano = (y - cima) % 5 === 0;
          var idx = y * LW + u.giraT(xx);
          if (bordo) {
            fgA[idx] = ((y - cima) % 5 === 2 && R() < 0.75) ? 14 : 21;
          } else if (piano) fgA[idx] = 21;
          else { fgA[idx] = 0; }
          bgA[idx] = 21;
          if (fgA[idx] && B.solido(fgA[idx])) { lq[idx] = 0; lt[idx] = 0; }
          else if (y >= MARE) { lq[idx] = 8; lt[idx] = 1; }
        }
      }
      if (R() < 0.6) cassa(x + 2, cima + 9, 2, "mare");
      x += w + 6 + Math.floor(R() * 10);
    }
  }

  /* ---- GLI ALBERI DEL BOSCO ROSSO ----------------------------- */
  function albero(x, h, R) {
    var alt = 6 + Math.floor(R() * 9);
    for (var k = 1; k <= alt; k++) metti(x, h - k, 22);
    /* due rami */
    if (alt > 8) { metti(x - 1, h - alt + 3, 22); metti(x + 1, h - alt + 5, 22); }
    var r = 2 + Math.floor(R() * 2.5);
    var cy = h - alt - 1;
    for (var dy = -r; dy <= r; dy++) {
      for (var dx = -r - 1; dx <= r + 1; dx++) {
        var dd = (dx * dx) / ((r + 1) * (r + 1)) + (dy * dy) / (r * r);
        if (dd > 1 || R() < 0.08) continue;
        if (!g(x + dx, cy + dy)) metti(x + dx, cy + dy, 23);
      }
    }
  }
  function alberi(R, s, b) {
    var x = b.x0 + 8;
    var nx = W.luoghi.nido ? W.luoghi.nido.x : -9999;
    while (x < b.x1 - 8) {
      var h = W.alto[u.giraT(x)];
      var piatto = Math.abs(W.alto[u.giraT(x - 1)] - h) < 2 && Math.abs(W.alto[u.giraT(x + 1)] - h) < 2;
      if (piatto && B.solido(g(x, h)) && !g(x, h - 1) || g(x, h - 1) === 33) {
        if (Math.abs(x - nx) > 22) albero(x, h, R);
      }
      x += 4 + Math.floor(R() * 6);
    }
    /* le ragnatele fra le chiome */
    var nt = Math.round(b.w * 0.28);
    for (var t = 0; t < nt; t++) {
      var xr = b.x0 + 4 + Math.floor(R() * (b.w - 8));
      var hr = W.alto[u.giraT(xr)] - 3 - Math.floor(R() * 10);
      if (!g(xr, hr)) metti(xr, hr, 30);
    }
  }

  /* ---- LE CASSE: il contenuto si decide quando si apre --------- */
  function cassa(x, y, liv, bioma) {
    /* sotto ci vuole qualcosa: se non c'è, si fa un gradino */
    if (!B.solido(g(x, y + 1))) metti(x, y + 1, 8);
    metti(x, y, 27);
    /* una cassa già aperta in una partita salvata resta com'era */
    var i = y * LW + u.giraT(x);
    if (!W.casse[i]) W.casse[i] = { liv: liv, bioma: bioma, c: null };
  }
  W.nuovaCassa = function (x, y, liv, bioma) {
    W.casse[y * LW + u.giraT(x)] = { liv: liv, bioma: bioma, c: [] };
  };

  /* ---- LE ROVINE: colonne, statue, il tempio ------------------ */
  function colonna(x, h, alt, R) {
    metti(x - 1, h - 1, 8); metti(x, h - 1, 8); metti(x + 1, h - 1, 8);
    for (var k = 2; k <= alt; k++) metti(x, h - k, 7);
    if (R() < 0.6) { metti(x - 1, h - alt - 1, 8); metti(x, h - alt - 1, 8); metti(x + 1, h - alt - 1, 8); }
  }
  function rovine(R, b) {
    var x = b.x0 + 10;
    /* qualche albero rosso, scappato dal bosco */
    for (var q = 0; q < Math.round(b.w / 30); q++) {
      var xa = b.x0 + 10 + Math.floor(R() * (b.w - 20));
      var ha = W.alto[u.giraT(xa)];
      if (!g(xa, ha - 1) || g(xa, ha - 1) === 33) albero(xa, ha, R);
    }
    var tempio = b.x0 + Math.floor(b.w * 0.55);
    while (x < b.x1 - 10) {
      if (Math.abs(x - tempio) > 16) {
        var h = W.alto[u.giraT(x)];
        if (R() < 0.7) colonna(x, h, 3 + Math.floor(R() * 8), R);
        else {
          /* una statua caduta: un masso di marmo con la testa accanto */
          metti(x, h - 1, 7); metti(x + 1, h - 1, 7); metti(x + 2, h - 1, 7); metti(x + 1, h - 2, 7);
          metti(x + 4, h - 1, 7);
        }
      }
      x += 6 + Math.floor(R() * 8);
    }
    /* il tempio: un basamento, sei colonne, il frontone, una cassa */
    var h0 = W.alto[u.giraT(tempio)];
    var L = 22, x0 = tempio - 11, i, y;
    for (i = -1; i <= L; i++) {
      for (y = h0 - 14; y < h0; y++) metti(x0 + i, y, 0);
      for (y = h0; y < h0 + 4; y++) if (!B.solido(g(x0 + i, y))) metti(x0 + i, y, 8);
      metti(x0 + i, h0 - 1, 8);
    }
    for (i = 0; i < L; i++) for (y = h0 - 9; y < h0 - 1; y++) fondo(x0 + i, y, 8);
    for (i = 0; i < 6; i++) {
      var cx = x0 + 1 + i * 4;
      for (y = h0 - 9; y < h0 - 1; y++) metti(cx, y, 7);
    }
    for (i = -1; i <= L; i++) metti(x0 + i, h0 - 10, 8);
    for (var r = 1; r < 6; r++) for (i = r * 2 - 1; i <= L - r * 2; i++) metti(x0 + i, h0 - 10 - r, 8);
    cassa(x0 + 10, h0 - 2, 2, "rovine");
    metti(x0 + 7, h0 - 2, 24); metti(x0 + 14, h0 - 2, 24);
    W.luoghi.tempio = { x: tempio, y: h0 - 2, nome: "il tempio" };
  }

  /* ---- LUCIDUS CITY --------------------------------------------
     La città è grande, e sta nel suo file: citta.js. Qui restano solo
     gli attrezzi che le servono (gli stessi che usano le altre regioni)
     e due cose della città di prima: le insegne appese fuori dai muri
     e le passerelle di grata fra un palazzo e l'altro. */
  function insegna(x, y, R, id) {
    if (g(x, y)) return;
    metti(x, y, id || 53 + Math.floor(R() * 3));
  }
  function passerella(xa, xb, y) {
    /* la grata da un muro all'altro, i cavi sopra, e due porte nei
       muri perché ci si passi davvero */
    var x;
    for (x = xa + 1; x < xb; x++) {
      if (!g(x, y)) metti(x, y, 11);
      if (!g(x, y - 4)) metti(x, y - 4, 56);
    }
    for (var k = 1; k <= 3; k++) { metti(xa, y - k, 28); metti(xb, y - k, 28); }
  }
  W.attrezzi = {
    metti: metti, fondo: fondo, g: g, liquido: liquido, lampione: lampione,
    cassa: function (x, y, liv, bioma) { cassa(x, y, liv, bioma); },
    insegna: insegna, passerella: passerella, riservato: riservato,
    /* toglie il liquido da una casella (le stanze sott'acqua che restano asciutte) */
    asciuga: function (x, y) { if (y >= 0 && y < LH) { var i = y * LW + u.giraT(x); lq[i] = 0; lt[i] = 0; } },
    albero: function (x, h, R) { albero(x, h, R); },
    colonna: function (x, h, alt, R) { colonna(x, h, alt, R); }
  };

  /* ---- LE FABBRICHE LATTE MATERNO ----------------------------- */
  function fabbriche(R, b) {
    var x = b.x0 + 12, i, y;
    while (x < b.x1 - 30) {
      var w = 18 + Math.floor(R() * 14), alt = 10 + Math.floor(R() * 8);
      /* la fabbrica non esce dalla sua regione */
      if (x + w > b.x1 - 6) break;
      if (riservato(b, x - 2, x + w + 2)) { x += 8; continue; }
      var h = W.alto[u.giraT(x)];
      for (i = 0; i < w; i++) {
        var xx = x + i;
        for (y = h - alt; y < h; y++) { metti(xx, y, 0); fondo(xx, y, 10); }
        for (y = h; y < h + 2; y++) metti(xx, y, 10);
        metti(xx, h - alt - 1, 10);
        if (i % 7 === 3) metti(xx, h - alt, 32);
      }
      for (y = h - alt - 1; y < h; y++) { metti(x, y, 10); metti(x + w - 1, y, 10); }
      for (y = h - 3; y < h; y++) { metti(x, y, 28); metti(x + w - 1, y, 28); }
      /* un ballatoio di grata a metà */
      var ym = h - Math.floor(alt / 2);
      for (i = 1; i < w - 1; i++) if (i < w * 0.45 || i > w * 0.6) metti(x + i, ym, 11);
      for (y = ym; y < h; y++) metti(x + Math.floor(w * 0.5), y, 35);
      /* le cisterne di latte: scatole di latta piene */
      var cw = 4 + Math.floor(R() * 3), ch = 4, cx0 = x + 2 + Math.floor(R() * (w - cw - 4));
      for (i = 0; i < cw; i++) for (y = h - ch; y < h; y++) {
        var bordo = i === 0 || i === cw - 1 || y === h - ch;
        if (bordo) metti(cx0 + i, y, 38);
        else { metti(cx0 + i, y, 0); liquido(cx0 + i, y, 2); }
      }
      /* il camino: lamiera fino al cielo */
      var cxm = x + w - 4;
      for (y = h - alt - 16 - Math.floor(R() * 10); y < h - alt - 1; y++) { metti(cxm, y, 10); metti(cxm + 1, y, 10); }
      if (R() < 0.7) cassa(x + 2, ym - 1, 3, "fabbriche");
      metti(x + w - 3, h - 1, 24);
      x += w + 8 + Math.floor(R() * 10);
    }
    W.luoghi.fabbriche = { x: b.x0 + Math.floor(b.w / 2), y: W.alto[u.giraT(b.x0 + Math.floor(b.w / 2))], nome: "le fabbriche" };
  }

  /* ---- LA PIANA: dune, e la costola ---------------------------- */
  function piana(R, b) {
    var cx = b.x0 + Math.floor(b.w * 0.5), h = W.alto[u.giraT(cx)];
    /* le costole di una bestia enorme, piantate nella cenere */
    for (var c = -3; c <= 3; c++) {
      var xr = cx + c * 6, alt = 16 - Math.abs(c) * 2;
      var hh = W.alto[u.giraT(xr)];
      for (var k = 0; k < alt; k++) {
        var curva = Math.round(Math.sin(k / alt * 1.6) * 3);
        metti(xr + curva, hh - 1 - k, 39);
      }
    }
    cassa(cx, h - 1, 3, "piana");
    W.luoghi.costola = { x: cx, y: h, nome: "la costola" };
  }

  /* ---- IL NIDO DEL RAGNO nel cuore del bosco ------------------- */
  function nido(R, b) {
    var cx = b.x0 + Math.floor(b.w * 0.5), h = W.alto[cx], i, y;
    for (i = -14; i <= 14; i++) {
      var hh = W.alto[u.giraT(cx + i)];
      for (y = Math.min(h, hh) - 14; y < h; y++) metti(cx + i, y, 0);
      for (y = h; y < hh + 2; y++) metti(cx + i, y, 4);
      metti(cx + i, h, 4);
      W.alto[u.giraT(cx + i)] = h;
    }
    /* la cupola di tela e di chioma */
    for (i = -13; i <= 13; i++) {
      var top = h - 11 + Math.round((i * i) / 30);
      metti(cx + i, top, 23);
      if (R() < 0.6) metti(cx + i, top + 1, 30);
      for (y = top + 2; y < h; y++) if (R() < 0.05) metti(cx + i, y, 30);
    }
    metti(cx, h - 1, 34);
    metti(cx - 3, h - 1, 24); metti(cx + 3, h - 1, 24);
    W.luoghi.nido = { x: cx, y: h - 1, nome: "il nido" };
  }

  /* ---- LE CANTINE sotto terra ---------------------------------- */
  function cantine(R, s, b) {
    /* tante quante prima per blocco di terra: il mondo è più profondo,
       e sotto ce ne sono di più */
    var quante = Math.round(b.w * 46 / 1400 * (LH - MARE) / 244);
    var nero = W.STRATO.miniere.y1;
    for (var n = 0; n < quante; n++) {
      var x0 = b.x0 + 2 + Math.floor(R() * (b.w - 20));
      var h = W.alto[u.giraT(x0)];
      /* le cantine vere stanno nel primo strato: metà sono lì */
      var y0 = R() < 0.5 ? h + 12 + Math.floor(R() * 24) : h + 22 + Math.floor(R() * Math.max(1, LH - h - 50));
      var w = 8 + Math.floor(R() * 8), ht = 5 + Math.floor(R() * 2);
      var muro = y0 > nero ? 6 : (R() < 0.5 ? 9 : 21);
      var ossario = R() < 0.25;
      for (var i = 0; i < w; i++) {
        for (var y = y0; y < y0 + ht; y++) {
          var bordo = i === 0 || i === w - 1 || y === y0 || y === y0 + ht - 1;
          var id = bordo ? (ossario ? 39 : muro) : 0;
          if (W.fg(x0 + i, y) === 19) continue;
          metti(x0 + i, y, id);
          fondo(x0 + i, y, ossario ? 39 : muro);
          var ii = y * LW + u.giraT(x0 + i);
          lq[ii] = 0; lt[ii] = 0;
        }
      }
      /* una porta su un lato, perché ci si entri anche dalle grotte */
      var lato = R() < 0.5 ? x0 : x0 + w - 1;
      metti(lato, y0 + ht - 2, 0); metti(lato, y0 + ht - 3, 0); metti(lato, y0 + ht - 4, 0);
      var liv = y0 > W.STRATO.sepolta.y1 ? 4 : y0 > W.STRATO.fogne.y1 ? 3 : 2;
      cassa(x0 + 2 + Math.floor(R() * (w - 4)), y0 + ht - 2, liv, "cantina");
      metti(x0 + 1, y0 + ht - 2, 24);
      if (R() < 0.4) for (var t = 0; t < 4; t++) metti(x0 + 1 + Math.floor(R() * (w - 2)), y0 + 1, 30);
    }
  }

  /* ---- LE POZZE sotto terra: latte sotto le fabbriche, sangue in
     fondo, acqua nera altrove ------------------------------------- */
  function pozze(R, s, b) {
    var M = W.STRATO;
    var quante = Math.round(b.w * 140 / 1400 * (LH - MARE) / 244);
    for (var n = 0; n < quante; n++) {
      /* le pozze si allargano fino a quattordici blocchi: si resta
         lontani dai bordi della regione */
      var x = b.x0 + 16 + Math.floor(R() * (b.w - 32));
      var h = W.alto[u.giraT(x)];
      var y = h + 20 + Math.floor(R() * Math.max(1, LH - h - 40));
      if (W.fg(x, y)) continue;
      /* si scende fino al pavimento */
      var k = 0;
      while (!W.fg(x, y + 1) && y < LH - 8 && k++ < 60) y++;
      if (!B.solido(W.fg(x, y + 1))) continue;
      var lago = y >= M.lago.y0 && y < M.lago.y1;
      var tipo = y >= M.stomaco.y0 ? 3 : b.id === "fabbriche" ? 2 : lago ? 1 : 4;
      /* una pozza: riempie a destra e a sinistra finché trova muro.
         Nel lago sotterraneo le pozze sono laghi */
      var quanto = lago ? 60 + Math.floor(R() * 90) : 10 + Math.floor(R() * 40);
      for (var yy = y; yy > y - 4 && quanto > 0; yy--) {
        var xl = x, xr = x;
        while (!W.fg(xl - 1, yy) && x - xl < 14) xl--;
        while (!W.fg(xr + 1, yy) && xr - x < 14) xr++;
        for (var xx = xl; xx <= xr && quanto > 0; xx++) {
          if (W.fg(xx, yy) || !B.solido(W.fg(xx, yy + 1)) && !W.liq(xx, yy + 1)) continue;
          liquido(xx, yy, tipo); quanto--;
        }
      }
    }
  }

  /* ============================================================
     CAMBIARE IL MONDO
     ============================================================ */
  W.ascolta = null; /* chi vuole sapere quando si rompe qualcosa (il gioco) */

  function scrivi(arr, d, x, y, id) {
    var i = y * LW + u.giraT(x);
    arr[i] = id;
    d[i] = id;
    B.sporca(x, y);
    LUCE.sporco = true;
  }

  /* mettere un blocco: davanti (strato 0) o nel fondo (strato 1) */
  W.puoMettere = function (x, y, id, strato) {
    if (y < 1 || y >= LH - 1) return false;
    var d = D[id];
    if (!d) return false;
    if (strato === 1) return !W.bg(x, y) && !!d.fondo;
    if (W.fg(x, y)) return false;
    /* serve un vicino: un blocco accanto, o un muro di fondo dietro */
    var vic = W.fg(x - 1, y) || W.fg(x + 1, y) || W.fg(x, y - 1) || W.fg(x, y + 1) || W.bg(x, y);
    if (!vic) return false;
    if (d.appoggio && !B.solido(W.fg(x, y + 1)) && !B.piatto(W.fg(x, y + 1))) {
      /* i lumini stanno anche appesi a un muro di fondo */
      if (!(id === 24 && W.bg(x, y))) return false;
    }
    return true;
  };
  W.metti = function (x, y, id, strato) {
    if (!W.puoMettere(x, y, id, strato)) return false;
    if (strato === 1) { scrivi(bgA, W.diff.bg, x, y, id); return true; }
    scrivi(fgA, W.diff.fg, x, y, id);
    var i = y * LW + u.giraT(x);
    if (B.solido(id) && lq[i]) {
      lqSporco[regioneDi[u.giraT(x)]] = 1;
      /* un blocco pieno nel liquido lo scaccia verso l'alto */
      var su = i - LW;
      if (su >= 0 && !B.solido(fgA[su])) { lq[su] = Math.min(8, lq[su] + lq[i]); lt[su] = lt[i]; LQ.attiva(su); }
      lq[i] = 0; lt[i] = 0;
    }
    if (id === 27) W.nuovaCassa(x, y, 1, "mia");
    LQ.intorno(x, y);
    provaCadere(x, y);
    return true;
  };

  /* riparare: rimette il blocco com'era (gli operai, assedio.js) */
  W.ripara = function (x, y, id, bg) {
    if (y < 0 || y >= LH) return;
    if (id != null) {
      var i = y * LW + u.giraT(x);
      scrivi(fgA, W.diff.fg, x, y, id);
      if (B.solido(id) && lq[i]) { lq[i] = 0; lt[i] = 0; }
      LQ.intorno(x, y);
    }
    if (bg != null) scrivi(bgA, W.diff.bg, x, y, bg);
  };
  /* era così quando il mondo è nato? */
  W.originale = function (x, y, strato) {
    var i = y * LW + u.giraT(x);
    return !(i in (strato ? W.diff.bg : W.diff.fg));
  };

  /* togliere: restituisce la lista di quello che è caduto */
  W.togli = function (x, y, strato) {
    var giu = [];
    if (y < 0 || y >= LH) return giu;
    var id = strato === 1 ? W.bg(x, y) : W.fg(x, y);
    if (!id) return giu;
    var d = D[id];
    if (d.liv >= 99) return giu;
    if (strato === 1) {
      scrivi(bgA, W.diff.bg, x, y, 0);
      if (d.drop) giu.push(d.drop);
      LQ.intorno(x, y);
      return giu;
    }
    scrivi(fgA, W.diff.fg, x, y, 0);
    if (d.drop) giu.push(d.drop);
    var i = y * LW + u.giraT(x);
    if (id === 27) {
      /* la cassa rotta lascia cadere quello che aveva dentro */
      var cs = W.casse[i];
      if (cs) {
        if (!cs.c && P.O && P.O.riempiCassa) cs.c = P.O.riempiCassa(cs, i);
        (cs.c || []).forEach(function (o) { if (o) giu.push(o); });
        delete W.casse[i];
      }
    }
    if (id === 28 || id === 29) {
      /* la porta è alta tre: viene via tutta */
      for (var dy = -2; dy <= 2; dy++) {
        if (dy && (W.fg(x, y + dy) === 28 || W.fg(x, y + dy) === 29)) scrivi(fgA, W.diff.fg, x, y + dy, 0);
      }
    }
    if (d.albero) abbatti(x, y, giu);
    /* chi stava appoggiato sopra cade */
    var su = W.fg(x, y - 1);
    if (su && D[su].appoggio) giu = giu.concat(W.togli(x, y - 1, 0));
    if (su === 37 || su === 25) giu = giu.concat(W.togli(x, y - 1, 0));
    LQ.intorno(x, y);
    /* la cenere, la neve, la ghiaia che stavano sopra: cadono */
    provaCadere(x, y - 1);
    return giu;
  };

  /* un tronco tagliato porta giù tutto l'albero che ha sopra */
  var TRONCHI_N = { 152: 1, 159: 1 };
  function abbatti(x, y, giu) {
    var fila = [[x, y - 1], [x - 1, y - 1], [x + 1, y - 1]], visti = {}, n = 0;
    while (fila.length && n < 160) {
      var p = fila.pop();
      var k = u.giraT(p[0]) + "," + p[1];
      if (visti[k]) continue;
      visti[k] = 1;
      var id = W.fg(p[0], p[1]);
      if (!id || !D[id].albero) continue;
      if (p[1] > y) continue;
      n++;
      scrivi(fgA, W.diff.fg, p[0], p[1], 0);
      if (id === 22) giu.push("legno");
      /* gli alberi nuovi: il tronco dà sempre il suo, il resto a volte */
      else if (D[id].intero && D[id].drop && (TRONCHI_N[id] || u.hash(p[0] * 1.7 + p[1] * 3.3) < 0.4)) giu.push(D[id].drop);
      else if (u.hash(p[0] * 3.1 + p[1]) < 0.06) giu.push("occhio");
      fila.push([p[0], p[1] - 1], [p[0] - 1, p[1]], [p[0] + 1, p[1]], [p[0], p[1] + 1]);
      /* i tronchi storti (la palma) si attaccano in diagonale */
      if (D[id].intero) fila.push([p[0] - 1, p[1] - 1], [p[0] + 1, p[1] - 1]);
    }
  }

  /* la porta: E la apre e la chiude, tutta l'altezza insieme */
  W.porta = function (x, y) {
    var id = W.fg(x, y);
    if (id !== 28 && id !== 29) return false;
    var nuovo = id === 28 ? 29 : 28;
    var y0 = y;
    while (W.fg(x, y0 - 1) === id) y0--;
    for (var yy = y0; W.fg(x, yy) === id; yy++) scrivi(fgA, W.diff.fg, x, yy, nuovo);
    return true;
  };
  /* una porta nuova si mette alta tre, se c'è posto */
  W.mettiPorta = function (x, y) {
    for (var k = 0; k < 3; k++) if (W.fg(x, y - k)) return false;
    if (!B.solido(W.fg(x, y + 1))) return false;
    for (k = 0; k < 3; k++) scrivi(fgA, W.diff.fg, x, y - k, 28);
    return true;
  };

  /* un'esplosione: si porta via i blocchi in un cerchio (non l'inchiostro) */
  W.esplodi = function (cx, cy, r) {
    var giu = [];
    for (var dy = -r; dy <= r; dy++) for (var dx = -r; dx <= r; dx++) {
      if (dx * dx + dy * dy > r * r + 0.5) continue;
      var x = cx + dx, y = cy + dy;
      var id = W.fg(x, y);
      if (!id || D[id].liv >= 99 || id === 27) continue;
      var g0 = W.togli(x, y, 0);
      /* metà di quello che salta per aria si perde */
      g0.forEach(function (o) { if (Math.random() < 0.5) giu.push(o); });
    }
    return giu;
  };

  /* ============================================================
     LA GRAVITÀ — cenere, neve di latte, ghiaia e fieno non stanno
     in aria: se sotto si toglie l'appoggio, si staccano e cadono, e
     dove arrivano si posano di nuovo. Cadendo fanno male.
     ============================================================ */
  var cadenti = W.cadenti = [];
  function regge(x, y) {
    if (y >= LH) return true;
    var id = W.fg(x, y);
    return !!(id && D[id].s === 1);
  }
  function provaCadere(x, y) {
    if (y < 0 || y >= LH - 1) return;
    var id = W.fg(x, y);
    if (!id || !D[id].cade || regge(x, y + 1)) return;
    scrivi(fgA, W.diff.fg, x, y, 0);
    cadenti.push({ x: u.giraT(x), y: y * TS, vy: 0, id: id, t: 0 });
    /* quello che c'era sopra adesso è in aria anche lui */
    provaCadere(x, y - 1);
  }
  W.provaCadere = provaCadere;
  function posa(f) {
    var x = f.x, y = Math.floor(f.y / TS + 0.5);
    while (y > 0 && W.fg(x, y) && D[W.fg(x, y)].s === 1) y--;
    var c0 = W.fg(x, y);
    /* le cose piccole (ciuffi, lumini, erba) restano schiacciate */
    if (c0 && c0 !== 27 && D[c0].liv < 99) scrivi(fgA, W.diff.fg, x, y, 0);
    if (W.fg(x, y)) return;
    scrivi(fgA, W.diff.fg, x, y, f.id);
    var i = y * LW + x;
    if (lq[i]) {
      lqSporco[regioneDi[x]] = 1;
      var su = i - LW;
      if (su >= 0 && !B.solido(fgA[su])) { lq[su] = Math.min(8, lq[su] + lq[i]); lt[su] = lt[i]; LQ.attiva(su); }
      lq[i] = 0; lt[i] = 0;
    }
    LQ.intorno(x, y);
  }
  W.passoCadute = function (dt) {
    var C = P.C, BE = P.BE;
    for (var k = cadenti.length - 1; k >= 0; k--) {
      var f = cadenti[k];
      f.t += dt;
      f.vy = Math.min(f.vy + 1700 * dt, 820);
      var ny = f.y + f.vy * dt;
      var giu = Math.floor((ny + TS) / TS);
      if (giu >= LH || regge(f.x, giu)) {
        f.y = (giu - 1) * TS;
        posa(f);
        cadenti.splice(k, 1);
        if (P.snd) P.snd("atterra", 0.5);
        if (P.FX && P.FX.polvere) P.FX.polvere(f.x * TS + TS / 2, f.y + TS, D[f.id].c1 || "#777", 4);
        continue;
      }
      f.y = ny;
      /* chi sta sotto si prende il colpo */
      var fx = f.x * TS;
      if (f.vy > 260 && C && C.vita > 0 && !f.colpito) {
        var dx = u.dxPx(fx + TS / 2, C.x);
        if (Math.abs(dx) < TS * 0.5 + 10 && f.y + TS > C.y - 50 && f.y < C.y) {
          f.colpito = true;
          if (C.ferisci) C.ferisci(6, fx + TS / 2, 120, "caduta");
        }
      }
      if (f.vy > 260 && BE && BE.tutti) for (var q = 0; q < BE.tutti.length; q++) {
        var e = BE.tutti[q];
        if (e.vita <= 0 || e.s.amico || f.colpite === e) continue;
        if (Math.abs(u.dxPx(fx + TS / 2, e.x)) < TS * 0.5 + e.w && f.y + TS > e.y - e.h && f.y < e.y) { f.colpite = e; BE.ferisci(e, 14, fx + TS / 2, 120); }
      }
    }
  };
  W.disegnaCadute = function (c, camX, camY, vw, vh) {
    for (var k = 0; k < cadenti.length; k++) {
      var f = cadenti[k], X = u.dxPx(camX, f.x * TS), Y = f.y - camY;
      if (X < -TS || X > vw + TS || Y < -TS || Y > vh + TS) continue;
      B.icona(c, f.id, X, Y, TS);
    }
  };

  /* ============================================================
     I LIQUIDI — un automa cellulare, solo dove serve
     ============================================================ */
  var LQ = W.LQ = {};
  var attivi = [], segnati = new Uint8Array(N);
  LQ.attiva = function (i) {
    if (i < 0 || i >= N || segnati[i]) return;
    segnati[i] = 1;
    attivi.push(i);
  };
  /* si dimenticano solo quelli in fila: rifare a zero tutto il segno
     del mondo grande costerebbe troppo */
  LQ.svuota = function () {
    for (var k = 0; k < attivi.length; k++) segnati[attivi[k]] = 0;
    attivi.length = 0;
  };
  /* i liquidi di una regione appena nata si assestano subito, prima
     che qualcuno guardi; quelli che si muovevano altrove aspettano */
  function assesta(x0, x1) {
    var fuori = attivi;
    attivi = [];
    for (var y = 0; y < LH; y++) {
      var r = y * LW;
      for (var x = x0; x < x1; x++) { var i = r + x; if (lq[i] && lt[i] !== 1) LQ.attiva(i); }
    }
    for (var k = 0; k < 40 && attivi.length > 0; k++) LQ.passo(200000);
    LQ.svuota();
    attivi = fuori;
  }
  LQ.n = function () { return attivi.length; };
  LQ.intorno = function (x, y) {
    for (var dy = -1; dy <= 1; dy++) for (var dx = -1; dx <= 1; dx++) {
      var yy = y + dy;
      if (yy < 0 || yy >= LH) continue;
      var i = yy * LW + u.giraT(x + dx);
      if (lq[i]) LQ.attiva(i);
    }
  };
  function bloccato(i) { return B.solido(fgA[i]); }
  LQ.passo = function (budget) {
    var lista = attivi;
    attivi = [];
    var n = Math.min(lista.length, budget || 3000), i, k;
    for (k = n; k < lista.length; k++) attivi.push(lista[k]);
    for (k = 0; k < n; k++) segnati[lista[k]] = 0;
    for (k = 0; k < n; k++) {
      i = lista[k];
      var a = lq[i];
      if (!a) continue;
      var t = lt[i], cambiato = false;
      var y = (i / LW) | 0, x = i - y * LW;
      /* giù */
      if (y + 1 < LH) {
        var gi = i + LW;
        if (!bloccato(gi) && (lt[gi] === t || !lq[gi]) && lq[gi] < 8) {
          var m = Math.min(a, 8 - lq[gi]);
          lq[gi] += m; lt[gi] = t; a -= m; cambiato = true;
          LQ.attiva(gi);
        }
      }
      /* di lato */
      if (a > 1) {
        var sx = y * LW + (x === 0 ? LW - 1 : x - 1), dx = y * LW + (x === LW - 1 ? 0 : x + 1);
        var okS = !bloccato(sx) && (lt[sx] === t || !lq[sx]);
        var okD = !bloccato(dx) && (lt[dx] === t || !lq[dx]);
        var fS = okS ? Math.floor((a - lq[sx]) / 3) : 0;
        var fD = okD ? Math.floor((a - lq[dx]) / 3) : 0;
        if (fS > 0) { lq[sx] += fS; lt[sx] = t; a -= fS; cambiato = true; LQ.attiva(sx); }
        if (fD > 0) { lq[dx] += fD; lt[dx] = t; a -= fD; cambiato = true; LQ.attiva(dx); }
        /* l'ultima goccia: se un lato è vuoto e l'altro no, scivola */
        if (!cambiato && a >= 2) {
          if (okS && lq[sx] + 1 < a) { lq[sx]++; lt[sx] = t; a--; cambiato = true; LQ.attiva(sx); }
          else if (okD && lq[dx] + 1 < a) { lq[dx]++; lt[dx] = t; a--; cambiato = true; LQ.attiva(dx); }
        }
      }
      lq[i] = a;
      if (!a) lt[i] = 0;
      if (cambiato) {
        lqSporco[regioneDi[x]] = 1;
        LQ.attiva(i);
        if (y > 0 && lq[i - LW]) LQ.attiva(i - LW);
      }
    }
  };

  /* IL DISEGNO DEI LIQUIDI. Il pelo non è a gradini: ogni casella di
     superficie si unisce alle vicine con una riga inclinata, e sopra
     ci corrono due onde (le stesse per i vicini, così non si spezza).
     Sotto, il colore si fa più fondo e più pieno più si scende; vicino
     al pelo passano le strisce di luce, e dal fondo salgono le bolle.
     I tipi: 1 il mare nero, 2 il latte, 3 il sangue, 4 l'acqua chiara */
  var COLORI_LQ = {
    1: { su: [38, 78, 108], giu: [8, 16, 30], a0: 0.55, a1: 0.9, pelle: "rgba(170,210,235,0.8)", luce: "rgba(170,215,240,", bolle: 1 },
    2: { su: [238, 232, 216], giu: [200, 192, 172], a0: 0.86, a1: 0.96, pelle: "rgba(255,255,250,0.9)", luce: "rgba(255,255,255,", bolle: 0 },
    3: { su: [150, 20, 24], giu: [70, 4, 8], a0: 0.72, a1: 0.92, pelle: "rgba(230,80,80,0.75)", luce: "rgba(255,120,120,", bolle: 0 },
    4: { su: [70, 150, 205], giu: [16, 44, 100], a0: 0.42, a1: 0.8, pelle: "rgba(200,235,255,0.85)", luce: "rgba(210,240,255,", bolle: 1 }
  };
  LQ.COLORI = COLORI_LQ;
  function onda(xe, t) { return Math.sin(t * 2.3 + xe * 0.55) * 1.3 + Math.sin(t * 1.4 - xe * 1.7) * 0.6; }
  function livello(i) { return lq[i] ? (i >= LW && lq[i - LW] ? 8 : lq[i]) : 0; }
  LQ.disegna = function (c, camX, camY, vw, vh, t) {
    var x0 = Math.floor(camX / TS) - 1, x1 = Math.floor((camX + vw) / TS) + 1;
    var y0 = Math.max(0, Math.floor(camY / TS) - 1), y1 = Math.min(LH - 1, Math.floor((camY + vh) / TS) + 1);
    for (var x = x0; x <= x1; x++) {
      var gx = u.giraT(x), X = x * TS - camX;
      /* quanto liquido c'è sopra la prima riga che si vede */
      var fondo = 0;
      for (var yy = y0 - 1; yy >= 0 && yy > y0 - 14 && lq[yy * LW + gx]; yy--) fondo++;
      for (var y = y0; y <= y1; y++) {
        var i = y * LW + gx;
        var a = lq[i];
        if (!a) { fondo = 0; continue; }
        var col = COLORI_LQ[lt[i]] || COLORI_LQ[1];
        var Y = y * TS - camY;
        var sopra = y > 0 ? lq[i - LW] : 0;
        var k = Math.min(1, fondo / 10);
        var r = Math.round(col.su[0] + (col.giu[0] - col.su[0]) * k), g = Math.round(col.su[1] + (col.giu[1] - col.su[1]) * k), b = Math.round(col.su[2] + (col.giu[2] - col.su[2]) * k);
        c.fillStyle = "rgba(" + r + "," + g + "," + b + "," + (col.a0 + (col.a1 - col.a0) * k) + ")";
        if (sopra) {
          c.fillRect(X, Y, TS + 0.5, TS + 0.5);
        } else {
          /* la superficie: i due bordi alla media coi vicini */
          var iS = y * LW + (gx === 0 ? LW - 1 : gx - 1), iD = y * LW + (gx === LW - 1 ? 0 : gx + 1);
          var lS = B.solido(fgA[iS]) ? a : (livello(iS) || a * 0.5), lD = B.solido(fgA[iD]) ? a : (livello(iD) || a * 0.5);
          var hS = TS * (a + lS) / 16, hD = TS * (a + lD) / 16;
          var oS = onda(x, t) * Math.min(1, a / 3), oD = onda(x + 1, t) * Math.min(1, a / 3);
          var tS = Y + TS - hS + oS, tD = Y + TS - hD + oD;
          c.beginPath(); c.moveTo(X, Y + TS + 0.5); c.lineTo(X, tS); c.lineTo(X + TS + 0.5, tD); c.lineTo(X + TS + 0.5, Y + TS + 0.5); c.fill();
          c.strokeStyle = col.pelle; c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(X, tS); c.lineTo(X + TS + 0.5, tD); c.stroke();
          c.strokeStyle = col.luce + "0.18)"; c.lineWidth = 1;
          c.beginPath(); c.moveTo(X, tS + 3.5); c.lineTo(X + TS + 0.5, tD + 3.5); c.stroke();
          /* il rumore statico del mare nero, e i riflessi che ballano */
          if (((x * 13 + Math.floor(t * 9)) % 7) === 0) {
            c.fillStyle = col.luce + "0.35)";
            c.fillRect(X + ((x * 7) % (TS - 4)), (tS + tD) / 2 + 2, 4, 1);
          }
        }
        /* le strisce di luce vicino al pelo */
        if (fondo < 5) {
          var ls = Math.sin(t * 1.6 + x * 0.9 + y * 1.3) * 0.5 + 0.5;
          if (ls > 0.72) { c.fillStyle = col.luce + ((ls - 0.72) * 0.35 * (1 - fondo / 5)) + ")"; c.fillRect(X + (x * 5 % 12), Y + 4, 7, TS - 6); }
        }
        /* le bolle che salgono */
        if (col.bolle && fondo > 1) {
          var hb = u.hash(gx * 7.13 + y * 3.71);
          if (hb < 0.07) {
            var by = Y + TS - ((t * 26 + hb * 400) % TS), bx = X + 4 + hb * 150 % (TS - 8) + Math.sin(t * 4 + hb * 40) * 1.5;
            c.strokeStyle = col.luce + "0.55)"; c.lineWidth = 1;
            c.beginPath(); c.arc(bx, by, 1.6 + hb * 18, 0, 6.3); c.stroke();
          }
        }
        fondo++;
      }
    }
  };

  /* ============================================================
     LA LUCE — una griglia piccola, un pixel per blocco, sfumata
     ============================================================ */
  var LUCE = W.LUCE = { sporco: true, x0: 0, y0: 0, w: 0, h: 0, l: null, cv: null };
  LUCE.dinamiche = [];
  LUCE.calcola = function (tx0, ty0, w, h, sole) {
    var n = w * h;
    if (!LUCE.l || LUCE.l.length < n) LUCE.l = new Float32Array(n);
    var L = LUCE.l, x, y, i, id, b, v;
    for (y = 0; y < h; y++) {
      var ty = ty0 + y;
      for (x = 0; x < w; x++) {
        i = y * w + x;
        if (ty < 0) { L[i] = sole; continue; }
        if (ty >= LH) { L[i] = 0; continue; }
        var gi = ty * LW + u.giraT(tx0 + x);
        id = fgA[gi]; b = bgA[gi];
        v = 0;
        if (!b && !D[id].opaco) v = sole;
        if (D[id].luce) v = Math.max(v, D[id].luce);
        if (lq[gi] && lt[gi] === 2) v = Math.max(v, 0.12);
        L[i] = v;
      }
    }
    var dl = LUCE.dinamiche;
    for (var q = 0; q < dl.length; q++) {
      var s = dl[q];
      var lx = Math.floor(u.dxPx(tx0 * TS, s.x) / TS), ly = Math.floor(s.y / TS) - ty0;
      if (lx >= 0 && lx < w && ly >= 0 && ly < h) L[ly * w + lx] = Math.max(L[ly * w + lx], s.v);
    }
    /* quanto si perde passando: nell'aria poco, nella roccia di più
       (ma non tanto da far diventare nera la terra appena sotto l'erba:
       il giorno entra per qualche blocco anche nel pieno) */
    var att = LUCE.att || (LUCE.att = new Float32Array(n));
    if (att.length < n) att = LUCE.att = new Float32Array(n);
    for (y = 0; y < h; y++) {
      for (x = 0; x < w; x++) {
        var ty2 = ty0 + y;
        if (ty2 < 0 || ty2 >= LH) { att[y * w + x] = 0.09; continue; }
        var gi2 = ty2 * LW + u.giraT(tx0 + x);
        att[y * w + x] = D[fgA[gi2]].opaco ? 0.14 : (lq[gi2] > 4 ? 0.1 : 0.065);
      }
    }
    sfuma(L, att, w, h, 2);

    /* IL COLORE DELLA LUCE: le fonti non fanno tutte la stessa luce.
       Tre griglie in più (rosso, verde, blu) che partono solo dalle
       cose accese — il sole no, lui è il bianco di fondo — e si
       spargono con le stesse regole. Poi si sommano sopra il buio */
    if (!LUCE.r || LUCE.r.length < n) { LUCE.r = new Float32Array(n); LUCE.g = new Float32Array(n); LUCE.b = new Float32Array(n); }
    var Rr = LUCE.r, Gg = LUCE.g, Bb = LUCE.b, col = false;
    for (y = 0; y < h; y++) {
      var ty3 = ty0 + y;
      for (x = 0; x < w; x++) {
        i = y * w + x;
        Rr[i] = Gg[i] = Bb[i] = 0;
        if (ty3 < 0 || ty3 >= LH) continue;
        var gi3 = ty3 * LW + u.giraT(tx0 + x);
        var dd = D[fgA[gi3]];
        if (dd.luce && dd.rgb) {
          Rr[i] = dd.rgb[0] * dd.luce; Gg[i] = dd.rgb[1] * dd.luce; Bb[i] = dd.rgb[2] * dd.luce; col = true;
        } else if (lq[gi3] && lt[gi3] === 3) {
          /* il sangue fa un poco di luce rossa, come la carne viva */
          Rr[i] = 0.25; col = true;
        }
      }
    }
    for (q = 0; q < dl.length; q++) {
      s = dl[q];
      if (!s.rgb) continue;
      lx = Math.floor(u.dxPx(tx0 * TS, s.x) / TS); ly = Math.floor(s.y / TS) - ty0;
      if (lx >= 0 && lx < w && ly >= 0 && ly < h) {
        i = ly * w + lx;
        Rr[i] = Math.max(Rr[i], s.rgb[0] * s.v); Gg[i] = Math.max(Gg[i], s.rgb[1] * s.v); Bb[i] = Math.max(Bb[i], s.rgb[2] * s.v); col = true;
      }
    }
    LUCE.colore = col;
    if (col) { sfuma(Rr, att, w, h, 2); sfuma(Gg, att, w, h, 2); sfuma(Bb, att, w, h, 2); }
    LUCE.x0 = tx0; LUCE.y0 = ty0; LUCE.w = w; LUCE.h = h;
  };
  /* la luce si sparge: due passate avanti e indietro, e ogni passo
     costa quanto dice att */
  function sfuma(L, att, w, h, giri) {
    var x, y, i, v;
    for (var giro = 0; giro < giri; giro++) {
      for (y = 0; y < h; y++) for (x = 0; x < w; x++) {
        i = y * w + x;
        v = L[i];
        if (x > 0) v = Math.max(v, L[i - 1] - att[i]);
        if (y > 0) v = Math.max(v, L[i - w] - att[i]);
        L[i] = v;
      }
      for (y = h - 1; y >= 0; y--) for (x = w - 1; x >= 0; x--) {
        i = y * w + x;
        v = L[i];
        if (x < w - 1) v = Math.max(v, L[i + 1] - att[i]);
        if (y < h - 1) v = Math.max(v, L[i + w] - att[i]);
        L[i] = v;
      }
    }
  }
  /* quanta luce c'è in un punto del mondo (per le bestie che temono il buio) */
  LUCE.a = function (px, py) {
    var x = Math.floor(u.dxPx(LUCE.x0 * TS, px) / TS), y = Math.floor(py / TS) - LUCE.y0;
    if (x < 0 || y < 0 || x >= LUCE.w || y >= LUCE.h || !LUCE.l) return 1;
    return LUCE.l[y * LUCE.w + x];
  };
  /* il buio sopra al disegno: un pixel per blocco, ingrandito liscio */
  LUCE.disegna = function (c, camX, camY, notte) {
    var w = LUCE.w, h = LUCE.h;
    if (!w) return;
    if (!LUCE.cv) { LUCE.cv = root.document.createElement("canvas"); }
    if (LUCE.cv.width !== w || LUCE.cv.height !== h) { LUCE.cv.width = w; LUCE.cv.height = h; LUCE.img = null; }
    var lc = LUCE.cv.getContext("2d");
    if (!LUCE.img) LUCE.img = lc.createImageData(w, h);
    var d = LUCE.img.data, L = LUCE.l;
    var r0 = notte ? 4 : 6, g0 = notte ? 5 : 4, b0 = notte ? 14 : 8;
    for (var i = 0, n = w * h; i < n; i++) {
      var v = L[i];
      if (v > 1) v = 1;
      var a = 1 - v;
      a = a * a * (3 - 2 * a);
      d[i * 4] = r0; d[i * 4 + 1] = g0; d[i * 4 + 2] = b0;
      d[i * 4 + 3] = Math.round(a * 248);
    }
    lc.putImageData(LUCE.img, 0, 0);
    c.save();
    c.imageSmoothingEnabled = true;
    var X = u.dxPx(camX, LUCE.x0 * TS) - TS / 2, Y = LUCE.y0 * TS - camY - TS / 2;
    c.drawImage(LUCE.cv, 0, 0, w, h, X, Y, w * TS + TS, h * TS + TS);
    /* il colore: sommato sopra, piano. Le lampade scaldano, i neon
       raffreddano, la carne viva e il sangue arrossano */
    if (LUCE.colore) {
      if (!LUCE.cvc) LUCE.cvc = root.document.createElement("canvas");
      if (LUCE.cvc.width !== w || LUCE.cvc.height !== h) { LUCE.cvc.width = w; LUCE.cvc.height = h; LUCE.imgc = null; }
      var tc = LUCE.cvc.getContext("2d");
      if (!LUCE.imgc) LUCE.imgc = tc.createImageData(w, h);
      var dc = LUCE.imgc.data, Rr = LUCE.r, Gg = LUCE.g, Bb = LUCE.b;
      for (var k = 0, nn = w * h; k < nn; k++) {
        var r = Rr[k], gg = Gg[k], bb = Bb[k], mx = Math.max(r, gg, bb);
        if (mx <= 0.01) { dc[k * 4 + 3] = 0; continue; }
        dc[k * 4] = Math.min(255, r / mx * 255); dc[k * 4 + 1] = Math.min(255, gg / mx * 255); dc[k * 4 + 2] = Math.min(255, bb / mx * 255);
        dc[k * 4 + 3] = Math.round(Math.min(1, mx) * 255);
      }
      tc.putImageData(LUCE.imgc, 0, 0);
      c.globalCompositeOperation = "lighter";
      c.globalAlpha = notte ? 0.3 : 0.2;
      c.drawImage(LUCE.cvc, 0, 0, w, h, X, Y, w * TS + TS, h * TS + TS);
      c.globalAlpha = 1;
      c.globalCompositeOperation = "source-over";
    }
    c.restore();
  };

  /* ============================================================
     IL SALVATAGGIO — il seme, i cambiamenti, i liquidi, le casse
     ============================================================ */
  /* IL SALVATAGGIO DEL MONDO GRANDE (v: 2). Si salva il seme, i blocchi
     cambiati, le casse, e i liquidi regione per regione (solo quelle
     nate: le altre, se avevano liquidi salvati, li tengono com'erano).
     Il salvataggio di prima (v: 1, il pianeta piccolo) non si legge
     qui: resta dov'è, intatto (gioco.js ne prende solo lo zaino). */
  function rleRegione(b) {
    /* i liquidi: tipo*9+quantità, a corse, riga per riga dentro la regione */
    var out = [], prec = -1, conta = 0;
    for (var y = 0; y < LH; y++) {
      var r = y * LW;
      for (var x = b.x0; x < b.x1; x++) {
        var i = r + x, v = lq[i] ? lt[i] * 9 + lq[i] : 0;
        if (v === prec) conta++;
        else { if (conta) out.push(prec, conta); prec = v; conta = 1; }
      }
    }
    out.push(prec, conta);
    return out;
  }
  function derleRegione(arr, b) {
    var n = 0, w = b.x1 - b.x0, tot = w * LH;
    for (var k = 0; k < arr.length; k += 2) {
      var v = arr[k], c = arr[k + 1];
      for (var j = 0; j < c && n < tot; j++, n++) {
        var i = Math.floor(n / w) * LW + b.x0 + (n % w);
        /* nella roccia (ricostruita dal seme) il liquido non può stare */
        if (v && B.solido(fgA[i])) { lq[i] = 0; lt[i] = 0; continue; }
        lq[i] = v % 9; lt[i] = Math.floor(v / 9);
      }
    }
  }
  function coppie(o) {
    var out = [];
    for (var k in o) if (o.hasOwnProperty(k)) out.push(+k, o[k]);
    return out;
  }
  W.esporta = function () {
    var casse = {};
    for (var k in W.casse) if (W.casse.hasOwnProperty(k)) casse[k] = W.casse[k];
    var liq = {};
    for (var r = 0; r < NR; r++) {
      if (statoR[r] === 2) {
        /* si rifà solo dove qualcosa si è mosso dall'ultima volta */
        if (lqSporco[r] || !lqCache[r]) { lqCache[r] = rleRegione(BIOMI[r]); lqSporco[r] = 0; }
        liq[r] = lqCache[r];
      } else if (attesa.lq[r]) liq[r] = attesa.lq[r];
    }
    return {
      v: 2, lw: LW, lh: LH, seme: W.seme, mappa: firma(),
      fg: coppie(W.diff.fg), bg: coppie(W.diff.bg),
      lq: liq,
      casse: casse
    };
  };
  /* com'è fatto il giro del mondo: se cambia, i vecchi cambiamenti non
     stanno più al loro posto e si lasciano andare (lo zaino resta) */
  function firma() { return BIOMI.map(function (b) { return b.id + b.w; }).join(","); }
  W.importa = function (o) {
    if (!o || o.v !== 2 || o.lw !== LW || o.lh !== LH) return false;
    W.genera(o.seme);
    W.mappaCambiata = (o.mappa || "") !== firma();
    if (W.mappaCambiata) { B.svuota(); return true; }
    var i, k, r;
    /* i cambiamenti aspettano che la loro regione nasca (finisci) */
    for (k = 0; k < o.fg.length; k += 2) {
      i = o.fg[k]; W.diff.fg[i] = o.fg[k + 1];
      r = regioneDi[i % LW]; attesa.fg[r].push(i, o.fg[k + 1]);
    }
    for (k = 0; k < o.bg.length; k += 2) {
      i = o.bg[k]; W.diff.bg[i] = o.bg[k + 1];
      r = regioneDi[i % LW]; attesa.bg[r].push(i, o.bg[k + 1]);
    }
    if (o.lq) for (var kr in o.lq) if (o.lq.hasOwnProperty(kr)) attesa.lq[+kr] = o.lq[kr];
    if (o.casse) W.casse = o.casse;
    B.svuota();
    return true;
  };
})(typeof window !== "undefined" ? window : globalThis);
