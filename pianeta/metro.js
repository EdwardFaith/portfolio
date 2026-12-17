/* ============================================================
   IL PIANETA — LA METRO (metro.js)
   La stazione sotto la spiaggia non è più una pagina a parte: è un
   posto del pianeta, fatto dei suoi blocchi (terra.js, stazione()).
   Qui c'è quello che i blocchi non sanno fare da soli:

     · il treno: esce dalla galleria di sinistra col faro acceso,
       frena, si ferma dietro la banchina con la porta buona a metà
       sala, apre, aspetta, richiude e se ne va da destra. Poi torna.
     · la fossa dei binari: il buio dietro la banchina, coi pannelli,
       i cavi appesi e le bocche delle gallerie che si mangiano il treno
     · le sagome nere sedute sulle panche, che respirano e non salgono
     · gli orologi a segmenti, ognuno su un'ora diversa, che glitchano
     · le luci: le finestre del vagone illuminano davvero la sala
       (W.LUCE.dinamiche), e sopra il buio si sommano gli aloni

   Il treno sta in un piano suo, fra il muro di fondo e i blocchi
   davanti: per questo si disegna prima dei blocchi (disegnaDietro), e
   la banchina, i gradini e le colonne gli passano davanti. Chi sale
   (E alla porta aperta) non guida niente: le porte si chiudono, il
   treno parte, e si sceglie dove scendere: una delle fermate già
   viste (una per regione), oppure il museo.

   Le idee prese a prestito sono solo tecniche (come si fa sentire la
   profondità in un mondo a blocchi): un piano dietro, uno in mezzo e
   uno davanti; le luci che vengono dalle cose; i pezzi che si
   incastrano. Il disegno è quello delle terre.
   ============================================================ */
