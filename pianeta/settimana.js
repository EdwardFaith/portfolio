/* ================================================================
   IL PIANETA — la settimana di Lucidus City e il Bambino
   ----------------------------------------------------------------
   Tre giorni che si ripetono:
     1. il mercato: musica, lucine, la ruota;
     2. i segni: il latte va a male, i cani guardano tutti lo stesso
        punto, la radio trasmette una ninna nanna;
     3. le porte: la sirena, le assi alle finestre, tutti in casa.
   La notte del terzo giorno lui cammina. Non si ferisce: si scappa
   e ci si nasconde (armadi, sotto i letti, botole, buio). Chi viene
   preso non torna: casa vuota, bottega chiusa, il posto a tavola.
   All'alba si contano i vivi. Ogni giro è più duro.
   Lo stato sta dentro il salvataggio (stato.settimana).
   ================================================================ */
(function (root) {
  "use strict";
  var P = root.PIANETA, u = P.u, W = P.W, O = P.O, TS = P.TS;
  var SE = P.SE = {};

  var FASI = ["mercato", "segni", "porte"];
  var NOMI_FASE = { mercato: "il mercato", segni: "i segni", porte: "le porte" };
  var ORA_SIRENA = 17, ORA_CASA = 17.4, ORA_CACCIA = 21.5, ORA_ALBA = 5.5, ORA_CONTA = 6;

  var S = null, st = null, C = null;
  var bb = null;          /* lui */
  var spente = {};        /* le lanterne che ha spento stanotte */
  var musica = 0, battito = 0, inBuioT = 0, inBuio = false, alba = null, ruota = null, ang = 0;
  var cacheChiuse = null;

  function nuovo() {
    return { presi: {}, stanotte: [], abit: { armadio: 0, letto: 0, botola: 0, buio: 0 }, assi: {}, visto: false, notte: 0, conte: [], aiutate: 0, eventi: {} };
  }
  function oraH() { return S.ora * 24; }
  function faseDi(g) { return FASI[((g - 1) % 3 + 3) % 3]; }
  function h01(a, b) { var x = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return x - Math.floor(x); }
  function scegli(L) { return L[Math.floor(Math.random() * L.length)]; }
  function una(k) { if (st.eventi[k]) return false; st.eventi[k] = 1; return true; }
  function tutti() { return P.GE && P.GE.tutti ? P.GE.tutti() : []; }
  function nomeDi(p) { return p.nome + (p.cognome ? " " + p.cognome : ""); }

  /* la notte di caccia: dal terzo giorno alle 21:30 fino alle 5:30 */
  function giornoPorte() {
    if (!S) return 0;
    var h = oraH();
    if (faseDi(S.giorno) === "porte" && h >= ORA_CACCIA) return S.giorno;
    if (S.giorno > 1 && faseDi(S.giorno - 1) === "porte" && h < ORA_ALBA) return S.giorno - 1;
    return 0;
  }
  /* il giorno delle porte a cui appartengono le assi (fino al mattino dopo) */
  function porteOggi() {
    if (faseDi(S.giorno) === "porte") return S.giorno;
    if (S.giorno > 1 && faseDi(S.giorno - 1) === "porte" && oraH() < 9) return S.giorno - 1;
    return 0;
  }
  function notteN() { return Math.max(1, Math.floor(giornoPorte() / 3)); }

  SE.fase = function () { return S ? faseDi(S.giorno) : null; };
  SE.nomeFase = function () { if (!S) return ""; return giornoPorte() ? "la notte" : NOMI_FASE[faseDi(S.giorno)]; };
  SE.caccia = function () { return giornoPorte() > 0; };
  SE.preso = function (id) { return !!(st && st.presi[id] != null); };
  /* il primogenito (primogenito.js) mangia anche di giorno, fuori dalla
     settimana: chi prende non torna, come chi prende lui di notte */
  SE.portaVia = function (id) {
    var s = P.G && P.G.stato ? P.G.stato() : null;
    if (!s) return false;
    if (!s.settimana) s.settimana = nuovo();
    var se = s.settimana;
    if (se.presi[id] != null) return false;
    se.presi[id] = Math.max(1, Math.floor(s.giorno / 3));
    cacheChiuse = null;
    return true;
  };

  /* ============================================================
     LA GENTE: chi è preso non c'è, il giorno delle porte si sta in casa
     ============================================================ */
  SE.programma = function (p, h, aCasa) {
    if (!S || !st) return undefined;
    if (st.presi[p.id] != null) return null;
    if (faseDi(S.giorno) === "porte" && h >= ORA_CASA) return aCasa(p, h >= 21 ? "dorme" : (h >= 19.5 && h < 20.3 ? "mangia" : "casa"));
    if (S.giorno > 1 && faseDi(S.giorno - 1) === "porte" && h < 6.3) return aCasa(p, "dorme");
    return undefined;
  };
  SE.lanternaSpenta = function (k) {
    if (!S) return false;
    if (SE.caccia() && spente[k]) return true;
    return false;
  };
  SE.caniGuardano = function () {
    if (!S || !C) return null;
    var f = faseDi(S.giorno);
    if (f === "segni" || (f === "porte" && oraH() < ORA_CACCIA)) {
      var L = C.luoghi.orfanotrofio;
      return L ? ((L.x0 + L.x1) / 2) * TS : C.piazza.x0 * TS;
    }
    return null;
  };
  function residenti(a) {
    return tutti().filter(function (p) { return p.casa === a.i && !p.orfano && p.eta !== "bambino" && st.presi[p.id] == null; });
  }
  /* 0: niente; 1: la famiglia si è chiusa da sola; 2: le assi del coniglio */
  function barricata(a) {
    var gp = porteOggi();
    if (!gp) return 0;
    if (st.assi[a.i] === gp) return 2;
    var r = h01(a.i, gp);
    if (r < 0.42 && (S.giorno > gp || oraH() >= 15 + r * 4)) return 1;
    return 0;
  }
  SE.bottegaChiusa = function (i) {
    if (!st) return false;
    if (!cacheChiuse) {
      cacheChiuse = {};
      var lav = {};
      tutti().forEach(function (p) {
        if (!p.lavoro || p.lavoro.negozio == null) return;
        var n = p.lavoro.negozio;
        lav[n] = lav[n] || { tot: 0, presi: 0 };
        lav[n].tot++; if (st.presi[p.id] != null) lav[n].presi++;
      });
      for (var n in lav) if (lav[n].tot && lav[n].presi >= lav[n].tot) cacheChiuse[n] = 1;
    }
    return !!cacheChiuse[i];
  };

  /* ============================================================
     LE PAROLE DELLA SETTIMANA
     ============================================================ */
  function presiRecenti() {
    var L = [];
    for (var id in st.presi) L.push({ id: +id, n: st.presi[id] });
    L.sort(function (a, b) { return b.n - a.n; });
    var T = tutti();
    return L.map(function (o) { return T[o.id]; }).filter(Boolean);
  }
  SE.battuta = function (p) {
    if (!S || !st) return null;
    var f = faseDi(S.giorno), h = oraH(), r = Math.random(), bimbo = p.eta === "bambino";
    var pr = presiRecenti();
    if (pr.length && r < 0.3) {
      var q = pr[0];
      if (q.id === p.id) return null;
      return "Hanno preso " + nomeDi(q) + ". " + scegli(["Il suo posto a tavola è ancora apparecchiato.", "La sua finestra è rimasta buia.", "Nessuno ha il coraggio di sparecchiare.", "Ieri mi ha salutato. Oggi niente."]);
    }
    if (r > 0.55) return null;
    if (f === "mercato") return bimbo ? scegli(["Andiamo alla ruota!", "Oggi si può stare fuori fino a tardi!"]) : scegli(["Oggi c'è il mercato! Musica fino a sera.", "Hai provato la ruota? Io non vinco mai.", "Al mercato si balla. Domani no.", "Goditi le lucine, coniglio."]);
    if (f === "segni") {
      if (p.lavoro && p.lavoro.m && /latt/.test(p.lavoro.m.m || "")) return "Il latte è andato a male. Tutto, in una notte.";
      return bimbo ? scegli(["Il mio cane non mi guarda più. Guarda di là.", "Stanotte la radio cantava piano."]) : scegli(["Il latte è andato a male. Tutto, in una notte.", "Hai visto i cani? Guardano tutti dalla stessa parte.", "Stanotte la radio ha messo una ninna nanna. Non l'ha chiesta nessuno.", "Domani si chiudono le porte."]);
    }
    if (f === "porte") {
      if (h >= ORA_SIRENA) return bimbo ? "La mamma dice di non guardare dalla finestra." : scegli(["Vai a casa, coniglio. Adesso.", "Non aprire a nessuno.", "Chiudi bene."]);
      return bimbo ? "Stasera mi nascondo sotto il letto. Il posto buono." : scegli(["Hai delle assi? Io ne ho poche.", "Stasera suona la sirena. Poi si sta in casa.", "Non aprire a nessuno. Neanche se ti chiama per nome.", "Non nasconderti sempre nello stesso posto. Lui impara."]);
    }
    return null;
  };
  SE.argomento = function (p, up) {
    if (!S || !st) return null;
    var f = faseDi(S.giorno), pr = presiRecenti();
    if (pr.length && pr[0].id !== p.id && (f !== "porte" || oraH() < 12)) return ["i presi", function () {
      var nomi = pr.slice(0, 3).map(nomeDi);
      up.testo = (nomi.length === 1 ? "Ha preso " + nomi[0] + "." : "Ha preso " + nomi.slice(0, -1).join(", ") + " e " + nomi[nomi.length - 1] + ".") + " Non tornano. Si lascia il posto a tavola, per abitudine. O per speranza.";
    }];
    if (f === "mercato") return ["il mercato", function () { up.testo = "Una volta ogni tre giorni si fa festa. Poi un giorno di segni, e un giorno di porte chiuse. Così da sempre."; }];
    if (f === "segni") return ["i segni", function () { up.testo = "Prima il latte. Poi i cani. Poi la radio. Domani suona la sirena e si chiude tutto."; }];
    return ["le porte", function () { up.testo = "Quando suona la sirena ci si chiude dentro. Assi alle finestre. Se ti chiama con una voce che conosci, non rispondere. E non nasconderti sempre allo stesso modo: lui impara."; }];
  };

  /* ============================================================
     QUELLO CHE SI USA (E): la ruota del mercato, le assi
     ============================================================ */
  function laRuota() {
    if (!C) return null;
    if (C.ruota !== undefined) return C.ruota;
    var q = null, best = null, bd = 1e9;
    C.quartieri.forEach(function (qq) { if (qq.id === "mercato") q = qq; });
    if (q) {
      var mx = (q.x0 + q.x1) >> 1;
      C.bancarelle.forEach(function (b) {
        if (b.x < q.x0 || b.x > q.x1) return;
        var d = Math.abs(b.x - mx);
        if (d < bd) { bd = d; best = b; }
      });
    }
    return (C.ruota = best);
  }
  function mercatoAperto() { return faseDi(S.giorno) === "mercato" && oraH() >= 9 && oraH() < 22; }
  SE.usabile = function (px, py, solo) {
    if (!S || !C || !C.pronta) return null;
    var tx = Math.floor(px / TS), tyF = Math.floor((py - 2) / TS);
    if (mercatoAperto() && solo !== "assi") {
      var b = laRuota();
      if (b && Math.abs(u.dxPx(b.x * TS + 10, px)) < 2.6 * TS && Math.abs(py - b.y * TS) < 3 * TS)
        return { npc: "settimana", cosa: "ruota", nome: ruota ? "la ruota gira…" : "E · la ruota · 1 osso", px: b.x * TS + 10, py: (b.y - 9) * TS };
    }
    if (faseDi(S.giorno) === "porte" && oraH() >= 12 && oraH() < ORA_CACCIA) {
      for (var i = 0; i < C.case.length; i++) {
        var a = C.case[i];
        if (u.dxT(a.x0 - 1, tx) < 0 || u.dxT(tx, a.x1 + 1) < 0) continue;
        if (tyF < a.y - 4 || tyF > a.y) continue;
        if (barricata(a) || !residenti(a).length) continue;
        return { npc: "settimana", cosa: "assi", casa: a.i, nome: "E · inchioda le assi (2)", px: px, py: py - 64 };
      }
    }
    return null;
  };
  var PREMI = [["niente", 0, 34], ["osso", 3, 26], ["latte", 1, 14], ["lumino", 2, 14], ["osso", 10, 6], ["lampada", 1, 6]];
  SE.usa = function (q) {
    if (q.cosa === "ruota") {
      if (ruota) return;
      if (O.conta("osso") < 1) { P.G.dici("serve un osso"); return; }
      O.togli("osso", 1);
      var tot = 0, k; for (k = 0; k < PREMI.length; k++) tot += PREMI[k][2];
      var r = Math.random() * tot, pr = PREMI[0];
      for (k = 0; k < PREMI.length; k++) { r -= PREMI[k][2]; if (r <= 0) { pr = PREMI[k]; break; } }
      if (pr[0] !== "niente" && !O.def[pr[0]]) pr = PREMI[1];
      ruota = { t: 0, premio: pr, v: 9 + Math.random() * 3 };
      P.snd("raccogli");
    } else if (q.cosa === "assi") {
      var a = C.case[q.casa], legno = O.conta("asse") >= 2 ? "asse" : O.conta("legno") >= 2 ? "legno" : null;
      if (!legno) { P.G.dici("servono 2 assi, o 2 di legno"); return; }
      O.togli(legno, 2);
      st.assi[a.i] = porteOggi();
      st.aiutate++;
      for (var j = 0; j < 3; j++) P.nota(170, 110, 0.09, 0.12, "square", j * 0.2, 0.003);
      var res = residenti(a), mem = P.GE.salva();
      res.forEach(function (p) { mem.a[p.id] = (mem.a[p.id] || 0) + 1; });
      var chi = null;
      P.GE.corpi().forEach(function (e) { if (e.p.casa === a.i && !chi) chi = e; });
      if (chi) P.FX.parla(chi, scegli(["Grazie, coniglio.", "Chiudi bene anche la tua.", "Che l'occhio ti guardi.", "Adesso vai. Corri."]), 3);
      P.G.dici("assi alle finestre: casa " + (res[0] ? res[0].cognome || res[0].nome : ""));
    }
  };

  /* ============================================================
     I SUONI: tutti fatti qui, con le note di nucleo.js
     ============================================================ */
  var NOTA = function (semi) { return 440 * Math.pow(2, semi / 12); };
  /* il motivo del mercato (re maggiore, a orecchio) */
  var MERCATO = [5, 9, 12, 9, 10, 9, 7, 5, 7, 9, 10, 12, 14, 12, 9, 7, 5, 9, 12, 17, 16, 14, 12, 10, 9, 7, 9, 10, 9, 7, 5, -99];
  var BASSO = [-7, -7, -2, -2, 0, 0, -7, -7];
  /* la ninna nanna (la minore, tre quarti): lenta, un carillon */
  var NINNA = [7, 3, 0, -99, 7, 3, 0, -99, 8, 7, 5, 3, 2, -99, 0, -99, -99, -99];
  function suonaMercato(dt, vol) {
    musica -= dt;
    if (musica > 0) return;
    musica += 0.21;
    var k = (P.tempo / 0.21 | 0);
    var n = MERCATO[k % MERCATO.length];
    if (n > -99) { P.nota(NOTA(n), NOTA(n), 0.2, 0.045 * vol, "triangle", 0, 0.01); P.nota(NOTA(n) * 1.006, NOTA(n) * 1.006, 0.2, 0.02 * vol, "square", 0, 0.01); }
    if (k % 2 === 0) P.nota(NOTA(BASSO[(k >> 2) % BASSO.length] - 12), NOTA(BASSO[(k >> 2) % BASSO.length] - 12), 0.3, 0.06 * vol, "sine", 0, 0.01);
    if (k % 4 === 2) P.soffio(0.05, 4000, 1, 0.05 * vol, "highpass");
  }
  function suonaNinna(dt, vol, basso) {
    musica -= dt;
    if (musica > 0) return;
    var passo = basso ? 0.75 : 0.5;
    musica += passo;
    var k = (P.tempo / passo | 0);
    var n = NINNA[k % NINNA.length];
    if (n <= -99) return;
    var f = NOTA(n + (basso ? -12 : 12));
    if (basso) P.nota(f, f * 0.99, 0.7, 0.03 * vol, "sine", 0, 0.08);
    else { P.nota(f, f, 1.2, 0.03 * vol, "sine", 0, 0.004); P.nota(f * 2.01, f * 2.01, 0.5, 0.008 * vol, "sine", 0, 0.004); }
  }
  function sirena(vol) {
    for (var k = 0; k < 3; k++) {
      P.nota(240, 610, 2.4, 0.05 * vol, "sawtooth", k * 4.6, 0.5);
      P.nota(610, 230, 2.2, 0.05 * vol, "sawtooth", k * 4.6 + 2.4, 0.05);
      P.nota(243, 616, 2.4, 0.03 * vol, "triangle", k * 4.6, 0.5);
    }
  }
  function cuore(v) {
    P.nota(62, 38, 0.2, v, "sine", 0, 0.008);
    P.nota(58, 36, 0.18, v * 0.7, "sine", 0.17, 0.008);
  }
  function voce(p) {
    var f = (p.f ? 300 : 190) * (p.eta === "vecchio" ? 0.85 : 1);
    P.nota(f, f * 0.92, 1.0, 0.025, "triangle", 0, 0.15);
    P.nota(f * 1.013, f * 0.9, 1.0, 0.02, "sine", 0.06, 0.2);
    P.soffio(0.9, 2200, 3, 0.03);
  }

  /* ============================================================
     LUI
     ============================================================ */
  function quantiPresi() { var n = 0; for (var k in st.presi) n++; return n; }
  function doni() { var n = quantiPresi(); return { voce: n >= 1, mani: n >= 3, passo: n >= 5 }; }
  function altezza() {
    var N = notteN(), n = quantiPresi();
    var min = [30, 44, 64, 96, 140, 200, 330][Math.min(6, N - 1)];
    return Math.min(380, Math.max(min, 30 + n * 7));
  }
  function inCitta(px) { return !!(W.quartiere && C && W.quartiere(Math.floor(u.giraPx(px) / TS))); }
  /* l'altezza del pavimento di strada (o del pianterreno) a una colonna */
  function terraY(tx) {
    var gx = u.giraT(tx), k = gx - C.x0;
    if (k >= 0 && k < C.b.w && C.edificio[k] >= 0) return C.pal[C.edificio[k]].h * TS;
    return W.alto[gx] * TS;
  }
  function strada(tx) {
    for (var d = 0; d < 40; d++) {
      for (var s = -1; s <= 1; s += 2) {
        var k = u.giraT(tx + d * s) - C.x0;
        if (k >= 0 && k < C.b.w && C.edificio[k] < 0) return tx + d * s;
      }
    }
    return tx;
  }
  /* la sua vita: nel pianeta si uccide tutto, anche lui. Ogni notte è più duro */
  function vitaLui() { return 500 + 250 * Math.max(1, (st && st.notte) || 1); }
  function nasce() {
    var me = P.C, tx;
    if (inCitta(me.x)) tx = strada(Math.floor(me.x / TS) + (Math.random() < 0.5 ? -1 : 1) * 55);
    else tx = strada((C.x0 + C.x1) >> 1);
    tx = Math.max(C.x0 + 4, Math.min(C.x1 - 4, u.giraT(tx)));
    bb = { x: tx * TS + 10, y: terraY(tx), h: altezza(), stato: "va", dir: 1, t: 0, passo: 0, meta: null, casa: null, preda: null, ultimo: null, persa: 0, spots: null, voce: 6 + Math.random() * 6, vita: vitaLui(), alfa: 0, vede: false, sa: null, ultimaCasa: -1 };
  }
  /* la prima volta: di spalle, mentre mangia qualcuno */
  function primaVolta() {
    var me = P.C, d = me.dir || 1;
    var tx = strada(Math.floor(me.x / TS) + d * 16);
    nasce();
    bb.x = tx * TS + 10; bb.y = terraY(tx); bb.dir = d;
    var best = null, bd = 1e9;
    C.case.forEach(function (a) {
      var r = residenti(a); if (!r.length) return;
      var dd = Math.abs(u.dxT(a.x0, tx)); if (dd < bd) { bd = dd; best = r[0]; }
    });
    if (best) prendiPersona(best);
    bb.preda = best;
    bb.stato = "mangia"; bb.t = 0; bb.prima = true;
    st.visto = true;
  }
  function prendiPersona(p) {
    st.presi[p.id] = notteN();
    st.stanotte.push(p.id);
    cacheChiuse = null;
    bb.h = altezza();
  }
  function scegliCasa() {
    var me = P.C, mt = Math.floor(me.x / TS), dentro = inCitta(me.x);
    var cand = [];
    C.case.forEach(function (a) {
      if (a.i === bb.ultimaCasa || !residenti(a).length) return;
      cand.push({ a: a, d: Math.abs(u.dxT(a.x0, mt)) });
    });
    if (!cand.length) return null;
    if (dentro) { cand.sort(function (x, y) { return x.d - y.d; }); return cand[Math.floor(Math.random() * Math.min(6, cand.length))].a; }
    return cand[Math.floor(Math.random() * cand.length)].a;
  }
  function vaiVerso(x, y, vel, dt) {
    var dx = u.dxPx(bb.x, x);
    if (Math.abs(dx) > 2) { bb.dir = dx > 0 ? 1 : -1; bb.x = u.giraPx(bb.x + Math.sign(dx) * Math.min(Math.abs(dx), vel * dt)); bb.passo += dt * vel / 9; }
    /* lontano dalla meta cammina per strada; vicino sale o scende
       attraverso i muri, come l'ombra che è */
    var ty = Math.abs(dx) < 6 * TS ? y : terraY(Math.floor(bb.x / TS));
    var dy = ty - bb.y;
    if (Math.abs(dy) > 1) bb.y += Math.sign(dy) * Math.min(Math.abs(dy), vel * 0.7 * dt);
    /* resta in città */
    var k = Math.floor(u.giraPx(bb.x) / TS);
    if (u.dxT(C.x0 + 3, k) < 0) bb.x = (C.x0 + 3) * TS;
    if (u.dxT(k, C.x1 - 3) < 0) bb.x = (C.x1 - 3) * TS;
    return Math.abs(dx) <= 3 && Math.abs(dy) <= 3;
  }
  function luceQui(px, py) { return W.LUCE && W.LUCE.a ? W.LUCE.a(px, py) : 0; }
  function nascosto() { return !!P.C.nascosto || inBuio; }
  function quota(tipo) { var a = st.abit, tot = a.armadio + a.letto + a.botola + a.buio; return { s: (a[tipo] + 0.5) / (tot + 2), tot: tot }; }
  function probTrova(tipo, sa) {
    if (sa) return 0.9;
    var q = quota(tipo), N = notteN();
    var p = 0.15 + 0.65 * q.s * Math.min(1, q.tot / 4) + 0.04 * N + (tipo === "armadio" && doni().mani ? 0.1 : 0);
    return Math.min(0.95, p);
  }
  /* i nascondigli intorno a un punto, prima quelli che usi di più */
  function nascondigli(tx, ty) {
    var L = [], N = notteN();
    for (var x = tx - 16; x <= tx + 16; x++) {
      for (var y = ty - 8; y <= ty + 3; y++) {
        var id = W.fg(x, y);
        if (id === 62) L.push({ tx: u.giraT(x), ty: y, tipo: "armadio", y: (y + 1) * TS });
        else if (id === 60) L.push({ tx: u.giraT(x), ty: y, tipo: "letto", y: (y + 1) * TS });
        else if (id === 113) L.push({ tx: u.giraT(x), ty: y, tipo: "botola", y: y * TS });
      }
    }
    L.push({ tx: tx, ty: ty, tipo: "buio", y: (ty + 1) * TS });
    L.forEach(function (s) { s.punti = quota(s.tipo).s * 30 - Math.abs(u.dxT(tx, s.tx)) - Math.abs(ty - s.ty) * 2; });
    L.sort(function (a, b) { return b.punti - a.punti; });
    var out = L.slice(0, 3 + N);
    if (bb.sa) out.unshift({ tx: bb.sa.tx, ty: bb.sa.ty, tipo: bb.sa.tipo, y: bb.sa.tipo === "botola" ? bb.sa.ty * TS : (bb.sa.ty + 1) * TS, sa: true });
    return out;
  }
  function eLi(s) {
    var n = P.C.nascosto;
    if (s.tipo === "buio") return inBuio && Math.abs(u.dxPx(P.C.x, s.tx * TS + 10)) < 2 * TS && Math.abs(P.C.y - s.y) < 2 * TS;
    return !!n && n.tipo === s.tipo && Math.abs(u.dxT(n.tx, s.tx)) <= 1 && Math.abs(n.ty - s.ty) <= 2;
  }
  /* colpirlo: x, y il punto, r il raggio, danno. Vero se l'ha preso */
  SE.colpisci = function (x, y, r, danno) {
    if (!bb || !st || !(bb.alfa > 0.2) || !SE.caccia()) return false;
    var dx = Math.abs(u.dxPx(x, bb.x)), w = 8 + bb.h * 0.12;
    if (dx > w + r || y < bb.y - bb.h - r || y > bb.y + r) return false;
    if (bb.vita == null) bb.vita = vitaLui();
    bb.vita -= danno;
    if (P.FX) { P.FX.numero(bb.x, bb.y - bb.h - 8, Math.round(danno), "#d8c8a8"); P.FX.fumo(bb.x, bb.y - bb.h * 0.5, 2, "#050306"); }
    P.snd && P.snd("colpito", 0.8);
    if (bb.stato !== "caccia") { bb.stato = "caccia"; bb.ultimo = { x: P.C.x, y: P.C.y }; bb.persa = 0; }
    if (bb.vita <= 0) {
      st.ucciso = giornoPorte();
      if (P.FX) { P.FX.sangue(bb.x, bb.y - bb.h * 0.5, 24); P.FX.fumo(bb.x, bb.y - bb.h * 0.6, 20, "#050306"); }
      P.nota(70, 30, 2.4, 0.2, "sawtooth", 0, 0.02);
      if (P.G.scossa) P.G.scossa(12);
      if (P.BE) { P.BE.cadi(bb.x, bb.y - 30, { id: "osso", n: 20 }); P.BE.cadi(bb.x, bb.y - 30, { id: "cuore di cera", n: 1 }); }
      P.G.dici("lui è morto. Stanotte non prende più nessuno.");
      bb = null;
    }
    return true;
  };
  SE.vivo = function () { return bb; };
  SE.nascosto = function (tipo, tx, ty) {
    if (!st || !SE.caccia()) return;
    st.abit[tipo] = (st.abit[tipo] || 0) + 1;
    if (bb && bb.vede) bb.sa = { tx: tx, ty: ty, tipo: tipo };
  };
  function prendeTe() {
    var me = P.C;
    P.nota(90, 30, 1.4, 0.22, "sawtooth", 0, 0.01);
    P.soffio(1.0, 140, 0.7, 0.35, "lowpass", 0.4);
    if (P.G.scossa) P.G.scossa(10);
    if (me.nascosto && me.nascosto.tipo === "botola") me.y = me.nascosto.ty * TS;
    me.nascosto = null; inBuio = false; inBuioT = 0;
    me.inv = 0;
    me.ferisci(99999, bb.x, 0, "bambino");
    /* poi si allontana: chi si risveglia non se lo ritrova addosso */
    bb.x = u.giraPx(bb.x + (Math.random() < 0.5 ? -1 : 1) * 60 * TS);
    bb.y = terraY(Math.floor(bb.x / TS));
    bb.stato = "va"; bb.meta = null; bb.sa = null; bb.spots = null;
  }

  function passoLui(dt) {
    var me = P.C, N = notteN(), dn = doni();
    bb.h += (altezza() - bb.h) * Math.min(1, dt * 0.5);
    bb.alfa = Math.min(1, bb.alfa + dt * 0.5);
    var dx = u.dxPx(bb.x, me.x), dist = Math.abs(dx) / TS, dy = me.y - bb.y;
    var lontano = Math.abs(dx) > 100 * TS || !inCitta(me.x);
    var lento = 58 + 8 * N, veloce = 135 + 12 * N + (dn.passo ? 50 : 0);
    if (lontano) lento *= 3;
    /* quello che vede e quello che sente */
    var luce = luceQui(me.x, me.y - 20);
    var vista = (luce > 0.45 ? 26 : 12) * TS + bb.h * 0.4;
    var stessoPiano = Math.abs(dy) < Math.max(4 * TS, bb.h * 0.9) || Math.abs(dx) < 3 * TS;
    var vede = !nascosto() && me.morto <= 0 && Math.abs(dx) < vista && stessoPiano && bb.stato !== "mangia";
    var corre = Math.abs(me.vx) > 220 && !me.aria;
    var sente = me.morto <= 0 && !nascosto() && ((corre && dist < 18) || dist < 4 || (bb.stato === "mangia" && corre && dist < 8));
    bb.vede = vede;
    /* le lanterne davanti a lui si spengono, una dopo l'altra */
    C.lanterne.forEach(function (l, k) {
      if (spente[k]) return;
      var d = u.dxPx(bb.x, l.x * TS + 10) * bb.dir;
      if (d > -2 * TS && d < 9 * TS) { spente[k] = 1; if (dist < 45) P.soffio(0.05, 3000, 4, 0.05); }
    });

    if (bb.stato === "mangia") {
      bb.t += dt;
      if (bb.prima) {
        /* la prima volta resta di spalle finché non ti avvicini */
        if (dist < 7 || sente || bb.t > 40) { bb.stato = "guarda"; bb.t = 0; bb.prima = false; cuore(0.2); }
      } else if (bb.t > 9) { bb.preda = null; bb.stato = "va"; bb.meta = null; }
      else if (sente) { bb.preda = null; bb.stato = "guarda"; bb.t = 0; }
      if (bb.stato === "mangia" && dist < 30) { if ((bb.t * 1.6 | 0) !== ((bb.t - dt) * 1.6 | 0)) P.soffio(0.14, 260, 1, 0.05 * (1 - dist / 30), "lowpass"); suonaNinna(dt, 1 - dist / 30, true); }
      return;
    }
    if (bb.stato === "guarda") {
      bb.t += dt;
      if (bb.t > 0.8) bb.dir = dx > 0 ? 1 : -1;
      if (bb.t > 1.5) { bb.preda = null; bb.stato = "caccia"; bb.ultimo = { x: me.x, y: me.y }; bb.persa = 0; }
      return;
    }
    if (vede || sente) {
      if (bb.stato !== "caccia") { bb.stato = "caccia"; bb.spots = null; cuore(0.16); }
      bb.ultimo = { x: me.x, y: me.y }; bb.persa = 0;
    }
    /* la voce di chi ha preso */
    bb.voce -= dt;
    if (bb.voce <= 0 && dn.voce && bb.stato !== "va" && dist < 40) {
      bb.voce = 7 + Math.random() * 6;
      var pr = presiRecenti(), p = pr[Math.floor(Math.random() * Math.min(4, pr.length))];
      if (p) {
        P.FX.parla(bb, scegli(["Coniglio, sono " + p.nome + ". Apri.", "Vieni a vedere " + p.affetto + ".", p.nome + " ha freddo. Esci.", "Coniglio? Sei lì?", "Qui c'è posto anche per te.", "Sono io, " + p.nome + ". Non avere paura."]), 3);
        voce(p);
      }
    }

    if (bb.stato === "caccia") {
      if (!vede && !sente) bb.persa += dt;
      if (bb.persa > 2.5 || me.morto > 0) {
        bb.stato = "cerca"; bb.t = 0;
        var lt = Math.floor(bb.ultimo.x / TS), ly = Math.floor((bb.ultimo.y - 2) / TS);
        bb.spots = nascondigli(lt, ly); bb.fruga = 0;
        return;
      }
      vaiVerso(bb.ultimo.x, bb.ultimo.y, veloce, dt);
      var presa = 12 + bb.h * 0.15;
      if (!nascosto() && me.morto <= 0 && Math.abs(u.dxPx(bb.x, me.x)) < presa && me.y > bb.y - bb.h - 10 && me.y - 34 < bb.y + 10) prendeTe();
      return;
    }
    if (bb.stato === "cerca") {
      bb.t += dt;
      var s = bb.spots && bb.spots[0];
      if (!s || bb.t > 40) { bb.stato = "va"; bb.meta = null; bb.sa = null; return; }
      if (bb.fruga > 0) {
        bb.fruga -= dt;
        if (bb.fruga <= 0) {
          if (eLi(s) && Math.random() < probTrova(s.tipo, s.sa)) { prendeTe(); return; }
          if (s.sa) bb.sa = null;
          bb.spots.shift();
        }
        return;
      }
      if (vaiVerso(s.tx * TS + 10, s.y, lento * 1.2, dt)) {
        bb.fruga = s.tipo === "buio" ? 0.8 : 1.4;
        if (dist < 30 && s.tipo !== "buio") P.nota(150, 90, 0.6, 0.05, "sawtooth", 0, 0.25);
      }
      return;
    }
    /* va: verso una casa */
    var cap = Math.min(8, N + 1);
    if (!bb.meta) {
      if (st.stanotte.length >= cap) {
        /* ha mangiato abbastanza: adesso cerca te */
        var mtx = inCitta(me.x) ? Math.floor(me.x / TS) + Math.round((Math.random() - 0.5) * 30) : (C.x0 + Math.random() * C.b.w) | 0;
        mtx = strada(mtx);
        bb.meta = { x: mtx * TS + 10, y: terraY(mtx), vaga: true };
      } else {
        var a = scegliCasa();
        if (!a) { bb.meta = { x: me.x, y: me.y, vaga: true }; }
        else {
          var xl = a.letti.length ? a.letti[0] : a.tavolo;
          bb.meta = { x: xl * TS + 10, y: a.y * TS, casa: a.i, gratta: 0 };
        }
      }
    }
    var m = bb.meta;
    if (vaiVerso(m.x, m.y, lento, dt)) {
      if (m.vaga || m.casa == null) { bb.meta = null; return; }
      var ca = C.case[m.casa], bar = barricata(ca);
      if (bar && m.gratta < 3.5) {
        m.gratta += dt;
        if (dist < 30 && ((m.gratta * 3) | 0) !== (((m.gratta - dt) * 3) | 0)) P.soffio(0.2, 1800, 2, 0.05 * (1 - dist / 30));
        if (m.gratta >= 3.5) {
          var prot = (bar === 2 ? 0.92 : 0.72) - 0.06 * N - (dn.mani ? 0.15 : 0);
          if (Math.random() < prot) { bb.ultimaCasa = ca.i; bb.meta = null; return; }
        } else return;
      }
      var res = residenti(ca);
      if (!res.length) { bb.ultimaCasa = ca.i; bb.meta = null; return; }
      var vit = res[Math.floor(Math.random() * res.length)];
      prendiPersona(vit);
      bb.preda = vit; bb.ultimaCasa = ca.i; bb.meta = null;
      bb.stato = "mangia"; bb.t = 0;
    }
  }

  /* ============================================================
     IL PASSO
     ============================================================ */
  SE.passo = function (dt, stato) {
    S = stato;
    if (!S.settimana) S.settimana = nuovo();
    if (st !== S.settimana) { st = S.settimana; bb = null; spente = {}; cacheChiuse = null; alba = null; }
    st.abit = st.abit || { armadio: 0, letto: 0, botola: 0, buio: 0 };
    var C0 = C;
    C = W.citta && W.citta.pronta ? W.citta : null;
    /* cambiata città: quello che si stava seguendo resta nell'altra */
    if (C0 && C !== C0) { bb = null; spente = {}; cacheChiuse = null; }
    var caccia = SE.caccia();
    P.quiete = caccia ? 0.22 : 1;
    if (!C) { bb = null; return; }
    var me = P.C, h = oraH(), f = faseDi(S.giorno);
    var mtx = Math.floor(me.x / TS), dentro = inCitta(me.x);
    var vicinoCitta = Math.abs(u.dxT(mtx, (C.x0 + C.x1) >> 1)) < (C.b.w >> 1) + 60;

    /* gli avvisi del giorno, una volta sola */
    if (dentro && h > 6 && h < ORA_CACCIA && una("intro:" + S.giorno)) {
      P.G.dici(f === "mercato" ? "oggi c'è il mercato: musica e giochi" : f === "segni" ? "qualcosa non va: il latte, i cani" : "oggi si chiudono le porte");
    }
    /* il latte va a male */
    if (f === "segni" && h > 5 && una("latte:" + S.giorno)) {
      var n = O.conta("latte");
      if (n > 0 && O.def["latte andato"]) { O.togli("latte", n); O.aggiungi("latte andato", n); P.G.dici("il latte nello zaino è andato a male"); }
    }
    /* la sirena */
    if (f === "porte" && h >= ORA_SIRENA && h < ORA_SIRENA + 0.5 && una("sirena:" + S.giorno)) {
      if (vicinoCitta) { sirena(dentro ? 1 : 0.4); P.G.dici("la sirena. Tutti in casa."); }
    }
    /* la musica: il mercato di giorno, la ninna nanna la sera dei segni */
    if (dentro && !caccia) {
      if (mercatoAperto()) {
        var q = null; C.quartieri.forEach(function (qq) { if (qq.id === "mercato") q = qq; });
        var dq = q ? Math.max(0, Math.abs(u.dxT((q.x0 + q.x1) >> 1, mtx)) - ((q.x1 - q.x0) >> 1)) : 99;
        if (dq < 30) suonaMercato(dt, 1 - dq / 30);
      } else if (f === "segni" && h >= 19 && h < 23.5) {
        if (una("ninna:" + S.giorno)) P.G.dici("dalle radio, una ninna nanna");
        suonaNinna(dt, 0.8, false);
      }
    }
    /* le lucine del mercato fanno luce davvero */
    if (lucineAccese() && W.LUCE.dinamiche) {
      fili().forEach(function (fl) {
        if (Math.abs(u.dxPx(fl.x0, me.x)) > 60 * TS) return;
        fl.lamp.forEach(function (l) { if (l.k % 3 === 0) W.LUCE.dinamiche.push({ x: l.x, y: l.y, v: 0.6, rgb: LRGB[(l.k / 3 | 0) % 3] }); });
      });
      var rb = laRuota();
      if (rb && Math.abs(u.dxT(rb.x, mtx)) < 60) W.LUCE.dinamiche.push({ x: rb.x * TS + 10, y: (rb.y - 6) * TS, v: 0.75, rgb: [1, 0.8, 0.5] });
    }
    /* la ruota gira */
    if (ruota) {
      ruota.t += dt; ang += ruota.v * dt; ruota.v = Math.max(0, ruota.v - dt * 4.5);
      if ((ang * 1.3 | 0) !== ((ang - ruota.v * dt) * 1.3 | 0)) P.soffio(0.02, 3500, 5, 0.04);
      if (ruota.t > 2.4) {
        var pr = ruota.premio;
        if (pr[0] === "niente") P.G.dici("niente. La ruota ride.");
        else { var resto = O.aggiungi(pr[0], pr[1]); if (resto > 0 && P.BE) P.BE.cadi(me.x, me.y - 30, { id: pr[0], n: resto }); P.G.dici("la ruota: " + pr[1] + " " + (O.def[pr[0]].nome || pr[0])); P.snd("raccogli"); }
        ruota = null;
      }
    }

    /* il buio come nascondiglio: fermi, dove la luce non arriva */
    var fermo = Math.abs(me.vx) < 8 && !me.aria && !me.nascosto && me.morto <= 0;
    if (fermo && luceQui(me.x, me.y - 20) < 0.3) inBuioT += dt; else inBuioT = 0;
    var eraBuio = inBuio;
    inBuio = caccia && inBuioT > 1.0;
    if (inBuio && !eraBuio) SE.nascosto("buio", Math.floor(me.x / TS), Math.floor((me.y - 2) / TS));

    /* la notte */
    if (caccia) {
      var gp = giornoPorte();
      if (una("caccia:" + gp)) { st.stanotte = []; spente = {}; st.notte = notteN(); bb = null; }
      /* l'hai ucciso: stanotte non cammina più nessuno */
      if (st.ucciso !== gp) {
        if (!bb) { if (!st.visto && dentro) primaVolta(); else nasce(); }
        passoLui(dt);
        /* il battito: più vicino, più forte e più svelto */
        var d = bb ? Math.abs(u.dxPx(bb.x, me.x)) / TS : 999;
        if (d < 45 && me.morto <= 0) {
          battito -= dt;
          if (battito <= 0) { battito = 0.38 + 0.9 * (d / 45); cuore(0.06 + 0.16 * (1 - d / 45)); }
          if (d < 6 && P.G.scossa) P.G.scossa(1.2);
        }
      }
    } else {
      if (bb) { bb.alfa -= dt * 0.6; if (bb.alfa <= 0) bb = null; else bb.stato = "va"; }
      spente = {};
      inBuio = false;
    }
    /* l'alba: si contano i vivi */
    if (S.giorno > 1 && faseDi(S.giorno - 1) === "porte" && h >= ORA_CONTA && h < 12 && una("alba:" + (S.giorno - 1))) {
      var T = tutti(), vivi = T.filter(function (p) { return st.presi[p.id] == null; }).length;
      var nomi = st.stanotte.map(function (id) { return T[id] ? nomeDi(T[id]) : ""; }).filter(Boolean);
      st.conte.push({ g: S.giorno - 1, vivi: vivi, presi: st.stanotte.slice() });
      alba = { t: 0, vivi: vivi, nomi: nomi };
      P.nota(220, 220, 3, 0.03, "sine", 0, 1.2); P.nota(277, 277, 3, 0.025, "sine", 0.3, 1.2); P.nota(330, 330, 3, 0.02, "sine", 0.6, 1.2);
    }
  };

  /* l'occhio in cielo, la notte della caccia: si chiude quando lui è vicino */
  SE.occhio = function () {
    if (!SE.caccia() || !bb) return SE.caccia() ? 0.001 : 0;
    var d = Math.abs(u.dxPx(bb.x, P.C.x)) / TS;
    return 0.001 + Math.max(0, Math.min(1, 1 - (d - 4) / 40));
  };

  /* ============================================================
     IL DISEGNO
     ============================================================ */
  function vede(X, Y, vw, vh, m) { return X > -m && X < vw + m && Y > -m && Y < vh + m; }
  function assi(c, X, Y, w, hh, chiodi) {
    c.fillStyle = "#5e4430"; c.strokeStyle = "rgba(10,6,4,0.7)"; c.lineWidth = 1;
    c.save(); c.translate(X + w / 2, Y + hh / 2);
    [[-0.5, 0], [0.5, 0], [0, 1]].forEach(function (a) {
      c.save(); c.rotate(a[1] ? 0 : a[0]); c.fillRect(-w * 0.62, -2.5, w * 1.24, 5); c.strokeRect(-w * 0.62, -2.5, w * 1.24, 5);
      if (chiodi) { c.fillStyle = "#c9c2b2"; c.fillRect(-w * 0.5, -0.7, 1.4, 1.4); c.fillRect(w * 0.45, -0.7, 1.4, 1.4); c.fillStyle = "#5e4430"; }
      c.restore();
    });
    c.restore();
  }
  /* i fili delle lucine: uno per ogni tratto di strada del mercato */
  function fili() {
    if (C.fili) return C.fili;
    var q = null, L = [];
    C.quartieri.forEach(function (qq) { if (qq.id === "mercato") q = qq; });
    if (q) {
      var x = q.x0;
      while (x < q.x1) {
        while (x < q.x1 && C.edificio[x - C.x0] >= 0) x++;
        var a = x;
        while (x < q.x1 && C.edificio[x - C.x0] < 0) x++;
        if (x - a < 4) continue;
        var y0 = (W.alto[u.giraT(a)] - 6) * TS, sag = 10 + (x - a) * 1.2, n = Math.floor((x - a) * TS / 14), lamp = [];
        for (var k = 1; k < n; k++) { var f = k / n; lamp.push({ x: a * TS + (x - a) * TS * f, y: y0 + sag * 4 * f * (1 - f) + 3, k: k }); }
        L.push({ x0: a * TS, x1: x * TS, y0: y0, sag: sag, lamp: lamp });
      }
    }
    return (C.fili = L);
  }
  var LCOL = ["#c4211c", "#e8c040", "#efe6d0"], LRGB = [[1, 0.3, 0.25], [1, 0.85, 0.4], [1, 0.95, 0.85]];
  function lucineAccese() { return faseDi(S.giorno) === "mercato" && oraH() >= 17.5 && oraH() < 22.5; }
  function lampadine(c, camX, camY, vw, vh, t, accese) {
    fili().forEach(function (fl) {
      var X0 = u.dxPx(camX, fl.x0), X1 = X0 + (fl.x1 - fl.x0), Y0 = fl.y0 - camY;
      if (X1 < -20 || X0 > vw + 20) return;
      if (!accese) {
        c.strokeStyle = "rgba(20,16,14,0.9)"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(X0, Y0); c.quadraticCurveTo((X0 + X1) / 2, Y0 + fl.sag * 2, X1, Y0); c.stroke();
      }
      fl.lamp.forEach(function (l) {
        var bx = X0 + (l.x - fl.x0), by = l.y - camY, j = (l.k + (t * 2 | 0)) % 3;
        if (accese) {
          c.fillStyle = LCOL[j]; c.beginPath(); c.arc(bx, by, 2.6, 0, 6.3); c.fill();
          c.globalCompositeOperation = "lighter"; c.fillStyle = "rgba(255,200,140,0.18)"; c.beginPath(); c.arc(bx, by, 7, 0, 6.3); c.fill(); c.globalCompositeOperation = "source-over";
        } else { c.fillStyle = "rgba(120,110,100,0.8)"; c.beginPath(); c.arc(bx, by, 2.2, 0, 6.3); c.fill(); }
      });
    });
  }
  function disegnaRuota(c, camX, camY) {
    var b = laRuota(); if (!b) return;
    var X = u.dxPx(camX, b.x * TS + 10), Y = (b.y - 7.2) * TS - camY, R = 21;
    c.fillStyle = "#2a2018"; c.fillRect(X - 1.5, Y, 3, 2.2 * TS);
    var COL = ["#b01c18", "#efe6d0", "#e8c040", "#141012"];
    for (var k = 0; k < 8; k++) {
      c.fillStyle = COL[k % 4]; c.beginPath(); c.moveTo(X, Y); c.arc(X, Y, R, ang + k * Math.PI / 4, ang + (k + 1) * Math.PI / 4); c.closePath(); c.fill();
    }
    c.strokeStyle = "#1a1210"; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, R, 0, 6.3); c.stroke();
    c.fillStyle = "#e8c040"; c.beginPath(); c.arc(X, Y, 3, 0, 6.3); c.fill();
    c.fillStyle = "#efe6d0"; c.beginPath(); c.moveTo(X, Y - R + 6); c.lineTo(X - 5, Y - R - 5); c.lineTo(X + 5, Y - R - 5); c.closePath(); c.fill();
  }
  function vittima(c, X, Y, p) {
    var F = p.faccia || {};
    c.save(); c.translate(X, Y);
    c.fillStyle = "#121012"; c.fillRect(-26, -5, 14, 4);
    c.fillStyle = F.cappotto || "#3a3434"; c.fillRect(-14, -8, 22, 8);
    c.fillStyle = F.pelle || "#d8c4a8"; c.beginPath(); c.arc(12, -5, 5, 0, 6.3); c.fill();
    c.fillStyle = F.capelli || "#2a2018"; c.beginPath(); c.arc(13.5, -6, 5, Math.PI * 1.1, Math.PI * 2.2); c.fill();
    c.restore();
  }
  SE.disegna = function (c, camX, camY, vw, vh, t) {
    if (!S || !st || !C) return;
    var f = faseDi(S.giorno), h = oraH();
    /* le assi alle finestre */
    if (porteOggi()) {
      C.case.forEach(function (a) {
        var bar = barricata(a); if (!bar) return;
        a.finestre.forEach(function (fi) {
          var X = u.dxPx(camX, fi.x * TS), Y = fi.y * TS - camY;
          if (vede(X, Y, vw, vh, 40)) assi(c, X, Y, TS, TS * 2, bar === 2);
        });
        /* a pianterreno non ci sono finestre: si inchiodano le porte */
        if (!a.finestre.length && a.piano === 0) {
          var pal = C.pal[a.pal];
          [pal.x0, pal.x0 + pal.w - 1].forEach(function (xd) {
            if (xd < a.x0 - 2 || xd > a.x1 + 2) return;
            var X = u.dxPx(camX, xd * TS), Y = (a.y - 3) * TS - camY;
            if (vede(X, Y, vw, vh, 40)) assi(c, X, Y, TS, TS * 3, bar === 2);
          });
        }
      });
    }
    /* il posto a tavola che rimane */
    var T = tutti(), qui = {};
    for (var id in st.presi) {
      var p = T[id]; if (!p || p.orfano || p.casa == null) continue;
      var a = C.case[p.casa]; if (!a || a.tavolo == null) continue;
      var k = qui[a.i] = (qui[a.i] || 0) + 1;
      var X = u.dxPx(camX, a.tavolo * TS + 10 + (k % 2 ? -5 : 5) * Math.ceil(k / 2)), Y = (a.y - 1) * TS + 6 - camY;
      if (!vede(X, Y, vw, vh, 20)) continue;
      c.fillStyle = "#efe6d0"; c.beginPath(); c.ellipse(X, Y, 4.5, 1.6, 0, 0, 6.3); c.fill();
      c.fillStyle = "rgba(200,220,230,0.8)"; c.fillRect(X + 5, Y - 5, 2.2, 4.5);
      c.fillStyle = "#8a8478"; c.fillRect(X - 7, Y - 1, 1, 2.5);
    }
    /* le botteghe chiuse: assi in croce sulle porte */
    C.negozi.forEach(function (n) {
      if (n.pal < 0 || !SE.bottegaChiusa(n.i)) return;
      var pal = C.pal[n.pal];
      [pal.x0, pal.x0 + pal.w - 1].forEach(function (xd) {
        var X = u.dxPx(camX, xd * TS), Y = (n.y - 3) * TS - camY;
        if (vede(X, Y, vw, vh, 40)) assi(c, X, Y, TS, TS * 3, false);
      });
    });
    /* il mercato: i fili delle lucine e la ruota */
    if (f === "mercato") {
      lampadine(c, camX, camY, vw, vh, t, false);
    }
    /* chi sta mangiando: la preda per terra (niente sangue) */
    if (bb && bb.preda && bb.stato !== "va") {
      var Xv = u.dxPx(camX, bb.x + bb.dir * bb.h * 0.35), Yv = bb.y - camY;
      if (vede(Xv, Yv, vw, vh, 60)) vittima(c, Xv, Yv, bb.preda);
    }
  };
  /* lui: una sagoma nera sopra il buio */
  function sagoma(c, X, Y, t) {
    var s = bb.h / 32, dn = doni(), gamba = dn.passo ? 1.35 : 1, braccio = dn.mani ? 16 : 9;
    c.save();
    c.globalAlpha = bb.alfa;
    c.translate(X + (Math.random() - 0.5) * 0.8, Y);
    c.scale(bb.dir * s, s);
    c.shadowColor = "rgba(225,215,195,0.35)"; c.shadowBlur = 7;
    c.fillStyle = "#000"; c.strokeStyle = "#000"; c.lineCap = "round"; c.lineWidth = 2.8;
    if (bb.stato === "mangia") {
      /* accucciato, di spalle, la testa che va su e giù piano */
      var bob = Math.sin(t * 3) * 0.8;
      c.beginPath(); c.ellipse(-1, -3, 8, 3.5, 0, 0, 6.3); c.fill();
      c.beginPath(); c.ellipse(1, -10, 6.5, 7.5, 0.35, 0, 6.3); c.fill();
      c.beginPath(); c.arc(6 + bob * 0.3, -16 + bob, 6.4, 0, 6.3); c.fill();
      c.beginPath(); c.moveTo(4, -11); c.lineTo(11, -3 + bob); c.stroke();
    } else {
      var sw = Math.sin(bb.passo) * (bb.stato === "fruga" ? 0 : 1), hip = -9 * gamba;
      c.beginPath(); c.moveTo(-1.5, hip); c.lineTo(-1.5 + sw * 4, 0); c.stroke();
      c.beginPath(); c.moveTo(1.5, hip); c.lineTo(1.5 - sw * 4, 0); c.stroke();
      c.beginPath(); c.moveTo(-4, hip + 1); c.lineTo(-4.5, hip - 11); c.quadraticCurveTo(0, hip - 13, 4.5, hip - 11); c.lineTo(4, hip + 1); c.closePath(); c.fill();
      var fr = bb.fruga > 0;
      c.beginPath(); c.moveTo(3, hip - 9); c.lineTo(fr ? 3 + braccio : 3 - sw * 3, fr ? hip - 6 : hip - 9 + braccio); c.stroke();
      c.beginPath(); c.moveTo(-3, hip - 9); c.lineTo(-3 + sw * 3, hip - 9 + braccio); c.stroke();
      var tilt = bb.stato === "cerca" ? Math.sin(t * 1.7) * 1.5 : 0;
      c.beginPath(); c.arc(0.5 + tilt, hip - 17.5, 6.6, 0, 6.3); c.fill();
    }
    c.restore();
  }
  SE.disegnaSopra = function (c, camX, camY, vw, vh, t) {
    if (!C || !S) return;
    /* il mercato: la ruota e, la sera, le lucine accese sopra il buio */
    if (faseDi(S.giorno) === "mercato") {
      if (lucineAccese()) lampadine(c, camX, camY, vw, vh, t, true);
      disegnaRuota(c, camX, camY);
    }
    if (!bb) return;
    var X = u.dxPx(camX, bb.x), Y = bb.y - camY;
    if (vede(X, Y, vw, vh, bb.h + 40)) sagoma(c, X, Y, t);
  };
  /* il bordo che si stringe quando è vicino, e l'alba con i nomi */
  SE.disegnaHUD = function (c, VW, VH, dt, FONT) {
    if (bb && P.C.morto <= 0) {
      var d = Math.abs(u.dxPx(bb.x, P.C.x)) / TS;
      if (d < 30) {
        var k = 1 - d / 30;
        var g = c.createRadialGradient(VW / 2, VH / 2, Math.min(VW, VH) * (0.55 - 0.25 * k), VW / 2, VH / 2, Math.max(VW, VH) * 0.75);
        g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0," + (0.75 * k) + ")");
        c.fillStyle = g; c.fillRect(0, 0, VW, VH);
      }
    }
    if (alba) {
      alba.t += dt;
      var a = Math.min(1, alba.t * 0.8, (9 - alba.t) * 0.6);
      if (a <= 0) { alba = null; return; }
      c.save(); c.globalAlpha = a; c.textAlign = "center";
      c.fillStyle = "rgba(10,8,8,0.55)"; c.fillRect(0, VH * 0.3 - 40, VW, 150);
      c.font = "bold 30px " + FONT; c.fillStyle = "#efe6d0"; c.fillText("L ' A L B A", VW / 2, VH * 0.3);
      c.font = "15px " + FONT; c.fillStyle = "rgba(235,228,209,0.85)";
      c.fillText("si contano i vivi: " + alba.vivi, VW / 2, VH * 0.3 + 32);
      c.fillStyle = alba.nomi.length ? "#c4211c" : "rgba(235,228,209,0.7)";
      var riga = alba.nomi.length ? "presi stanotte: " + alba.nomi.join(" · ") : "stanotte non ha preso nessuno";
      c.font = "13px " + FONT;
      while (c.measureText(riga).width > VW - 30 && riga.length > 20) riga = riga.slice(0, riga.lastIndexOf(" · ")) + " …";
      c.fillText(riga, VW / 2, VH * 0.3 + 58);
      c.restore();
    }
  };
  /* per le prove nel browser */
  SE.lui = function () { return bb; };
  SE.stato = function () { return st; };
  SE.prova = function () { return { citta: !!C, giorno: S && S.giorno, ora: S && oraH(), fase: S && faseDi(S.giorno) }; };
})(typeof window !== "undefined" ? window : globalThis);
