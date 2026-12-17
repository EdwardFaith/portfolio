/* ============================================================
   IL PIANETA — LUCIDUS CITY (citta.js)
   Il cuore del pianeta. Una gola di palazzi da ovest a est:

     le baracche · il quartiere dei sarti · la stazione centrale ·
     il mercato dei neon · i vicoli · la zona del marmo · il porto

   e sopra, i tetti: botole, comignoli, antenne, assi da un tetto
   all'altro. Ogni palazzo ha le case dentro, piano per piano: il
   letto, l'armadio, il tavolo, la lampada, i quadri, la carta da
   parati. A pianterreno, nei quartieri che lavorano, le botteghe.
   I palazzi alti hanno l'ascensore (E alla porta d'ottone).

   I dieci luoghi della città: il teatro, l'ospedale, la scuola,
   l'orfanotrofio, il cinema, la biblioteca, i bagni pubblici,
   l'obitorio, il museo, la torre dell'occhio. Ognuno ha la sua
   insegna (una figura al neon: qui nessuno legge) e il suo dentro.

   Le strade: lanterne che accende il lampionaio, panchine, bancarelle
   coi tendoni a strisce, pozzanghere che rifanno le insegne, panni
   stesi fra un palazzo e l'altro. Al porto, i pontili sull'acqua nera.

   Tutto quello che serve alla gente (gente.js) resta scritto in
   W.citta: le case, le botteghe, i luoghi, i posti in strada, le
   scale e gli ascensori per andare da un piano all'altro.
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, B = P.B, W = P.W, TS = P.TS, LW = P.LW;

  /* i blocchi che servono qui */
  var MARMO = 7, MLAV = 8, MATT = 9, LAM = 10, GRATA = 11, LEGNO = 12, ASSE = 13, VETRO = 14,
    PIAST = 20, CEM = 21, LUMINO = 24, PORTA = 28, SCALA = 35, PALO = 37, MAIOL = 44,
    NEON = 48, PANCA = 49, OROL = 50, CAVI = 56;
  var LETTO = 60, LETTO2 = 61, ARM = 62, ARM2 = 63, TAV = 64, SED = 65, LAMP = 66, QUA = 67,
    TEN = 68, LIB = 69, FORN = 70, VASCA = 71, SIP = 75, POL = 76, SCH = 77, LTN = 78,
    LAS = 79, BANCO = 80, LAV = 81, BUSTO = 82, PIED = 83, TENDONE = 84, BCN = 85, ASC = 86,
    CUC = 87, PANNI = 88, ANT = 89, COMI = 90, BARCA = 91, PRUA = 92, BITTA = 93, LANT = 94;

  var QUARTIERI = [
    { id: "baracche", nome: "le baracche", in: "alle baracche", da: 0, a: 0.08 },
    { id: "sarti", nome: "il quartiere dei sarti", in: "nel quartiere dei sarti", da: 0.08, a: 0.2 },
    { id: "stazione", nome: "la stazione centrale", in: "vicino alla stazione centrale", da: 0.2, a: 0.33 },
    { id: "mercato", nome: "il mercato dei neon", in: "al mercato dei neon", da: 0.33, a: 0.47 },
    { id: "vicoli", nome: "i vicoli", in: "nei vicoli", da: 0.47, a: 0.6 },
    { id: "marmo", nome: "la zona del marmo", in: "nella zona del marmo", da: 0.6, a: 0.87 },
    { id: "porto", nome: "il porto", in: "al porto", da: 0.87, a: 1 }
  ];

  /* le botteghe: chi ci lavora, e la figura dell'insegna */
  var BOTTEGHE = {
    sarto: { nome: "la sarta", bottega: "la sartoria", fig: "forbici" },
    barbiere: { nome: "il barbiere", bottega: "il barbiere", fig: "pettine" },
    orologiaio: { nome: "l'orologiaio", bottega: "l'orologiaio", fig: "chiave" },
    fornaio: { nome: "il fornaio", bottega: "il forno", fig: "pane" },
    osteria: { nome: "l'oste", bottega: "l'osteria", fig: "tazza" },
    lattaio: { nome: "la lattaia", bottega: "la latteria", fig: "bottiglia" },
    fioraia: { nome: "la fioraia", bottega: "i fiori", fig: "fiore" },
    radio: { nome: "il radiotecnico", bottega: "le radio", fig: "nota" },
    pescivendolo: { nome: "il pescivendolo", bottega: "il pesce", fig: "pesce" }
  };

  /* ============================================================
     LE ALTRE TRE CITTÀ: lo stesso modo di costruire, un'altra
     impostazione. I quartieri sono gli stessi mestieri (le baracche,
     le botteghe, la stazione, il mercato, i vicoli, i palazzi ricchi,
     il porto) ma in un altro ordine, con un altro nome e un altro
     materiale: carta a Biblos, pixel a Nuova Partita, intonaco e
     finestre sempre accese a Veglia.
     ============================================================ */
  var TEMI = {
    biblos: {
      quartieri: [
        { id: "marmo", nome: "il quartiere delle copertine", in: "fra le copertine", a: 0.22 },
        { id: "sarti", nome: "il quartiere dei rilegatori", in: "dai rilegatori", a: 0.36 },
        { id: "stazione", nome: "la stazione dell'indice", in: "vicino alla stazione dell'indice", a: 0.5 },
        { id: "mercato", nome: "il mercato delle parole", in: "al mercato delle parole", a: 0.64 },
        { id: "vicoli", nome: "le note a piè di pagina", in: "nelle note a piè di pagina", a: 0.78 },
        { id: "baracche", nome: "le pagine strappate", in: "fra le pagine strappate", a: 0.88 },
        { id: "porto", nome: "il porto d'inchiostro", in: "al porto d'inchiostro", a: 1 }
      ],
      sost: { 9: 168, 8: 171, 7: 171, 10: 170, 12: 170, 20: 169, 72: 169, 73: 169, 74: 169 }
    },
    partita: {
      quartieri: [
        { id: "baracche", nome: "il livello uno", in: "al livello uno", a: 0.1 },
        { id: "mercato", nome: "il negozio degli oggetti", in: "al negozio degli oggetti", a: 0.26 },
        { id: "stazione", nome: "il punto di salvataggio", in: "vicino al punto di salvataggio", a: 0.4 },
        { id: "vicoli", nome: "i livelli segreti", in: "nei livelli segreti", a: 0.56 },
        { id: "sarti", nome: "il quartiere dei personaggi", in: "fra i personaggi", a: 0.68 },
        { id: "marmo", nome: "il castello finale", in: "al castello finale", a: 0.9 },
        { id: "porto", nome: "il bordo della mappa", in: "al bordo della mappa", a: 1 }
      ],
      sost: { 9: 172, 8: 173, 7: 173, 10: 173, 12: 172, 20: 174, 72: 174, 73: 174, 74: 174 }
    },
    veglia: {
      quartieri: [
        { id: "sarti", nome: "il quartiere dei lumai", in: "dai lumai", a: 0.14 },
        { id: "vicoli", nome: "i vicoli senza ombra", in: "nei vicoli senza ombra", a: 0.28 },
        { id: "stazione", nome: "la stazione illuminata", in: "vicino alla stazione illuminata", a: 0.42 },
        { id: "baracche", nome: "le case basse", in: "fra le case basse", a: 0.5 },
        { id: "mercato", nome: "il mercato delle candele", in: "al mercato delle candele", a: 0.64 },
        { id: "marmo", nome: "il quartiere del faro", in: "vicino al faro", a: 0.9 },
        { id: "porto", nome: "il porto acceso", in: "al porto acceso", a: 1 }
      ],
      sost: { 9: 176, 8: 176, 7: 176, 14: 177 }
    }
  };
  /* i quartieri di una città, con le frazioni da/a */
  function quartieriDi(id) {
    var t = TEMI[id];
    if (!t) return QUARTIERI;
    var da = 0;
    return t.quartieri.map(function (q) { var o = { id: q.id, nome: q.nome, in: q.in, da: da, a: q.a }; da = q.a; return o; });
  }
  /* dove sta la fermata della metro: in mezzo al quartiere della stazione (terra.js) */
  W.stazioneK = function (id) {
    var Q = quartieriDi(id);
    for (var i = 0; i < Q.length; i++) if (Q[i].id === "stazione") return Q[i].da + (Q[i].a - Q[i].da) * 0.45;
    return 0.26;
  };
  /* la città di una colonna, o la più vicina (entro `raggio` blocchi) */
  W.cittaDi = function (tx, raggio) {
    var best = null, bd = raggio == null ? 0 : raggio;
    for (var k in W.citte) {
      var c = W.citte[k];
      if (!c || !c.pronta) continue;
      var x = u.giraT(tx);
      if (x >= c.x0 && x < c.x1) return c;
      var d = Math.min(Math.abs(u.dxT(x, c.x0)), Math.abs(u.dxT(x, c.x1)));
      if (d <= bd) { bd = d; best = c; }
    }
    return best;
  };

  var T = null, R = null, C = null, SOST = null;
  function metti(x, y, id) { T.metti(x, y, SOST && SOST[id] ? SOST[id] : id); }
  function fondo(x, y, id) { T.fondo(x, y, SOST && SOST[id] ? SOST[id] : id); }
  function g(x, y) { return T.g(x, y); }
  function libero(x, y) { return !g(x, y); }
  function caso(a, b) { return a + Math.floor(R() * (b - a + 1)); }
  function scegli(L) { return L[Math.floor(R() * L.length)]; }

  /* ============================================================
     IL GUSCIO: muri, tetto, pavimento, le porte a terra
     ============================================================ */
  function guscio(x0, w, alt, h, muro, muroFondo, tetto) {
    var top = h - alt - 1, i, y;
    for (i = 0; i < w; i++) {
      var xx = x0 + i;
      /* sopra il tetto, l'aria (la cenere di superficie se ne va) */
      for (y = top - 6; y < top; y++) if (g(xx, y) && g(xx, y) !== ANT) metti(xx, y, 0);
      for (y = top; y < h; y++) { metti(xx, y, 0); fondo(xx, y, muroFondo); }
      metti(xx, h, MLAV);
    }
    for (y = top; y < h; y++) { metti(x0, y, muro); metti(x0 + w - 1, y, muro); }
    for (i = -1; i <= w; i++) metti(x0 + i, top, tetto);
    for (y = h - 3; y < h; y++) { metti(x0, y, PORTA); metti(x0 + w - 1, y, PORTA); }
    return top;
  }
  function nuovoPal(o) {
    var pal = { i: C.pal.length, x0: o.x0, w: o.w, h: o.h, top: o.top, piani: [], xs: o.xs, xe: o.xe == null ? -1 : o.xe, q: o.q, luogo: o.luogo || null };
    C.pal.push(pal);
    return pal;
  }
  /* la scala a pioli da terra al tetto (la botola) */
  function scala(xs, top, h) { for (var y = top; y < h; y++) metti(xs, y, SCALA); }
  /* l'ascensore: due pezzi di porta d'ottone per piano, il pozzo dietro */
  function ascensore(pal, xe) {
    for (var y = pal.top + 1; y < pal.h; y++) fondo(xe, y, LAM);
    var righe = pal.piani.slice();
    righe.forEach(function (fy) { metti(xe, fy - 1, ASC); metti(xe, fy - 2, ASC); });
    C.ascensori.push({ x: xe, righe: righe, pal: pal.i });
  }
  /* il tetto: comignoli, antenne, e i panni stesi fra le antenne */
  function sulTetto(pal, povero) {
    var top = pal.top;
    for (var x = pal.x0 + 1; x < pal.x0 + pal.w - 1; x++) {
      if (x === pal.xs) continue;
      var r = R();
      if (r < 0.1) { metti(x, top - 1, COMI); if (R() < 0.5) metti(x, top - 2, COMI); }
      else if (r < 0.17 && !povero) { metti(x, top - 1, ANT); metti(x, top - 2, ANT); }
    }
  }

  /* ============================================================
     LE CASE: si arredano piano per piano
     ============================================================ */
  function tappezzeria(ricca, povera) {
    if (povera) return scegli([LEGNO, MATT, LEGNO]);
    if (ricca) return scegli([73, 73, 74, 72]);
    return scegli([72, 74, 73, 9]);
  }
  /* una casa: da ax0 ad ax1 (dentro i muri), i piedi sulla riga fy */
  function casa(pal, piano, ax0, ax1, fy, o) {
    o = o || {};
    var tap = tappezzeria(o.ricca, o.povera), x, y;
    for (x = ax0; x <= ax1; x++) for (y = fy - 4; y < fy; y++) fondo(x, y, tap);
    var occupato = {};
    occupato[pal.xs] = 1; occupato[pal.xe] = 1;
    if (o.muroX != null) occupato[o.muroX] = 1;
    function liberi(n, daDestra) {
      var cols = [];
      for (x = ax0; x <= ax1; x++) cols.push(x);
      if (daDestra) cols.reverse();
      for (var k = 0; k < cols.length; k++) {
        var ok = true;
        for (var j = 0; j < n; j++) {
          var xx = daDestra ? cols[k] - j : cols[k] + j;
          if (xx < ax0 || xx > ax1 || occupato[xx]) { ok = false; break; }
        }
        if (ok) { var x0 = daDestra ? cols[k] - n + 1 : cols[k]; for (j = 0; j < n; j++) occupato[x0 + j] = 1; return x0; }
      }
      return null;
    }
    var lato = R() < 0.5;
    var a = {
      i: C.case.length, pal: pal.i, piano: piano, x0: ax0, x1: ax1, y: fy,
      q: pal.q, ricca: !!o.ricca, povera: !!o.povera, finestre: [], abitanti: [],
      letto: null, letti: [], tavolo: null, sedie: [], lampada: null
    };
    /* il letto (e nelle case grandi, un secondo letto) */
    var xl = liberi(2, lato);
    if (xl != null) { metti(xl, fy - 1, LETTO); metti(xl + 1, fy - 1, LETTO2); a.letti.push(xl); if (R() < 0.7) metti(xl + (lato ? 1 : 0), fy - 3, QUA); }
    if (ax1 - ax0 > 8) { var xl2 = liberi(2, lato); if (xl2 != null) { metti(xl2, fy - 1, LETTO); metti(xl2 + 1, fy - 1, LETTO2); a.letti.push(xl2); } }
    a.letto = a.letti[0] != null ? a.letti[0] : ax0;
    /* l'armadio */
    var xa = liberi(1, !lato);
    if (xa != null) { metti(xa, fy - 1, ARM); metti(xa, fy - 2, ARM2); a.armadio = xa; }
    /* a pianterreno, a volte, una botola nel pavimento (senza toccare
       il caso: le case restano quelle di prima) */
    if (piano === 0 && (a.i * 2654435761 >>> 0) % 5 < 3) {
      for (var xbo = ax0 + 1; xbo < ax1; xbo++) {
        if (xbo === pal.xs || xbo === pal.xe || g(xbo, fy - 1) !== 0) continue;
        metti(xbo, fy, 113); a.botola = xbo; break;
      }
    }
    /* il tavolo con le sedie */
    var xt = liberi(3, !lato);
    if (xt != null) {
      metti(xt, fy - 1, SED); metti(xt + 1, fy - 1, TAV); metti(xt + 2, fy - 1, SED);
      a.tavolo = xt + 1; a.sedie = [xt, xt + 2];
      if (R() < 0.5) metti(xt + 1, fy - 3, QUA);
    } else a.tavolo = ax0 + ((ax1 - ax0) >> 1);
    /* la cucina, i libri, la vasca */
    var xf = liberi(1, lato);
    if (xf != null) metti(xf, fy - 1, o.ricca && R() < 0.5 ? LIB : FORN);
    if (o.ricca) { var xv = liberi(2, !lato); if (xv != null) metti(xv, fy - 1, VASCA); var xb = liberi(1, lato); if (xb != null) { metti(xb, fy - 1, LIB); metti(xb, fy - 2, LIB); } }
    /* la lampada: si accende solo se c'è qualcuno sveglio (gente.js) */
    var xm = ax0 + ((ax1 - ax0) >> 1);
    if (xm === pal.xs) xm++;
    if (g(xm, fy - 4) === 0) metti(xm, fy - 4, LAMP);
    a.lampada = { x: xm, y: fy - 4 };
    /* le finestre sui muri di fuori, con la tenda */
    [pal.x0, pal.x0 + pal.w - 1].forEach(function (xw) {
      if (g(xw, fy - 3) === VETRO) {
        a.finestre.push({ x: xw, y: fy - 3 });
        var xin = xw === pal.x0 ? xw + 1 : xw - 1;
        if (xin >= ax0 && xin <= ax1 && !g(xin, fy - 3) && !g(xin, fy - 2) && xin !== pal.xs && R() < 0.75) { metti(xin, fy - 3, 68); metti(xin, fy - 2, 68); }
      }
    });
    /* una cassa, ogni tanto */
    if (R() < 0.16) { var xc = liberi(1, lato); if (xc != null) T.cassa(xc, fy - 1, o.ricca ? 3 : 2, "citta"); }
    C.case.push(a);
    return a;
  }

  /* ---- la bottega a pianterreno ---- */
  function bottega(pal, tipo, fy) {
    var bt = BOTTEGHE[tipo], x0 = pal.x0 + 1, x1 = pal.x0 + pal.w - 2, x, y;
    for (x = x0; x <= x1; x++) for (y = fy - 4; y < fy; y++) fondo(x, y, tipo === "fornaio" || tipo === "osteria" ? MATT : PIAST);
    var xb = pal.xs > pal.x0 + (pal.w >> 1) ? x0 + 1 : x1 - 3;
    for (x = xb; x < xb + 3; x++) if (x !== pal.xs && x !== pal.xe) metti(x, fy - 1, BCN);
    var altroLato = xb < pal.x0 + (pal.w >> 1);
    var dentro = [];
    for (x = x0; x <= x1; x++) if (!g(x, fy - 1) && x !== pal.xs && x !== pal.xe) dentro.push(x);
    if (altroLato) dentro.reverse();
    var arredo = tipo === "sarto" ? [CUC, CUC, ARM] : tipo === "osteria" ? [SED, TAV, SED, SED, TAV] : tipo === "fornaio" ? [FORN, FORN, LIB] :
      tipo === "radio" ? [LIB, TAV, LIB] : tipo === "barbiere" ? [SED, SED, LIB] : [LIB, LIB, TAV];
    for (var k = 0; k < arredo.length && k < dentro.length - 1; k++) {
      var xx = dentro[dentro.length - 1 - k];
      if (xx === pal.xs) continue;
      metti(xx, fy - 1, arredo[k]);
      if (arredo[k] === LIB) metti(xx, fy - 2, LIB);
      if (arredo[k] === ARM) metti(xx, fy - 2, ARM2);
    }
    metti(pal.x0 + (pal.w >> 1), fy - 4, LAMP);
    /* l'insegna: fuori, su tutti e due i muri, sopra le porte */
    var id = B.insegna(bt.fig);
    T.insegna(pal.x0 - 1, fy - 4, R, id);
    T.insegna(pal.x0 + pal.w, fy - 4, R, id);
    var n = { i: C.negozi.length, tipo: tipo, nome: bt.bottega, mestiere: bt.nome, pal: pal.i, x0: x0, x1: x1, y: fy, banco: xb + 1, dietro: altroLato ? xb + 1 : xb + 1, lampada: { x: pal.x0 + (pal.w >> 1), y: fy - 4 } };
    C.negozi.push(n);
    return n;
  }

  /* ---- IL PALAZZO -------------------------------------------- */
  function palazzo(o) {
    var x0 = o.x0, w = o.w, piani = o.piani, h = o.h;
    var top = guscio(x0, w, piani * 5, h, o.muro, o.muroFondo || o.muro, o.tetto || MLAV);
    var xe = o.ascensore && w >= 9 ? x0 + w - 2 : -1;
    var xs = x0 + 2 + Math.floor(R() * Math.max(1, w - (xe >= 0 ? 5 : 4)));
    var pal = nuovoPal({ x0: x0, w: w, h: h, top: top, xs: xs, xe: xe, q: o.q });
    var p, i, y;
    for (p = 0; p < piani; p++) pal.piani.push(h - p * 5);
    for (p = 1; p < piani; p++) for (i = 1; i < w - 1; i++) metti(x0 + i, h - p * 5, ASSE);
    /* le finestre: due blocchi di vetro, sui muri, dal primo piano */
    for (p = 1; p < piani; p++) { y = h - p * 5 - 3; metti(x0, y, VETRO); metti(x0, y + 1, VETRO); metti(x0 + w - 1, y, VETRO); metti(x0 + w - 1, y + 1, VETRO); }
    /* nei palazzi ricchi le finestre sono anche a pianterreno, alte */
    scala(xs, top, h);
    if (xe >= 0) ascensore(pal, xe);
    for (p = 0; p < piani; p++) {
      var fy = h - p * 5;
      if (p === 0 && o.bottega) { bottega(pal, o.bottega, fy); continue; }
      if (p === 0 && o.vuotoTerra) continue;
      var due = o.dueCase && w >= 15;
      if (due) {
        var xm = x0 + (w >> 1);
        if (xm === xs) xm++;
        metti(xm, fy - 4, MLAV);
        for (y = fy - 3; y < fy; y++) metti(xm, y, PORTA);
        casa(pal, p, x0 + 1, xm - 1, fy, { ricca: o.ricca, povera: o.povera, muroX: xm });
        casa(pal, p, xm + 1, x0 + w - 2, fy, { ricca: o.ricca, povera: o.povera, muroX: xm });
      } else casa(pal, p, x0 + 1, x0 + w - 2, fy, { ricca: o.ricca, povera: o.povera });
    }
    sulTetto(pal, o.povera);
    return pal;
  }

  /* ============================================================
     I DIECI LUOGHI
     ============================================================ */
  function luogo(id, nome, pal, fig, o) {
    var L = { id: id, nome: nome, pal: pal.i, x0: pal.x0 + 1, x1: pal.x0 + pal.w - 2, y: pal.h, lavoro: [], posti: [], apre: o.apre, chiude: o.chiude };
    pal.luogo = id;
    C.luoghi[id] = L;
    W.luoghi[C.b.id === "citta" ? id : id + ":" + C.b.id] = { x: pal.x0 + (pal.w >> 1), y: pal.h - 1, nome: nome };
    var ins = B.insegna(fig);
    T.insegna(pal.x0 - 1, pal.h - 4, R, ins); T.insegna(pal.x0 + pal.w, pal.h - 4, R, ins);
    if (pal.top < pal.h - 9) { T.insegna(pal.x0 - 1, pal.top + 3, R, ins); T.insegna(pal.x0 + pal.w, pal.top + 3, R, ins); }
    return L;
  }
  function edificio(x0, w, piani, h, muro, muroFondo, q, ascensoreSi) {
    var top = guscio(x0, w, piani * 5, h, muro, muroFondo, MLAV);
    var xe = ascensoreSi ? x0 + w - 2 : -1;
    var xs = x0 + 2;
    var pal = nuovoPal({ x0: x0, w: w, h: h, top: top, xs: xs, xe: xe, q: q });
    for (var p = 0; p < piani; p++) pal.piani.push(h - p * 5);
    for (p = 1; p < piani; p++) for (var i = 1; i < w - 1; i++) metti(x0 + i, h - p * 5, ASSE);
    for (p = 1; p < piani; p++) { var y = h - p * 5 - 3; metti(x0, y, VETRO); metti(x0, y + 1, VETRO); metti(x0 + w - 1, y, VETRO); metti(x0 + w - 1, y + 1, VETRO); }
    scala(xs, top, h);
    if (xe >= 0) ascensore(pal, xe);
    return pal;
  }
  function riga(x0, x1, y, id, salta) { for (var x = x0; x <= x1; x++) if (!(salta && salta(x)) && !g(x, y)) metti(x, y, id); }

  /* il teatro: una sala alta, la galleria in fondo, il palco col sipario */
  function teatro(x0, h) {
    var w = 32, alt = 11;
    var top = guscio(x0, w, alt, h, MLAV, 73, MLAV);
    var pal = nuovoPal({ x0: x0, w: w, h: h, top: top, xs: x0 + 2, xe: -1, q: "marmo" });
    var gal = h - 6;
    pal.piani = [h, gal];
    var L = luogo("teatro", "il teatro", pal, "maschera", { apre: 0.62, chiude: 0.98 });
    /* il palco: due righe di marmo, il sipario ai lati e in alto */
    var p0 = x0 + w - 11, p1 = x0 + w - 2;
    for (var x = p0; x <= p1; x++) metti(x, h - 1, MLAV);
    for (var y = top + 1; y < h - 2; y++) { metti(p0, y, SIP); metti(p0 + 1, y, SIP); metti(p1, y, SIP); }
    riga(p0 + 2, p1 - 1, top + 1, SIP);
    metti(p0 + 5, top + 2, LAMP);
    /* la platea: le poltroncine, e la galleria sopra la porta */
    for (x = x0 + 4; x < p0 - 1; x++) if (x % 2 === 0) { metti(x, h - 1, POL); L.posti.push({ x: x, y: h, posa: "seduto" }); }
    for (x = x0 + 1; x < x0 + 12; x++) metti(x, gal, ASSE);
    for (x = x0 + 4; x < x0 + 12; x += 2) { metti(x, gal - 1, POL); L.posti.push({ x: x, y: gal, posa: "seduto" }); }
    scala(x0 + 2, top, h);
    L.lavoro.push({ x: p0 + 4, y: h - 1, posa: "recita" }, { x: p0 + 7, y: h - 1, posa: "recita" }, { x: x0 + 3, y: h, posa: "in piedi" });
    for (x = x0 + 3; x < x0 + w - 3; x += 6) metti(x, top + 1, LAMP);
    sulTetto(pal, false);
    return w;
  }
  /* il cinema: la sala buia, lo schermo, la cabina del proiezionista */
  function cinema(x0, h) {
    var w = 22, alt = 9;
    var top = guscio(x0, w, alt, h, MATT, 73, MLAV);
    var pal = nuovoPal({ x0: x0, w: w, h: h, top: top, xs: x0 + 2, xe: -1, q: "stazione" });
    var cab = h - 6;
    pal.piani = [h, cab];
    var L = luogo("cinema", "il cinema", pal, "pellicola", { apre: 0.66, chiude: 0.995 });
    for (var y = top + 2; y < h - 2; y++) for (var x = x0 + w - 7; x < x0 + w - 2; x++) metti(x, y, SCH);
    for (x = x0 + 5; x < x0 + w - 8; x++) if (x % 2) { metti(x, h - 1, POL); L.posti.push({ x: x, y: h, posa: "seduto" }); }
    for (x = x0 + 1; x < x0 + 6; x++) metti(x, cab, ASSE);
    scala(x0 + 2, top, h);
    metti(x0 + 4, cab - 1, TAV);
    L.lavoro.push({ x: x0 + 4, y: cab, posa: "in piedi" }, { x: x0 + 3, y: h, posa: "in piedi" });
    sulTetto(pal, false);
    return w;
  }
  /* la scuola: due aule una sopra l'altra, i banchi, la lavagna */
  function scuola(x0, h) {
    var w = 22, pal = edificio(x0, w, 2, h, MATT, 74, "sarti", false);
    var L = luogo("scuola", "la scuola", pal, "campanella", { apre: 0.33, chiude: 0.58 });
    pal.piani.forEach(function (fy) {
      metti(x0 + w - 3, fy - 3, LAV); metti(x0 + w - 4, fy - 3, LAV);
      for (var x = x0 + 4; x < x0 + w - 6; x += 2) { metti(x, fy - 1, BANCO); L.posti.push({ x: x, y: fy, posa: "seduto" }); }
      metti(x0 + 10, fy - 4, LAMP);
      L.lavoro.push({ x: x0 + w - 5, y: fy, posa: "in piedi" });
    });
    sulTetto(pal, false);
    return w;
  }
  /* l'orfanotrofio: il refettorio sotto, due dormitori sopra */
  function orfanotrofio(x0, h) {
    var w = 20, pal = edificio(x0, w, 3, h, MATT, 9, "baracche", false);
    var L = luogo("orfanotrofio", "l'orfanotrofio", pal, "culla", { apre: 0, chiude: 1 });
    var fy = pal.piani[0];
    for (var x = x0 + 4; x < x0 + w - 3; x++) metti(x, fy - 1, x % 3 === 0 ? SED : TAV);
    metti(x0 + w - 3, fy - 1, FORN);
    L.lavoro.push({ x: x0 + w - 4, y: fy, posa: "in piedi" });
    L.letti = [];
    for (var p = 1; p < 3; p++) {
      fy = pal.piani[p];
      for (x = x0 + 4; x < x0 + w - 2; x += 2) { metti(x, fy - 1, LTN); L.letti.push({ x: x, y: fy }); }
      metti(x0 + 10, fy - 4, LAMP);
    }
    L.posti.push({ x: x0 + 6, y: pal.piani[0], posa: "seduto" }, { x: x0 + 9, y: pal.piani[0], posa: "seduto" }, { x: x0 + 12, y: pal.piani[0], posa: "seduto" });
    sulTetto(pal, true);
    return w;
  }
  /* la biblioteca: tre piani di scaffali, i tavoli coi lumi */
  function biblioteca(x0, h) {
    var w = 18, pal = edificio(x0, w, 3, h, MLAV, 74, "marmo", false);
    var L = luogo("biblioteca", "la biblioteca", pal, "libro", { apre: 0.35, chiude: 0.75 });
    pal.piani.forEach(function (fy, p) {
      for (var x = x0 + 4; x < x0 + w - 2; x++) {
        if (x >= x0 + 7 && x <= x0 + 11) continue;
        metti(x, fy - 1, LIB); metti(x, fy - 2, LIB); metti(x, fy - 3, LIB);
      }
      metti(x0 + 8, fy - 1, SED); metti(x0 + 9, fy - 1, TAV); metti(x0 + 10, fy - 1, SED);
      metti(x0 + 9, fy - 4, LAMP);
      L.posti.push({ x: x0 + 8, y: fy, posa: "seduto" }, { x: x0 + 10, y: fy, posa: "seduto" });
      if (p === 0) L.lavoro.push({ x: x0 + 9, y: fy, posa: "in piedi" });
    });
    sulTetto(pal, false);
    return w;
  }
  /* l'ospedale: le piastrelle verdi, i lettini in fila, il neon */
  function ospedale(x0, h) {
    var w = 26, pal = edificio(x0, w, 3, h, MLAV, PIAST, "marmo", true);
    var L = luogo("ospedale", "l'ospedale", pal, "croce", { apre: 0, chiude: 1 });
    pal.piani.forEach(function (fy, p) {
      for (var x = x0 + 4; x < x0 + w - 3; x += 3) { metti(x, fy - 1, LTN); if (p > 0) L.posti.push({ x: x, y: fy, posa: "sdraiato" }); }
      metti(x0 + 8, fy - 4, NEON); metti(x0 + 17, fy - 4, NEON);
      L.lavoro.push({ x: x0 + 6 + p * 5, y: fy, posa: "in piedi" });
    });
    sulTetto(pal, false);
    return w;
  }
  /* il museo: i busti sui piedistalli, i quadri, il silenzio */
  function museo(x0, h) {
    var w = 24, pal = edificio(x0, w, 2, h, MLAV, MARMO, "marmo", false);
    var L = luogo("museo", "il museo della città", pal, "colonna", { apre: 0.38, chiude: 0.72 });
    pal.piani.forEach(function (fy) {
      for (var x = x0 + 5; x < x0 + w - 3; x += 4) { metti(x, fy - 1, PIED); metti(x, fy - 2, BUSTO); metti(x + 2, fy - 3, QUA); L.posti.push({ x: x + 1, y: fy, posa: "guarda" }); }
      metti(x0 + 12, fy - 4, LAMP);
    });
    L.lavoro.push({ x: x0 + 3, y: h, posa: "in piedi" });
    sulTetto(pal, false);
    return w;
  }
  /* i bagni pubblici: la vasca grande, l'acqua tiepida, le maioliche */
  function bagni(x0, h) {
    var w = 18, alt = 6;
    var top = guscio(x0, w, alt, h, MLAV, MAIOL, MLAV);
    var pal = nuovoPal({ x0: x0, w: w, h: h, top: top, xs: -1, xe: -1, q: "mercato" });
    pal.piani = [h];
    var L = luogo("bagni", "i bagni pubblici", pal, "goccia", { apre: 0.3, chiude: 0.82 });
    /* la vasca: si scava nel pavimento e si riempie */
    for (var x = x0 + 5; x < x0 + w - 5; x++) {
      for (var y = h; y < h + 3; y++) { metti(x, y, 0); fondo(x, y, MAIOL); T.liquido(x, y, 1); }
      metti(x, h + 3, PIAST);
    }
    metti(x0 + 4, h, PIAST); metti(x0 + w - 5, h, PIAST);
    metti(x0 + 2, h - 1, VASCA); metti(x0 + w - 3, h - 1, VASCA);
    metti(x0 + 6, top + 1, LAMP); metti(x0 + w - 7, top + 1, LAMP);
    L.posti.push({ x: x0 + 2, y: h, posa: "seduto" }, { x: x0 + w - 3, y: h, posa: "seduto" }, { x: x0 + 3, y: h, posa: "in piedi" });
    L.lavoro.push({ x: x0 + 3, y: h, posa: "in piedi" });
    return w;
  }
  /* l'obitorio: basso, freddo, le lastre in fila sotto il neon */
  function obitorio(x0, h) {
    var w = 15, pal = edificio(x0, w, 1, h, MLAV, MAIOL, "vicoli", false);
    var L = luogo("obitorio", "l'obitorio", pal, "candela", { apre: 0.3, chiude: 0.8 });
    for (var x = x0 + 3; x < x0 + w - 2; x += 3) metti(x, h - 1, LAS);
    metti(x0 + 5, h - 4, NEON); metti(x0 + 10, h - 4, NEON);
    L.lavoro.push({ x: x0 + 2, y: h, posa: "in piedi" });
    sulTetto(pal, true);
    return w;
  }
  /* la torre dell'occhio: la più alta, l'ascensore, e in cima l'occhio */
  function torre(x0, h) {
    var w = 10, piani = 12;
    var pal = edificio(x0, w, piani, h, MLAV, MARMO, "marmo", true);
    var L = luogo("torre", "la torre dell'occhio", pal, "colonna", { apre: 0.3, chiude: 0.85 });
    pal.piani.forEach(function (fy, p) {
      if (p === piani - 1) return;
      metti(x0 + 5, fy - 4, LAMP);
      if (p % 3 === 1) { metti(x0 + 4, fy - 1, SED); metti(x0 + 5, fy - 1, TAV); }
    });
    /* in cima: una stanza di vetro e l'occhio al neon sul tetto */
    var fy = pal.piani[piani - 1];
    for (var y = fy - 4; y < fy; y++) { metti(x0, y, VETRO); metti(x0 + w - 1, y, VETRO); }
    metti(x0 + 4, fy - 1, SED); metti(x0 + 5, fy - 1, TAV);
    for (var x = x0 + 2; x < x0 + w - 2; x++) metti(x, pal.top - 1, 55);
    metti(x0 + 4, pal.top - 2, 55); metti(x0 + 5, pal.top - 2, 55);
    metti(x0 + 5, pal.top - 3, ANT); metti(x0 + 5, pal.top - 4, ANT);
    L.lavoro.push({ x: x0 + 3, y: fy, posa: "in piedi" });
    L.posti.push({ x: x0 + 4, y: fy, posa: "seduto" }, { x: x0 + 6, y: fy, posa: "guarda" });
    W.luoghi[C.b.id === "citta" ? "torre" : "torre:" + C.b.id].y = fy - 1;
    return w;
  }

  /* ============================================================
     LE STRADE
     ============================================================ */
  function lampione(x, h) {
    for (var k = 1; k < 5; k++) metti(x, h - k, PALO);
    metti(x, h - 5, LANT);
    C.lanterne.push({ x: x, y: h - 5 });
  }
  function panchina(x, h) {
    if (g(x, h - 1)) return;
    metti(x, h - 1, PANCA);
    C.strada.push({ x: x, y: h, posa: "seduto", tipo: "panchina" });
  }
  /* la bancarella: il tendone a strisce su due pali, il banco sotto */
  function bancarella(x, h) {
    for (var k = 1; k <= 3; k++) { metti(x, h - k, PALO); metti(x + 4, h - k, PALO); }
    for (var i = 0; i <= 4; i++) metti(x + i, h - 4, TENDONE);
    for (i = 1; i <= 3; i++) metti(x + i, h - 1, BCN);
    C.bancarelle.push({ x: x + 2, y: h, posa: "vende" });
    T.insegna(x + 2, h - 5, R, scegli([53, 54, 55, B.insegna("pesce"), B.insegna("fiore"), B.insegna("pane")]));
  }
  /* fra due palazzi: i panni stesi, la passerella, le assi sui tetti */
  function fraDue(a, b, q) {
    var gx0 = a.x0 + a.w, gx1 = b.x0 - 1, gap = gx1 - gx0 + 1;
    if (gap < 1) return;
    var ha = a.piani.length, hb = b.piani.length;
    /* i panni: da un muro all'altro, a metà altezza */
    if ((q === "sarti" || q === "vicoli" || q === "baracche") && Math.min(ha, hb) >= 2 && gap <= 8 && R() < 0.8) {
      var yp = a.h - 5 * Math.min(ha, hb) + 6;
      for (var x = gx0; x <= gx1; x++) if (!g(x, yp)) metti(x, yp, PANNI);
    }
    /* la passerella di grata, nei vicoli */
    if (q === "vicoli" && a.h === b.h && Math.min(ha, hb) >= 3 && R() < 0.7) {
      var pp = Math.min(ha, hb) - 1 - Math.floor(R() * 2);
      T.passerella(a.x0 + a.w - 1, b.x0, a.h - pp * 5);
    }
    /* i tetti: se sono vicini, un'asse da uno all'altro, e una scala
       a pioli contro il muro di quello più alto */
    if (gap <= 6) {
      var basso = a.top >= b.top ? a : b, alto = basso === a ? b : a;
      var yb = basso.top;
      for (x = gx0; x <= gx1; x++) if (!g(x, yb)) metti(x, yb, ASSE);
      if (alto.top < yb) {
        var xl = alto === b ? gx1 : gx0;
        for (var y = alto.top - 1; y < yb; y++) if (!g(xl, y) || g(xl, y) === ASSE || y === alto.top) metti(xl, y, SCALA);
      }
    }
  }

  /* ============================================================
     I QUARTIERI
     ============================================================ */
  function costruisciQuartiere(q, speciali) {
    var x = q.x0 + 3, prima = null, sp = 0;
    while (x < q.x1 - 6) {
      var h = W.alto[u.giraT(x)];
      /* la discesa della metro e la sua piazza restano libere */
      if (T.riservato(C.b, x - 3, x + 20) && q.id === "stazione") { x = C.piazza.x1 + 2; prima = null; continue; }
      if (T.riservato(C.b, x - 2, x + 12)) { x += 4; prima = null; continue; }
      var w, pal = null, tipo = q.id;
      if (sp < speciali.length && x >= speciali[sp].at) {
        var s = speciali[sp++];
        var ww = s.w;
        if (x + ww > q.x1 - 2) { continue; }
        if (T.riservato(C.b, x - 2, x + ww + 2)) { x += 4; sp--; continue; }
        s.fn(x, h);
        pal = C.pal[C.pal.length - 1];
        w = ww;
      } else {
        var o = { x0: x, h: h, q: q.id };
        if (tipo === "baracche") { o.w = caso(5, 8); o.piani = R() < 0.35 ? 2 : 1; o.muro = R() < 0.5 ? LAM : LEGNO; o.muroFondo = LEGNO; o.tetto = LAM; o.povera = true; }
        else if (tipo === "sarti") { o.w = caso(8, 11); o.piani = caso(2, 3); o.muro = MATT; o.muroFondo = MATT; o.bottega = R() < 0.7 ? scegli(["sarto", "sarto", "barbiere", "orologiaio"]) : null; }
        else if (tipo === "stazione") { o.w = caso(10, 14); o.piani = caso(3, 6); o.muro = R() < 0.5 ? MLAV : MATT; o.muroFondo = MATT; o.ascensore = o.piani >= 5; o.dueCase = R() < 0.4; o.bottega = R() < 0.4 ? scegli(["osteria", "fioraia", "radio"]) : null; }
        else if (tipo === "mercato") { o.w = caso(9, 13); o.piani = caso(2, 4); o.muro = R() < 0.6 ? MATT : MLAV; o.muroFondo = MATT; o.bottega = scegli(["fornaio", "osteria", "lattaio", "fioraia", "radio", "barbiere"]); }
        else if (tipo === "vicoli") { o.w = caso(6, 9); o.piani = caso(4, 8); o.muro = MATT; o.muroFondo = MATT; o.povera = R() < 0.5; }
        else if (tipo === "marmo") { o.w = caso(14, 19); o.piani = caso(3, 6); o.muro = MLAV; o.muroFondo = MARMO; o.tetto = MLAV; o.ricca = true; o.dueCase = true; o.ascensore = o.piani >= 4; }
        else { o.w = caso(12, 16); o.piani = 1; o.muro = LAM; o.muroFondo = LAM; o.tetto = LAM; o.vuotoTerra = true; }
        if (x + o.w > q.x1 - 2) break;
        if (T.riservato(C.b, x - 2, x + o.w + 2)) { x += 4; prima = null; continue; }
        /* l'armeria, nel mercato */
        if (tipo === "mercato" && !C.armeria && x > q.x0 + (q.x1 - q.x0) * 0.4) { o.w = 16; o.piani = 2; o.bottega = null; o.vuotoTerra = true; o.armeria = true; }
        pal = palazzo(o);
        w = o.w;
        if (o.armeria) {
          C.armeria = 1;
          W.luoghi[C.b.id === "citta" ? "armeria" : "armeria:" + C.b.id] = { x: x + (w >> 1), y: h - 1, nome: "l'armeria" };
          metti(x + 2, h - 1, LUMINO); metti(x + w - 3, h - 1, LUMINO);
          for (var k = 3; k < w - 3; k += 3) if (k + x !== pal.xs) metti(x + k, h - 3, 53 + (k % 3));
        }
        /* il magazzino del porto: casse fra le colonne */
        if (tipo === "porto") { for (k = 3; k < w - 3; k += 3) if (x + k !== pal.xs) T.cassa(x + k, h - 1, 2, "citta"); metti(x + (w >> 1), h - 4, LAMP); C.porto.magazzini.push({ x: x + (w >> 1), y: h }); }
      }
      if (prima) fraDue(prima, pal, q.id);
      prima = pal;
      var gap = tipo === "vicoli" ? caso(2, 4) : tipo === "baracche" ? caso(1, 3) : tipo === "marmo" ? caso(5, 8) : caso(4, 8);
      /* fra un palazzo e l'altro: una lanterna, una panchina, una bancarella */
      var gx = x + w;
      if (tipo === "mercato" && gap >= 6) bancarella(gx + 1, W.alto[u.giraT(gx + 1)]);
      else if (gap >= 3) {
        lampione(gx + (gap >> 1), W.alto[u.giraT(gx + (gap >> 1))]);
        if ((tipo === "marmo" || tipo === "stazione") && gap >= 5) panchina(gx + 1, W.alto[u.giraT(gx + 1)]);
      }
      x += w + gap;
    }
  }

  /* LA PIAZZA della stazione centrale, intorno alla discesa della metro */
  function piazza() {
    var f = W.fermate[C.b.i];
    var px0 = f.x0 - 18, px1 = f.x0 + 26;
    C.piazza = { x0: px0, x1: px1 };
    for (var x = px0; x <= px1; x++) {
      var h = W.alto[u.giraT(x)];
      if (x < f.x0 - 1 || x > f.x0 + 14) { if (g(x, h) && g(x, h) !== SCALA) metti(x, h, MARMO); }
    }
    /* l'orologio della piazza, sul suo palo */
    var xo = f.x0 - 8, ho = W.alto[u.giraT(xo)];
    for (var k = 1; k < 6; k++) metti(xo, ho - k, PALO);
    metti(xo, ho - 6, OROL);
    panchina(f.x0 - 13, W.alto[u.giraT(f.x0 - 13)]); panchina(f.x0 - 4, W.alto[u.giraT(f.x0 - 4)]);
    panchina(f.x0 + 18, W.alto[u.giraT(f.x0 + 18)]); panchina(f.x0 + 22, W.alto[u.giraT(f.x0 + 22)]);
    lampione(f.x0 - 16, W.alto[u.giraT(f.x0 - 16)]); lampione(f.x0 + 24, W.alto[u.giraT(f.x0 + 24)]);
    C.strada.push({ x: f.x0 - 10, y: W.alto[u.giraT(f.x0 - 10)], posa: "suona", tipo: "musica" });
    C.strada.push({ x: f.x0 + 20, y: W.alto[u.giraT(f.x0 + 20)], posa: "in piedi", tipo: "piazza" });
  }

  /* IL PORTO: i magazzini, poi i pontili sull'acqua nera e le barche */
  function porto(q) {
    var bx0 = q.x0 + Math.floor((q.x1 - q.x0) * 0.42), bx1 = C.b.x1 - 3;
    var MARE = W.MARE;
    C.porto.x0 = bx0; C.porto.x1 = bx1;
    for (var x = bx0; x < bx1; x++) {
      var h = W.alto[u.giraT(x)], fondoP = Math.max(h + 9, MARE + 5);
      for (var y = h - 8; y <= fondoP; y++) { metti(x, y, 0); fondo(x, y, 0); }
      for (y = Math.max(h + 1, MARE); y <= fondoP; y++) T.liquido(x, y, 1);
      metti(x, fondoP + 1, 6);
      /* il pontile: assi a filo della strada, con buchi dove stanno le barche */
      var k = x - bx0, posto = (k % 14) >= 9 && (k % 14) <= 12 && x < bx1 - 4;
      if (!posto) metti(x, h, ASSE);
      if (k % 5 === 0 && !posto) for (y = h + 1; y <= fondoP; y++) metti(x, y, PALO);
      if (k % 14 === 9 && x < bx1 - 4) { metti(x + 1, MARE - 1, BARCA); metti(x + 2, MARE - 1, PRUA); metti(x - 1, h - 1, BITTA); }
      if (k % 14 === 3) lampione(x, h);
    }
    /* la banchina di cemento in fondo: l'acqua resta nel porto */
    for (x = bx1; x < C.b.x1; x++) { var hh = W.alto[u.giraT(x)]; for (y = hh; y <= Math.max(hh + 9, MARE + 5) + 1; y++) metti(x, y, CEM); }
    C.porto.pontile = { x0: bx0, x1: bx1 - 1, y: W.alto[u.giraT(bx0)] };
    C.strada.push({ x: bx0 + 6, y: W.alto[u.giraT(bx0 + 6)], posa: "pesca", tipo: "porto" }, { x: bx0 + 20, y: W.alto[u.giraT(bx0 + 20)], posa: "pesca", tipo: "porto" }, { x: bx0 + 34, y: W.alto[u.giraT(bx0 + 34)], posa: "pesca", tipo: "porto" });
    /* il banco del pesce, a terra prima del pontile */
    var xp = bx0 - 7, hp = W.alto[u.giraT(xp)];
    bancarella(xp, hp);
    C.negozi.push({ i: C.negozi.length, tipo: "pescivendolo", nome: "il pesce", mestiere: "il pescivendolo", pal: -1, x0: xp, x1: xp + 4, y: hp, banco: xp + 2, lampada: null });
    C.bancarelle.pop();
  }

  /* ============================================================
     LA CITTÀ INTERA (terra.js la chiama quando la regione nasce)
     ============================================================ */
  W.costruisciCitta = function (rng, b, attrezzi) {
    T = attrezzi; R = rng;
    SOST = TEMI[b.id] ? TEMI[b.id].sost : null;
    C = W.citta = W.citte[b.id] = {
      b: b, x0: b.x0, x1: b.x1, quartieri: [], pal: [], case: [], negozi: [], luoghi: {},
      ascensori: [], lanterne: [], strada: [], bancarelle: [], pozzanghere: [],
      porto: { magazzini: [] }, piazza: null, tetto: new Int16Array(b.w), edificio: new Int16Array(b.w)
    };
    quartieriDi(b.id).forEach(function (q) {
      C.quartieri.push({ id: q.id, nome: q.nome, in: q.in, x0: b.x0 + Math.round(b.w * q.da), x1: b.x0 + Math.round(b.w * q.a) });
    });
    var Q = {};
    C.quartieri.forEach(function (q) { Q[q.id] = q; });
    /* il selciato: la città è piana e lastricata */
    for (var i = b.x0 + 2; i < b.x1 - 2; i++) {
      var h = W.alto[u.giraT(i)];
      if (B.solido(g(i, h))) metti(i, h, MLAV);
    }
    piazza();
    function a(q, k) { return Q[q].x0 + Math.round((Q[q].x1 - Q[q].x0) * k); }
    var mappaSpeciali = {
      baracche: [{ at: a("baracche", 0.3), w: 20, fn: orfanotrofio }],
      sarti: [{ at: a("sarti", 0.45), w: 22, fn: scuola }],
      stazione: [{ at: C.piazza.x1 + 2, w: 22, fn: cinema }],
      mercato: [{ at: a("mercato", 0.62), w: 18, fn: bagni }],
      vicoli: [{ at: a("vicoli", 0.55), w: 15, fn: obitorio }],
      marmo: [
        { at: a("marmo", 0.05), w: 32, fn: teatro }, { at: a("marmo", 0.3), w: 24, fn: museo },
        { at: a("marmo", 0.48), w: 10, fn: torre }, { at: a("marmo", 0.6), w: 18, fn: biblioteca },
        { at: a("marmo", 0.78), w: 26, fn: ospedale }
      ],
      porto: []
    };
    C.quartieri.forEach(function (q) {
      if (q.id === "porto") {
        porto(q);
        var qq = { id: "porto", x0: q.x0, x1: C.porto.x0 - 9 };
        costruisciQuartiere(qq, []);
      } else costruisciQuartiere(q, mappaSpeciali[q.id]);
    });
    /* chi sta dove: la colonna è di un palazzo o della strada; e il tetto */
    for (i = 0; i < b.w; i++) { C.edificio[i] = -1; C.tetto[i] = W.alto[u.giraT(b.x0 + i)]; }
    C.pal.forEach(function (p) {
      for (var x = p.x0; x < p.x0 + p.w; x++) { var k = x - b.x0; if (k >= 0 && k < b.w) { C.edificio[k] = p.i; C.tetto[k] = p.top; } }
    });
    /* le pozzanghere: in strada, dove c'è il selciato e niente sopra */
    for (i = b.x0 + 6; i < C.porto.x0 - 4; i++) {
      var k2 = i - b.x0;
      if (C.edificio[k2] >= 0) continue;
      var hh = W.alto[u.giraT(i)];
      if (g(i, hh - 1) || !B.solido(g(i, hh))) continue;
      if (R() < 0.09) {
        var lw = 2 + Math.floor(R() * 3), ok = true;
        for (var j = 0; j < lw; j++) if (C.edificio[k2 + j] >= 0 || W.alto[u.giraT(i + j)] !== hh) ok = false;
        if (ok) { C.pozzanghere.push({ x: i, w: lw, y: hh, col: neonVicini(i, hh) }); i += lw + 3; }
      }
    }
    /* i posti in strada per chi suona, chi spazza, chi gioca */
    var mq = Q.mercato, mz = Q.marmo, vc = Q.vicoli;
    C.strada.push({ x: a("mercato", 0.2), y: W.alto[u.giraT(a("mercato", 0.2))], posa: "suona", tipo: "musica" });
    C.strada.push({ x: a("marmo", 0.42), y: W.alto[u.giraT(a("marmo", 0.42))], posa: "suona", tipo: "musica" });
    void mq; void mz; void vc;
    difese(b);
    /* a Veglia la luce non si spegne mai: un lumino a ogni porta */
    if (b.id === "veglia") C.pal.forEach(function (p) {
      [p.x0 - 1, p.x0 + p.w].forEach(function (x) { if (!g(x, p.h - 1) && B.solido(g(x, p.h))) metti(x, p.h - 1, LUMINO); });
    });
    SOST = null;
    C.pronta = true;
    /* la città dove si è ora la sceglie gioco.js (W.cittaDi) */
    if (W.cittaQui) W.citta = W.cittaQui;
  };

  /* ============================================================
     LE DIFESE (assedio.js le fa vivere)
     Due bunker militari sotto la strada: si scende da una grata, per
     una scala, in una stanza di cemento con le brande, le lampade, le
     casse dell'esercito. In superficie i sacchi di sabbia e la sirena.
     Sui tetti più alti, lontane l'una dall'altra, le torrette.
     ============================================================ */
  var SACCHI = 149;
  function difese(b) {
    C.bunker = []; C.torrette = []; C.sirene = [];
    var m = W.fermate ? W.fermate[b.i] : null;
    [0.11, 0.69].forEach(function (fr) {
      var c0 = b.x0 + Math.round(b.w * fr), hx = null, d, sg;
      /* prima una strada larga cinque, se no basta larga tre */
      for (var larg = 2; larg >= 1 && hx == null; larg--)
      for (d = 0; d < 160 && hx == null; d++) for (sg = -1; sg <= 1 && hx == null; sg += 2) {
        var x = c0 + d * sg, k = x - b.x0;
        if (k < 4 || k > b.w - 30) continue;
        if (m && x > m.gx0 - 16 && x < m.gx1 + 16) continue;
        if (C.bunker.some(function (q) { return Math.abs(q.x - x) < 120; })) continue;
        var h = W.alto[u.giraT(x)], ok = true;
        for (var j = -larg; j <= larg; j++) if (C.edificio[k + j] >= 0 || W.alto[u.giraT(x + j)] !== h || g(x + j, h - 1) || g(x + j, h - 2)) ok = false;
        if (ok) hx = x;
      }
      if (hx != null) bunker(hx);
    });
    /* le torrette: i tetti più alti, almeno a ottanta blocchi l'una dall'altra */
    var alti = C.pal.slice().sort(function (p, q) { return p.top - q.top; });
    for (var i = 0; i < alti.length && C.torrette.length < 6; i++) {
      var p = alti[i], cx = p.x0 + Math.floor(p.w / 2);
      if (p.w < 6 || p.q === "porto") continue;
      if (C.torrette.some(function (t) { return Math.abs(t.x - cx) < 80; })) continue;
      if (g(cx, p.top - 1) || g(cx, p.top - 2) || g(cx - 1, p.top - 1) || g(cx + 1, p.top - 1) || !B.solido(g(cx, p.top))) continue;
      C.torrette.push({ x: cx, y: p.top });
      if (C.torrette.length === 2 || C.torrette.length === 5) C.sirene.push({ x: cx + 2 <= p.x0 + p.w - 1 ? cx + 2 : cx - 2, y: p.top, tetto: 1 });
    }
  }
  function bunker(hx) {
    var h = W.alto[u.giraT(hx)], hh = 7, w = 24, y0 = h + 9, x0 = hx - 5, x1 = x0 + w, x, y;
    /* la stanza */
    for (x = x0; x <= x1; x++) for (y = y0; y <= y0 + hh; y++) {
      var bordo = x === x0 || x === x1 || y === y0 || y === y0 + hh;
      metti(x, y, bordo ? CEM : 0); fondo(x, y, (x - x0) % 6 === 0 ? LAM : CEM);
      T.asciuga(x, y);
    }
    /* il pozzo: la grata sulla strada, la scala, i muri di cemento */
    metti(hx, h, GRATA);
    for (y = h + 1; y < y0 + hh; y++) {
      metti(hx, y, SCALA); fondo(hx, y, CEM); T.asciuga(hx, y);
      if (y < y0) { metti(hx - 1, y, CEM); metti(hx + 1, y, CEM); }
    }
    var yb = y0 + hh - 1;
    /* dentro: le brande, il tavolo con le sedie, gli armadi, le casse */
    metti(x0 + 2, yb, LETTO); metti(x0 + 3, yb, LETTO2);
    metti(x0 + 2, yb - 3, ASSE); metti(x0 + 3, yb - 3, ASSE); metti(x0 + 2, yb - 4, LETTO); metti(x0 + 3, yb - 4, LETTO2);
    metti(hx + 3, yb, SACCHI); metti(hx + 3, yb - 1, SACCHI);
    metti(hx + 7, yb, SED); metti(hx + 8, yb, TAV); metti(hx + 9, yb, SED);
    metti(hx + 12, yb, ARM); metti(hx + 12, yb - 1, ARM2);
    metti(hx + 14, yb, ARM); metti(hx + 14, yb - 1, ARM2);
    T.cassa(x1 - 2, yb, 3, "citta");
    T.cassa(x1 - 4, yb, 2, "citta");
    metti(x0 + 6, y0 + 1, LAMP); metti(hx + 8, y0 + 1, LAMP); metti(x1 - 3, y0 + 1, LAMP);
    /* in superficie: i sacchi di sabbia ai lati della grata */
    var sx = null;
    [-2, 2].forEach(function (d) { if (!g(hx + d, h - 1) && B.solido(g(hx + d, h))) { metti(hx + d, h - 1, SACCHI); if (sx == null) sx = hx + d; } });
    C.sirene.push(sx != null ? { x: sx, y: h - 1 } : { x: hx + 1, y: h });
    C.bunker.push({ x: hx, y: h, x0: x0, x1: x1, y0: y0, y1: y0 + hh });
    W.luoghi["bunker" + C.bunker.length + ":" + C.b.id] = { x: hx, y: h - 1, nome: "il bunker militare" };
  }
  /* le insegne vicino a una pozzanghera: il colore che ci si specchia */
  function neonVicini(x, h) {
    var col = [];
    for (var dx = -9; dx <= 9; dx++) for (var y = h - 30; y < h; y++) {
      var d = B.def[g(x + dx, y)];
      if (d && d.stile === "insegna") col.push({ dx: dx, dy: h - y, rgb: d.lrgb });
    }
    return col.slice(0, 6);
  }

  /* ============================================================
     DOVE SI È: il quartiere (o i tetti)
     ============================================================ */
  W.quartiere = function (tx, ty) {
    var C2 = W.cittaDi(tx);
    if (!C2 || !C2.pronta) return null;
    var k = u.giraT(tx) - C2.x0;
    if (k < 0 || k >= C2.b.w) return null;
    if (ty != null && ty < C2.tetto[k] - 0.5 && ty < W.alto[u.giraT(tx)] - 9) {
      var e = C2.edificio[k];
      if (e < 0 || ty <= C2.pal[e].top) return { id: "tetti", nome: "i tetti" };
    }
    for (var i = 0; i < C2.quartieri.length; i++) {
      var q = C2.quartieri[i];
      if (u.giraT(tx) >= q.x0 && u.giraT(tx) < q.x1) return q;
    }
    return null;
  };
  /* l'ascensore che ha una porta in (tx, ty) */
  W.ascensoreIn = function (tx) {
    var C2 = W.cittaDi(tx);
    if (!C2) return null;
    for (var i = 0; i < C2.ascensori.length; i++) if (C2.ascensori[i].x === u.giraT(tx)) return C2.ascensori[i];
    return null;
  };
})(typeof window !== "undefined" ? window : globalThis);