(function (root) {
  "use strict";

  var P = root.PIANETA;
  var u = P.u, TS = P.TS, W = P.W;
  var MT = P.MT = {};

  /* ---- le misure del treno (pixel di mondo) ---- */
  var CARRI = 3;
  var CARRO = 20 * TS;           /* un vagone: venti blocchi */
  var STACCO = 14;               /* il soffietto fra un vagone e l'altro */
  var LUNGO = CARRI * CARRO + (CARRI - 1) * STACCO;
  var ALTO = 104;                /* dalla banchina al tetto */
  var PORTE = [0.24, 0.76];      /* dove stanno le porte, in frazioni del vagone */
  var PORTA = 34;                /* quanto è larga una porta */
  /* la porta buona: la prima del vagone di mezzo */
  var BUONA = CARRO + STACCO + CARRO * PORTE[0];

  var tr = { stato: "vuoto", x: -99999, v: 0, porte: 0, t: 0, attesa: 3, sceso: false, frena: false, clack: 0 };
  MT.dentro = false;
  var dentroT = 0, partito = false;

  /* LA LINEA: diciassette fermate (W.fermate, una per regione) e un
     treno solo, che arriva sempre alla fermata dove sei. Chi sale
     sceglie dove scendere fra le fermate che ha già visto (gioco.js,
     «la linea»); oppure torna al museo, come prima */
  var qui = null;
  function geo() { return qui || (W.luoghi && W.luoghi.metro); }
  MT.fermata = function () { return geo(); };
  function scegliFermata() {
    var c = C();
    if (!c || !W.fermataVicina || MT.dentro) return;
    /* un pianeta nuovo ha fermate nuove */
    if (qui && W.fermate.indexOf(qui) < 0) { qui = null; tr.stato = "vuoto"; tr.x = -99999; }
    var v = W.fermataVicina(Math.floor(c.x / TS));
    if (v.f === qui) return;
    /* si cambia fermata solo quando il treno non c'è, o se si è
       andati lontano da quella di prima */
    var lontano = !qui || Math.abs(u.dxT(Math.floor(c.x / TS), (qui.hx0 + qui.hx1) >> 1)) > 220;
    if (tr.stato === "vuoto" || lontano) {
      qui = v.f;
      tr.stato = "vuoto"; tr.x = -99999; tr.v = 0; tr.porte = 0;
      tr.attesa = Math.min(tr.attesa, 3 + Math.random() * 4);
    }
  }
  function fermata() { var g = geo(); return g.porta * TS + TS / 2 - BUONA; }
  function suolo() { return (geo().by + 1) * TS; }
  function C() { return P.C; }

  /* il suono si sente quanto si è vicini al treno */
  function suona(nome, piu) {
    var c = C(); if (!c) return;
    var d = Math.abs(u.dxPx(c.x, tr.x + LUNGO / 2));
    var v = u.fra(1 - (d - LUNGO / 2) / 2200, 0, 1) * (piu || 1);
    if (v > 0.04) P.snd(nome, v);
  }

  /* dov'è il centro di ogni porta (pixel di mondo) */
  function centriPorte() {
    var out = [];
    for (var k = 0; k < CARRI; k++) for (var d = 0; d < PORTE.length; d++)
      out.push(tr.x + k * (CARRO + STACCO) + CARRO * PORTE[d]);
    return out;
  }

  /* ============================================================
     IL PASSO — arriva, frena, apre, aspetta, chiude, parte
     ============================================================ */
  MT.passo = function (dt) {
    scegliFermata();
    var g = geo(); if (!g) return;
    var F = fermata();
    tr.t += dt;
    if (tr.stato === "vuoto") {
      tr.attesa -= dt;
      if (tr.attesa <= 0) {
        tr.stato = "arriva"; tr.x = F - 2600; tr.v = 1300; tr.frena = false;
        suona("treno");
      }
    } else if (tr.stato === "arriva") {
      var manca = F - tr.x;
      var v = u.fra(manca * 1.45, 80, 1300);
      if (manca < 560 && !tr.frena) { tr.frena = true; suona("freno"); }
      if (tr.x + v * dt >= F) {
        tr.x = F; tr.v = 0; tr.stato = "fermo"; tr.t = 0;
        suona("porte");
      } else { tr.v = v; tr.x += v * dt; }
    } else if (tr.stato === "fermo") {
      tr.porte = Math.min(1, tr.porte + dt * 1.1);
      /* venti secondi in banchina; chi è appena sceso ne ha solo tre */
      if (tr.t > (tr.sceso ? 3.2 : 20)) { tr.stato = "chiude"; tr.t = 0; tr.sceso = false; suona("porte"); }
    } else if (tr.stato === "chiude") {
      tr.porte = Math.max(0, tr.porte - dt * 0.95);
      if (tr.porte <= 0 && tr.t > 1.2) { tr.stato = "parte"; tr.t = 0; tr.v = 0; suona("treno"); }
    } else if (tr.stato === "parte") {
      tr.v = Math.min(1500, tr.v + 520 * dt);
      tr.x += tr.v * dt;
      if (tr.x > F + 2900) { tr.stato = "vuoto"; tr.attesa = 8 + Math.random() * 6; }
    }

    /* le ruote sui giunti: un colpo ogni tanto, più fitto quanto più va */
    if (tr.v > 60) {
      tr.clack -= dt;
      if (tr.clack <= 0) { tr.clack = u.fra(180 / tr.v, 0.09, 0.6); suona("rotaia", 0.8); }
    }

    if (MT.dentro) {
      dentroT += dt;
      var c = C(); if (c) c.inv = 1;
      /* le porte si sono chiuse: si sceglie dove scendere */
      if (dentroT > 3.4 && !partito) { partito = true; if (P.G && P.G.apriLinea) P.G.apriLinea(); else if (P.G && P.G.viaggio) P.G.viaggio(); }
    }
    luci();
  };

  /* la porta aperta davanti al coniglio, se c'è */
  MT.portaVicina = function () {
    var c = C();
    if (!c || MT.dentro || tr.stato !== "fermo" || tr.porte < 0.85 || !geo()) return null;
    if (Math.abs(c.y - suolo()) > 12) return null;
    var cp = centriPorte();
    for (var i = 0; i < cp.length; i++) {
      if (Math.abs(u.dxPx(c.x, cp[i])) < PORTA * 0.6) return { x: cp[i], y: suolo() - ALTO };
    }
    return null;
  };

  /* E alla porta: si sale, e da lì non si guida niente */
  MT.sali = function () {
    var p = MT.portaVicina();
    if (!p) return false;
    var c = C();
    c.x = p.x; c.vx = 0;
    MT.dentro = true; dentroT = 0; partito = false;
    tr.stato = "chiude"; tr.t = 0; tr.sceso = false;
    P.snd("passo");
    suona("porte");
    return true;
  };

  /* chi arriva col treno dal museo: il vagone è già in banchina con le
     porte aperte, si scende dalla porta buona, e lui riparte subito */
  MT.arrivo = function (r) {
    if (r != null && W.fermate && W.fermate[r]) qui = W.fermate[r];
    var g = geo(); if (!g) return;
    MT.dentro = false; partito = false;
    tr.stato = "fermo"; tr.x = fermata(); tr.v = 0; tr.porte = 1; tr.t = 0; tr.sceso = true;
    var c = C();
    if (c) { c.posa(Math.floor((tr.x + BUONA) / TS), g.by); c.dir = 1; }
  };
  /* in viaggio: chi ha scelto «resto qui» scende alla stessa fermata */
  MT.inViaggio = function () { return MT.dentro && partito; };

  /* ============================================================
     LE LUCI — il vagone illumina la sala davvero
     ============================================================ */
  var CALDA = [1, 0.84, 0.55];
  function luci() {
    if (tr.stato === "vuoto") return;
    var L = W.LUCE.dinamiche, ys = suolo();
    var cab = tr.stato === "fermo" || tr.stato === "chiude" ? 0.85 : 0.6;
    for (var k = 0; k < CARRI; k++) {
      var x0 = tr.x + k * (CARRO + STACCO);
      for (var s = 2; s < CARRO / TS - 1; s += 4) L.push({ x: x0 + s * TS, y: ys - ALTO + 34, v: cab, rgb: CALDA });
    }
    if (tr.porte > 0.1) {
      centriPorte().forEach(function (x) { L.push({ x: x, y: ys - 14, v: 0.55 + 0.4 * tr.porte, rgb: CALDA }); });
    }
    /* il faro, davanti al muso */
    if (tr.stato !== "fermo") L.push({ x: tr.x + LUNGO + 3 * TS, y: ys - 40, v: 1, rgb: [1, 0.97, 0.88] });
  }

  /* ============================================================
     IL DISEGNO DIETRO — la fossa, i cavi, il treno, le bocche
     Il ctx è già nello zoom: pixel di mondo, camX/camY in alto a sinistra
     ============================================================ */
  MT.disegnaDietro = function (c, camX, camY, vw, vh, t) {
    var g = geo(); if (!g) return;
    var X0 = u.dxPx(camX, g.gx0 * TS), X1 = X0 + (g.gx1 - g.gx0) * TS;
    var Yt = g.f0 * TS - camY, Yb = (g.by + 2) * TS - camY;
    if (X1 < 0 || X0 > vw || Yb < 0 || Yt > vh) return;
    var a = Math.max(0, X0), b = Math.min(vw, X1);
    c.save();
    c.beginPath(); c.rect(a, Yt, b - a, Yb - Yt); c.clip();

    /* il buio della fossa */
    var gr = c.createLinearGradient(0, Yt, 0, Yb);
    gr.addColorStop(0, "#0b0d0d"); gr.addColorStop(0.45, "#121615"); gr.addColorStop(1, "#060707");
    c.fillStyle = gr; c.fillRect(a, Yt, b - a, Yb - Yt);

    /* i pannelli del muro della galleria: uno ogni quattro blocchi */
    var passo = 4 * TS, i, X, w;
    var off = -(((camX % passo) + passo) % passo);
    for (X = off; X < vw + passo; X += passo) {
      if (X + passo < a || X > b) continue;
      var n = Math.round((camX + X) / passo);
      var k = u.hash(n * 3.7);
      c.fillStyle = "rgba(60,70,66," + (0.05 + k * 0.06).toFixed(3) + ")";
      c.fillRect(X + 2, Yt + 14, passo - 4, Yb - Yt - 30);
      c.fillStyle = "rgba(0,0,0,0.55)";
      c.fillRect(X, Yt + 10, 2, Yb - Yt);
      /* la ruggine che cola dai bulloni */
      if (k > 0.55) {
        var rx = X + 6 + k * (passo - 16);
        var rg = c.createLinearGradient(0, Yt + 12, 0, Yt + 70);
        rg.addColorStop(0, "rgba(110,58,24,0.30)"); rg.addColorStop(1, "rgba(110,58,24,0)");
        c.fillStyle = rg; c.fillRect(rx, Yt + 12, 3 + k * 4, 58);
      }
      /* le staffe dei cavi */
      c.fillStyle = "#0a0b0b";
      c.fillRect(X + 2, Yt + 18, 5, 16);
    }
    /* la mensola in alto e i cavi che pendono da una staffa all'altra */
    c.fillStyle = "rgba(70,78,74,0.35)"; c.fillRect(a, Yt + 8, b - a, 2);
    c.fillStyle = "rgba(0,0,0,0.6)"; c.fillRect(a, Yt + 10, b - a, 3);
    var cavi = [["#151716", 1.6, 20, 5], ["#2a1310", 1.3, 25, 7], ["#101211", 2.2, 30, 4]];
    for (i = 0; i < cavi.length; i++) {
      c.strokeStyle = cavi[i][0]; c.lineWidth = cavi[i][1];
      c.beginPath();
      for (X = off; X < vw + passo; X += passo) {
        var y = Yt + cavi[i][2];
        c.moveTo(X + 4, y);
        c.quadraticCurveTo(X + 4 + passo / 2, y + cavi[i][3] * 2, X + 4 + passo, y);
      }
      c.stroke();
    }

    disegnaTreno(c, camX, camY, vw, t);

    /* le bocche delle gallerie: il buio che si mangia il treno */
    var bx = u.dxPx(camX, g.hx0 * TS);
    w = 5 * TS;
    var bl = c.createLinearGradient(bx, 0, bx - w, 0);
    bl.addColorStop(0, "rgba(3,3,4,0)"); bl.addColorStop(0.7, "rgba(3,3,4,0.92)"); bl.addColorStop(1, "rgba(3,3,4,1)");
    c.fillStyle = bl; c.fillRect(bx - w, Yt, w, Yb - Yt);
    c.fillStyle = "#030304"; c.fillRect(a, Yt, Math.max(0, bx - w - a), Yb - Yt);
    var bx2 = u.dxPx(camX, g.hx1 * TS);
    var br = c.createLinearGradient(bx2, 0, bx2 + w, 0);
    br.addColorStop(0, "rgba(3,3,4,0)"); br.addColorStop(0.7, "rgba(3,3,4,0.92)"); br.addColorStop(1, "rgba(3,3,4,1)");
    c.fillStyle = br; c.fillRect(bx2, Yt, w, Yb - Yt);
    c.fillStyle = "#030304"; c.fillRect(bx2 + w, Yt, Math.max(0, b - bx2 - w), Yb - Yt);
    c.restore();
  };

  /* ============================================================
     IL TRENO — tre vagoni neri, il muso a destra
     ============================================================ */
  function disegnaTreno(c, camX, camY, vw, t) {
    if (tr.stato === "vuoto") return;
    var Ys = suolo() - camY;
    var corre = tr.v > 30;
    for (var k = 0; k < CARRI; k++) {
      var X = u.dxPx(camX, tr.x + k * (CARRO + STACCO));
      if (X > vw + 40 || X + CARRO < -40) continue;
      /* in corsa i vagoni ballano un poco, ognuno per conto suo */
      var j = corre ? Math.sin(t * 37 + k * 2.1) * 0.7 + Math.sin(t * 11 + k) * 0.5 : 0;
      vagone(c, X, Ys + j, k, t);
      if (k < CARRI - 1) soffietto(c, X + CARRO, Ys);
    }
  }

  function soffietto(c, X, Ys) {
    var top = Ys - ALTO + 14;
    c.fillStyle = "#0b0c0c"; c.fillRect(X - 1, top, STACCO + 2, ALTO - 18);
    c.fillStyle = "rgba(70,76,74,0.35)";
    for (var i = 2; i < STACCO; i += 3) c.fillRect(X + i, top + 2, 1, ALTO - 22);
  }

  function vagone(c, X, Ys, k, t) {
    var top = Ys - ALTO, bot = Ys + 6, L = X, R = X + CARRO;
    var muso = k === CARRI - 1, coda = k === 0;
    var luce = tr.stato === "fermo" || tr.stato === "chiude" ? 1 : 0.55;

    /* la cassa */
    c.beginPath();
    c.moveTo(L + 6, top);
    if (muso) { c.lineTo(R - 40, top); c.quadraticCurveTo(R - 4, top + 2, R, top + 44); }
    else { c.lineTo(R - 6, top); c.quadraticCurveTo(R, top, R, top + 6); }
    c.lineTo(R, bot); c.lineTo(L, bot); c.lineTo(L, top + 6);
    c.quadraticCurveTo(L, top, L + 6, top);
    c.closePath();
    var cg = c.createLinearGradient(0, top, 0, bot);
    cg.addColorStop(0, "#2d3331"); cg.addColorStop(0.12, "#222826"); cg.addColorStop(0.7, "#1a1e1d"); cg.addColorStop(1, "#101312");
    c.fillStyle = cg; c.fill();
    c.strokeStyle = "rgba(8,6,6,0.9)"; c.lineWidth = 1.8; c.stroke();

    /* il tetto: la riga di luce, e le prese d'aria */
    c.fillStyle = "rgba(150,160,154,0.18)"; c.fillRect(L + 6, top + 2, CARRO - (muso ? 50 : 12), 2);
    c.fillStyle = "#151817";
    c.fillRect(L + CARRO * 0.3, top - 5, 46, 5); c.fillRect(L + CARRO * 0.62, top - 5, 46, 5);
    c.fillStyle = "rgba(8,6,6,0.9)";
    c.fillRect(L + CARRO * 0.3, top - 5, 46, 1.4); c.fillRect(L + CARRO * 0.62, top - 5, 46, 1.4);

    /* la cintura color osso e la riga rossa */
    var cy = top + ALTO * 0.66;
    c.fillStyle = "rgba(196,184,156,0.5)"; c.fillRect(L + 2, cy, CARRO - 4, 2.5);
    c.fillStyle = "#6a1411"; c.fillRect(L + 2, cy + 5, CARRO - 4, 3);
    c.fillStyle = "rgba(255,255,255,0.12)";
    for (var rv = L + 10; rv < R - 10; rv += 16) c.fillRect(rv, cy + 12, 1.5, 1.5);

    /* lo sporco: colature sotto i finestrini */
    for (var s = 0; s < 7; s++) {
      var sx = L + 12 + u.hash(k * 13.1 + s * 3.3) * (CARRO - 30);
      var sg = c.createLinearGradient(0, top + 48, 0, top + 48 + 34);
      sg.addColorStop(0, "rgba(0,0,0,0.35)"); sg.addColorStop(1, "rgba(0,0,0,0)");
      c.fillStyle = sg; c.fillRect(sx, top + 48, 2 + u.hash(s * 7.7 + k) * 4, 34);
    }

    /* i finestrini, fra una porta e l'altra */
    var p0 = CARRO * PORTE[0], p1 = CARRO * PORTE[1], m = PORTA / 2 + 12;
    var tratti = [[12, p0 - m], [p0 + m, p1 - m], [p1 + m, CARRO - (muso ? 46 : 12)]];
    var wi = 0;
    tratti.forEach(function (tt) {
      var lw = tt[1] - tt[0];
      var n = Math.max(1, Math.round(lw / 52));
      var ww = (lw - (n - 1) * 8) / n;
      for (var q = 0; q < n; q++) finestrino(c, L + tt[0] + q * (ww + 8), top + 16, ww, 30, k * 17 + (wi++), luce, t);
    });

    /* le porte */
    for (var d = 0; d < PORTE.length; d++) porta(c, L + CARRO * PORTE[d], top, bot, k * 5 + d, luce, t);

    /* il muso: il vetro del macchinista (nessuno dentro) e il faro */
    if (muso) {
      c.fillStyle = "#0a0f0e";
      c.beginPath(); c.moveTo(R - 36, top + 14); c.lineTo(R - 14, top + 14); c.lineTo(R - 4, top + 42); c.lineTo(R - 36, top + 42); c.closePath(); c.fill();
      c.strokeStyle = "rgba(8,6,6,0.9)"; c.lineWidth = 1.4; c.stroke();
      c.fillStyle = "rgba(200,230,220,0.10)"; c.fillRect(R - 30, top + 17, 3, 22);
      var fa = tr.stato === "fermo" ? 0.5 : 1;
      c.fillStyle = "rgba(255,250,226," + fa + ")";
      c.beginPath(); c.arc(R - 7, top + 62, 4, 0, 6.3); c.fill();
    }
    /* la coda: due lumi rossi */
    if (coda) {
      c.fillStyle = "#e0281c";
      c.fillRect(L + 3, top + 58, 4, 6); c.fillRect(L + 3, top + 70, 4, 6);
    }
    /* il carrello, che sta quasi tutto sotto la banchina */
    c.fillStyle = "#0a0b0b";
    c.fillRect(L + 20, bot - 4, 60, 8); c.fillRect(R - 80, bot - 4, 60, 8);
  }

  function finestrino(c, x, y, w, h, n, luce, t) {
    var cab = c.createLinearGradient(0, y, 0, y + h);
    cab.addColorStop(0, u.mix("#3a2c18", "#f0cf86", luce));
    cab.addColorStop(1, u.mix("#20180e", "#b88a46", luce));
    c.fillStyle = cab; c.fillRect(x, y, w, h);
    /* gli schienali verdi */
    c.fillStyle = "#24392d"; c.fillRect(x, y + h - 9, w, 9);
    c.fillStyle = "rgba(90,140,110,0.35)"; c.fillRect(x, y + h - 9, w, 1.5);
    /* chi è seduto: una testa che non si volta */
    var hh = u.hash(n * 5.31);
    if (hh < 0.42) {
      var px = x + w * (0.25 + u.hash(n * 2.7) * 0.5);
      c.fillStyle = "rgba(6,5,5,0.94)";
      c.beginPath(); c.ellipse(px, y + h - 15, 6.2, 7.2, 0, 0, 6.3); c.fill();
      c.beginPath(); c.ellipse(px, y + h - 2, 11, 8, 0, Math.PI, 0); c.fill();
    } else if (hh > 0.93) {
      /* uno in piedi, appeso alla maniglia */
      var sx = x + w * 0.5;
      c.fillStyle = "rgba(6,5,5,0.94)";
      c.fillRect(sx - 6, y + 9, 12, h - 9);
      c.beginPath(); c.arc(sx, y + 7, 5.5, 0, 6.3); c.fill();
      c.fillRect(sx + 3, y - 1, 2, 8);
    }
    /* il vetro: graffi, ditate, il riflesso */
    c.fillStyle = "rgba(255,255,255,0.07)";
    c.beginPath(); c.moveTo(x + w * 0.15, y + h); c.lineTo(x + w * 0.38, y); c.lineTo(x + w * 0.46, y); c.lineTo(x + w * 0.23, y + h); c.fill();
    c.fillStyle = "rgba(20,16,10,0.25)";
    c.fillRect(x + u.hash(n) * w * 0.8, y + 4 + u.hash(n * 9) * (h - 10), 4, 3);
    c.strokeStyle = "rgba(8,6,6,0.9)"; c.lineWidth = 1.6; c.strokeRect(x, y, w, h);
  }

  function porta(c, cx, top, bot, n, luce, t) {
    var y0 = top + 10, h = bot - 4 - y0, half = PORTA / 2;
    var ap = tr.porte * half;
    /* il vano: dentro c'è luce calda e un palo */
    if (ap > 0.5) {
      var g2 = c.createLinearGradient(0, y0, 0, y0 + h);
      g2.addColorStop(0, "#f6dc98"); g2.addColorStop(1, "#c79a52");
      c.fillStyle = g2; c.fillRect(cx - ap, y0, ap * 2, h);
      c.fillStyle = "#7a6a4a"; c.fillRect(cx - 1, y0, 2, h);
      /* chi sta seduto accanto alla porta, di profilo */
      if (u.hash(n * 4.4) < 0.5) {
        c.fillStyle = "rgba(6,5,5,0.9)";
        c.beginPath(); c.ellipse(cx + ap - 4, y0 + h * 0.48, 5, 6.5, 0, 0, 6.3); c.fill();
      }
    }
    /* i due battenti, che scorrono dentro la cassa */
    var bt = "#272d2b";
    c.fillStyle = bt;
    c.fillRect(cx - half - ap, y0, half, h);
    c.fillRect(cx + ap, y0, half, h);
    c.strokeStyle = "rgba(8,6,6,0.9)"; c.lineWidth = 1.4;
    c.strokeRect(cx - half - ap, y0, half, h);
    c.strokeRect(cx + ap, y0, half, h);
    /* il vetrino nei battenti */
    c.fillStyle = u.mix("#3a2c18", "#e8c27a", luce * 0.85);
    c.fillRect(cx - half - ap + 4, y0 + 8, half - 8, 22);
    c.fillRect(cx + ap + 4, y0 + 8, half - 8, 22);
    /* la cornice della porta */
    c.strokeStyle = "rgba(0,0,0,0.7)"; c.lineWidth = 2;
    c.strokeRect(cx - half - 2, y0 - 2, PORTA + 4, h + 2);
  }

  /* ============================================================
     IL DISEGNO DI MEZZO — dopo i blocchi, prima del coniglio:
     le sagome sulle panche e le cifre degli orologi
     ============================================================ */
  /* le sagome si possono uccidere (nel pianeta si uccide tutto): chi è
     morta resta morta, scritta nel salvataggio (stato.sagomeMetro) */
  function morte() { var s = P.G && P.G.stato ? P.G.stato() : null; if (!s) return {}; return s.sagomeMetro || (s.sagomeMetro = {}); }
  function morta(g, k) { return !!morte()[g.hx0 + ":" + k]; }
  MT.sagome = function () {
    var g = geo(), out = [];
    if (!g) return out;
    g.colonne.forEach(function (cx, k) {
      if ((k % 2 === 1 || k === 0) && W.fg(cx + 3, g.by) === 49 && u.hash(k * 7.9 + 1) < 0.75 && !morta(g, k))
        out.push({ k: k, x: (cx + 3) * TS + TS * (0.7 + u.hash(k * 3.1) * 0.6), y: g.by * TS + TS * 0.52 + 10, h: 42, chiave: g.hx0 + ":" + k });
    });
    return out;
  };
  MT.uccidiSagoma = function (q) { morte()[q.chiave] = 1; };
  MT.disegnaMezzo = function (c, camX, camY, vw, vh, t) {
    var g = geo(); if (!g) return;
    var X0 = u.dxPx(camX, g.hx0 * TS);
    if (X0 > vw || X0 + (g.hx1 - g.hx0) * TS < 0) return;
    var Yb = g.by * TS - camY;
    if (Yb < -200 || Yb > vh + 200) return;
    g.colonne.forEach(function (cx, k) {
      /* le sagome: sedute, nere, respirano. Non salgono mai */
      if ((k % 2 === 1 || k === 0) && W.fg(cx + 3, g.by) === 49 && u.hash(k * 7.9 + 1) < 0.75 && !morta(g, k)) {
        var sx = u.dxPx(camX, (cx + 3) * TS + TS * (0.7 + u.hash(k * 3.1) * 0.6));
        var seat = Yb + TS * 0.52;
        var resp = 1 + Math.sin(t * 1.3 + k * 1.7) * 0.03;
        c.save();
        c.translate(sx, seat); c.scale(1, resp);
        c.fillStyle = "rgba(4,3,3,0.95)";
        c.beginPath();
        c.moveTo(-9, 0); c.quadraticCurveTo(-11, -20, -6, -26); c.lineTo(6, -26); c.quadraticCurveTo(11, -20, 9, 0); c.closePath(); c.fill();
        c.beginPath(); c.ellipse(0, -32, 6.5, 7.5, 0, 0, 6.3); c.fill();
        c.fillRect(-7, 0, 5, 10); c.fillRect(2, 0, 5, 10);
        c.restore();
      }
      /* gli orologi: ognuno su un'ora diversa, e ogni tanto impazziscono */
      if (k % 2 === 0 && W.fg(cx + 6, g.f0 - 1) === 50) {
        var ox = u.dxPx(camX, (cx + 6) * TS), oy = (g.f0 - 1) * TS - camY;
        orologio(c, ox + 4, oy + 6, k, t);
      }
    });
  };

  var SEG = [0x3f, 0x06, 0x5b, 0x4f, 0x66, 0x6d, 0x7d, 0x07, 0x7f, 0x6f];
  function cifra(c, x, y, n, m) {
    var s = SEG[n] | 0;
    if (m) s = m;
    var w = 5, h = 4.5, sp = 1.3;
    if (s & 1) c.fillRect(x + sp, y, w - 2 * sp, sp);
    if (s & 2) c.fillRect(x + w - sp, y + sp, sp, h - sp);
    if (s & 4) c.fillRect(x + w - sp, y + h + sp * 0.5, sp, h - sp);
    if (s & 8) c.fillRect(x + sp, y + 2 * h, w - 2 * sp, sp);
    if (s & 16) c.fillRect(x, y + h + sp * 0.5, sp, h - sp);
    if (s & 32) c.fillRect(x, y + sp, sp, h - sp);
    if (s & 64) c.fillRect(x + sp, y + h, w - 2 * sp, sp);
  }
  function orologio(c, x, y, k, t) {
    var st = P.G && P.G.statoGioco ? P.G.statoGioco() : { ora: 0 };
    var ore = (st.ora * 24 + k * 5) % 24, min = Math.floor((ore % 1) * 60);
    var hh = Math.floor(ore);
    var matto = u.hash(Math.floor(t * 4) * 1.3 + k * 9.1) < 0.08;
    var dg = [Math.floor(hh / 10), hh % 10, Math.floor(min / 10), min % 10];
    c.fillStyle = "rgba(255,70,50,0.95)";
    for (var i = 0; i < 4; i++) {
      var mask = matto ? Math.floor(u.hash(t * 13 + i + k) * 127) : 0;
      cifra(c, x + i * 8 + (i > 1 ? 4 : 0), y, dg[i], mask);
    }
    if (Math.floor(t * 2) % 2 === 0) { c.fillRect(x + 16.5, y + 2.5, 1.3, 1.3); c.fillRect(x + 16.5, y + 6, 1.3, 1.3); }
  }

  /* ============================================================
     IL DISEGNO SOPRA — dopo il buio: gli aloni che si sommano
     ============================================================ */
  MT.disegnaSopra = function (c, camX, camY, vw, vh, t) {
    var g = geo(); if (!g) return;
    var Xg0 = u.dxPx(camX, (g.hx0 - 5) * TS), Xg1 = u.dxPx(camX, (g.hx1 + 5) * TS);
    var Ys = suolo() - camY;
    if (Xg1 < 0 || Xg0 > vw || Ys < -300 || Ys - 260 > vh) return;
    c.save();
    c.globalCompositeOperation = "lighter";
    /* niente aloni dentro la roccia: solo nella sala e nelle bocche */
    c.beginPath(); c.rect(Xg0, (g.cielo + 1) * TS - camY, Xg1 - Xg0, (g.by - g.cielo + 1) * TS); c.clip();

    if (tr.stato !== "vuoto") {
      var luce = tr.stato === "fermo" || tr.stato === "chiude" ? 1 : 0.6;
      var i, k, X;
      /* i finestrini accesi, sulla polvere */
      for (k = 0; k < CARRI; k++) {
        X = u.dxPx(camX, tr.x + k * (CARRO + STACCO));
        if (X > vw + 60 || X + CARRO < -60) continue;
        var gw = c.createLinearGradient(0, Ys - ALTO, 0, Ys - ALTO + 80);
        gw.addColorStop(0, "rgba(255,214,140,0)"); gw.addColorStop(0.35, "rgba(255,214,140," + (0.10 * luce).toFixed(3) + ")"); gw.addColorStop(1, "rgba(255,214,140,0)");
        c.fillStyle = gw; c.fillRect(X + 8, Ys - ALTO, CARRO - 16, 80);
      }
      /* la luce che esce dalle porte aperte e casca sulla banchina */
      if (tr.porte > 0.05) {
        centriPorte().forEach(function (px) {
          var Xp = u.dxPx(camX, px);
          if (Xp < -150 || Xp > vw + 150) return;
          var a = tr.porte;
          var sp = c.createRadialGradient(Xp, Ys, 2, Xp, Ys, 110);
          sp.addColorStop(0, "rgba(255,220,150," + (0.28 * a).toFixed(3) + ")");
          sp.addColorStop(1, "rgba(255,220,150,0)");
          c.fillStyle = sp;
          c.beginPath(); c.ellipse(Xp, Ys, 110, 22, 0, 0, 6.3); c.fill();
          var cn = c.createLinearGradient(0, Ys - ALTO + 10, 0, Ys);
          cn.addColorStop(0, "rgba(255,226,160,0)"); cn.addColorStop(1, "rgba(255,226,160," + (0.16 * a).toFixed(3) + ")");
          c.fillStyle = cn;
          c.beginPath(); c.moveTo(Xp - PORTA / 2 * a, Ys - ALTO + 10); c.lineTo(Xp + PORTA / 2 * a, Ys - ALTO + 10);
          c.lineTo(Xp + 40 * a, Ys); c.lineTo(Xp - 40 * a, Ys); c.closePath(); c.fill();
        });
      }
      /* il faro: abbaglia quando arriva e quando parte */
      var Xm = u.dxPx(camX, tr.x + LUNGO - 7), Ym = Ys - ALTO + 62;
      var fa = tr.stato === "fermo" ? 0.25 : 1;
      var cono = c.createLinearGradient(Xm, 0, Xm + 520, 0);
      cono.addColorStop(0, "rgba(255,248,220," + (0.30 * fa).toFixed(3) + ")");
      cono.addColorStop(1, "rgba(255,248,220,0)");
      c.fillStyle = cono;
      c.beginPath(); c.moveTo(Xm, Ym - 4); c.lineTo(Xm + 520, Ym - 70); c.lineTo(Xm + 520, Ym + 60); c.lineTo(Xm, Ym + 4); c.closePath(); c.fill();
      var gl = c.createRadialGradient(Xm, Ym, 1, Xm, Ym, 46 * fa + 10);
      gl.addColorStop(0, "rgba(255,250,230," + (0.8 * fa).toFixed(3) + ")"); gl.addColorStop(1, "rgba(255,250,230,0)");
      c.fillStyle = gl; c.fillRect(Xm - 60, Ym - 60, 120, 120);
      /* i lumi rossi di coda */
      var Xc = u.dxPx(camX, tr.x + 5);
      var rc = c.createRadialGradient(Xc, Ys - ALTO + 67, 1, Xc, Ys - ALTO + 67, 26);
      rc.addColorStop(0, "rgba(255,40,30,0.55)"); rc.addColorStop(1, "rgba(255,40,30,0)");
      c.fillStyle = rc; c.fillRect(Xc - 30, Ys - ALTO + 37, 60, 60);
    }

    /* il semaforo della galleria, sopra la bocca di sinistra: rosso,
       verde quando il treno sta arrivando o è in banchina */
    var verde = tr.stato === "arriva" || tr.stato === "fermo";
    var Xs = u.dxPx(camX, g.hx0 * TS + 10), Yse = g.f0 * TS - camY - 12;
    var pul = 0.6 + 0.4 * Math.sin(t * (verde ? 5 : 1.6));
    var col = verde ? "120,230,150" : "230,60,40";
    var sg = c.createRadialGradient(Xs, Yse, 1, Xs, Yse, 34);
    sg.addColorStop(0, "rgba(" + col + "," + (0.75 * pul).toFixed(3) + ")"); sg.addColorStop(1, "rgba(" + col + ",0)");
    c.fillStyle = sg; c.fillRect(Xs - 36, Yse - 36, 72, 72);

    /* la polvere che galleggia nella luce dei neon */
    var hx = u.dxPx(camX, g.hx0 * TS), hw = (g.hx1 - g.hx0) * TS, top = (g.cielo + 1) * TS - camY, hh = (g.by - g.cielo) * TS;
    for (i = 0; i < 70; i++) {
      var px = hx + ((u.hash(i * 1.7) * hw + Math.sin(t * 0.21 + i) * 30) % hw);
      if (px < -4 || px > vw + 4) continue;
      var py = top + (((u.hash(i * 4.3) * hh - t * (3 + u.hash(i) * 5)) % hh) + hh) % hh;
      var lu = W.LUCE.a(px + camX, py + camY);
      if (lu < 0.25) continue;
      c.fillStyle = "rgba(255,240,210," + (0.25 * lu * (0.5 + 0.5 * Math.sin(t * 2 + i))).toFixed(3) + ")";
      c.fillRect(px, py, 1.4, 1.4);
    }
    c.restore();
  };

  /* per la prova senza browser */
  MT._stato = function () { return tr; };
})(typeof window !== "undefined" ? window : globalThis);
