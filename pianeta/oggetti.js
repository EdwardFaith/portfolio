/* ============================================================
   IL PIANETA — LE COSE (oggetti.js)
   Tutto quello che si tiene in mano o nello zaino: i blocchi (per
   costruire), i materiali (ossa, ferro, occhi, seta: si spendono
   all'armeria), gli attrezzi (i picconi, il rampino), le cose che
   curano, quelle che si lanciano, e le armi.

   LE ARMI non sono una lista fissa. Ce ne sono quindici forme —
   forbici, croce affilata, mazza di marmo, falce rossa, forchettone,
   ombrello nero, gomma, pistola ad acqua, fionda, fucile del latte,
   arco d'osso, cannone d'inchiostro, lampadina, sputatela, accendino —
   e ogni arma trovata è un esemplare: un livello (più si scende, più
   è forte), una rarità (comune, rara, maledetta) e, se è maledetta,
   una cosa che fa da sola: piange (chi è colpito sanguina), brucia,
   beve (ridà vita), torna (i colpi rimbalzano), ride (a volte colpisce
   tre volte più forte).
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, B = P.B, ID = B.id;

  var O = P.O = {};
  var DEF = O.def = {};

  function cosa(id, o) { o.id = id; o.stack = o.stack || 999; DEF[id] = o; return o; }

  /* ---- i blocchi che si possono tenere ---------------------- */
  ["cenere", "terra rossa", "carne", "pietra", "pietra nera", "marmo", "marmo lavorato", "mattoni",
    "lamiera", "grata", "legno", "asse", "vetro", "piastrelle", "cemento", "lumino", "lampada",
    "cassa", "porta", "scala", "latta", "ossa", "fungo", "fango", "neve di latte", "smalto"].forEach(function (n) {
      cosa(n, { nome: n, tipo: "blocco", blocco: ID[n], stack: n === "cassa" || n === "porta" ? 20 : 999 });
    });
  DEF.fungo.tipo = "cura"; DEF.fungo.cura = 12; DEF.fungo.desc = "si mangia: poca vita";
  /* i banchi da lavoro, la ghiaia, e i mobili che si fanno sul tavolo */
  ["tavolo da lavoro", "fornace", "ghiaia", "tavolo", "sedia", "lanterna"].forEach(function (n) {
    cosa(n, { nome: n, tipo: "blocco", blocco: ID[n], stack: n === "ghiaia" ? 999 : 20 });
  });
  DEF["tavolo da lavoro"].desc = "mettilo giù e premi E: il crafting (C: con le mani)";
  DEF.fornace.desc = "mettila giù e premi E: il ferro, il vetro, le armi";
  DEF.ghiaia.desc = "cade, se sotto non c'è niente";

  /* ---- i materiali: valgono all'armeria ---------------------- */
  cosa("osso", { nome: "osso", tipo: "materiale", desc: "la moneta della città" });
  cosa("ferro", { nome: "ferro", tipo: "materiale", desc: "ruggine, ma regge" });
  cosa("occhio", { nome: "occhio", tipo: "materiale", desc: "ti guarda anche in tasca" });
  cosa("seta", { nome: "seta di ragno", tipo: "materiale", desc: "dai ragni e dalle tele" });
  /* la lettera: la gente di città la affida a chi passa (gente.js) */
  cosa("lettera", { nome: "lettera", tipo: "materiale", stack: 10, desc: "chiusa. Non è per te" });

  /* ---- gli attrezzi ------------------------------------------ */
  cosa("piccone", { nome: "piccone", tipo: "piccone", pot: 1, vel: 1, portata: 5.2, stack: 1, desc: "scava (clic) · Z: il muro di fondo" });
  cosa("piccone di ferro", { nome: "piccone di ferro", tipo: "piccone", pot: 2, vel: 1.7, portata: 5.8, stack: 1, desc: "scava gli occhi della roccia" });
  cosa("piccone d'occhio", { nome: "piccone d'occhio", tipo: "piccone", pot: 3, vel: 2.6, portata: 6.8, stack: 1, desc: "scava come se la roccia volesse" });
  cosa("rampino", { nome: "filo di ragno", tipo: "rampino", stack: 1, desc: "un rampino: clic per lanciarlo, salto per lasciarlo" });

  /* ---- quello che cura e quello che cresce -------------------- */
  cosa("latte", { nome: "latte in bottiglia", tipo: "cura", cura: 40, stack: 30, desc: "Latte Materno: ridà vita" });
  cosa("latte andato", { nome: "latte andato a male", tipo: "materiale", stack: 30, desc: "in una notte. Tutto." });
  cosa("cuore di cera", { nome: "cuore di cera", tipo: "cresci", vita: 15, stack: 10, desc: "+15 vita per sempre" });
  cosa("lampadina rotta", { nome: "lampadina rotta", tipo: "cresci", energia: 15, stack: 10, desc: "+15 energia per sempre" });

  /* ---- quello che si lancia ----------------------------------- */
  cosa("bomba", { nome: "bomba d'inchiostro", tipo: "lancio", proj: "bomba", danno: 30, stack: 99, desc: "esplode e si porta via la roccia" });
  cosa("coltello", { nome: "coltello da tavola", tipo: "lancio", proj: "coltello", danno: 9, stack: 99, desc: "si lancia: ne parte uno per clic" });

  /* ============================================================
     LE FORME DELLE ARMI
     tipo: mischia (un arco davanti), affondo (dritto), tiro (un colpo
     che vola), carica (si tiene premuto), fulmine, fiamma
     ============================================================ */
  var FORME = O.FORME = {
    forbici: { nome: "forbici", tipo: "mischia", danno: 7, cad: 0.22, portata: 34, arco: 1.7, kb: 140, suono: "fendente", tela: 1 },
    croce: { nome: "croce affilata", tipo: "mischia", danno: 12, cad: 0.34, portata: 48, arco: 2.1, kb: 200, suono: "fendente" },
    mazza: { nome: "mazza di marmo", tipo: "mischia", danno: 25, cad: 0.82, portata: 46, arco: 2.4, kb: 460, suono: "pesante", rompe: 1 },
    falce: { nome: "falce rossa", tipo: "mischia", danno: 14, cad: 0.5, portata: 60, arco: 3.6, kb: 180, suono: "fendente", beve: 0.12 },
    forchettone: { nome: "forchettone", tipo: "affondo", danno: 13, cad: 0.42, portata: 76, arco: 0.45, kb: 240, suono: "fendente" },
    ombrello: { nome: "ombrello nero", tipo: "mischia", danno: 6, cad: 0.3, portata: 36, arco: 1.6, kb: 260, suono: "fendente", plana: 1, scudo: 1 },
    gomma: { nome: "gomma", tipo: "mischia", danno: 3, cad: 0.18, portata: 42, arco: 2.4, kb: 90, suono: "fendente", cancella: 1 },
    pistola: { nome: "pistola ad acqua", tipo: "tiro", danno: 2.4, cad: 0.06, en: 1.1, proj: "goccia", vel: 660, grav: 520, sparsa: 0.07, suono: "acqua", acqua: 1 },
    fionda: { nome: "fionda", tipo: "tiro", danno: 10, cad: 0.45, en: 4, proj: "sasso", vel: 640, grav: 900, sparsa: 0.02, suono: "fionda" },
    fucile: { nome: "fucile del latte", tipo: "tiro", danno: 7, cad: 0.66, en: 10, proj: "palla", vel: 1150, grav: 0, sparsa: 0.04, raffica: 3, suono: "sparo" },
    arco: { nome: "arco d'osso", tipo: "carica", danno: 9, cad: 0.25, en: 6, proj: "freccia", vel: 520, grav: 680, carica: 0.8, suono: "arco" },
    cannone: { nome: "cannone d'inchiostro", tipo: "tiro", danno: 32, cad: 1.25, en: 32, proj: "inchiostro", vel: 540, grav: 420, sparsa: 0, esplode: 3, suono: "boom" },
    lampadina: { nome: "lampadina", tipo: "fulmine", danno: 11, cad: 0.7, en: 15, catena: 4, portata: 280, suono: "fulmine" },
    sputatela: { nome: "sputatela", tipo: "tiro", danno: 3, cad: 0.35, en: 6, proj: "tela", vel: 600, grav: 300, sparsa: 0.03, suono: "tela", rallenta: 1 },
    accendino: { nome: "accendino", tipo: "fiamma", danno: 1.8, cad: 0.05, en: 0.9, portata: 120, suono: "fuoco", brucia: 1 }
  };
  var ORDINE = O.ORDINE = Object.keys(FORME);
  var RARITA = O.RARITA = ["comune", "rara", "maledetta"];
  var COL_RAR = O.COL_RAR = ["#cfc8b8", "#e0a070", "#ff3b30"];
  var CODE = {
    0: ["di seconda mano", "della domenica", "del nonno", "senza nome", "trovata per terra"],
    1: ["col nome inciso", "del custode", "che non dorme", "dei giorni buoni", "lucidata a sputo"]
  };
  var MALEDIZIONI = O.MALEDIZIONI = {
    piange: { nome: "che piange", desc: "chi è colpito sanguina" },
    brucia: { nome: "che brucia", desc: "chi è colpito prende fuoco" },
    beve: { nome: "che beve", desc: "ogni colpo ridà un po' di vita" },
    torna: { nome: "che torna", desc: "i colpi rimbalzano, la lama arriva più lontano" },
    ride: { nome: "che ride", desc: "a volte colpisce tre volte più forte" }
  };
  var MAL_K = Object.keys(MALEDIZIONI);

  /* un esemplare: forma, livello, rarità, maledizione */
  O.arma = function (forma, liv, rar, seme) {
    var r = u.mulberry((seme == null ? Math.floor(Math.random() * 1e9) : seme) >>> 0);
    if (!forma) forma = ORDINE[Math.floor(r() * ORDINE.length)];
    if (rar == null) { var q = r(); rar = q < 0.08 * liv ? 2 : q < 0.25 + 0.06 * liv ? 1 : 0; }
    var f = FORME[forma];
    var k = (1 + 0.42 * (liv - 1)) * (rar === 2 ? 1.5 : rar === 1 ? 1.22 : 1) * (0.92 + r() * 0.16);
    var a = { id: "arma", forma: forma, liv: liv, rar: rar, danno: +(f.danno * k).toFixed(1), cad: +(f.cad * (0.95 + r() * 0.1)).toFixed(3), n: 1 };
    if (rar === 2) a.mal = MAL_K[Math.floor(r() * MAL_K.length)];
    var coda = rar === 2 ? MALEDIZIONI[a.mal].nome : CODE[rar][Math.floor(r() * CODE[rar].length)];
    a.nome = f.nome + " " + coda;
    return a;
  };

  O.nome = function (it) {
    if (!it) return "";
    if (it.id === "arma") return it.nome;
    var d = DEF[it.id];
    return d ? d.nome : it.id;
  };
  O.descrivi = function (it) {
    if (!it) return "";
    if (it.id === "arma") {
      var f = FORME[it.forma];
      var s = RARITA[it.rar] + " · livello " + it.liv + " · danno " + it.danno;
      if (f.en) s += " · energia " + f.en;
      if (it.mal) s += " · " + MALEDIZIONI[it.mal].desc;
      return s;
    }
    var d = DEF[it.id];
    if (!d) return "";
    if (d.tipo === "blocco") return "si costruisce: tasto destro" + (d.blocco && B.def[d.blocco].fondo ? " · Z: nel fondo" : "");
    return d.desc || "";
  };
  O.max = function (it) {
    if (!it) return 0;
    if (it.id === "arma") return 1;
    var d = DEF[it.id];
    return d ? d.stack : 1;
  };

  /* ============================================================
     LO ZAINO — 40 posti, i primi dieci sono la barra in basso
     ============================================================ */
  var Z = O.zaino = [];
  for (var i = 0; i < 40; i++) Z.push(null);
  O.sel = 0;
  O.inMano = function () { return Z[O.sel]; };

  O.aggiungi = function (it, n) {
    if (typeof it === "string") it = { id: it, n: n || 1 };
    if (!it) return 0;
    if (it.id !== "arma" && !DEF[it.id]) return 0;
    var resto = it.n || 1, max = O.max(it), k;
    if (it.id !== "arma") {
      for (k = 0; k < Z.length && resto > 0; k++) {
        if (Z[k] && Z[k].id === it.id && Z[k].n < max) {
          var m = Math.min(resto, max - Z[k].n);
          Z[k].n += m; resto -= m;
        }
      }
    }
    for (k = 0; k < Z.length && resto > 0; k++) {
      if (!Z[k]) {
        if (it.id === "arma") { Z[k] = it; resto = 0; }
        else { var m2 = Math.min(resto, max); Z[k] = { id: it.id, n: m2 }; resto -= m2; }
      }
    }
    return resto;
  };
  O.conta = function (id) {
    var t = 0;
    for (var k = 0; k < Z.length; k++) if (Z[k] && Z[k].id === id) t += Z[k].n;
    return t;
  };
  O.togli = function (id, n) {
    for (var k = Z.length - 1; k >= 0 && n > 0; k--) {
      if (Z[k] && Z[k].id === id) {
        var m = Math.min(n, Z[k].n);
        Z[k].n -= m; n -= m;
        if (!Z[k].n) Z[k] = null;
      }
    }
    return n === 0;
  };
  O.consuma = function (slot) {
    var it = Z[slot];
    if (!it) return;
    it.n--;
    if (it.n <= 0) Z[slot] = null;
  };
  O.kit = function () {
    for (var k = 0; k < Z.length; k++) Z[k] = null;
    Z[0] = { id: "piccone", n: 1 };
    Z[1] = O.arma("forbici", 1, 0, 7);
    Z[2] = O.arma("fionda", 1, 0, 11);
    Z[3] = { id: "lumino", n: 12 };
    Z[4] = { id: "asse", n: 40 };
    Z[5] = { id: "latte", n: 2 };
    O.sel = 0;
  };

  /* ============================================================
     LE CASSE — il contenuto nasce quando si apre la prima volta
     ============================================================ */
  var TEMI = {
    lunapark: ["fionda", "lumino"], televisori: ["gomma", "occhio"], antenne: ["lampadina", "ferro"],
    balena: ["forchettone", "osso"], allagata: ["pistola", "seta"], palude: ["croce", "seta"],
    capelli: ["forbici", "seta"], grano: ["falce", "osso"], ghiaccio: ["mazza", "latte"],
    denti: ["arco", "smalto"], piana: ["fucile", "bomba"], spiaggia: ["ombrello", "lumino"]
  };
  O.riempiCassa = function (cs, idx) {
    var r = u.mulberry((idx * 2654435761 + P.W.seme * 97) >>> 0);
    var liv = cs.liv || 1, c = [];
    function n(a, b) { return a + Math.floor(r() * (b - a + 1)); }
    c.push({ id: "osso", n: n(3, 6 + liv * 4) });
    if (liv >= 2 && r() < 0.8) c.push({ id: "ferro", n: n(1, 2 + liv * 2) });
    if (liv >= 3 && r() < 0.6) c.push({ id: "occhio", n: n(1, liv) });
    if (r() < 0.7) c.push({ id: "lumino", n: n(2, 7) });
    if (r() < 0.5) c.push({ id: "latte", n: n(1, 2) });
    if (liv >= 2 && r() < 0.45) c.push({ id: "bomba", n: n(2, 5) });
    if (r() < 0.35) c.push({ id: "coltello", n: n(5, 15) });
    if (r() < 0.55 + liv * 0.08) c.push(O.arma(null, liv, null, Math.floor(r() * 1e9)));
    if (liv >= 3 && r() < 0.3) c.push(O.arma(null, liv, null, Math.floor(r() * 1e9)));
    if (r() < 0.06 + liv * 0.03) c.push({ id: "cuore di cera", n: 1 });
    if (r() < 0.05 + liv * 0.03) c.push({ id: "lampadina rotta", n: 1 });
    if (cs.bioma === "bosco" || r() < 0.15) c.push({ id: "seta", n: n(1, 4) });
    /* le casse delle regioni (regioni.js): l'arma del posto, e quello che ci si trova */
    var tema = TEMI[cs.bioma];
    if (tema) {
      if (r() < 0.45 + liv * 0.1) c.push(O.arma(tema[0], liv, null, Math.floor(r() * 1e9)));
      c.push({ id: tema[1], n: tema[1] === "bomba" || tema[1] === "latte" ? n(1, 3) : n(2, 3 + liv * 2) });
    }
    return c;
  };

  /* ============================================================
     IL CRAFTING — come nei giochi di esplorazione: ogni ricetta sta
     su un banco. Con le mani (C) si fanno le cose semplici, e prima
     di tutto il tavolo da lavoro; sul tavolo il legno, l'osso, la
     seta, i mobili e le prime armi; nella fornace il ferro, il vetro,
     i mattoni e le armi di metallo.
     ============================================================ */
  function ric(dove, cosa, n, costo) { return { dove: dove, it: { id: cosa, n: n || 1 }, costo: costo }; }
  function arm(dove, forma, liv, costo) { return { dove: dove, arma: { forma: forma, liv: liv }, it: O.arma(forma, liv, 0, 7), costo: costo }; }
  var RICETTE = O.RICETTE = [
    ric("mani", "tavolo da lavoro", 1, { legno: 8 }),
    ric("mani", "asse", 4, { legno: 1 }),
    ric("mani", "scala", 4, { legno: 2 }),
    ric("mani", "lumino", 3, { osso: 2 }),
    ric("lavoro", "porta", 1, { legno: 6 }),
    ric("lavoro", "cassa", 1, { legno: 8, ferro: 1 }),
    ric("lavoro", "tavolo", 1, { legno: 5 }),
    ric("lavoro", "sedia", 1, { legno: 3 }),
    ric("lavoro", "lanterna", 1, { ferro: 2, lumino: 1 }),
    ric("lavoro", "lampada", 1, { vetro: 1, ferro: 1, lumino: 1 }),
    ric("lavoro", "fornace", 1, { pietra: 20, legno: 4 }),
    ric("lavoro", "rampino", 1, { seta: 6, ferro: 6 }),
    ric("lavoro", "coltello", 10, { ferro: 2, legno: 1 }),
    ric("lavoro", "piccone di ferro", 1, { ferro: 12, legno: 4 }),
    arm("lavoro", "forbici", 1, { ferro: 4, osso: 6 }),
    arm("lavoro", "croce", 1, { legno: 4, ferro: 3 }),
    arm("lavoro", "fionda", 1, { legno: 4, seta: 2 }),
    arm("lavoro", "arco", 1, { osso: 10, seta: 3 }),
    arm("lavoro", "ombrello", 1, { seta: 6, ferro: 3 }),
    arm("lavoro", "gomma", 1, { osso: 8, seta: 4 }),
    ric("fornace", "vetro", 2, { cenere: 2 }),
    ric("fornace", "mattoni", 4, { "terra rossa": 2 }),
    ric("fornace", "marmo lavorato", 2, { marmo: 2 }),
    ric("fornace", "lamiera", 2, { ferro: 1 }),
    ric("fornace", "grata", 4, { ferro: 1 }),
    ric("fornace", "cemento", 4, { pietra: 2, cenere: 2 }),
    ric("fornace", "piastrelle", 4, { marmo: 1, smalto: 1 }),
    ric("fornace", "bomba", 3, { ferro: 1, osso: 2 }),
    ric("fornace", "piccone d'occhio", 1, { occhio: 10, ferro: 15 }),
    arm("fornace", "mazza", 2, { marmo: 6, ferro: 6 }),
    arm("fornace", "falce", 2, { ferro: 10, osso: 6 }),
    arm("fornace", "forchettone", 2, { ferro: 12 }),
    arm("fornace", "pistola", 2, { ferro: 8, vetro: 2 }),
    arm("fornace", "fucile", 2, { ferro: 14, latte: 2 }),
    arm("fornace", "cannone", 2, { ferro: 16, occhio: 3 }),
    arm("fornace", "lampadina", 2, { vetro: 4, occhio: 2 }),
    arm("fornace", "accendino", 2, { ferro: 6, lumino: 4 }),
    arm("fornace", "sputatela", 2, { seta: 10, occhio: 2 }),
    arm("fornace", "gomma", 2, { osso: 12, seta: 6, ferro: 4 })
  ];
  /* le ricette di un banco: il tavolo sa fare anche quelle delle mani */
  O.ricette = function (banco) {
    return RICETTE.filter(function (r) { return r.dove === banco || (banco === "lavoro" && r.dove === "mani"); });
  };
  O.fai = function (r) {
    if (!O.paga(r.costo)) return null;
    var it = r.arma ? O.arma(r.arma.forma, r.arma.liv, 0, Math.floor(Math.random() * 1e9)) : { id: r.it.id, n: r.it.n };
    return it;
  };

  /* ============================================================
     L'ARMERIA — l'armaiolo della città cambia le cose con le ossa
     ============================================================ */
  O.offerte = function (giorno) {
    var lista = [
      { it: { id: "piccone di ferro", n: 1 }, prezzo: { ferro: 15, osso: 10 } },
      { it: { id: "piccone d'occhio", n: 1 }, prezzo: { occhio: 12, ferro: 20 } },
      { it: { id: "rampino", n: 1 }, prezzo: { seta: 6, ferro: 6 } },
      { it: { id: "lumino", n: 10 }, prezzo: { osso: 4 } },
      { it: { id: "latte", n: 3 }, prezzo: { osso: 6 } },
      { it: { id: "bomba", n: 5 }, prezzo: { osso: 8, ferro: 2 } },
      { it: { id: "coltello", n: 15 }, prezzo: { ferro: 4 } },
      { it: { id: "cuore di cera", n: 1 }, prezzo: { occhio: 8, osso: 20 } },
      { it: { id: "lampadina rotta", n: 1 }, prezzo: { occhio: 6, ferro: 10 } }
    ];
    /* quattro armi che cambiano ogni giorno */
    var r = u.mulberry((giorno * 7331 + P.W.seme) >>> 0);
    for (var k = 0; k < 4; k++) {
      var liv = 1 + Math.floor(r() * 3) + (k === 3 ? 1 : 0);
      var a = O.arma(null, Math.min(4, liv), k === 3 ? 2 : null, Math.floor(r() * 1e9));
      var p = { osso: 8 + a.liv * 8 + a.rar * 12 };
      if (a.liv >= 2) p.ferro = a.liv * 4 + a.rar * 3;
      if (a.liv >= 3 || a.rar === 2) p.occhio = a.liv + a.rar * 2;
      lista.push({ it: a, prezzo: p });
    }
    return lista;
  };
  O.puoPagare = function (prezzo) {
    for (var k in prezzo) if (prezzo.hasOwnProperty(k) && O.conta(k) < prezzo[k]) return false;
    return true;
  };
  O.paga = function (prezzo) {
    if (!O.puoPagare(prezzo)) return false;
    for (var k in prezzo) if (prezzo.hasOwnProperty(k)) O.togli(k, prezzo[k]);
    return true;
  };

  /* ============================================================
     IL DISEGNO DELLE COSE
     Un'arma si disegna lungo +x, col manico in (0,0): chi la tiene
     ruota il foglio e la lama va dove guarda.
     ============================================================ */
  O.disegnaArma = function (c, forma, rar, s, t) {
    s = s || 1;
    c.save();
    c.scale(s, s);
    c.lineCap = "round"; c.lineJoin = "round";
    var lama = rar === 2 ? "#e8dcd0" : "#d8d4cc";
    switch (forma) {
      case "forbici":
        c.strokeStyle = "#2a2420"; c.lineWidth = 2.6;
        c.beginPath(); c.arc(2, -3, 3, 0, 6.3); c.stroke(); c.beginPath(); c.arc(2, 3, 3, 0, 6.3); c.stroke();
        c.strokeStyle = lama; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(5, -2); c.lineTo(22, 2); c.moveTo(5, 2); c.lineTo(22, -2); c.stroke();
        break;
      case "croce":
        c.strokeStyle = "#3a2a1a"; c.lineWidth = 3; c.beginPath(); c.moveTo(-2, 0); c.lineTo(8, 0); c.stroke();
        c.strokeStyle = "#c9a560"; c.beginPath(); c.moveTo(8, -6); c.lineTo(8, 6); c.stroke();
        c.strokeStyle = lama; c.lineWidth = 3.4; c.beginPath(); c.moveTo(9, 0); c.lineTo(34, 0); c.stroke();
        c.fillStyle = lama; c.beginPath(); c.moveTo(34, -1.7); c.lineTo(39, 0); c.lineTo(34, 1.7); c.fill();
        break;
      case "mazza":
        c.strokeStyle = "#3a2a1a"; c.lineWidth = 3; c.beginPath(); c.moveTo(-2, 0); c.lineTo(26, 0); c.stroke();
        c.fillStyle = "#d4ccbc"; c.fillRect(24, -8, 12, 16);
        c.strokeStyle = "rgba(90,80,70,0.7)"; c.lineWidth = 1; c.strokeRect(24, -8, 12, 16);
        c.strokeStyle = "rgba(150,20,20,0.7)"; c.beginPath(); c.moveTo(27, -8); c.lineTo(28, 4); c.stroke();
        break;
      case "falce":
        c.strokeStyle = "#2a1a12"; c.lineWidth = 3; c.beginPath(); c.moveTo(-2, 0); c.lineTo(36, 0); c.stroke();
        c.fillStyle = "#b8231c";
        c.beginPath(); c.moveTo(36, -1); c.quadraticCurveTo(30, -22, 10, -20); c.quadraticCurveTo(26, -16, 34, 2); c.fill();
        break;
      case "forchettone":
        c.strokeStyle = "#8a8478"; c.lineWidth = 2.6; c.beginPath(); c.moveTo(-2, 0); c.lineTo(44, 0); c.stroke();
        c.lineWidth = 1.8; c.beginPath();
        c.moveTo(44, -5); c.lineTo(44, 5);
        c.moveTo(44, -5); c.lineTo(56, -5); c.moveTo(44, 0); c.lineTo(57, 0); c.moveTo(44, 5); c.lineTo(56, 5); c.stroke();
        break;
      case "ombrello":
        c.strokeStyle = "#1a1616"; c.lineWidth = 2.4; c.beginPath(); c.moveTo(-3, 3); c.quadraticCurveTo(-4, 0, 0, 0); c.lineTo(30, 0); c.stroke();
        c.fillStyle = "#121010"; c.beginPath(); c.moveTo(30, 0); c.lineTo(8, -7); c.lineTo(8, 7); c.fill();
        break;
      case "gomma":
        c.fillStyle = "#c9c2d6"; c.fillRect(0, -5, 16, 10);
        c.fillStyle = "#6a7ab0"; c.fillRect(0, -5, 7, 10);
        break;
      case "pistola":
        c.fillStyle = "#3a6a9a"; c.fillRect(0, -3, 18, 6); c.fillRect(0, 2, 5, 8);
        c.fillStyle = "#e0d060"; c.fillRect(4, -6, 7, 3);
        c.fillStyle = "#9ad"; c.fillRect(18, -1.5, 4, 3);
        break;
      case "fionda":
        c.strokeStyle = "#4a3020"; c.lineWidth = 2.6;
        c.beginPath(); c.moveTo(0, 0); c.lineTo(10, 0); c.moveTo(10, 0); c.lineTo(18, -7); c.moveTo(10, 0); c.lineTo(18, 7); c.stroke();
        c.strokeStyle = "#a08060"; c.lineWidth = 1; c.beginPath(); c.moveTo(18, -7); c.lineTo(12, 0); c.lineTo(18, 7); c.stroke();
        break;
      case "fucile":
        c.fillStyle = "#e6e0d0"; c.fillRect(-2, -3, 34, 6);
        c.fillStyle = "#5a4030"; c.fillRect(-6, -2, 10, 8);
        c.fillStyle = "#222"; c.fillRect(30, -2, 10, 3);
        c.fillStyle = "#c22"; c.fillRect(12, -5, 6, 2);
        break;
      case "arco":
        c.strokeStyle = "#e6dcc4"; c.lineWidth = 3;
        c.beginPath(); c.arc(-6, 0, 18, -1.1, 1.1); c.stroke();
        c.strokeStyle = "rgba(230,230,220,0.7)"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(-6 + 18 * Math.cos(-1.1), 18 * Math.sin(-1.1)); c.lineTo(-6 + 18 * Math.cos(1.1), 18 * Math.sin(1.1)); c.stroke();
        break;
      case "cannone":
        c.fillStyle = "#1a1620"; c.fillRect(-4, -6, 34, 12);
        c.fillStyle = "#3a2c48"; c.fillRect(26, -7, 8, 14);
        c.fillStyle = "#6a4c88"; c.fillRect(4, -8, 6, 3);
        break;
      case "lampadina":
        c.fillStyle = "#3a3632"; c.fillRect(0, -3, 10, 6);
        var lg = c.createRadialGradient(17, 0, 1, 17, 0, 10);
        lg.addColorStop(0, "#fffbe8"); lg.addColorStop(0.6, "#ffe080"); lg.addColorStop(1, "rgba(255,220,120,0.2)");
        c.fillStyle = lg; c.beginPath(); c.arc(17, 0, 8, 0, 6.3); c.fill();
        break;
      case "sputatela":
        c.fillStyle = "#2a2226"; c.beginPath(); c.ellipse(10, 0, 12, 6, 0, 0, 6.3); c.fill();
        c.fillStyle = "#b01c18"; c.beginPath(); c.arc(8, -2, 2, 0, 6.3); c.arc(13, -2, 1.6, 0, 6.3); c.fill();
        c.strokeStyle = "rgba(230,226,215,0.6)"; c.lineWidth = 1; c.beginPath(); c.moveTo(22, 0); c.lineTo(28, 0); c.stroke();
        break;
      case "accendino":
        c.fillStyle = "#a01c18"; c.fillRect(0, -4, 10, 8);
        c.fillStyle = "#bbb"; c.fillRect(10, -4, 4, 8);
        c.fillStyle = "#ffb040"; c.beginPath(); c.ellipse(17, 0, 4, 2.5, 0, 0, 6.3); c.fill();
        break;
    }
    if (rar === 2) {
      /* la maledizione si vede: un alone rosso che respira */
      c.globalCompositeOperation = "lighter";
      c.fillStyle = "rgba(255,40,30," + (0.12 + 0.08 * Math.sin((t || 0) * 4)) + ")";
      c.beginPath(); c.ellipse(16, 0, 22, 9, 0, 0, 6.3); c.fill();
    }
    c.restore();
  };

  /* l'icona di un oggetto, dentro un quadrato di lato s */
  O.icona = function (c, it, x, y, s, t) {
    if (!it) return;
    var d = DEF[it.id];
    c.save();
    if (it.id === "arma") {
      c.translate(x + s * 0.18, y + s * 0.78);
      c.rotate(-0.75);
      var lung = { forchettone: 58, mazza: 38, croce: 40, falce: 40, fucile: 42, cannone: 36 }[it.forma] || 26;
      O.disegnaArma(c, it.forma, it.rar, (s * 1.0) / lung, t);
    } else if (d && d.blocco) {
      B.icona(c, d.blocco, x + s * 0.15, y + s * 0.15, s * 0.7);
    } else {
      var cx = x + s / 2, cy = y + s / 2, r = s * 0.28;
      c.lineCap = "round";
      switch (it.id) {
        case "osso":
          c.save(); c.translate(cx, cy); c.rotate(-0.6);
          c.fillStyle = "#e9e0c8"; c.fillRect(-r, -r * 0.22, r * 2, r * 0.44);
          c.beginPath(); c.arc(-r, -r * 0.25, r * 0.3, 0, 6.3); c.arc(-r, r * 0.25, r * 0.3, 0, 6.3); c.arc(r, -r * 0.25, r * 0.3, 0, 6.3); c.arc(r, r * 0.25, r * 0.3, 0, 6.3); c.fill();
          c.restore(); break;
        case "ferro":
          c.fillStyle = "#8a4a26"; c.beginPath(); c.moveTo(cx - r, cy + r * 0.6); c.lineTo(cx - r * 0.4, cy - r * 0.8); c.lineTo(cx + r, cy - r * 0.3); c.lineTo(cx + r * 0.6, cy + r * 0.8); c.fill();
          c.fillStyle = "#c46a2e"; c.fillRect(cx - r * 0.3, cy - r * 0.3, r * 0.5, r * 0.4); break;
        case "occhio":
          c.fillStyle = "#e8e2d2"; c.beginPath(); c.ellipse(cx, cy, r, r * 0.75, 0, 0, 6.3); c.fill();
          c.fillStyle = "#4f9a66"; c.beginPath(); c.arc(cx + 1, cy, r * 0.5, 0, 6.3); c.fill();
          c.fillStyle = "#000"; c.beginPath(); c.arc(cx + 1, cy, r * 0.22, 0, 6.3); c.fill(); break;
        case "lettera":
          c.fillStyle = "#e8e0c8"; c.fillRect(cx - r, cy - r * 0.65, r * 2, r * 1.3);
          c.strokeStyle = "#5a4a3a"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - r, cy - r * 0.65); c.lineTo(cx, cy + r * 0.1); c.lineTo(cx + r, cy - r * 0.65); c.stroke();
          c.fillStyle = "#b51e1a"; c.beginPath(); c.arc(cx, cy + r * 0.12, r * 0.22, 0, 6.3); c.fill(); break;
        case "seta":
          c.strokeStyle = "rgba(235,232,222,0.85)"; c.lineWidth = 1.2;
          for (var k = 0; k < 6; k++) { var a = k / 6 * 6.28; c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 1.2); c.stroke(); }
          c.beginPath(); c.arc(cx, cy, r * 0.5, 0, 6.3); c.arc(cx, cy, r, 0, 6.3); c.stroke(); break;
        case "piccone": case "piccone di ferro": case "piccone d'occhio":
          c.strokeStyle = "#4a3020"; c.lineWidth = s * 0.08;
          c.beginPath(); c.moveTo(cx - r, cy + r); c.lineTo(cx + r * 0.6, cy - r * 0.6); c.stroke();
          c.strokeStyle = it.id === "piccone" ? "#9a9488" : it.id === "piccone di ferro" ? "#c46a2e" : "#6fc08a";
          c.lineWidth = s * 0.09;
          c.beginPath(); c.moveTo(cx - r * 0.5, cy - r * 1.1); c.quadraticCurveTo(cx + r * 0.6, cy - r * 0.9, cx + r * 1.1, cy + r * 0.3); c.stroke(); break;
        case "rampino":
          c.strokeStyle = "rgba(235,232,222,0.9)"; c.lineWidth = 1.2;
          c.beginPath(); c.moveTo(cx - r, cy + r); c.quadraticCurveTo(cx, cy, cx + r * 0.5, cy - r * 0.6); c.stroke();
          c.strokeStyle = "#8a8478"; c.lineWidth = 2.4;
          c.beginPath(); c.moveTo(cx + r * 0.5, cy - r * 0.6); c.lineTo(cx + r, cy - r * 1.1); c.moveTo(cx + r * 0.5, cy - r * 0.6); c.lineTo(cx + r * 1.1, cy - r * 0.3); c.stroke(); break;
        case "latte andato":
          c.fillStyle = "#a9ad8a"; c.fillRect(cx - r * 0.5, cy - r * 0.4, r, r * 1.4);
          c.fillRect(cx - r * 0.22, cy - r * 0.9, r * 0.44, r * 0.6);
          c.fillStyle = "#4a4a2a"; c.fillRect(cx - r * 0.5, cy + r * 0.1, r, r * 0.3); break;
        case "latte":
          c.fillStyle = "#efe9da"; c.fillRect(cx - r * 0.5, cy - r * 0.4, r, r * 1.4);
          c.fillRect(cx - r * 0.22, cy - r * 0.9, r * 0.44, r * 0.6);
          c.fillStyle = "#b01c18"; c.fillRect(cx - r * 0.5, cy + r * 0.1, r, r * 0.3); break;
        case "cuore di cera":
          c.fillStyle = "#e8dcc0"; c.beginPath();
          c.moveTo(cx, cy + r); c.bezierCurveTo(cx - r * 1.6, cy - r * 0.2, cx - r * 0.6, cy - r * 1.3, cx, cy - r * 0.4);
          c.bezierCurveTo(cx + r * 0.6, cy - r * 1.3, cx + r * 1.6, cy - r * 0.2, cx, cy + r); c.fill();
          c.fillStyle = "#ffb050"; c.fillRect(cx - 1, cy - r * 1.2, 2, r * 0.5); break;
        case "lampadina rotta":
          c.fillStyle = "#e8e0b0"; c.beginPath(); c.arc(cx, cy - r * 0.2, r * 0.8, 0, 6.3); c.fill();
          c.fillStyle = "#555"; c.fillRect(cx - r * 0.35, cy + r * 0.5, r * 0.7, r * 0.5);
          c.strokeStyle = "#222"; c.lineWidth = 1; c.beginPath(); c.moveTo(cx - r * 0.5, cy - r * 0.6); c.lineTo(cx + r * 0.1, cy); c.lineTo(cx - r * 0.2, cy + r * 0.3); c.stroke(); break;
        case "bomba":
          c.fillStyle = "#16121c"; c.beginPath(); c.arc(cx, cy + r * 0.2, r * 0.8, 0, 6.3); c.fill();
          c.strokeStyle = "#a08060"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cx, cy - r * 0.6); c.quadraticCurveTo(cx + r * 0.4, cy - r * 1.1, cx + r * 0.8, cy - r); c.stroke();
          c.fillStyle = "#ffb040"; c.fillRect(cx + r * 0.7, cy - r * 1.15, 3, 3); break;
        case "coltello":
          c.save(); c.translate(cx, cy); c.rotate(-0.7);
          c.fillStyle = "#2a2420"; c.fillRect(-r, -2, r * 0.8, 4);
          c.fillStyle = "#d8d4cc"; c.fillRect(-r * 0.2, -2.5, r * 1.3, 5);
          c.restore(); break;
        default:
          c.fillStyle = "#888"; c.fillRect(cx - r * 0.5, cy - r * 0.5, r, r);
      }
    }
    c.restore();
  };
})(typeof window !== "undefined" ? window : globalThis);
