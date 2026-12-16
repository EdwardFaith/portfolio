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

   IL RAGNO GRANDE COME IL SOLE dorme sopra il nido nel bosco: l'altare
   (tasto E) lo sveglia. Scende col suo filo, sputa tela, butta giù i
   figli; quando è ferito scende a terra e carica.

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
  FX.numero = function (x, y, n, col) {
    scritte.push({ x: x + (Math.random() - 0.5) * 10, y: y, t: 0, testo: String(Math.round(n)), col: col || "#efe6d0" });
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
  function muoviCorpo(e, dt) {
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

  /* il pelo dell'acqua sopra un punto: chi vola non ci entra, chi
     nuota non ne esce */
  function liqA(px, py) { return W.liq(Math.floor(u.giraPx(px) / TS), Math.floor(py / TS)); }
  function peloAcqua(px, py) {
    var tx = Math.floor(u.giraPx(px) / TS), ty = Math.floor(py / TS), k = 0;
    while (W.liq(tx, ty) > 0 && k++ < 60) ty--;
    return (ty + 1) * TS;
  }
  BE.liqA = liqA;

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
    sagoma: { nome: "sagoma con la valigia", vita: 9999, danno: 0, w: 11, h: 52, vel: 40, amico: 1 },
    armaiolo: { nome: "l'armaiolo", vita: 9999, danno: 0, w: 12, h: 54, vel: 0, amico: 1 },
    anguilla: { nome: "anguilla cieca", vita: 34, danno: 12, w: 12, h: 10, vel: 200, vola: 1, acqua: 1, kb: 220, giro: 420, cadono: [["osso", 1, 3, 0.7], ["occhio", 1, 1, 0.15]] },
    medusa: { nome: "medusa di latte", vita: 24, danno: 9, w: 13, h: 20, vel: 70, vola: 1, acqua: 1, kb: 160, giro: 360, cadono: [["latte", 1, 1, 0.35], ["seta", 1, 2, 0.5]] },
    ragnosole: { nome: "il ragno grande come il sole", vita: 1500, danno: 22, w: 60, h: 70, vel: 260, vola: 1, kb: 420, giro: 2000, boss: 1, cadono: [] }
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

  /* ============================================================
     CHI NASCE, DOVE, QUANDO
     ============================================================ */
  var spawnT = 0;
  function sceltaSpecie(bio, sotto, notte, profondo) {
    var r = Math.random();
    if (sotto) {
      if (profondo && r < 0.3) return "verme";
      if (r < 0.55) return "falena";
      if (r < 0.85) return "ragno";
      return profondo ? "verme" : "cane";
    }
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
        if (vola) {
          ty = Math.floor(C.y / TS) - 8 - Math.floor(Math.random() * 8);
          /* sopra il mare si nasce sopra il pelo dell'acqua */
          var kk = 0;
          while (W.liq(tx, ty) && kk++ < 60) ty--;
          if (!W.fg(tx, ty) && !W.fg(tx, ty - 1) && !W.liq(tx, ty)) return { x: tx, y: ty };
          continue;
        }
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
        if (vola) { if (W.liq(tx, ty)) continue; return { x: tx, y: ty }; }
        var k2 = 0;
        while (!B.solido(W.fg(tx, ty + 1)) && k2++ < 20) ty++;
        if (k2 >= 20) continue;
        return { x: tx, y: ty };
      }
    }
    return null;
  }

  function passoNascite(dt, notte) {
    spawnT -= dt;
    if (spawnT > 0) return;
    spawnT = 1.1;
    var tx = Math.floor(C.x / TS), ty = Math.floor(C.y / TS);
    var sup = W.alto[u.giraT(tx)];
    var sotto = ty > sup + 12;
    var bio = W.bioma(tx);
    var ostili = 0, sagome = 0;
    for (var i = 0; i < tutti.length; i++) {
      var e = tutti[i];
      if (e.s.amico) { if (e.specie === "sagoma") sagome++; }
      else ostili++;
    }
    /* vicino alla metro, di giorno, si respira */
    /* anche nel buco della metro, sopra e sotto; di notte solo finché dura il tutorial */
    var ris = W.luoghi.risveglio, met = W.luoghi.stazione || ris;
    var vicinoMetro = (Math.abs(u.dxT(tx, ris.x)) < 45 && ty < ris.y + 30) || (Math.abs(u.dxT(tx, met.x)) < 50 && ty < met.y + 20);
    var tregua = vicinoMetro && (!notte || (P.G && P.G.inTutorial && P.G.inTutorial()));
    var cap = tregua ? 0 : sotto ? 6 : notte ? 9 : 4;
    if (BE.boss()) cap = Math.min(cap, 2);
    if (ostili < cap && Math.random() < 0.65) {
      var specie = sceltaSpecie(bio, sotto, notte, ty > 230);
      var s = SPECIE[specie];
      var p = trovaPosto(sotto, s.vola, s.scava);
      if (p) {
        /* sotto terra si nasce solo al buio */
        if (!sotto || W.LUCE.a(p.x * TS, p.y * TS) < 0.35 || s.scava) {
          if (!(s.buio && !notte && W.LUCE.a(p.x * TS, p.y * TS) > 0.5)) nasce(specie, p.x * TS + TS / 2, (p.y + 1) * TS);
        }
      }
    }
    /* CHI NUOTA: nel mare e nelle pozze grandi, vicino al coniglio */
    var acquatici = 0;
    for (var ai = 0; ai < tutti.length; ai++) if (tutti[ai].s.acqua) acquatici++;
    if (acquatici < (notte ? 5 : 3) && Math.random() < 0.5) {
      for (var tn = 0; tn < 10; tn++) {
        var ax = tx + Math.round((Math.random() - 0.5) * 60), ay = ty + Math.round((Math.random() - 0.5) * 36);
        if (W.liq(ax, ay) < 7 || W.liq(ax, ay - 1) < 6 || W.liq(ax, ay + 1) < 6) continue;
        if (Math.abs(u.dxT(ax, tx)) < 14 && Math.abs(ay - ty) < 8) continue;
        var tipo = W.liqT(ax, ay) === 2 ? "medusa" : (W.liqT(ax, ay) === 3 ? "anguilla" : (Math.random() < 0.6 ? "anguilla" : "medusa"));
        nasce(tipo, ax * TS + TS / 2, (ay + 1) * TS - 4);
        break;
      }
    }
    /* le sagome: di giorno, sulla spiaggia e in città */
    if (!notte && !sotto && (bio === "spiaggia" || bio === "citta" || bio === "piana") && sagome < 3 && Math.random() < 0.3) {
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
    "«il ragno dorme sopra il nido. l'altare lo sveglia.»",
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
    var vede = vivoC() && dC < s.giro;
    var vel = s.vel * (e.lento > 0 ? 0.45 : 1);
    e.t += dt;
    e.tStato += dt;
    switch (e.specie) {
      case "cane": case "statua": case "morto": case "poliziotto": case "balia": case "testa": {
        var tiene = e.specie === "poliziotto" ? 220 : e.specie === "balia" ? 260 : 0;
        if (vede) {
          e.dir = sv;
          var vuole = Math.abs(vx) > tiene ? sv : (Math.abs(vx) < tiene * 0.6 ? -sv : 0);
          var acc = e.specie === "testa" ? 500 : 900;
          e.vx += vuole * acc * dt;
          var lim = vel * (e.specie === "cane" && dC < 140 ? 1.5 : 1);
          if (Math.abs(e.vx) > lim) e.vx = Math.sign(e.vx) * lim;
          if (!vuole) e.vx *= 0.9;
          /* un muro davanti, o il coniglio più in alto: si salta */
          if (!e.aria && (e.muro || (C.y < e.y - 70 && Math.abs(vx) < 120)) && e.specie !== "statua" && e.specie !== "balia") {
            e.vy = e.specie === "testa" ? -520 : -560; e.aria = true;
          }
          if (!e.aria && e.muro && (e.specie === "statua" || e.specie === "balia")) e.vy = -430;
          /* il cane, vicino, si lancia */
          if (e.specie === "cane" && !e.aria && dC < 130 && e.colpoT <= 0) { e.vy = -380; e.vx = sv * 330; e.colpoT = 1.4; }
          /* chi spara */
          if ((e.specie === "poliziotto" || e.specie === "balia") && e.colpoT <= 0 && dC < 520) {
            spara(e);
            e.colpoT = e.specie === "balia" ? 2.2 : 1.6 + Math.random() * 0.8;
          }
        } else {
          if (e.tStato > 2 + Math.random() * 3) { e.tStato = 0; e.dir = Math.random() < 0.5 ? -1 : 1; e.ferma = Math.random() < 0.4; }
          e.vx = e.ferma ? e.vx * 0.85 : e.dir * vel * 0.4;
          if (e.muro && !e.aria) { e.vy = -420; }
        }
        if (e.specie === "testa") e.rot = (e.rot || 0) + e.vx * dt / 14;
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
        if (e.specie === "falena") {
          /* la falena va dove c'è luce: il coniglio ne ha sempre un po' */
          ty = C.y - 40 + Math.sin(e.t * 3) * 40;
          tx = C.x + Math.cos(e.t * 2.3 + e.seme) * 60;
        }
        if (e.specie === "frutto") { ty = C.y - 150 + Math.sin(e.t) * 20; tx = C.x + Math.sin(e.t * 0.5 + e.seme) * 160; }
        if (e.specie === "gabbiano" && e.stato === "picchiata") { tx = C.x; ty = C.y - 20; }
        /* chi vola non va sott'acqua: se il bersaglio è nel mare, si
           ferma sopra il pelo, e aspetta */
        if (liqA(tx, ty) > 0) ty = Math.min(ty, peloAcqua(tx, ty) - 46);
        if (vede) {
          var dx2 = u.dxPx(e.x, tx), dy2 = ty - e.y, dd = Math.sqrt(dx2 * dx2 + dy2 * dy2) || 1;
          var vv = e.stato === "picchiata" ? vel * 2.2 : vel;
          e.vx += (dx2 / dd * vv - e.vx) * Math.min(1, dt * 2.5);
          e.vy += (dy2 / dd * vv - e.vy) * Math.min(1, dt * 2.5);
          if (e.specie === "gabbiano") {
            if (e.stato !== "picchiata" && e.colpoT <= 0 && dC < 300) { e.stato = "picchiata"; e.tStato = 0; }
            if (e.stato === "picchiata" && e.tStato > 1.1) { e.stato = "giro"; e.colpoT = 2 + Math.random() * 2; e.vy = -200; }
          }
          if (e.specie === "frutto" && e.colpoT <= 0 && dC < 420) {
            /* il frutto piange: una lacrima pesante */
            P.PR.spara({ x: e.x, y: e.y - 10, vx: sv * 60 + (Math.random() - 0.5) * 60, vy: 0, grav: 900, tipo: "lacrima", danno: e.s.danno, amico: false, vita: 3 });
            e.colpoT = 1.3 + Math.random();
          }
        } else {
          e.vx += (Math.cos(e.t * 0.7 + e.seme) * vel * 0.4 - e.vx) * dt;
          e.vy += (Math.sin(e.t * 1.1 + e.seme) * vel * 0.3 - e.vy) * dt;
        }
        /* e se ci sta finendo dentro lo stesso, risale di colpo; se ci
           resta (sotto un soffitto), affoga */
        if (liqA(e.x, e.y + 2) > 0) {
          e.vy = Math.min(e.vy, -vel); if (e.stato === "picchiata") { e.stato = "giro"; e.colpoT = 1.5; }
          e.annega = (e.annega || 0) + dt;
          if (e.annega > 3) e.morto = true;
        } else e.annega = 0;
        e.dir = e.vx >= 0 ? 1 : -1;
        muoviCorpo(e, dt);
        break;
      }
      case "anguilla": case "medusa": {
        /* CHI NUOTA — sta nell'acqua e non ne esce. Fuori si dibatte e
           muore piano; dentro insegue il coniglio solo se è in acqua
           anche lui, o se si sporge dal bordo */
        var dentro = liqA(e.x, e.y - e.h / 2) >= 3;
        if (dentro) {
          e.fuori = 0;
          var cIn = liqA(C.x, C.y - 20) >= 2 || (liqA(C.x, C.y + 24) >= 2 && Math.abs(versoC(e)) < 140);
          var gx, gy;
          if (vede && cIn) { gx = C.x; gy = C.y - 22; }
          else { gx = e.x + Math.cos(e.t * 0.5 + e.seme) * 120; gy = e.y + Math.sin(e.t * 0.8 + e.seme) * 60; }
          var ddx = u.dxPx(e.x, gx), ddy = gy - e.y, dd4 = Math.sqrt(ddx * ddx + ddy * ddy) || 1;
          if (e.specie === "anguilla") {
            /* l'anguilla va a scatti, a onde */
            var on = Math.sin(e.t * 9) * 0.5;
            var vA = vel * (vede && cIn ? 1 : 0.45);
            var aA = Math.atan2(ddy, ddx) + on * 0.5;
            e.vx += (Math.cos(aA) * vA - e.vx) * Math.min(1, dt * 3);
            e.vy += (Math.sin(aA) * vA - e.vy) * Math.min(1, dt * 3);
          } else {
            /* la medusa pulsa: una spinta, poi scende piano */
            e.batte = (e.batte || 0) - dt;
            if (e.batte <= 0) {
              e.batte = 1.1 + Math.random() * 0.6;
              e.vx += ddx / dd4 * vel * 1.6; e.vy += ddy / dd4 * vel * 1.6 - 40;
            }
            e.vx *= 1 - dt * 1.4; e.vy = e.vy * (1 - dt * 1.4) + 18 * dt;
          }
          /* il pelo dell'acqua è un soffitto */
          if (liqA(e.x + e.vx * 0.05, e.y - e.h + e.vy * 0.05) < 2 && e.vy < 0) e.vy = Math.abs(e.vy) * 0.3;
        } else {
          /* fuori: casca, sbatte, e se non torna in acqua muore */
          e.fuori = (e.fuori || 0) + dt;
          e.vy += 1500 * dt; if (e.vy > 800) e.vy = 800;
          e.vx *= 1 - dt * 2;
          if (!e.aria && Math.random() < dt * 3) { e.vy = -260; e.vx = (Math.random() - 0.5) * 200; }
          if (e.fuori > 5) ferisciBestia(e, 99, null, 0, true);
        }
        e.dir = e.vx >= 0 ? 1 : -1;
        if (e.specie === "anguilla") {
          e.coda = e.coda || [];
          e.coda.unshift({ x: e.x, y: e.y });
          if (e.coda.length > 22) e.coda.pop();
        }
        var vprima = e.vy;
        muoviCorpo(e, dt);
        if (!dentro && e.vy === 0 && vprima > 0) e.aria = false;
        else e.aria = true;
        if (e.specie === "medusa") W.LUCE.dinamiche.push({ x: e.x, y: e.y - e.h / 2, v: 0.5 });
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
          if (e.tStato > 0.5 && e.tStato < 0.6 && Math.random() < 0.3) FX.parla(e, ["«sei tu?»", "«ti ho visto scavare.»", "«dove vai.»", "«resta.»"][Math.floor(Math.random() * 4)], 1.6);
        }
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
    }
    if (e.colpoT > 0) e.colpoT -= dt;

    /* il contatto fa male */
    if (!s.amico && vivoC() && e.specie !== "ombra" || (e.specie === "ombra" && e.stato === "c'è" && e.alfa > 0.6)) {
      if (!s.amico && contatto(e)) {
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
  }

  function contatto(e) {
    if (C.morto > 0) return false;
    var dx = Math.abs(u.dxPx(e.x, C.x)), ey0 = e.y - e.h, ey1 = e.y;
    if (e.specie === "verme") { var dy = (C.y - 23) - e.y; return dx < 20 && Math.abs(dy) < 30; }
    if (e.specie === "ragnosole") { var dy2 = (C.y - 23) - (e.y - 20); return dx * dx + dy2 * dy2 < 62 * 62; }
    return dx < e.w + 9 && ey0 < C.y && ey1 > C.y - 46;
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
      P.PR.spara({ x: hx, y: hy, vx: Math.cos(ang) * 620, vy: Math.sin(ang) * 620, grav: 0, tipo: "latte", danno: e.s.danno, amico: false, vita: 2 });
      P.snd("sparo", 0.6);
    }
  }

  /* ============================================================
     IL RAGNO GRANDE COME IL SOLE
     ============================================================ */
  var boss = null;
  BE.boss = function () { return boss && boss.vita > 0 ? boss : null; };
  BE.svegliaRagno = function (tx, ty) {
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
    if (e.s.amico || e.vita <= 0) return false;
    if (e.specie === "ombra" && e.alfa < 0.3) return false;
    o = o || {};
    if (o.acqua && (e.specie === "morto" || e.specie === "ombra" || e.specie === "sagoma")) danno *= 2.2;
    if (o.fuoco && e.specie === "ragno") danno *= 1.5;
    e.vita -= danno;
    e.ferito = 0.12;
    if (!zitto) {
      FX.numero(e.x, e.y - e.h - 6, danno, o.forte ? "#ff6a52" : "#efe6d0");
      P.snd("colpito", 0.8);
      if (e.specie !== "statua" && e.specie !== "balia" && e.specie !== "testa") FX.sangue(e.x, e.y - e.h / 2, 3);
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
    P.snd(e.s.boss ? "ragno" : "muore", e.s.boss ? 2 : 0.6);
    if (e.specie === "statua" || e.specie === "testa" || e.specie === "balia") FX.polvere(e.x, e.y - e.h / 2, "#cfc6b0", 14);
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
      if (e.s.amico || e.vita <= 0) continue;
      var dx = u.dxPx(x, e.x), dy = (e.y - e.h / 2) - y;
      var raggioE = Math.max(e.w, e.h / 2) * 0.8;
      var d = Math.sqrt(dx * dx + dy * dy) - raggioE;
      if (d > r) continue;
      var a = Math.atan2(dy, dx), da = Math.abs(((a - ang + Math.PI * 3) % (Math.PI * 2)) - Math.PI);
      if (da > arco / 2 + 0.35 && d > 10) continue;
      if (ferisciBestia(e, danno, x, kb, false, o)) n++;
    }
    return n;
  };

  BE.fulmine = function (x, y, ang, portata, danno, catena, mal) {
    var preso = {}, px = x, py = y, colpi = 0;
    var pezzi = [{ x: x, y: y }];
    for (var k = 0; k < catena; k++) {
      var best = null, bd = 1e9;
      for (var i = 0; i < tutti.length; i++) {
        var e = tutti[i];
        if (e.s.amico || e.vita <= 0 || preso[i]) continue;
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
    if (!a) return false;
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
  function esplosione(x, y, r, danno, amico) {
    var tx = Math.floor(u.giraPx(x) / TS), ty = Math.floor(y / TS);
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

  function passoColpi(dt) {
    for (var i = colpi.length - 1; i >= 0; i--) {
      var p = colpi[i];
      p.t += dt;
      if (p.t > p.vita) {
        if (p.esplode) esplosione(p.x, p.y, p.esplode, p.danno, p.amico);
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
          if (p.esplode) { esplosione(p.x, p.y, p.esplode, p.danno, p.amico); }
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
            if (e.s.amico || e.vita <= 0 || p.preso[j]) continue;
            var dx = Math.abs(u.dxPx(p.x, e.x));
            var hit = e.specie === "ragnosole" ? (dx * dx + Math.pow(p.y - (e.y - 30), 2) < 70 * 70) : (dx < e.w + 4 && p.y > e.y - e.h - 4 && p.y < e.y + 4);
            if (e.specie === "verme") hit = dx < 18 && Math.abs(p.y - e.y) < 18;
            if (!hit) continue;
            if (p.esplode) { esplosione(p.x, p.y, p.esplode, p.danno, true); finito = true; break; }
            ferisciBestia(e, p.danno, p.x - p.vx * 0.05, p.tipo === "palla" ? 260 : 160, false, { mal: p.mal, acqua: p.acqua, rallenta: p.rallenta, brucia: p.brucia, fuoco: p.tipo === "fiamma" });
            if (p.mal === "beve") C.vita = Math.min(C.vitaMax, C.vita + p.danno * 0.1);
            p.preso[j] = 1;
            if (!p.attraversa) { finito = true; break; }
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
      if (lont > 85 * TS && !e.s.boss) {
        if (e === BE.armaiolo) BE.armaiolo = null;
        tutti.splice(i, 1); continue;
      }
      /* le bestie lontane dormono un po' */
      if (lont > 50 * TS) continue;
      /* le ombre e i morti all'alba se ne vanno */
      if (!notte && (e.specie === "morto") && Math.random() < dt * 0.05) { FX.fumo(e.x, e.y - 30, 6); e.morto = true; continue; }
      try { pensa(e, dt, notte); } catch (er) { if (root.console) console.warn("[bestia]", e.specie, er); e.morto = true; }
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
        /* il cane di cenere: magro, le costole fuori, il muso lungo.
           Le zampe hanno il ginocchio: davanti in avanti, dietro
           all'indietro, come i cani veri */
        var vcane = Math.abs(e.vx), corre = vcane > 20 ? 1 : 0;
        var fase = e.t * (vcane / 16 + 1);
        c.translate(X, Y); c.scale(d, 1);
        var sob = Math.sin(fase * 2) * 1.2 * corre;
        c.translate(0, sob);
        /* zampe dietro (le lontane più scure) */
        for (var l = 0; l < 4; l++) {
          var dietro = l < 2, lontana = l % 2 === 0;
          var hx = dietro ? -11 + (lontana ? 2 : 0) : 9 + (lontana ? 2 : 0);
          var sw = Math.sin(fase + l * 1.7 + (dietro ? 0 : 3.1)) * 7 * corre;
          var kx = hx + sw * 0.4 + (dietro ? -4 : 3), ky = -7;
          c.strokeStyle = lontana ? "#1c1a19" : "#2c2927"; c.lineWidth = dietro ? 3.2 : 2.6; c.lineCap = "round"; c.lineJoin = "round";
          c.beginPath(); c.moveTo(hx, -13); c.lineTo(kx, ky); c.lineTo(hx + sw, -0.5); c.stroke();
        }
        /* il corpo: petto fondo, vita stretta */
        c.beginPath();
        c.moveTo(-17, -15);
        c.quadraticCurveTo(-8, -23, 6, -21);
        c.quadraticCurveTo(12, -21, 14, -26);
        c.lineTo(18, -22);
        c.quadraticCurveTo(15, -12, 8, -10);
        c.quadraticCurveTo(-1, -9, -6, -12);
        c.quadraticCurveTo(-15, -8, -17, -15);
        c.closePath();
        var gc = c.createLinearGradient(0, -24, 0, -9);
        gc.addColorStop(0, "#5a5650"); gc.addColorStop(1, "#2e2b28");
        c.fillStyle = gc; c.fill();
        c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke();
        /* le costole */
        c.strokeStyle = "rgba(200,192,176,0.45)"; c.lineWidth = 1;
        for (var cs = 0; cs < 4; cs++) { c.beginPath(); c.moveTo(1 + cs * 2.6, -19); c.quadraticCurveTo(3 + cs * 2.6, -15, 1 + cs * 2.4, -11.5); c.stroke(); }
        /* la coda, che frusta */
        c.strokeStyle = "#2c2927"; c.lineWidth = 2.2;
        c.beginPath(); c.moveTo(-16, -16); c.quadraticCurveTo(-24, -22 + Math.sin(e.t * 9) * 4, -29, -17 + Math.sin(e.t * 9 + 1) * 3); c.stroke();
        /* la testa: cranio, muso, orecchio tirato indietro */
        c.beginPath();
        c.moveTo(13, -27); c.quadraticCurveTo(18, -31, 22, -27);
        c.lineTo(30, -23); c.quadraticCurveTo(30, -20, 27, -19.5);
        c.lineTo(20, -19); c.quadraticCurveTo(14, -20, 13, -24); c.closePath();
        c.fillStyle = "#4d4944"; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke();
        c.fillStyle = "#2a2725"; c.beginPath(); c.moveTo(15, -28); c.lineTo(10, -33); c.lineTo(18, -29.5); c.fill();
        /* il muso d'osso: il naso, i denti se morde */
        c.fillStyle = "#d8d0c0"; c.beginPath(); c.ellipse(26, -21.5, 4, 2, 0.15, 0, 6.3); c.fill();
        c.fillStyle = INK; c.beginPath(); c.arc(30, -22.5, 1.3, 0, 6.3); c.fill();
        if (e.colpoT > 0.9 || e.aria) {
          c.fillStyle = "#e9e2d2";
          for (var dn = 0; dn < 3; dn++) { c.beginPath(); c.moveTo(21 + dn * 2.5, -19.5); c.lineTo(22 + dn * 2.5, -17); c.lineTo(23 + dn * 2.5, -19.5); c.fill(); }
        }
        /* l'occhio: un punto rosso che brilla */
        c.fillStyle = "rgba(220,30,20,0.35)"; c.beginPath(); c.arc(19, -25, 3, 0, 6.3); c.fill();
        c.fillStyle = "#e02418"; c.fillRect(18.2, -25.8, 2, 1.8);
        break;
      }
      case "gabbiano": {
        /* il gabbiano cieco: gli occhi cuciti, il becco giallo col
           punto rosso, le punte delle ali nere */
        c.translate(X, Y - 7); c.scale(d, 1);
        var ali = Math.sin(e.t * (e.stato === "picchiata" ? 4 : 12));
        if (e.stato === "picchiata") c.rotate(0.5);
        var ala = function (lato) {
          var al2 = ali * 12, sp = lato > 0 ? 1 : -0.85;
          c.beginPath();
          c.moveTo(0, -1);
          c.quadraticCurveTo(sp * 10, -8 - al2, sp * 26, -6 - al2 * 1.3);
          c.quadraticCurveTo(sp * 14, -1, 2 * sp, 3);
          c.closePath();
          c.fillStyle = lato > 0 ? "#d9d3c4" : "#b3ad9e"; c.fill();
          c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
          /* la punta nera */
          c.fillStyle = "#1a1818";
          c.beginPath(); c.moveTo(sp * 19, -5 - al2 * 1.1); c.lineTo(sp * 26, -6 - al2 * 1.3); c.lineTo(sp * 20, -2 - al2 * 0.8); c.fill();
        };
        ala(-1);
        c.beginPath(); c.ellipse(0, 1, 12, 5.5, 0, 0, 6.3);
        c.fillStyle = "#ece6d8"; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
        c.fillStyle = "#9c968a"; c.beginPath(); c.ellipse(-2, -1.5, 8, 2.5, 0, 0, 6.3); c.fill();
        /* la coda a ventaglio */
        c.fillStyle = "#cfc8b8"; c.beginPath(); c.moveTo(-10, 0); c.lineTo(-17, -3); c.lineTo(-17, 4); c.closePath(); c.fill(); c.stroke();
        ala(1);
        /* la testa: l'occhio è una cucitura */
        c.fillStyle = "#f2ecde"; c.beginPath(); c.arc(9, -2, 5, 0, 6.3); c.fill(); c.stroke();
        c.strokeStyle = "#6a1010"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(7, -3); c.lineTo(12, -3); c.stroke();
        for (var cu = 0; cu < 3; cu++) { c.beginPath(); c.moveTo(7.8 + cu * 1.7, -4.4); c.lineTo(8.4 + cu * 1.7, -1.6); c.stroke(); }
        c.fillStyle = "#d4ae5a"; c.beginPath(); c.moveTo(13, -2.5); c.lineTo(20, -0.5); c.lineTo(13, 0.8); c.closePath(); c.fill();
        c.strokeStyle = INK; c.lineWidth = 0.8; c.stroke();
        c.fillStyle = "#b01810"; c.fillRect(17, -0.8, 1.6, 1.4);
        break;
      }
      case "ragno": case "figlio": {
        /* il ragno: otto zampe a due pezzi, l'addome con la clessidra
           rossa, i cheliceri che si muovono, sei occhi */
        var sc = s === "figlio" ? 0.65 : 1;
        c.translate(X, Y); c.scale(d * sc, sc);
        var fz = e.t * (Math.abs(e.vx) / 25 + 2);
        for (var g = 0; g < 4; g++) for (var lato = -1; lato <= 1; lato += 2) {
          var lont = lato < 0;
          var bx = 2 + lato * 2, ang = (g - 1.5) * 0.42;
          var sw2 = Math.sin(fz + g * 1.3 + (lato > 0 ? 1.5 : 0)) * 4.5;
          var px = bx + Math.cos(ang) * 22 * lato + sw2 + (g - 1.5) * 4, py = e.aria ? -5 + g : 0;
          var kx2 = bx + (px - bx) * 0.45, ky2 = -24 - Math.abs(g - 1.5) * 2;
          c.strokeStyle = lont ? "#0a0809" : "#1c1517"; c.lineWidth = lont ? 1.8 : 2.2; c.lineCap = "round"; c.lineJoin = "round";
          c.beginPath(); c.moveTo(bx, -13); c.lineTo(kx2, ky2); c.lineTo(px, py); c.stroke();
          if (!lont) { c.fillStyle = "#5a1414"; c.beginPath(); c.arc(kx2, ky2, 1.2, 0, 6.3); c.fill(); }
        }
        /* l'addome */
        var resp = 1 + Math.sin(e.t * 3) * 0.04;
        var ga = c.createRadialGradient(-9, -17, 2, -7, -14, 13);
        ga.addColorStop(0, "#3a2a2e"); ga.addColorStop(1, "#0e0a0c");
        c.fillStyle = ga; c.beginPath(); c.ellipse(-7, -14, 12 * resp, 10 * resp, -0.15, 0, 6.3); c.fill();
        c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
        c.fillStyle = "#b8181a";
        c.beginPath(); c.moveTo(-10, -20); c.lineTo(-4, -20); c.lineTo(-7, -14.5); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(-10, -9); c.lineTo(-4, -9); c.lineTo(-7, -14); c.closePath(); c.fill();
        c.strokeStyle = "rgba(200,190,170,0.25)"; c.lineWidth = 1;
        c.beginPath(); c.arc(-9, -17, 6, 3.6, 4.6); c.stroke();
        /* il cefalotorace e la testa */
        c.fillStyle = "#1e1618"; c.beginPath(); c.ellipse(6, -12, 7.5, 6, 0.1, 0, 6.3); c.fill(); c.strokeStyle = INK; c.stroke();
        var morso = Math.sin(e.t * 14) * (e.colpoT > 0.6 ? 1.5 : 0.4);
        c.strokeStyle = "#2a1c1e"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(11, -9); c.quadraticCurveTo(14, -6, 12 + morso, -3); c.stroke();
        c.beginPath(); c.moveTo(12, -11); c.quadraticCurveTo(16, -8, 15 - morso, -5); c.stroke();
        c.fillStyle = "#ff3020";
        c.fillRect(9, -16, 2.2, 2.2); c.fillRect(12, -15, 2.2, 2.2);
        c.fillStyle = "#c01c18";
        c.fillRect(8, -13, 1.5, 1.5); c.fillRect(11, -12.5, 1.5, 1.5); c.fillRect(13.5, -12, 1.5, 1.5); c.fillRect(10, -18, 1.4, 1.4);
        break;
      }
      case "frutto": {
        /* il frutto-occhio: pende da un gambo che non è attaccato a
           niente, è venato di rosso, e piange */
        c.translate(X, Y - 14);
        var dond = Math.sin(e.t * 1.6) * 0.15;
        c.rotate(dond);
        c.strokeStyle = "#3e0e0e"; c.lineWidth = 2.4; c.lineCap = "round";
        c.beginPath(); c.moveTo(0, -12); c.quadraticCurveTo(Math.sin(e.t * 2) * 6, -26, Math.sin(e.t) * 4, -42); c.stroke();
        /* due foglie rosse */
        c.fillStyle = "#7a1414";
        c.beginPath(); c.ellipse(-5, -20, 6, 2.4, -0.6, 0, 6.3); c.fill();
        c.beginPath(); c.ellipse(5, -27, 5, 2, 0.7, 0, 6.3); c.fill();
        /* la buccia: il bianco dell'occhio con le vene */
        var lx2 = Math.max(-1, Math.min(1, versoC(e) / 200));
        var gb = c.createRadialGradient(-4, -4, 2, 0, 0, 14);
        gb.addColorStop(0, "#f6f0e2"); gb.addColorStop(0.7, "#ddd2bc"); gb.addColorStop(1, "#b89c88");
        c.fillStyle = gb; c.beginPath(); c.ellipse(0, 0, 13.5, 12.5, 0, 0, 6.3); c.fill();
        c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
        c.strokeStyle = "rgba(170,24,24,0.6)"; c.lineWidth = 0.9;
        for (var v = 0; v < 6; v++) {
          var av = v * 1.05 + 0.4, r0 = 12.5;
          c.beginPath(); c.moveTo(Math.cos(av) * r0, Math.sin(av) * r0 * 0.92);
          c.quadraticCurveTo(Math.cos(av + 0.3) * 9, Math.sin(av + 0.3) * 8, Math.cos(av) * 6.5, Math.sin(av) * 6);
          c.stroke();
        }
        /* l'iride segue il coniglio */
        c.fillStyle = "#4a2a10"; c.beginPath(); c.arc(lx2 * 4, 0.5, 6, 0, 6.3); c.fill();
        c.fillStyle = "#7a4a1a"; c.beginPath(); c.arc(lx2 * 4, 0.5, 4.2, 0, 6.3); c.fill();
        c.fillStyle = "#050404"; c.beginPath(); c.arc(lx2 * 4, 0.5, 2.6 + Math.sin(e.t * 2) * 0.4, 0, 6.3); c.fill();
        c.fillStyle = "rgba(255,255,255,0.85)"; c.fillRect(lx2 * 4 - 3, -3, 2, 2);
        if (e.colpoT > 0.8) { c.fillStyle = "#8a0c10"; c.beginPath(); c.ellipse(lx2 * 2, 13 + (1.3 - e.colpoT) * 8, 2, 3, 0, 0, 6.3); c.fill(); }
        break;
      }
      case "statua": {
        /* la statua senza testa: la toga a pieghe, le crepe, i moncherini
           delle braccia, il collo tagliato che cola */
        c.translate(X, Y); c.scale(d, 1);
        var mv = Math.abs(e.vx) > 10 ? 1 : 0;
        var ps = Math.sin(e.t * 3) * 5 * mv;
        var gm = c.createLinearGradient(-14, 0, 14, 0);
        gm.addColorStop(0, "#9c9484"); gm.addColorStop(0.45, "#d8d0bf"); gm.addColorStop(1, "#a8a090");
        /* le gambe sotto la toga */
        c.fillStyle = "#b8b09f";
        c.fillRect(-8 + ps, -14, 6, 14); c.fillRect(2 - ps, -14, 6, 14);
        c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(-8 + ps, -14, 6, 14); c.strokeRect(2 - ps, -14, 6, 14);
        /* la toga */
        c.beginPath();
        c.moveTo(-11, -50); c.lineTo(11, -50); c.quadraticCurveTo(15, -30, 13, -12);
        c.lineTo(-13, -12); c.quadraticCurveTo(-15, -30, -11, -50); c.closePath();
        c.fillStyle = gm; c.fill(); c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke();
        c.strokeStyle = "rgba(90,82,70,0.55)"; c.lineWidth = 1;
        for (var pg = 0; pg < 4; pg++) { c.beginPath(); c.moveTo(-9 + pg * 5, -46); c.quadraticCurveTo(-6 + pg * 5 + Math.sin(pg) * 2, -30, -9 + pg * 5.5, -13); c.stroke(); }
        c.beginPath(); c.moveTo(-11, -48); c.quadraticCurveTo(2, -40, 11, -28); c.stroke();
        /* le spalle e i moncherini */
        c.fillStyle = "#c8c0af";
        c.beginPath(); c.ellipse(-13, -46, 5, 4, 0, 0, 6.3); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(13, -46, 5, 4, 0, 0, 6.3); c.fill(); c.stroke();
        c.fillStyle = "#b5ad9c"; c.fillRect(-19, -46, 6, 16); c.fillRect(13, -46, 6, 12);
        c.strokeRect(-19, -46, 6, 16); c.strokeRect(13, -46, 6, 12);
        c.fillStyle = "#8a7e6c"; c.fillRect(-19, -31, 6, 2); c.fillRect(13, -35, 6, 2);
        /* il collo tagliato */
        c.fillStyle = "#c8c0af"; c.fillRect(-4, -55, 8, 6); c.strokeRect(-4, -55, 8, 6);
        c.fillStyle = "#8c1c14"; c.beginPath(); c.ellipse(0, -55, 4, 1.6, 0, 0, 6.3); c.fill();
        c.fillStyle = "rgba(150,20,20,0.75)"; c.fillRect(-1, -54, 2, 18); c.fillRect(2, -50, 1.4, 7);
        /* la crepa */
        c.strokeStyle = "rgba(40,36,30,0.8)"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(-9, -44); c.lineTo(-2, -36); c.lineTo(-5, -28); c.lineTo(1, -20); c.stroke();
        break;
      }
      case "testa": {
        /* la testa di marmo: rotola. Ha la faccia, e gli occhi chiusi */
        c.translate(X, Y - 14);
        c.rotate(e.rot || 0);
        var gt = c.createRadialGradient(-5, -5, 2, 0, 0, 15);
        gt.addColorStop(0, "#efe8d8"); gt.addColorStop(1, "#a29a8a");
        c.fillStyle = gt; c.beginPath(); c.arc(0, 0, 14, 0, 6.3); c.fill();
        c.strokeStyle = INK; c.lineWidth = 1.3; c.stroke();
        /* i capelli a riccioli, sul retro */
        c.fillStyle = "#b8b09f";
        for (var ri = 0; ri < 6; ri++) { var ar = 3.5 + ri * 0.42; c.beginPath(); c.arc(Math.cos(ar) * 11, Math.sin(ar) * 11, 3.6, 0, 6.3); c.fill(); c.stroke(); }
        /* gli occhi chiusi, il naso, la bocca */
        c.strokeStyle = "#5a5246"; c.lineWidth = 1.2;
        c.beginPath(); c.arc(-4.5, -2, 2.6, 0.2, 2.9); c.stroke();
        c.beginPath(); c.arc(4.5, -2, 2.6, 0.2, 2.9); c.stroke();
        c.beginPath(); c.moveTo(0, -1); c.lineTo(-1.5, 4); c.lineTo(1, 4.5); c.stroke();
        c.beginPath(); c.moveTo(-3.5, 8); c.quadraticCurveTo(0, 9.5, 3.5, 8); c.stroke();
        /* la crepa, e il rosso che esce */
        c.strokeStyle = "rgba(40,36,30,0.9)"; c.lineWidth = 1;
        c.beginPath(); c.moveTo(6, -12); c.lineTo(3, -6); c.lineTo(6, -2); c.stroke();
        c.fillStyle = "rgba(150,20,20,0.8)"; c.fillRect(-5, 0, 1.4, 3); c.fillRect(3.8, 0, 1.4, 4);
        break;
      }
      case "ombra": {
        c.globalAlpha = (e.alfa || 0) * (0.75 + Math.random() * 0.25);
        c.translate(X, Y);
        c.fillStyle = "#050405";
        c.beginPath();
        c.moveTo(-10, 0);
        for (var k = 0; k <= 10; k++) {
          var yy = -k * 5.4, ww = 9 + Math.sin(k * 1.3 + e.t * 6) * 2 - (k > 8 ? (k - 8) * 2 : 0);
          c.lineTo(-ww, yy);
        }
        c.arc(0, -56, 8, Math.PI, 0);
        for (k = 10; k >= 0; k--) { var yy2 = -k * 5.4, ww2 = 9 + Math.cos(k * 1.1 + e.t * 5) * 2 - (k > 8 ? (k - 8) * 2 : 0); c.lineTo(ww2, yy2); }
        c.fill();
        /* il fumo ai piedi */
        for (var fm = 0; fm < 5; fm++) {
          var fa2 = (e.t * 0.8 + fm * 0.2) % 1;
          c.fillStyle = "rgba(5,4,5," + (0.5 * (1 - fa2)) + ")";
          c.beginPath(); c.arc((fm - 2) * 5 + Math.sin(e.t + fm) * 3, -fa2 * 14, 4 + fa2 * 5, 0, 6.3); c.fill();
        }
        /* le braccia lunghe, quando c'è */
        if (e.stato === "c'è") {
          c.strokeStyle = "#050405"; c.lineWidth = 3; c.lineCap = "round";
          var tira = Math.min(1, e.tStato * 1.5);
          c.beginPath(); c.moveTo(d * 6, -40); c.quadraticCurveTo(d * (14 + tira * 10), -36, d * (18 + tira * 16), -30 + Math.sin(e.t * 8) * 3); c.stroke();
        }
        c.fillStyle = "#efe6d0"; c.fillRect(-4 + d * 2, -57, 2.5, 1.5); c.fillRect(1 + d * 2, -57, 2.5, 1.5);
        c.fillStyle = "rgba(200,30,30,0.6)"; c.fillRect(-1 + d * 2, -52, 2, 4);
        break;
      }
      case "poliziotto": case "morto": case "sagoma": case "armaiolo": {
        /* le sagome lunghe delle terre: il cappotto nero con le spalle,
           il bavero, i bottoni, le braccia che vanno col passo; la testa
           è una lampada (o un berretto), e la valigia */
        c.translate(X, Y); c.scale(d, 1);
        var cam = s === "sagoma" ? (e.passo || 0) : e.t;
        var mov = Math.abs(e.vx) > 8 ? 1 : 0;
        var p1 = Math.sin(cam * 7) * 5 * mov;
        /* le gambe e le scarpe */
        c.strokeStyle = INK; c.lineWidth = 4; c.lineCap = "round";
        c.beginPath(); c.moveTo(-3, -16); c.lineTo(-4 + p1, -1); c.moveTo(3, -16); c.lineTo(4 - p1, -1); c.stroke();
        c.fillStyle = INK; c.fillRect(-7 + p1, -2, 6, 2.5); c.fillRect(2 - p1, -2, 6, 2.5);
        var cap = s === "poliziotto" ? "#1a1c26" : s === "armaiolo" ? "#2a1414" : "#141114";
        var capL = s === "poliziotto" ? "#262a38" : s === "armaiolo" ? "#3a1c1c" : "#221d22";
        /* il braccio dietro */
        c.strokeStyle = "#0a090a"; c.lineWidth = 4;
        c.beginPath(); c.moveTo(-5, -40); c.lineTo(-7 - p1 * 0.8, -22); c.stroke();
        /* il cappotto: spalle, falde, spacco */
        c.beginPath();
        c.moveTo(-8, -45); c.quadraticCurveTo(0, -48, 8, -45);
        c.lineTo(10, -40); c.lineTo(11, -13);
        c.lineTo(1, -13); c.lineTo(0, -18); c.lineTo(-1, -13);
        c.lineTo(-11, -13); c.lineTo(-10, -40); c.closePath();
        var gco = c.createLinearGradient(-10, 0, 10, 0);
        gco.addColorStop(0, cap); gco.addColorStop(0.6, capL); gco.addColorStop(1, cap);
        c.fillStyle = gco; c.fill();
        c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
        /* il bavero e la cravatta rossa */
        c.fillStyle = "#0a080a";
        c.beginPath(); c.moveTo(-6, -45); c.lineTo(0, -37); c.lineTo(-3, -45); c.fill();
        c.beginPath(); c.moveTo(6, -45); c.lineTo(0, -37); c.lineTo(3, -45); c.fill();
        c.fillStyle = "#8a1010"; c.beginPath(); c.moveTo(-1, -44); c.lineTo(1, -44); c.lineTo(1.6, -30); c.lineTo(0, -28); c.lineTo(-1.6, -30); c.closePath(); c.fill();
        c.fillStyle = "rgba(200,180,140,0.5)";
        for (var bt = 0; bt < 3; bt++) c.fillRect(3.5, -34 + bt * 6, 1.6, 1.6);
        if (s === "poliziotto") {
          /* il berretto con la visiera, la faccia di latte, la pistola-biberon */
          c.fillStyle = "#d8d0c0"; c.beginPath(); c.ellipse(0, -51, 5.5, 6.5, 0, 0, 6.3); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
          c.fillStyle = "#141012"; c.fillRect(1, -53, 2.5, 1.5); c.fillRect(-3, -53, 2.5, 1.5);
          c.fillStyle = "#1a1c26"; c.fillRect(-7, -60, 14, 6); c.fillRect(-1, -55.5, 10, 2.5);
          c.strokeRect(-7, -60, 14, 6);
          c.fillStyle = "#c9a560"; c.fillRect(-1, -58.5, 3, 2.4);
          /* il braccio avanti, che punta */
          c.strokeStyle = cap; c.lineWidth = 4;
          c.beginPath(); c.moveTo(5, -40); c.lineTo(13, -33); c.stroke();
          c.fillStyle = "#efe9da"; c.fillRect(12, -36, 14, 6); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(12, -36, 14, 6);
          c.fillStyle = "#e8c8a8"; c.fillRect(26, -35, 3, 4);
          c.fillStyle = "#b01c18"; c.fillRect(17, -38, 3, 2);
        } else if (s === "armaiolo") {
          /* il grembiule di cuoio, le armi appese alla cintura */
          c.fillStyle = "#4a3a2a"; c.fillRect(-7, -38, 14, 24); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(-7, -38, 14, 24);
          c.fillStyle = "#2a2018"; c.fillRect(-9, -27, 18, 2.5);
          c.strokeStyle = "#9a9488"; c.lineWidth = 1.5;
          c.beginPath(); c.moveTo(-6, -25); c.lineTo(-9, -16); c.moveTo(5, -25); c.lineTo(8, -18); c.stroke();
          c.fillStyle = "#d8d0c0"; c.beginPath(); c.arc(0, -51, 7, 0, 6.3); c.fill(); c.strokeStyle = INK; c.lineWidth = 1; c.stroke();
          c.fillStyle = "#141012"; c.fillRect(-4, -53, 3, 2); c.fillRect(1, -53, 3, 2);
          c.strokeStyle = "#6a5a4a"; c.beginPath(); c.moveTo(-3, -47); c.lineTo(3, -47); c.stroke();
          /* il braccio avanti */
          c.strokeStyle = cap; c.lineWidth = 4;
          c.beginPath(); c.moveTo(5, -40); c.lineTo(9, -26); c.stroke();
          var neon = 0.6 + Math.sin(t * 7) * 0.2 + (Math.random() < 0.04 ? -0.5 : 0);
          c.strokeStyle = "rgba(255,40,40," + neon + ")"; c.lineWidth = 2;
          c.beginPath(); c.moveTo(-14, -70); c.lineTo(14, -70); c.stroke();
        } else {
          /* il braccio avanti, che dondola */
          c.strokeStyle = capL; c.lineWidth = 4;
          c.beginPath(); c.moveTo(5, -40); c.lineTo(7 + p1 * 0.8, -22); c.stroke();
          /* la lampada al posto della testa: il portalampada, il vetro, il filamento */
          c.fillStyle = "#2a2622"; c.fillRect(-2.5, -50, 5, 6); c.strokeStyle = INK; c.lineWidth = 1; c.strokeRect(-2.5, -50, 5, 6);
          c.strokeStyle = "#4a4238"; c.beginPath(); c.moveTo(-2.5, -48); c.lineTo(2.5, -48); c.moveTo(-2.5, -46); c.lineTo(2.5, -46); c.stroke();
          var acc = s === "morto" ? 0.9 : 0.7;
          var gl = c.createRadialGradient(0, -56, 1, 0, -56, 18);
          gl.addColorStop(0, "rgba(255,246,216," + acc + ")"); gl.addColorStop(0.35, "rgba(255,210,140," + (acc * 0.6) + ")"); gl.addColorStop(1, "rgba(255,190,110,0)");
          c.fillStyle = gl; c.beginPath(); c.arc(0, -56, 18, 0, 6.3); c.fill();
          c.fillStyle = "#f4ecd4"; c.beginPath(); c.ellipse(0, -57, 5.5, 7, 0, 0, 6.3); c.fill();
          c.strokeStyle = "rgba(60,50,40,0.6)"; c.lineWidth = 0.8; c.stroke();
          c.strokeStyle = "rgba(200,120,40,0.8)"; c.beginPath(); c.moveTo(-2, -53); c.lineTo(-1, -59); c.lineTo(1, -55); c.lineTo(2, -59); c.lineTo(2, -53); c.stroke();
          if (s === "morto") {
            c.fillStyle = "#8a0c10"; c.fillRect(-3.5, -59, 2.4, 2.4); c.fillRect(1.2, -59, 2.4, 2.4);
            c.fillStyle = "rgba(138,12,16,0.8)"; c.fillRect(-0.5, -50, 1, 9);
            /* le mani avanti, come chi cerca al buio */
            c.strokeStyle = capL; c.lineWidth = 3.5; c.beginPath(); c.moveTo(4, -40); c.lineTo(15, -38); c.stroke();
            c.fillStyle = "#c8beac"; c.beginPath(); c.arc(16, -38, 2.2, 0, 6.3); c.fill();
          }
          if (e.valigia || s === "morto") {
            var vy0 = -22 + (s === "morto" ? 0 : Math.abs(p1) * 0.2);
            c.fillStyle = "#3d2a1a"; c.fillRect(-15, vy0, 11, 8);
            c.strokeStyle = "#1a120c"; c.lineWidth = 1.2; c.strokeRect(-15, vy0, 11, 8);
            c.fillStyle = "#c9a560"; c.fillRect(-11, vy0 + 1, 2, 1.5);
            c.beginPath(); c.moveTo(-12, vy0); c.lineTo(-12, vy0 - 3); c.lineTo(-7, vy0 - 3); c.lineTo(-7, vy0); c.stroke();
          }
        }
        break;
      }
      case "balia": {
        /* la balia di lamiera: una cisterna con le gambe, i rivetti, la
           croce rossa, la testa a biberon che gocciola */
        c.translate(X, Y); c.scale(d, 1);
        var pb = Math.sin(e.t * 3) * 4 * (Math.abs(e.vx) > 5 ? 1 : 0);
        c.fillStyle = "#3a3f40"; c.fillRect(-14 + pb, -18, 9, 18); c.fillRect(5 - pb, -18, 9, 18);
        c.strokeStyle = INK; c.lineWidth = 1.2; c.strokeRect(-14 + pb, -18, 9, 18); c.strokeRect(5 - pb, -18, 9, 18);
        c.fillStyle = "#222627"; c.fillRect(-16 + pb, -3, 12, 3); c.fillRect(4 - pb, -3, 12, 3);
        var gbal = c.createLinearGradient(-22, 0, 22, 0);
        gbal.addColorStop(0, "#6b6556"); gbal.addColorStop(0.45, "#a49c88"); gbal.addColorStop(1, "#6b6556");
        c.fillStyle = gbal; c.beginPath(); c.moveTo(-22, -16); c.lineTo(-18, -58); c.lineTo(18, -58); c.lineTo(22, -16); c.closePath(); c.fill();
        c.strokeStyle = INK; c.lineWidth = 1.4; c.stroke();
        c.fillStyle = "#d8d1bf"; c.fillRect(-12, -50, 24, 30); c.strokeRect(-12, -50, 24, 30);
        c.fillStyle = "#b01c18"; c.fillRect(-2, -44, 4, 14); c.fillRect(-7, -39, 14, 4);
        c.fillStyle = "#3a3630";
        for (var rv = 0; rv < 5; rv++) { c.beginPath(); c.arc(-17 + rv * 8.5, -55, 1.2, 0, 6.3); c.fill(); c.beginPath(); c.arc(-19 + rv * 9.5, -19, 1.2, 0, 6.3); c.fill(); }
        /* le braccia: due tubi, e il beccuccio che spruzza */
        c.fillStyle = "#4a4f50"; c.fillRect(-28, -54, 8, 26); c.fillRect(20, -54, 8, 26);
        c.strokeRect(-28, -54, 8, 26); c.strokeRect(20, -54, 8, 26);
        c.fillStyle = "#2a2e2f"; c.fillRect(22, -29, 4, 6);
        /* la testa è un biberon */
        c.fillStyle = "#efe9da"; c.fillRect(-8, -74, 16, 16); c.strokeRect(-8, -74, 16, 16);
        c.fillStyle = "rgba(240,236,220,0.6)"; c.fillRect(-6, -66, 12, 7);
        c.strokeStyle = "rgba(60,50,40,0.5)"; c.lineWidth = 0.8;
        for (var tk = 0; tk < 3; tk++) { c.beginPath(); c.moveTo(4, -71 + tk * 4); c.lineTo(8, -71 + tk * 4); c.stroke(); }
        c.fillStyle = "#c9a560"; c.fillRect(-9, -77, 18, 4);
        c.fillStyle = "#e8c8a8"; c.beginPath(); c.ellipse(0, -81, 4, 5, 0, 0, 6.3); c.fill();
        c.fillStyle = "#141012"; c.fillRect(-5, -70, 3, 3); c.fillRect(2, -70, 3, 3);
        var gocc = (e.t * 0.7) % 1;
        c.fillStyle = "rgba(240,236,220,0.9)"; c.beginPath(); c.arc(0, -85 + gocc * 0 - 2, 1.2, 0, 6.3); c.fill();
        c.beginPath(); c.arc(-3, -58 + gocc * 10, 1.4, 0, 6.3); c.fill();
        break;
      }
      case "verme": {
        /* il verme di carne: anelli con le pieghe, e la bocca tonda coi
           denti in cerchio, che gira */
        var coda = e.coda || [{ x: e.x, y: e.y }];
        for (var q = coda.length - 1; q >= 0; q -= 2) {
          var cx = u.dxPx(e.x, coda[q].x) + X, cy = coda[q].y - e.y + Y;
          var rr = 13 * (1 - q / coda.length * 0.6);
          var gv = c.createRadialGradient(cx - rr * 0.3, cy - rr * 0.3, 1, cx, cy, rr);
          gv.addColorStop(0, q % 4 === 0 ? "#a43a40" : "#8a2a30"); gv.addColorStop(1, "#4a1016");
          c.fillStyle = gv;
          c.beginPath(); c.arc(cx, cy, rr, 0, 6.3); c.fill();
          c.strokeStyle = "rgba(20,4,6,0.8)"; c.lineWidth = 1.5; c.stroke();
          c.strokeStyle = "rgba(220,120,120,0.25)"; c.lineWidth = 1;
          c.beginPath(); c.arc(cx, cy, rr * 0.6, 3.6, 5.2); c.stroke();
        }
        c.fillStyle = "#2a0608"; c.beginPath(); c.arc(X + d * 6, Y, 7, 0, 6.3); c.fill();
        c.fillStyle = "#6a0a10"; c.beginPath(); c.arc(X + d * 6, Y, 4, 0, 6.3); c.fill();
        c.fillStyle = "#e8e0cc";
        for (var dn2 = 0; dn2 < 8; dn2++) {
          var a = dn2 / 8 * 6.28 + e.t * 2, rx = X + d * 6 + Math.cos(a) * 5.5, ry = Y + Math.sin(a) * 5.5;
          c.beginPath(); c.moveTo(rx, ry); c.lineTo(X + d * 6 + Math.cos(a) * 3, Y + Math.sin(a) * 3); c.lineTo(rx + Math.cos(a + 1.6) * 1.5, ry + Math.sin(a + 1.6) * 1.5); c.fill();
        }
        break;
      }
      case "falena": {
        /* la falena: ali con gli occhi disegnati sopra, le antenne a
           piuma, il corpo peloso */
        c.translate(X, Y - 5);
        var fa = Math.abs(Math.sin(e.t * 22));
        for (var lw = -1; lw <= 1; lw += 2) {
          c.save(); c.scale(lw, 1);
          c.fillStyle = "rgba(196,184,160,0.92)";
          c.beginPath(); c.ellipse(7, -3, 9, 6 * fa + 1, 0.4, 0, 6.3); c.fill();
          c.strokeStyle = "rgba(40,32,24,0.7)"; c.lineWidth = 0.8; c.stroke();
          c.fillStyle = "rgba(170,156,130,0.9)";
          c.beginPath(); c.ellipse(5, 3, 5, 3.5 * fa + 0.8, -0.3, 0, 6.3); c.fill();
          if (fa > 0.3) {
            c.fillStyle = "#3a2a1a"; c.beginPath(); c.arc(8, -3, 2.2 * fa, 0, 6.3); c.fill();
            c.fillStyle = "#d8c8a0"; c.beginPath(); c.arc(8, -3, 0.9 * fa, 0, 6.3); c.fill();
          }
          c.restore();
        }
        c.fillStyle = "#5a5246"; c.beginPath(); c.ellipse(0, 0, 3, 6.5, 0, 0, 6.3); c.fill();
        c.strokeStyle = "rgba(30,24,20,0.8)"; c.lineWidth = 0.8;
        for (var an = 0; an < 3; an++) { c.beginPath(); c.moveTo(-3, -2 + an * 2.5); c.lineTo(3, -2 + an * 2.5); c.stroke(); }
        c.strokeStyle = "#3a3228"; c.lineWidth = 0.9;
        c.beginPath(); c.moveTo(-1, -6); c.quadraticCurveTo(-4, -11, -6, -12); c.moveTo(1, -6); c.quadraticCurveTo(4, -11, 6, -12); c.stroke();
        c.fillStyle = "#1a1612"; c.fillRect(-2.2, -6, 1.5, 1.5); c.fillRect(0.8, -6, 1.5, 1.5);
        break;
      }
      case "anguilla": {
        /* l'anguilla cieca: lunga, il dorso nero e la pancia di cenere,
           la pinna a cresta, l'occhio bianco e vuoto */
        var coA = e.coda || [{ x: e.x, y: e.y }];
        c.lineCap = "round"; c.lineJoin = "round";
        var punti = [];
        for (var qa = 0; qa < coA.length; qa += 2) punti.push({ x: u.dxPx(e.x, coA[qa].x) + X, y: coA[qa].y - e.y + Y - 5 });
        for (var pa = punti.length - 1; pa > 0; pa--) {
          var k2 = pa / punti.length, sp2 = 7 * (1 - k2 * 0.75);
          c.strokeStyle = INK; c.lineWidth = sp2 + 2;
          c.beginPath(); c.moveTo(punti[pa].x, punti[pa].y); c.lineTo(punti[pa - 1].x, punti[pa - 1].y); c.stroke();
          c.strokeStyle = "#242a2c"; c.lineWidth = sp2;
          c.beginPath(); c.moveTo(punti[pa].x, punti[pa].y); c.lineTo(punti[pa - 1].x, punti[pa - 1].y); c.stroke();
          c.strokeStyle = "rgba(150,150,140,0.55)"; c.lineWidth = sp2 * 0.35;
          c.beginPath(); c.moveTo(punti[pa].x, punti[pa].y + sp2 * 0.25); c.lineTo(punti[pa - 1].x, punti[pa - 1].y + sp2 * 0.25); c.stroke();
          if (pa % 2 === 0) { c.fillStyle = "rgba(40,48,50,0.9)"; c.beginPath(); c.moveTo(punti[pa].x, punti[pa].y - sp2 * 0.4); c.lineTo(punti[pa].x - 2, punti[pa].y - sp2 * 0.4 - 4); c.lineTo(punti[pa].x + 2, punti[pa].y - sp2 * 0.4); c.fill(); }
        }
        c.translate(X, Y - 5);
        c.rotate(Math.atan2(e.vy, Math.abs(e.vx) + 1) * 0.6 * (e.vx >= 0 ? 1 : -1));
        c.scale(d, 1);
        c.fillStyle = "#2a3032"; c.beginPath(); c.ellipse(2, 0, 9, 5, 0, 0, 6.3); c.fill();
        c.strokeStyle = INK; c.lineWidth = 1.2; c.stroke();
        var bocca = e.vita < e.vitaMax || (e.colpoT > 0) ? 2 : 0.6 + Math.abs(Math.sin(e.t * 4));
        c.fillStyle = "#3a0a0c"; c.beginPath(); c.moveTo(11, 0); c.lineTo(5, -bocca * 0.5); c.lineTo(5, bocca); c.closePath(); c.fill();
        c.fillStyle = "#e6e0d0"; c.beginPath(); c.arc(5, -2, 2.4, 0, 6.3); c.fill();
        c.fillStyle = "rgba(160,170,170,0.6)"; c.beginPath(); c.arc(5.4, -2, 1.1, 0, 6.3); c.fill();
        break;
      }
      case "medusa": {
        /* la medusa di latte: una campana bianca che respira, l'orlo a
           frange, i filamenti lunghi che pungono */
        c.translate(X, Y - 10);
        var pul = 1 + Math.sin((e.batte || 0) * 5.5) * 0.12;
        var al3 = c.createRadialGradient(0, -4, 2, 0, -4, 30);
        al3.addColorStop(0, "rgba(240,232,210,0.25)"); al3.addColorStop(1, "rgba(240,232,210,0)");
        c.fillStyle = al3; c.beginPath(); c.arc(0, -4, 30, 0, 6.3); c.fill();
        /* i filamenti */
        c.strokeStyle = "rgba(230,220,200,0.55)"; c.lineWidth = 1.1;
        for (var fl2 = 0; fl2 < 6; fl2++) {
          var fx0 = -9 + fl2 * 3.6;
          c.beginPath(); c.moveTo(fx0, 2);
          for (var sg = 1; sg <= 5; sg++) c.lineTo(fx0 + Math.sin(e.t * 3 + fl2 + sg * 0.9) * 3 * sg * 0.5, 2 + sg * 5);
          c.stroke();
        }
        c.strokeStyle = "rgba(200,60,60,0.5)"; c.lineWidth = 2;
        c.beginPath(); c.moveTo(-2, 2); c.quadraticCurveTo(Math.sin(e.t * 2) * 4, 12, -1, 20); c.stroke();
        /* la campana */
        c.beginPath();
        c.moveTo(-13 * pul, 2);
        c.quadraticCurveTo(-14 * pul, -16 / pul, 0, -17 / pul);
        c.quadraticCurveTo(14 * pul, -16 / pul, 13 * pul, 2);
        for (var fr = 0; fr <= 8; fr++) c.lineTo(13 * pul - fr * 26 * pul / 8, 2 + (fr % 2 ? 3 : 0));
        c.closePath();
        var gm2 = c.createLinearGradient(0, -17, 0, 4);
        gm2.addColorStop(0, "rgba(246,240,226,0.95)"); gm2.addColorStop(1, "rgba(206,196,176,0.7)");
        c.fillStyle = gm2; c.fill();
        c.strokeStyle = "rgba(40,34,28,0.7)"; c.lineWidth = 1; c.stroke();
        /* dentro, il cuore rosso che si vede in trasparenza */
        c.fillStyle = "rgba(180,30,30,0.55)"; c.beginPath(); c.ellipse(0, -6, 4, 3, 0, 0, 6.3); c.fill();
        c.strokeStyle = "rgba(180,30,30,0.35)"; c.lineWidth = 0.8;
        for (var rg = 0; rg < 4; rg++) { c.beginPath(); c.moveTo(0, -6); c.lineTo(-10 + rg * 6.6, 0); c.stroke(); }
        break;
      }
      case "ragnosole": disegnaRagnoSole(c, e, X, Y, t); break;
    }
    c.restore();
    /* la barra della vita, solo se è stato colpito */
    if (!e.s.amico && !e.s.boss && e.vita < e.vitaMax) {
      var bw = 30;
      c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(X - bw / 2, Y - e.h - 12, bw, 3);
      c.fillStyle = "#c0181c"; c.fillRect(X - bw / 2, Y - e.h - 12, bw * Math.max(0, e.vita / e.vitaMax), 3);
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
      case "lacrima": c.fillStyle = "#8a0c10"; c.beginPath(); c.ellipse(X, Y, 3, 5, 0, 0, 6.3); c.fill(); break;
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
