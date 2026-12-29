/* ============================================================
   IL PIANETA — LE BESTIE (bestie.js)
   Chi abita il pianeta, e quello che vola.

   LE BESTIE, per posto:
     spiaggia, piana   cani di cenere (corrono e mordono), gabbiani
                       ciechi (scendono in picchiata)
     mare              gabbiani ciechi
     bosco rosso       ragni (saltano addosso), frutti-occhio (piangono
                       lacrime che fanno male)
     rovine            statue senza testa (lente, pesanti), teste di
                       marmo che rotolano
     città             ombre (compaiono accanto, nel buio), poliziotti
                       del latte (di notte)
     fabbriche         poliziotti del latte (sparano), balie di lamiera
     sotto terra       falene (vanno verso la luce), vermi di carne
                       (nuotano nella roccia), ragni
     di notte, ovunque in superficie: i morti, con la lampada al posto
                       della testa
   Chi non attacca: le sagome con la valigia (parlano), e l'armaiolo
   della città (cambia le cose con le ossa).

   (Il ragno grande come il sole non c'è più: il nido nel bosco è vuoto.)

   Qui stanno anche i colpi in volo (P.PR), le cose cadute per terra
   e le particelle (P.FX).
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, B = P.B, D = B.def, W = P.W, O = P.O, C = P.C;
  var TS = P.TS, LH = P.LH, WPX = P.WPX;

  var BE = P.BE = {};
  var tutti = BE.tutti = [];
  var cadute = BE.cadute = [];

  /* ============================================================
     LE PARTICELLE
     ============================================================ */
  var FX = P.FX = {};
  var parti = [], scritte = [], fulmini = [], fumetti = [];
  FX.polvere = function (x, y, col, n) {
    for (var i = 0; i < n; i++) parti.push({ x: x, y: y, vx: (Math.random() - 0.5) * 160, vy: -Math.random() * 160, g: 600, t: 0, vita: 0.4 + Math.random() * 0.4, col: col, s: 2 + Math.random() * 2 });
  };
  FX.sangue = function (x, y, n) {
    for (var i = 0; i < n; i++) parti.push({ x: x, y: y, vx: (Math.random() - 0.5) * 220, vy: -Math.random() * 200, g: 900, t: 0, vita: 0.5 + Math.random() * 0.5, col: Math.random() < 0.5 ? "#8a0c10" : "#c0181c", s: 2 + Math.random() * 2.5 });
  };
  FX.scintille = function (x, y, col, n) {
    for (var i = 0; i < n; i++) parti.push({ x: x, y: y, vx: (Math.random() - 0.5) * 380, vy: (Math.random() - 0.5) * 380, g: 200, t: 0, vita: 0.25 + Math.random() * 0.3, col: col, s: 1.5 + Math.random() * 1.5, luce: 1 });
  };
  FX.fumo = function (x, y, n, col) {
    for (var i = 0; i < n; i++) parti.push({ x: x + (Math.random() - 0.5) * 30, y: y + (Math.random() - 0.5) * 30, vx: (Math.random() - 0.5) * 60, vy: -20 - Math.random() * 40, g: -20, t: 0, vita: 0.8 + Math.random() * 0.8, col: col || "#1a1620", s: 6 + Math.random() * 10, fumo: 1 });
  };
  /* l'acqua: lo spruzzo di chi ci entra, le bolle di chi ci sta sotto */
  FX.spruzzo = function (x, y, col, n) {
    for (var i = 0; i < n; i++) parti.push({ x: x + (Math.random() - 0.5) * 20, y: y, vx: (Math.random() - 0.5) * 200, vy: -80 - Math.random() * 260, g: 800, t: 0, vita: 0.5 + Math.random() * 0.4, col: col, s: 2 + Math.random() * 2.5 });
  };
  FX.bolla = function (x, y) {
    parti.push({ x: x + (Math.random() - 0.5) * 8, y: y, vx: (Math.random() - 0.5) * 20, vy: -40, g: -220, t: 0, vita: 0.7 + Math.random() * 0.5, col: "rgba(215,238,255,0.75)", s: 2 + Math.random() * 2 });
  };
  FX.numero = function (x, y, n, col) {
    scritte.push({ x: x + (Math.random() - 0.5) * 10, y: y, t: 0, testo: typeof n === "number" ? String(Math.round(n)) : String(n), col: col || "#efe6d0" });
  };
  FX.parla = function (chi, testo, sec) {
    for (var i = fumetti.length - 1; i >= 0; i--) if (fumetti[i].chi === chi) fumetti.splice(i, 1);
    fumetti.push({ chi: chi, testo: testo, t: 0, vita: sec || 3.5 });
  };

  /* ============================================================
     IL CORPO DELLE BESTIE — la stessa fisica a blocchi, più semplice
     ============================================================ */
  function tocca(e, x, y) {
    var x0 = Math.floor((x - e.w) / TS), x1 = Math.floor((x + e.w - 0.01) / TS);
    var y0 = Math.floor((y - e.h) / TS), y1 = Math.floor((y - 0.01) / TS);
    for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) {
      var id = W.fg(tx, ty);
      if (B.solido(id)) return true;
      if (B.piatto(id) && e.yPrima <= ty * TS + 0.5 && y > ty * TS && e.vy >= 0) return true;
    }
    return false;
  }
  /* dentro un blocco pieno? (le piattaforme non contano) */
  function pieno(e, x, y) {
    var x0 = Math.floor((x - e.w) / TS), x1 = Math.floor((x + e.w - 0.01) / TS);
    var y0 = Math.floor((y - e.h) / TS), y1 = Math.floor((y - 0.01) / TS);
    for (var ty = y0; ty <= y1; ty++) for (var tx = x0; tx <= x1; tx++) if (B.solido(W.fg(tx, ty))) return true;
    return false;
  }
  /* incastrato in un muro (un blocco rimesso a posto addosso, una
     maceria, uno nato dentro un palazzo): si esce verso l'alto, se no
     di lato, verso il lato più vicino che è libero */
  function disincastra(e) {
    var k, s;
    for (k = 1; k <= 6; k++) if (!pieno(e, e.x, e.y - k * TS)) { e.y -= k * TS; e.vy = 0; return true; }
    for (k = 1; k <= 5; k++) for (s = -1; s <= 1; s += 2) {
      var nx = e.x + s * k * TS;
      if (!pieno(e, nx, e.y)) { e.x = u.giraPx(nx); e.vx = 0; return true; }
    }
    return false;
  }
  BE.disincastra = function (e) { return pieno(e, e.x, e.y) && disincastra(e); };
  function muoviCorpo(e, dt) {
    if (!e.s.boss && !e.s.scava && e.specie !== "colosso") {
      e.tIncastro = (e.tIncastro || 0) - dt;
      if (e.tIncastro <= 0) { e.tIncastro = 0.2; if (pieno(e, e.x, e.y)) disincastra(e); }
    }
    var g = e.nuota ? 400 : 1650;
    if (!e.vola) { e.vy += g * dt; if (e.vy > 900) e.vy = 900; }
    var dx = e.vx * dt, dy = e.vy * dt;
    var n = Math.max(1, Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 6));
    e.muro = 0;
    var terra = false;
    for (var i = 0; i < n; i++) {
      var nx = e.x + dx / n;
      e.yPrima = e.y;
      if (!tocca(e, nx, e.y)) e.x = nx;
      else if (!e.vola && !e.aria && !tocca(e, nx, e.y - TS - 1) && !tocca(e, e.x, e.y - TS - 1)) { e.y -= TS; e.x = nx; }
      else { e.muro = Math.sign(dx); dx = 0; e.vx = e.rimbalza ? -e.vx * 0.6 : 0; }
      var ny = e.y + dy / n;
      if (!tocca(e, e.x, ny)) e.y = ny;
      else {
        if (dy > 0) { e.y = Math.floor(ny / TS) * TS; if (tocca(e, e.x, e.y)) e.y -= 0.01; terra = true; }
        else e.y = Math.ceil((ny - e.h) / TS) * TS + e.h;
        if (e.vola) e.vy = -e.vy * 0.5; else e.vy = 0;
        dy = 0;
      }
    }
    if (!terra && !e.vola) { e.yPrima = e.y; terra = e.vy >= 0 && tocca(e, e.x, e.y + 1); }
    e.aria = !terra;
    e.x = u.giraPx(e.x);
    e.nuota = W.liq(Math.floor(e.x / TS), Math.floor((e.y - e.h / 2) / TS)) >= 3;
  }

  /* LE CITTÀ SONO DELLA CITTÀ. I mostri nascono fuori e fuori restano:
     al bordo si fermano, entrano solo quelli delle ondate (assedio.js:
     `assalto`). I poliziotti del latte, come i soldati, non ti toccano
     finché non colpisci loro o la gente (la rabbia dura un po'). */
  function inCittaPx(x) { return !!(W.quartiere && W.quartiere(Math.floor(u.giraPx(x) / TS))); }
  function fuoriLegge(e) {
    var s = e.s;
    return !s.amico && !s.neutro && !s.innocuo && !s.boss && !s.resta && !s.citta && !e.assalto && e.specie !== "poliziotto";
  }
  function calmo(e) {
    return e.specie === "poliziotto" && !(e.rabbia > 0) && !(P.AS && P.AS.ira && P.AS.ira());
  }

  function versoC(e) { return u.dxPx(e.x, C.x); }
  function distC(e) {
    var dx = u.dxPx(e.x, C.x), dy = (C.y - 23) - (e.y - e.h / 2);
    return Math.sqrt(dx * dx + dy * dy);
  }
  function vivoC() { return C.morto <= 0; }

  /* ============================================================
     LE SPECIE
     ============================================================ */
  var SPECIE = BE.SPECIE = {
    cane: { nome: "cane di cenere", vita: 30, danno: 10, w: 16, h: 24, vel: 165, kb: 260, giro: 360, cadono: [["osso", 1, 3, 0.8], ["cenere", 1, 3, 0.4]] },
    gabbiano: { nome: "gabbiano cieco", vita: 18, danno: 8, w: 14, h: 14, vel: 170, vola: 1, kb: 180, giro: 420, cadono: [["osso", 1, 2, 0.6], ["occhio", 1, 1, 0.08]] },
    ragno: { nome: "ragno", vita: 26, danno: 9, w: 15, h: 16, vel: 150, kb: 200, giro: 380, cadono: [["seta", 1, 2, 0.7], ["occhio", 1, 1, 0.1]] },
    frutto: { nome: "frutto-occhio", vita: 22, danno: 8, w: 13, h: 26, vel: 70, vola: 1, kb: 120, giro: 460, cadono: [["occhio", 1, 2, 0.6]] },
    statua: { nome: "statua senza testa", vita: 95, danno: 22, w: 16, h: 52, vel: 60, kb: 380, giro: 320, pesante: 1, cadono: [["marmo", 2, 6, 0.9], ["osso", 2, 5, 0.5]] },
    testa: { nome: "testa di marmo", vita: 36, danno: 14, w: 14, h: 28, vel: 230, kb: 300, giro: 380, cadono: [["marmo", 1, 3, 0.8]] },
    ombra: { nome: "ombra che parla", vita: 40, danno: 13, w: 12, h: 52, vel: 120, kb: 220, giro: 520, buio: 1, cadono: [["osso", 2, 5, 0.7], ["occhio", 1, 1, 0.15]] },
    poliziotto: { nome: "poliziotto del latte", vita: 48, danno: 9, w: 12, h: 50, vel: 110, kb: 200, giro: 560, cadono: [["ferro", 1, 3, 0.8], ["latte", 1, 1, 0.25], ["osso", 1, 3, 0.5]] },
    balia: { nome: "balia di lamiera", vita: 170, danno: 20, w: 24, h: 70, vel: 55, kb: 420, giro: 600, pesante: 1, cadono: [["ferro", 4, 9, 1], ["latte", 1, 3, 0.8], ["lamiera", 3, 8, 0.6]] },
    verme: { nome: "verme di carne", vita: 60, danno: 14, w: 14, h: 14, vel: 150, vola: 1, scava: 1, kb: 220, giro: 400, cadono: [["carne", 2, 5, 0.9], ["osso", 1, 3, 0.5]] },
    falena: { nome: "falena", vita: 12, danno: 6, w: 10, h: 10, vel: 140, vola: 1, kb: 100, giro: 360, cadono: [["seta", 1, 1, 0.3]] },
    morto: { nome: "morto con la lampada", vita: 52, danno: 15, w: 12, h: 54, vel: 72, kb: 240, giro: 440, cadono: [["osso", 2, 6, 0.9], ["lumino", 1, 2, 0.3]] },
    figlio: { nome: "figlio del ragno", vita: 14, danno: 7, w: 11, h: 11, vel: 170, kb: 140, giro: 900, cadono: [["seta", 1, 1, 0.4]] },
    sagoma: { nome: "sagoma con la valigia", vita: 30, danno: 0, w: 11, h: 52, vel: 40, amico: 1 },
    armaiolo: { nome: "l'armaiolo", vita: 120, danno: 0, w: 12, h: 54, vel: 0, amico: 1 },
    ragnosole: { nome: "il ragno grande come il sole", vita: 1500, danno: 22, w: 60, h: 70, vel: 260, vola: 1, kb: 420, giro: 2000, boss: 1, cadono: [] },
    /* LE BESTIE DELLE REGIONI (regioni.js). `come`: si muovono come una
       specie di prima (il cane, il ragno, l'ombra...), ma sono loro.
       "guarda" è nuovo: si muove solo quando non lo guardi */
    peluche: { nome: "peluche scucito", vita: 34, danno: 10, w: 14, h: 30, vel: 135, kb: 240, giro: 380, come: "cane", cadono: [["seta", 1, 3, 0.8], ["osso", 1, 2, 0.4]] },
    pagliaccio: { nome: "il pagliaccio", vita: 48, danno: 14, w: 12, h: 54, vel: 130, kb: 240, giro: 520, come: "ombra", buio: 1, frasi: ["«ridi.»", "«lo spettacolo è finito.»", "«un biglietto, solo uno.»", "«la ruota gira ancora.»"], cadono: [["osso", 2, 5, 0.7], ["lumino", 1, 3, 0.4]] },
    testatv: { nome: "testa di televisore", vita: 50, danno: 9, w: 13, h: 52, vel: 100, kb: 200, giro: 540, come: "poliziotto", proj: "raggio", luce: 0.5, cadono: [["vetro", 1, 3, 0.6], ["ferro", 1, 2, 0.5], ["occhio", 1, 1, 0.12]] },
    scintilla: { nome: "scintilla", vita: 14, danno: 8, w: 10, h: 10, vel: 190, vola: 1, kb: 120, giro: 460, come: "falena", luce: 0.6, cadono: [["ferro", 1, 1, 0.3]] },
    pilone: { nome: "pilone che cammina", vita: 150, danno: 20, w: 20, h: 66, vel: 52, kb: 420, giro: 520, pesante: 1, polvere: 1, come: "statua", cadono: [["ferro", 3, 7, 1], ["lamiera", 1, 4, 0.5]] },
    parassita: { nome: "parassita della balena", vita: 20, danno: 8, w: 13, h: 12, vel: 160, kb: 160, giro: 380, come: "ragno", cadono: [["carne", 1, 2, 0.6], ["osso", 1, 1, 0.4]] },
    annegato: { nome: "annegato", vita: 46, danno: 13, w: 12, h: 52, vel: 70, kb: 220, giro: 420, come: "morto", cadono: [["osso", 2, 4, 0.8], ["seta", 1, 2, 0.3]] },
    bambola: { nome: "bambola", vita: 22, danno: 9, w: 10, h: 26, vel: 170, kb: 160, giro: 460, come: "guarda", polvere: 1, cadono: [["seta", 1, 3, 0.8], ["occhio", 1, 1, 0.15]] },
    pidocchio: { nome: "pidocchio", vita: 24, danno: 8, w: 15, h: 14, vel: 150, kb: 180, giro: 400, come: "ragno", cadono: [["seta", 1, 2, 0.6], ["carne", 1, 1, 0.3]] },
    spaventapasseri: { nome: "spaventapasseri", vita: 60, danno: 16, w: 14, h: 56, vel: 190, kb: 300, giro: 560, come: "guarda", cadono: [["legno", 2, 4, 0.8], ["seta", 1, 2, 0.4]] },
    corvo: { nome: "corvo", vita: 14, danno: 7, w: 13, h: 12, vel: 190, vola: 1, kb: 140, giro: 440, come: "gabbiano", cadono: [["occhio", 1, 1, 0.2], ["osso", 1, 1, 0.4]] },
    pupazzo: { nome: "pupazzo di latte", vita: 40, danno: 9, w: 16, h: 40, vel: 55, kb: 160, giro: 520, come: "poliziotto", proj: "neve", polvere: 1, cadono: [["neve di latte", 2, 5, 0.9], ["latte", 1, 1, 0.3]] },
    dentiera: { nome: "dentiera", vita: 30, danno: 13, w: 14, h: 14, vel: 210, kb: 260, giro: 400, come: "testa", polvere: 1, cadono: [["smalto", 1, 3, 0.8], ["osso", 1, 2, 0.5]] }
  };

  function nasce(specie, x, y, o) {
    var s = SPECIE[specie];
    var e = {
      specie: specie, s: s, x: u.giraPx(x), y: y, vx: 0, vy: 0, w: s.w, h: s.h,
      vita: s.vita, vitaMax: s.vita, dir: Math.random() < 0.5 ? 1 : -1, aria: true,
      t: Math.random() * 10, stato: "giro", tStato: 0, ferito: 0, colpoT: 0,
      vola: !!s.vola, sanguina: 0, brucia: 0, lento: 0, colpitoDa: {}, seme: Math.random() * 1000
    };
    if (o) for (var k in o) if (o.hasOwnProperty(k)) e[k] = o[k];
    tutti.push(e);
    return e;
  }
  BE.nasce = nasce;
  BE.muovi = function (e, dt) { muoviCorpo(e, dt); };

  /* ============================================================
     CHI NASCE, DOVE, QUANDO
     ============================================================ */
  var spawnT = 0;
  /* le regioni del mondo grande: i loro mostri, e se esce null quelli
     della famiglia a cui somigliano */
  var PER_REGIONE = {
    lunapark: function (r, notte) { return notte && r < 0.5 ? "pagliaccio" : r < 0.75 ? "peluche" : null; },
    televisori: function (r) { return r < 0.65 ? "testatv" : "scintilla"; },
    antenne: function (r) { return r < 0.5 ? "scintilla" : r < 0.72 ? "pilone" : null; },
    balena: function (r) { return r < 0.6 ? "parassita" : null; },
    allagata: function (r) { return r < 0.65 ? "annegato" : "gabbiano"; },
    palude: function (r) { return r < 0.6 ? "bambola" : null; },
    capelli: function (r) { return r < 0.65 ? "pidocchio" : null; },
    grano: function (r) { return r < 0.4 ? "corvo" : r < 0.7 ? "spaventapasseri" : null; },
    ghiaccio: function (r) { return r < 0.55 ? "pupazzo" : null; },
    denti: function (r) { return r < 0.6 ? "dentiera" : null; }
  };
  function sceltaSpecie(bio, sotto, notte, profondo, regione) {
    var r = Math.random();
    if (sotto) {
      if (profondo && r < 0.3) return "verme";
      if (r < 0.55) return "falena";
      if (r < 0.85) return "ragno";
      return profondo ? "verme" : "cane";
    }
    var pr = PER_REGIONE[regione];
    if (pr && Math.random() < 0.75) { var sp = pr(Math.random(), notte); if (sp) return sp; }
    if (notte && r < 0.45) return bio === "citta" || bio === "fabbriche" ? (Math.random() < 0.5 ? "poliziotto" : "morto") : "morto";
    if (notte && r < 0.6 && bio === "citta") return "ombra";
    switch (bio) {
      case "mare": return "gabbiano";
      case "spiaggia": return r < 0.6 ? "cane" : "gabbiano";
      case "piana": return r < 0.75 ? "cane" : "gabbiano";
      case "bosco": return r < 0.6 ? "ragno" : "frutto";
      case "rovine": return r < 0.5 ? "statua" : "testa";
      case "citta": return r < 0.6 ? "ombra" : "testa";
      case "fabbriche": return r < 0.8 ? "poliziotto" : "balia";
    }
    return "cane";
  }

  function trovaPosto(sotto, vola, scava) {
    for (var tent = 0; tent < 14; tent++) {
      var lato = Math.random() < 0.5 ? -1 : 1;
      var dxT = lato * (24 + Math.floor(Math.random() * 18));
      var tx = u.giraT(Math.floor(C.x / TS) + dxT);
      var ty;
      if (!sotto) {
        ty = Math.floor(C.y / TS) - 18;
        if (vola) { ty = Math.floor(C.y / TS) - 8 - Math.floor(Math.random() * 8); if (!W.fg(tx, ty) && !W.fg(tx, ty - 1)) return { x: tx, y: ty }; continue; }
        var k = 0;
        while (!B.solido(W.fg(tx, ty)) && k++ < 50) ty++;
        if (k >= 50 || W.liq(tx, ty - 1) > 3) continue;
        if (W.fg(tx, ty - 1) && !D[W.fg(tx, ty - 1)].appoggio && W.fg(tx, ty - 1) !== 33) continue;
        if (B.solido(W.fg(tx, ty - 2)) || B.solido(W.fg(tx, ty - 3))) continue;
        return { x: tx, y: ty - 1 };
      } else {
        ty = Math.floor(C.y / TS) + Math.floor((Math.random() - 0.5) * 30);
        if (scava) { if (B.solido(W.fg(tx, ty))) return { x: tx, y: ty }; continue; }
        if (W.fg(tx, ty) || W.fg(tx, ty - 1) || W.fg(tx, ty - 2)) continue;
        if (vola) return { x: tx, y: ty };
        var k2 = 0;
        while (!B.solido(W.fg(tx, ty + 1)) && k2++ < 20) ty++;
        if (k2 >= 20) continue;
        return { x: tx, y: ty };
      }
    }
    return null;
  }

  /* la stazione della metro (terra.js), con un margine in blocchi */
  function inStazione(tx, ty, mg) {
    /* tutte le fermate della linea, non solo quella della spiaggia */
    var m = W.fermataVicina ? W.fermataVicina(tx).f : W.luoghi.metro;
    if (!m) return false;
    var dx = u.dxT(m.hx0 - 6, tx);
    return dx >= -mg && dx <= (m.hx1 - m.hx0) + 12 + mg && ty >= m.cielo - 4 - mg && ty <= m.by + 2 + mg;
  }
  function passoNascite(dt, notte) {
    spawnT -= dt;
    if (spawnT > 0) return;
    spawnT = 1.1;
    var tx = Math.floor(C.x / TS), ty = Math.floor(C.y / TS);
    var sup = W.alto[u.giraT(tx)];
    var sotto = ty > sup + 12;
    /* le regioni del mondo grande chiamano i mostri della famiglia a
       cui somigliano, finché non avranno i loro */
    var bio = W.famiglia(tx);
    var ostili = 0, sagome = 0;
    for (var i = 0; i < tutti.length; i++) {
      var e = tutti[i];
      if (e.s.amico) { if (e.specie === "sagoma") sagome++; }
      else if (!e.s.neutro && !e.assalto && !(e.specie === "poliziotto" && !(e.rabbia > 0))) ostili++;
    }
    /* vicino alla metro, di giorno, si respira */
    var tregua = !notte && Math.abs(u.dxT(tx, W.luoghi.risveglio.x)) < 45 && !sotto;
    /* e in stazione non nasce niente, né di giorno né di notte: la fossa
       dei binari è buia, ma è del treno (metro.js) */
    if (inStazione(tx, ty, 12)) tregua = true;
    /* a Lucidus City, di giorno, c'è la gente: i mostri aspettano la notte */
    var inCitta = !!(W.quartiere && W.quartiere(tx));
    if (inCitta && !notte && !sotto) tregua = true;
    /* la notte delle porte in città cammina solo lui (settimana.js) */
    if (inCitta && !sotto && P.SE && P.SE.caccia()) tregua = true;
    var cap = tregua ? 0 : sotto ? 6 : notte ? 9 : 4;
    if (BE.boss()) cap = Math.min(cap, 2);
    if (ostili < cap && Math.random() < 0.65) {
      var specie = sceltaSpecie(bio, sotto, notte, ty > W.STRATO.miniere.y0 + 20, W.bioma(tx));
      var s = SPECIE[specie];
      var p = trovaPosto(sotto, s.vola, s.scava);
      if (p && !inStazione(p.x, p.y, 8) && !inCittaPx(p.x * TS)) {
        /* sotto terra si nasce solo al buio */
        if (!sotto || W.LUCE.a(p.x * TS, p.y * TS) < 0.35 || s.scava) {
          if (!(s.buio && !notte && W.LUCE.a(p.x * TS, p.y * TS) > 0.5)) nasce(specie, p.x * TS + TS / 2, (p.y + 1) * TS);
        }
      }
    }
    /* le sagome: di giorno, sulla spiaggia e in città */
    if (!notte && !sotto && !inCitta && (bio === "spiaggia" || bio === "citta" || bio === "piana") && sagome < 3 && Math.random() < 0.3) {
      var q = trovaPosto(false, false, false);
      if (q) nasce("sagoma", q.x * TS + TS / 2, (q.y + 1) * TS, { valigia: Math.random() < 0.7 });
    }
    /* l'armaiolo sta all'armeria, sempre */
    var arm = W.luoghi.armeria;
    if (arm && !BE.armaiolo && Math.abs(u.dxT(tx, arm.x)) < 70) {
      BE.armaiolo = nasce("armaiolo", arm.x * TS + TS / 2, (arm.y + 1) * TS, { dir: -1 });
    }
  }

  /* ============================================================
     IL CERVELLO
     ============================================================ */
  var FRASI_SAGOMA = [
    "«la valigia è leggera. dentro non c'è niente.»",
    "«il treno passa quando passa.»",
    "«non scavare sotto il mare.»",
    "«di notte escono i morti. non guardare la lampada.»",
    "«l'armeria è in città. si paga in ossa.»",
    "«se dove non va nessuno senti piangere un bambino, torna indietro.»",
    "«quello che costruisci resta. anche quando non ci sei.»",
    "«se cammini sempre dritto, torni qui.»",
    "«più giù la roccia ha gli occhi.»",
    "«il latte delle fabbriche cura. la polizia no.»",
    "«ho perso il biglietto. non serve, tanto.»"
  ];
  var FRASI_ARMAIOLO = [
    "«ossa, ferro, occhi. tutto ha un prezzo.»",
    "«le armi cambiano ogni giorno. come le facce.»",
    "«quella che piange è la migliore. non chiedermi perché.»",
    "«E, se vuoi guardare.»"
  ];

  function pensa(e, dt, notte) {
    var s = e.s, dC = distC(e), vx = versoC(e), sv = Math.sign(vx) || 1;
    var vede = vivoC() && dC < s.giro && !calmo(e);
    if (e.rabbia > 0) e.rabbia -= dt;
    var vel = s.vel * (e.lento > 0 ? 0.45 : 1);
    /* chi ha un `come` si muove come quella specie */
    var tipo = s.come || e.specie;
    e.t += dt;
    e.tStato += dt;
    switch (tipo) {
      case "cane": case "statua": case "morto": case "poliziotto": case "balia": case "testa": {
        var tiene = tipo === "poliziotto" ? 220 : tipo === "balia" ? 260 : 0;
        if (vede) {
          e.dir = sv;
          var vuole = Math.abs(vx) > tiene ? sv : (Math.abs(vx) < tiene * 0.6 ? -sv : 0);
          var acc = tipo === "testa" ? 500 : 900;
          e.vx += vuole * acc * dt;
          var lim = vel * (tipo === "cane" && dC < 140 ? 1.5 : 1);
          if (Math.abs(e.vx) > lim) e.vx = Math.sign(e.vx) * lim;
          if (!vuole) e.vx *= 0.9;
          /* un muro davanti, o il coniglio più in alto: si salta */
          if (!e.aria && (e.muro || (C.y < e.y - 70 && Math.abs(vx) < 120)) && tipo !== "statua" && tipo !== "balia") {
            e.vy = tipo === "testa" ? -520 : -560; e.aria = true;
          }
          if (!e.aria && e.muro && (tipo === "statua" || tipo === "balia")) e.vy = -430;
          /* il cane, vicino, si lancia */
          if (tipo === "cane" && !e.aria && dC < 130 && e.colpoT <= 0) { e.vy = -380; e.vx = sv * 330; e.colpoT = 1.4; }
          /* chi spara */
          if ((tipo === "poliziotto" || tipo === "balia") && e.colpoT <= 0 && dC < 520) {
            spara(e);
            e.colpoT = tipo === "balia" ? 2.2 : 1.6 + Math.random() * 0.8;
          }
        } else {
          if (e.tStato > 2 + Math.random() * 3) { e.tStato = 0; e.dir = Math.random() < 0.5 ? -1 : 1; e.ferma = Math.random() < 0.4; }
          e.vx = e.ferma ? e.vx * 0.85 : e.dir * vel * 0.4;
          if (e.muro && !e.aria) { e.vy = -420; }
        }
        if (tipo === "testa") e.rot = (e.rot || 0) + e.vx * dt / 14;
        muoviCorpo(e, dt);
        break;
      }
      case "ragno": case "figlio": {
        if (vede) {
          e.dir = sv;
          if (!e.aria) {
            e.vx += sv * 1000 * dt;
            if (Math.abs(e.vx) > vel) e.vx = Math.sign(e.vx) * vel;
            if (e.colpoT <= 0 && dC < 260) {
              /* il salto del ragno: dritto addosso */
              var dy = (C.y - 30) - e.y;
              e.vy = Math.max(-720, Math.min(-300, dy * 2.4 - 260));
              e.vx = sv * Math.min(420, Math.abs(vx) * 2 + 120);
              e.colpoT = 1.1 + Math.random();
              e.aria = true;
            }
            if (e.muro) e.vy = -560;
          }
        } else {
          if (e.tStato > 2) { e.tStato = 0; e.dir = -e.dir; }
          if (!e.aria) e.vx = e.dir * vel * 0.35;
        }
        muoviCorpo(e, dt);
        break;
      }
      case "gabbiano": case "falena": case "frutto": {
        var tx = C.x, ty = C.y - 90;
        if (tipo === "falena") {
          /* la falena va dove c'è luce: il coniglio ne ha sempre un po' */
          ty = C.y - 40 + Math.sin(e.t * 3) * 40;
          tx = C.x + Math.cos(e.t * 2.3 + e.seme) * 60;
        }
        if (tipo === "frutto") { ty = C.y - 150 + Math.sin(e.t) * 20; tx = C.x + Math.sin(e.t * 0.5 + e.seme) * 160; }
        if (tipo === "gabbiano" && e.stato === "picchiata") { tx = C.x; ty = C.y - 20; }
        if (vede) {
          var dx2 = u.dxPx(e.x, tx), dy2 = ty - e.y, dd = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1;
          var vv = e.stato === "picchiata" ? vel * 2.2 : vel;
          e.vx += (dx2 / dd * vv - e.vx) * Math.min(1, dt * 2.5);
          e.vy += (dy2 / dd * vv - e.vy) * Math.min(1, dt * 2.5);
          if (tipo === "gabbiano") {
            if (e.stato !== "picchiata" && e.colpoT <= 0 && dC < 300) { e.stato = "picchiata"; e.tStato = 0; }
            if (e.stato === "picchiata" && e.tStato > 1.1) { e.stato = "giro"; e.colpoT = 2 + Math.random() * 2; e.vy = -200; }
          }
          if (tipo === "frutto" && e.colpoT <= 0 && dC < 420) {
            /* il frutto piange: una lacrima pesante */
            P.PR.spara({ x: e.x, y: e.y - 10, vx: sv * 60 + (Math.random() - 0.5) * 60, vy: 0, grav: 900, tipo: "lacrima", danno: e.s.danno, amico: false, vita: 3 });
            e.colpoT = 1.3 + Math.random();
          }
        } else {
          e.vx += (Math.cos(e.t * 0.7 + e.seme) * vel * 0.4 - e.vx) * dt;
          e.vy += (Math.sin(e.t * 1.1 + e.seme) * vel * 0.3 - e.vy) * dt;
        }
        e.dir = e.vx >= 0 ? 1 : -1;
        muoviCorpo(e, dt);
        break;
      }
      case "verme": {
        /* nuota nella roccia: un'onda verso il coniglio */
        var dx3 = u.dxPx(e.x, C.x), dy3 = (C.y - 20) - e.y;
        var d3 = Math.sqrt(dx3 * dx3 + dy3 * dy3) || 1;
        if (vede) {
          var ang = Math.atan2(dy3, dx3) + Math.sin(e.t * 3) * 0.6;
          e.vx += (Math.cos(ang) * vel - e.vx) * dt * 2;
          e.vy += (Math.sin(ang) * vel - e.vy) * dt * 2;
        } else { e.vx = Math.cos(e.t * 0.4 + e.seme) * vel * 0.4; e.vy = Math.sin(e.t * 0.7) * vel * 0.3; }
        e.x = u.giraPx(e.x + e.vx * dt); e.y += e.vy * dt;
        e.y = Math.max(TS * 4, Math.min(LH * TS - TS * 6, e.y));
        e.coda = e.coda || [];
        e.coda.unshift({ x: e.x, y: e.y });
        if (e.coda.length > 26) e.coda.pop();
        e.dir = e.vx >= 0 ? 1 : -1;
        break;
      }
      case "ombra": {
        /* l'ombra non cammina: compare accanto, colpisce, sparisce */
        e.alfa = e.alfa == null ? 0 : e.alfa;
        if (e.stato === "giro") {
          e.alfa = Math.max(0, e.alfa - dt * 2);
          if (vede && e.tStato > 1.4) {
            /* ricompare dietro al coniglio */
            var lato = -C.dir;
            var nx = C.x + lato * (50 + Math.random() * 30);
            var tY = Math.floor(C.y / TS);
            if (!B.solido(W.fg(Math.floor(nx / TS), tY - 1)) && !B.solido(W.fg(Math.floor(nx / TS), tY - 2))) {
              e.x = u.giraPx(nx); e.y = C.y; e.stato = "c'è"; e.tStato = 0; e.dir = Math.sign(u.dxPx(e.x, C.x)) || 1;
            }
          }
        } else {
          e.alfa = Math.min(1, e.alfa + dt * 3);
          e.vx = e.dir * vel * (e.tStato > 0.6 ? 1.2 : 0);
          if (e.tStato > 1.8) { e.stato = "giro"; e.tStato = 0; }
          var frasi = s.frasi || ["«sei tu?»", "«ti ho visto scavare.»", "«dove vai.»", "«resta.»"];
          if (e.tStato > 0.5 && e.tStato < 0.6 && Math.random() < 0.3) FX.parla(e, frasi[Math.floor(Math.random() * frasi.length)], 1.6);
        }
        muoviCorpo(e, dt);
        break;
      }
      case "guarda": {
        /* si muove solo quando il coniglio guarda dall'altra parte */
        var guardato = vivoC() && dC < 760 && (Math.sign(u.dxPx(C.x, e.x)) || 1) === C.dir;
        if (vede && !guardato) {
          e.dir = sv;
          e.vx += sv * 1400 * dt;
          if (Math.abs(e.vx) > vel) e.vx = Math.sign(e.vx) * vel;
          if (!e.aria && (e.muro || (C.y < e.y - 70 && Math.abs(vx) < 100))) { e.vy = -560; e.aria = true; }
        } else if (guardato) {
          e.vx *= 0.5;
        } else {
          if (e.tStato > 3) { e.tStato = 0; e.dir = Math.random() < 0.5 ? -1 : 1; }
          e.vx = e.dir * vel * 0.15;
        }
        e.guardato = guardato;
        muoviCorpo(e, dt);
        break;
      }
      case "sagoma": {
        if (e.tStato > 3 + Math.random() * 4) { e.tStato = 0; e.dir = Math.random() < 0.5 ? -1 : 1; e.ferma = Math.random() < 0.5; }
        e.vx = e.ferma ? 0 : e.dir * vel;
        if (e.muro && !e.aria) e.dir = -e.dir;
        if (dC < 110 && !e.detto) { e.detto = true; FX.parla(e, FRASI_SAGOMA[Math.floor(Math.random() * FRASI_SAGOMA.length)], 4.2); e.ferma = true; e.dir = sv; }
        if (dC > 300) e.detto = false;
        e.passo = (e.passo || 0) + (e.ferma ? 0 : dt);
        muoviCorpo(e, dt);
        break;
      }
      case "armaiolo": {
        e.dir = sv;
        if (dC < 140 && (!e.detto || e.tStato > 12)) { e.detto = true; e.tStato = 0; FX.parla(e, FRASI_ARMAIOLO[Math.floor(Math.random() * FRASI_ARMAIOLO.length)], 3.5); }
        e.vx = 0;
        muoviCorpo(e, dt);
        break;
      }
      case "ragnosole": ragnoSole(e, dt); break;
      /* chi ha un suo modo di pensare (assedio.js: i soldati, le
         torrette, i carri, gli operai, il ragno colossale) */
      default: if (s.pensa) s.pensa(e, dt, dC, vede);
    }
    if (e.colpoT > 0) e.colpoT -= dt;

    /* il contatto fa male */
    if (!s.amico && vivoC() && tipo !== "ombra" || (tipo === "ombra" && e.stato === "c'è" && e.alfa > 0.6)) {
      if (!s.amico && !s.innocuo && !(s.neutro && !(e.rabbia > 0)) && !calmo(e) && contatto(e)) {
        C.ferisci(e.s.danno, e.x, e.s.kb, e.specie);
      }
    }
    /* gli stati: sanguina, brucia, rallenta */
    if (e.sanguina > 0) { e.sanguina -= dt; e.dot = (e.dot || 0) + dt; if (e.dot > 0.5) { e.dot = 0; ferisciBestia(e, 3, null, 0, true); FX.sangue(e.x, e.y - e.h / 2, 2); } }
    if (e.brucia > 0) {
      e.brucia -= dt; e.dotF = (e.dotF || 0) + dt;
      if (e.dotF > 0.4) { e.dotF = 0; ferisciBestia(e, 4, null, 0, true); }
      if (Math.random() < dt * 20) FX.scintille(e.x + (Math.random() - 0.5) * e.w * 2, e.y - Math.random() * e.h, "#ff9a30", 1);
      W.LUCE.dinamiche.push({ x: e.x, y: e.y - e.h / 2, v: 0.6 });
    }
    if (e.lento > 0) e.lento -= dt;
    if (e.ferito > 0) e.ferito -= dt;
    /* le bestie che fanno luce */
    if (e.specie === "morto") W.LUCE.dinamiche.push({ x: e.x, y: e.y - e.h, v: 0.55 });
    if (e.specie === "sagoma") W.LUCE.dinamiche.push({ x: e.x, y: e.y - e.h, v: 0.45 });
    if (e.specie === "armaiolo") W.LUCE.dinamiche.push({ x: e.x, y: e.y - 30, v: 0.8 });
    if (e.specie === "ragnosole") W.LUCE.dinamiche.push({ x: e.x, y: e.y - 30, v: 1 });
    if (s.luce) W.LUCE.dinamiche.push({ x: e.x, y: e.y - e.h * 0.8, v: s.luce });
  }

  function contatto(e) {
    if (C.morto > 0 || C.nascosto) return false;
    if (e.s.contatto) return e.s.contatto(e);
    var dx = Math.abs(u.dxPx(e.x, C.x)), ey0 = e.y - e.h, ey1 = e.y;
    if (e.specie === "verme") { var dy = (C.y - 23) - e.y; return dx < 20 && Math.abs(dy) < 30; }
    if (e.specie === "ragnosole") { var dy2 = (C.y - 23) - (e.y - 20); return dx * dx + dy2 * dy2 < 62 * 62; }
    return dx < e.w + 9 && ey0 < C.y && ey1 > C.y - 34;
  }

  function spara(e) {
    var sv = Math.sign(versoC(e)) || 1;
    var hx = e.x + sv * 14, hy = e.y - e.h * 0.62;
    var dx = u.dxPx(hx, C.x), dy = (C.y - 26) - hy;
    var ang = Math.atan2(dy, dx);
    if (e.specie === "balia") {
      for (var k = -2; k <= 2; k++) {
        P.PR.spara({ x: hx, y: hy, vx: Math.cos(ang + k * 0.12) * 420, vy: Math.sin(ang + k * 0.12) * 420 - 140, grav: 500, tipo: "latte", danno: 8, amico: false, vita: 2.5 });
      }
      P.snd("acqua", 1.5);
    } else {
      var pj = e.s.proj || "latte", vp = pj === "neve" ? 480 : 620;
      P.PR.spara({ x: hx, y: hy, vx: Math.cos(ang) * vp, vy: Math.sin(ang) * vp - (pj === "neve" ? 160 : 0), grav: pj === "neve" ? 520 : 0, tipo: pj, danno: e.s.danno, amico: false, vita: 2 });
      P.snd(pj === "raggio" ? "fulmine" : pj === "neve" ? "fionda" : "sparo", 0.6);
    }
  }

  /* ============================================================
     IL RAGNO GRANDE COME IL SOLE
     ============================================================ */
  var boss = null;
  BE.boss = function () { return boss && boss.vita > 0 ? boss : null; };
  /* il ragno grande come il sole non c'è più: l'altare è spento */
  BE.svegliaRagno = function () { };
  BE.svegliaRagnoVecchio = function (tx, ty) {
    if (BE.boss()) return;
    if (P.G && P.G.statoGioco && P.G.statoGioco().ragnoVinto && !P.G.statoGioco().rivincita) {
      /* il ragno è già morto una volta: l'altare lo fa tornare, ma più debole di quanto ricordi */
    }
    boss = nasce("ragnosole", tx * TS + TS / 2, ty * TS - 22 * TS, { stato: "scende", ancora: { x: tx * TS + TS / 2, y: (ty - 26) * TS }, filo: 0, fase: 1 });
    boss.base = ty * TS + TS;
    boss.vola = true;
    P.snd("ragno", 1.5);
    P.G && P.G.dici && P.G.dici("il ragno grande come il sole si è svegliato");
    P.G && P.G.scossa && P.G.scossa(10);
  };
  function ragnoSole(e, dt) {
    var vx = versoC(e), sv = Math.sign(vx) || 1;
    var k = e.vita / e.vitaMax;
    e.fase = k > 0.6 ? 1 : k > 0.25 ? 2 : 3;
    e.zampe = (e.zampe || 0) + dt * (Math.abs(e.vx) / 40 + 1);
    if (e.fase === 1) {
      /* appeso al filo: dondola sopra l'arena, sputa tela, fa cadere i figli */
      e.stato = "filo";
      var ax = e.ancora.x + Math.sin(e.t * 0.6) * 220;
      var ay = e.base - 9 * TS + Math.sin(e.t * 1.3) * 30;
      e.vx += (u.dxPx(e.x, ax) * 2 - e.vx) * dt * 2;
      e.vy += ((ay - e.y) * 2 - e.vy) * dt * 2;
      if (e.colpoT <= 0) {
        if (Math.random() < 0.5) {
          for (var q = -1; q <= 1; q++) {
            var dx = u.dxPx(e.x, C.x), dy = (C.y - 20) - e.y, a = Math.atan2(dy, dx) + q * 0.18;
            P.PR.spara({ x: e.x, y: e.y, vx: Math.cos(a) * 430, vy: Math.sin(a) * 430, grav: 120, tipo: "telaRagno", danno: 9, amico: false, vita: 3, rallenta: 1 });
          }
          P.snd("tela", 1.5);
        } else {
          for (var f = 0; f < 3; f++) nasce("figlio", e.x + (f - 1) * 30, e.y + 30, { vy: 100 });
          P.snd("ragno", 0.8);
        }
        e.colpoT = 2.4;
      }
    } else {
      /* a terra: corre da un lato all'altro, salta, e nella terza fase
         spara i raggi del sole tutto intorno */
      if (e.stato === "filo") { e.stato = "cade"; P.snd("ragno", 1.3); P.G && P.G.scossa && P.G.scossa(12); }
      e.vola = false;
      e.w = 56; e.h = 64;
      var vel = e.fase === 3 ? 330 : 240;
      if (!e.aria) {
        e.vx += sv * 900 * dt;
        if (Math.abs(e.vx) > vel) e.vx = Math.sign(e.vx) * vel;
        if (e.colpoT <= 0) {
          if (Math.random() < 0.45) { e.vy = -760; e.vx = sv * 380; }
          else if (e.fase === 3) {
            for (var r = 0; r < 14; r++) {
              var an = r / 14 * Math.PI * 2 + e.t;
              P.PR.spara({ x: e.x, y: e.y - 40, vx: Math.cos(an) * 360, vy: Math.sin(an) * 360, grav: 0, tipo: "raggio", danno: 10, amico: false, vita: 2.2 });
            }
            P.snd("fulmine", 1.2);
          } else {
            for (var f2 = 0; f2 < 2; f2++) nasce("figlio", e.x, e.y - 40, { vy: -300, vx: (f2 ? 1 : -1) * 200 });
          }
          e.colpoT = e.fase === 3 ? 1.4 : 2;
        }
        if (e.muro) e.vy = -700;
      }
      muoviCorpo(e, dt);
      return;
    }
    e.x = u.giraPx(e.x + e.vx * dt); e.y += e.vy * dt;
  }

  /* ============================================================
     COLPIRE
     ============================================================ */
  function ferisciBestia(e, danno, daX, kb, zitto, o) {
    /* nel pianeta si può uccidere tutto: anche chi è amico (le sagome con
       la valigia, l'armaiolo). Solo le esplosioni dei suoi non lo toccano */
    if (e.vita <= 0 || (e.s.amico && o && o.daCitta)) return false;
    /* chi è della città sa chi l'ha colpito (assedio.js) */
    if (e.s.ferito && e.s.ferito(e, danno, o || {}) === false) return false;
    if ((e.specie === "ombra" || e.s.come === "ombra") && e.alfa < 0.3) return false;
    o = o || {};
    if (o.acqua && (e.specie === "morto" || e.specie === "ombra" || e.specie === "sagoma")) danno *= 2.2;
    if (o.fuoco && e.specie === "ragno") danno *= 1.5;
    if (e.specie === "poliziotto" && !(o && o.citta)) e.rabbia = 40;
    e.vita -= danno;
    e.ferito = 0.12;
    if (!zitto) {
      FX.numero(e.x, e.y - e.h - 6, danno, o.forte ? "#ff6a52" : "#efe6d0");
      P.snd("colpito", 0.8);
      if (e.specie !== "statua" && e.specie !== "balia" && e.specie !== "testa" && !e.s.polvere) FX.sangue(e.x, e.y - e.h / 2, 3);
      else FX.polvere(e.x, e.y - e.h / 2, "#cfc6b0", 4);
    }
    if (daX != null && kb) {
      var s = u.dxPx(daX, e.x) >= 0 ? 1 : -1;
      var res = e.s.pesante || e.s.boss ? 0.25 : 1;
      e.vx = s * kb * res;
      if (!e.vola) { e.vy = Math.min(e.vy, -kb * 0.5 * res); e.aria = true; }
    }
    if (o.mal === "piange") e.sanguina = 3;
    if (o.mal === "brucia" || o.brucia) e.brucia = 3;
    if (o.rallenta) e.lento = 3;
    if (e.vita <= 0) muoreBestia(e);
    return true;
  }
  BE.ferisci = ferisciBestia;

  function muoreBestia(e) {
    e.vita = 0;
    e.morto = true;
    if (e.s.muore) e.s.muore(e);
    P.snd(e.s.boss ? "ragno" : "muore", e.s.boss ? 2 : 0.6);
    if (e.specie === "statua" || e.specie === "testa" || e.specie === "balia" || e.s.polvere) FX.polvere(e.x, e.y - e.h / 2, "#cfc6b0", 14);
    else FX.sangue(e.x, e.y - e.h / 2, 12);
    FX.fumo(e.x, e.y - e.h / 2, 4);
    (e.s.cadono || []).forEach(function (c) {
      if (Math.random() < c[3]) BE.cadi(e.x, e.y - e.h / 2, { id: c[0], n: c[1] + Math.floor(Math.random() * (c[2] - c[1] + 1)) });
    });
    /* a volte un'arma: più spesso dalle bestie grosse */
    var pa = e.s.pesante ? 0.18 : 0.035;
    if (!e.s.boss && Math.random() < pa) {
      var liv = Math.min(4, 1 + Math.floor(e.y / TS / 90));
      BE.cadi(e.x, e.y - e.h / 2, O.arma(null, liv));
    }
    if (e.s.boss) {
      for (var k = 0; k < 2; k++) BE.cadi(e.x + (k - 0.5) * 60, e.y - 40, O.arma(k ? "sputatela" : "falce", 4, 2));
      BE.cadi(e.x, e.y - 40, { id: "cuore di cera", n: 3 });
      BE.cadi(e.x, e.y - 40, { id: "seta", n: 25 });
      BE.cadi(e.x, e.y - 40, { id: "occhio", n: 12 });
      BE.cadi(e.x, e.y - 40, { id: "rampino", n: 1 });
      P.G && P.G.ragnoVinto && P.G.ragnoVinto();
      P.G && P.G.scossa && P.G.scossa(16);
      for (var t = tutti.length - 1; t >= 0; t--) if (tutti[t].specie === "figlio") tutti[t].vita = 0, tutti[t].morto = true;
    }
  }

  /* un arco davanti a chi colpisce: x,y centro, r raggio, ang direzione */
  BE.colpisciArco = function (x, y, r, ang, arco, danno, kb, o) {
    var n = 0;
    for (var i = 0; i < tutti.length; i++) {
      var e = tutti[i];
      if (e.vita <= 0) continue;
      var dx = u.dxPx(x, e.x), dy = (e.y - e.h / 2) - y;
      var raggioE = Math.max(e.w, e.h / 2) * 0.8;
      var d = Math.sqrt(dx * dx + dy * dy) - raggioE;
      if (d > r) continue;
      var a = Math.atan2(dy, dx), da = Math.abs(((a - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (da > arco / 2 + 0.35 && d > 10) continue;
      if (ferisciBestia(e, danno, x, kb, false, o)) n++;
    }
    /* e tutto il resto: la gente, i cani, i gatti, il Bambino, le sagome della metro (tutto.js) */
    if (P.TU) n += P.TU.arco(x, y, r, ang, arco, danno, o);
    return n;
  };

  BE.fulmine = function (x, y, ang, portata, danno, catena, mal) {
    var preso = {}, px = x, py = y, colpi = 0;
    var pezzi = [{ x: x, y: y }];
    for (var k = 0; k < catena; k++) {
      var best = null, bd = 1e9;
      for (var i = 0; i < tutti.length; i++) {
        var e = tutti[i];
        if (e.vita <= 0 || preso[i]) continue;
        var dx = u.dxPx(px, e.x), dy = (e.y - e.h / 2) - py, d = Math.sqrt(dx * dx + dy * dy);
        if (k === 0) {
          var a = Math.atan2(dy, dx), da = Math.abs(((a - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
          if (da > 0.55 || d > portata) continue;
        } else if (d > 170) continue;
        if (d < bd) { bd = d; best = i; }
      }
      if (best == null) break;
      preso[best] = 1;
      var e2 = tutti[best];
      pezzi.push({ x: e2.x, y: e2.y - e2.h / 2 });
      ferisciBestia(e2, danno * (k === 0 ? 1 : 0.75), px, 120, false, { mal: mal });
      px = e2.x; py = e2.y - e2.h / 2;
      colpi++;
    }
    if (!colpi) pezzi.push({ x: x + Math.cos(ang) * portata * 0.6, y: y + Math.sin(ang) * portata * 0.6 });
    fulmini.push({ pezzi: pezzi, t: 0 });
    W.LUCE.dinamiche.push({ x: x, y: y, v: 1 });
    return colpi;
  };

  BE.occupato = function (X0, Y0) {
    for (var i = 0; i < tutti.length; i++) {
      var e = tutti[i];
      if (e.specie === "verme" || e.specie === "ragnosole") continue;
      if (u.dxPx(e.x, X0 + TS) > -e.w && u.dxPx(e.x, X0) < e.w && Y0 < e.y && Y0 + TS > e.y - e.h) return true;
    }
    return false;
  };
  BE.mercanteVicino = function (x, y) {
    var a = BE.armaiolo;
    if (!a || a.vita <= 0 || a.morto) return false;
    return Math.abs(u.dxPx(x, a.x)) < 110 && Math.abs(y - a.y) < 70;
  };
  BE.rumore = function (x, y) { /* lo scavo sveglia chi è vicino */ };

  /* ============================================================
     LE COSE PER TERRA
     ============================================================ */
  BE.cadi = function (x, y, it, vx, vy) {
    if (typeof it === "string") it = { id: it, n: 1 };
    if (!it) return;
    cadute.push({ x: u.giraPx(x), y: y, vx: vx != null ? vx : (Math.random() - 0.5) * 120, vy: vy != null ? vy : -120 - Math.random() * 80, it: it, t: 0 });
  };
  function passoCadute(dt) {
    for (var i = cadute.length - 1; i >= 0; i--) {
      var c = cadute[i];
      c.t += dt;
      var dx = u.dxPx(c.x, C.x), dy = (C.y - 20) - c.y, d = Math.sqrt(dx * dx + dy * dy);
      if (C.morto <= 0 && c.t > 0.5 && d < 70) {
        /* la calamita: chi è vicino si raccoglie */
        c.vx += dx / d * 1400 * dt; c.vy += dy / d * 1400 * dt;
        c.vx *= 0.9; c.vy *= 0.9;
        c.x = u.giraPx(c.x + c.vx * dt); c.y += c.vy * dt;
        if (d < 18) {
          var resto = O.aggiungi(c.it);
          if (resto <= 0) {
            P.snd("raccogli");
            P.G && P.G.raccolto && P.G.raccolto(c.it);
            cadute.splice(i, 1);
            continue;
          } else { c.it.n = resto; c.t = -2; }
        }
        continue;
      }
      c.vy += 900 * dt;
      var nx = c.x + c.vx * dt, ny = c.y + c.vy * dt;
      if (B.solido(W.fg(Math.floor(u.giraPx(nx) / TS), Math.floor(c.y / TS)))) { c.vx *= -0.3; nx = c.x; }
      if (B.solido(W.fg(Math.floor(u.giraPx(nx) / TS), Math.floor((ny + 5) / TS))) || B.piatto(W.fg(Math.floor(u.giraPx(nx) / TS), Math.floor((ny + 5) / TS))) && c.vy > 0) {
        ny = Math.floor((ny + 5) / TS) * TS - 5; c.vy = 0; c.vx *= 0.8;
      }
      c.x = u.giraPx(nx); c.y = ny;
      if (c.y > LH * TS) cadute.splice(i, 1);
      else if (c.t > 600) cadute.splice(i, 1);
    }
  }

  /* ============================================================
     I COLPI IN VOLO
     ============================================================ */
  var PR = P.PR = {};
  var colpi = PR.lista = [];
  PR.spara = function (o) {
    o.t = 0; o.x = u.giraPx(o.x); o.vita = o.vita || 2;
    o.preso = {};
    colpi.push(o);
    return o;
  };
  PR.cancella = function (x, y, r, ang, arco) {
    for (var i = colpi.length - 1; i >= 0; i--) {
      var p = colpi[i];
      if (p.amico) continue;
      var dx = u.dxPx(x, p.x), dy = p.y - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d > r + 16) continue;
      var a = Math.atan2(dy, dx), da = Math.abs(((a - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (da > arco / 2 + 0.5) continue;
      FX.scintille(p.x, p.y, "#efe6d0", 5);
      colpi.splice(i, 1);
    }
  };
  function esplosione(x, y, r, danno, amico, mio) {
    var tx = Math.floor(u.giraPx(x) / TS), ty = Math.floor(y / TS);
    /* se è una bomba del coniglio prende anche la gente e le bestiole (tutto.js) */
    if (mio && P.TU) P.TU.area(x, y, r * TS * 1.6, danno);
    var giu = W.esplodi(tx, ty, r);
    giu.forEach(function (it) { BE.cadi(x, y, it); });
    for (var i = 0; i < tutti.length; i++) {
      var e = tutti[i];
      var dx = u.dxPx(x, e.x), dy = (e.y - e.h / 2) - y, d = Math.sqrt(dx * dx + dy * dy);
      if (d < r * TS * 1.6) ferisciBestia(e, danno * (1 - d / (r * TS * 2)), x, 380, false, {});
    }
    var dC2 = Math.sqrt(Math.pow(u.dxPx(x, C.x), 2) + Math.pow(C.y - 23 - y, 2));
    if (dC2 < r * TS * 1.5) C.ferisci(Math.round(danno * (amico ? 0.35 : 1) * (1 - dC2 / (r * TS * 2))), x, 380, "esplosione");
    FX.fumo(x, y, 14);
    FX.scintille(x, y, "#ffb050", 24);
    W.LUCE.dinamiche.push({ x: x, y: y, v: 1 });
    P.snd("boom");
    P.G && P.G.scossa && P.G.scossa(12);
    lampi.push({ x: x, y: y, t: 0, r: r * TS * 1.6 });
  }
  var lampi = [];
  /* il botto delle granate della città: tanto fumo, nessun buco */
  function botto(x, y, r) {
    FX.fumo(x, y, 6 + r * 2);
    FX.scintille(x, y, "#ffb050", 10 + r * 4);
    W.LUCE.dinamiche.push({ x: x, y: y, v: 0.9 });
    lampi.push({ x: x, y: y, t: 0, r: r * TS * 1.2 });
    var dC = Math.abs(u.dxPx(x, C.x));
    P.snd("boom", Math.max(0.05, 0.45 * (1 - dC / (60 * TS))));
  }
  FX.botto = botto;

  function passoColpi(dt) {
    for (var i = colpi.length - 1; i >= 0; i--) {
      var p = colpi[i];
      p.t += dt;
      if (p.t > p.vita) {
        if (p.esplode) esplosione(p.x, p.y, p.esplode, p.danno, p.amico, p.amico && !p.citta);
        colpi.splice(i, 1); continue;
      }
      var finito = false;
      var n = Math.max(1, Math.ceil(Math.max(Math.abs(p.vx), Math.abs(p.vy)) * dt / 8));
      for (var s = 0; s < n && !finito; s++) {
        p.vy += (p.grav || 0) * dt / n;
        var nx = p.x + p.vx * dt / n, ny = p.y + p.vy * dt / n;
        var tx = Math.floor(u.giraPx(nx) / TS), ty = Math.floor(ny / TS);
        var id = W.fg(tx, ty);
        if (B.solido(id) && !p.attraversa) {
          if (p.rimbalza && (p.rimbalzi == null || p.rimbalzi > 0)) {
            /* rimbalza sull'asse che ha toccato */
            var txo = Math.floor(u.giraPx(p.x) / TS), tyo = Math.floor(p.y / TS);
            if (B.solido(W.fg(tx, tyo))) p.vx = -p.vx * p.rimbalza;
            if (B.solido(W.fg(txo, ty))) p.vy = -p.vy * p.rimbalza;
            if (p.rimbalzi != null) p.rimbalzi--;
            P.snd("atterra", 0.4);
            continue;
          }
          if (p.esplode) { esplosione(p.x, p.y, p.esplode, p.danno, p.amico, p.amico && !p.citta); }
          else if (p.botto) botto(p.x, p.y, p.botto);
          else {
            FX.polvere(p.x, p.y, p.tipo === "latte" || p.tipo === "goccia" ? "#e8e2d2" : "#8a8478", 3);
            /* la tela del ragno resta attaccata dove tocca */
            if ((p.tipo === "telaRagno" || p.tipo === "tela") && !W.fg(Math.floor(u.giraPx(p.x) / TS), Math.floor(p.y / TS)) && Math.random() < 0.5) {
              var tx2 = Math.floor(u.giraPx(p.x) / TS), ty2 = Math.floor(p.y / TS);
              if (!W.fg(tx2, ty2) && !(Math.abs(u.dxPx(C.x, tx2 * TS + 10)) < 14 && ty2 * TS < C.y && ty2 * TS + TS > C.y - 46)) W.metti(tx2, ty2, 30, 0);
            }
          }
          finito = true; break;
        }
        p.x = u.giraPx(nx); p.y = ny;
        if (p.fumo) { if (Math.random() < 0.3) FX.fumo(p.x, p.y, 1, "#2a2030"); }
        /* chi tocca */
        if (p.amico) {
          for (var j = 0; j < tutti.length; j++) {
            var e = tutti[j];
            if (e.vita <= 0 || p.preso[j]) continue;
            if (p.citta && (e.s.neutro || e.s.amico)) continue;
            var dx = Math.abs(u.dxPx(p.x, e.x));
            var hit = e.specie === "ragnosole" ? (dx * dx + Math.pow(p.y - (e.y - 30), 2) < 70 * 70) : (dx < e.w + 4 && p.y > e.y - e.h - 4 && p.y < e.y + 4);
            if (e.specie === "verme") hit = dx < 18 && Math.abs(p.y - e.y) < 18;
            if (!hit) continue;
            if (p.esplode) { esplosione(p.x, p.y, p.esplode, p.danno, true, !p.citta); finito = true; break; }
            ferisciBestia(e, p.danno, p.x - p.vx * 0.05, p.tipo === "palla" ? 260 : 160, !!p.zitto, { mal: p.mal, acqua: p.acqua, rallenta: p.rallenta, brucia: p.brucia, fuoco: p.tipo === "fiamma", citta: p.citta });
            if (p.botto) botto(p.x, p.y, p.botto);
            if (p.mal === "beve") C.vita = Math.min(C.vitaMax, C.vita + p.danno * 0.1);
            p.preso[j] = 1;
            if (!p.attraversa) { finito = true; break; }
          }
          /* il resto del mondo: la gente, le bestiole, il Bambino, le sagome (tutto.js) */
          if (!finito && !p.citta && P.TU && P.TU.punto(p.x, p.y, p.danno, p.preso)) {
            if (p.esplode) esplosione(p.x, p.y, p.esplode, p.danno, true, !p.citta);
            if (!p.attraversa || p.esplode) finito = true;
          }
        } else if (C.morto <= 0) {
          var dxc = Math.abs(u.dxPx(p.x, C.x));
          if (dxc < 11 && p.y > C.y - 48 && p.y < C.y + 2) {
            if (C.ferisci(p.danno, p.x - p.vx * 0.05, 160, p.tipo)) { if (p.rallenta) C.lento = 2.5; }
            finito = true;
          }
        }
      }
      if (finito) { colpi.splice(i, 1); continue; }
      if (p.tipo === "fiamma" || p.tipo === "raggio") W.LUCE.dinamiche.push({ x: p.x, y: p.y, v: 0.7 });
      if (p.y > LH * TS + 100) colpi.splice(i, 1);
    }
  }

  /* ============================================================
     IL PASSO DI TUTTI
     ============================================================ */
  /* chi è fuori legge non entra: al bordo torna dov'era, e si gira */
  function recinto(e) {
    if (!inCittaPx(e.x)) { e.xFuori = e.x; e.yFuori = e.y; return; }
    if (e.xFuori == null) { e.morto = true; e.vita = 0; return; }
    e.x = e.xFuori; e.y = e.yFuori; e.vx = 0; e.vy = 0;
    e.dir = -e.dir;
  }
  BE.passo = function (dt, notte) {
    passoNascite(dt, notte);
    for (var i = tutti.length - 1; i >= 0; i--) {
      var e = tutti[i];
      if (e.morto) {
        if (e === boss) boss = null;
        if (e === BE.armaiolo) BE.armaiolo = null;
        tutti.splice(i, 1); continue;
      }
      var lont = Math.abs(u.dxPx(e.x, C.x));
      if (lont > 85 * TS && !e.s.boss && !e.s.resta) {
        if (e === BE.armaiolo) BE.armaiolo = null;
        tutti.splice(i, 1); continue;
      }
      /* le bestie lontane dormono un po' */
      if (lont > 50 * TS) continue;
      /* le ombre e i morti all'alba se ne vanno */
      if (!notte && (e.specie === "morto") && Math.random() < dt * 0.05) { FX.fumo(e.x, e.y - 30, 6); e.morto = true; continue; }
      try { pensa(e, dt, notte); if (fuoriLegge(e)) recinto(e); } catch (er) { if (root.console) console.warn("[bestia]", e.specie, er); e.morto = true; }
    }
    passoColpi(dt);
    passoCadute(dt);
    for (var k = parti.length - 1; k >= 0; k--) {
      var p = parti[k];
      p.t += dt;
      if (p.t > p.vita) { parti.splice(k, 1); continue; }
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt;
      if (!p.fumo && B.solido(W.fg(Math.floor(u.giraPx(p.x) / TS), Math.floor(p.y / TS)))) { p.vy *= -0.3; p.vx *= 0.5; }
    }
    if (parti.length > 600) parti.splice(0, parti.length - 600);
    for (k = scritte.length - 1; k >= 0; k--) { scritte[k].t += dt; if (scritte[k].t > 0.9) scritte.splice(k, 1); }
    for (k = fulmini.length - 1; k >= 0; k--) { fulmini[k].t += dt; if (fulmini[k].t > 0.22) fulmini.splice(k, 1); }
    for (k = lampi.length - 1; k >= 0; k--) { lampi[k].t += dt; if (lampi[k].t > 0.35) lampi.splice(k, 1); }
    for (k = fumetti.length - 1; k >= 0; k--) { fumetti[k].t += dt; if (fumetti[k].t > fumetti[k].vita || fumetti[k].chi.morto) fumetti.splice(k, 1); }
  };

  BE.svuota = function () {
    tutti.length = 0; colpi.length = 0; parti.length = 0; boss = null; BE.armaiolo = null;
  };

  /* ============================================================
     IL DISEGNO
     ============================================================ */
  var INK = "#0d0b0b";
  function occhio(c, x, y, r, lx, col) {
    c.fillStyle = "#ebe4d4"; c.beginPath(); c.ellipse(x, y, r, r * 0.82, 0, 0, 6.3); c.fill();
    c.fillStyle = col || "#4f6a48"; c.beginPath(); c.arc(x + lx * r * 0.3, y, r * 0.5, 0, 6.3); c.fill();
    c.fillStyle = "#050404"; c.beginPath(); c.arc(x + lx * r * 0.3, y, r * 0.24, 0, 6.3); c.fill();
    c.fillStyle = "rgba(255,255,255,0.8)"; c.fillRect(x + lx * r * 0.3 - r * 0.25, y - r * 0.3, Math.max(1, r * 0.18), Math.max(1, r * 0.18));
  }
  function zampa(c, x0, y0, x1, y1, ginocchio, w, col) {
    var mx = (x0 + x1) / 2, my = (y0 + y1) / 2;
    c.strokeStyle = col || INK; c.lineWidth = w; c.lineCap = "round";
    c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(mx, my - ginocchio, x1, y1); c.stroke();
  }

  function disegnaBestia(c, e, X, Y, t) {
    var d = e.dir, s = e.specie;
    c.save();
    if (e.ferito > 0) c.globalAlpha = 0.6;
    switch (s) {
      case "cane": {
        var fase = e.t * (Math.abs(e.vx) / 18 + 1);
        c.translate(X, Y); c.scale(d, 1);
        for (var l = 0; l < 4; l++) {
          var lx = -12 + l * 8, sw = Math.sin(fase + l * 1.7) * 6 * (Math.abs(e.vx) > 20 ? 1 : 0);
          zampa(c, lx, -14, lx + sw, 0, 3, 2.4, "#2a2826");
        }
        c.fillStyle = "#3a3734";
        c.beginPath(); c.ellipse(0, -16, 17, 7, -0.05, 0, 6.3); c.fill();
        c.fillStyle = "#4d4a45"; c.beginPath(); c.ellipse(16, -21, 8, 5.5, 0.3, 0, 6.3); c.fill();
        c.fillStyle = "#d8d0c0"; c.beginPath(); c.ellipse(22, -19, 4.5, 2.6, 0.2, 0, 6.3); c.fill();
        c.strokeStyle = "#2a2826"; c.lineWidth = 2; c.beginPath(); c.moveTo(-16, -18); c.quadraticCurveTo(-24, -24 + Math.sin(e.t * 9) * 3, -27, -18); c.stroke();
        c.fillStyle = "#8a1010"; c.fillRect(17, -23, 2, 2);
        break;
      }
      case "gabbiano": {
        c.translate(X, Y - 7); c.scale(d, 1);
        var ali = Math.sin(e.t * 12) * 0.8;
        c.fillStyle = "#cfc8b8";
        c.beginPath(); c.moveTo(-4, 0); c.quadraticCurveTo(-12, -10 - ali * 10, -24, -4 - ali * 14); c.quadraticCurveTo(-12, -2, -4, 2); c.fill();
        c.beginPath(); c.moveTo(4, 0); c.quadraticCurveTo(10, -10 - ali * 10, 20, -4 - ali * 14); c.quadraticCurveTo(10, -2, 4, 2); c.fill();
        c.fillStyle = "#e6dfd0"; c.beginPath(); c.ellipse(0, 1, 11, 5, 0, 0, 6.3); c.fill();
        occhio(c, 8, -1, 4.2, 1, "#6a1010");
        c.fillStyle = "#c9a560"; c.beginPath(); c.moveTo(11, 1); c.lineTo(17, 3); c.lineTo(11, 4); c.fill();
        break;
      }
      case "ragno": case "figlio": {
        var sc = s === "figlio" ? 0.65 : 1;
        c.translate(X, Y); c.scale(d * sc, sc);
        var fz = e.t * (Math.abs(e.vx) / 25 + 2);
        for (var g = 0; g < 4; g++) for (var lato = -1; lato <= 1; lato += 2) {
          var bx = lato * 3, ang = (g - 1.5) * 0.45, sw2 = Math.sin(fz + g * 1.3 + (lato > 0 ? 1.5 : 0)) * 4;
          var px = bx + Math.cos(ang) * 22 * lato + sw2, py = e.aria ? -4 : 0;
          zampa(c, bx, -12, px, py, 12, 2, INK);
        }
        c.fillStyle = "#141012"; c.beginPath(); c.ellipse(-6, -13, 11, 9, 0, 0, 6.3); c.fill();
        c.fillStyle = "#1e1618"; c.beginPath(); c.ellipse(7, -11, 7, 6, 0, 0, 6.3); c.fill();
        c.fillStyle = "#c01c18"; c.fillRect(10, -13, 2, 2); c.fillRect(13, -12, 2, 2); c.fillRect(11, -10, 1.5, 1.5);
        c.strokeStyle = "rgba(160,30,30,0.5)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-10, -19); c.lineTo(-4, -8); c.stroke();
        break;
      }
      case "frutto": {
        c.translate(X, Y - 14);
        c.strokeStyle = "#5a1414"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(0, -12); c.quadraticCurveTo(Math.sin(e.t * 2) * 6, -26, Math.sin(e.t) * 4, -40); c.stroke();
        var lx2 = Math.max(-1, Math.min(1, versoC(e) / 200));
        occhio(c, 0, 0, 13, lx2, "#3a2410");
        c.strokeStyle = "rgba(160,20,20,0.55)"; c.lineWidth = 1;
        for (var v = 0; v < 4; v++) { c.beginPath(); c.moveTo(-12 + v * 2, -4 + v * 3); c.lineTo(-6 + v, -1 + v); c.stroke(); }
        if (e.colpoT > 1.0) { c.fillStyle = "#8a0c10"; c.beginPath(); c.ellipse(0, 12, 2, 3, 0, 0, 6.3); c.fill(); }
        break;
      }
      case "statua": {
        c.translate(X, Y); c.scale(d, 1);
        var ps = Math.sin(e.t * 3) * (Math.abs(e.vx) > 10 ? 5 : 0);
        c.fillStyle = "#bfb7a6";
        c.fillRect(-9 + ps, -20, 7, 20); c.fillRect(2 - ps, -20, 7, 20);
        c.fillStyle = "#cfc7b6"; c.fillRect(-13, -50, 26, 32);
        c.fillStyle = "#b5ad9c"; c.fillRect(-18, -48, 6, 22); c.fillRect(12, -48, 6, 22);
        /* niente testa: il collo tagliato, e il rosso che cola */
        c.fillStyle = "#9c3020"; c.fillRect(-5, -53, 10, 4);
        c.fillStyle = "rgba(150,20,20,0.7)"; c.fillRect(-1, -50, 2, 14);
        c.strokeStyle = "rgba(80,74,64,0.7)"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(-10, -44); c.lineTo(0, -34); c.lineTo(-4, -24); c.stroke();
        break;
      }
      case "testa": {
        c.translate(X, Y - 14);
        c.rotate(e.rot || 0);
        c.fillStyle = "#cfc7b6"; c.beginPath(); c.arc(0, 0, 14, 0, 6.3); c.fill();
        c.fillStyle = "#8a8272"; c.fillRect(-6, -3, 3, 2); c.fillRect(3, -3, 3, 2);
        c.fillRect(-1, 0, 2, 5); c.fillRect(-4, 7, 8, 1.5);
        c.strokeStyle = "rgba(60,56,48,0.6)"; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 14, 0, 6.3); c.stroke();
        c.fillStyle = "rgba(150,20,20,0.6)"; c.fillRect(-1, 14, 2, 3);
        break;
      }
      case "ombra": {
        c.globalAlpha = (e.alfa || 0) * (0.75 + Math.random() * 0.25);
        c.translate(X, Y);
        c.fillStyle = "#050405";
        c.beginPath();
        c.moveTo(-10, 0);
        for (var k = 0; k <= 10; k++) {
          var yy = -k * 5.4, ww = 9 + Math.sin(k * 1.3 + e.t * 6) * 2;
          c.lineTo(-ww, yy);
        }
        c.arc(0, -56, 8, Math.PI, 0);
        for (k = 10; k >= 0; k--) { var yy2 = -k * 5.4, ww2 = 9 + Math.cos(k * 1.1 + e.t * 5) * 2; c.lineTo(ww2, yy2); }
        c.fill();
        c.fillStyle = "#efe6d0"; c.fillRect(-4 + d * 2, -57, 2.5, 1.5); c.fillRect(1 + d * 2, -57, 2.5, 1.5);
        break;
      }
      case "poliziotto": case "morto": case "sagoma": case "armaiolo": {
        /* le sagome lunghe delle terre: il cappotto nero, la testa che è
           una lampada (o un berretto), la valigia */
        c.translate(X, Y); c.scale(d, 1);
        var cam = s === "sagoma" ? (e.passo || 0) : e.t;
        var mov = Math.abs(e.vx) > 8 ? 1 : 0;
        var p1 = Math.sin(cam * 7) * 5 * mov;
        c.fillStyle = INK;
        c.fillRect(-6 + p1, -16, 4, 16); c.fillRect(2 - p1, -16, 4, 16);
        var cap = s === "poliziotto" ? "#1a1c26" : s === "armaiolo" ? "#241212" : "#121012";
        c.fillStyle = cap;
        c.beginPath(); c.moveTo(-10, -14); c.lineTo(-8, -44); c.lineTo(8, -44); c.lineTo(10, -14); c.fill();
        c.fillStyle = "#7a1010"; c.fillRect(-0.8, -42, 1.6, 22);
        if (s === "poliziotto") {
          c.fillStyle = "#d8d0c0"; c.beginPath(); c.arc(0, -50, 6, 0, 6.3); c.fill();
          c.fillStyle = "#1a1c26"; c.fillRect(-7, -58, 14, 5); c.fillRect(-2, -55, 11, 2);
          c.fillStyle = "#c9a560"; c.fillRect(-1, -57, 3, 2);
          c.fillStyle = "#efe9da"; c.fillRect(4, -34, 16, 5);
          c.fillStyle = "#b01c18"; c.fillRect(12, -36, 3, 2);
        } else if (s === "armaiolo") {
          c.fillStyle = "#4a3a2a"; c.fillRect(-7, -36, 14, 20);
          c.fillStyle = "#d8d0c0"; c.beginPath(); c.arc(0, -51, 7, 0, 6.3); c.fill();
          c.fillStyle = "#141012"; c.fillRect(-4, -53, 3, 2); c.fillRect(1, -53, 3, 2);
          var neon = 0.6 + Math.sin(t * 7) * 0.2 + (Math.random() < 0.04 ? -0.5 : 0);
          c.strokeStyle = "rgba(255,40,40," + neon + ")"; c.lineWidth = 2;
          c.beginPath(); c.moveTo(-14, -70); c.lineTo(14, -70); c.stroke();
        } else {
          /* la lampada al posto della testa */
          c.fillStyle = "#2a2622"; c.fillRect(-2, -49, 4, 6);
          var acc = s === "morto" ? 0.9 : 0.7;
          var gl = c.createRadialGradient(0, -54, 1, 0, -54, 16);
          gl.addColorStop(0, "rgba(255,246,216," + acc + ")"); gl.addColorStop(0.35, "rgba(255,210,140," + (acc * 0.6) + ")"); gl.addColorStop(1, "rgba(255,190,110,0)");
          c.fillStyle = gl; c.beginPath(); c.arc(0, -54, 16, 0, 6.3); c.fill();
          c.fillStyle = "#f4ecd4"; c.beginPath(); c.ellipse(0, -55, 5, 6.5, 0, 0, 6.3); c.fill();
          if (s === "morto") { c.fillStyle = "#8a0c10"; c.fillRect(-3, -57, 2, 2); c.fillRect(1, -57, 2, 2); c.fillRect(-0.5, -48, 1, 8); }
          if (e.valigia || s === "morto") {
            c.fillStyle = "#3d2a1a"; c.fillRect(7, -22, 11, 8);
            c.strokeStyle = "#1a120c"; c.lineWidth = 1.2; c.strokeRect(7, -22, 11, 8);
            c.beginPath(); c.moveTo(10, -22); c.lineTo(10, -25); c.lineTo(15, -25); c.lineTo(15, -22); c.stroke();
          }
        }
        break;
      }
      case "balia": {
        c.translate(X, Y); c.scale(d, 1);
        var pb = Math.sin(e.t * 3) * 4 * (Math.abs(e.vx) > 5 ? 1 : 0);
        c.fillStyle = "#4a4f50"; c.fillRect(-14 + pb, -18, 9, 18); c.fillRect(5 - pb, -18, 9, 18);
        c.fillStyle = "#8b8473"; c.beginPath(); c.moveTo(-22, -16); c.lineTo(-18, -58); c.lineTo(18, -58); c.lineTo(22, -16); c.fill();
        c.fillStyle = "#d8d1bf"; c.fillRect(-12, -50, 24, 30);
        c.fillStyle = "#b01c18"; c.fillRect(-2, -44, 4, 14); c.fillRect(-7, -39, 14, 4);
        c.fillStyle = "#4a4f50"; c.fillRect(-28, -54, 8, 26); c.fillRect(20, -54, 8, 26);
        /* la testa è un biberon */
        c.fillStyle = "#efe9da"; c.fillRect(-8, -74, 16, 16);
        c.fillStyle = "#c9a560"; c.fillRect(-9, -76, 18, 4);
        c.fillStyle = "#e8c8a8"; c.beginPath(); c.ellipse(0, -80, 4, 5, 0, 0, 6.3); c.fill();
        c.fillStyle = "#141012"; c.fillRect(-5, -68, 3, 3); c.fillRect(2, -68, 3, 3);
        break;
      }
      case "verme": {
        var coda = e.coda || [{ x: e.x, y: e.y }];
        for (var q = coda.length - 1; q >= 0; q -= 2) {
          var cx = u.dxPx(e.x, coda[q].x) + X, cy = coda[q].y - e.y + Y;
          var rr = 13 * (1 - q / coda.length * 0.6);
          c.fillStyle = q % 4 === 0 ? "#7a2028" : "#5a161c";
          c.beginPath(); c.arc(cx, cy, rr, 0, 6.3); c.fill();
          c.strokeStyle = "rgba(20,4,6,0.7)"; c.lineWidth = 1.5; c.stroke();
        }
        c.fillStyle = "#2a0608"; c.beginPath(); c.arc(X + d * 6, Y, 6, 0, 6.3); c.fill();
        c.fillStyle = "#e8e0cc";
        for (var dn = 0; dn < 6; dn++) { var a = dn / 6 * 6.28 + e.t; c.fillRect(X + d * 6 + Math.cos(a) * 5 - 1, Y + Math.sin(a) * 5 - 1, 2, 2); }
        break;
      }
      case "falena": {
        c.translate(X, Y - 5);
        var fa = Math.abs(Math.sin(e.t * 22));
        c.fillStyle = "rgba(200,190,170,0.85)";
        c.beginPath(); c.ellipse(-7, -2, 8, 5 * fa + 1, -0.4, 0, 6.3); c.fill();
        c.beginPath(); c.ellipse(7, -2, 8, 5 * fa + 1, 0.4, 0, 6.3); c.fill();
        c.fillStyle = "#5a5246"; c.beginPath(); c.ellipse(0, 0, 3, 6, 0, 0, 6.3); c.fill();
        c.fillStyle = "#1a1612"; c.fillRect(-6, -4, 2, 2); c.fillRect(4, -4, 2, 2);
        break;
      }
      case "ragnosole": disegnaRagnoSole(c, e, X, Y, t); break;
      default: if (e.s.disegna) e.s.disegna(c, e, X, Y, t); else disegnaRegione(c, e, X, Y, t, d, s);
    }
    c.restore();
    /* la barra della vita, solo se è stato colpito */
    if (!e.s.amico && !e.s.boss && !e.s.senzaBarra && e.vita < e.vitaMax) {
      var bw = 30;
      c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(X - bw / 2, Y - e.h - 12, bw, 3);
      c.fillStyle = "#c0181c"; c.fillRect(X - bw / 2, Y - e.h - 12, bw * Math.max(0, e.vita / e.vitaMax), 3);
    }
  }

  /* LE BESTIE DELLE REGIONI: (X, Y) sono i piedi, d la direzione */
  function disegnaRegione(c, e, X, Y, t, d, s) {
    var k, mv = Math.abs(e.vx) > 8 ? 1 : 0;
    switch (s) {
      case "peluche": {
        /* l'orsetto scucito: un occhio è un bottone, l'altro una croce */
        c.translate(X, Y); c.scale(d, 1);
        var pp = Math.sin(e.t * 9) * 3 * mv;
        c.fillStyle = "#6a4a3a";
        c.beginPath(); c.ellipse(-5 + pp, -4, 4, 5, 0, 0, 6.3); c.fill();
        c.beginPath(); c.ellipse(5 - pp, -4, 4, 5, 0, 0, 6.3); c.fill();
        c.beginPath(); c.ellipse(0, -14, 9, 9, 0, 0, 6.3); c.fill();
        c.beginPath(); c.arc(0, -26, 7.5, 0, 6.3); c.fill();
        c.beginPath(); c.arc(-6, -32, 3, 0, 6.3); c.fill();
        c.beginPath(); c.arc(6, -32, 3, 0, 6.3); c.fill();
        c.fillStyle = "#c8a888"; c.beginPath(); c.ellipse(3, -24, 3.5, 2.6, 0, 0, 6.3); c.fill();
        c.fillStyle = "#141012"; c.beginPath(); c.arc(3, -28, 1.8, 0, 6.3); c.fill();
        c.strokeStyle = "#e8e0d0"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(-5, -29); c.lineTo(-2, -26); c.moveTo(-2, -29); c.lineTo(-5, -26); c.stroke();
        c.strokeStyle = "#2a1a12";
        c.beginPath(); c.moveTo(0, -20); c.lineTo(0, -7);
        for (k = 0; k < 4; k++) { c.moveTo(-2, -18 + k * 3); c.lineTo(2, -18 + k * 3); }
        c.stroke();
        c.fillStyle = "#e8e2d2"; c.beginPath(); c.arc(-7, -14, 2.5, 0, 6.3); c.fill();
        break;
      }
      case "pagliaccio": {
        c.globalAlpha = (e.alfa || 0) * (0.85 + Math.random() * 0.15);
        c.translate(X, Y); c.scale(d, 1);
        c.fillStyle = "#141012"; c.fillRect(-6, -16, 4, 16); c.fillRect(2, -16, 4, 16);
        c.fillStyle = "#c01c18"; c.fillRect(-9, -2, 8, 3); c.fillRect(1, -2, 10, 3);
        for (k = 0; k < 5; k++) { c.fillStyle = k % 2 ? "#e8dcc0" : "#7a1a2a"; c.fillRect(-9, -44 + k * 6, 18, 6); }
        c.fillStyle = "#e8dcc0";
        for (k = -2; k <= 2; k++) { c.beginPath(); c.arc(k * 4, -44, 3, 0, 6.3); c.fill(); }
        c.fillStyle = "#f0ece4"; c.beginPath(); c.ellipse(0, -52, 7, 8, 0, 0, 6.3); c.fill();
        c.fillStyle = "#c84a20";
        c.beginPath(); c.arc(-8, -55, 4.5, 0, 6.3); c.fill();
        c.beginPath(); c.arc(8, -55, 4.5, 0, 6.3); c.fill();
        c.fillStyle = "#d01818"; c.beginPath(); c.arc(5, -51, 2.4, 0, 6.3); c.fill();
        c.fillStyle = "#141012"; c.fillRect(-3, -56, 2, 3); c.fillRect(2, -56, 2, 3);
        c.strokeStyle = "#a01010"; c.lineWidth = 1.5; c.beginPath(); c.arc(1, -50, 4, 0.3, 2.8); c.stroke();
        break;
      }
      case "testatv": {
        /* l'uomo col televisore al posto della testa: spara quello che trasmette */
        c.translate(X, Y); c.scale(d, 1);
        var p1 = Math.sin(e.t * 7) * 5 * mv;
        c.fillStyle = INK; c.fillRect(-6 + p1, -16, 4, 16); c.fillRect(2 - p1, -16, 4, 16);
        c.fillStyle = "#22202a"; c.beginPath(); c.moveTo(-10, -14); c.lineTo(-8, -42); c.lineTo(8, -42); c.lineTo(10, -14); c.fill();
        c.fillStyle = "#e8e2d2"; c.fillRect(-2, -42, 4, 8);
        c.fillStyle = "#7a1010"; c.fillRect(-1, -40, 2, 12);
        c.fillStyle = "#3a342c"; c.fillRect(-11, -60, 22, 18);
        var ch = Math.floor(e.t * 6 + e.seme) % 3;
        c.fillStyle = ch === 0 ? "#9ac0ff" : ch === 1 ? "#d0e0ff" : "#6a8ac8"; c.fillRect(-8, -57, 13, 12);
        if (e.colpoT > 1.1) occhio(c, -1.5, -51, 4, 1, "#2a3a6a");
        else { c.fillStyle = "rgba(20,30,50,0.4)"; for (k = 0; k < 4; k++) c.fillRect(-8, -56 + k * 3 + (t * 9) % 3, 13, 1); }
        c.fillStyle = "#8a8478"; c.fillRect(7, -56, 3, 3); c.fillRect(7, -51, 3, 3);
        c.strokeStyle = INK; c.lineWidth = 1.2;
        c.beginPath(); c.moveTo(-3, -60); c.lineTo(-9, -69); c.moveTo(3, -60); c.lineTo(8, -71); c.stroke();
        break;
      }
      case "scintilla": {
        c.translate(X, Y - 5);
        c.globalCompositeOperation = "lighter";
        var gs = c.createRadialGradient(0, 0, 1, 0, 0, 14);
        gs.addColorStop(0, "rgba(220,240,255,0.95)"); gs.addColorStop(0.4, "rgba(120,180,255,0.5)"); gs.addColorStop(1, "rgba(80,120,255,0)");
        c.fillStyle = gs; c.beginPath(); c.arc(0, 0, 14, 0, 6.3); c.fill();
        c.strokeStyle = "rgba(200,230,255,0.9)"; c.lineWidth = 1.2;
        for (k = 0; k < 3; k++) {
          var a2 = Math.random() * 6.28;
          c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a2) * 6 + (Math.random() - 0.5) * 4, Math.sin(a2) * 6 + (Math.random() - 0.5) * 4); c.lineTo(Math.cos(a2) * 13, Math.sin(a2) * 13); c.stroke();
        }
        break;
      }
      case "pilone": {
        /* il traliccio che si è staccato da terra e cammina */
        c.translate(X, Y); c.scale(d, 1);
        var pw = Math.sin(e.t * 2.6) * 5 * (Math.abs(e.vx) > 5 ? 1 : 0);
        c.strokeStyle = "#4a4e56"; c.lineWidth = 3;
        c.beginPath(); c.moveTo(-14 + pw, 0); c.lineTo(-5, -40); c.lineTo(0, -62); c.lineTo(5, -40); c.lineTo(14 - pw, 0); c.stroke();
        c.lineWidth = 1.5; c.beginPath();
        for (k = 0; k < 4; k++) { var yk = -8 - k * 9, wk = 12 - k * 2.2; c.moveTo(-wk, yk); c.lineTo(wk, yk - 9); c.moveTo(wk, yk); c.lineTo(-wk, yk - 9); }
        c.stroke();
        c.fillStyle = "#1c1e22"; c.fillRect(-13, -45, 26, 3);
        c.fillStyle = "#c8c8c0"; c.fillRect(-12, -42, 2, 4); c.fillRect(10, -42, 2, 4);
        c.strokeStyle = "rgba(20,20,24,0.8)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-11, -38); c.quadraticCurveTo(-20, -20, -16, -6); c.stroke();
        c.fillStyle = Math.sin(e.t * 4) > 0 ? "#ff3020" : "#5a1410"; c.beginPath(); c.arc(0, -65, 3, 0, 6.3); c.fill();
        break;
      }
      case "parassita": case "pidocchio": {
        var pid = s === "pidocchio";
        c.translate(X, Y); c.scale(d, 1);
        var fz2 = e.t * (Math.abs(e.vx) / 25 + 2);
        for (var g2 = 0; g2 < 3; g2++) for (var l2 = -1; l2 <= 1; l2 += 2) {
          var bx2 = -4 + g2 * 5, sw3 = Math.sin(fz2 + g2 * 1.4 + (l2 > 0 ? 1.4 : 0)) * 3;
          zampa(c, bx2, -6, bx2 + l2 * 3 + sw3, 0, 4, 1.6, pid ? "#3a2418" : "#8a5a5a");
        }
        c.fillStyle = pid ? "#5a3a22" : "#c8a0a0";
        c.beginPath(); c.ellipse(-3, -8, 9, 6, 0, 0, 6.3); c.fill();
        c.fillStyle = pid ? "#3a2418" : "#a87878";
        c.beginPath(); c.ellipse(7, -8, 4.5, 4, 0, 0, 6.3); c.fill();
        c.strokeStyle = "rgba(20,10,8,0.5)"; c.lineWidth = 1;
        c.beginPath(); for (k = 0; k < 3; k++) { c.moveTo(-9 + k * 4, -13); c.lineTo(-9 + k * 4, -3); } c.stroke();
        if (pid) { c.strokeStyle = "#3a2418"; c.beginPath(); c.moveTo(9, -10); c.lineTo(14, -16); c.moveTo(10, -9); c.lineTo(16, -12); c.stroke(); }
        else { c.fillStyle = "#6a1010"; c.beginPath(); c.arc(11, -8, 2.2, 0, 6.3); c.fill(); }
        c.fillStyle = "#141012"; c.fillRect(8, -11, 1.5, 1.5);
        break;
      }
      case "annegato": {
        c.translate(X, Y); c.scale(d, 1);
        var ap = Math.sin(e.t * 5) * 4 * mv;
        c.fillStyle = "#3a4a52"; c.fillRect(-6 + ap, -18, 5, 18); c.fillRect(1 - ap, -18, 5, 18);
        c.fillStyle = "#5a6a6e"; c.beginPath(); c.ellipse(0, -30, 11, 15, 0, 0, 6.3); c.fill();
        c.fillStyle = "#4a5a5e"; c.fillRect(4, -37, 15, 4); c.fillRect(2, -31, 15, 4);
        c.fillStyle = "#8a9a98"; c.beginPath(); c.arc(1, -49, 7.5, 0, 6.3); c.fill();
        c.strokeStyle = "#141a1a"; c.lineWidth = 1.5;
        for (k = 0; k < 5; k++) { c.beginPath(); c.moveTo(-6 + k * 2.5, -55); c.quadraticCurveTo(-7 + k * 2.5, -48, -7 + k * 2.5, -41); c.stroke(); }
        c.fillStyle = "#e8ece8"; c.fillRect(2, -51, 2.5, 2.5); c.fillRect(5.5, -51, 2.5, 2.5);
        c.strokeStyle = "#2a4a3a"; c.lineWidth = 2; c.beginPath(); c.moveTo(-8, -40); c.quadraticCurveTo(-13, -32, -9, -22); c.stroke();
        c.fillStyle = "rgba(140,180,200,0.7)"; c.fillRect(-3, -40 + ((e.t * 30) % 22), 1.5, 3);
        break;
      }
      case "bambola": {
        c.translate(X, Y); c.scale(d, 1);
        var bp = Math.sin(e.t * 14) * 3 * mv;
        c.fillStyle = "#e8d8c8"; c.fillRect(-4 + bp, -8, 3, 8); c.fillRect(1 - bp, -8, 3, 8);
        c.fillStyle = "#6a2a3a"; c.beginPath(); c.moveTo(-7, -7); c.lineTo(7, -7); c.lineTo(4, -18); c.lineTo(-4, -18); c.fill();
        c.fillStyle = "#e8d8c8"; c.fillRect(-7, -17, 3, 7); c.fillRect(4, -17, 3, 7);
        c.save(); c.translate(0, -23); c.rotate(e.guardato ? 0.35 : Math.sin(e.t * 6) * 0.12);
        c.fillStyle = "#efe4d8"; c.beginPath(); c.arc(0, 0, 6, 0, 6.3); c.fill();
        c.fillStyle = "#3a2010"; c.beginPath(); c.arc(0, -2, 6.5, Math.PI, 0); c.fill();
        c.fillStyle = "#141012"; c.fillRect(-3, -1, 2, 2); c.fillRect(1.5, -1, 2, 2);
        c.strokeStyle = "rgba(40,30,30,0.7)"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(2, -6); c.lineTo(0, 0); c.lineTo(3, 3); c.stroke();
        c.fillStyle = "#a82a2a"; c.fillRect(-1, 2.5, 2, 1);
        c.restore();
        break;
      }
      case "spaventapasseri": {
        /* fermo quando lo guardi; quando ti giri saltella, e gli occhi si accendono */
        c.translate(X, Y - (e.guardato ? 0 : Math.abs(Math.sin(e.t * 10)) * 4 * mv)); c.scale(d, 1);
        c.fillStyle = "#3a2818"; c.fillRect(-2, -40, 4, 40); c.fillRect(-20, -38, 40, 3);
        c.fillStyle = "#3a3a2a"; c.beginPath(); c.moveTo(-11, -40); c.lineTo(11, -40); c.lineTo(9, -18); c.lineTo(-9, -18); c.fill();
        c.fillStyle = "#cfc6a0";
        for (k = 0; k < 5; k++) { c.fillRect(-20 - k * 0.5, -36 + k, 1.5, 5 + k); c.fillRect(19 + k * 0.5, -36 + k, 1.5, 5 + k); c.fillRect(-8 + k * 4, -18, 1.5, 4 + (k % 2) * 3); }
        c.fillStyle = "#b8a878"; c.beginPath(); c.arc(0, -47, 8, 0, 6.3); c.fill();
        c.fillStyle = "#141012"; c.beginPath(); c.moveTo(-11, -52); c.lineTo(11, -52); c.lineTo(1, -67); c.fill(); c.fillRect(-13, -53, 26, 2);
        c.fillStyle = e.guardato ? "#141012" : "#ff3020"; c.fillRect(-4, -49, 3, 3); c.fillRect(2, -49, 3, 3);
        c.strokeStyle = "#141012"; c.lineWidth = 0.8; c.beginPath(); c.moveTo(-4, -43);
        for (k = 1; k < 5; k++) c.lineTo(-4 + k * 2, -43 + (k % 2) * 2);
        c.stroke();
        break;
      }
      case "corvo": {
        c.translate(X, Y - 6); c.scale(d, 1);
        var ali2 = Math.sin(e.t * 13) * 0.9;
        c.fillStyle = "#141216";
        c.beginPath(); c.moveTo(-3, 0); c.quadraticCurveTo(-10, -9 - ali2 * 9, -22, -3 - ali2 * 13); c.quadraticCurveTo(-10, -1, -3, 2); c.fill();
        c.beginPath(); c.moveTo(3, 0); c.quadraticCurveTo(9, -9 - ali2 * 9, 18, -3 - ali2 * 13); c.quadraticCurveTo(9, -1, 3, 2); c.fill();
        c.beginPath(); c.ellipse(0, 1, 10, 4.5, 0, 0, 6.3); c.fill();
        c.beginPath(); c.arc(8, -1, 4, 0, 6.3); c.fill();
        c.beginPath(); c.moveTo(-9, 0); c.lineTo(-15, -2); c.lineTo(-15, 3); c.fill();
        c.fillStyle = "#3a3438"; c.beginPath(); c.moveTo(11, -1); c.lineTo(17, 1); c.lineTo(11, 2); c.fill();
        c.fillStyle = "#c01c18"; c.fillRect(8, -2.5, 1.6, 1.6);
        break;
      }
      case "pupazzo": {
        /* il pupazzo di neve di latte: al posto del naso una tettarella */
        c.translate(X, Y); c.scale(d, 1);
        c.fillStyle = "#e8e4d8";
        c.beginPath(); c.arc(0, -9, 10, 0, 6.3); c.fill();
        c.beginPath(); c.arc(0, -24, 8, 0, 6.3); c.fill();
        c.beginPath(); c.arc(0, -36, 6, 0, 6.3); c.fill();
        c.fillStyle = "rgba(150,160,170,0.35)";
        c.beginPath(); c.arc(-3, -6, 7, 0, 6.3); c.fill();
        c.beginPath(); c.arc(-2, -22, 5, 0, 6.3); c.fill();
        c.fillStyle = "#141012"; c.fillRect(-3, -38, 2, 2); c.fillRect(1.5, -38, 2, 2); c.fillRect(-1, -27, 2, 2); c.fillRect(-1, -22, 2, 2);
        c.fillStyle = "#d8b8a0"; c.beginPath(); c.ellipse(6.5, -36, 3, 2, 0, 0, 6.3); c.fill();
        c.fillStyle = "#4a4f50"; c.fillRect(-5, -47, 10, 6); c.fillRect(-7, -42, 14, 2);
        c.strokeStyle = "#3a2818"; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(7, -25); c.lineTo(16, e.colpoT > 1.3 ? -37 : -31); c.moveTo(-7, -25); c.lineTo(-15, -20); c.stroke();
        break;
      }
      case "dentiera": {
        c.translate(X, Y - 8); c.scale(d, 1);
        var ap2 = Math.abs(Math.sin(e.t * 14)) * 5;
        c.fillStyle = "#c86a7a";
        c.beginPath(); c.ellipse(0, -2 - ap2 / 2, 12, 5, 0, Math.PI, 0); c.fill();
        c.beginPath(); c.ellipse(0, 2 + ap2 / 2, 12, 5, 0, 0, Math.PI); c.fill();
        c.fillStyle = "#f2ecd8";
        for (k = -4; k <= 4; k++) { c.fillRect(k * 2.6 - 1.1, -3 - ap2 / 2, 2.2, 4); c.fillRect(k * 2.6 - 1.1, -1 + ap2 / 2, 2.2, 4); }
        if ((e.seme | 0) % 3 === 0) { c.fillStyle = "#c8c8c0"; c.fillRect(3.5, -3 - ap2 / 2, 2.2, 4); }
        break;
      }
    }
  }

  function disegnaRagnoSole(c, e, X, Y, t) {
    var cy = Y - 34;
    /* il filo, finché è appeso */
    if (e.stato === "filo") {
      c.strokeStyle = "rgba(235,232,222,0.6)"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(X, cy - 40); c.lineTo(X + u.dxPx(e.x, e.ancora.x) * 0.1, cy - 900); c.stroke();
    }
    /* l'alone del sole */
    var al = c.createRadialGradient(X, cy, 20, X, cy, 190);
    al.addColorStop(0, "rgba(255,200,120,0.32)"); al.addColorStop(1, "rgba(255,120,60,0)");
    c.fillStyle = al; c.beginPath(); c.arc(X, cy, 190, 0, 6.3); c.fill();
    /* otto zampe lunghe: ginocchio in alto, piede a terra (o nel vuoto) */
    for (var g = 0; g < 4; g++) for (var lato = -1; lato <= 1; lato += 2) {
      var fase = e.zampe * 2 + g * 1.4 + (lato > 0 ? 0.7 : 0);
      var reach = 70 + g * 18;
      var fx = X + lato * reach + Math.sin(fase) * 14;
      var fy = e.stato === "filo" ? cy + 50 + Math.cos(fase) * 20 : Y + Math.min(0, Math.sin(fase) * 10);
      var kx = X + lato * (reach * 0.55), ky = cy - 70 - g * 6;
      c.strokeStyle = INK; c.lineWidth = 6 - g * 0.6; c.lineCap = "round";
      c.beginPath(); c.moveTo(X + lato * 18, cy - 8); c.lineTo(kx, ky); c.lineTo(fx, fy); c.stroke();
      c.strokeStyle = "rgba(150,30,30,0.6)"; c.lineWidth = 1.5;
      c.beginPath(); c.moveTo(kx, ky); c.lineTo(fx, fy); c.stroke();
    }
    c.fillStyle = "#120c0e"; c.beginPath(); c.ellipse(X - e.dir * 28, cy - 4, 50, 40, 0, 0, 6.3); c.fill();
    c.fillStyle = "#1c1214"; c.beginPath(); c.ellipse(X + e.dir * 26, cy + 2, 30, 24, 0, 0, 6.3); c.fill();
    /* la croce rossa sul dorso, e gli occhi: uno è il sole */
    c.strokeStyle = "#8a1a16"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(X - e.dir * 28, cy - 30); c.lineTo(X - e.dir * 28, cy + 20); c.moveTo(X - e.dir * 48, cy - 8); c.lineTo(X - e.dir * 8, cy - 8); c.stroke();
    var sole = c.createRadialGradient(X + e.dir * 34, cy - 2, 1, X + e.dir * 34, cy - 2, 16);
    sole.addColorStop(0, "#fffbe8"); sole.addColorStop(0.5, "#ffd070"); sole.addColorStop(1, "rgba(255,140,40,0)");
    c.fillStyle = sole; c.beginPath(); c.arc(X + e.dir * 34, cy - 2, 16, 0, 6.3); c.fill();
    c.fillStyle = "#c0181c";
    for (var o = 0; o < 6; o++) c.fillRect(X + e.dir * (22 + (o % 3) * 6), cy + 8 + Math.floor(o / 3) * 5, 3, 3);
  }

  function disegnaColpo(c, p, X, Y, t) {
    c.save();
    switch (p.tipo) {
      case "goccia": c.fillStyle = "rgba(140,190,230,0.9)"; c.beginPath(); c.arc(X, Y, 2.5, 0, 6.3); c.fill(); break;
      case "sasso": c.fillStyle = "#6a6560"; c.beginPath(); c.arc(X, Y, 3.5, 0, 6.3); c.fill(); break;
      case "palla": c.fillStyle = "#efe9da"; c.fillRect(X - 3, Y - 1.5, 6, 3); break;
      /* i colpi dei soldati e delle torrette: una striscia gialla */
      case "tracciante": {
        var lv = Math.sqrt(p.vx * p.vx + p.vy * p.vy) || 1, ux = p.vx / lv, uy = p.vy / lv;
        c.strokeStyle = "rgba(255,200,90,0.35)"; c.lineWidth = 4; c.beginPath(); c.moveTo(X - ux * 16, Y - uy * 16); c.lineTo(X, Y); c.stroke();
        c.strokeStyle = "#fff0b0"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(X - ux * 11, Y - uy * 11); c.lineTo(X, Y); c.stroke();
        break;
      }
      case "granata": {
        c.fillStyle = "#3a3a2a"; c.beginPath(); c.ellipse(X, Y, 5, 3, Math.atan2(p.vy, p.vx), 0, 6.3); c.fill();
        c.fillStyle = "rgba(255,170,80,0.6)"; c.beginPath(); c.arc(X - p.vx * 0.012, Y - p.vy * 0.012, 3, 0, 6.3); c.fill();
        break;
      }
      case "acido": {
        c.fillStyle = "rgba(150,255,90,0.35)"; c.beginPath(); c.arc(X, Y, 9, 0, 6.3); c.fill();
        c.fillStyle = "#8aff5a"; c.beginPath(); c.arc(X, Y, 5, 0, 6.3); c.fill();
        c.fillStyle = "#e8ffd0"; c.beginPath(); c.arc(X - 1.5, Y - 1.5, 1.8, 0, 6.3); c.fill();
        break;
      }
      case "latte": c.fillStyle = "#efe9da"; c.beginPath(); c.arc(X, Y, 3.5, 0, 6.3); c.fill(); c.fillStyle = "rgba(255,255,250,0.3)"; c.beginPath(); c.arc(X, Y, 7, 0, 6.3); c.fill(); break;
      case "freccia": {
        var a = Math.atan2(p.vy, p.vx); c.translate(X, Y); c.rotate(a);
        c.strokeStyle = "#e6dcc4"; c.lineWidth = 2; c.beginPath(); c.moveTo(-14, 0); c.lineTo(6, 0); c.stroke();
        c.fillStyle = "#e6dcc4"; c.beginPath(); c.moveTo(6, -3); c.lineTo(11, 0); c.lineTo(6, 3); c.fill();
        break;
      }
      case "coltello": {
        c.translate(X, Y); c.rotate(p.t * 20);
        c.fillStyle = "#d8d4cc"; c.fillRect(-2, -7, 4, 10); c.fillStyle = "#2a2420"; c.fillRect(-2, 3, 4, 6);
        break;
      }
      case "bomba": c.fillStyle = "#16121c"; c.beginPath(); c.arc(X, Y, 6, 0, 6.3); c.fill(); c.fillStyle = Math.floor(p.t * 12) % 2 ? "#ffb040" : "#fff"; c.fillRect(X + 3, Y - 8, 3, 3); break;
      case "inchiostro": c.fillStyle = "#1a1220"; c.beginPath(); c.arc(X, Y, 9, 0, 6.3); c.fill(); c.strokeStyle = "rgba(120,80,160,0.6)"; c.lineWidth = 2; c.beginPath(); c.arc(X, Y, 11, t * 5, t * 5 + 2); c.stroke(); break;
      case "tela": case "telaRagno": {
        c.strokeStyle = "rgba(235,232,222,0.85)"; c.lineWidth = 1;
        var r = p.tipo === "telaRagno" ? 9 : 6;
        for (var k = 0; k < 6; k++) { var an = k / 6 * 6.28 + p.t * 3; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(an) * r, Y + Math.sin(an) * r); c.stroke(); }
        c.beginPath(); c.arc(X, Y, r * 0.6, 0, 6.3); c.stroke();
        break;
      }
      case "piuma": {
        /* la piuma d'inchiostro dell'arcangelo: nera, col bordo d'oro */
        c.translate(X, Y); c.rotate(Math.atan2(p.vy, p.vx));
        c.fillStyle = "#050307"; c.beginPath(); c.moveTo(-11, 0); c.quadraticCurveTo(0, -5, 10, 0); c.quadraticCurveTo(0, 5, -11, 0); c.fill();
        c.strokeStyle = "rgba(232,190,90,0.85)"; c.lineWidth = 1; c.beginPath(); c.moveTo(-12, 0); c.lineTo(10, 0); c.stroke();
        break;
      }
      case "lacrima": c.fillStyle = "#8a0c10"; c.beginPath(); c.ellipse(X, Y, 3, 5, 0, 0, 6.3); c.fill(); break;
      case "neve": c.fillStyle = "#f2eee2"; c.beginPath(); c.arc(X, Y, 4.5, 0, 6.3); c.fill(); c.fillStyle = "rgba(180,190,200,0.6)"; c.beginPath(); c.arc(X + 1.5, Y + 1.5, 2.5, 0, 6.3); c.fill(); break;
      case "fiamma": {
        var k2 = p.t / p.vita;
        c.globalCompositeOperation = "lighter";
        c.fillStyle = "rgba(255," + Math.round(200 - k2 * 150) + ",60," + (0.7 - k2 * 0.6) + ")";
        c.beginPath(); c.arc(X, Y, 5 + k2 * 12, 0, 6.3); c.fill();
        break;
      }
      case "raggio": {
        c.globalCompositeOperation = "lighter";
        c.fillStyle = "rgba(255,220,140,0.9)"; c.beginPath(); c.arc(X, Y, 4, 0, 6.3); c.fill();
        c.fillStyle = "rgba(255,160,60,0.35)"; c.beginPath(); c.arc(X, Y, 10, 0, 6.3); c.fill();
        break;
      }
      default: c.fillStyle = "#fff"; c.fillRect(X - 2, Y - 2, 4, 4);
    }
    c.restore();
  }

  function fumetto(c, X, Y, testo, k) {
    if (root.tr) testo = root.tr(testo);
    c.save();
    c.font = "13px Inconsolata, Consolas, monospace";
    var w = Math.min(260, c.measureText(testo).width + 16);
    var righe = [], parole = testo.split(" "), riga = "";
    parole.forEach(function (p) {
      var prova = riga ? riga + " " + p : p;
      if (c.measureText(prova).width > 240) { righe.push(riga); riga = p; } else riga = prova;
    });
    righe.push(riga);
    var h = righe.length * 16 + 10;
    var x0 = X - w / 2, y0 = Y - h - 12;
    c.globalAlpha = Math.min(1, k);
    c.fillStyle = "rgba(236,229,212,0.94)";
    c.strokeStyle = "#1a1614"; c.lineWidth = 1.2;
    c.beginPath(); c.rect(x0, y0, w, h); c.fill(); c.stroke();
    c.beginPath(); c.moveTo(X - 5, y0 + h); c.lineTo(X, y0 + h + 9); c.lineTo(X + 5, y0 + h); c.fill();
    c.fillStyle = "#1a1614";
    righe.forEach(function (r, i) { c.fillText(r, x0 + 8, y0 + 18 + i * 16); });
    c.restore();
  }

  BE.disegna = function (c, camX, camY, vw, vh, t) {
    var i, X, Y;
    for (i = 0; i < cadute.length; i++) {
      var cd = cadute[i];
      X = u.dxPx(camX, cd.x); Y = cd.y - camY;
      if (X < -40 || X > vw + 40 || Y < -40 || Y > vh + 40) continue;
      var bob = Math.sin(t * 3 + i) * 2;
      c.fillStyle = "rgba(0,0,0,0.35)"; c.beginPath(); c.ellipse(X, Y + 5, 7, 2, 0, 0, 6.3); c.fill();
      O.icona(c, cd.it, X - 9, Y - 14 + bob, 18, t);
      if (cd.it.id === "arma" && cd.it.rar) {
        c.save(); c.globalCompositeOperation = "lighter";
        c.fillStyle = cd.it.rar === 2 ? "rgba(255,40,30,0.25)" : "rgba(255,170,90,0.18)";
        c.beginPath(); c.arc(X, Y - 5, 14, 0, 6.3); c.fill(); c.restore();
      }
    }
    for (i = 0; i < tutti.length; i++) {
      var e = tutti[i];
      X = u.dxPx(camX, e.x); Y = e.y - camY;
      if (X < -220 || X > vw + 220 || Y < -260 || Y > vh + 220) continue;
      disegnaBestia(c, e, X, Y, t);
    }
    for (i = 0; i < colpi.length; i++) {
      var p = colpi[i];
      X = u.dxPx(camX, p.x); Y = p.y - camY;
      if (X < -20 || X > vw + 20 || Y < -20 || Y > vh + 20) continue;
      disegnaColpo(c, p, X, Y, t);
    }
  };
  /* le particelle, i fulmini e i numeri: sopra la luce, così si vedono anche al buio */
  BE.disegnaSopra = function (c, camX, camY, vw, vh, t) {
    var i, X, Y;
    for (i = 0; i < parti.length; i++) {
      var p = parti[i];
      X = u.dxPx(camX, p.x); Y = p.y - camY;
      if (X < -20 || X > vw + 20 || Y < -20 || Y > vh + 20) continue;
      var k = 1 - p.t / p.vita;
      c.globalAlpha = p.fumo ? k * 0.4 : k;
      c.fillStyle = p.col;
      if (p.fumo) { c.beginPath(); c.arc(X, Y, p.s * (1.5 - k * 0.5), 0, 6.3); c.fill(); }
      else c.fillRect(X - p.s / 2, Y - p.s / 2, p.s, p.s);
    }
    c.globalAlpha = 1;
    for (i = 0; i < lampi.length; i++) {
      var l = lampi[i], kl = 1 - l.t / 0.35;
      X = u.dxPx(camX, l.x); Y = l.y - camY;
      c.save(); c.globalCompositeOperation = "lighter";
      var gr = c.createRadialGradient(X, Y, 1, X, Y, l.r);
      gr.addColorStop(0, "rgba(255,230,180," + (0.8 * kl) + ")"); gr.addColorStop(1, "rgba(255,120,40,0)");
      c.fillStyle = gr; c.beginPath(); c.arc(X, Y, l.r, 0, 6.3); c.fill(); c.restore();
    }
    for (i = 0; i < fulmini.length; i++) {
      var f = fulmini[i];
      c.save(); c.globalCompositeOperation = "lighter";
      c.strokeStyle = "rgba(255,250,220," + (1 - f.t / 0.22) + ")"; c.lineWidth = 2.2;
      c.beginPath();
      for (var j = 0; j < f.pezzi.length - 1; j++) {
        var a = f.pezzi[j], b = f.pezzi[j + 1];
        var ax = u.dxPx(camX, a.x), ay = a.y - camY, bx = u.dxPx(camX, b.x), by = b.y - camY;
        c.moveTo(ax, ay);
        for (var s = 1; s < 6; s++) c.lineTo(ax + (bx - ax) * s / 6 + (Math.random() - 0.5) * 16, ay + (by - ay) * s / 6 + (Math.random() - 0.5) * 16);
        c.lineTo(bx, by);
      }
      c.stroke(); c.restore();
    }
    c.font = "bold 12px Inconsolata, Consolas, monospace";
    c.textAlign = "center";
    for (i = 0; i < scritte.length; i++) {
      var sc = scritte[i];
      X = u.dxPx(camX, sc.x); Y = sc.y - camY - sc.t * 40;
      c.globalAlpha = 1 - sc.t / 0.9;
      c.fillStyle = "#000"; c.fillText(sc.testo, X + 1, Y + 1);
      c.fillStyle = sc.col; c.fillText(sc.testo, X, Y);
    }
    c.globalAlpha = 1;
    c.textAlign = "left";
    for (i = 0; i < fumetti.length; i++) {
      var fu = fumetti[i], ch = fu.chi;
      X = u.dxPx(camX, ch.x); Y = ch.y - ch.h - camY - 6;
      fumetto(c, X, Y, fu.testo, Math.min(fu.t * 4, (fu.vita - fu.t) * 3));
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
