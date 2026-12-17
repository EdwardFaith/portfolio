/* ============================================================
   IL PIANETA — LE REGIONI (regioni.js)
   Le terre del mondo grande, una per una. Prima di questo foglio,
   fuori da Lucidus City, dal bosco, dalle rovine e dalle fabbriche
   c'era solo la forma del terreno. Adesso ogni regione ha:

     · un posto-cuore, grande, con un dentro e una cassa buona
       (sta sulla mappa: W.luoghi);
     · le cose piccole che si ripetono, così camminando non è mai vuoto;
     · i suoi mostri (bestie.js) e le sue sagome lontane (cielo.js).

   Il giro, da ovest a est:
     spiaggia     le cabine, la torretta del bagnino, gli ombrelloni
                  bruciati, il relitto
     palude       gli alberi morti con le bambole appese, le palafitte,
                  la casa delle bambole
     capelli      le trecce, le ciocche (ci si arrampica), i pettini
                  da una chioma all'altra, la testa sepolta col barbiere
     grano        gli spaventapasseri, le staccionate, la fattoria col
                  fienile, il silo e il pozzo, la mietitrebbia
     allagata     le case sott'acqua coi tetti fuori, il campanile
     lunapark     la ruota panoramica, le montagne russe, la giostra,
                  la casa degli specchi, il tendone del circo
     ghiaccio     le guglie, le stalattiti, il lago di latte gelato,
                  la mucca nel ghiaccio e la latteria
     televisori   i mucchi di televisori, lo studio televisivo sepolto
     balena       la balena: si entra dalla bocca
     antenne      i tralicci coi cavi, la torre di Radio KaOsS
     denti        i molari, le carie, l'apparecchio fra i picchi, il
                  dentista in cima al picco più alto
     piana        i crateri, i carri armati, la trincea

   Le regole sono quelle di terra.js: tutto nasce dal seme della
   regione (R), niente esce dalla propria regione, e il posto della
   metro resta libero (la stazione si costruisce dopo, sopra a tutto).

   Qui stanno anche le cose che si muovono da sole (P.RG): la ruota
   che gira, i televisori accesi, le lucine e le luci rosse di notte,
   la mucca nel ghiaccio. E quello che si usa: il trasmettitore di
   Radio KaOsS, la campana del campanile.
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, B = P.B, W = P.W, TS = P.TS, LH = P.LH;
  var REG = W.regioni = {};

  /* ---- i blocchi ---- */
  var CEN = 1, CSC = 2, CARNE = 4, PIE = 5, PNERA = 6, MATT = 9, LAM = 10, GRATA = 11,
    LEGNO = 12, ASSE = 13, VETRO = 14, VOCCHI = 17, CVIVA = 18, PIAST = 20, CEM = 21, TRONCO = 22,
    LUMINO = 24, LAMPADA = 25, PORTA = 28, ROVI = 31, TUBO = 32, CIUFFO = 33, SCALA = 35, PALO = 37,
    LATTA = 38, OSSA = 39, CBAG = 41, MAIOL = 44, OROL = 50, BIGL2 = 52, CAVI = 56, NEVE = 58, SMALTO = 59;
  var LETTO = 60, LETTO2 = 61, ARM = 62, ARM2 = 63, TAV = 64, SED = 65, LAMP = 66, QUA = 67, TENDA = 68,
    FORN = 70, VASCA = 71, TAP = 72, TAPR = 73, TAPG = 74, SIP = 75, POL = 76, SCH = 77, TENDONE = 84,
    BANCONE = 85, ANT = 89, COMI = 90, BARCA = 91, PRUA = 92, LANT = 94;
  var ROT = 114, TRAL = 115, LUCI = 116, CAV = 117, SPEC = 118, CIRCO = 119, TV = 120, TVON = 121,
    TELEC = 122, RIFL = 123, PIL = 124, PARAB = 125, LROSSA = 126, TRASM = 127, PBAL = 128, FANONI = 129,
    CAMP = 130, TEG = 131, ALGHE = 132, BAMA = 133, BAMS = 134, CANNE = 135, CIOCCA = 136, TRECCIA = 137,
    GROV = 138, PETT = 139, PELLE = 140, SPAV = 141, FIENO = 142, GHI = 143, STAL = 144, CARIE = 145,
    APPAR = 146, OTTUR = 147, DENT = 148, SACCHI = 149, OMBR = 150, CABINA = 151;
  var GENG = 152, CORONA = 153, ERBA = 154, FIORE = 155, CESP = 156, RADICI = 157, FUNGOL = 158, PALMA = 159,
    FRONDA = 160, ZUCC = 161, AGHI = 162, SPIGHE = 163, MUSCHIO = 164, GHIAIA = 167, TRONCO2 = 22, OSSA2 = 39;

  /* ============================================================
     GLI ATTREZZI
     ============================================================ */
  var A = null;          /* gli attrezzi di terra.js (W.attrezzi) */
  var usati = [];        /* i tratti già presi da una costruzione, in questa regione */

  function M(x, y, id) { A.metti(x, y, id); if (id && B.solido(id)) A.asciuga(x, y); }
  function F(x, y, id) { A.fondo(x, y, id); }
  function G(x, y) { return A.g(x, y); }
  function alto(x) { return W.alto[u.giraT(x)]; }
  function setAlto(x, h) { W.alto[u.giraT(x)] = h; }
  function cassa(x, y, liv, bio) { A.cassa(x, y, liv, bio); }
  function luogo(k, x, y, nome) { W.luoghi[k] = { x: x, y: y, nome: nome }; }
  function porta3(x, yb) { for (var y = yb - 2; y <= yb; y++) M(x, y, PORTA); }
  function apri3(x, yb) { for (var y = yb - 2; y <= yb; y++) M(x, y, 0); }
  function linea(x0, y0, x1, y1, id) {
    var n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) || 1;
    for (var k = 0; k <= n; k++) M(Math.round(x0 + (x1 - x0) * k / n), Math.round(y0 + (y1 - y0) * k / n), id);
  }
  /* il terreno di un tratto portato a un'altezza sola: sopra aria, sotto `pieno` */
  function spiana(xa, xb, h, pieno) {
    for (var x = xa; x < xb; x++) {
      var hh = alto(x), y;
      for (y = Math.min(h, hh) - 26; y < h; y++) M(x, y, 0);
      for (y = h; y < hh; y++) M(x, y, pieno);
      setAlto(x, h);
    }
  }
  /* una stanza: i muri tutto intorno (xb e yb esclusi), dentro aria col suo fondo */
  function stanza(xa, ya, xb, yb, muro, fondo) {
    for (var x = xa; x < xb; x++) for (var y = ya; y < yb; y++) {
      var bordo = x === xa || x === xb - 1 || y === ya || y === yb - 1;
      M(x, y, bordo ? muro : 0);
      F(x, y, fondo || muro);
    }
  }
  /* il tetto a capanna sopra la riga y, da xa a xb (escluso) */
  function tetto(xa, xb, y, id) {
    for (var k = 0; xa + k <= xb - 1 - k; k++) for (var x = xa + k; x <= xb - 1 - k; x++) M(x, y - 1 - k, id);
  }
  function minAlto(xa, xb) { var m = 1e9; for (var x = xa; x < xb; x++) m = Math.min(m, alto(x)); return m; }
  function maxAlto(xa, xb) { var m = -1e9; for (var x = xa; x < xb; x++) m = Math.max(m, alto(x)); return m; }

  /* ---- dove si può costruire ---- */
  function fermata(b) { return W.fermate ? W.fermate[b.i] : null; }
  /* in superficie: la discesa della metro (o il pozzo, nelle regioni
     d'acqua), e sulla spiaggia il posto dove ci si sveglia */
  function liberoSu(b, xa, xb) {
    var m = fermata(b);
    if (m) {
      var a = m.pozzo ? m.hx0 - 3 : m.x0 - 13, z = m.pozzo ? m.hx0 + 8 : m.x0 + 19;
      if (!(xb < a || xa > z)) return false;
    }
    var rv = W.luoghi.risveglio;
    if (b.id === "spiaggia" && rv && xa < rv.x + 46) return false;
    return true;
  }
  /* sotto terra: la sala e la fossa dei binari */
  function liberoSotto(b, xa, xb) { var m = fermata(b); return !m || xb < m.gx0 - 4 || xa > m.gx1 + 4; }
  function preso(xa, xb) {
    for (var i = 0; i < usati.length; i++) if (!(xb < usati[i][0] || xa > usati[i][1])) return true;
    return false;
  }
  function prendi(xa, xb) { usati.push([xa, xb]); }
  /* un tratto largo `larg` vicino a una frazione della regione, libero */
  function trova(b, frac, larg, sotto) {
    var c = Math.round(b.x0 + b.w * frac - larg / 2);
    for (var k = 0, kn = Math.ceil(b.w / 5) * 2 + 2; k < kn; k++) {
      var x = c + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 5;
      if (x < b.x0 + 30 || x + larg > b.x1 - 30) continue;
      if (!liberoSu(b, x - 2, x + larg + 2) || preso(x - 2, x + larg + 2)) continue;
      if (sotto && !liberoSotto(b, x, x + larg)) continue;
      return x;
    }
    return null;
  }
  /* una colonna di superficie libera, per le cose piccole */
  function libera(x) {
    var h = alto(x), a = G(x, h - 1);
    return B.solido(G(x, h)) && (!a || a === CIUFFO) && !G(x, h - 2) && !G(x, h - 3) && !W.liq(x, h - 1);
  }
  /* le cose piccole, lungo tutta la regione, dove c'è posto */
  function riempi(b, pmin, pmax, fn, R) {
    var x = b.x0 + 32;
    while (x < b.x1 - 32) {
      if (libera(x) && liberoSu(b, x - 2, x + 2) && !preso(x - 3, x + 3)) fn(x, alto(x));
      x += pmin + Math.floor(R() * (pmax - pmin + 1));
    }
  }
  function inizio(at, b) { A = at; usati = []; usati.regione = b ? b.id : null; }

  /* ============================================================
     LA SPIAGGIA DI CENERE (si aggiunge alla metro e ai lampioni)
     ============================================================ */
  REG.spiaggia = function (R, b, s, at) {
    inizio(at, b);
    relitto(R, b);
    cabine(R, b);
    torretta(R, b);
    riempi(b, 9, 18, function (x, h) {
      var r = R();
      if (r < 0.55) ombrellone(R, x, h);
      else if (r < 0.7) M(x, h - 1, LUMINO);
      else if (r < 0.8) M(x, h - 1, SED);
    }, R);
  };
  function ombrellone(R, x, h) {
    if (!libera(x - 1) || !libera(x + 1) || alto(x - 1) !== h || alto(x + 1) !== h) return;
    var alt = 3 + (R() < 0.5 ? 1 : 0);
    for (var k = 1; k < alt; k++) M(x, h - k, PALO);
    M(x - 1, h - alt, OMBR); M(x, h - alt, OMBR); M(x + 1, h - alt, OMBR);
  }
  function cabine(R, b) {
    var n = 4, L = n * 5 + 1, x0 = trova(b, 0.68, L, false);
    if (x0 == null) return;
    prendi(x0 - 2, x0 + L + 2);
    var h = alto(x0 + (L >> 1));
    spiana(x0 - 1, x0 + L + 1, h, CEN);
    for (var k = 0; k < n; k++) {
      var xa = x0 + k * 5;
      stanza(xa, h - 6, xa + 6, h + 1, CABINA, CABINA);
      porta3(xa, h - 1);
      var r = R();
      if (r < 0.45) cassa(xa + 3, h - 1, 1 + (R() < 0.4 ? 1 : 0), "spiaggia");
      else if (r < 0.7) { M(xa + 2, h - 1, SED); M(xa + 3, h - 3, QUA); }
      else M(xa + 2, h - 1, BAMS);
      M(xa + 4, h - 1, LUMINO);
    }
    porta3(x0 + L - 1, h - 1);
    for (var x = x0 - 1; x <= x0 + L; x++) M(x, h - 7, ASSE);
    luogo("cabine", x0 + (L >> 1), h - 2, "le cabine");
  }
  function torretta(R, b) {
    var x0 = trova(b, 0.5, 6, false);
    if (x0 == null) return;
    prendi(x0 - 1, x0 + 7);
    var h = alto(x0 + 3), y;
    spiana(x0, x0 + 6, h, CEN);
    for (y = h - 7; y < h; y++) { M(x0 + 1, y, PALO); M(x0 + 4, y, PALO); M(x0 + 2, y, SCALA); }
    for (var x = x0; x < x0 + 6; x++) M(x, h - 8, ASSE);
    M(x0 + 2, h - 8, SCALA);
    M(x0 + 3, h - 9, SED);
    M(x0 + 3, h - 10, PALO); M(x0 + 3, h - 11, PALO);
    M(x0 + 2, h - 12, OMBR); M(x0 + 3, h - 12, OMBR); M(x0 + 4, h - 12, OMBR);
    cassa(x0 + 3, h - 1, 2, "spiaggia");
    luogo("torretta", x0 + 3, h - 9, "la torretta del bagnino");
  }
  function relitto(R, b) {
    var L = 30, x0 = trova(b, 0.86, L, false);
    if (x0 == null) return;
    prendi(x0 - 2, x0 + L + 2);
    var h = alto(x0 + 15), deck = h - 10, i, x, y;
    spiana(x0 - 1, x0 + L + 1, h, CEN);
    var fondo = [];
    for (i = 0; i < L; i++) {
      var f = i / (L - 1);
      fondo[i] = h - 1 - Math.round(4 * (1 - Math.sin(f * Math.PI)));
      x = x0 + i;
      for (y = deck; y <= fondo[i]; y++) {
        var guscio = y === deck || y === fondo[i] || i === 0 || i === L - 1;
        M(x, y, guscio ? LEGNO : 0);
        F(x, y, LEGNO);
      }
    }
    /* la prua alta, il buco nel ponte con la scala, la scala di corda fuori */
    M(x0, deck - 1, LEGNO); M(x0, deck - 2, LEGNO); M(x0 + 1, deck - 1, LEGNO);
    M(x0 + L - 5, deck, SCALA);
    for (y = deck + 1; y < fondo[L - 5]; y++) M(x0 + L - 5, y, SCALA);
    for (y = deck; y < h; y++) M(x0 + L, y, SCALA);
    /* l'albero, il pennone, la vela strappata */
    for (y = deck - 14; y < deck; y++) M(x0 + 12, y, PALO);
    for (x = x0 + 9; x <= x0 + 15; x++) M(x, deck - 12, ASSE);
    for (x = x0 + 10; x <= x0 + 14; x++) for (y = deck - 11; y < deck - 4 - (x % 3); y++) if (x !== x0 + 12) M(x, y, TENDA);
    /* dentro: quello che il mare ha lasciato */
    cassa(x0 + 15, fondo[15] - 1, 3, "spiaggia");
    M(x0 + 8, fondo[8] - 1, LATTA); M(x0 + 9, fondo[9] - 1, LATTA); M(x0 + 8, fondo[8] - 2, LATTA);
    M(x0 + 19, fondo[19] - 1, LUMINO);
    M(x0 + 22, fondo[22] - 1, BAMS);
    for (i = 0; i < L; i++) setAlto(x0 + i, Math.min(alto(x0 + i), deck));
    luogo("relitto", x0 + 15, deck - 1, "il relitto");
  }

  /* ============================================================
     LA PALUDE DELLE BAMBOLE
     ============================================================ */
  REG.palude = function (R, b, s, at) {
    inizio(at, b);
    casaBambole(R, b);
    var x = b.x0 + 34;
    while (x < b.x1 - 36) {
      if (liberoSu(b, x - 6, x + 9) && !preso(x - 6, x + 9)) {
        if (R() < 0.3) { palafitta(R, x); prendi(x - 3, x + 9); x += 10; }
        else alberoMorto(R, x);
      }
      x += 9 + Math.floor(R() * 12);
    }
    /* le canne nell'acqua bassa */
    for (x = b.x0 + 30; x < b.x1 - 30; x++) {
      var h = alto(x);
      if (!G(x, h - 1) && W.liq(x, h - 1) && B.solido(G(x, h)) && R() < 0.3) M(x, h - 1, CANNE);
    }
    riempi(b, 11, 22, function (x, h) {
      var r = R();
      if (r < 0.4) M(x, h - 1, BAMS);
      else if (r < 0.6) M(x, h - 1, LUMINO);
      else if (r < 0.8) M(x, h - 1, CANNE);
    }, R);
  };
  function alberoMorto(R, x) {
    var h = alto(x);
    if (!B.solido(G(x, h)) || (G(x, h - 1) && G(x, h - 1) !== CIUFFO)) return;
    var alt = 8 + Math.floor(R() * 8), k;
    for (k = 1; k <= alt; k++) M(x, h - k, TRONCO);
    for (var r = 0; r < 3; r++) {
      var y = h - alt + 2 + r * 2, dir = r % 2 ? 1 : -1, len = 2 + Math.floor(R() * 3);
      for (var i = 1; i <= len; i++) {
        if (G(x + dir * i, y)) break;
        M(x + dir * i, y, TRONCO);
        if (R() < 0.5 && !G(x + dir * i, y + 1)) M(x + dir * i, y + 1, BAMA);
      }
    }
  }
  function palafitta(R, x0) {
    var w = 7, h = alto(x0 + 3), fl = Math.min(minAlto(x0 - 1, x0 + w + 1), W.MARE) - 4, x, y;
    for (x = x0 - 2; x <= x0 + w; x++) M(x, fl, ASSE);
    [x0, x0 + w - 1].forEach(function (px) { for (var yy = fl + 1; yy < alto(px); yy++) M(px, yy, PALO); });
    for (y = fl + 1; y < alto(x0 - 2); y++) M(x0 - 2, y, SCALA);
    stanza(x0, fl - 5, x0 + w, fl + 1, LEGNO, LEGNO);
    porta3(x0, fl - 1);
    M(x0 + w - 1, fl - 3, VETRO);
    tetto(x0 - 1, x0 + w + 1, fl - 5, TEG);
    M(x0 + 3, fl - 1, TAV); M(x0 + 2, fl - 1, LUMINO); M(x0 + 5, fl - 1, BAMS);
    M(x0 + 4, fl - 4, BAMA);
    if (R() < 0.5) cassa(x0 + 4, fl - 1, 2, "palude");
    void h;
  }
  function casaBambole(R, b) {
    var w = 22, x0 = trova(b, 0.62, w + 6, false);
    if (x0 == null) return;
    prendi(x0 - 1, x0 + w + 7);
    x0 += 4;
    var g = Math.min(W.MARE, minAlto(x0 - 4, x0 + w)) - 3, top = g - 15, x, y;
    /* i pali, la veranda, la scala per salirci */
    for (x = x0; x < x0 + w; x += 3) for (y = g + 1; y < alto(x); y++) M(x, y, PALO);
    for (y = g + 1; y < alto(x0 + w - 1); y++) M(x0 + w - 1, y, PALO);
    for (x = x0 - 4; x < x0; x++) M(x, g, ASSE);
    for (y = g + 1; y < alto(x0 - 4); y++) M(x0 - 4, y, SCALA);
    /* tre piani: il soggiorno, le camere dei bambini, la soffitta */
    var lx = x0 + w - 3, fondi = [TAPG, TAPR, TAP];
    for (x = x0; x < x0 + w; x++) for (y = top; y <= g; y++) {
      var piano = (y - top) % 5 === 0;
      var bordo = x === x0 || x === x0 + w - 1 || piano;
      M(x, y, bordo ? LEGNO : 0);
      F(x, y, fondi[Math.min(2, Math.floor((y - top) / 5))]);
      if (!piano && (x === x0 || x === x0 + w - 1) && ((y - top) % 5 === 2 || (y - top) % 5 === 3)) M(x, y, VETRO);
    }
    for (y = top + 5; y < g; y++) M(lx, y, SCALA);
    porta3(x0, g - 1);
    tetto(x0 - 1, x0 + w + 1, top, TEG);
    /* il soggiorno (sotto) */
    var yb = g - 1;
    M(x0 + 5, yb, TAV); M(x0 + 4, yb, SED); M(x0 + 6, yb, SED); M(x0 + 4, yb - 1, BAMS); M(x0 + 6, yb - 1, BAMS);
    M(x0 + 9, yb, BAMS); M(x0 + 11, yb, BAMS); M(x0 + 13, yb, FORN);
    M(x0 + 2, yb, ARM); M(x0 + 2, yb - 1, ARM2);
    M(x0 + 8, top + 11, LAMP); M(x0 + 15, top + 11, LAMP);
    M(x0 + 10, yb - 2, QUA);
    /* le camere (in mezzo) */
    yb = top + 9;
    M(x0 + 3, yb, LETTO); M(x0 + 4, yb, LETTO2); M(x0 + 8, yb, LETTO); M(x0 + 9, yb, LETTO2);
    M(x0 + 6, yb, BAMS); M(x0 + 11, yb, BAMS); M(x0 + 14, yb, ARM); M(x0 + 14, yb - 1, ARM2);
    M(x0 + 6, top + 6, LAMP); M(x0 + 4, yb - 2, QUA);
    /* la soffitta: le bambole appese, e quello che si nasconde */
    yb = top + 4;
    for (x = x0 + 2; x < x0 + w - 4; x += 2) M(x, top + 1, BAMA);
    cassa(x0 + 10, yb, 3, "palude");
    M(x0 + 7, yb, LUMINO); M(x0 + 13, yb, LUMINO); M(x0 + 15, yb, BAMS);
    luogo("bambole", x0 + (w >> 1), g - 2, "la casa delle bambole");
  }

  /* ============================================================
     LA FORESTA DI CAPELLI
     ============================================================ */
  REG.capelli = function (R, b, s, at) {
    inizio(at, b);
    testaSepolta(R, b);
    var alberi = [], x = b.x0 + 32;
    while (x < b.x1 - 32) {
      if (liberoSu(b, x - 5, x + 5) && !preso(x - 5, x + 5)) { var t = treccia(R, x); if (t) alberi.push(t); }
      x += 7 + Math.floor(R() * 7);
    }
    /* i pettini: ponti da una chioma all'altra */
    for (var i = 0; i + 1 < alberi.length; i++) {
      var a = alberi[i], c = alberi[i + 1];
      if (c.x - a.x > 16 || Math.abs(c.y - a.y) > 3) continue;
      var y = Math.max(a.y, c.y), ok = true, xx;
      for (xx = a.x + 1; xx < c.x; xx++) { var q = G(xx, y); if (q && q !== GROV) { ok = false; break; } }
      if (!ok) continue;
      for (xx = a.x; xx <= c.x; xx++) M(xx, y, PETT);
    }
    riempi(b, 6, 14, function (x, h) {
      var r = R();
      if (r < 0.45) { M(x, h - 1, GROV); if (R() < 0.5 && libera(x + 1)) M(x + 1, h - 1, GROV); }
      else if (r < 0.6) M(x, h - 1, LUMINO);
    }, R);
  };
  function treccia(R, x) {
    var h = alto(x);
    if (!B.solido(G(x, h)) || (G(x, h - 1) && G(x, h - 1) !== CIUFFO)) return null;
    var alt = 9 + Math.floor(R() * 12), k, dx, dy;
    for (k = 1; k <= alt; k++) M(x, h - k, TRECCIA);
    var cy = h - alt - 1, rx = 3 + Math.floor(R() * 2), ry = 2 + Math.floor(R() * 2);
    for (dy = -ry; dy <= ry; dy++) for (dx = -rx - 1; dx <= rx + 1; dx++) {
      if ((dx * dx) / ((rx + 1) * (rx + 1)) + (dy * dy) / (ry * ry) > 1) continue;
      if (!G(x + dx, cy + dy)) M(x + dx, cy + dy, GROV);
    }
    /* le ciocche pendono dal groviglio fin quasi a terra: ci si sale */
    for (var n = 0; n < 3; n++) {
      dx = -rx + Math.floor(R() * (2 * rx + 1));
      if (dx === 0) continue;
      var len = 3 + Math.floor(R() * (alt - 3));
      for (k = 0; k < len; k++) { var yy = cy + ry + 1 + k; if (G(x + dx, yy)) break; M(x + dx, yy, CIOCCA); }
    }
    return { x: x, y: cy - ry };
  }
  function testaSepolta(R, b) {
    var L = 34, x0 = trova(b, 0.6, L, false);
    if (x0 == null) return;
    prendi(x0 - 2, x0 + L + 2);
    var cx = x0 + 17, h = alto(cx), RX = 15, RY = 13, dx, y;
    spiana(x0, x0 + L, h, CARNE);
    for (dx = -RX + 1; dx < RX; dx++) {
      var x = cx + dx, t = Math.round(RY * Math.sqrt(1 - (dx / RX) * (dx / RX))), top = h - t;
      for (y = top; y < h; y++) {
        var guscio = y <= top + 1 || Math.abs(dx) >= RX - 1;
        M(x, y, guscio ? PELLE : 0);
        F(x, y, CARNE);
      }
      /* i capelli: sulla nuca e in cima */
      if (dx < 7) { var nc = 1 + Math.floor(R() * 3); for (var k = 1; k <= nc; k++) M(x, top - k, GROV); }
      if (dx < -8 && R() < 0.5) for (y = top + 2; y < h - 1; y++) if (!G(x - 1, y) && x - 1 < cx - RX + 1) M(x - 1, y, CIOCCA);
      setAlto(x, top - (dx < 7 ? 1 : 0));
    }
    /* la faccia, a est: l'occhio aperto, il naso, la bocca che è la porta */
    M(cx + 9, h - 9, VOCCHI); M(cx + 10, h - 9, VOCCHI);
    M(cx + RX, h - 6, PELLE); M(cx + RX, h - 5, PELLE);
    apri3(cx + RX - 1, h - 1); apri3(cx + RX - 2, h - 1);
    M(cx + RX - 1, h - 4, SMALTO);
    /* dentro, il barbiere */
    M(cx, h - 1, POL);
    F(cx - 1, h - 3, SPEC); F(cx - 1, h - 4, SPEC); F(cx - 2, h - 3, SPEC); F(cx - 2, h - 4, SPEC);
    M(cx + 3, h - 1, LUMINO);
    A.insegna(cx + 1, h - 8, R, B.insegna("forbici"));
    M(cx - 6, h - 9, LAMP);
    cassa(cx - 5, h - 1, 3, "capelli");
    M(cx - 8, h - 1, SED); M(cx - 9, h - 1, BAMS);
    luogo("testa", cx, h - 2, "la testa sepolta");
  }

  /* ============================================================
     I CAMPI DI GRANO BIANCO
     ============================================================ */
  REG.grano = function (R, b, s, at) {
    inizio(at, b);
    fattoria(R, b);
    mietitrebbia(R, b);
    riempi(b, 10, 24, function (x, h) {
      var r = R();
      if (r < 0.4) M(x, h - 1, SPAV);
      else if (r < 0.65) {
        for (var i = 0; i < 7; i++) {
          var xx = x + i;
          if (!libera(xx) || alto(xx) !== h || preso(xx, xx)) break;
          if (i % 3 === 0) { M(xx, h - 1, PALO); M(xx, h - 2, PALO); } else M(xx, h - 2, ASSE);
        }
      } else if (r < 0.82) {
        M(x, h - 1, FIENO);
        if (libera(x + 1) && alto(x + 1) === h) M(x + 1, h - 1, FIENO);
        if (R() < 0.5) M(x, h - 2, FIENO);
      } else M(x, h - 1, LUMINO);
    }, R);
  };
  function fattoria(R, b) {
    var L = 46, x0 = trova(b, 0.62, L, false), x, y;
    if (x0 == null) return;
    prendi(x0 - 2, x0 + L + 2);
    var h = alto(x0 + 20);
    spiana(x0 - 1, x0 + L + 1, h, CEN);
    /* la casa, a due piani */
    var top = h - 10;
    for (x = x0; x < x0 + 14; x++) for (y = top; y < h; y++) {
      var bordo = x === x0 || x === x0 + 13 || y === top || y === top + 5;
      M(x, y, bordo ? LEGNO : 0);
      F(x, y, y < top + 5 ? TAPG : TAP);
    }
    for (y = top + 5; y < h; y++) M(x0 + 11, y, SCALA);
    porta3(x0, h - 1); porta3(x0 + 13, h - 1);
    M(x0, top + 2, VETRO); M(x0, top + 3, VETRO); M(x0 + 13, top + 2, VETRO); M(x0 + 13, top + 3, VETRO);
    M(x0 + 4, h - 1, TAV); M(x0 + 3, h - 1, SED); M(x0 + 5, h - 1, SED); M(x0 + 8, h - 1, FORN);
    M(x0 + 5, top + 6, LAMP); M(x0 + 2, h - 3, QUA);
    M(x0 + 3, top + 4, LETTO); M(x0 + 4, top + 4, LETTO2); M(x0 + 7, top + 4, ARM); M(x0 + 7, top + 3, ARM2);
    M(x0 + 9, top + 4, LUMINO);
    cassa(x0 + 2, top + 4, 2, "grano");
    tetto(x0 - 1, x0 + 15, top, TEG);
    for (y = top - 8; y < top - 5; y++) M(x0 + 3, y, COMI);
    /* il fienile: aperto davanti, il soppalco, il fieno */
    var fx = x0 + 17, fw = 16, ftop = h - 9;
    stanza(fx, ftop, fx + fw, h + 1, LEGNO, LEGNO);
    for (y = h - 4; y < h; y++) M(fx, y, 0);
    for (x = fx + 1; x < fx + fw - 1; x++) M(x, h - 5, ASSE);
    for (y = h - 5; y < h; y++) M(fx + 2, y, SCALA);
    for (x = fx + 8; x < fx + fw - 1; x++) { var hf = 1 + ((x * 7) % 3); for (y = h - hf; y < h; y++) M(x, y, FIENO); }
    for (x = fx + 4; x < fx + 9; x++) M(x, h - 6, FIENO);
    M(fx + fw - 3, h - 5, LEGNO);
    cassa(fx + fw - 3, h - 6, 3, "grano");
    tetto(fx - 1, fx + fw + 1, ftop, TEG);
    /* il silo: si sale da fuori, e dentro si cade nel grano */
    var sx = x0 + 36;
    for (y = h - 16; y < h; y++) { M(sx, y, LATTA); M(sx + 3, y, LATTA); M(sx + 1, y, 0); M(sx + 2, y, 0); F(sx + 1, y, LATTA); F(sx + 2, y, LATTA); M(sx + 4, y, SCALA); }
    for (y = h - 3; y < h; y++) { M(sx + 1, y, FIENO); M(sx + 2, y, FIENO); }
    M(sx, h - 17, LATTA); M(sx + 2, h - 17, LATTA); M(sx + 3, h - 17, LATTA);
    M(sx + 2, h - 18, LATTA);
    cassa(sx + 2, h - 19, 3, "grano");
    /* il pozzo */
    var px = x0 + 43;
    for (y = h; y < h + 10; y++) { M(px, y, 0); F(px, y, PIE); M(px - 1, y, PIE); M(px + 1, y, PIE); }
    M(px, h + 10, PIE);
    for (y = h + 6; y < h + 10; y++) A.liquido(px, y, 4);
    M(px - 1, h - 1, PIE); M(px + 1, h - 1, PIE);
    M(px - 1, h - 2, PALO); M(px + 1, h - 2, PALO); M(px - 1, h - 3, PALO); M(px + 1, h - 3, PALO); M(px, h - 3, CAVI);
    luogo("fattoria", x0 + 7, h - 2, "la fattoria");
  }
  function mietitrebbia(R, b) {
    var L = 13, x0 = trova(b, 0.3, L, false), x, y;
    if (x0 == null) return;
    prendi(x0 - 1, x0 + L + 1);
    var h = alto(x0 + 6);
    spiana(x0, x0 + L, h, CEN);
    for (x = x0 + 3; x <= x0 + 11; x++) for (y = h - 5; y <= h - 2; y++) M(x, y, LAM);
    [x0 + 4, x0 + 5, x0 + 9, x0 + 10].forEach(function (xr) { M(xr, h - 1, PNERA); });
    for (x = x0; x <= x0 + 2; x++) { M(x, h - 2, GRATA); M(x, h - 1, ROVI); }
    for (y = h - 9; y <= h - 6; y++) M(x0 + 5, y, TUBO);
    M(x0 + 6, h - 9, TUBO); M(x0 + 7, h - 9, TUBO);
    M(x0 + 8, h - 6, VETRO); M(x0 + 8, h - 7, VETRO);
    for (x = x0 + 8; x <= x0 + 11; x++) M(x, h - 8, LAM);
    M(x0 + 11, h - 7, LAM); M(x0 + 11, h - 6, LAM);
    M(x0 + 9, h - 6, 0); M(x0 + 10, h - 6, 0); M(x0 + 9, h - 7, 0); M(x0 + 10, h - 7, 0);
    cassa(x0 + 10, h - 6, 2, "grano");
    if (R() < 0.6) M(x0 + 7, h - 4, 0);
  }

  /* ============================================================
     LA CITTÀ ALLAGATA
     ============================================================ */
  REG.allagata = function (R, b, s, at) {
    inizio(at, b);
    campanile(R, b);
    var x = b.x0 + 34;
    while (x < b.x1 - 40) {
      var w = 8 + Math.floor(R() * 8);
      if (liberoSu(b, x - 2, x + w + 2) && !preso(x - 2, x + w + 2)) { casaAllagata(R, x, w); prendi(x - 1, x + w + 1); }
      x += w + 5 + Math.floor(R() * 12);
    }
    /* le barche sull'acqua, i pali che spuntano */
    for (x = b.x0 + 32; x < b.x1 - 32; x += 6 + Math.floor(R() * 10)) {
      if (!liberoSu(b, x - 1, x + 2) || preso(x - 1, x + 2)) continue;
      var y = W.MARE - 1;
      if (G(x, y) || G(x + 1, y) || !W.liq(x, y + 1)) continue;
      var r = R();
      if (r < 0.35) { M(x, y, BARCA); M(x + 1, y, PRUA); }
      else if (r < 0.7) { for (var yy = y - 2; yy < alto(x); yy++) if (!G(x, yy)) M(x, yy, PALO); }
      else if (r < 0.85) M(x, y - 0, BAMS);
    }
  };
  function casaAllagata(R, x0, w) {
    var g0 = alto(x0 + (w >> 1)), piani = 2 + Math.floor(R() * 2), x, y, f;
    var top = g0 - piani * 5;
    while (top > W.MARE - 3) { piani++; top -= 5; }
    var fondi = [TAP, TAPR, TAPG];
    for (x = x0; x < x0 + w; x++) {
      for (y = g0; y < alto(x); y++) M(x, y, MATT);
      for (y = alto(x); y < g0; y++) M(x, y, 0);
      for (y = top; y <= g0; y++) {
        var piano = (y - top) % 5 === 0;
        var bordo = x === x0 || x === x0 + w - 1 || piano;
        M(x, y, bordo ? MATT : 0);
        F(x, y, fondi[Math.floor((y - top) / 5) % 3]);
        if (!piano && (x === x0 || x === x0 + w - 1) && (y - top) % 5 === 2) M(x, y, y < W.MARE ? VETRO : 0);
      }
    }
    for (y = top + 1; y < g0; y++) M(x0 + 2, y, SCALA);
    apri3(x0, g0 - 1);
    tetto(x0 - 1, x0 + w + 1, top, TEG);
    for (f = 0; f < piani; f++) {
      var yb = top + 5 * (f + 1) - 1, sotto = yb >= W.MARE;
      if (w > 9) { M(x0 + w - 3, yb, LETTO); M(x0 + w - 2, yb, LETTO2); }
      M(x0 + 4, yb, TAV); M(x0 + 5, yb, SED);
      if (R() < 0.5) { M(x0 + 6, yb, ARM); M(x0 + 6, yb - 1, ARM2); }
      M(x0 + 4, yb - 2, QUA);
      if (sotto) { for (x = x0 + 3; x < x0 + w - 1; x += 2) if (R() < 0.6 && !G(x, yb - 3)) M(x, yb - 3, ALGHE); }
      else M(x0 + 5, yb - 3, LAMP);
    }
    cassa(x0 + 3, top + 4, top + 4 >= W.MARE ? 3 : 2, "allagata");
  }
  function campanile(R, b) {
    var L = 7, x0 = trova(b, 0.6, L + 4, false), x, y;
    if (x0 == null) return;
    prendi(x0 - 1, x0 + L + 5);
    x0 += 2;
    var g0 = alto(x0 + 3), top = W.MARE - 28;
    for (x = x0; x < x0 + L; x++) {
      for (y = g0; y < alto(x); y++) M(x, y, MATT);
      for (y = top; y <= g0; y++) {
        var muro = x === x0 || x === x0 + L - 1;
        var solaio = (y - top) % 6 === 0;
        M(x, y, muro || solaio ? MATT : 0);
        F(x, y, MATT);
        /* le arcate della cella campanaria, e le finestre sopra l'acqua */
        if (muro && y > top && y < top + 5 && y > top + 1) M(x, y, 0);
        if (muro && !solaio && y > top + 6 && y < W.MARE && (y - top) % 6 === 3) M(x, y, VETRO);
      }
    }
    for (y = top + 6; y < g0; y++) M(x0 + 3, y, SCALA);
    apri3(x0, g0 - 1);
    tetto(x0 - 1, x0 + L + 1, top, TEG);
    M(x0 + 3, top - 6, PALO); M(x0 + 3, top - 7, PALO);
    M(x0 + 2, top + 1, CAMP);
    M(x0 + 5, top + 1, LUMINO);
    M(x0 + 1, top + 9, OROL);
    cassa(x0 + 5, top + 5, 3, "allagata");
    for (x = x0; x < x0 + L; x++) setAlto(x, top - 1);
    luogo("campanile", x0 + 3, top + 5, "il campanile");
  }

  /* ============================================================
     IL LUNA PARK SPENTO
     ============================================================ */
  REG.lunapark = function (R, b, s, at) {
    inizio(at, b);
    ruota(R, b);
    montagneRusse(R, b);
    giostra(R, b);
    specchi(R, b);
    circo(R, b);
    riempi(b, 8, 15, function (x, h) {
      var r = R();
      if (r < 0.35) {
        /* la bancarella: il bancone, i pali, il tendone, le lucine */
        for (var i = -1; i <= 3; i++) if (!libera(x + i) || alto(x + i) !== h || preso(x + i, x + i)) return;
        M(x, h - 1, BANCONE); M(x + 1, h - 1, BANCONE); M(x + 2, h - 1, BANCONE);
        for (var y = h - 3; y < h; y++) { M(x - 1, y, PALO); M(x + 3, y, PALO); }
        for (i = -1; i <= 3; i++) { M(x + i, h - 4, TENDONE); if (i >= 0 && i <= 2) M(x + i, h - 3, LUCI); }
      } else if (r < 0.7) {
        /* il lampione spento, con le lucine appese */
        for (var k = 1; k <= 5; k++) M(x, h - k, PALO);
        M(x, h - 6, LANT);
        if (!G(x + 1, h - 5)) M(x + 1, h - 5, LUCI);
        if (!G(x - 1, h - 5)) M(x - 1, h - 5, LUCI);
      } else if (r < 0.85) M(x, h - 1, BAMS);
      else M(x, h - 1, LUMINO);
    }, R);
  };
  function ruota(R, b) {
    var L = 44, x0 = trova(b, 0.62, L, false);
    if (x0 == null) return;
    prendi(x0, x0 + L);
    var cx = x0 + 22, h = alto(cx), RR = 17, hy = h - RR - 3;
    spiana(x0, x0 + L, h, CSC);
    linea(cx - 11, h - 1, cx, hy, TRAL);
    linea(cx + 11, h - 1, cx, hy, TRAL);
    for (var x = cx - 6; x <= cx + 6; x++) { M(x, h - 9, TRAL); if (x % 2 === 0) M(x, h - 8, LUCI); }
    M(cx - 15, h - 1, BIGL2);
    for (x = cx - 4; x <= cx + 4; x++) M(x, h - 2, ASSE);
    cassa(cx + 15, h - 1, 3, "lunapark");
    W.luoghi.ruota = { x: cx, y: hy, r: RR, nome: "la ruota panoramica" };
  }
  function montagneRusse(R, b) {
    var L = 96, x0 = trova(b, 0.25, L, false);
    if (x0 == null) { L = 60; x0 = trova(b, 0.22, L, false); }
    if (x0 == null) return;
    prendi(x0 - 3, x0 + L);
    var base = alto(x0), prev = base - 1, ys = [], i, x, y;
    for (i = 0; i < L; i++) {
      var f = i / (L - 1);
      /* la salita lunga, la discesa, due gobbe, e di nuovo a terra */
      var q = f < 0.3 ? f / 0.3 : f < 0.42 ? 1 - (f - 0.3) / 0.12 * 0.85 : 0.15 + 0.45 * Math.abs(Math.sin((f - 0.42) / 0.58 * Math.PI * 2));
      if (f > 0.92) q *= (1 - f) / 0.08;
      var meta = alto(x0 + i) - 1 - Math.round(q * 20);
      y = Math.max(prev - 1, Math.min(prev + 2, meta));
      ys.push(y); prev = y;
    }
    /* la stazione di partenza: la tettoia e l'insegna */
    for (y = base - 4; y < base; y++) M(x0 - 2, y, PALO);
    for (x = x0 - 2; x < x0 + 3; x++) M(x, base - 5, TENDONE);
    A.insegna(x0 - 1, base - 6, R, B.insegna("maschera"));
    var cima = 0;
    for (i = 0; i < L; i++) {
      x = x0 + i; y = ys[i];
      for (var k = 1; k <= 3; k++) M(x, y - k, 0);
      M(x, y, ROT);
      if (i % 6 === 3 && y < alto(x) - 2) for (var yy = y + 1; yy < alto(x); yy++) if (!G(x, yy)) M(x, yy, TRAL);
      if (i % 5 === 0 && !G(x, y + 1)) M(x, y + 1, LUCI);
      if (ys[i] < ys[cima]) cima = i;
    }
    /* il vagone fermo in cima alla salita: dentro, una cassa */
    M(x0 + cima, ys[cima], LAM);
    cassa(x0 + cima, ys[cima] - 1, 3, "lunapark");
    luogo("montagne", x0 + cima, ys[cima] - 1, "le montagne russe");
  }
  function giostra(R, b) {
    var L = 15, x0 = trova(b, 0.86, L, false), x, y;
    if (x0 == null) return;
    prendi(x0 - 1, x0 + L + 1);
    var h = alto(x0 + 7), cx = x0 + 7;
    spiana(x0 - 1, x0 + L + 1, h, CSC);
    for (x = x0; x < x0 + L; x++) {
      M(x, h - 6, TENDONE);
      M(x, h - 5, LUCI);
      if (x === x0 || x === x0 + L - 1 || x === cx) for (y = h - 4; y < h; y++) M(x, y, PALO);
      else if ((x - x0) % 3 === 1) M(x, h - 1, CAV);
    }
    for (x = x0 + 3; x < x0 + L - 3; x++) M(x, h - 7, TENDONE);
    for (x = x0 + 6; x < x0 + L - 6; x++) M(x, h - 8, TENDONE);
    M(cx, h - 9, PALO);
    luogo("giostra", cx, h - 2, "la giostra");
  }
  function specchi(R, b) {
    var L = 18, x0 = trova(b, 0.45, L, false), x, y;
    if (x0 == null) return;
    prendi(x0 - 1, x0 + L + 1);
    var h = alto(x0 + 9), top = h - 8;
    spiana(x0 - 1, x0 + L + 1, h, CSC);
    for (x = x0; x < x0 + L; x++) for (y = top; y < h; y++) {
      var bordo = x === x0 || x === x0 + L - 1 || y === top;
      M(x, y, bordo ? SPEC : 0);
      F(x, y, SPEC);
    }
    porta3(x0, h - 1);
    apri3(x0 + L - 1, h - 1);
    /* il labirinto: pareti di specchio, una si passa sotto, l'altra sopra un gradino */
    for (var k = 0, xw = x0 + 3; xw < x0 + L - 2; xw += 3, k++) {
      if (k % 2 === 0) { for (y = top + 1; y < h - 3; y++) M(xw, y, SPEC); }
      else { for (y = top + 1; y < h - 4; y++) M(xw, y, SPEC); M(xw, h - 1, SPEC); }
    }
    cassa(x0 + L - 2, h - 1, 3, "lunapark");
    M(x0 + 2, h - 1, LUMINO);
    tetto(x0, x0 + L, top, CIRCO);
    A.insegna(x0 - 1, h - 6, R, 55);
    luogo("specchi", x0 + (L >> 1), h - 2, "la casa degli specchi");
  }
  function circo(R, b) {
    var L = 27, x0 = trova(b, 0.1, L, false), dx, y;
    if (x0 == null) return;
    prendi(x0 - 1, x0 + L + 1);
    var cx = x0 + 13, h = alto(cx);
    spiana(x0 - 1, x0 + L + 1, h, CSC);
    var tops = {};
    for (dx = -13; dx <= 13; dx++) {
      var top = h - 4 - Math.round(8 * (1 - (dx / 13) * (dx / 13)));
      tops[dx] = top;
      for (y = top; y < h; y++) {
        var bordo = y === top || Math.abs(dx) === 13;
        M(cx + dx, y, bordo ? CIRCO : 0);
        F(cx + dx, y, CIRCO);
      }
      if (dx % 2 === 0 && Math.abs(dx) < 12) M(cx + dx, top + 1, LUCI);
      setAlto(cx + dx, top);
    }
    apri3(cx - 13, h - 1); apri3(cx + 13, h - 1);
    for (y = tops[0] - 3; y < tops[0]; y++) M(cx, y, PALO);
    /* dentro: la pista, le poltroncine, il trapezio */
    [-10, -9, -8, 8, 9, 10].forEach(function (d) { M(cx + d, h - 1, POL); });
    for (dx = -2; dx <= 2; dx++) M(cx + dx, tops[0] + 4, ASSE);
    M(cx - 2, tops[0] + 3, CAVI); M(cx + 2, tops[0] + 3, CAVI);
    M(cx, tops[0] + 1, LAMP);
    cassa(cx, h - 1, 3, "lunapark");
    luogo("circo", cx, h - 2, "il tendone del circo");
  }

  /* ============================================================
     LA VALLE DEL LATTE GHIACCIATO
     ============================================================ */
  REG.ghiaccio = function (R, b, s, at) {
    inizio(at, b);
    mucca(R, b);
    lago(R, b);
    riempi(b, 12, 28, function (x, h) {
      if (R() < 0.75) guglia(R, x, h); else M(x, h - 1, LUMINO);
    }, R);
    /* le stalattiti: sotto le sporgenze e nelle grotte */
    for (var x = b.x0 + 6; x < b.x1 - 6; x++) {
      var h = alto(x);
      for (var y = h + 1; y < h + 70 && y < LH - 8; y++) {
        if (B.solido(G(x, y)) && !G(x, y + 1) && !W.liq(x, y + 1) && R() < 0.2) M(x, y + 1, STAL);
      }
    }
  };
  function guglia(R, x, h) {
    var wd = 1 + Math.floor(R() * 2), alt = 5 + Math.floor(R() * 8);
    for (var k = 0; k < alt; k++) {
      var half = Math.round(wd * (1 - k / alt));
      for (var dx = -half; dx <= half; dx++) {
        var c = G(x + dx, h - 1 - k);
        if (!c || c === CIUFFO) M(x + dx, h - 1 - k, GHI);
      }
    }
  }
  function mucca(R, b) {
    var L = 18, x0 = trova(b, 0.6, L + 14, false), x, y;
    if (x0 == null) return;
    prendi(x0 - 2, x0 + L + 16);
    var h = alto(x0 + 9);
    spiana(x0 - 1, x0 + L + 13, h, NEVE);
    for (x = x0; x < x0 + L; x++) { for (y = h - 10; y < h; y++) M(x, y, GHI); setAlto(x, h - 10); }
    W.luoghi.mucca = { x: x0 + 9, y: h - 11, nome: "la mucca nel ghiaccio", x0: x0, y0: h - 10, w: L, h: 10 };
    /* la latteria, accanto */
    var lx = x0 + L + 2;
    stanza(lx, h - 7, lx + 10, h + 1, LAM, LAM);
    porta3(lx, h - 1);
    M(lx + 9, h - 4, VETRO); M(lx + 9, h - 3, VETRO);
    M(lx + 6, h - 1, LATTA); M(lx + 7, h - 1, LATTA); M(lx + 6, h - 2, LATTA); M(lx + 7, h - 2, LATTA);
    M(lx + 3, h - 1, SED); M(lx + 2, h - 1, LUMINO); M(lx + 4, h - 6, LAMP);
    cassa(lx + 4, h - 1, 3, "ghiaccio");
    for (x = lx; x < lx + 10; x++) M(x, h - 8, NEVE);
  }
  function lago(R, b) {
    var L = 34, x0 = trova(b, 0.25, L, false), x, y;
    if (x0 == null) return;
    prendi(x0 - 1, x0 + L + 1);
    var h = alto(x0 + 17);
    spiana(x0 - 1, x0 + L + 1, h, NEVE);
    var buco = x0 + Math.floor(L * 0.6);
    for (var i = 0; i < L; i++) {
      x = x0 + i;
      var fondo = 1 + Math.round(5 * Math.sin((i + 0.5) / L * Math.PI));
      for (y = h; y < h + fondo; y++) {
        if (y === h && x !== buco) M(x, y, GHI);
        else { M(x, y, 0); A.liquido(x, y, 2); }
      }
      M(x, h + fondo, NEVE);
    }
    M(buco - 1, h - 1, SED); M(buco + 1, h - 1, LUMINO);
    luogo("lago", x0 + (L >> 1), h - 1, "il lago di latte");
  }

  /* ============================================================
     IL DESERTO DEI TELEVISORI
     ============================================================ */
  REG.televisori = function (R, b, s, at) {
    inizio(at, b);
    studio(R, b);
    var x = b.x0 + 34;
    while (x < b.x1 - 40) {
      var w = 5 + Math.floor(R() * 9);
      if (liberoSu(b, x - 1, x + w + 1) && !preso(x - 1, x + w + 1)) mucchio(R, x, w);
      x += w + 4 + Math.floor(R() * 14);
    }
    riempi(b, 9, 20, function (x, h) {
      var r = R();
      if (r < 0.45) M(x, h - 1, R() < 0.3 ? TVON : TV);
      else if (r < 0.7) { M(x, h - 1, ANT); }
      else if (r < 0.8) M(x, h - 1, RIFL);
    }, R);
  };
  function mucchio(R, x0, w) {
    var hmax = 2 + Math.floor(R() * Math.min(5, w / 2));
    for (var i = 0; i < w; i++) {
      var x = x0 + i, h = alto(x);
      var t = Math.round(hmax * Math.sin((i + 0.5) / w * Math.PI)), k;
      for (k = 0; k < t; k++) {
        var c = G(x, h - 1 - k);
        if (c && c !== CIUFFO) break;
        M(x, h - 1 - k, R() < 0.22 ? TVON : TV);
      }
      if (R() < 0.4) M(x, h, R() < 0.2 ? TVON : TV);
      if (k > 0 && R() < 0.15 && !G(x, h - 1 - k)) M(x, h - 1 - k, ANT);
      if (k > 0) setAlto(x, h - k);
    }
  }
  function studio(R, b) {
    var L = 30, x0 = trova(b, 0.62, L, true), x, y;
    if (x0 == null) return;
    prendi(x0 - 2, x0 + L + 2);
    var y0 = maxAlto(x0, x0 + L) + 7, y1 = y0 + 10;
    stanza(x0, y0, x0 + L, y1, CEM, CEM);
    /* il pozzo con la scala, dalla superficie */
    var sx = x0 + 3, sup = alto(sx);
    for (y = Math.min(sup, alto(sx - 1), alto(sx + 1)) - 1; y <= y0; y++) {
      M(sx - 1, y, 0); M(sx, y, SCALA); M(sx + 1, y, 0);
      F(sx - 1, y, CEM); F(sx, y, CEM); F(sx + 1, y, CEM);
      if (y >= alto(sx - 2)) M(sx - 2, y, CEM);
      if (y >= alto(sx + 2)) M(sx + 2, y, CEM);
    }
    /* in superficie: la tettoia, l'insegna della pellicola, il riflettore */
    var st = Math.min(alto(sx - 2), alto(sx + 2));
    for (x = sx - 2; x <= sx + 2; x++) M(x, st - 5, LAM);
    for (y = st - 4; y < alto(sx - 2); y++) M(sx - 2, y, PALO);
    A.insegna(sx + 2, st - 6, R, B.insegna("pellicola"));
    if (!G(sx + 4, alto(sx + 4) - 1)) M(sx + 4, alto(sx + 4) - 1, RIFL);
    for (y = y0 + 1; y < y1 - 1; y++) M(sx, y, SCALA);
    /* lo studio: il palco a est, il muro di televisori, il sipario, il pubblico */
    var yb = y1 - 2;
    for (y = y0 + 1; y < y1 - 1; y++) { M(x0 + L - 2, y, TVON); M(x0 + L - 3, y, (y % 2) ? TVON : TV); }
    for (y = y0 + 1; y < y0 + 4; y++) { M(x0 + L - 4, y, SIP); M(x0 + L - 10, y, SIP); }
    for (x = x0 + 6; x < x0 + 13; x += 2) M(x, yb, POL);
    M(x0 + 15, yb, TELEC); M(x0 + 19, yb, TELEC);
    M(x0 + 14, yb, RIFL); M(x0 + 22, yb, RIFL);
    M(x0 + 12, y0 + 1, LAMP); M(x0 + 20, y0 + 1, LAMP);
    M(x0 + 17, y0 + 2, SCH);
    cassa(x0 + L - 6, yb, 3, "televisori");
    luogo("studio", x0 + (L >> 1), yb, "lo studio sepolto");
  }

  /* ============================================================
     LA BALENA SPIAGGIATA
     ============================================================ */
  REG.balena = function (R, b, s, at) {
    inizio(at, b);
    balena(R, b);
    /* le barche rovesciate, i barili, le ossa, gli arpioni sbagliati */
    riempi(b, 9, 20, function (x, h) {
      var r = R();
      if (r < 0.25 && libera(x + 1) && alto(x + 1) === h) { M(x, h - 1, BARCA); M(x + 1, h - 1, PRUA); }
      else if (r < 0.45) { M(x, h - 1, LATTA); if (R() < 0.4) M(x, h - 2, LATTA); }
      else if (r < 0.65) M(x, h - 1, OSSA);
      else if (r < 0.8) { M(x, h - 1, PALO); M(x, h - 2, PALO); }
      else M(x, h - 1, LUMINO);
    }, R);
  };
  function balena(R, b) {
    var L = 84, x0 = trova(b, 0.6, L, false), i, x, y;
    if (x0 == null) { L = 64; x0 = trova(b, 0.55, L, false); }
    if (x0 == null) return;
    prendi(x0 - 2, x0 + L + 2);
    var h = alto(x0 + (L >> 1)), H = 15, tail0 = Math.floor(L * 0.88);
    spiana(x0 - 2, x0 + L + 2, h, CBAG);
    function cima(i) {
      var f = i / L;
      var q = f < 0.06 ? 0.55 + f / 0.06 * 0.35 : f < 0.4 ? 0.9 + 0.1 * Math.sin((f - 0.06) / 0.34 * Math.PI / 2) : 1 - Math.pow((f - 0.4) / 0.6, 1.3) * 0.82;
      return h - 1 - Math.round(H * q);
    }
    var cime = [];
    for (i = 0; i < L; i++) {
      x = x0 + i;
      var top = cima(i), dentro = i > 1 && i < tail0;
      cime[i] = top;
      for (y = top; y < h; y++) {
        var pelle = !dentro || y <= top + 1;
        M(x, y, pelle ? PBAL : 0);
        F(x, y, i < tail0 ? CARNE : PBAL);
      }
      if (dentro) { M(x, h, CARNE); if (i % 6 === 3) for (y = top + 2; y < h; y++) F(x, y, OSSA); }
      setAlto(x, top);
    }
    /* la coda: la pinna che si alza */
    for (i = L - 3; i < L; i++) for (y = cime[i] - 6 + (L - 1 - i) * 2; y < cime[i]; y++) M(x0 + i, y, PBAL);
    /* la bocca (a ovest) coi fanoni, e l'occhio */
    apri3(x0, h - 1); apri3(x0 + 1, h - 1);
    M(x0, h - 4, 0); M(x0 + 1, h - 4, 0);
    M(x0, h - 5, FANONI); M(x0 + 1, h - 5, FANONI);
    for (i = 2; i < 6; i++) M(x0 + i, cime[i] + 2, FANONI);
    M(x0 + 4, cime[4] + 1, VOCCHI);
    /* lo sfiatatoio */
    var sf = x0 + Math.floor(L * 0.2);
    M(sf, cime[sf - x0], 0); M(sf, cime[sf - x0] + 1, 0);
    /* lo stomaco: la pozza di sangue */
    var s0 = Math.floor(L * 0.45), s1 = Math.floor(L * 0.58);
    for (i = s0; i < s1; i++) {
      x = x0 + i;
      M(x, h, 0); M(x, h + 1, 0); M(x, h + 2, CARNE); F(x, h, CARNE); F(x, h + 1, CARNE);
      A.liquido(x, h + 1, 3);
      if (i === s0 || i === s1 - 1) { M(x, h + 1, CVIVA); }
    }
    /* quello che ha mangiato */
    M(x0 + Math.floor(L * 0.3), h - 1, BARCA); M(x0 + Math.floor(L * 0.3) + 1, h - 1, PRUA);
    cassa(x0 + 8, h - 1, 2, "balena");
    cassa(x0 + Math.floor(L * 0.7), h - 1, 3, "balena");
    M(x0 + Math.floor(L * 0.36), h - 1, SED); M(x0 + Math.floor(L * 0.38), h - 1, BAMS);
    M(x0 + Math.floor(L * 0.65), h - 1, LUMINO); M(x0 + 12, h - 1, LUMINO);
    M(x0 + Math.floor(L * 0.4), cime[Math.floor(L * 0.4)] + 1, CVIVA);
    M(x0 + Math.floor(L * 0.62), cime[Math.floor(L * 0.62)] + 1, CVIVA);
    /* gli arpioni piantati nella schiena */
    [0.33, 0.5, 0.56].forEach(function (f) {
      var xa = x0 + Math.floor(L * f), ya = cime[xa - x0];
      M(xa, ya - 1, PALO); M(xa, ya - 2, PALO); M(xa + 1, ya - 3, CAVI);
    });
    luogo("balena", x0 + (L >> 1), h - 2, "la balena");
  }

  /* ============================================================
     IL CIMITERO DELLE ANTENNE
     ============================================================ */
  REG.antenne = function (R, b, s, at) {
    inizio(at, b);
    torre(R, b);
    var cime = [], x = b.x0 + 34;
    while (x < b.x1 - 34) {
      if (liberoSu(b, x - 3, x + 3) && !preso(x - 3, x + 3)) { cime.push(pilone(R, x, 12 + Math.floor(R() * 14))); prendi(x - 2, x + 2); }
      x += 20 + Math.floor(R() * 18);
    }
    cime.sort(function (a, c) { return a.x - c.x; });
    for (var i = 0; i + 1 < cime.length; i++) if (cime[i + 1].x - cime[i].x < 46) catenaria(cime[i], cime[i + 1]);
    riempi(b, 8, 18, function (x, h) {
      var r = R();
      if (r < 0.4) M(x, h - 1, PARAB);
      else if (r < 0.6) M(x, h - 1, ANT);
      else if (r < 0.75) M(x, h - 1, TV);
    }, R);
  };
  function pilone(R, x, alt) {
    var h = alto(x);
    for (var k = 1; k <= alt; k++) {
      var y = h - k;
      if (k < alt * 0.6) { M(x - 1, y, PIL); M(x + 1, y, PIL); if (k % 4 === 0) M(x, y, PIL); }
      else M(x, y, PIL);
    }
    M(x, h - alt - 1, LROSSA);
    if (R() < 0.7) M(x + 1, h - Math.floor(alt * 0.78), PARAB);
    if (R() < 0.5) M(x - 1, h - Math.floor(alt * 0.88), PARAB);
    return { x: x, y: h - alt };
  }
  function catenaria(a, c) {
    var n = c.x - a.x;
    for (var i = 1; i < n; i++) {
      var f = i / n, y = Math.round(a.y + (c.y - a.y) * f + Math.sin(f * Math.PI) * Math.min(6, n / 6));
      if (!G(a.x + i, y) && y < alto(a.x + i) - 1) M(a.x + i, y, CAVI);
    }
  }
  function torre(R, b) {
    var L = 18, x0 = trova(b, 0.6, L, false);
    if (x0 == null) return;
    prendi(x0 - 2, x0 + L + 2);
    var h = alto(x0 + 8);
    spiana(x0 - 1, x0 + L + 1, h, CSC);
    stanza(x0, h - 7, x0 + 10, h + 1, LAM, LAM);
    porta3(x0, h - 1);
    M(x0 + 9, h - 4, VETRO); M(x0 + 9, h - 3, VETRO);
    M(x0 + 5, h - 1, TRASM); M(x0 + 4, h - 1, SED); M(x0 + 7, h - 4, QUA); M(x0 + 5, h - 6, LAMP);
    M(x0 + 8, h - 1, TV); M(x0 + 8, h - 2, TVON);
    cassa(x0 + 7, h - 1, 3, "antenne");
    pilone(R, x0 + 14, 32);
    for (var x = x0 + 10; x < x0 + 13; x++) M(x, h - 8, CAVI);
    A.insegna(x0 + 5, h - 9, R, B.insegna("nota"));
    luogo("radio", x0 + 5, h - 2, "Radio KaOsS");
  }

  /* ============================================================
     LE MONTAGNE DEI DENTI
     ============================================================ */
  REG.denti = function (R, b, s, at) {
    inizio(at, b);
    dentista(R, b);
    var picchi = [], x;
    for (x = b.x0 + 34; x < b.x1 - 34; x++) {
      var h = alto(x);
      if (h <= alto(x - 3) && h <= alto(x + 3) && h < alto(x - 7) && h < alto(x + 7)) {
        if (!preso(x - 5, x + 5) && liberoSu(b, x - 5, x + 5)) { picchi.push(molare(R, x, h)); prendi(x - 5, x + 5); }
        x += 9;
      }
    }
    /* l'apparecchio: un filo d'acciaio fra due picchi vicini */
    for (var i = 0; i + 1 < picchi.length; i++) {
      var a = picchi[i], c = picchi[i + 1];
      if (c.x - a.x > 50 || Math.abs(a.y - c.y) > 5) continue;
      var y = Math.max(a.y, c.y) + 1, ok = true, xx;
      for (xx = a.x + 3; xx <= c.x - 3; xx++) if (G(xx, y) || G(xx, y - 1) || G(xx, y - 2)) { ok = false; break; }
      if (!ok) continue;
      for (xx = a.x + 2; xx <= c.x - 2; xx++) M(xx, y, APPAR);
      M(a.x + 1, y, OTTUR); M(c.x - 1, y, OTTUR);
    }
    /* le carie: buchi marci nella roccia, e dentro qualcosa */
    var n = Math.round(b.w / 36);
    for (var k = 0; k < n; k++) {
      var cx = b.x0 + 30 + Math.floor(R() * (b.w - 60));
      if (!liberoSotto(b, cx - 6, cx + 6) || preso(cx - 6, cx + 6)) continue;
      var cy = alto(cx) + 4 + Math.floor(R() * 12), rx = 3 + Math.floor(R() * 3), ry = 2 + Math.floor(R() * 2);
      for (var dy = -ry - 1; dy <= ry + 1; dy++) for (var dx = -rx - 1; dx <= rx + 1; dx++) {
        var d = (dx * dx) / ((rx + 1) * (rx + 1)) + (dy * dy) / ((ry + 1) * (ry + 1));
        if (d > 1) continue;
        if (d < 0.55) M(cx + dx, cy + dy, 0);
        else if (B.solido(G(cx + dx, cy + dy))) M(cx + dx, cy + dy, CARIE);
      }
      if (R() < 0.5) cassa(cx, cy + ry - 1, 2, "denti");
    }
    /* le otturazioni: argento nel dente */
    for (k = 0; k < n * 2; k++) {
      var ox = b.x0 + 20 + Math.floor(R() * (b.w - 40)), oy = alto(ox) + 2 + Math.floor(R() * 24);
      for (var q = 0; q < 4; q++) if (B.solido(G(ox + (q & 1), oy + (q >> 1)))) M(ox + (q & 1), oy + (q >> 1), OTTUR);
    }
  };
  function molare(R, x, h) {
    var w = 3 + Math.floor(R() * 3), alt = 5 + Math.floor(R() * 7), top = h;
    for (var dx = -w; dx <= w; dx++) {
      var t = alt * (1 - Math.pow(Math.abs(dx) / (w + 1), 2));
      /* due cuspidi: in mezzo il dente è più basso */
      if (Math.abs(dx) <= Math.floor(w / 3)) t -= 2;
      var cimaD = h - Math.round(t);
      for (var y = alto(x + dx) - 1; y >= cimaD; y--) if (!G(x + dx, y) || G(x + dx, y) === CIUFFO) M(x + dx, y, SMALTO);
      if (cimaD < alto(x + dx)) setAlto(x + dx, cimaD);
      top = Math.min(top, cimaD);
    }
    return { x: x, y: top };
  }
  function dentista(R, b) {
    var best = null, x;
    for (x = b.x0 + 40; x < b.x1 - 40; x++) if (liberoSu(b, x - 10, x + 10) && (best === null || alto(x) < alto(best))) best = x;
    if (best === null) return;
    var L = 16, x0 = best - 8, h = alto(best);
    prendi(x0 - 4, x0 + L + 4);
    spiana(x0 - 1, x0 + L + 1, h, SMALTO);
    stanza(x0 + 1, h - 7, x0 + L - 1, h + 1, PIAST, MAIOL);
    porta3(x0 + 1, h - 1);
    M(x0 + L - 2, h - 5, VETRO); M(x0 + L - 2, h - 4, VETRO);
    M(x0 + 7, h - 1, DENT); M(x0 + 7, h - 6, LAMPADA); M(x0 + 11, h - 1, VASCA);
    M(x0 + 4, h - 1, SED); M(x0 + 10, h - 4, QUA);
    cassa(x0 + 12, h - 1, 4, "denti");
    A.insegna(x0, h - 6, R, 53);
    luogo("dentista", x0 + 8, h - 2, "il dentista");
  }

  /* ============================================================
     LA PIANA DI CENERE (si aggiunge alla costola)
     ============================================================ */
  REG.piana = function (R, b, s, at) {
    inizio(at, b);
    var co = W.luoghi.costola;
    if (co) prendi(co.x - 24, co.x + 24);
    trincea(R, b);
    [0.18, 0.82].forEach(function (f) { var xc = trova(b, f, 15, false); if (xc != null) { prendi(xc - 1, xc + 16); carro(R, xc); } });
    for (var k = 0; k < 4; k++) {
      var L = 10 + Math.floor(R() * 8), xk = trova(b, 0.1 + R() * 0.8, L, false);
      if (xk != null) { prendi(xk - 1, xk + L + 1); cratere(R, xk, L); }
    }
    riempi(b, 9, 18, function (x, h) {
      var r = R();
      if (r < 0.3) M(x, h - 1, SACCHI);
      else if (r < 0.5) M(x, h - 1, OSSA);
      else if (r < 0.65) M(x, h - 1, LUMINO);
      else if (r < 0.8) M(x, h - 1, ROVI);
    }, R);
  };
  function cratere(R, x0, L) {
    var h = alto(x0 + (L >> 1));
    for (var i = 0; i < L; i++) {
      var x = x0 + i, d = Math.round(4 * Math.sin((i + 0.5) / L * Math.PI)), y;
      for (y = Math.min(alto(x), h) - 6; y < h + d; y++) M(x, y, 0);
      M(x, h + d, CSC);
      setAlto(x, h + d);
    }
    M(x0 + (L >> 1), h + 3, LUMINO);
    if (R() < 0.5) cassa(x0 + (L >> 1) + 1, h + 3, 2, "piana");
  }
  function carro(R, x0) {
    var h = alto(x0 + 6), x, y;
    spiana(x0, x0 + 14, h, CEN);
    for (x = x0 + 1; x <= x0 + 11; x++) M(x, h - 1, PNERA);
    for (x = x0; x <= x0 + 12; x++) for (y = h - 3; y <= h - 2; y++) M(x, y, LAM);
    for (x = x0 + 4; x <= x0 + 8; x++) for (y = h - 5; y <= h - 4; y++) M(x, y, LAM);
    for (x = x0 + 9; x <= x0 + 13; x++) M(x, h - 5, TUBO);
    if (R() < 0.6) { M(x0 + 3, h - 3, 0); M(x0 + 10, h - 2, 0); }
    cassa(x0 + 6, h - 6, 2, "piana");
  }
  function trincea(R, b) {
    var L = 30, x0 = trova(b, 0.72, L, false), x, y;
    if (x0 == null) return;
    prendi(x0 - 2, x0 + L + 2);
    var h = alto(x0 + 13);
    spiana(x0 - 1, x0 + L + 1, h, CEN);
    for (x = x0 + 2; x < x0 + 24; x++) {
      for (y = h; y <= h + 2; y++) { M(x, y, 0); F(x, y, CSC); }
      setAlto(x, h + 3);
    }
    M(x0, h - 1, SACCHI); M(x0 + 1, h - 1, SACCHI); M(x0 + 24, h - 1, SACCHI); M(x0 + 25, h - 1, SACCHI); M(x0 + 25, h - 2, SACCHI);
    for (x = x0 + 26; x < x0 + 30; x++) M(x, h - 1, ROVI);
    for (x = x0 + 6; x < x0 + 20; x += 7) { M(x, h - 1, PALO); M(x, h - 2, PALO); }
    cassa(x0 + 12, h + 2, 3, "piana");
    M(x0 + 6, h + 2, LUMINO); M(x0 + 18, h + 2, LUMINO); M(x0 + 15, h + 2, SED);
    luogo("trincea", x0 + 12, h + 2, "la trincea");
  }

  /* ============================================================
     PER TUTTE LE REGIONI: LA NATURA E LE COSTRUZIONI PICCOLE
     Dopo il posto-cuore di ogni regione (e dopo il bosco, le rovine,
     le fabbriche, la piana di terra.js) passa questo: gli alberi di
     quella terra, l'erba, i fiori, i cespugli; sotto, le radici che
     pendono, i funghi che fanno luce, la ghiaia; e le costruzioni
     piccole che si trovano girando: un accampamento, una capanna,
     una torre rotta; e sotto terra un rifugio, un pezzo di miniera,
     una cripta con la cassa buona in fondo.
     Non tocca la città (ha già tutto) né il mare.
     ============================================================ */
  function vuoto(xa, ya, xb, yb) {
    for (var x = xa; x <= xb; x++) for (var y = ya; y <= yb; y++) {
      var q = G(x, y);
      if ((q && q !== CIUFFO && q !== ERBA) || W.liq(x, y)) return false;
    }
    return true;
  }
  /* ---- gli alberi: il tronco vuole la colonna libera; la chioma si
     mette solo dove c'è aria (sui pendii si appoggia alla roccia) ---- */
  function libero(x, y) { var q = G(x, y); return (!q || q === CIUFFO || q === ERBA) && !W.liq(x, y); }
  function colonnaLibera(x, ya, yb) { for (var y = ya; y <= yb; y++) if (!libero(x, y)) return false; return true; }
  function MV(x, y, id) { if (libero(x, y)) M(x, y, id); }
  function palma(R, x, h) {
    var alt = 7 + Math.floor(R() * 5), dir = R() < 0.5 ? -1 : 1, cx = x, k;
    if (!colonnaLibera(x, h - alt - 2, h - 1) || !colonnaLibera(x + dir * 2, h - alt - 2, h - alt + 4)) return false;
    for (k = 1; k <= alt; k++) { if (k > 3 && k % 4 === 0) cx += dir; MV(cx, h - k, PALMA); }
    var top = h - alt - 1, dx;
    for (dx = -3; dx <= 3; dx++) MV(cx + dx, top, FRONDA);
    [-4, -3, 3, 4].forEach(function (d) { MV(cx + d, top + 1, FRONDA); });
    MV(cx - 1, top - 1, FRONDA); MV(cx, top - 1, FRONDA); MV(cx + 1, top - 1, FRONDA);
    return true;
  }
  function zucchero(R, x, h) {
    var alt = 4 + Math.floor(R() * 3), r = 2, k, dx, dy;
    if (!colonnaLibera(x, h - alt - 4, h - 1)) return false;
    for (k = 1; k <= alt; k++) M(x, h - k, PALO);
    var cy = h - alt - 2;
    for (dy = -r; dy <= r; dy++) for (dx = -r - 1; dx <= r + 1; dx++) if (dx * dx / 9 + dy * dy / 4.5 <= 1) MV(x + dx, cy + dy, ZUCC);
    return true;
  }
  function abete(R, x, h) {
    var piani = 3 + Math.floor(R() * 3), alt = 2 + piani * 3, k, dx;
    if (!colonnaLibera(x, h - alt - 1, h - 1)) return false;
    M(x, h - 1, TRONCO2); M(x, h - 2, TRONCO2);
    var y = h - 3;
    for (var p = 0; p < piani; p++) {
      var w = Math.max(1, 3 - Math.floor(p * 3 / piani));
      for (k = 0; k < 3; k++) for (dx = -(w - Math.floor(k / 2)); dx <= w - Math.floor(k / 2); dx++) MV(x + dx, y - k, AGHI);
      y -= 3;
    }
    MV(x, y, AGHI);
    return true;
  }
  /* l'albero-dente: la gengiva fa da tronco, in cima un molare */
  function dente(R, x, h) {
    var alt = 3 + Math.floor(R() * 4), dx;
    if (!colonnaLibera(x, h - alt - 3, h - 1)) return false;
    for (var k = 1; k <= alt; k++) M(x, h - k, GENG);
    if (R() < 0.5) MV(x - 1, h - 1, GENG);
    if (R() < 0.5) MV(x + 1, h - 1, GENG);
    var top = h - alt - 1;
    for (dx = -2; dx <= 2; dx++) { MV(x + dx, top, CORONA); MV(x + dx, top - 1, CORONA); }
    MV(x - 2, top - 2, CORONA); MV(x - 1, top - 2, CORONA); MV(x + 1, top - 2, CORONA); MV(x + 2, top - 2, CORONA);
    if (R() < 0.4) { MV(x - 1, top + 1, CORONA); MV(x + 1, top + 1, CORONA); }
    return true;
  }
  function rosso(R, x, h) {
    if (!colonnaLibera(x, h - 16, h - 1)) return false;
    A.albero(x, h, R);
    return true;
  }
  function moncone(R, x, h) {
    var alt = 1 + Math.floor(R() * 3);
    if (!colonnaLibera(x, h - alt - 1, h - 1)) return false;
    for (var k = 1; k <= alt; k++) M(x, h - k, TRONCO2);
    if (alt > 1 && R() < 0.5) M(x + (R() < 0.5 ? -1 : 1), h - alt, TRONCO2);
    return true;
  }
  var NATURA = {
    spiaggia: { albero: palma, ogni: [14, 30], deco: [[ERBA, 0.22], [CESP, 0.06]] },
    palude: { deco: [[CESP, 0.18], [ERBA, 0.3], [FUNGOL, 0.05]], muschio: 1 },
    bosco: { deco: [[CESP, 0.22], [FIORE, 0.07], [ERBA, 0.3], [FUNGOL, 0.03]], muschio: 1 },
    capelli: { deco: [[ERBA, 0.2], [CESP, 0.1]], muschio: 1 },
    grano: { albero: rosso, ogni: [45, 90], deco: [[SPIGHE, 0.7], [FIORE, 0.04]] },
    rovine: { deco: [[ERBA, 0.3], [FIORE, 0.08], [CESP, 0.1]] },
    allagata: { deco: [[ERBA, 0.15]] },
    lunapark: { albero: zucchero, ogni: [16, 36], deco: [[ERBA, 0.2], [FIORE, 0.05]] },
    fabbriche: { deco: [[ERBA, 0.08]] },
    ghiaccio: { albero: abete, ogni: [9, 22], deco: [] },
    televisori: { albero: moncone, ogni: [40, 80], deco: [[ERBA, 0.12], [CESP, 0.05]] },
    balena: { deco: [[ERBA, 0.15], [CESP, 0.06]] },
    antenne: { albero: moncone, ogni: [26, 60], deco: [[ERBA, 0.18]] },
    denti: { albero: dente, ogni: [8, 18], deco: [[FIORE, 0.06], [ERBA, 0.08]] },
    piana: { albero: moncone, ogni: [22, 50], deco: [[ERBA, 0.1]] }
  };
  var MURO = { spiaggia: LEGNO, palude: LEGNO, bosco: LEGNO, capelli: LEGNO, grano: LEGNO, rovine: PIE, lunapark: LAM,
    fabbriche: LAM, ghiaccio: LEGNO, televisori: LAM, balena: LEGNO, antenne: LAM, denti: PIAST, piana: CEM, allagata: MATT };

  function natura(R, b) {
    var N = NATURA[b.id];
    if (!N) return;
    var x;
    if (N.albero) {
      x = b.x0 + 30 + Math.floor(R() * N.ogni[0]);
      while (x < b.x1 - 30) {
        if (libera(x) && liberoSu(b, x - 5, x + 5) && !preso(x - 5, x + 5)) N.albero(R, x, alto(x));
        x += N.ogni[0] + Math.floor(R() * (N.ogni[1] - N.ogni[0]));
      }
    }
    if (N.deco.length) for (x = b.x0 + 4; x < b.x1 - 4; x++) {
      if (!libera(x) || !liberoSu(b, x, x) || preso(x, x)) continue;
      var r = R(), acc = 0;
      for (var k = 0; k < N.deco.length; k++) {
        acc += N.deco[k][1];
        if (r < acc) { M(x, alto(x) - 1, N.deco[k][0]); break; }
      }
    }
  }
  /* sotto: le radici dai soffitti, il muschio, i funghi che fanno
     luce sui pavimenti delle grotte, la ghiaia nella pietra */
  function naturaSotto(R, b) {
    var N = NATURA[b.id] || {};
    for (var x = b.x0 + 2; x < b.x1 - 2; x++) {
      if (!liberoSotto(b, x - 1, x + 1)) continue;
      var h = alto(x);
      for (var y = h + 3; y < Math.min(LH - 10, h + 120); y++) {
        if (G(x, y) || W.liq(x, y)) continue;
        var su = G(x, y - 1), giu = G(x, y + 1);
        if (B.solido(su) && R() < (y < h + 30 ? 0.09 : 0.03)) {
          var tipo = N.muschio && R() < 0.5 ? MUSCHIO : RADICI, n = 1 + Math.floor(R() * 4);
          for (var k = 0; k < n && !G(x, y + k) && !W.liq(x, y + k); k++) M(x, y + k, tipo);
        } else if (B.solido(giu) && y > h + 14 && R() < 0.018) M(x, y, FUNGOL);
      }
    }
    var nb = Math.round(b.w / 40);
    for (var q = 0; q < nb; q++) {
      var gx = b.x0 + 10 + Math.floor(R() * (b.w - 20)), gy = alto(gx) + 10 + Math.floor(R() * 90), rr = 1 + Math.floor(R() * 2);
      if (!liberoSotto(b, gx - 3, gx + 3)) continue;
      for (var dy = -rr; dy <= rr; dy++) for (var dx = -rr - 1; dx <= rr + 1; dx++) if (G(gx + dx, gy + dy) === PIE && R() < 0.85) M(gx + dx, gy + dy, GHIAIA);
    }
  }

  /* ---- le costruzioni piccole, in superficie ---- */
  function accampamento(R, b) {
    var x0 = trova(b, 0.15 + R() * 0.7, 11, false), x;
    if (x0 == null) return;
    prendi(x0 - 1, x0 + 12);
    var h = alto(x0 + 5);
    spiana(x0, x0 + 11, h, CEN);
    /* la tenda: due pali e il telo a capanna */
    for (var k = 0; k < 4; k++) for (x = x0 + k; x <= x0 + 7 - k; x++) M(x, h - 1 - k, k === 3 || x === x0 + k || x === x0 + 7 - k ? TENDA : 0);
    M(x0 + 3, h - 1, SED);
    M(x0 + 9, h - 1, LUMINO); M(x0 + 10, h - 1, SED);
    if (R() < 0.6) cassa(x0 + 5, h - 1, 1 + (R() < 0.3 ? 1 : 0), b.id);
    luogo("campo" + b.id, x0 + 4, h - 2, "un accampamento");
  }
  function capanna(R, b) {
    var w = 9, x0 = trova(b, 0.15 + R() * 0.7, w + 2, false), x;
    if (x0 == null) return;
    prendi(x0 - 1, x0 + w + 2);
    var h = alto(x0 + 4), m = MURO[b.id] || LEGNO;
    spiana(x0, x0 + w, h, CEN);
    stanza(x0, h - 6, x0 + w, h + 1, m, m === LAM ? LAM : LEGNO);
    porta3(x0, h - 1);
    M(x0 + w - 1, h - 4, VETRO); M(x0 + w - 1, h - 3, VETRO);
    M(x0 + 2, h - 1, LETTO); M(x0 + 3, h - 1, LETTO2);
    M(x0 + 5, h - 1, TAV); M(x0 + 6, h - 1, SED); M(x0 + 4, h - 5, LAMP);
    cassa(x0 + 7, h - 1, 2, b.id);
    tetto(x0 - 1, x0 + w + 1, h - 6, m === LAM ? LAM : TEG);
    luogo("capanna" + b.id, x0 + 4, h - 2, "una capanna");
  }
  function torreRotta(R, b) {
    var w = 6, x0 = trova(b, 0.15 + R() * 0.7, w + 2, false), x, y;
    if (x0 == null) return;
    prendi(x0 - 1, x0 + w + 2);
    var h = alto(x0 + 3), alt = 12 + Math.floor(R() * 6), m = b.id === "denti" ? PIAST : PIE;
    spiana(x0, x0 + w, h, CEN);
    for (x = x0; x < x0 + w; x++) {
      var cima = h - alt + (x === x0 || x === x0 + w - 1 ? Math.floor(R() * 4) : 0);
      for (y = cima; y < h; y++) {
        var bordo = x === x0 || x === x0 + w - 1 || (h - y) % 6 === 0;
        M(x, y, bordo ? m : 0); F(x, y, m);
      }
    }
    for (y = h - alt + 2; y < h; y++) M(x0 + 2, y, SCALA);
    apri3(x0, h - 1);
    M(x0 + 4, h - 7, LUMINO);
    cassa(x0 + 3, h - alt + 1, 2 + (R() < 0.4 ? 1 : 0), b.id);
    for (x = x0; x < x0 + w; x++) setAlto(x, Math.min(alto(x), h - alt));
    luogo("torre" + b.id, x0 + 3, h - alt, "una torre rotta");
  }
  /* ---- sotto terra ---- */
  function scava(x0, y0, w, hh, muro, fondo) {
    stanza(x0, y0, x0 + w, y0 + hh, muro, fondo);
    for (var x = x0; x < x0 + w; x++) for (var y = y0; y < y0 + hh; y++) A.asciuga(x, y);
  }
  function rifugio(R, b) {
    var w = 12, x0 = trova(b, 0.1 + R() * 0.8, w, true);
    if (x0 == null) return;
    var y0 = Math.max(alto(x0) + 18, W.STRATO.fogne.y0 + Math.floor(R() * 40));
    if (y0 + 8 > W.STRATO.miniere.y1) return;
    scava(x0, y0, w, 7, LEGNO, ASSE);
    var yb = y0 + 5;
    M(x0 + 2, yb, LETTO); M(x0 + 3, yb, LETTO2); M(x0 + 6, yb, TAV); M(x0 + 7, yb, SED);
    M(x0 + 5, y0 + 1, LAMP); M(x0 + 9, yb, LUMINO);
    cassa(x0 + 10, yb, 2, b.id);
    /* una scala che sale un poco, verso dove si scaverà */
    for (var y = y0 - 6; y < y0 + 6; y++) { if (y < y0) { M(x0 + 1, y, 0); } M(x0 + 1, y, SCALA); }
  }
  function miniera(R, b) {
    var L = 34, x0 = trova(b, 0.1 + R() * 0.8, L, true), x, y;
    if (x0 == null) return;
    var y0 = W.STRATO.miniere.y0 + 6 + Math.floor(R() * 50);
    if (y0 < alto(x0) + 20) return;
    for (x = x0; x < x0 + L; x++) {
      for (y = y0; y < y0 + 4; y++) { M(x, y, 0); A.asciuga(x, y); F(x, y, PIE); }
      M(x, y0 + 4, PIE);
      M(x, y0 + 3, ROT);
      if ((x - x0) % 6 === 0) { M(x, y0 + 2, PALO); M(x, y0 + 1, PALO); M(x, y0, ASSE); if (x - 1 >= x0) M(x - 1, y0, ASSE); if (x + 1 < x0 + L) M(x + 1, y0, ASSE); }
      if ((x - x0) % 12 === 3) M(x, y0 + 1, LANT);
    }
    cassa(x0 + L - 3, y0 + 2, 2, b.id);
    M(x0 + 8, y0 + 2, LATTA); M(x0 + 20, y0 + 2, LUMINO);
  }
  function cripta(R, b) {
    var n = 3, w = 9, L = n * w + 1, x0 = trova(b, 0.1 + R() * 0.8, L, true), x, y;
    if (x0 == null) return;
    var y0 = W.STRATO.sepolta.y0 + 4 + Math.floor(R() * 40);
    if (y0 + 8 > W.STRATO.sepolta.y1 || y0 < alto(x0) + 30) return;
    for (var k = 0; k < n; k++) scava(x0 + k * w, y0, w + 1, 7, MATT, MATT);
    for (k = 1; k < n; k++) porta3(x0 + k * w, y0 + 5);
    for (x = x0 + 2; x < x0 + w - 1; x += 2) M(x, y0 + 5, OSSA2);
    for (x = x0 + w + 2; x < x0 + 2 * w - 1; x++) M(x, y0 + 5, ROVI);
    M(x0 + w + 1, y0 + 4, 0);
    cassa(x0 + 2 * w + 5, y0 + 5, 3, b.id);
    M(x0 + 2 * w + 3, y0 + 5, LUMINO); M(x0 + 2 * w + 7, y0 + 5, LUMINO); M(x0 + 4, y0 + 1, LAMPADA);
    luogo("cripta" + b.id, x0 + 2 * w + 5, y0 + 5, "una cripta");
  }

  REG["*"] = function (R, b, s, at) {
    if (b.id === "citta" || b.id === "mare") return;
    if (usati.regione !== b.id) inizio(at, b); else A = at;
    var acqua = b.id === "allagata" || b.id === "palude";
    if (!acqua) {
      var scelte = [accampamento, capanna, torreRotta], n = b.w >= 440 ? 2 : 1;
      for (var k = 0; k < n; k++) scelte[Math.floor(R() * scelte.length)](R, b);
    }
    rifugio(R, b);
    if (b.w >= 400) miniera(R, b);
    if (R() < 0.6) cripta(R, b);
    natura(R, b);
    naturaSotto(R, b);
  };

  /* ============================================================
     QUELLO CHE SI MUOVE DA SOLO (P.RG)
     ============================================================ */
  var RG = P.RG = {};
  var vis = { tv: [], lucine: [], rosse: [] };
  var notteK = 0;

  /* le cose accese vicino al coniglio: si cercano una volta per fotogramma */
  RG.passo = function (dt, notte) {
    var C = P.C;
    notteK += ((notte ? 1 : 0) - notteK) * Math.min(1, dt * 0.6);
    vis.tv.length = 0; vis.lucine.length = 0; vis.rosse.length = 0;
    if (!C) return;
    var cx = Math.floor(C.x / TS), cy = Math.floor(C.y / TS), x, y, id;
    for (y = Math.max(0, cy - 30); y < Math.min(LH, cy + 30); y++) {
      for (x = cx - 46; x <= cx + 46; x++) {
        id = W.fg(x, y);
        if (id < TVON || id > LROSSA) { if (id !== LUCI) continue; }
        if (id === TVON) vis.tv.push(x, y);
        else if (id === LUCI) vis.lucine.push(x, y);
        else if (id === LROSSA) vis.rosse.push(x, y);
      }
    }
    var dl = W.LUCE.dinamiche, t = P.tempo || 0, i;
    if (notteK > 0.3) {
      for (i = 0; i < vis.lucine.length; i += 4) dl.push({ x: vis.lucine[i] * TS + 10, y: vis.lucine[i + 1] * TS + 14, v: 0.5 * notteK });
      var rr = W.luoghi.ruota;
      if (rr && Math.abs(u.dxT(cx, rr.x)) < 70) {
        for (i = 0; i < 8; i++) {
          var a = t * 0.06 + i / 8 * 6.283;
          dl.push({ x: rr.x * TS + 10 + Math.cos(a) * rr.r * TS, y: rr.y * TS + 10 + Math.sin(a) * rr.r * TS, v: 0.6 * notteK });
        }
      }
    }
    for (i = 0; i < vis.rosse.length; i += 2) if (Math.sin(t * 3 + vis.rosse[i] * 0.7) > 0.2) dl.push({ x: vis.rosse[i] * TS + 10, y: vis.rosse[i + 1] * TS + 8, v: 0.75 });
  };

  /* ---- dietro i blocchi: la ruota panoramica, che gira piano ---- */
  RG.disegnaDietro = function (c, camX, camY, vw, vh, t) {
    var rr = W.luoghi.ruota;
    if (!rr || !W.pronta(rr.x)) return;
    var X = u.dxPx(camX, rr.x * TS + 10), Y = rr.y * TS + 10 - camY, Rp = rr.r * TS;
    if (X < -Rp - 60 || X > vw + Rp + 60 || Y < -Rp - 60 || Y > vh + Rp + 80) return;
    var a0 = t * 0.06, i, a;
    c.save();
    c.strokeStyle = "#3a1614"; c.lineWidth = 6;
    c.beginPath(); c.arc(X, Y, Rp, 0, 6.283); c.stroke();
    c.lineWidth = 3; c.strokeStyle = "#5a2420";
    c.beginPath(); c.arc(X, Y, Rp - 10, 0, 6.283); c.stroke();
    c.beginPath(); c.arc(X, Y, Rp * 0.3, 0, 6.283); c.stroke();
    c.lineWidth = 2;
    for (i = 0; i < 16; i++) {
      a = a0 + i / 16 * 6.283;
      c.beginPath(); c.moveTo(X + Math.cos(a) * 8, Y + Math.sin(a) * 8); c.lineTo(X + Math.cos(a) * Rp, Y + Math.sin(a) * Rp); c.stroke();
      /* i raggi incrociati */
      var b2 = a + 6.283 / 32;
      c.beginPath(); c.moveTo(X + Math.cos(a) * Rp * 0.3, Y + Math.sin(a) * Rp * 0.3); c.lineTo(X + Math.cos(b2) * (Rp - 10), Y + Math.sin(b2) * (Rp - 10)); c.stroke();
    }
    c.fillStyle = "#2a1210"; c.beginPath(); c.arc(X, Y, 9, 0, 6.283); c.fill();
    /* le cabine: appese, dondolano */
    for (i = 0; i < 12; i++) {
      a = a0 + i / 12 * 6.283;
      var px = X + Math.cos(a) * Rp, py = Y + Math.sin(a) * Rp, sw = Math.sin(t * 1.3 + i) * 0.08;
      c.save(); c.translate(px, py); c.rotate(sw);
      c.strokeStyle = "#1a0e0c"; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, 8); c.stroke();
      c.fillStyle = ["#6a2a2a", "#2a4a5a", "#7a6a3a"][i % 3];
      c.beginPath(); c.moveTo(-12, 8); c.lineTo(12, 8); c.lineTo(10, 12); c.lineTo(-10, 12); c.fill();
      c.fillRect(-10, 12, 20, 14);
      c.fillStyle = "rgba(10,8,8,0.75)"; c.fillRect(-7, 14, 14, 6);
      if (i === 7) { c.fillStyle = "#e8d8c8"; c.beginPath(); c.arc(-2, 17, 2.4, 0, 6.3); c.fill(); }
      c.restore();
    }
    c.restore();
  };

  /* ---- sopra i blocchi, sotto il buio: i televisori, la mucca ---- */
  function occhioTv(c, x, y, r, t) {
    var ap = Math.max(0.1, Math.abs(Math.sin(t * 0.9)));
    c.fillStyle = "#e8e2d2"; c.beginPath(); c.ellipse(x, y, r, r * 0.7 * ap, 0, 0, 6.3); c.fill();
    c.fillStyle = "#1a1a1a"; c.beginPath(); c.arc(x + Math.sin(t * 0.7) * r * 0.3, y, r * 0.4 * ap + 0.3, 0, 6.3); c.fill();
  }
  RG.disegnaMezzo = function (c, camX, camY, vw, vh, t) {
    var i;
    /* tutti insieme, ogni tanto, i televisori mostrano lo stesso occhio */
    var tutti = (t % 23) < 1.6;
    for (i = 0; i < vis.tv.length; i += 2) {
      var tx = vis.tv[i], ty = vis.tv[i + 1];
      var X = u.dxPx(camX, tx * TS), Y = ty * TS - camY;
      if (X < -TS || X > vw || Y < -TS || Y > vh) continue;
      var sx = X + 3, sy = Y + 3.6, sw = 10.5, sh = 12.6;
      var ch = tutti ? 2 : Math.floor(u.ih(tx, ty, 77) * 5 + t / 7) % 5;
      c.save();
      c.beginPath(); c.rect(sx, sy, sw, sh); c.clip();
      if (ch === 0) {
        /* la neve */
        c.fillStyle = "#3a3e44"; c.fillRect(sx, sy, sw, sh);
        for (var k = 0; k < 14; k++) { c.fillStyle = Math.random() < 0.5 ? "#d8dce0" : "#6a6e74"; c.fillRect(sx + Math.random() * sw, sy + Math.random() * sh, 1.5, 1); }
      } else if (ch === 1) {
        /* le barre */
        var BAR = ["#d8d8d0", "#d8c850", "#50c8c8", "#50c850", "#c850c8", "#c84040", "#4040c8"];
        for (k = 0; k < 7; k++) { c.fillStyle = BAR[k]; c.fillRect(sx + k * sw / 7, sy, sw / 7 + 0.5, sh * 0.75); }
        c.fillStyle = "#101014"; c.fillRect(sx, sy + sh * 0.75, sw, sh * 0.25);
      } else if (ch === 2) {
        c.fillStyle = "#1a2a3a"; c.fillRect(sx, sy, sw, sh);
        occhioTv(c, sx + sw / 2, sy + sh / 2, 4.2, t + tx);
      } else if (ch === 3) {
        /* la lampadina della Lucidus, che pulsa */
        c.fillStyle = "#0e1a12"; c.fillRect(sx, sy, sw, sh);
        var p = 0.5 + 0.5 * Math.sin(t * 3 + tx);
        c.fillStyle = "rgba(160,255,170," + (0.4 + p * 0.6) + ")";
        c.beginPath(); c.arc(sx + sw / 2, sy + sh * 0.42, 3.2, 0, 6.3); c.fill();
        c.fillStyle = "#8a8478"; c.fillRect(sx + sw / 2 - 1.5, sy + sh * 0.62, 3, 2.5);
      } else {
        /* il coniglio che guarda, di spalle */
        c.fillStyle = "#c8d0d8"; c.fillRect(sx, sy, sw, sh);
        c.fillStyle = "#141214";
        c.beginPath(); c.ellipse(sx + sw / 2, sy + sh * 0.72, 3.2, 3.6, 0, 0, 6.3); c.fill();
        c.fillRect(sx + sw / 2 - 2, sy + sh * 0.2, 1.4, 5); c.fillRect(sx + sw / 2 + 0.8, sy + sh * 0.2, 1.4, 5);
      }
      c.fillStyle = "rgba(0,0,0,0.22)"; for (var ly = sy + ((t * 20) % 3); ly < sy + sh; ly += 3) c.fillRect(sx, ly, sw, 1);
      c.restore();
    }
    /* la mucca dentro il ghiaccio: finché il ghiaccio c'è */
    var mu = W.luoghi.mucca;
    if (mu && W.pronta(mu.x) && W.fg(mu.x, mu.y0 + 5) === GHI) {
      var MX = u.dxPx(camX, mu.x0 * TS), MY = mu.y0 * TS - camY, MW = mu.w * TS, MH = mu.h * TS;
      if (MX > -MW && MX < vw && MY > -MH && MY < vh) {
        c.save();
        c.globalAlpha = 0.55;
        var bx = MX + MW / 2, by = MY + MH * 0.5;
        c.translate(bx, by); c.rotate(-0.12);
        c.fillStyle = "#2a2622";
        c.beginPath(); c.ellipse(0, 0, 70, 34, 0, 0, 6.3); c.fill();
        c.fillStyle = "#e8e2d4";
        c.beginPath(); c.ellipse(-20, -8, 18, 12, 0.4, 0, 6.3); c.fill();
        c.beginPath(); c.ellipse(28, 10, 14, 9, -0.3, 0, 6.3); c.fill();
        c.fillStyle = "#2a2622";
        c.beginPath(); c.ellipse(82, -18, 22, 16, 0.3, 0, 6.3); c.fill();
        c.fillRect(-52, 22, 9, 40); c.fillRect(-30, 24, 9, 38); c.fillRect(28, 24, 9, 38); c.fillRect(50, 20, 9, 40);
        c.fillStyle = "#e8e2d4"; c.fillRect(70, -36, 4, 10); c.fillRect(88, -38, 4, 10);
        c.fillStyle = "#c8b0a0"; c.beginPath(); c.ellipse(98, -12, 8, 6, 0.3, 0, 6.3); c.fill();
        c.fillStyle = "#f0f0f0"; c.beginPath(); c.arc(84, -22, 3.5, 0, 6.3); c.fill();
        c.fillStyle = "#101010"; c.beginPath(); c.arc(84.5, -22, 1.6, 0, 6.3); c.fill();
        c.restore();
      }
    }
  };

  /* ---- sopra il buio: quello che fa luce davvero ---- */
  RG.disegnaSopra = function (c, camX, camY, vw, vh, t) {
    var i, X, Y;
    c.save();
    c.globalCompositeOperation = "lighter";
    if (notteK > 0.05) {
      var LC = ["255,214,120", "255,110,90", "120,190,255", "150,255,130"];
      for (i = 0; i < vis.lucine.length; i += 2) {
        X = u.dxPx(camX, vis.lucine[i] * TS); Y = vis.lucine[i + 1] * TS - camY;
        if (X < -TS || X > vw + TS || Y < -TS || Y > vh + TS) continue;
        for (var k = 0; k < 4; k++) {
          var fl = 0.6 + 0.4 * Math.sin(t * 4 + vis.lucine[i] * 1.7 + k * 2.1);
          var bx = X + 2.5 + k * 5, by = Y + 4 + Math.sin((k + 0.5) / 4 * Math.PI) * 3 + 2.5;
          c.fillStyle = "rgba(" + LC[(k + vis.lucine[i]) % 4] + "," + (0.55 * fl * notteK) + ")";
          c.beginPath(); c.arc(bx, by, 3.4, 0, 6.3); c.fill();
        }
      }
      var rr = W.luoghi.ruota;
      if (rr && W.pronta(rr.x)) {
        var RX = u.dxPx(camX, rr.x * TS + 10), RY = rr.y * TS + 10 - camY, Rp = rr.r * TS;
        if (RX > -Rp - 40 && RX < vw + Rp + 40 && RY > -Rp - 40 && RY < vh + Rp + 40) {
          for (i = 0; i < 48; i++) {
            var a = t * 0.06 + i / 48 * 6.283, on = (Math.floor(t * 3) + i) % 3 !== 0;
            c.fillStyle = "rgba(" + (i % 2 ? "255,220,140" : "255,120,120") + "," + ((on ? 0.7 : 0.2) * notteK) + ")";
            c.beginPath(); c.arc(RX + Math.cos(a) * Rp, RY + Math.sin(a) * Rp, 2.6, 0, 6.3); c.fill();
          }
        }
      }
    }
    for (i = 0; i < vis.rosse.length; i += 2) {
      if (Math.sin(t * 3 + vis.rosse[i] * 0.7) <= 0.2) continue;
      X = u.dxPx(camX, vis.rosse[i] * TS + 10); Y = vis.rosse[i + 1] * TS + 8 - camY;
      var g = c.createRadialGradient(X, Y, 1, X, Y, 22);
      g.addColorStop(0, "rgba(255,80,60,0.7)"); g.addColorStop(1, "rgba(255,40,20,0)");
      c.fillStyle = g; c.fillRect(X - 22, Y - 22, 44, 44);
    }
    for (i = 0; i < vis.tv.length; i += 2) {
      X = u.dxPx(camX, vis.tv[i] * TS + 8); Y = vis.tv[i + 1] * TS + 10 - camY;
      if (X < -30 || X > vw + 30 || Y < -30 || Y > vh + 30) continue;
      c.fillStyle = "rgba(120,170,255,0.06)";
      c.beginPath(); c.arc(X, Y, 16, 0, 6.3); c.fill();
    }
    c.restore();
  };

  /* ---- quello che si usa ---- */
  RG.etichetta = function (usa) {
    if (usa === "radio") return "E · Radio KaOsS";
    if (usa === "campana") return "E · suona la campana";
    if (usa === "lavoro") return "E · il tavolo da lavoro";
    if (usa === "fornace") return "E · la fornace";
    return "";
  };
  RG.usa = function (usa, q) {
    if (usa === "lavoro" || usa === "fornace") { if (P.G && P.G.apriBanco) P.G.apriBanco(usa, q.tx, q.ty); return true; }
    if (usa === "radio") {
      var MU = root.MUSEO;
      if (MU && MU.RADIO_UI && MU.RADIO_UI.apri) MU.RADIO_UI.apri();
      P.snd("compra", 0.6);
      return true;
    }
    if (usa === "campana") {
      P.snd("campana", 1);
      if (P.FX && P.FX.parla) P.FX.parla({ x: q.tx * TS + 10, y: q.ty * TS + 20, h: 20 }, "«dong.»", 2.5);
      /* la campana sveglia gli annegati: tornano giù */
      var BE = P.BE;
      if (BE && BE.tutti) BE.tutti.forEach(function (e) {
        if (e.specie === "annegato" && Math.abs(u.dxPx(e.x, q.tx * TS)) < 900) { e.vita = 0; e.morto = true; if (P.FX) P.FX.fumo(e.x, e.y - 30, 6); }
      });
      return true;
    }
    return false;
  };
})(window);
