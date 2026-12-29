/* ============================================================
   IL PIANETA — LA GENTE DI LUCIDUS CITY (gente.js)
   Centoventi persone, nate dal seme del pianeta insieme alla città.
   Ognuna ha un nome, una faccia, una casa, un mestiere, i suoi
   orari, una cosa che ama e una che teme. Si alzano, lavorano,
   mangiano, dormono. Accendono la luce quando sono in casa e
   svegli. Parlano di te e di chi è sparito. Qualcuno chiede una mano.

   Come si muovono: ognuno, a ogni ora, ha un posto dove dovrebbe
   essere (programma). Chi è lontano dal coniglio non si vede e non
   cammina: si sa solo dov'è. Chi è vicino ha un corpo, e per andare
   dove deve va a piedi: la scala del palazzo fino a terra, la
   strada, la scala dell'altro palazzo. Le porte, la gente di città,
   le passa senza aprirle.

   I gatti stanno sui tetti, i cani in strada.
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, W = P.W, TS = P.TS, B = P.B, O = P.O, FX = P.FX;
  var GE = P.GE = {};

  /* ---- i nomi ------------------------------------------------ */
  var NOMI_F = ["Ada", "Bice", "Clelia", "Dora", "Elsa", "Fosca", "Gilda", "Irma", "Lina", "Mafalda", "Nella", "Olga",
    "Pia", "Rina", "Silvana", "Tosca", "Ugolina", "Vera", "Wanda", "Zita", "Agnese", "Bruna", "Carmela", "Delia",
    "Edda", "Filomena", "Gemma", "Iole", "Lucia", "Marta", "Nora", "Ornella", "Palmira", "Rosa", "Sara", "Teresa",
    "Velia", "Anita", "Caterina", "Ines"];
  var NOMI_M = ["Aldo", "Bruno", "Carlo", "Dante", "Ettore", "Fausto", "Gino", "Italo", "Lino", "Mario", "Nando", "Oreste",
    "Pietro", "Remo", "Sergio", "Tullio", "Ugo", "Vito", "Walter", "Zeno", "Amedeo", "Basilio", "Cesare", "Duilio",
    "Elio", "Franco", "Guido", "Ivo", "Libero", "Mirko", "Nino", "Ottavio", "Primo", "Renato", "Saverio", "Teo",
    "Valerio", "Arturo", "Cosimo", "Egidio"];
  var COGNOMI = ["Ferri", "Bassi", "Cenere", "Lunardi", "Marmi", "Neri", "Orsini", "Pace", "Rossi", "Sarti", "Tosi",
    "Vetri", "Zanni", "Amato", "Brina", "Corvi", "Donati", "Esposti", "Fumo", "Gatti", "Inchiostri", "Lanza",
    "Moro", "Nebbia", "Ombra", "Piombo", "Quaglia", "Ruggine", "Sereni", "Tarli", "Uccelli", "Valli", "Bianchi",
    "Candela", "Dolci", "Falchi", "Grigi", "Lumi", "Mancini", "Notte", "Pozzi", "Ricci", "Salici", "Tomba",
    "Venti", "Aloisi", "Barca", "Chiodi", "Fosco", "Morandi"];

  /* ---- le cose amate e le paure ------------------------------ */
  var AFFETTI = [
    "il pane del mattino, ancora caldo", "la radio di notte, quando passa la musica lenta", "il mare, quando è fermo",
    "le lettere di mia sorella, che abita oltre la palude", "il teatro: ci vado ogni volta che posso",
    "il mio gatto. Si chiama Bottone", "i tetti, al tramonto", "le fotografie di quando ero piccolo",
    "la neve di latte, anche se fa male", "le canzoni che cantava mia madre", "il treno della notte, quando passa",
    "il silenzio della biblioteca", "i bagni caldi, d'inverno", "il mio lavoro. Lo faccio bene",
    "la piazza della stazione, quando c'è il musicista", "i fiori del mercato", "chi mi aspetta a casa",
    "il cinema: il buio, e la luce che si muove", "le scale di marmo dei palazzi ricchi", "l'odore della pioggia sulla cenere",
    "il mio cane, che dorme sui miei piedi", "i libri che nessuno prende più", "le insegne, quando si accendono",
    "il vecchio orologio della piazza", "gli occhi verdi dell'occhio, la mattina", "un vestito che non metto mai"
  ];
  var PAURE = [
    "il terzo giorno", "le sagome della metro", "il buio delle cantine", "gli armadi aperti di notte",
    "che qualcuno bussi dopo mezzanotte", "l'occhio, quando si chiude", "il porto, l'acqua nera sotto le assi",
    "dimenticare i nomi", "il silenzio quando la radio si spegne", "le campane che suonano da sole",
    "i bambini che cantano per strada, di notte", "gli specchi delle case vuote", "il Bambino. Non lo nomino",
    "che spariscano anche i miei", "l'ascensore, quando si ferma fra due piani", "le scale che scendono e non finiscono",
    "le case dove non abita più nessuno", "il bambino che piange dove non va nessuno", "i treni vuoti", "i lampioni che si spengono uno a uno",
    "addormentarmi e non svegliarmi a casa", "il latte che diventa nero", "le voci nei tubi"
  ];

  /* ---- i mestieri: dove, quando, come ------------------------ */
  function M(f, m) { return { f: f, m: m }; }
  var ORARI = {
    fornaio: [4, 12.5], osteria: [11, 23.5], lattaio: [6, 13], negozio: [8.5, 19], bancarella: [7, 18.5],
    teatro: [15, 23.3], cinema: [16, 23.8], scuola: [8, 14], orfanotrofio: [6.5, 21], biblioteca: [9, 18],
    ospedale: [7.5, 19], ospedaleNotte: [19, 7.5], museo: [9, 17.5], bagni: [7, 20], obitorio: [8, 17],
    torre: [20, 6], torreGiorno: [9, 17], musica: [10, 19.5], pesca: [4.5, 11], porto: [7, 16],
    lampionaio: [16.5, 19.8], spazzino: [5, 10.5]
  };

  /* ---- i numeri a caso del seme ------------------------------ */
  var R = null;
  function caso(a, b) { return a + Math.floor(R() * (b - a + 1)); }
  function scegli(L) { return L[Math.floor(R() * L.length)]; }
  function mischia(L) { for (var i = L.length - 1; i > 0; i--) { var j = Math.floor(R() * (i + 1)); var t = L[i]; L[i] = L[j]; L[j] = t; } return L; }

  var C = null;          /* W.citta */
  var tutti = [];        /* le 120 persone */
  var spariti = [];
  var corpi = [];        /* chi ha un corpo, adesso, vicino al coniglio */
  var bestiole = [];     /* gatti e cani */
  var mem = { a: {}, m: {}, l: {}, g: {} };   /* amicizia, missioni, lettere, ultimo giorno */
  var oraH = 8, giorno = 1, tick = 0, chiacchiera = 0;
  var casaLuce = null, luogoLuce = {};

  /* ============================================================
     LA NASCITA DELLA GENTE (quando la città è nata)
     ============================================================ */
  function nasce() {
    C = W.citta;
    /* ogni città la sua gente, e i suoi ricordi */
    R = u.mulberry(W.seme * 31 + 4049 + (C.b.id === "citta" ? 0 : C.b.i * 7771));
    mem = memDi(C.b.id);
    tutti = []; spariti = []; corpi = []; bestiole = [];
    var lavori = [];
    function lavoro(m, posto, orario, extra) { var l = { m: m, posto: posto, orario: orario }; for (var k in extra) l[k] = extra[k]; lavori.push(l); return l; }
    function posto(x, y, posa, pal) { return { x: x, y: y, posa: posa || "in piedi", pal: pal == null ? -1 : pal }; }

    /* le botteghe */
    var MB = {
      sarto: M("sarta", "sarto"), barbiere: M("barbiera", "barbiere"), orologiaio: M("orologiaia", "orologiaio"),
      fornaio: M("fornaia", "fornaio"), osteria: M("ostessa", "oste"), lattaio: M("lattaia", "lattaio"),
      fioraia: M("fioraia", "fioraio"), radio: M("radiotecnica", "radiotecnico"), pescivendolo: M("pescivendola", "pescivendolo")
    };
    C.negozi.forEach(function (n) {
      var o = n.tipo === "fornaio" ? ORARI.fornaio : n.tipo === "osteria" ? ORARI.osteria : n.tipo === "lattaio" ? ORARI.lattaio : n.tipo === "pescivendolo" ? ORARI.bancarella : ORARI.negozio;
      var pal = n.pal;
      lavoro(MB[n.tipo], posto(n.banco, n.y, n.tipo === "sarto" ? "cuce" : "vende", pal), o, { dove: n.nome, negozio: n.i });
      if (n.tipo === "osteria" || n.tipo === "fornaio") lavoro(MB[n.tipo], posto(n.banco + (n.banco > n.x0 + 3 ? -2 : 2), n.y, "vende", pal), o, { dove: n.nome, negozio: n.i });
    });
    /* le bancarelle del mercato */
    C.bancarelle.forEach(function (b) { lavoro(M("venditrice", "venditore"), posto(b.x, b.y, "vende"), ORARI.bancarella, { dove: "il mercato" }); });
    /* i luoghi */
    var LL = C.luoghi;
    function aLuogo(id, m, k, orario, posa) {
      var L = LL[id]; if (!L) return;
      var p = L.lavoro[k % L.lavoro.length];
      lavoro(m, posto(p.x, p.y, posa || p.posa, L.pal), orario, { dove: L.nome, luogo: id });
    }
    aLuogo("teatro", M("attrice", "attore"), 0, ORARI.teatro, "recita");
    aLuogo("teatro", M("attrice", "attore"), 1, ORARI.teatro, "recita");
    aLuogo("teatro", M("maschera", "maschera"), 2, ORARI.teatro);
    aLuogo("cinema", M("proiezionista", "proiezionista"), 0, ORARI.cinema);
    aLuogo("cinema", M("bigliettaia", "bigliettaio"), 1, ORARI.cinema);
    aLuogo("scuola", M("maestra", "maestro"), 0, ORARI.scuola);
    aLuogo("scuola", M("maestra", "maestro"), 1, ORARI.scuola);
    aLuogo("orfanotrofio", M("direttrice", "direttore"), 0, ORARI.orfanotrofio);
    aLuogo("biblioteca", M("bibliotecaria", "bibliotecario"), 0, ORARI.biblioteca, "legge");
    aLuogo("ospedale", M("dottoressa", "dottore"), 0, ORARI.ospedale);
    aLuogo("ospedale", M("infermiera", "infermiere"), 1, ORARI.ospedale);
    aLuogo("ospedale", M("infermiera", "infermiere"), 2, ORARI.ospedaleNotte);
    aLuogo("museo", M("custode", "custode"), 0, ORARI.museo);
    aLuogo("bagni", M("bagnina", "bagnino"), 0, ORARI.bagni);
    aLuogo("obitorio", M("medica dei morti", "medico dei morti"), 0, ORARI.obitorio);
    aLuogo("torre", M("guardiana della torre", "guardiano della torre"), 0, ORARI.torre);
    aLuogo("torre", M("guida della torre", "guida della torre"), 0, ORARI.torreGiorno);
    /* la strada */
    C.strada.forEach(function (s) {
      if (s.tipo === "musica") lavoro(M("musicista", "musicista"), posto(s.x, s.y, "suona"), ORARI.musica, { dove: "la strada", strumento: R() < 0.5 ? "fisarmonica" : "violino" });
      if (s.tipo === "porto") lavoro(M("pescatrice", "pescatore"), posto(s.x, s.y, "pesca"), ORARI.pesca, { dove: "il porto" });
    });
    C.porto.magazzini.forEach(function (m) {
      lavoro(M("scaricatrice", "scaricatore"), posto(m.x, m.y, "lavora"), ORARI.porto, { dove: "il porto" });
      lavoro(M("scaricatrice", "scaricatore"), posto(m.x + 3, m.y, "lavora"), ORARI.porto, { dove: "il porto" });
    });
    var lamp = lavoro(M("lampionaia", "lampionaio"), posto(C.lanterne.length ? C.lanterne[0].x : C.x0 + 20, W.alto[u.giraT(C.x0 + 20)], "accende"), ORARI.lampionaio, { dove: "le strade", lampionaio: true });
    lavoro(M("spazzina", "spazzino"), posto(C.piazza.x0, W.alto[u.giraT(C.piazza.x0)], "spazza"), ORARI.spazzino, { dove: "le strade", spazzino: true });
    void lamp;
    mischia(lavori);

    /* le case: chi ci abita. Qualcuna resta vuota: chi c'era è sparito */
    var ordine = mischia(C.case.map(function (a) { return a.i; }));
    var vuote = ordine.splice(0, 12);
    var nid = 0;
    function persona(f, eta, casa, k) {
      var p = {
        id: nid++, f: f, eta: eta, casa: casa, k: k,
        nome: f ? scegli(NOMI_F) : scegli(NOMI_M), cognome: null,
        faccia: faccia(f, eta), ofs: (R() - 0.5) * 1.4, svago: caso(0, 5),
        affetto: scegli(AFFETTI), paura: scegli(PAURE), lavoro: null, missione: null
      };
      tutti.push(p);
      return p;
    }
    var bambini = [];
    for (var i = 0; i < ordine.length && tutti.length < 114; i++) {
      var a = C.case[ordine[i]];
      var cognome = scegli(COGNOMI);
      var n = a.povera ? caso(1, 3) : a.ricca ? caso(1, 2) : caso(1, 3);
      for (var k = 0; k < n && tutti.length < 114; k++) {
        var eta = k === 2 ? "bambino" : R() < 0.18 ? "vecchio" : "adulto";
        if (k === 1 && R() < 0.3) eta = "bambino";
        var p = persona(k === 0 ? R() < 0.5 : !tutti[tutti.length - 1].f, eta, a.i, k);
        p.cognome = cognome;
        if (eta === "bambino") bambini.push(p);
        a.abitanti.push(p.id);
      }
    }
    /* gli orfani: dormono all'orfanotrofio */
    var orf = LL.orfanotrofio;
    if (orf) for (i = 0; i < 6; i++) {
      var o = persona(R() < 0.5, "bambino", -1, i);
      o.cognome = null; o.orfano = true;
      bambini.push(o);
    }
    /* i mestieri agli adulti */
    var adulti = tutti.filter(function (p) { return p.eta === "adulto"; });
    for (i = 0; i < adulti.length && i < lavori.length; i++) adulti[i].lavoro = lavori[i];
    /* chi resta senza lavoro: lo cerca, o fa la casa */
    /* gli spariti: le case vuote, e chi ci abitava */
    vuote.forEach(function (ci) {
      var f = R() < 0.5;
      spariti.push({
        nome: f ? scegli(NOMI_F) : scegli(NOMI_M), cognome: scegli(COGNOMI), f: f, casa: ci,
        mestiere: scegli([M("sarta", "sarto"), M("maestra", "maestro"), M("infermiera", "infermiere"), M("fornaia", "fornaio"), M("pescatrice", "pescatore"), M("musicista", "musicista"), M("bambina", "bambino"), M("lavandaia", "lavandaio")]),
        visto: scegli(["ai bagni pubblici", "sulla banchina della metro", "al porto, sul pontile", "sui tetti dei vicoli", "davanti all'obitorio", "in fila al cinema", "sulle scale della torre", "al mercato, coi fiori in mano", "in piazza, sotto l'orologio"]),
        quando: scegli(["tre giorni fa", "la settimana scorsa", "martedì", "la notte del treno vuoto", "prima della neve", "un giorno di sole"])
      });
    });
    /* le missioni */
    tutti.forEach(function (p) {
      if (p.eta === "bambino" || R() > 0.4) return;
      if (R() < 0.5) {
        var cose = [["ferro", 4], ["seta", 3], ["occhio", 1], ["latte", 1], ["fungo", 3], ["legno", 10], ["vetro", 4], ["lampada", 1]];
        var c = scegli(cose);
        p.missione = { tipo: "porta", cosa: c[0], n: c[1], premio: 4 + caso(0, 4) * 2 + c[1] };
      } else {
        var a2 = scegli(tutti);
        if (a2 !== p && a2.eta !== "bambino") p.missione = { tipo: "lettera", a: a2.id, premio: 6 + caso(0, 5) };
      }
    });
    /* le lampade dei luoghi e delle botteghe: si cercano nei muri */
    C.pal.forEach(function (pal) {
      pal.lampade = [];
      if (!pal.luogo && !negozioDi(pal.i)) return;
      for (var x = pal.x0 + 1; x < pal.x0 + pal.w - 1; x++) for (var y = pal.top + 1; y < pal.h; y++) if (W.fg(x, y) === 66 || W.fg(x, y) === 48) pal.lampade.push({ x: x, y: y });
    });
    casaLuce = new Uint8Array(C.case.length);
    C.gente = true;
  }
  function negozioDi(pi) { for (var k = 0; k < C.negozi.length; k++) if (C.negozi[k].pal === pi) return C.negozi[k]; return null; }

  /* LA FACCIA: la pelle, i capelli, il cappello, il cappotto */
  var PELLI = ["#ecdccc", "#dcc4a8", "#c49e7e", "#94694c", "#664632", "#f1e8de"];
  var CAPELLI = ["#151313", "#2e1e14", "#5a3a22", "#7a7468", "#d8d0c0", "#6a2216", "#a07a48"];
  var CAPPOTTI = ["#26262c", "#3a2c24", "#4a1a18", "#1e2a2a", "#3a3a2a", "#4e463e", "#22222a", "#5e4e32", "#2c1e2a", "#6a1c1a"];
  function faccia(f, eta) {
    return {
      pelle: scegli(PELLI), capelli: eta === "vecchio" ? scegli(["#d8d0c0", "#a8a094", "#7a7468"]) : scegli(CAPELLI),
      lunghi: f ? R() < 0.7 : R() < 0.1, cappello: eta === "bambino" ? (R() < 0.2 ? 2 : 0) : scegli([0, 0, 0, 1, 2, 3, 4]),
      cappotto: scegli(CAPPOTTI), sciarpa: R() < 0.3 ? scegli(["#b51e1a", "#d8d0b8", "#3a5a4a"]) : null,
      barba: !f && eta !== "bambino" && R() < 0.3, occhiali: R() < 0.15, alto: eta === "bambino" ? 0.68 : 0.92 + R() * 0.16,
      gonna: f && R() < 0.6
    };
  }

  /* ============================================================
     IL PROGRAMMA: dove dovrebbe essere, a quest'ora
     ============================================================ */
  function nella(h, a, b) { return a <= b ? h >= a && h < b : h >= a || h < b; }
  function aCasa(p, posa, att) {
    if (p.orfano) {
      var L = C.luoghi.orfanotrofio;
      if (posa === "dorme" && L.letti && L.letti.length) { var lt = L.letti[p.k % L.letti.length]; return { pal: L.pal, x: lt.x, y: lt.y, posa: "dorme", att: "dorme" }; }
      var po = L.posti[p.k % L.posti.length];
      return { pal: L.pal, x: po.x + (p.k % 2), y: po.y, posa: posa === "mangia" ? "seduto" : "in piedi", att: att || "casa" };
    }
    var a = C.case[p.casa];
    if (posa === "dorme") {
      var xl = a.letti.length ? a.letti[Math.min(a.letti.length - 1, p.k >> 1)] : a.letto;
      return { pal: a.pal, x: xl, y: a.y, posa: "dorme", att: "dorme", letto: true, casa: a.i };
    }
    if (posa === "mangia") {
      var xs = a.sedie.length ? a.sedie[p.k % a.sedie.length] : a.tavolo;
      return { pal: a.pal, x: xs, y: a.y, posa: a.sedie.length ? "seduto" : "in piedi", att: "mangia", casa: a.i };
    }
    var span = Math.max(1, a.x1 - a.x0 - 1);
    return { pal: a.pal, x: a.x0 + 1 + ((p.id * 3 + giorno) % span), y: a.y, posa: "in piedi", att: "casa", casa: a.i };
  }
  function aLavoro(p, att) {
    var l = p.lavoro, ps = l.posto;
    if (l.lampionaio) {
      /* va da una lanterna all'altra, da ovest a est */
      var n = C.lanterne.length, k = Math.min(n - 1, Math.floor(progressoLanterne() * n));
      var la = C.lanterne[Math.max(0, k)];
      return { pal: -1, x: la.x - 1, y: la.y + 5, posa: "accende", att: "lavora" };
    }
    if (l.spazzino) {
      var t = (oraH - l.orario[0]) / (l.orario[1] - l.orario[0]);
      var span = C.x1 - C.x0 - 80;
      var xx = C.x0 + 20 + Math.floor(span * (t < 0.5 ? t * 2 : 2 - t * 2));
      if (C.edificio[xx - C.x0] >= 0) { var pal = C.pal[C.edificio[xx - C.x0]]; xx = pal.x0 - 1; }
      return { pal: -1, x: xx, y: W.alto[u.giraT(xx)], posa: "spazza", att: "lavora" };
    }
    return { pal: ps.pal, x: ps.x, y: ps.y, posa: att === "mangia" ? "in piedi" : ps.posa, att: "lavora" };
  }
  function svago(p) {
    /* il giorno del mercato si va tutti al mercato dei neon */
    if (P.SE && P.SE.fase() === "mercato" && p.id % 5 !== 0) {
      var ms = stradaMercato();
      if (ms.length) { var xm = ms[(p.id * 7 + giorno) % ms.length]; return { pal: -1, x: xm, y: W.alto[u.giraT(xm)], posa: p.id % 4 === 0 ? "guarda" : "in piedi", att: "svago" }; }
    }
    var LL = C.luoghi, ch = (p.svago + giorno) % 6;
    var L = ch === 0 ? LL.bagni : ch === 1 ? LL.museo : ch === 2 ? LL.biblioteca : null;
    if (L && L.posti.length && nella(oraH, L.apre * 24, L.chiude * 24)) {
      var po = L.posti[p.id % L.posti.length];
      return { pal: L.pal, x: po.x, y: po.y, posa: po.posa, att: "svago" };
    }
    if (ch === 3 && C.porto.pontile) { var x = C.porto.pontile.x0 + 2 + (p.id * 7) % Math.max(1, C.porto.pontile.x1 - C.porto.pontile.x0 - 4); return { pal: -1, x: x, y: W.alto[u.giraT(x)], posa: "guarda", att: "svago" }; }
    var pan = C.strada.filter(function (s) { return s.tipo === "panchina"; });
    if (ch === 4 && pan.length) { var s = pan[p.id % pan.length]; return { pal: -1, x: s.x, y: s.y, posa: "seduto", att: "svago" }; }
    if (ch === 5) {
      /* la piazza: di qua o di là dalla discesa della metro */
      var fx = W.fermate[C.b.i].x0, sx = [], q;
      for (q = C.piazza.x0 + 2; q < fx - 2; q++) sx.push(q);
      for (q = fx + 17; q < C.piazza.x1 - 1; q++) sx.push(q);
      var x2 = sx[(p.id * 5) % sx.length];
      return { pal: -1, x: x2, y: W.alto[u.giraT(x2)], posa: "in piedi", att: "svago" };
    }
    /* altrimenti: sotto casa, a guardare la strada */
    var pc = p.orfano ? C.pal[C.luoghi.orfanotrofio.pal] : C.pal[C.case[p.casa].pal];
    var x3 = p.id % 2 ? pc.x0 - 1 - (p.k % 2) : pc.x0 + pc.w + (p.k % 2);
    if (C.edificio[u.giraT(x3) - C.x0] >= 0) x3 = p.id % 2 ? pc.x0 - 1 : pc.x0 + pc.w;
    return { pal: -1, x: x3, y: W.alto[u.giraT(x3)], posa: "in piedi", att: "svago" };
  }
  /* le colonne di strada del mercato (non dentro i palazzi) */
  function stradaMercato() {
    if (C.stradaMercato) return C.stradaMercato;
    var q = null, L = [];
    C.quartieri.forEach(function (qq) { if (qq.id === "mercato") q = qq; });
    if (q) for (var x = q.x0 + 2; x < q.x1 - 2; x++) if (C.edificio[x - C.x0] < 0 && !W.fg(x, W.alto[u.giraT(x)] - 1)) L.push(x);
    return (C.stradaMercato = L);
  }
  function seraFuori(p) {
    /* la sera, chi ama il teatro o il cinema ci va */
    var L = (p.svago % 2 ? C.luoghi.teatro : C.luoghi.cinema);
    if (!L || !L.posti.length) return null;
    var po = L.posti[p.id % L.posti.length];
    return { pal: L.pal, x: po.x, y: po.y, posa: "seduto", att: "svago" };
  }
  function programma(p) {
    /* la settimana (settimana.js): chi è stato preso non è da nessuna
       parte; il giorno delle porte, la sera, tutti in casa */
    if (P.SE) { var se = P.SE.programma(p, oraH, aCasa); if (se !== undefined) return se; }
    var h = (oraH - p.ofs * 0.5 + 24) % 24;
    /* la sirena, o Gabriele in città: tutti a casa, chiusi dentro */
    if (rifugio) return aCasa(p, nella(h, 22.5, 6) ? "dorme" : "casa", "rifugio");
    if (p.eta === "bambino") {
      if (nella(h, 21, 7.3)) return aCasa(p, "dorme");
      if (nella(h, 7.3, 8)) return aCasa(p, "mangia");
      if (nella(h, 8.3, 13) && C.luoghi.scuola) { var Ls = C.luoghi.scuola, ps = Ls.posti[p.id % Ls.posti.length]; return { pal: Ls.pal, x: ps.x, y: ps.y, posa: "seduto", att: "scuola" }; }
      if (nella(h, 13, 14)) return aCasa(p, "mangia");
      if (nella(h, 14, 18.5)) { var gx = (p.orfano ? C.luoghi.orfanotrofio.x1 + 3 : C.case[p.casa] ? C.pal[C.case[p.casa].pal].x0 - 2 : C.piazza.x0) + (p.id % 3); return { pal: -1, x: gx, y: W.alto[u.giraT(gx)], posa: "gioca", att: "gioca" }; }
      if (nella(h, 19.5, 20.5)) return aCasa(p, "mangia");
      return aCasa(p, "casa");
    }
    var l = p.lavoro;
    if (l) {
      var notte = l.orario[0] > l.orario[1];
      if (notte) {
        if (nella(h, l.orario[0], l.orario[1])) return aLavoro(p);
        if (nella(h, 8, 16)) return aCasa(p, "dorme");
        if (nella(h, 17, 18)) return aCasa(p, "mangia");
        return aCasa(p, "casa");
      }
      var sveglia = Math.max(3.5, l.orario[0] - 1.3), letto = l.lampionaio ? 1.5 : l.orario[1] > 22 ? 1 : 23;
      if (nella(h, letto, sveglia)) return aCasa(p, "dorme");
      if (nella(h, sveglia, sveglia + 0.7)) return aCasa(p, "mangia");
      if (l.lampionaio) {
        if (nella(h, l.orario[0], l.orario[1])) return aLavoro(p);
        if (nella(h, 5.6, 6.8)) return aLavoro(p);
      } else if (nella(h, l.orario[0], l.orario[1])) return aLavoro(p, nella(h, 12.5, 13.3) ? "mangia" : null);
      if (nella(h, 20, 21) && l.orario[1] < 20) return aCasa(p, "mangia");
      if (nella(h, 21, 23.5) && l.orario[1] < 20 && (p.svago === 1 || p.svago === 4)) { var sf = seraFuori(p); if (sf) return sf; }
      if (h > l.orario[1] && h < 20 && l.orario[1] < 20) return svago(p);
      return aCasa(p, "casa");
    }
    /* chi non lavora (i vecchi, chi cerca lavoro) */
    if (nella(h, 22, 6.5)) return aCasa(p, "dorme");
    if (nella(h, 6.5, 7.5) || nella(h, 12.5, 13.5) || nella(h, 19.5, 20.5)) return aCasa(p, "mangia");
    if (nella(h, 9, 12) || nella(h, 15, 18.5)) return svago(p);
    if (nella(h, 20.5, 22) && p.svago === 1) { var s2 = seraFuori(p); if (s2) return s2; }
    return aCasa(p, "casa");
  }
  function progressoLanterne() {
    var a = ORARI.lampionaio[0] + 0.8, b = ORARI.lampionaio[1];
    if (oraH >= 5.6 && oraH < 6.8) return (oraH - 5.6) / 1.2;
    return Math.max(0, Math.min(1, (oraH - a) / (b - a)));
  }
  /* la lanterna k è accesa? Il lampionaio le accende la sera e le
     spegne all'alba, nello stesso ordine */
  function lanternaAccesa(k) {
    var n = C.lanterne.length, f = k / n;
    var a = ORARI.lampionaio[0] + 0.8, b = ORARI.lampionaio[1];
    var sera = a + f * (b - a), alba = 5.6 + f * 1.2;
    if (P.SE && P.SE.lanternaSpenta(k)) return false;
    return oraH >= sera || oraH < alba;
  }

  /* ============================================================
     LA STRADA FRA DUE POSTI (sempre a piedi)
     ============================================================ */
  function terraDi(pal) { return pal >= 0 ? C.pal[pal].h : null; }
  function rotta(da, a) {
    var pts = [];
    var stesso = da.pal === a.pal && Math.abs(da.y - a.y) <= 1;
    if (stesso) return [a];
    if (da.pal >= 0 && da.pal === a.pal) {
      var pl = C.pal[da.pal];
      if (pl.xs >= 0) { pts.push({ x: pl.xs, y: da.y, pal: da.pal }); pts.push({ x: pl.xs, y: a.y, pal: da.pal, sale: true }); }
      pts.push(a);
      return pts;
    }
    if (da.pal >= 0) {
      var p0 = C.pal[da.pal];
      if (Math.abs(da.y - p0.h) > 1 && p0.xs >= 0) { pts.push({ x: p0.xs, y: da.y, pal: da.pal }); pts.push({ x: p0.xs, y: p0.h, pal: da.pal, sale: true }); }
      /* fuori dalla porta più vicina alla meta */
      var verso = u.dxT(p0.x0 + (p0.w >> 1), a.x) > 0;
      var xp = verso ? p0.x0 + p0.w : p0.x0 - 1;
      pts.push({ x: xp, y: W.alto[u.giraT(xp)], pal: -1 });
    }
    if (a.pal >= 0) {
      var p1 = C.pal[a.pal];
      var dalla = u.dxT(p1.x0 + (p1.w >> 1), (pts.length ? pts[pts.length - 1].x : da.x)) > 0;
      var xe = dalla ? p1.x0 + p1.w : p1.x0 - 1;
      pts.push({ x: xe, y: W.alto[u.giraT(xe)], pal: -1 });
      if (Math.abs(a.y - p1.h) > 1 && p1.xs >= 0) { pts.push({ x: p1.xs, y: p1.h, pal: a.pal }); pts.push({ x: p1.xs, y: a.y, pal: a.pal, sale: true }); }
    }
    pts.push(a);
    return pts;
  }

  /* ============================================================
     I CORPI: chi è vicino al coniglio
     ============================================================ */
  var VICINO = 64, LONTANO = 78;
  function corpoDi(p) { for (var i = 0; i < corpi.length; i++) if (corpi[i].p === p) return corpi[i]; return null; }
  function nasceCorpo(p, m) {
    var e = {
      p: p, x: m.x * TS + TS / 2, y: m.y * TS, pal: m.pal, yT: m.y, meta: m, chiave: chiave(m), rotta: [],
      posa: m.posa, dir: p.id % 2 ? 1 : -1, passo: 0, h: Math.round(46 * p.faccia.alto), morto: false, detto: 0, fermo: 0
    };
    if (m.posa === "dorme") e.x = m.x * TS + 9;
    corpi.push(e);
    return e;
  }
  function chiave(m) { return m.pal + ":" + m.x + ":" + m.y + ":" + m.posa; }

  function muovi(e, dt) {
    var m = programma(e.p);
    if (!m) return false;
    var k = chiave(m);
    if (k !== e.chiave) {
      e.chiave = k; e.meta = m;
      e.rotta = rotta({ x: Math.round(e.x / TS - 0.5), y: e.yT, pal: e.pal }, m);
      if (e.posa === "dorme" || e.posa === "seduto") e.posa = "in piedi";
    }
    if (e.parla > 0) { e.parla -= dt; e.dir = u.dxPx(e.x, P.C.x) > 0 ? 1 : -1; if (e.posa === "dorme") return; e.posa = e.posaFerma || "in piedi"; return; }
    if (!e.rotta.length) { e.posa = e.meta.posa; return; }
    var w = e.rotta[0];
    var tx = w.x * TS + TS / 2, ty = w.y * TS;
    if (w.posa === "dorme") tx = w.x * TS + 9;
    var vel = (e.p.eta === "bambino" ? 52 : e.p.eta === "vecchio" ? 30 : 40) * dt;
    var dx = u.dxPx(e.x, tx);
    if (Math.abs(e.y - ty) > 1 && Math.abs(dx) < 2) {
      /* la scala a pioli */
      e.posa = "scala";
      e.y += Math.sign(ty - e.y) * Math.min(Math.abs(ty - e.y), vel * 1.1);
      e.passo += dt * 6;
      if (Math.abs(e.y - ty) <= 1) { e.y = ty; e.yT = w.y; e.pal = w.pal; }
      return;
    }
    if (Math.abs(dx) > 1) {
      e.posa = "cammina";
      e.dir = dx > 0 ? 1 : -1;
      e.x += Math.sign(dx) * Math.min(Math.abs(dx), vel);
      e.passo += dt * 8;
      /* in strada il selciato può salire o scendere di un blocco */
      if (w.pal < 0 || e.pal < 0) {
        var ttx = Math.floor(u.giraPx(e.x) / TS);
        var ya = W.alto[u.giraT(ttx)];
        if (C.edificio[u.giraT(ttx) - C.x0] < 0 || e.pal < 0) { e.y += (ya * TS - e.y) * Math.min(1, dt * 10); e.yT = ya; }
      }
      if (Math.abs(e.y - ty) <= 1.5 && Math.abs(ty - e.y) > 0 && Math.abs(dx) < 30) e.y += (ty - e.y) * Math.min(1, dt * 8);
      return;
    }
    e.x = u.giraPx(tx); e.y = ty; e.yT = w.y; e.pal = w.pal;
    e.rotta.shift();
    if (!e.rotta.length) e.posa = e.meta.posa;
  }

  /* ============================================================
     LA PAURA: chi vede un pericolo scappa
     Il pericolo: Gabriele (primogenito.js), il ragno colossale
     dell'assedio, lui della notte delle porte, i mostri entrati in
     città, e tu, se hai appena fatto male a qualcuno.
     In strada si corre via, lungo il selciato, fino al bordo della
     città; in casa ci si inginocchia e si trema. Passata la paura, si
     riprende la strada da dove si è (la rotta si rifà da lì).
     ============================================================ */
  var spaventi = [], pericoli = [], tPer = 0, tGrido = 0, rifugio = false;
  var GRIDA = {
    Gabriele: ["è Gabriele!", "il bambino nero!", "non guardatelo!", "scappate!", "mangia la gente!", "a casa, presto!"],
    angelo: ["l'angelo!", "ha le ali!", "gli occhi, sulle ali!", "Dio mio!", "scappate!"],
    colosso: ["il ragno!", "ai rifugi!", "scappate!", "crolla tutto!", "via, via!"],
    te: ["è lui!", "non farmi male!", "assassino!", "scappate!", "aiuto!"],
    mostro: ["un mostro!", "aiuto!", "via di qui!", "chiamate i soldati!"]
  };
  GE.spavento = function (x, y, r, sec, segui) { spaventi.push({ x: x, y: y, r: r, t: sec || 10, segui: !!segui }); };
  GE.pericoli = function () { return pericoli; };
  function cercaPericoli(dt) {
    for (var i = spaventi.length - 1; i >= 0; i--) { spaventi[i].t -= dt; if (spaventi[i].t <= 0) spaventi.splice(i, 1); }
    tPer -= dt;
    if (tPer > 0) return;
    tPer = 0.2;
    pericoli.length = 0;
    var me = P.C, AS = P.AS, g = P.PG && P.PG.pericolo ? P.PG.pericolo() : null;
    if (g) pericoli.push({ x: g.x, y: g.y, r: g.r, chi: P.PG.forma && P.PG.forma() >= 0.6 ? "angelo" : "Gabriele" });
    if (AS && AS.colosso && !AS.colosso.morto) pericoli.push({ x: AS.colosso.x, y: AS.colosso.y, r: 46 * TS, chi: "colosso" });
    var bb = P.SE && P.SE.vivo ? P.SE.vivo() : null;
    if (bb && bb.alfa > 0.3) pericoli.push({ x: bb.x, y: bb.y, r: 18 * TS, chi: "mostro" });
    if (P.BE) P.BE.tutti.forEach(function (q) {
      var s = q.s;
      if (q.vita <= 0 || q.morto || s.amico || s.neutro || s.citta || s.innocuo || s.boss) return;
      if (q.specie === "poliziotto" || q.specie === "primogenito" || q.specie === "colosso") return;
      pericoli.push({ x: q.x, y: q.y, r: (s.pesante ? 14 : 9) * TS, chi: "mostro" });
    });
    spaventi.forEach(function (s) { pericoli.push(s.segui ? { x: me.x, y: me.y, r: s.r, chi: "te" } : { x: s.x, y: s.y, r: s.r, chi: "mostro" }); });
    if (AS && AS.ira && AS.ira()) pericoli.push({ x: me.x, y: me.y, r: 7 * TS, chi: "te" });
    /* in casa: la sirena, o Gabriele dentro la città */
    var dentro = g && Math.abs(u.dxT(Math.floor(g.x / TS), (C.x0 + C.x1) >> 1)) < (C.b.w >> 1) + 12;
    rifugio = !!((AS && AS.allarme && AS.allarme()) || dentro);
  }
  function pericoloPer(e) {
    var best = null, bd = 1e9;
    for (var i = 0; i < pericoli.length; i++) {
      var q = pericoli[i], d = Math.abs(u.dxPx(q.x, e.x));
      if (d > q.r || Math.abs(q.y - e.y) > 10 * TS + q.r * 0.25) continue;
      if (d / q.r < bd) { bd = d / q.r; best = q; }
    }
    return best;
  }
  /* vero se la paura ha deciso cosa fa, adesso (e muovi non serve) */
  function paura(e, dt) {
    if (e.posa === "scala" && !(e.paura > 0)) return false;     /* chi è sulla scala finisce la scala */
    var q = pericoloPer(e);
    if (q && !(e.posa === "dorme" && Math.abs(u.dxPx(q.x, e.x)) > q.r * 0.4)) {
      e.paura = 1.6 + Math.random() * 1.2; e.daX = q.x;
      if (!e.spaventato) {
        e.spaventato = 1; e.parla = 0;
        if (tGrido <= 0 && FX.parla) { tGrido = 0.45; FX.parla(e, scegliA(GRIDA[q.chi] || GRIDA.mostro), 1.8); }
      }
    }
    if (!(e.paura > 0)) {
      if (e.spaventato) { e.spaventato = 0; e.chiave = null; e.rotta = []; }
      return false;
    }
    e.paura -= dt;
    var via = u.dxPx(e.daX, e.x) >= 0 ? 1 : -1;
    /* in casa (o in un palazzo): in ginocchio, la faccia al muro */
    if (e.pal >= 0) { e.posa = "prega"; e.dir = via; return true; }
    /* in strada: si corre via */
    var v = e.p.eta === "bambino" ? 118 : e.p.eta === "vecchio" ? 66 : 122;
    var nx = u.giraPx(e.x + via * v * dt), col = u.giraT(Math.floor(nx / TS)), k = u.dxT(C.x0, col);
    if (k < 3 || k > C.b.w - 4) { e.posa = "prega"; e.dir = -via; return true; }   /* il bordo: più in là non si va */
    e.x = nx; e.dir = via; e.posa = "scappa";
    e.passo += dt * 15;
    var ya = W.alto[col];
    e.y += (ya * TS - e.y) * Math.min(1, dt * 12); e.yT = ya; e.pal = -1;
    return true;
  }

  /* ============================================================
     IL PASSO: le ore, i corpi, le luci
     ============================================================ */
  GE.passo = function (dt, stato) {
    if (!W.citta || !W.citta.pronta) { corpi.length = 0; bestiole.length = 0; return; }
    if (C !== W.citta || !C.gente) nasce();
    oraH = stato.ora * 24; giorno = stato.giorno;
    var me = P.C, tx = Math.floor(me.x / TS);
    var vicino = Math.abs(u.dxT(tx, (C.x0 + C.x1) >> 1)) < (C.b.w >> 1) + VICINO;
    tick -= dt;
    if (tick <= 0) {
      tick = 0.5;
      /* chi è a casa e sveglio accende la luce */
      casaLuce.fill(0);
      tutti.forEach(function (p) {
        var m = programma(p);
        p.ora = m;
        if (m && m.casa != null && m.att !== "dorme") casaLuce[m.casa] = 1;
      });
      /* i luoghi e le botteghe aperti */
      luogoLuce = {};
      for (var id in C.luoghi) {
        var L = C.luoghi[id];
        if (nella(oraH, L.apre * 24, L.chiude * 24) || id === "ospedale" || (id === "orfanotrofio" && nella(oraH, 6, 21.5))) luogoLuce[L.pal] = 1;
      }
      C.negozi.forEach(function (n) {
        if (n.pal < 0 || (P.SE && P.SE.bottegaChiusa(n.i))) return;
        var o = n.tipo === "fornaio" ? ORARI.fornaio : n.tipo === "osteria" ? ORARI.osteria : n.tipo === "lattaio" ? ORARI.lattaio : ORARI.negozio;
        if (nella(oraH, o[0], o[1])) luogoLuce[n.pal] = 1;
      });
      if (vicino) {
        /* chi si avvicina prende corpo, chi si allontana lo perde */
        for (var i = corpi.length - 1; i >= 0; i--) {
          var e = corpi[i];
          if (Math.abs(u.dxPx(e.x, me.x)) > LONTANO * TS) corpi.splice(i, 1);
        }
        tutti.forEach(function (p) {
          if (corpoDi(p)) return;
          var m = p.ora;
          if (!m) return;
          if (Math.abs(u.dxT(m.x, tx)) < VICINO) nasceCorpo(p, m);
        });
      } else corpi.length = 0;
    }
    if (!vicino) { bestiole.length = 0; return; }
    cercaPericoli(dt);
    tGrido -= dt;
    for (var j = 0; j < corpi.length; j++) {
      if (paura(corpi[j], dt)) continue;
      if (muovi(corpi[j], dt) === false) { corpi.splice(j, 1); j--; }
    }
    passoBestiole(dt, tx);
    luci();
    /* chi passa vicino dice qualcosa */
    chiacchiera -= dt;
    if (chiacchiera <= 0) {
      chiacchiera = 2;
      var best = null, bd = 1e9;
      corpi.forEach(function (e) {
        if (e.posa === "dorme" || e.detto > P.tempo) return;
        var d = Math.abs(u.dxPx(e.x, me.x)) + Math.abs(e.y - me.y) * 2;
        if (d < 5 * TS && d < bd) { bd = d; best = e; }
      });
      if (best && !(P.G.uiAperta && P.G.uiAperta()) && Math.random() < 0.55) {
        var bt = battuta(best.p);
        FX.parla(best, bt, 3.2); best.detto = P.tempo + 45; chiacchiera = 7;
        /* chi prega si inginocchia */
        if (best.preghiera) best.pregaFino = P.tempo + 5;
      }
    }
  };

  function luci() {
    var dl = W.LUCE.dinamiche, me = P.C;
    var x0 = Math.floor(me.x / TS) - 50, x1 = Math.floor(me.x / TS) + 50;
    C.case.forEach(function (a) {
      if (!casaLuce[a.i]) return;
      var lx = a.lampada.x;
      if (u.dxT(x0, lx) < 0 || u.dxT(lx, x1) < 0) return;
      if (W.fg(lx, a.lampada.y) !== 66) return;
      dl.push({ x: lx * TS + 10, y: a.lampada.y * TS + 12, v: 0.82, rgb: CALDA });
    });
    C.pal.forEach(function (pal) {
      if (!luogoLuce[pal.i] || !pal.lampade) return;
      if (u.dxT(x0, pal.x0) < -pal.w || u.dxT(pal.x0, x1) < 0) return;
      pal.lampade.forEach(function (l) {
        var id = W.fg(l.x, l.y);
        if (id === 66) dl.push({ x: l.x * TS + 10, y: l.y * TS + 12, v: 0.86, rgb: CALDA });
        else if (id === 48) dl.push({ x: l.x * TS + 10, y: l.y * TS + 10, v: 0.8, rgb: FREDDA });
      });
    });
    C.lanterne.forEach(function (l, k) {
      if (u.dxT(x0, l.x) < 0 || u.dxT(l.x, x1) < 0) return;
      if (!lanternaAccesa(k) || W.fg(l.x, l.y) !== 94) return;
      dl.push({ x: l.x * TS + 10, y: l.y * TS + 10, v: 0.9, rgb: LANT });
    });
  }
  var CALDA = [1, 0.78, 0.5], FREDDA = [0.75, 0.95, 0.85], LANT = [1, 0.85, 0.55];

  /* ============================================================
     LE PAROLE
     ============================================================ */
  function mestiere(p) { return p.lavoro ? (p.f ? p.lavoro.m.f : p.lavoro.m.m) : p.eta === "vecchio" ? (p.f ? "pensionata" : "pensionato") : p.eta === "bambino" ? (p.orfano ? "orfan" + (p.f ? "a" : "o") : "") : (p.f ? "disoccupata" : "disoccupato"); }
  function nomeIntero(p) { return p.nome + (p.cognome ? " " + p.cognome : ""); }
  function doveAbita(p) {
    if (p.orfano) return "all'orfanotrofio";
    var a = C.case[p.casa], q = W.quartiere(a.x0, a.y);
    return (q && q.in ? q.in : "in città") + ", " + (a.piano === 0 ? "a pianterreno" : "al " + ["", "primo", "secondo", "terzo", "quarto", "quinto", "sesto", "settimo", "ottavo"][a.piano] + " piano");
  }
  function sparitoDi(p) { return spariti[(p.id * 7 + giorno) % spariti.length]; }
  function frase(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  function battuta(p) {
    var h = oraH, r = Math.random(), sp = sparitoDi(p);
    if (P.SE) { var bs = P.SE.battuta(p, nomeIntero); if (bs) return bs; }
    /* la sera, chi è fuori prega; e di giorno a volte se ne parla */
    if (p.eta !== "bambino" && (h >= 21 || h < 5) && r < 0.4) { var cp = corpoDi(p); if (cp) cp.preghiera = true; return GE.preghiera(); }
    var cq = corpoDi(p); if (cq) cq.preghiera = false;
    if (r > 0.86) return sulloScrittore(p);
    if (p.eta === "bambino") return scegliA(["Coniglio! Coniglio!", "Il bambino ombra ieri era alto come una porta.", "Ti va di giocare?", "La maestra dice di non parlare coi conigli.", "Hai visto " + sp.nome + "? Giocava con noi.", "Io non ho paura. Quasi."]);
    if (r < 0.25) return h < 12 ? "Buongiorno, coniglio." : h < 19 ? "Buonasera." : "È tardi, coniglio. Vai a casa.";
    if (r < 0.45) return "Hai visto " + sp.nome + " " + sp.cognome + "? " + (sp.f ? "L'hanno vista " : "L'hanno visto ") + sp.visto + ".";
    if (r < 0.6) return frase(p.paura) + ". Ecco cosa mi fa paura.";
    if (r < 0.75) return "Amo " + p.affetto + ".";
    if (r < 0.85 && P.G && P.G.stato && P.G.stato().giorno >= 3) return "Il terzo giorno, la gente sta in casa.";
    return scegliA(["Dicono che vieni dal mare.", "Un coniglio bianco. Non se ne vedevano da prima.", "Non guardare l'occhio troppo a lungo.", "Hai le orecchie piene di cenere.", "La metro passa anche quando non c'è nessuno."]);
  }
  function scegliA(L) { return L[Math.floor(Math.random() * L.length)]; }

  /* ============================================================
     LO SCRITTORE: tutti sanno, o sospettano, di essere scritti.
     A Biblos ne sono certi e pregano; a Nuova Partita dicono che è
     un videogioco; a Veglia hanno paura di suo figlio, il bambino
     ombra, e tengono la luce accesa; a Lucidus ci scherzano sopra.
     ============================================================ */
  var SCRITTORE = {
    citta: [
      "Mia nonna dice che siamo in un libro. Io dico che è un sogno. Però le giornate si ripetono un po' troppo.",
      "C'è chi prega lo Scrittore prima di dormire. Io no. Io gli chiedo solo di non dimenticarsi di me.",
      "Se siamo scritti, qualcuno ha scritto anche te, coniglio. Ti ha scritto bianco, chissà perché.",
      "Il primo figlio dello Scrittore non l'ha mai finito di scrivere. Per questo è fatto d'ombra. Non uscire di notte."
    ],
    biblos: [
      "Siamo in un libro. Lo senti quando giri l'angolo: c'è una pagina che si volta.",
      "Lo Scrittore ci ha scritti in fretta. A me ha dato solo un nome e un mestiere. Il resto lo invento io.",
      "Preghiamo perché non ci cancelli. Una riga tirata sopra, e non ci sei più. Come gli spariti.",
      "Il suo primo figlio è un bambino d'ombra: una bozza buttata via. Diventa più grande ogni volta che qualcuno lo nomina. Ecco, l'ho nominato.",
      "Scrittore che stai sopra la pagina, scrivici piano. E dacci un finale."
    ],
    partita: [
      "Libro? No. Questo è un videogioco. Tu salti troppo in alto per essere vero.",
      "Quando muori torni alla metro. Noi no. Noi siamo quelli che ti aspettano al tuo ritorno.",
      "Alcuni dicono lo Scrittore. Io dico il Programmatore. Comunque qualcuno ci guarda da dietro il vetro.",
      "Il bambino ombra è un errore del gioco. Un pezzo che non hanno tolto. E cresce, come i bachi.",
      "Se trovi il cristallo verde, salvati. Io non posso: non ho il tasto."
    ],
    veglia: [
      "Qui la luce non si spegne mai. Lui non entra dove c'è luce.",
      "Il bambino ombra. Il primo figlio dello Scrittore. Era piccolo, quando ero piccola io. Adesso arriva ai tetti.",
      "Preghiamo lo Scrittore di finirlo, quel bambino. O di cancellarlo. Purché smetta di crescere.",
      "Siamo in un libro, e lui è la pagina che lo Scrittore non ha avuto il coraggio di strappare.",
      "Se di notte senti un bambino che chiama papà, non rispondere. E stai sotto un lampione."
    ]
  };
  function sulloScrittore(p) {
    var L = SCRITTORE[C && C.b ? C.b.id : "citta"] || SCRITTORE.citta;
    var k = (p.id + (mem.g[p.id] || 0) + Math.floor(P.tempo / 20)) % L.length;
    return L[k];
  }
  GE.preghiera = function () {
    var id = C && C.b ? C.b.id : "citta";
    return scegliA(id === "veglia" ? ["Scrittore, tieni accesa la luce.", "Scrittore, finisci tuo figlio.", "Che non mi trovi stanotte. Amen."] :
      id === "partita" ? ["Programmatore, non spegnere il gioco.", "Fa' che ci sia un altro livello.", "Salvami. Salvami. Salvami."] :
      ["Scrittore, scrivici piano.", "Non cancellarmi, ti prego.", "Dacci un finale buono, Scrittore.", "Che la pagina non si volti stanotte."]);
  };
  function suDiTe(p) {
    var st = P.G && P.G.stato ? P.G.stato() : {};
    var am = mem.a[p.id] || 0;
    if (am >= 4) return "Tu almeno ascolti. Qui nessuno ascolta più.";
    if (st.giorno >= 3) return "Sei qui da " + st.giorno + " giorni. Nessuno resta così tanto, se può andare via.";
    var nf = 0; for (var k in (st.fermate || {})) nf++;
    if (nf > 3) return "Ti ho visto scendere in metro. Ci vai come chi non ha paura delle sagome.";
    return scegliA(["Un coniglio bianco in città. La gente ne parla.", "Dicono che sei sceso dal treno vuoto.", "Mia madre diceva che i conigli bianchi portano via le cose. O le riportano."]);
  }

  /* ============================================================
     PARLARE (E vicino a qualcuno)
     ============================================================ */
  GE.vicino = function (x, y) {
    var best = null, bd = 1e9;
    for (var i = 0; i < corpi.length; i++) {
      var e = corpi[i];
      var dx = Math.abs(u.dxPx(e.x, x)), dy = Math.abs(e.y - y);
      if (dx < 26 && dy < 24 && dx < bd) { bd = dx; best = e; }
    }
    return best ? best.p.id : null;
  };
  GE.chi = function (id) {
    var e = null;
    for (var i = 0; i < corpi.length; i++) if (corpi[i].p.id === id) e = corpi[i];
    if (!e) return null;
    return { nome: e.posa === "dorme" ? "dorme" : e.p.nome, x: e.x, y: e.y + (46 - e.h) };
  };
  GE.parla = function (id) {
    var e = null;
    for (var i = 0; i < corpi.length; i++) if (corpi[i].p.id === id) e = corpi[i];
    if (!e) return;
    var p = e.p;
    if (e.posa === "dorme") {
      FX.parla(e, scegliA(["…zzz…", "…non aprire l'armadio…", "…" + sparitoDi(p).nome + "…", "…il terzo giorno…", "…mamma…"]), 2.6);
      return;
    }
    e.parla = 999; e.posaFerma = e.posa === "seduto" ? "seduto" : "in piedi";
    if (mem.g[p.id] !== giorno) { mem.g[p.id] = giorno; mem.a[p.id] = (mem.a[p.id] || 0) + 1; }
    P.G.apriParla({ id: id, e: e, testo: saluto(p) });
  };
  function saluto(p) {
    if (p.eta === "bambino") return p.orfano ? "Io sto all'orfanotrofio. Mi chiamo " + p.nome + "." : "Mi chiamo " + p.nome + ". Mia mamma dice di non parlare con te.";
    var m = mestiere(p);
    return "Sono " + nomeIntero(p) + (m ? ", " + m : "") + ". " + (oraH >= 19 || oraH < 6 ? "Che vuoi, a quest'ora?" : "Dimmi.");
  }
  GE.chiudiParla = function (u2) { if (u2 && u2.e) { u2.e.parla = 0.6; } };

  /* il pannello */
  GE.disegnaParla = function (c, t, up, k) {
    var e = up.e, p = e.p, VW = k.VW, VH = k.VH, FONT = k.FONT;
    if (corpi.indexOf(e) < 0 || Math.abs(u.dxPx(e.x, P.C.x)) > 6 * TS) { GE.chiudiParla(up); k.chiudi(); return; }
    var stretto = VW < 560;
    var w = Math.min(560, VW - 16), h = stretto ? 330 : 270;
    var x0 = Math.round(VW / 2 - w / 2), y0 = Math.max(8, Math.round(VH - h - (stretto ? 150 : 110)));
    if (y0 + h > VH - 8) y0 = Math.max(8, VH - h - 8);
    k.pannello(c, x0, y0, w, h, nomeIntero(p).toUpperCase());
    /* il ritratto */
    var rs = stretto ? 72 : 96;
    c.fillStyle = "#0b0a0b"; c.fillRect(x0 + 14, y0 + 36, rs, rs);
    ritratto(c, x0 + 14, y0 + 36, rs, p, t);
    c.strokeStyle = "rgba(235,228,209,0.35)"; c.lineWidth = 1; c.strokeRect(x0 + 14.5, y0 + 36.5, rs - 1, rs - 1);
    /* chi è */
    var tx = x0 + 26 + rs, tw = w - rs - 40;
    c.textAlign = "left";
    c.font = "11px " + FONT; c.fillStyle = "rgba(235,228,209,0.55)";
    var m = mestiere(p);
    c.fillText((m ? m + " · " : "") + "abita " + doveAbita(p), tx, y0 + 46);
    /* quello che dice */
    c.font = "14px " + FONT; c.fillStyle = "#efe6d0";
    a_capo(c, up.testo, tx, y0 + 70, tw, 18, stretto ? 5 : 4);
    /* gli argomenti */
    var arg = [
      ["chi sei", function () { up.testo = chiSei(p); }],
      ["cosa ami", function () { up.testo = "Amo " + p.affetto + "."; }],
      ["cosa temi", function () { up.testo = frase(p.paura) + "."; }],
      ["gli spariti", function () { var s = sparitoDi(p); up.testo = s.nome + " " + s.cognome + ". " + (s.f ? "Faceva la " + s.mestiere.f : "Faceva il " + s.mestiere.m) + ". L'ultima volta era " + s.visto + ", " + s.quando + ". Poi più niente."; }],
      ["di me", function () { up.testo = suDiTe(p); }],
      ["lo scrittore", function () { up.testo = sulloScrittore(p); }]
    ];
    var sa = P.SE && P.SE.argomento(p, up);
    if (sa) arg.push(sa);
    var mi = missioneArg(p, up);
    if (mi) arg.push(mi);
    var lt = letteraPer(p);
    if (lt) arg.push(["la lettera", function () { consegna(p, lt, up); }]);
    arg.push(["ciao", function () { GE.chiudiParla(up); k.chiudi(); }]);
    var col = stretto ? 2 : 4, bh = 28, gap = 6;
    var bw = Math.floor((w - 28 - (col - 1) * gap) / col);
    var righe = Math.ceil(arg.length / col);
    var by0 = y0 + h - 14 - righe * (bh + gap) + gap;
    arg.forEach(function (a, i) {
      var bx = x0 + 14 + (i % col) * (bw + gap), by = by0 + Math.floor(i / col) * (bh + gap);
      k.bottone(c, bx, by, bw, bh, a[0], a[1]);
    });
  };
  function chiSei(p) {
    if (p.eta === "bambino") return p.orfano ? "Sto all'orfanotrofio. La direttrice dice che i miei torneranno. Lo dice a tutti." : "Vado a scuola. Il pomeriggio giochiamo sotto casa, " + doveAbita(p) + ".";
    var l = p.lavoro;
    var s = l ? "Faccio " + (p.f ? "la " + l.m.f : "il " + l.m.m) + ", " + l.dove + ". Comincio alle " + oraStr(l.orario[0]) + " e finisco alle " + oraStr(l.orario[1]) + "." : p.eta === "vecchio" ? "Ho lavorato tutta la vita. Adesso guardo la città." : "Cerco lavoro. In questa città il lavoro lo trova chi non lo cerca.";
    return s + " Abito " + doveAbita(p) + ".";
  }
  function oraStr(h) { var hh = Math.floor(h) % 24, mm = Math.round((h - Math.floor(h)) * 60); return hh + (mm ? ":" + ("0" + mm).slice(-2) : ""); }

  /* ---- le missioni ---- */
  function missioneArg(p, up) {
    var mi = p.missione;
    if (!mi) return null;
    var st = mem.m[p.id] || 0;
    if (st === 2) return null;
    if (mi.tipo === "porta") {
      var nome = O.def[mi.cosa] ? O.def[mi.cosa].nome : mi.cosa;
      if (st === 0) return ["una mano?", function () { up.testo = "Mi servono " + mi.n + " di " + nome + ". Te li pago " + mi.premio + " ossa. Ci stai?"; mem.m[p.id] = 1; }];
      return [O.conta(mi.cosa) >= mi.n ? "ecco " + nome : "non ancora", function () {
        if (O.conta(mi.cosa) >= mi.n) {
          O.togli(mi.cosa, mi.n); O.aggiungi("osso", mi.premio);
          mem.m[p.id] = 2; mem.a[p.id] = (mem.a[p.id] || 0) + 2;
          up.testo = "Grazie. Davvero. Ecco le tue " + mi.premio + " ossa."; P.snd && P.snd("raccogli");
          P.G.dici("+" + mi.premio + " ossa");
        } else up.testo = "Me ne servono " + mi.n + ". Ne hai " + O.conta(mi.cosa) + ".";
      }];
    }
    if (mi.tipo === "lettera") {
      var a = tutti[mi.a];
      if (st === 0) return ["una mano?", function () {
        up.testo = "Porteresti questa lettera a " + nomeIntero(a) + "? Abita " + doveAbita(a) + ". Non aprirla.";
        if (O.aggiungi("lettera", 1) === 0) { mem.m[p.id] = 1; mem.l[a.id] = p.id; P.G.dici("una lettera per " + nomeIntero(a)); }
        else up.testo = "Hai lo zaino pieno. Torna quando hai posto.";
      }];
      return null;
    }
    return null;
  }
  function letteraPer(p) {
    var da = mem.l[p.id];
    if (da == null || O.conta("lettera") < 1) return null;
    return tutti[da];
  }
  function consegna(p, da, up) {
    var mi = da.missione;
    O.togli("lettera", 1);
    delete mem.l[p.id];
    mem.m[da.id] = 2; mem.a[p.id] = (mem.a[p.id] || 0) + 1; mem.a[da.id] = (mem.a[da.id] || 0) + 2;
    O.aggiungi("osso", mi.premio);
    up.testo = "Da " + da.nome + "? " + scegliA(["Non mi scriveva da mesi.", "Pensavo fosse sparit" + (da.f ? "a" : "o") + ".", "La leggo dopo. Da sol" + (p.f ? "a" : "o") + ".", "Grazie, coniglio."]) + " Prendi queste " + mi.premio + " ossa.";
    P.G.dici("+" + mi.premio + " ossa");
  }

  /* ---- il testo che va a capo ---- */
  function a_capo(c, s, x, y, w, lh, max) {
    if (root.tr) s = root.tr(s);   /* la lingua: lingua.js */
    var parole = s.split(" "), riga = "", n = 0;
    for (var i = 0; i < parole.length; i++) {
      var prova = riga ? riga + " " + parole[i] : parole[i];
      if (c.measureText(prova).width > w && riga) { c.fillText(riga, x, y + n * lh); n++; riga = parole[i]; if (n >= max) return; }
      else riga = prova;
    }
    if (riga) c.fillText(riga, x, y + n * lh);
  }

  /* ============================================================
     I GATTI E I CANI
     ============================================================ */
  function passoBestiole(dt, tx) {
    for (var i = bestiole.length - 1; i >= 0; i--) if (Math.abs(u.dxPx(bestiole[i].x, P.C.x)) > LONTANO * TS) bestiole.splice(i, 1);
    var gatti = 0, cani = 0;
    bestiole.forEach(function (b) { if (b.cane) cani++; else gatti++; });
    if (gatti < 6 && Math.random() < 0.02) {
      /* un gatto sul tetto di un palazzo qualunque, lontano dalla vista */
      var x = tx + (Math.random() < 0.5 ? -1 : 1) * (40 + Math.floor(Math.random() * 25));
      var k = u.giraT(x) - C.x0;
      if (k >= 0 && k < C.b.w && C.edificio[k] >= 0) {
        var pal = C.pal[C.edificio[k]];
        bestiole.push({ cane: false, x: x * TS + 10, y: pal.top * TS, x0: (pal.x0 + 1) * TS, x1: (pal.x0 + pal.w - 1) * TS, dir: 1, t: Math.random() * 5, posa: "seduto", h: 12, morto: false });
      }
    }
    if (cani < 3 && Math.random() < 0.01) {
      var xc = tx + (Math.random() < 0.5 ? -1 : 1) * (40 + Math.floor(Math.random() * 25));
      var kc = u.giraT(xc) - C.x0;
      if (kc >= 0 && kc < C.b.w && C.edificio[kc] < 0 && u.giraT(xc) < C.porto.x0) bestiole.push({ cane: true, x: xc * TS + 10, y: W.alto[u.giraT(xc)] * TS, x0: (xc - 12) * TS, x1: (xc + 12) * TS, dir: 1, t: Math.random() * 5, posa: "cammina", h: 16, morto: false });
    }
    var guardano = P.SE ? P.SE.caniGuardano() : null;
    bestiole.forEach(function (b) {
      /* il giorno dei segni i cani stanno fermi e guardano tutti lo stesso punto */
      if (b.cane && guardano != null) {
        b.posa = "seduto"; b.dir = u.dxPx(b.x, guardano) > 0 ? 1 : -1;
        if (Math.random() < 0.002 && Math.abs(u.dxPx(b.x, P.C.x)) < 10 * TS) FX.parla(b, "grrr", 1.4);
        return;
      }
      b.t -= dt;
      if (b.t <= 0) {
        b.t = 2 + Math.random() * 5;
        b.posa = Math.random() < 0.5 ? "seduto" : "cammina";
        if (Math.random() < 0.5) b.dir = -b.dir;
        if (b.cane && Math.random() < 0.15 && Math.abs(u.dxPx(b.x, P.C.x)) < 8 * TS) FX.parla(b, "wuf", 1.2);
        if (!b.cane && Math.random() < 0.08 && Math.abs(u.dxPx(b.x, P.C.x)) < 8 * TS) FX.parla(b, "mrr", 1.2);
      }
      if (b.posa === "cammina") {
        b.x += b.dir * (b.cane ? 34 : 18) * dt;
        if (b.x < b.x0) { b.x = b.x0; b.dir = 1; }
        if (b.x > b.x1) { b.x = b.x1; b.dir = -1; }
        if (b.cane) {
          var ya = W.alto[u.giraT(Math.floor(b.x / TS))] * TS;
          if (C.edificio[u.giraT(Math.floor(b.x / TS)) - C.x0] >= 0) { b.dir = -b.dir; b.x += b.dir * 4; }
          else b.y += (ya - b.y) * Math.min(1, dt * 10);
        }
      }
    });
  }

  /* ============================================================
     IL DISEGNO
     ============================================================ */
  GE.disegna = function (c, camX, camY, vw, vh, t) {
    if (!C || !corpi.length && !bestiole.length) return;
    for (var i = 0; i < corpi.length; i++) {
      var e = corpi[i], X = u.dxPx(camX, e.x), Y = e.y - camY;
      if (X < -40 || X > vw + 40 || Y < -60 || Y > vh + 60) continue;
      figura(c, X, Y, e, t);
    }
    bestiole.forEach(function (b) {
      var X = u.dxPx(camX, b.x), Y = b.y - camY;
      if (X < -30 || X > vw + 30 || Y < -30 || Y > vh + 30) return;
      if (b.cane) cane(c, X, Y, b, t); else gatto(c, X, Y, b, t);
    });
  };
  /* le finestre accese e gli aloni delle lampade: sopra il buio */
  GE.disegnaSopra = function (c, camX, camY, vw, vh, t) {
    if (!C || !casaLuce || !W.citta || !W.citta.pronta) return;
    var x0 = camX / TS - 2, x1 = (camX + vw) / TS + 2;
    c.globalCompositeOperation = "lighter";
    C.case.forEach(function (a) {
      if (!casaLuce[a.i]) return;
      a.finestre.forEach(function (f) {
        var X = u.dxPx(camX, f.x * TS), Y = f.y * TS - camY;
        if (X < -40 || X > vw + 40 || Y < -40 || Y > vh + 40) return;
        if (W.fg(f.x, f.y) !== 14) return;
        c.fillStyle = "rgba(255,190,110,0.32)"; c.fillRect(X + 2, Y + 2, TS - 4, TS * 2 - 4);
        c.fillStyle = "rgba(255,170,90,0.08)"; c.fillRect(X - 6, Y - 6, TS + 12, TS * 2 + 12);
      });
    });
    /* le pozzanghere: rifanno le insegne vicine e le lanterne accese.
       Quando piove brillano di più e fanno i cerchi */
    var piove = P.CI ? P.CI.piove : 0;
    C.pozzanghere.forEach(function (pz) {
      var X = u.dxPx(camX, pz.x * TS), Y = pz.y * TS - camY, L = pz.w * TS;
      if (X < -L - 20 || X > vw + 20 || Y < -20 || Y > vh + 20) return;
      c.fillStyle = "rgba(150,170,195," + (0.07 + piove * 0.12) + ")";
      c.beginPath(); c.ellipse(X + L / 2, Y + 1.5, L / 2, 2, 0, 0, 6.3); c.fill();
      pz.col.forEach(function (s, k) {
        var rx = Math.max(X + 3, Math.min(X + L - 3, X + (s.dx + 0.5) * TS));
        var fl = 0.35 + 0.15 * Math.sin(t * 3 + k * 2 + pz.x) + piove * 0.25;
        c.fillStyle = "rgba(" + s.rgb + "," + fl + ")";
        c.fillRect(rx - 3, Y + 0.5, 6, 2.5);
        c.fillStyle = "rgba(" + s.rgb + "," + fl * 0.4 + ")";
        c.fillRect(rx - 1.5, Y + 2.6, 3, 1.4 + Math.sin(t * 2 + k) * 0.6);
      });
      C.lanterne.forEach(function (l, k) {
        if (Math.abs(u.dxT(pz.x, l.x)) > pz.w + 3 || !lanternaAccesa(k)) return;
        var rx = Math.max(X + 3, Math.min(X + L - 3, X + (u.dxT(pz.x, l.x) + 0.5) * TS));
        c.fillStyle = "rgba(255,220,150," + (0.45 + piove * 0.3) + ")"; c.fillRect(rx - 2.5, Y + 0.5, 5, 2.5);
      });
      if (piove > 0.2) {
        c.strokeStyle = "rgba(200,210,225," + piove * 0.35 + ")"; c.lineWidth = 0.6;
        for (var q = 0; q < pz.w; q++) {
          var fase = (t * 1.7 + q * 0.37 + pz.x * 0.13) % 1;
          c.beginPath(); c.ellipse(X + q * TS + 10, Y + 1.5, 1 + fase * 6, 0.4 + fase, 0, 0, 6.3); c.stroke();
        }
      }
    });
    C.lanterne.forEach(function (l, k) {
      var X = u.dxPx(camX, l.x * TS + 10), Y = l.y * TS + 10 - camY;
      if (X < -60 || X > vw + 60 || Y < -60 || Y > vh + 60) return;
      if (!lanternaAccesa(k) || W.fg(l.x, l.y) !== 94) return;
      var g = c.createRadialGradient(X, Y, 1, X, Y, 46);
      g.addColorStop(0, "rgba(255,220,150,0.38)"); g.addColorStop(1, "rgba(255,200,120,0)");
      c.fillStyle = g; c.fillRect(X - 46, Y - 46, 92, 92);
    });
    c.globalCompositeOperation = "source-over";
    void x0; void x1;
  };

  /* LA FIGURA: le gambe, il cappotto, le braccia, la testa */
  function figura(c, X, Y, e, t) {
    var p = e.p, F = p.faccia, s = F.alto, posa = e.posa, d = e.dir;
    if (e.pregaFino > P.tempo && (posa === "in piedi" || posa === "guarda" || posa === "cammina")) posa = "prega";
    X = Math.round(X); Y = Math.round(Y);
    if (posa === "dorme") { dormiente(c, X, Y, p, t); return; }
    c.save();
    c.translate(X, Y);
    if (posa !== "scala") c.scale(d, 1);
    var sw = posa === "cammina" || posa === "scappa" ? Math.sin(e.passo) : 0;
    var curvo = p.eta === "vecchio" ? 2 : 0;
    var seduto = posa === "seduto";
    var prega = posa === "prega";
    var sy = seduto ? 9 * s : prega ? 8 * s : 0;
    c.scale(s, s);
    /* le gambe */
    c.fillStyle = "#121012";
    if (prega) { c.fillRect(-7, -4, 11, 4); c.fillRect(2, -11, 3.5, 8); }
    else if (seduto) { c.fillRect(-4, -14 + sy / s, 12, 4); c.fillRect(5, -12 + sy / s, 3, 12 - sy / s + 2); c.fillRect(-1, -14 + sy / s, 3, 3); }
    else if (posa === "scala") { var a = Math.sin(e.passo) * 3; c.fillRect(-5, -14 + a, 4, 14 - a); c.fillRect(1, -14 - a, 4, 14 + a); }
    else if (posa === "gioca") { var hop = Math.abs(Math.sin(t * 7 + p.id)) * 4; c.translate(0, -hop); c.fillRect(-4, -14, 3, 14); c.fillRect(1, -14, 3, 14); }
    else { c.save(); c.translate(-2, -14); c.rotate(sw * 0.4); c.fillRect(-1.5, 0, 3.5, 14); c.restore(); c.save(); c.translate(2, -14); c.rotate(-sw * 0.4); c.fillRect(-1.5, 0, 3.5, 14); c.restore(); }
    var by = seduto || prega ? sy / s : 0;
    c.translate(0, by);
    /* il cappotto (o la gonna) */
    c.fillStyle = F.cappotto;
    c.beginPath();
    var fondoC = F.gonna && !seduto ? -8 : -12;
    c.moveTo(-6 + curvo, -36); c.lineTo(6 + curvo, -36); c.lineTo(F.gonna ? 9 : 7, fondoC); c.lineTo(F.gonna ? -9 : -7, fondoC); c.closePath(); c.fill();
    c.fillStyle = "rgba(0,0,0,0.25)"; c.fillRect(-1 + curvo, -35, 1.2, 23);
    if (F.sciarpa) { c.fillStyle = F.sciarpa; c.fillRect(-5 + curvo, -37, 10, 3); c.fillRect(-4 + curvo, -35, 3, 7); }
    /* le braccia, secondo quello che fa */
    c.fillStyle = F.cappotto;
    braccia(c, posa, t, e, curvo, sw);
    /* la testa */
    var hx = 1 + curvo * 1.5, hy = -42 + curvo;
    testa(c, hx, hy, p, 1, t, posa === "scala");
    /* l'ombrello, in strada quando piove (i bambini si bagnano) */
    if (P.CI && P.CI.piove > 0.25 && e.pal < 0 && p.eta !== "bambino" && (posa === "cammina" || posa === "in piedi" || posa === "guarda")) ombrello(c, p, t);
    c.restore();
  }
  function ombrello(c, p, t) {
    var sw = Math.sin(t * 1.3 + p.id) * 0.05;
    c.save(); c.translate(4, -28); c.rotate(sw);
    c.strokeStyle = "#151313"; c.lineWidth = 1.2;
    c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -34); c.stroke();
    c.fillStyle = p.id % 6 === 0 ? "#8a1a18" : p.id % 6 === 1 ? "#3a3a44" : "#121014";
    c.beginPath(); c.moveTo(-17, -26);
    c.quadraticCurveTo(-15, -42, 0, -43); c.quadraticCurveTo(15, -42, 17, -26);
    for (var k = 4; k >= -4; k--) c.quadraticCurveTo(k * 4.25 + 2.1, -29, k * 4.25 - 2.1 + 0.1, -26);
    c.closePath(); c.fill();
    c.fillStyle = "rgba(220,225,235,0.18)"; c.fillRect(-12, -36, 6, 1.2);
    c.beginPath(); c.arc(0.2, 0, 1.6, 0, Math.PI); c.stroke();
    c.restore();
  }
  function braccia(c, posa, t, e, cu, sw) {
    var sc = function (x, y, ang, len) { c.save(); c.translate(x, y); c.rotate(ang); c.fillRect(-1.6, 0, 3.2, len); c.fillStyle = e.p.faccia.pelle; c.fillRect(-1.4, len - 1, 2.8, 2.6); c.restore(); c.fillStyle = e.p.faccia.cappotto; };
    var w = Math.sin(t * 6 + e.p.id);
    switch (posa) {
      case "cammina": sc(1 + cu, -34, -sw * 0.5, 13); break;
      /* chi scappa: le braccia in alto */
      case "scappa": sc(-2, -35, Math.PI - 0.45 + w * 0.35, 12); sc(3, -35, Math.PI + 0.35 - w * 0.35, 12); break;
      case "scala": sc(-4, -34, Math.PI + Math.sin(e.passo) * 0.4, 12); sc(4, -34, Math.PI - Math.sin(e.passo) * 0.4, 12); break;
      case "seduto": sc(2 + cu, -33, -0.9, 11); break;
      case "prega": sc(1 + cu, -34, -2.5, 10); sc(3 + cu, -34, -2.3, 10); break;
      case "vende": sc(3, -33, -1.2 - Math.max(0, w) * 0.4, 11); break;
      case "cuce": sc(3, -33, -1.0 + w * 0.1, 11); break;
      case "lavora": sc(3, -33, -1.4 + Math.sin(t * 3 + e.p.id) * 0.6, 12);
        c.fillStyle = "#3a2818"; c.fillRect(6, -30 + Math.sin(t * 3 + e.p.id) * 4, 8, 6); c.fillStyle = e.p.faccia.cappotto; break;
      case "recita": sc(-2, -34, Math.PI * 0.8 + w * 0.5, 12); sc(3, -34, Math.PI * 1.2 - w * 0.5, 12); break;
      case "suona":
        sc(3, -32, -1.3, 10);
        if (e.p.lavoro && e.p.lavoro.strumento === "violino") { c.fillStyle = "#6a3418"; c.fillRect(2, -37, 9, 4); c.strokeStyle = "#e8e0c8"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(4 + w * 3, -42); c.lineTo(10 - w * 3, -31); c.stroke(); }
        else { var f = 3 + Math.sin(t * 2.5) * 2; c.fillStyle = "#7a1a18"; c.fillRect(3, -32, 3, 8); c.fillRect(6 + f, -32, 3, 8); c.fillStyle = "#d8d0b8"; for (var k = 0; k < 4; k++) c.fillRect(6 + k * f / 4, -31, 0.8, 6); }
        c.fillStyle = e.p.faccia.cappotto; break;
      case "pesca":
        sc(3, -33, -1.1, 10);
        c.strokeStyle = "#2a1c12"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(8, -26); c.lineTo(26, -44); c.stroke();
        c.strokeStyle = "rgba(235,228,209,0.5)"; c.lineWidth = 0.6; c.beginPath(); c.moveTo(26, -44); c.lineTo(28 + Math.sin(t) * 1.5, 24); c.stroke();
        c.fillStyle = e.p.faccia.cappotto; break;
      case "accende":
        sc(3, -33, -2.6, 11);
        c.strokeStyle = "#2a1c12"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(6, -40); c.lineTo(14, -86); c.stroke();
        c.fillStyle = "rgba(255,200,120," + (0.6 + Math.sin(t * 9) * 0.3) + ")"; c.fillRect(13, -89, 3, 3);
        c.fillStyle = e.p.faccia.cappotto; break;
      case "spazza":
        sc(3, -33, -0.6 + Math.sin(t * 4) * 0.3, 12);
        c.strokeStyle = "#4a3a22"; c.lineWidth = 1.3; c.beginPath(); c.moveTo(5, -24); c.lineTo(12 + Math.sin(t * 4) * 3, 0); c.stroke();
        c.fillStyle = "#6a5a3a"; c.fillRect(9 + Math.sin(t * 4) * 3, -2, 7, 2);
        c.fillStyle = e.p.faccia.cappotto; break;
      case "legge":
        sc(3, -33, -1.3, 10); c.fillStyle = "#e8e0c8"; c.fillRect(7, -33, 6, 7); c.fillStyle = "#5a1a18"; c.fillRect(7, -33, 1, 7); c.fillStyle = e.p.faccia.cappotto; break;
      case "guarda": sc(-1, -34, 0.35, 12); break;
      default: sc(1 + cu, -34, 0.05, 13);
    }
  }
  function testa(c, hx, hy, p, k, t, schiena) {
    var F = p.faccia;
    c.fillStyle = F.capelli;
    if (F.lunghi) c.fillRect(hx - 5.5, hy - 2, 7, 10);
    c.fillStyle = F.pelle;
    c.beginPath(); c.ellipse(hx, hy, 4.8, 5.8, 0, 0, 6.3); c.fill();
    /* i capelli */
    c.fillStyle = F.capelli;
    c.beginPath(); c.ellipse(hx - 0.8, hy - 3, 5, 3.4, 0, Math.PI, 6.3); c.fill();
    c.fillRect(hx - 5, hy - 3, 2.4, 4);
    if (schiena) { c.beginPath(); c.ellipse(hx, hy, 4.8, 5.8, 0, 0, 6.3); c.fill(); }
    else {
      /* gli occhi: due punti; ogni tanto battono */
      var batte = ((t + p.id * 0.37) % 5) < 0.13;
      c.fillStyle = "#151313";
      if (!batte) { c.fillRect(hx + 1.2, hy - 0.6, 1.3, 1.6); c.fillRect(hx + 3.4, hy - 0.6, 1.1, 1.6); }
      else { c.fillRect(hx + 1.2, hy + 0.3, 3.3, 0.6); }
      if (F.occhiali) { c.strokeStyle = "rgba(20,18,18,0.9)"; c.lineWidth = 0.6; c.strokeRect(hx + 0.6, hy - 1.4, 2.2, 2.4); c.strokeRect(hx + 3, hy - 1.4, 2, 2.4); }
      if (F.barba) { c.fillStyle = F.capelli; c.beginPath(); c.ellipse(hx + 1.2, hy + 3.6, 3.4, 2.4, 0, 0, Math.PI); c.fill(); }
      c.fillStyle = "rgba(120,40,30,0.5)"; c.fillRect(hx + 2, hy + 2.6, 2, 0.6);
    }
    /* il cappello */
    c.fillStyle = "#151313";
    if (F.cappello === 1) { c.fillRect(hx - 6.5, hy - 5, 13, 1.6); c.beginPath(); c.ellipse(hx, hy - 5.2, 4.6, 3.6, 0, Math.PI, 6.3); c.fill(); }
    else if (F.cappello === 2) { c.fillStyle = "#3a3026"; c.beginPath(); c.ellipse(hx - 0.5, hy - 4.6, 5.4, 2.8, 0, Math.PI, 6.3); c.fill(); c.fillRect(hx + 1, hy - 4.8, 6, 1.4); }
    else if (F.cappello === 3) { c.fillStyle = "#6a1a18"; c.beginPath(); c.ellipse(hx - 0.5, hy - 3.6, 5.4, 3.4, 0, Math.PI, 6.3); c.fill(); c.fillRect(hx - 6, hy - 4, 3, 7); }
    else if (F.cappello === 4) { c.fillRect(hx - 6, hy - 5, 12, 1.4); c.fillRect(hx - 3.8, hy - 13, 7.6, 8.4); c.fillStyle = "#6a1a18"; c.fillRect(hx - 3.8, hy - 7, 7.6, 1.2); }
    void k;
  }
  function dormiente(c, X, Y, p, t) {
    /* sul cuscino: solo la testa, girata, e il respiro sotto la coperta */
    var F = p.faccia, hx = X - 1, hy = Y - 10;
    c.save();
    c.fillStyle = F.capelli; c.beginPath(); c.ellipse(hx - 1, hy - 1, 4.6, 4, 0, 0, 6.3); c.fill();
    c.fillStyle = F.pelle; c.beginPath(); c.ellipse(hx + 1.5, hy + 0.5, 3.6, 3.4, 0, 0, 6.3); c.fill();
    c.fillStyle = "#151313"; c.fillRect(hx + 1.5, hy + 0.6, 2.4, 0.6);
    var r = Math.sin(t * 1.6 + p.id) * 0.8;
    c.fillStyle = "rgba(74,22,20,0.9)"; c.beginPath(); c.ellipse(X + 18, Y - 8.6 - r * 0.5, 13, 2.8 + r * 0.4, 0, Math.PI, 6.3); c.fill();
    c.restore();
  }
  /* il ritratto grande del pannello */
  function ritratto(c, bx, by, rs, p, t) {
    /* testa e spalle: da 52 a 22 unità sopra i piedi, nel riquadro */
    var F = p.faccia, S = rs / 30;
    c.save();
    c.beginPath(); c.rect(bx, by, rs, rs); c.clip();
    c.translate(bx + rs / 2, by + rs / 2); c.scale(S, S); c.translate(0, 37);
    /* dietro: la carta da parati di casa, al buio */
    c.fillStyle = "#1a1416"; c.fillRect(-20, -60, 40, 50);
    c.fillStyle = "rgba(216,200,160,0.06)"; for (var k = -18; k < 20; k += 5) c.fillRect(k, -60, 1.5, 50);
    c.fillStyle = F.cappotto;
    c.beginPath(); c.moveTo(-8, -31); c.quadraticCurveTo(0, -33, 8, -31); c.lineTo(13, -18); c.lineTo(-13, -18); c.closePath(); c.fill();
    c.fillStyle = "rgba(0,0,0,0.3)"; c.fillRect(-0.6, -31, 1.2, 13);
    if (F.sciarpa) { c.fillStyle = F.sciarpa; c.fillRect(-6, -32.5, 12, 3); }
    c.fillStyle = F.pelle; c.fillRect(-1.8, -35, 3.6, 3);
    testa(c, 0, -40, p, 1, t, false);
    c.restore();
  }
  function gatto(c, X, Y, b, t) {
    c.save(); c.translate(Math.round(X), Math.round(Y)); c.scale(b.dir, 1);
    c.fillStyle = "#0d0c0d";
    if (b.posa === "seduto") {
      c.beginPath(); c.ellipse(0, -5, 4.5, 5.5, 0, 0, 6.3); c.fill();
      c.beginPath(); c.arc(2, -11.5, 3.4, 0, 6.3); c.fill();
      c.beginPath(); c.moveTo(0, -14); c.lineTo(0.8, -17.5); c.lineTo(2.2, -14.5); c.moveTo(2.6, -14.6); c.lineTo(4.4, -17.4); c.lineTo(5, -13.6); c.fill();
      c.strokeStyle = "#0d0c0d"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-4, -1); c.quadraticCurveTo(-10, -2 + Math.sin(t * 2) * 2, -8, -9); c.stroke();
    } else {
      var l = Math.sin(t * 10) * 1.5;
      c.fillRect(-6, -8, 11, 4.5); c.fillRect(-5 + l, -4, 1.6, 4); c.fillRect(3 - l, -4, 1.6, 4);
      c.beginPath(); c.arc(6, -8.5, 3, 0, 6.3); c.fill();
      c.beginPath(); c.moveTo(5, -11); c.lineTo(5.6, -14); c.lineTo(7, -11.4); c.moveTo(7.2, -11.5); c.lineTo(8.6, -14); c.lineTo(9, -10.6); c.fill();
      c.strokeStyle = "#0d0c0d"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(-6, -7); c.quadraticCurveTo(-11, -9, -10, -14); c.stroke();
    }
    c.fillStyle = "#c8e05a"; c.fillRect(b.posa === "seduto" ? 3 : 7, b.posa === "seduto" ? -12.5 : -9.5, 1.2, 1); c.fillRect(b.posa === "seduto" ? 5 : 8.8, b.posa === "seduto" ? -12.5 : -9.5, 1, 1);
    c.restore();
  }
  function cane(c, X, Y, b, t) {
    c.save(); c.translate(Math.round(X), Math.round(Y)); c.scale(b.dir, 1);
    c.fillStyle = "#2a2018";
    var l = b.posa === "cammina" ? Math.sin(t * 9) * 2 : 0;
    if (b.posa === "seduto") {
      c.beginPath(); c.ellipse(-1, -7, 6, 6, 0, 0, 6.3); c.fill();
      c.fillRect(3, -4, 2, 4); c.fillRect(-5, -2, 7, 2);
      c.beginPath(); c.ellipse(4, -15, 4.2, 3.6, 0, 0, 6.3); c.fill(); c.fillRect(6, -15, 4, 3);
    } else {
      c.fillRect(-8, -12, 15, 6);
      c.fillRect(-7 + l, -6, 2, 6); c.fillRect(-3 - l, -6, 2, 6); c.fillRect(3 + l, -6, 2, 6); c.fillRect(5 - l, -6, 2, 6);
      c.beginPath(); c.ellipse(9, -14, 4, 3.4, 0, 0, 6.3); c.fill(); c.fillRect(11, -14, 4, 3);
      c.strokeStyle = "#2a2018"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-8, -11); c.lineTo(-12, -15 + Math.sin(t * 12) * 2); c.stroke();
    }
    c.fillStyle = "#1a1210"; c.fillRect(b.posa === "seduto" ? 2 : 7, b.posa === "seduto" ? -17 : -16, 2.4, 5);
    c.restore();
  }

  /* ============================================================
     IL SALVATAGGIO: amicizie, missioni, lettere
     ============================================================ */
  var memTutte = {};
  function memVuota(o) { return o && typeof o === "object" ? { a: o.a || {}, m: o.m || {}, l: o.l || {}, g: o.g || {} } : { a: {}, m: {}, l: {}, g: {} }; }
  function memDi(id) { if (!memTutte[id]) memTutte[id] = memVuota(null); return memTutte[id]; }
  GE.salva = function () { return { citte: memTutte }; };
  GE.carica = function (o) {
    memTutte = {};
    /* il salvataggio vecchio aveva solo Lucidus */
    if (o && o.citte) for (var k in o.citte) memTutte[k] = memVuota(o.citte[k]);
    else if (o) memTutte.citta = memVuota(o);
    mem = memDi(C && C.b ? C.b.id : "citta");
  };
  GE.svuota = function () { corpi.length = 0; bestiole.length = 0; };
  /* per le prove e per la mappa */
  GE.tutti = function () { return tutti; };
  GE.corpi = function () { return corpi; };
  GE.bestiole = function () { return bestiole; };
  GE.spariti = function () { return spariti; };
  GE.figura = function (c, X, Y, e, t) { figura(c, X, Y, e, t); };
  GE.casaLuce = function (i) { return casaLuce && casaLuce[i]; };
})(typeof window !== "undefined" ? window : globalThis);
