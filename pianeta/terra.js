/* ============================================================
   IL PIANETA — LA TERRA (terra.js)
   Il mondo in memoria, come nasce, e come cambia.

   Il pianeta è un anello di 1400 × 360 blocchi: due strati (davanti e
   il muro di fondo) e i liquidi (il mare nero, il latte, il sangue).
   Nasce da un seme, sempre uguale a sé stesso: quello che si salva è
   solo il seme e quello che è stato cambiato (scavato, costruito), più
   i liquidi, che si muovono da soli.

   IL GIRO, da ovest a est (e poi si ricomincia):
     mare nero     i grattacieli affondati, l'acqua che fa rumore
     spiaggia      la cenere, i lampioni a croce, LA BUCA DELLA METRO:
                   i gradini che scendono alla stazione delle terre
     bosco rosso   i tronchi di carne, le chiome con gli occhi, il nido
                   del ragno grande come il sole
     rovine        colonne tagliate, il tempio con la porta accesa
     città         il marmo, i palazzi a piani, l'armeria
     fabbriche     Latte Materno: lamiera, tubi, cisterne di latte
     piana         la cenere che fa le dune, e una costola enorme
   Sotto, dappertutto: pietra, pietra nera, vene d'ossa, di ferro e
   d'occhi, cantine murate, carne viva, e in fondo l'inchiostro.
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
     I BIOMI — sette tratti in fila sull'anello
     ============================================================ */
  var BIOMI = W.BIOMI = [
    { id: "mare", w: 120, nome: "il mare nero" },
    { id: "spiaggia", w: 200, nome: "la spiaggia di cenere" },
    { id: "bosco", w: 250, nome: "il bosco rosso" },
    { id: "rovine", w: 170, nome: "le rovine" },
    { id: "citta", w: 240, nome: "Lucidus City" },
    { id: "fabbriche", w: 250, nome: "le fabbriche Latte Materno" },
    { id: "piana", w: 170, nome: "la piana di cenere" }
  ];
  var acc = 0;
  BIOMI.forEach(function (b) { b.x0 = acc; acc += b.w; b.x1 = acc; });
  W.BIOMA = {};
  BIOMI.forEach(function (b) { W.BIOMA[b.id] = b; });

  function biomaDi(x) {
    x = u.giraT(Math.floor(x));
    for (var i = 0; i < BIOMI.length; i++) if (x < BIOMI[i].x1) return BIOMI[i];
    return BIOMI[0];
  }
  W.bioma = function (tx) { return biomaDi(tx).id; };
  W.biomaNome = function (tx) { return biomaDi(tx).nome; };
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

  /* il livello del mare (riga), e la forma di ogni bioma */
  var MARE = W.MARE = 116;
  var FORMA = {
    mare: { base: 146, amp: 8, cella: 35 },
    spiaggia: { base: 117, amp: 3, cella: 25 },
    bosco: { base: 111, amp: 9, cella: 28 },
    rovine: { base: 109, amp: 7, cella: 20 },
    citta: { base: 112, amp: 0.6, cella: 50 },
    fabbriche: { base: 114, amp: 1.5, cella: 50 },
    piana: { base: 114, amp: 8, cella: 35 }
  };
  function altezzaPura(x, id, s) {
    var f = FORMA[id];
    var n = u.rumore1(x, f.cella, s + 3) * 0.7 + u.rumore1(x, f.cella / 5, s + 9) * 0.3;
    return f.base + (n - 0.5) * 2 * f.amp;
  }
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
    mare: [41, 2], spiaggia: [1, 2], bosco: [3, 4], rovine: [2, 5],
    citta: [2, 9], fabbriche: [2, 2], piana: [1, 2]
  };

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

  W.genera = function (seme) {
    W.seme = seme;
    fgA.fill(0); bgA.fill(0); lq.fill(0); lt.fill(0);
    W.casse = {}; W.luoghi = {};
    W.diff = { fg: {}, bg: {} };
    var R = u.mulberry(seme * 7919 + 17);
    var s = seme % 9973;
    var x, y, i, h;

    for (x = 0; x < LW; x++) W.alto[x] = altezza(x, s);

    /* 1. la roccia: strati, grotte, vene */
    for (x = 0; x < LW; x++) {
      h = W.alto[x];
      var bio = biomaDi(x).id;
      var su = SUOLO[bio];
      var sd = 4 + Math.floor(u.rumore1(x, 14, s + 31) * 5);
      var sd2 = sd + (bio === "bosco" ? 10 + Math.floor(u.rumore1(x, 20, s + 37) * 10) : 3);
      var nero = 215 + Math.floor(u.rumore1(x, 40, s + 41) * 22);
      var fondoInk = LH - 5 - Math.floor(u.rumore1(x, 10, s + 43) * 3);
      for (y = h; y < LH; y++) {
        var d = y - h, id;
        if (y >= fondoInk || y === LH - 1) id = 19;
        else if (d < sd) id = su[0];
        else if (d < sd2) id = su[1];
        else if (y < nero) id = 5;
        else id = 6;
        /* la carne viva in fondo, a sacche */
        if (id === 6 && y > 285 && u.fbm2(x, y, 35, 24, s + 51) > 0.6) id = 18;
        i = y * LW + x;
        fgA[i] = id;
        if (d >= 2) bgA[i] = id === 19 ? 6 : id;
        /* le vene: solo nella pietra */
        if (id === 5 || id === 6) {
          if (d > 8 && d < 140 && u.rumore2(x, y, 8, 8, s + 61) > 0.8) fgA[i] = 15;
          else if (d > 28 && u.rumore2(x, y, 8, 8, s + 67) > 0.82) fgA[i] = 16;
          else if (y > 225 && u.rumore2(x, y, 8, 8, s + 71) > 0.83) fgA[i] = 17;
          else if (u.ih(x, y, s + 73) < 0.0035) fgA[i] = 40;
        }
      }
    }

    /* 2. le grotte: gallerie (rumore a cresta) e caverne (bolle) */
    for (x = 0; x < LW; x++) {
      h = W.alto[x];
      var bio2 = biomaDi(x).id;
      var vicinoSpawn = Math.abs(u.dxT(x, 150)) < 40;
      var bocca = (bio2 === "bosco" || bio2 === "rovine" || bio2 === "piana") ? 4 : 12;
      for (y = h + bocca; y < LH - 6; y++) {
        i = y * LW + x;
        var id2 = fgA[i];
        if (id2 === 19 || !id2) continue;
        if (vicinoSpawn && y < h + 22) continue;
        var dd = y - h;
        var larg = 0.028 + Math.min(0.03, dd / 6000);
        var n1 = u.fbm2(x, y, 40, 26, s + 81);
        var n2 = u.fbm2(x, y, 56, 18, s + 87);
        var buco = Math.abs(n1 - 0.5) < larg || (dd > 40 && Math.abs(n2 - 0.5) < larg * 0.8);
        if (!buco && dd > 26 && u.fbm2(x, y, 70, 40, s + 91) > 0.665) buco = true;
        if (buco) fgA[i] = 0;
      }
    }

    /* 3. il mare: si riempie dal centro verso i bordi, finché il fondo
       è sotto il livello del mare */
    var cm = Math.floor((BIOMI[0].x0 + BIOMI[0].x1) / 2);
    function riempiColonna(xx) {
      var hh = W.alto[u.giraT(xx)];
      if (hh <= MARE) return false;
      for (var yy = MARE; yy < hh; yy++) if (!g(xx, yy)) liquido(xx, yy, 1);
      return true;
    }
    for (x = cm; x < cm + 400; x++) if (!riempiColonna(x)) break;
    for (x = cm - 1; x > cm - 400; x--) if (!riempiColonna(x)) break;

    /* 4. le strutture */
    superficie(R, s);
    stazione(R);
    grattacieli(R);
    alberi(R, s);
    rovine(R);
    citta(R);
    fabbriche(R);
    piana(R);
    nido(R);
    cantine(R, s);
    pozze(R, s);

    /* il muro di fondo non c'è sopra la superficie originale: lì è cielo
       (a meno che una struttura non l'abbia messo) */
    W.diff = { fg: {}, bg: {} };
    /* i liquidi delle pozze si assestano subito: si fa scorrere il
       tempo un po', prima che qualcuno guardi */
    LQ.svuota();
    for (i = 0; i < N; i++) if (lq[i] && lt[i] !== 1) LQ.attiva(i);
    for (var k = 0; k < 40 && LQ.n() > 0; k++) LQ.passo(200000);
    LQ.svuota();
  };

  /* ---- la superficie: ciuffi, funghi, lampioni, rovi ----------- */
  function superficie(R, s) {
    for (var x = 0; x < LW; x++) {
      var h = W.alto[x], bio = biomaDi(x).id;
      if (g(x, h - 1) || !B.solido(g(x, h)) || W.liq(x, h - 1)) continue;
      var r = u.ih(x, 3, s + 101);
      if (bio === "spiaggia" || bio === "piana") {
        if (r < 0.12) metti(x, h - 1, 33);
        else if (bio === "spiaggia" && r > 0.985) lampione(x, h);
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
  var XSTAZ = 178;
  var SCALINI = 15;     /* i gradini dalla cenere alla banchina */
  var SALA = 84;        /* quanto è lunga la sala */
  var GALLERIA = 50;    /* quanto la fossa continua nella roccia, per lato
                           (non di più: a sinistra c'è il mare) */
  function stazione() {
    var x0 = XSTAZ, h = W.alto[x0];
    var i, x, y;
    /* il terreno intorno si spiana: la discesa ha un bordo dritto */
    for (i = -8; i < 14; i++) {
      var xx = x0 + i, hh = W.alto[u.giraT(xx)];
      for (y = Math.min(h, hh) - 8; y < h; y++) metti(xx, y, 0);
      for (y = h; y < hh; y++) metti(xx, y, 1);
      W.alto[u.giraT(xx)] = h;
    }
    var by = h + SCALINI;          /* la riga dove si sta in piedi in banchina */
    var cielo = by - 10;           /* il soffitto della sala */
    var f0 = by - 5;               /* dove comincia la fossa dei binari */
    var hx0 = x0 + 4, hx1 = hx0 + SALA;
    var gx0 = hx0 - GALLERIA, gx1 = hx1 + GALLERIA;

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
    for (i = 0; i < SCALINI; i++) {
      var xs = x0 + i, ys = h + i + 1;
      for (y = Math.min(h - 1, ys - 4); y < ys; y++) { metti(xs, y, 0); if (y >= h && y <= cielo) fondo(xs, y, 20); }
      metti(xs, ys, 21);
      if (ys <= cielo) { for (y = ys + 1; y <= cielo; y++) metti(xs, y, 21); }
    }
    /* 6. le colonne, i neon, le panche, gli orologi */
    var colonne = [];
    for (x = hx0 + 17; x < hx1 - 4; x += 12) {
      colonne.push(x);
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
    metti(x0 + 7, h + 4, 48);
    /* 7. in superficie: la tettoia, il cartello e il lampione */
    for (x = x0 - 1; x < x0 + 5; x++) metti(x, h - 5, 10);
    for (y = h - 4; y < h; y++) metti(x0 - 1, y, 37);
    metti(x0 - 3, h - 1, 37); metti(x0 - 3, h - 2, 37);
    metti(x0 - 3, h - 3, 36);
    metti(x0 + 2, h - 4, 48);
    lampione(x0 - 7, h);

    W.luoghi.metro = {
      x0: x0, h: h, by: by, cielo: cielo, f0: f0, hx0: hx0, hx1: hx1, gx0: gx0, gx1: gx1,
      colonne: colonne,
      /* dove si ferma la porta buona del treno: a metà sala */
      porta: hx0 + Math.floor(SALA * 0.55)
    };
    W.luoghi.stazione = { x: W.luoghi.metro.porta, y: by, nome: "la metro" };
    W.luoghi.risveglio = { x: 150, y: W.alto[150] - 1, nome: "la spiaggia" };
  }

  /* ---- I GRATTACIELI AFFONDATI nel mare nero ------------------ */
  function grattacieli(R) {
    var b = W.BIOMA.mare;
    var x = b.x0 + 14;
    while (x < b.x1 - 20) {
      var w = 6 + Math.floor(R() * 5);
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
  function alberi(R, s) {
    var b = W.BIOMA.bosco;
    var x = b.x0 + 8;
    while (x < b.x1 - 8) {
      var h = W.alto[u.giraT(x)];
      var piatto = Math.abs(W.alto[u.giraT(x - 1)] - h) < 2 && Math.abs(W.alto[u.giraT(x + 1)] - h) < 2;
      if (piatto && B.solido(g(x, h)) && !g(x, h - 1) || g(x, h - 1) === 33) {
        if (Math.abs(x - 445) > 22) albero(x, h, R);
      }
      x += 4 + Math.floor(R() * 6);
    }
    /* le ragnatele fra le chiome */
    for (var t = 0; t < 70; t++) {
      var xr = b.x0 + Math.floor(R() * b.w);
      var hr = W.alto[u.giraT(xr)] - 3 - Math.floor(R() * 10);
      if (!g(xr, hr)) metti(xr, hr, 30);
    }
    /* qualche albero anche sulla spiaggia di confine e nelle rovine */
    var rv = W.BIOMA.rovine;
    for (var q = 0; q < 6; q++) {
      var xa = rv.x0 + 10 + Math.floor(R() * (rv.w - 20));
      var ha = W.alto[u.giraT(xa)];
      if (!g(xa, ha - 1) || g(xa, ha - 1) === 33) albero(xa, ha, R);
    }
  }

  /* ---- LE CASSE: il contenuto si decide quando si apre --------- */
  function cassa(x, y, liv, bioma) {
    /* sotto ci vuole qualcosa: se non c'è, si fa un gradino */
    if (!B.solido(g(x, y + 1))) metti(x, y + 1, 8);
    metti(x, y, 27);
    W.casse[y * LW + u.giraT(x)] = { liv: liv, bioma: bioma, c: null };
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
  function rovine(R) {
    var b = W.BIOMA.rovine;
    var x = b.x0 + 10;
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

  /* ---- LA CITTÀ: palazzi a piani, scale a pioli, l'armeria ----- */
  function palazzo(x0, w, piani, h, R, armeria) {
    var muro = R() < 0.5 ? 8 : 9, P5 = 5, alt = piani * P5, i, y;
    for (i = 0; i < w; i++) {
      for (y = h - alt - 1; y < h; y++) {
        metti(x0 + i, y, 0);
        fondo(x0 + i, y, muro === 8 ? 9 : 8);
      }
    }
    for (y = h - alt - 1; y < h; y++) { metti(x0, y, muro); metti(x0 + w - 1, y, muro); }
    for (i = 0; i < w; i++) metti(x0 + i, h - alt - 1, 8);
    for (var p = 1; p < piani; p++) {
      var yp = h - p * P5;
      for (i = 1; i < w - 1; i++) metti(x0 + i, yp, 13);
    }
    /* le porte a terra, su tutti e due i lati */
    for (y = h - 3; y < h; y++) { metti(x0, y, 28); metti(x0 + w - 1, y, 28); }
    /* le finestre */
    for (p = 0; p < piani; p++) {
      var yf = h - p * P5 - 3;
      if (p > 0) { metti(x0, yf, 14); metti(x0 + w - 1, yf, 14); metti(x0, yf + 1, 14); metti(x0 + w - 1, yf + 1, 14); }
    }
    /* la scala a pioli: tutta l'altezza, su un lato */
    var xs = x0 + 2 + Math.floor(R() * (w - 4));
    for (y = h - alt; y < h; y++) metti(xs, y, 35);
    /* lumini e casse */
    for (p = 0; p < piani; p++) {
      var yy = h - p * P5 - 1;
      var xl = x0 + 1 + Math.floor(R() * (w - 2));
      if (!g(xl, yy)) metti(xl, yy, 24);
      if (R() < 0.3 && !armeria) {
        var xc = x0 + 1 + Math.floor(R() * (w - 2));
        if (!g(xc, yy)) cassa(xc, yy, 2, "citta");
      }
    }
    if (armeria) {
      W.luoghi.armeria = { x: x0 + Math.floor(w / 2), y: h - 1, nome: "l'armeria" };
      /* le armi appese al muro: solo disegno, le vende lui */
      metti(x0 + 2, h - 1, 24); metti(x0 + w - 3, h - 1, 24);
    }
  }
  /* LUCIDUS CITY. Non è una strada: è una gola. I palazzi sono più
     alti e più stretti di prima, e fra l'uno e l'altro, in alto,
     passano le passerelle di grata coi cavi sopra. Sui muri di fuori
     sono appese le insegne: figure al neon, mai parole, perché qui
     nessuno ha imparato a leggere. Il marmo e i mattoni restano
     quelli della città di prima. */
  function insegna(x, y, R) {
    if (g(x, y)) return;
    metti(x, y, 53 + Math.floor(R() * 3));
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
  function citta(R) {
    var b = W.BIOMA.citta;
    var x = b.x0 + 12, i;
    /* il selciato: la città è piana e lastricata */
    for (i = b.x0 + 6; i < b.x1 - 6; i++) {
      var h = W.alto[u.giraT(i)];
      if (!B.solido(g(i, h))) continue;
      metti(i, h, 8);
    }
    var arm = b.x0 + Math.floor(b.w * 0.4);
    var prima = null;
    while (x < b.x1 - 24) {
      var w = 9 + Math.floor(R() * 7);
      var piani = 3 + Math.floor(R() * 4);
      var hh = W.alto[u.giraT(x)];
      var armeria = !W.luoghi.armeria && x > arm;
      if (armeria) { w = 16; piani = 2; }
      palazzo(x, w, piani, hh, R, armeria);
      /* le insegne, sui muri di fuori, ai piani alti */
      for (var p = 1; p < piani; p++) {
        if (R() < 0.45) insegna(x - 1, hh - p * 5 - 3, R);
        if (R() < 0.45) insegna(x + w, hh - p * 5 - 3, R);
      }
      /* la passerella col palazzo di prima, se tutti e due arrivano
         almeno al terzo piano e stanno alla stessa altezza */
      if (prima && !armeria && !prima.armeria && prima.h === hh) {
        var pp = Math.min(prima.piani, piani) - 1;
        if (pp >= 2 && R() < 0.75) passerella(prima.x + prima.w - 1, x, hh - pp * 5);
      }
      prima = { x: x, w: w, piani: piani, h: hh, armeria: armeria };
      /* fra un palazzo e l'altro un lampione */
      var gap = 4 + Math.floor(R() * 5);
      lampione(x + w + Math.floor(gap / 2), hh);
      x += w + gap;
    }
    W.luoghi.citta = { x: b.x0 + Math.floor(b.w / 2), y: W.alto[u.giraT(b.x0 + Math.floor(b.w / 2))], nome: "Lucidus City" };
  }

  /* ---- LE FABBRICHE LATTE MATERNO ----------------------------- */
  function fabbriche(R) {
    var b = W.BIOMA.fabbriche;
    var x = b.x0 + 12, i, y;
    while (x < b.x1 - 30) {
      var w = 18 + Math.floor(R() * 14), alt = 10 + Math.floor(R() * 8);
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
  function piana(R) {
    var b = W.BIOMA.piana;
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
  function nido(R) {
    var cx = 445, h = W.alto[cx], i, y;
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
  function cantine(R, s) {
    for (var n = 0; n < 46; n++) {
      var x0 = Math.floor(R() * LW);
      var h = W.alto[u.giraT(x0)];
      var y0 = h + 22 + Math.floor(R() * (LH - h - 50));
      var w = 8 + Math.floor(R() * 8), ht = 5 + Math.floor(R() * 2);
      var muro = y0 > 240 ? 6 : (R() < 0.5 ? 9 : 21);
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
      var liv = y0 > 260 ? 4 : y0 > 190 ? 3 : 2;
      cassa(x0 + 2 + Math.floor(R() * (w - 4)), y0 + ht - 2, liv, "cantina");
      metti(x0 + 1, y0 + ht - 2, 24);
      if (R() < 0.4) for (var t = 0; t < 4; t++) metti(x0 + 1 + Math.floor(R() * (w - 2)), y0 + 1, 30);
    }
  }

  /* ---- LE POZZE sotto terra: latte sotto le fabbriche, sangue in
     fondo, acqua nera altrove ------------------------------------- */
  function pozze(R, s) {
    for (var n = 0; n < 140; n++) {
      var x = Math.floor(R() * LW);
      var h = W.alto[u.giraT(x)];
      var y = h + 20 + Math.floor(R() * (LH - h - 40));
      if (W.fg(x, y)) continue;
      /* si scende fino al pavimento */
      var k = 0;
      while (!W.fg(x, y + 1) && y < LH - 8 && k++ < 60) y++;
      if (!B.solido(W.fg(x, y + 1))) continue;
      var bio = biomaDi(x).id;
      var tipo = y > 280 ? 3 : bio === "fabbriche" ? 2 : 1;
      /* una pozza: riempie a destra e a sinistra finché trova muro */
      var quanto = 10 + Math.floor(R() * 40);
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
      /* un blocco pieno nel liquido lo scaccia verso l'alto */
      var su = i - LW;
      if (su >= 0 && !B.solido(fgA[su])) { lq[su] = Math.min(8, lq[su] + lq[i]); lt[su] = lt[i]; LQ.attiva(su); }
      lq[i] = 0; lt[i] = 0;
    }
    if (id === 27) W.nuovaCassa(x, y, 1, "mia");
    LQ.intorno(x, y);
    return true;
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
    return giu;
  };

  /* un tronco tagliato porta giù tutto l'albero che ha sopra */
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
      else if (u.hash(p[0] * 3.1 + p[1]) < 0.06) giu.push("occhio");
      fila.push([p[0], p[1] - 1], [p[0] - 1, p[1]], [p[0] + 1, p[1]], [p[0], p[1] + 1]);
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
     I LIQUIDI — un automa cellulare, solo dove serve
     ============================================================ */
  var LQ = W.LQ = {};
  var attivi = [], segnati = new Uint8Array(N);
  LQ.attiva = function (i) {
    if (i < 0 || i >= N || segnati[i]) return;
    segnati[i] = 1;
    attivi.push(i);
  };
  LQ.svuota = function () { attivi.length = 0; segnati.fill(0); };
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
        LQ.attiva(i);
        if (y > 0 && lq[i - LW]) LQ.attiva(i - LW);
      }
    }
  };

  var COLORI_LQ = { 1: ["rgba(14,20,24,0.84)", "rgba(150,160,165,0.6)"], 2: ["rgba(226,220,204,0.9)", "rgba(255,255,250,0.8)"], 3: ["rgba(110,8,12,0.85)", "rgba(220,60,60,0.6)"] };
  LQ.disegna = function (c, camX, camY, vw, vh, t) {
    var x0 = Math.floor(camX / TS) - 1, x1 = Math.floor((camX + vw) / TS) + 1;
    var y0 = Math.max(0, Math.floor(camY / TS) - 1), y1 = Math.min(LH - 1, Math.floor((camY + vh) / TS) + 1);
    for (var y = y0; y <= y1; y++) {
      for (var x = x0; x <= x1; x++) {
        var i = y * LW + u.giraT(x);
        var a = lq[i];
        if (!a) continue;
        var col = COLORI_LQ[lt[i]] || COLORI_LQ[1];
        var X = x * TS - camX, Y = y * TS - camY;
        var sopra = y > 0 ? lq[i - LW] : 0;
        var hh = sopra ? TS : TS * a / 8;
        c.fillStyle = col[0];
        c.fillRect(X, Y + TS - hh, TS + 0.5, hh);
        if (!sopra) {
          /* la pelle del liquido: una riga che si muove, e il rumore
             statico del mare nero */
          var ond = Math.sin(t * 2.2 + x * 0.7) * 1.2;
          c.fillStyle = col[1];
          c.fillRect(X, Y + TS - hh + ond, TS + 0.5, 1.5);
          if (lt[i] === 1 && ((x * 13 + Math.floor(t * 14)) % 7) === 0) {
            c.fillStyle = "rgba(200,205,210,0.25)";
            c.fillRect(X + (x * 7 % TS), Y + TS - hh + 3, 3, 1);
          }
        }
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
  function rle(a, b) {
    /* i liquidi: tipo*9+quantità, a corse */
    var out = [], prec = -1, conta = 0;
    for (var i = 0; i < N; i++) {
      var v = a[i] ? b[i] * 9 + a[i] : 0;
      if (v === prec) conta++;
      else { if (conta) out.push(prec, conta); prec = v; conta = 1; }
    }
    out.push(prec, conta);
    return out;
  }
  function derle(arr) {
    var i = 0;
    for (var k = 0; k < arr.length; k += 2) {
      var v = arr[k], c = arr[k + 1];
      for (var j = 0; j < c && i < N; j++, i++) {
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
    return {
      v: 1, seme: W.seme,
      fg: coppie(W.diff.fg), bg: coppie(W.diff.bg),
      lq: rle(lq, lt),
      casse: casse,
      alto: Array.prototype.slice.call(W.alto, 0)
    };
  };
  W.importa = function (o) {
    if (!o || o.v !== 1) return false;
    W.genera(o.seme);
    var i, k;
    for (k = 0; k < o.fg.length; k += 2) { i = o.fg[k]; fgA[i] = o.fg[k + 1]; W.diff.fg[i] = o.fg[k + 1]; }
    for (k = 0; k < o.bg.length; k += 2) { i = o.bg[k]; bgA[i] = o.bg[k + 1]; W.diff.bg[i] = o.bg[k + 1]; }
    if (o.lq) derle(o.lq);
    /* i pianeti salvati prima della stazione nuova: dentro la sala non
       deve restare acqua di un mondo che lì aveva roccia */
    var m = W.luoghi.metro;
    if (m) {
      for (var yq = m.cielo - 4; yq <= m.by + 1; yq++) for (var xq = m.hx0 - 6; xq < m.hx1 + 6; xq++) {
        var iq = yq * LW + u.giraT(xq); lq[iq] = 0; lt[iq] = 0;
      }
    }
    if (o.casse) W.casse = o.casse;
    B.svuota();
    return true;
  };
})(typeof window !== "undefined" ? window : globalThis);
