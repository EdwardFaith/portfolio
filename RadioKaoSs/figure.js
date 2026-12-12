/* ============================================================
   Radio KaOsS live — LE FIGURE. Quello in cui la bocca si trasmuta,
   sui colpi della musica:
     · le sagome nere con la testa a lampadina, che ballano
     · le sagome con la testa a margherita, che ballano
     · il ragno sulla tela (cammina; la tela vibra a ogni colpo)
     · la lumaca (striscia; le antenne si ritirano sui colpi)
     · il carro armato (brandeggia, spara sui colpi, fuma)
     · il coniglio (respira, muove il naso, salta sui colpi)
     · la margherita (i petali fanno l'onda; sui colpi ne cade uno)
     · l'occhio da solo (guarda le note, sbatte sui colpi)
     · il cuore (batte sui bassi, le vene si accendono sulle note)
     · la falena con gli occhi sulle ali (le ali battono a tempo)
     · il teschio (batte i denti sulle note, le braci negli occhi sui colpi)
     · gli elefanti sulle zampe lunghe, con l'obelisco (camminano a tempo)
   Sono dipinte a formule, come la bocca di liminal.exe: per ogni casella
   dello schermo rispondono «di che colore sei qui, e quanto forte» — e il
   volto (volto.js) ci mette sopra un simbolo di codice.

   Coordinate: x a destra, y in giu', la figura sta fra -1.3 e 1.3.
   Ogni figura ha:
     prepara(t, M)            una volta per fotogramma. M: bassi, sillaba
                              (la voce), colpo, alti, passo (la fase del
                              ballo: un giro ogni battuta), salto (il
                              rimbalzo dell'ultimo colpo), dalColpo (secondi)
     pinta(x, y, hh, o)       o = [r, g, b, forza, fine, pelle]
                              fine: un dettaglio (quattro simboli piccoli)
                              pelle: un velo (niente lucido sotto)
   ============================================================ */
(function () {
  'use strict';

  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  var CH = 0;   // dove cade il punto lungo l'ultimo segmento (0 all'inizio, 1 alla fine)
  function seg(px, py, ax, ay, bx, by) {
    var pax = px - ax, pay = py - ay, bax = bx - ax, bay = by - ay;
    var h = cl((pax * bax + pay * bay) / (bax * bax + bay * bay || 1e-6)); CH = h;
    var dx = pax - bax * h, dy = pay - bay * h; return Math.sqrt(dx * dx + dy * dy);
  }
  function ell(px, py, cx, cy, rx, ry) { var dx = (px - cx) / rx, dy = (py - cy) / ry; return Math.sqrt(dx * dx + dy * dy); }
  function metti(o, r, g, b, f, fine, pelle) { o[0] = r; o[1] = g; o[2] = b; o[3] = f; o[4] = fine ? 1 : 0; o[5] = pelle ? 1 : 0; }
  function nulla(o) { o[3] = 0; o[4] = 0; o[5] = 0; }
  // il colore del codice: verde con le righe rosse (come nelle immagini), l la luce
  function codice(o, l, hh, rosso, f, fine) {
    if (hh < rosso) metti(o, 1.0 * l + 0.05, 0.3 * l, 0.2 * l, f, fine);
    else metti(o, 0.32 * l, 0.95 * l + 0.04, 0.55 * l, f, fine);
  }
  // il nero lucido: scuro, il contorno preso dalla luce, qualche simbolo che brilla; rosso per le giunture e i segni
  function nero(o, orlo, hh, rosso, f, fine) {
    if (rosso) metti(o, 0.75, 0.08, 0.06, f, fine);
    else if (orlo > 0.55) metti(o, 0.5 * orlo + 0.1, 0.55 * orlo + 0.1, 0.5 * orlo + 0.1, f * 0.95, 1);
    else if (hh < 0.06) metti(o, 0.25, 0.6, 0.35, 0.55, 0);
    else metti(o, 0.11, 0.11, 0.1, 0.6, fine);
  }
  // il bianco: pelo bianco fatto di codice, ombreggiato; ogni tanto un simbolo rosa o verde
  function bianco(o, l, hh, f, fine) {
    l = 0.6 + 0.45 * l; f = Math.min(1, f * 1.12);   // bianco davvero: l'ombra c'e', ma non diventa grigio
    if (hh < 0.04) metti(o, 0.95 * l + 0.05, 0.7 * l, 0.72 * l, f, fine);
    else if (hh > 0.97) metti(o, 0.6 * l, 0.95 * l + 0.05, 0.7 * l, f, fine);
    else metti(o, 0.93 * l + 0.07, 0.94 * l + 0.07, 0.92 * l + 0.07, f, fine);
  }
  // una cupola: la luce che viene da in alto a sinistra
  function cupola(d, dx, dy) { return cl(0.3 + 0.55 * (1 - d * d) - dx * 0.22 - dy * 0.28); }
  // il bordo: quanto il punto e' vicino al contorno (1 sul bordo, 0 dentro)
  function bordo(d, lim, largo) { return cl(1 - (lim - d) / largo); }
  function ruota(x, y, cx, cy, a, out) { var c = Math.cos(a), s = Math.sin(a), dx = x - cx, dy = y - cy; out[0] = cx + dx * c - dy * s; out[1] = cy + dx * s + dy * c; }
  var RR = [0, 0];

  /* ======================= I BALLERINI =======================
     Sagome nere, tre o quattro, che ballano a tempo: le braccia su e giu',
     il bacino che ondeggia, un passo per battuta, il salto sui colpi.
     La testa: una lampadina accesa (che sfarfalla), o una margherita.
     Il corpo e' nero, ma si legge: il contorno lo prende la luce della
     testa, e dentro c'e' un codice scurissimo. */
  /* tipo: 'lampadina', 'margherita' o 'misto' (il corteo delle transizioni: teste alternate, in fila,
     e la fila la sposta volto.js con M.corteoX). Il corpo e' NERO PIENO: o[5] = 2 vuol dire «qui buca»,
     e volto.js ci lascia il nero anche sopra la figura che c'e' dietro; si accende solo il contorno. */
  function ballerini(tipo, quanti) {
    var N = quanti || 3, misto = tipo === 'misto';
    var D = [];   // per ognuno: le giunture e la testa
    for (var i = 0; i < N; i++) D.push({ x0: 0, sc: 1, testa: [0, 0], collo: [0, 0], bac: [0, 0], sp: [[0, 0], [0, 0]], go: [[0, 0], [0, 0]], ma: [[0, 0], [0, 0]], gi: [[0, 0], [0, 0]], pi: [[0, 0], [0, 0]], luce: 1, rot: 0, giallo: misto ? i % 2 === 0 : tipo === 'lampadina' });
    var b = 0, v = 0, t0 = 0, al = 0;
    function capo(x, y, P, hh, o) {
      var hx = P.testa[0], hy = P.testa[1], s = P.sc;
      if (P.giallo) {
        // la lampadina: il vetro, il filamento, l'attacco a vite, l'alone
        var dv = ell(x, y, hx, hy, 0.15 * s, 0.19 * s);
        if (dv < 1) {
          var fil = Math.abs((y - hy) - Math.sin((x - hx) / s * 40) * 0.015 * s) < 0.012 * s && Math.abs(x - hx) < 0.05 * s && y > hy - 0.02 * s;
          var l = P.luce * (0.75 + 0.5 * (1 - dv));
          if (fil) metti(o, 1, 1, 0.85, 1, 1); else metti(o, 1.1 * l + 0.15, 0.95 * l + 0.1, 0.55 * l, 0.85 + 0.15 * l, dv > 0.85);
          return true;
        }
        var dvi = Math.abs(x - hx) < 0.07 * s && y > hy + 0.16 * s && y < hy + 0.27 * s;
        if (dvi) { var giro = (((y - hy) / s * 60) % 1 + 1) % 1 < 0.5; metti(o, giro ? 0.75 : 0.35, giro ? 0.75 : 0.35, giro ? 0.7 : 0.33, 0.85, 1); return true; }
        var da = ell(x, y, hx, hy, 0.6 * s, 0.6 * s);
        if (da < 1 && P.luce > 0.2) { metti(o, 1, 0.85, 0.45, 0.6 * P.luce * (1 - da) * (1 - da), 0, 1); }   // l'alone (sotto il resto: non ritorna)
        return false;
      }
      // la margherita al posto della testa: petali bianchi, il cuore giallo, gira ballando
      var dx = x - hx, dy = y - hy, r = Math.sqrt(dx * dx + dy * dy) / s;
      r /= 1.35;   // la margherita e' una testa grande
      if (r < 0.07) { var pun = Math.sin(dx * 300) * Math.sin(dy * 300) > 0; metti(o, 1, pun ? 0.85 : 0.6, 0.1, 1, 1); return true; }
      if (r < 0.25) {
        var a = Math.atan2(dy, dx) + P.rot, aa = a * 16 / (Math.PI * 2), u = aa - Math.floor(aa) - 0.5;
        var k = (r - 0.07) / 0.18, lar = 0.44 * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.05)), 0.6);
        if (Math.abs(u) < lar) { var lp = 0.9 - 0.2 * k; metti(o, lp, lp, lp, 0.95, Math.abs(u) > lar * 0.8); return true; }
      }
      return false;
    }
    return {
      prepara: function (t, M) {
        b = M.bassi || 0; v = M.sillaba || 0; t0 = t; al = M.alti || 0;
        var ph = (M.passo || t * 2) * Math.PI;   // un mezzo giro ogni battuta
        var salto = M.salto || 0;
        for (var i = 0; i < N; i++) {
          var P = D[i], s = misto ? (i % 3 === 1 ? 0.92 : 0.8) : (i === 1 ? 1.0 : 0.82);   // quello in mezzo e' piu' vicino
          var giallo = P.giallo;
          P.sc = s;
          P.x0 = misto ? (M.corteoX || 0) + i * (M.corteoPasso || 0.6) : -0.88 + i * 0.88;
          /* IL PASSO: quattro stili, cambiano sui drop (M.mossa). Tutti agganciati alla battuta (M.passo):
             0 le braccia alternate · 1 il robot, pose secche sul battere · 2 i salti, tutti insieme · 3 l'onda, a canone */
          var mos = M.mossa || 0, pz = M.passo || t * 2;
          var f = mos === 2 ? ph : mos === 3 ? ph - i * 0.7 : ph + i * (giallo ? 0.9 : 1.6), dir = i % 2 ? 1 : -1;
          var posa = Math.floor(pz + (mos === 1 ? i * 0.5 : 0)), dentroB = pz - Math.floor(pz), scat = Math.min(1, dentroB / 0.12);   // il robot: la posa cambia in un decimo di battuta
          var POSE = [[-0.35, -0.35, 0], [-1.7, -0.3, 0.5], [-0.3, -1.7, -0.5], [-2.3, -2.3, 0]];
          var pA = POSE[posa % 4], pB = POSE[(posa + 3) % 4];
          // il corpo: il bacino ondeggia, il busto si piega, tutto va giu' sul battere e salta sui colpi
          var giu = mos === 2 ? Math.abs(Math.sin(f)) * 0.16 * (0.6 + b) + salto * 0.35 : Math.abs(Math.sin(f)) * 0.07 + salto * 0.2;
          var ond = mos === 1 ? (pA[2] * scat + pB[2] * (1 - scat)) * 0.08 : mos === 3 ? Math.sin(f) * 0.14 * (0.6 + b) : Math.sin(f) * 0.09 * (0.6 + b);
          var by = 0.98 - 0.6 * s - giu, bx = P.x0 + ond * s * 1.6;
          P.bac[0] = bx; P.bac[1] = by;
          P.collo[0] = bx + Math.sin(f + 0.6) * 0.06 * s + dir * 0.02; P.collo[1] = by - 0.62 * s;
          P.testa[0] = P.collo[0] + Math.sin(f * 2) * 0.03 * s; P.testa[1] = P.collo[1] - (giallo ? 0.32 : 0.34) * s;
          // le braccia: su e giu' alternate, piu' alte coi bassi; i gomiti piegati
          for (var k = 0; k < 2; k++) {
            var lato = k ? 1 : -1, ang;
            if (mos === 1) ang = pA[k] * scat + pB[k] * (1 - scat);                                     // il robot
            else if (mos === 2) ang = -0.8 - (1.2 + 0.4 * b) * cl(Math.abs(Math.sin(f)) * 1.4);           // i salti: le braccia su insieme
            else if (mos === 3) ang = -1.2 - Math.sin(f + k * 0.8) * 0.9;                                  // l'onda: le braccia di lato, a canone
            else ang = -0.6 - (0.5 + 0.9 * b) * (0.5 + 0.5 * Math.sin(f + k * Math.PI)) - (v * 0.6);     // alternate
            var spx = P.collo[0] + lato * 0.13 * s, spy = P.collo[1] + 0.08 * s;
            P.sp[k][0] = spx; P.sp[k][1] = spy;
            var gx = spx + lato * Math.cos(ang) * 0.3 * s, gy = spy + Math.sin(-ang) * -0.3 * s;
            P.go[k][0] = gx; P.go[k][1] = gy;
            var ang2 = mos === 1 ? ang - (posa % 2 ? 1.57 : 0.2) : ang - 0.9 + Math.sin(f * 2 + k) * 0.6;
            P.ma[k][0] = gx + lato * Math.cos(ang2) * 0.28 * s; P.ma[k][1] = gy + Math.sin(-ang2) * -0.28 * s;
            // le gambe: un passo per battuta, il ginocchio che si alza
            var pas = mos === 1 ? (posa % 2 ? (k ? 0.5 : -0.2) : 0) : mos === 2 ? (k ? 0.3 : -0.3) * Math.abs(Math.sin(f)) : Math.sin(f + k * Math.PI), alza = mos === 2 ? Math.abs(Math.sin(f)) * 0.8 : Math.max(0, pas);
            P.gi[k][0] = bx + lato * 0.08 * s + pas * 0.1 * s; P.gi[k][1] = by + 0.32 * s - alza * 0.12 * s;
            P.pi[k][0] = bx + lato * 0.12 * s + pas * 0.06 * s; P.pi[k][1] = Math.min(1.0, by + 0.6 * s - alza * 0.1 * s + giu * 0.6);
          }
          // la luce della lampadina sfarfalla coi colpi e con gli alti
          P.luce = giallo ? cl(0.75 + 0.25 * Math.sin(t * 23 + i * 7) * al + (M.colpo > 0.9 ? 0.25 : 0) - (Math.sin(t * 3.1 + i * 5) > 0.97 ? 0.7 : 0)) : 1;
          P.rot = f * 0.5;
        }
      },
      pinta: function (x, y, hh, o) {
        var alone = false; nulla(o);
        for (var i = 0; i < N; i++) {
          var P = D[i], s = P.sc;
          if (Math.abs(x - P.x0) > 0.62 * s + 0.25) continue;
          if (capo(x, y, P, hh, o)) return;
          if (o[3] > 0 && o[5]) alone = true;
          // il collo, il busto, il bacino, le braccia, le gambe: capsule nere
          var d = 9, rlim = 0, dd, r;
          dd = seg(x, y, P.collo[0], P.collo[1] + 0.06 * s, P.bac[0], P.bac[1]); r = (0.1 + 0.07 * (1 - Math.abs(CH - 0.3) * 2)) * s; if (dd - r < d - rlim) { d = dd; rlim = r; }
          dd = seg(x, y, P.collo[0], P.collo[1] - 0.04 * s, P.collo[0], P.collo[1] + 0.08 * s); r = 0.05 * s; if (dd - r < d - rlim) { d = dd; rlim = r; }
          for (var k = 0; k < 2; k++) {
            dd = seg(x, y, P.sp[k][0], P.sp[k][1], P.go[k][0], P.go[k][1]); r = 0.06 * s; if (dd - r < d - rlim) { d = dd; rlim = r; }
            dd = seg(x, y, P.go[k][0], P.go[k][1], P.ma[k][0], P.ma[k][1]); r = 0.05 * s; if (dd - r < d - rlim) { d = dd; rlim = r; }
            dd = seg(x, y, P.bac[0], P.bac[1], P.gi[k][0], P.gi[k][1]); r = 0.08 * s; if (dd - r < d - rlim) { d = dd; rlim = r; }
            dd = seg(x, y, P.gi[k][0], P.gi[k][1], P.pi[k][0], P.pi[k][1]); r = 0.065 * s; if (dd - r < d - rlim) { d = dd; rlim = r; }
          }
          if (d < rlim) {
            // NERO PIENO: dentro non c'e' niente (buca anche la figura dietro); solo un filo di contorno, acceso dalla testa
            var orlo = bordo(d, rlim, 0.03 * s), alto = y < P.bac[1] ? 1 : 0.6;
            if (orlo > 0.6) { if (P.giallo) { var lu = P.luce * alto; metti(o, 0.95 * lu, 0.72 * lu, 0.35 * lu, 0.8, 1); } else metti(o, 0.85 * alto, 0.95 * alto, 0.85 * alto, 0.75, 1); return; }
            nulla(o); o[5] = 2; return;
          }
          // la luce alle spalle: un alone stretto intorno alla sagoma, cosi' il nero si legge anche sul nero
          if (d - rlim < 0.07 * s && !alone) { var ka = 1 - (d - rlim) / (0.07 * s); if (P.giallo) metti(o, 1, 0.75, 0.35, 0.28 * ka * ka * P.luce, 0, 1); else metti(o, 0.7, 0.95, 0.75, 0.2 * ka * ka, 0, 1); alone = true; continue; }
          // l'ombra per terra, e la pozza di luce sotto
          var dp = ell(x, y, P.bac[0], 1.02, 0.4 * s, 0.06);
          if (dp < 1 && !misto) { if (P.giallo) metti(o, 1, 0.8, 0.35, 0.3 * P.luce * (1 - dp), 0, 1); else metti(o, 0.3, 0.8, 0.4, 0.2 * (1 - dp), 0, 1); return; }
        }
        if (alone) return;
        // il pavimento: una riga di codice, e qualche lampo dove pestano i piedi
        if (!misto && y > 1.03 && y < 1.08 && Math.abs(x) < 1.35) { codice(o, 0.5, hh, 0.3, 0.3 + 0.3 * b, 0); o[5] = 1; return; }
        nulla(o);
      }
    };
  }

  /* ======================= IL RAGNO, sulla tela ======================= */
  var RAGNO = (function () {
    var L = [];   // le zampe: [ax, ay, kx, ky, fx, fy]
    var b = 0, v = 0, col = 0, onda = 9, respiro = 0, corpoY = 0;
    for (var i = 0; i < 8; i++) L.push([0, 0, 0, 0, 0, 0]);
    var TH = [-0.95, -0.35, 0.3, 0.85];
    var OCC = [[-0.09, 0.2, 0.05], [0.07, 0.2, 0.05], [-0.16, 0.26, 0.028], [0.14, 0.26, 0.028], [-0.03, 0.28, 0.025], [0.01, 0.15, 0.022]];
    return {
      prepara: function (t, M) {
        b = M.bassi || 0; v = M.sillaba || 0; col = M.colpo || 0;
        onda = M.dalColpo == null ? 9 : M.dalColpo;
        respiro = Math.sin(t * 2.4) * 0.03 + b * 0.05;
        corpoY = -(M.salto || 0) * 0.06;
        var ph = (M.passo || t * 2) * Math.PI;
        for (var i = 0; i < 8; i++) {
          var lato = i < 4 ? 1 : -1, k = i % 4;
          // l'andatura vera: quattro zampe alternate (1 e 3 di qua con 2 e 4 di la')
          var gruppo = (k + (lato > 0 ? 0 : 1)) % 2, fase = ph + gruppo * Math.PI;
          var alza = Math.max(0, Math.sin(fase)), avanti = Math.cos(fase);
          var th = TH[k] + avanti * 0.1 * (0.5 + b);
          var c = Math.cos(th) * lato, s = Math.sin(th);
          var ax = 0.02 * lato, ay = 0.1 + corpoY;
          var kx = ax + c * 0.5, ky = ay + s * 0.42 - 0.34 - 0.12 * alza - 0.06 * b;
          var fx = kx + c * 0.55, fy = ky + s * 0.5 + 0.5 + 0.05 * alza;
          var Z = L[i]; Z[0] = ax; Z[1] = ay; Z[2] = kx; Z[3] = ky; Z[4] = fx; Z[5] = fy;
        }
      },
      pinta: function (x, y, hh, o) {
        var yb = y - corpoY;
        // gli occhi: rossi, lucidi, col riflesso
        for (var e = 0; e < OCC.length; e++) {
          var de = ell(x, yb, OCC[e][0], OCC[e][1], OCC[e][2], OCC[e][2]);
          if (de < 1) { if (ell(x, yb, OCC[e][0] - OCC[e][2] * 0.3, OCC[e][1] - OCC[e][2] * 0.3, OCC[e][2] * 0.3, OCC[e][2] * 0.3) < 1) metti(o, 1, 1, 1, 1, 1); else if (de < 0.75) metti(o, 0.95, 0.1 + 0.3 * col, 0.08, 1, 1); else metti(o, 0.2, 0.6, 0.35, 0.9, 1); return; }
        }
        // i cheliceri e le zanne: si aprono con la voce
        for (var z = -1; z <= 1; z += 2) {
          var dch = ell(x, yb, z * 0.06, 0.38, 0.05, 0.07);
          if (dch < 1) { nero(o, bordo(dch, 1, 0.25), hh, false, 0.9, dch > 0.8); return; }
          var dz = seg(x, yb, z * 0.06, 0.43, z * (0.07 + 0.06 * v), 0.56);
          if (dz < 0.022 * (1.2 - CH * 0.7)) { metti(o, 1, 0.3, 0.2, 0.95, 1); return; }
        }
        // le zampe: due segmenti, le giunture rosse, i peli
        for (var i = 0; i < 8; i++) {
          var Z = L[i];
          var d1 = seg(x, yb, Z[0], Z[1], Z[2], Z[3]), h1 = CH;
          if (d1 < 0.045) { var g1 = h1 > 0.9; nero(o, bordo(d1, 0.045, 0.014), hh, g1, 0.88, g1 || d1 > 0.035); return; }
          var d2 = seg(x, yb, Z[2], Z[3], Z[4], Z[5]), h2 = CH;
          var r2 = 0.04 - 0.028 * h2;
          if (d2 < r2) { var g2 = h2 > 0.88 || h2 < 0.06; nero(o, bordo(d2, r2, 0.012), hh, g2, 0.88, g2); return; }
          if ((d2 < r2 + 0.028 || d1 < 0.07) && hh < 0.16) { metti(o, 0.35, 0.35, 0.33, 0.4, 0); return; }   // i peli, grigi
        }
        // il cefalotorace, coi solchi a raggiera
        var dc = ell(x, yb, -0.01, 0.12, 0.29, 0.26);
        if (dc < 1) { var riga = Math.abs(Math.sin(Math.atan2(yb - 0.12, x + 0.01) * 6)) < 0.12 && dc > 0.25; var lucido = ell(x, yb, -0.08, 0.04, 0.08, 0.05) < 1; nero(o, Math.max(bordo(dc, 1, 0.12), riga ? 0.6 : 0, lucido ? 0.9 : 0), hh, false, 0.9, dc > 0.85 || lucido); return; }
        // l'addome: respira, coi segni e i peli sul bordo
        var ab = 1 + respiro;
        var da = ell(x, yb, 0.3, -0.38, 0.46 * ab, 0.55 * ab);
        if (da < 1) {
          var segno = Math.sin((yb + 0.38) * 12 + Math.sin((x - 0.3) * 6) * 1.5) > 0.55 && Math.abs(x - 0.3) < 0.28;   // i segni rossi sul dorso
          var lucA = ell(x, yb, 0.18, -0.62, 0.12, 0.08) < 1;   // il lucido dell'addome
          nero(o, Math.max(bordo(da, 1, 0.1), lucA ? 0.85 : 0), hh, segno && !lucA, 0.92, da > 0.88 || lucA || segno);
          return;
        }
        if (da < 1.08 && hh < 0.35) { metti(o, 0.35, 0.35, 0.33, 0.45, 1); return; }   // i peli
        // la tela: raggi e giri, fatta di cifre; a ogni colpo un'onda parte dal centro
        var r = Math.sqrt(x * x + y * y), a = Math.atan2(y, x);
        if (r > 1.45) { nulla(o); return; }
        var fronte = onda * 2.2, vibra = Math.exp(-Math.pow((r - fronte) / 0.08, 2)) * cl(1 - onda / 0.7);
        var sett = Math.PI * 2 / 12, am = ((a % sett) + sett) % sett;
        var rp = r * Math.cos(sett / 2) / Math.cos(am - sett / 2) + Math.sin(a * 12 + onda * 30) * 0.02 * vibra;
        var raggio = Math.min(am, sett - am) * r < 0.012, giro = ((rp / 0.21) % 1) < 0.08 && r > 0.08;
        if (raggio || giro) { metti(o, 0.25 + 0.6 * vibra, 0.7 + 0.3 * vibra, 0.4 + 0.4 * vibra, 0.3 + 0.6 * vibra, vibra > 0.3, 1); return; }
        nulla(o);
      }
    };
  })();

  /* ======================= LA LUMACA ======================= */
  var LUMACA = (function () {
    var b = 0, t0 = 0, rit = 0, dondolo = 0;
    return {
      prepara: function (t, M) {
        b = M.bassi || 0; t0 = t;
        rit += ((M.colpo > 0.9 ? 1 : 0) - rit) * (M.colpo > 0.9 ? 0.7 : 0.04);   // sui colpi le antenne si ritirano, poi riescono piano
        dondolo = Math.sin(t * 1.3) * 0.05 + Math.sin((M.passo || 0) * Math.PI) * 0.03;
      },
      pinta: function (x, y, hh, o) {
        // gli occhi in cima alle antenne: si allungano coi bassi, si ritirano sui colpi
        var l = (1 + 0.12 * b) * (1 - 0.55 * rit);
        var e1x = 0.92 + Math.sin(t0 * 1.3) * 0.05, e1y = -0.12 - 0.66 * l, e2x = 1.02 + (0.18 + Math.sin(t0 * 1.1 + 1) * 0.06) * l, e2y = -0.12 - 0.56 * l;
        var de1 = ell(x, y, e1x, e1y, 0.055, 0.055), de2 = ell(x, y, e2x, e2y, 0.05, 0.05);
        if (de1 < 1 || de2 < 1) { var dd = Math.min(de1, de2); metti(o, dd < 0.4 ? 0.05 : 0.7, dd < 0.4 ? 0.1 : 1, dd < 0.4 ? 0.06 : 0.75, 1, 1); return; }
        var da1 = seg(x, y, 0.9, -0.12, e1x, e1y), h1 = CH, da2 = seg(x, y, 1.02, -0.12, e2x, e2y);
        if (da1 < 0.03 + 0.015 * (1 - h1) || da2 < 0.028) { codice(o, 0.85, hh, 0.35, 0.9, 1); return; }
        var dt1 = seg(x, y, 1.12, 0.0, 1.32, 0.12 + Math.sin(t0 * 2) * 0.03);
        if (dt1 < 0.022) { codice(o, 0.8, hh, 0.3, 0.85, 1); return; }
        // la conchiglia: dondola, la spirale a bande rosse e verdi, il lucido
        ruota(x, y, -0.3, 0.45, dondolo, RR);
        var sx = RR[0] + 0.3, sy = RR[1] + 0.12, r = Math.sqrt(sx * sx + sy * sy);
        if (r < 0.7) {
          var a = Math.atan2(sy, sx);
          var q = Math.log(r + 0.012) / 0.42 - a / (Math.PI * 2);
          var solco = ((q % 1) + 1) % 1 < 0.1;
          var banda = Math.floor(q) % 2 === 0;
          var lr = cupola(r / 0.7, sx / 0.7, sy / 0.7) * (solco ? 0.35 : 1);
          var rigo = Math.abs(Math.sin(a * 40)) < 0.25;
          var lucido = ell(sx, sy, -0.25, -0.3, 0.16, 0.08) < 1;
          codice(o, lr * (rigo ? 1.15 : 1) + (lucido ? 0.5 : 0) + bordo(r, 0.7, 0.05) * 0.3, hh, banda ? 0.75 : 0.18, 0.92, solco || lucido);
          return;
        }
        // la testa, il collo, il piede: l'onda della strisciata corre lungo il piede
        var dhd = ell(x, y, 1.0, -0.05, 0.2, 0.17), dn = seg(x, y, 0.5, 0.32, 0.95, -0.02);
        var onda = Math.sin(x * 11 - t0 * (2.5 + 3 * b));
        var fondo = 0.62 + 0.035 * onda;
        var piede = x > -1.0 && x < 1.08 && y > 0.3 - 0.06 * cl((x + 1) * 2) && y < fondo && !(x < -0.2 && y < 0.38);
        if (dhd < 1 || dn < 0.21 || piede) {
          var squame = Math.sin(x * 38 + onda) * Math.sin(y * 38) > 0.3;
          var lp = cl(0.75 - (y - 0.3) * 0.6 + (dhd < 1 ? 0.15 : 0) + onda * 0.08);
          var orlo = piede && fondo - y < 0.04;
          codice(o, lp * (squame ? 1 : 0.7) + (orlo ? 0.4 : 0), hh, 0.22, 0.85, orlo || squame);
          return;
        }
        // la bava: il codice che resta per terra e luccica
        if (y > 0.6 && y < 0.72 && x > -1.3 && x < 0.9 && hh < 0.3) { var luc = Math.sin(x * 20 - t0 * 3) > 0.9; codice(o, luc ? 1 : 0.5, hh, 0.4, luc ? 0.7 : 0.3, 0); o[5] = 1; return; }
        nulla(o);
      }
    };
  })();

  /* ======================= IL CARRO ARMATO ======================= */
  var CARRO = (function () {
    var b = 0, t0 = 0, rinculo = 0, alzo = 0, fumo = 9, sobbalzo = 0;
    function box(x, y, cx, cy, hx, hy, r) { var qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r; var ox = Math.max(qx, 0), oy = Math.max(qy, 0); return Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(qx, qy), 0) - r; }
    return {
      prepara: function (t, M) {
        b = M.bassi || 0; t0 = t; var col = M.colpo || 0;
        rinculo += ((col > 0.9 ? 1 : 0) - rinculo) * (col > 0.9 ? 0.8 : 0.08);
        alzo = Math.sin(t * 0.6) * 0.12;   // il cannone brandeggia, su e giu'
        fumo = M.dalColpo == null ? 9 : M.dalColpo;
        sobbalzo = Math.abs(Math.sin((M.passo || t) * Math.PI)) * 0.02 * (0.4 + b) - rinculo * 0.03;
      },
      pinta: function (x, y, hh, o) {
        y -= sobbalzo;
        var mx = -1.3 + 0.1 * rinculo, my = -0.46 + alzo;
        // il fumo dopo lo sparo: sbuffi che si allargano e salgono
        if (fumo < 1.6) {
          for (var p = 0; p < 4; p++) {
            var fr = fumo * (0.6 + p * 0.25), fx = mx - 0.15 - fr * 0.35 + p * 0.05, fy = my - fr * 0.25 - p * 0.04;
            var df = ell(x, y, fx, fy, 0.08 + fr * 0.18, 0.06 + fr * 0.14);
            if (df < 1 && hh < 0.7 - fumo * 0.35) { metti(o, 0.6, 0.65, 0.6, (1 - df) * cl(1 - fumo / 1.6) * 0.6, 0, 1); return; }
          }
        }
        // la vampata del colpo, davanti alla bocca del cannone
        if (rinculo > 0.4) { var dv = ell(x, y, mx - 0.18, my - 0.03, 0.22 * rinculo, 0.11 * rinculo); if (dv < 1) { metti(o, 1, 0.75 + 0.25 * (1 - dv), 0.3, 1 - dv * 0.5, 1); return; } }
        // il cannone: rincula sui colpi, il freno di bocca
        var rc = 0.08 * rinculo;
        var dcan = seg(x, y, -0.25 + rc, -0.2, mx + rc * 0.2, my), hc = CH;
        if (dcan < 0.055 || (hc > 0.92 && dcan < 0.078)) { var colonna = ((x * 18) % 1 + 1) % 1 < 0.15; codice(o, 0.85 - dcan * 4 + bordo(dcan, 0.055, 0.015) * 0.3, hh, colonna ? 0.9 : 0.25, 0.9, hc > 0.9); return; }
        // la mitragliatrice, l'antenna (che oscilla), il portello
        if (seg(x, y, 0.2, -0.45, -0.15, -0.5 + alzo * 0.4) < 0.018) { codice(o, 0.8, hh, 0.2, 0.85, 1); return; }
        if (seg(x, y, 0.62, -0.36, 0.66 + Math.sin(t0 * 4) * 0.05 * (1 + rinculo * 3), -1.25) < 0.008) { codice(o, 0.9, hh, 0.5, 0.7, 1); return; }
        var dp = ell(x, y, 0.32, -0.42, 0.1, 0.05);
        if (dp < 1) { codice(o, 0.9 - dp * 0.4, hh, 0.3, 0.9, 1); return; }
        // la torretta
        var dtu = box(x, y, 0.08, -0.2, 0.44, 0.17, 0.08);
        if (dtu < 0) { var lt = cl(0.85 + dtu * 2 - (y + 0.2) * 0.8); var rivetto = Math.sin(x * 40) * Math.sin(y * 40) > 0.85; var col2 = ((x * 18) % 1 + 1) % 1 < 0.14; codice(o, lt * (rivetto ? 1.3 : 1) + bordo(-dtu, 0.0, -0.03) * 0, hh, col2 ? 0.9 : 0.22, 0.9, dtu > -0.025 || rivetto); return; }
        // le ruote, dentro il cingolo: girano coi bassi
        var cing = box(x, y, 0, 0.52, 1.05, 0.2, 0.18);
        if (cing < 0) {
          for (var k = 0; k < 6; k++) {
            var wx = -0.75 + k * 0.3, dw = ell(x, y, wx, 0.55, 0.13, 0.13);
            if (dw < 1) { var raggi = Math.sin(Math.atan2(y - 0.55, x - wx) * 6 + t0 * (3 + 8 * b)) > 0.6; codice(o, (dw > 0.8 ? 1 : 0.55) * (raggi ? 1.2 : 0.8), hh, 0.3, 0.9, dw > 0.8 || dw < 0.25); return; }
          }
          var maglia = (((x + t0 * (0.25 + 0.6 * b)) * 12) % 1 + 1) % 1 < 0.3;
          var esterno = cing > -0.05;
          codice(o, esterno ? (maglia ? 0.9 : 0.45) : 0.35, hh, 0.35, esterno ? 0.9 : 0.6, esterno);
          return;
        }
        // lo scafo: il davanti inclinato, le piastre
        if (y > -0.04 && y < 0.36 && x > -1.0 + (0.36 - y) * 0.55 && x < 1.02 - (0.36 - y) * 0.25) {
          var lh = cl(0.8 - (y + 0.04) * 0.6);
          var col3 = ((x * 18) % 1 + 1) % 1 < 0.13, piastra = ((x + 1) * 3.2) % 1 < 0.03;
          codice(o, lh * (piastra ? 0.5 : 1), hh, col3 ? 0.88 : 0.2, 0.88, piastra);
          return;
        }
        // la polvere che alzano i cingoli, e il codice che cola
        if (y > 0.68 && y < 0.82 && Math.abs(x) < 1.2 && hh < 0.06 + 0.2 * b) { metti(o, 0.5, 0.6, 0.45, 0.3, 0, 1); return; }
        if (hh < 0.02 && Math.abs(x) < 1.3 && y < 0.8 && y > -1.0) { codice(o, 0.6, hh, 0.3, 0.3, 0); o[5] = 1; return; }
        nulla(o);
      }
    };
  })();

  /* ======================= IL CONIGLIO ======================= */
  var CONIGLIO = (function () {
    var b = 0, t0 = 0, scatto = 0, salto = 0, respiro = 0, naso = 0;
    return {
      prepara: function (t, M) {
        b = M.bassi || 0; t0 = t; var col = M.colpo || 0;
        scatto += ((col > 0.9 ? 1 : 0) - scatto) * (col > 0.9 ? 0.9 : 0.1);
        salto = (M.salto || 0) * 0.28;
        respiro = Math.sin(t * 3.2) * 0.015 + b * 0.02;
        naso = Math.sin(t * 17) * (0.5 + 0.5 * Math.sin(t * 1.3)) * 0.012;
      },
      pinta: function (x, y, hh, o) {
        y += salto;   // salta sui colpi
        var pelo = 0.75 + 0.25 * Math.sin(x * 34 + y * 9 + Math.sin(y * 13) * 2);   // il verso del pelo
        // l'occhio: grande, scuro, lucido, coi riflessi
        var deo = ell(x, y, 0.6, -0.18, 0.06, 0.065);
        if (deo < 1) { if (ell(x, y, 0.585, -0.2, 0.018, 0.018) < 1) metti(o, 1, 1, 1, 1, 1); else if (deo < 0.55) metti(o, 0.03, 0.05, 0.03, 0.3, 1); else metti(o, 0.85, 0.15, 0.12, 1, 1); return; }
        // il naso che fa su e giu', i baffi
        if (ell(x, y, 0.84, -0.04 + naso, 0.04, 0.03) < 1) { metti(o, 0.95, 0.5, 0.45, 0.95, 1); return; }
        for (var w = 0; w < 6; w++) {
          var wa = -0.35 + w * 0.14 + Math.sin(t0 * 3 + w) * 0.03 * (1 + b);
          if (seg(x, y, 0.8, naso, 0.8 + Math.cos(wa) * 0.55, naso + Math.sin(wa) * 0.55) < 0.006) { metti(o, 0.95, 0.95, 0.95, 0.7, 1); return; }
        }
        // le orecchie: scattano sui colpi, ondeggiano; dentro sono rosse
        var tw = 0.08 * scatto, fl = Math.sin(t0 * 2.1) * 0.04;
        var o1 = seg(x, y, 0.4, -0.38, 0.3 - tw + fl, -1.08), h1 = CH;
        var o2 = seg(x, y, 0.56, -0.38, 0.64 + tw * 0.5 + fl * 1.3, -1.02), h2 = CH;
        var r1 = 0.11 * Math.sin(Math.PI * (0.15 + 0.85 * h1)) + 0.02, r2 = 0.095 * Math.sin(Math.PI * (0.15 + 0.85 * h2)) + 0.02;
        if (o1 < r1 || o2 < r2) {
          var dentro = (o1 < r1 && o1 < r1 * 0.55) || (o2 < r2 && o2 < r2 * 0.5);
          if (dentro) metti(o, 1, 0.78, 0.8, 0.85, 0); else bianco(o, 0.8 * pelo + 0.2 * ((o1 < r1 ? bordo(o1, r1, 0.02) : bordo(o2, r2, 0.02))), hh, 0.9, (o1 > r1 * 0.85 && o1 < r1) || (o2 > r2 * 0.85 && o2 < r2));
          return;
        }
        // la testa, il corpo (respira), le zampe, la coda
        var dhd = ell(x, y, 0.5, -0.14, 0.33 + 0.02 * b, 0.3);
        var dbo = ell(x, y, -0.15, 0.35, 0.68 * (1 + respiro), 0.52 * (1 + respiro));
        var dha = ell(x, y, -0.38, 0.52, 0.36, 0.32);
        var dpa = seg(x, y, 0.36, 0.45, 0.47, 0.85 - salto * 0.4), dpi = ell(x, y, -0.12, 0.84 - salto * 0.3, 0.32, 0.07);
        var dco = ell(x, y, -0.84, 0.24, 0.15, 0.15);
        if (dco < 1) { bianco(o, 1, hh, 0.8 + 0.2 * (1 - dco), dco > 0.7); return; }
        if (dhd < 1 || dbo < 1 || dha < 1 || dpa < 0.07 || dpi < 1) {
          var d = Math.min(dhd, dbo, dha, dpi);
          var lb = cupola(Math.min(1, d), (x - 0.2) / 0.8, (y - 0.2) / 0.6) * pelo + bordo(d, 1, 0.08) * 0.35;
          var macchia = Math.sin(x * 5 + 1) * Math.sin(y * 6) > 0.35;
          bianco(o, lb * (macchia ? 0.85 : 1) + 0.12, hh, 0.88, d > 0.9);
          return;
        }
        // l'ombra sotto, che si stringe quando salta
        if (ell(x, y - salto, -0.05, 0.93, 0.7 * (1 - salto), 0.05) < 1 && hh < 0.5) { metti(o, 0.6, 0.6, 0.6, 0.22, 0, 1); return; }
        // il codice che si sfalda dietro di lui
        if (x < -0.6 && x > -1.3 && Math.abs(y - 0.1) < 0.6 && hh < 0.05 + 0.05 * b) { bianco(o, 0.6, hh, 0.35, 0); o[5] = 1; return; }
        nulla(o);
      }
    };
  })();

  /* ======================= LA MARGHERITA ======================= */
  var MARGHERITA = (function () {
    var b = 0, t0 = 0, N = 24, piega = 0, cade = null, ultimoColpo = 9;
    return {
      prepara: function (t, M) {
        b = M.bassi || 0; t0 = t;
        piega = Math.sin(t * 1.1) * 0.06 + Math.sin((M.passo || 0) * Math.PI) * 0.05;
        // sui colpi cade un petalo, e scende ondeggiando
        var dc = M.dalColpo == null ? 9 : M.dalColpo;
        if (dc < ultimoColpo && dc < 0.1) cade = { a: Math.random() * 6.28, t: t };
        ultimoColpo = dc;
        if (cade && t - cade.t > 3) cade = null;
      },
      pinta: function (x, y, hh, o) {
        // il petalo che cade
        if (cade) {
          var tc = t0 - cade.t, px = Math.cos(cade.a) * 0.7 + Math.sin(tc * 3) * 0.2, py = -0.18 + Math.sin(cade.a) * 0.7 + tc * 0.45;
          ruota(x, y, px, py, tc * 2, RR);
          if (ell(RR[0], RR[1], px, py, 0.2, 0.06) < 1) { metti(o, 0.95, 0.95, 0.95, 0.85 * cl(1 - tc / 3), 1); return; }
        }
        // il fiore si piega sul gambo, a tempo
        ruota(x, y, 0, 1.35, piega, RR);
        var X = RR[0], Y = RR[1];
        var dx = X, dy = Y + 0.18, r = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx);
        // il cuore: giallo, a spirale (i fiori del capolino)
        var rc = 0.27 * (1 + 0.05 * b);
        if (r < rc) {
          var q1 = Math.sin(a * 21 + r * 60 - t0 * 0.5), q2 = Math.sin(a * 13 - r * 55), pun = q1 * q2 > 0.25;
          var l = 0.6 + 0.4 * (1 - r / rc);
          metti(o, (pun ? 1 : 0.8) * l, (pun ? 0.82 : 0.55) * l, 0.08 * l, 0.95, 1); return;
        }
        // i petali: due giri; l'onda corre intorno al fiore coi bassi
        for (var giro = 0; giro < 2; giro++) {
          var rot = t0 * 0.06 + (giro ? Math.PI / N : 0);
          var aa = (a + rot) * N / (Math.PI * 2), idx = Math.floor(aa), u = aa - idx - 0.5;
          var Lp = (giro ? 0.92 : 1.02) * (1 + 0.06 * b) + 0.05 * Math.sin(idx * 3.7) + 0.06 * Math.sin(idx * 0.8 - t0 * 4) * (0.4 + b);
          if (r > rc * 0.9 && r < Lp) {
            var k = (r - rc * 0.9) / (Lp - rc * 0.9), lar = 0.46 * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.05)), 0.55);
            if (Math.abs(u) < lar) {
              var solco = Math.abs(u) < 0.045, orlo = Math.abs(u) > lar * 0.82;
              var lp = (giro ? 0.7 : 0.95) * (1 - 0.15 * k) * (solco ? 0.7 : 1) + (orlo ? 0.1 : 0);
              metti(o, lp, lp, lp * 0.98 + 0.02, giro ? 0.7 : 0.9, orlo || solco);
              return;
            }
          }
        }
        // il gambo e le foglie: verdi, fatti di codice
        if (seg(X, Y, 0, 0.2, 0, 1.35) < 0.03) { metti(o, 0.35, 1, 0.4, 0.9, 1); return; }
        var f1 = ell((X + 0.32) * Math.cos(0.55) + (Y - 0.88) * Math.sin(0.55), -(X + 0.32) * Math.sin(0.55) + (Y - 0.88) * Math.cos(0.55), 0, 0, 0.36, 0.1);
        var f2 = ell((X - 0.34) * Math.cos(-0.45) + (Y - 0.98) * Math.sin(-0.45), -(X - 0.34) * Math.sin(-0.45) + (Y - 0.98) * Math.cos(-0.45), 0, 0, 0.34, 0.09);
        if (f1 < 1 || f2 < 1) { var d = Math.min(f1, f2); var nerv = Math.abs(Math.sin((X + Y) * 40)) < 0.15; metti(o, 0.3, (0.95 - d * 0.3) * (nerv ? 1.2 : 1), 0.35, 0.85, d > 0.8 || nerv); return; }
        // il polline che vola
        if (r < 1.35 && hh < 0.012) { metti(o, 0.9, 0.85, 0.4, 0.5, 0, 1); return; }
        nulla(o);
      }
    };
  })();

  /* ======================= L'OCCHIO, da solo =======================
     L'occhio di liminal.exe (la pittura di liminal/bocca.js), grande, senza la bocca intorno.
     Guarda a scatti verso l'altezza di ogni nota, la pupilla si allarga sulle note gravi,
     sbatte le palpebre sui colpi (non tutti), e sul battere si stringe un attimo come a mettere a fuoco. */
  var OCCHIO = (function () {
    var ap = 1, pr = 1, gx = 0, gy = 0, tgx = 0, tgy = 0, chiude = 0, ult = -9, sb = -9, fuoco = 0, nUlt = 0;
    return {
      prepara: function (t, M) {
        var col = M.colpo || 0, nota = M.nota || 0;
        if (nota > 0.5 && t - ult > 0.14) { ult = t; tgx = (Math.random() - 0.5) * 0.36; tgy = (0.5 - (M.altezza == null ? 0.5 : M.altezza)) * 0.16; }
        gx += (tgx - gx) * 0.5; gy += (tgy - gy) * 0.5;
        pr += ((0.8 + 0.55 * (M.bassi || 0) + 0.3 * nota) - pr) * 0.4;
        if (col > 0.95 && t - sb > 1.2 && Math.random() < 0.3) sb = t;
        var q = (t - sb) / 0.2; chiude = q < 1 ? Math.sin(Math.PI * q) : 0;
        fuoco += ((col > 0.9 ? 1 : 0) - fuoco) * (col > 0.9 ? 0.8 : 0.15);
        ap = (0.95 - 0.12 * fuoco) * (1 - chiude);
      },
      pinta: function (x, y, hh, o) {
        var PT = window.LiminalBocca && window.LiminalBocca.pittura; if (!PT || !PT.occhio) { nulla(o); return; }
        var q = PT.occhio(x / 1.25, y / 1.25, ap, pr, hh, gx, gy);
        o[0] = q.P[0]; o[1] = q.P[1]; o[2] = q.P[2]; o[3] = q.P[3] * (q.pelle ? 0.35 : 1.1); o[4] = q.fine ? 1 : 0; o[5] = q.pelle ? 1 : 0;
      }
    };
  })();

  /* ======================= IL CUORE =======================
     Un cuore vero, di carne e codice: batte sui bassi (si stringe e si riempie), le vene pulsano
     sulle note, dall'alto escono i vasi. */
  var CUORE = (function () {
    var batte = 0, b = 0, nota = 0, t0 = 0;
    return {
      prepara: function (t, M) {
        b = M.bassi || 0; t0 = t; nota = M.nota || 0;
        var col = M.colpo || 0;
        batte += ((col > 0.9 ? 1 : 0) - batte) * (col > 0.9 ? 0.85 : 0.18);
      },
      pinta: function (x, y, hh, o) {
        var s = 1 + 0.12 * batte + 0.04 * b;   // si gonfia sul colpo, poi si sgonfia
        var X = x / (0.95 * s), Y = -(y - 0.05) / (0.95 * s) + 0.05;   // y in su, per la formula
        // i vasi: due tubi che salgono, e uno che si piega
        var dv1 = seg(x, y, -0.18, -0.55, -0.28, -1.15), dv2 = seg(x, y, 0.12, -0.6, 0.3, -1.1), dv3 = seg(x, y, 0.3, -1.1, 0.62, -1.0);
        if (dv1 < 0.1 || dv2 < 0.085 || dv3 < 0.07) {
          var dvm = Math.min(dv1 / 0.1, dv2 / 0.085, dv3 / 0.07), l = 0.5 + 0.5 * (1 - dvm);
          if (dv3 < 0.07 && dv3 / 0.07 === dvm) metti(o, 0.35 * l, 0.4 * l, 0.95 * l, 0.9, dvm > 0.75); else metti(o, 0.95 * l, 0.25 * l, 0.25 * l, 0.9, dvm > 0.75);
          return;
        }
        var X2 = X * 1.15, Y2 = Y * 1.15, a = X2 * X2 + Y2 * Y2 - 1, F = a * a * a - X2 * X2 * Y2 * Y2 * Y2;
        if (F < 0) {
          var dentro = Math.min(1, -F * 6);
          // le vene: righe scure che serpeggiano, e si accendono sulle note
          var ven = Math.abs(Math.sin(x * 9 + Math.sin(y * 7) * 1.6) * Math.sin(y * 5 - x * 3)) < 0.06;
          var luce = cupola(Math.min(1, 1 - dentro), (x + 0.3) / 0.9, (y + 0.3) / 0.9);
          if (ven) { var vl = 0.35 + 0.65 * nota; metti(o, 0.45 + 0.55 * vl, 0.08 + 0.3 * vl * vl, 0.12 + 0.3 * vl * vl, 0.95, 1); return; }
          if (ell(x, y, -0.32, -0.25, 0.14, 0.09) < 1) { metti(o, 1, 0.85, 0.85, 0.9, 1); return; }   // il lucido
          codice(o, 0.45 + 0.55 * luce + 0.25 * batte, hh, 0.88, 0.95, dentro < 0.25);
          return;
        }
        // il sangue che pulsa intorno, sui colpi
        if (F < 0.35 * batte && hh < 0.25) { metti(o, 1, 0.2, 0.15, 0.5 * batte, 0, 1); return; }
        nulla(o);
      }
    };
  })();

  /* ======================= LA FALENA =======================
     Una falena notturna con gli occhi sulle ali: le ali battono a tempo (si chiudono sul battere),
     gli occhi delle ali si accendono sulle note, le antenne vibrano. */
  var FALENA = (function () {
    var ali = 1, b = 0, nota = 0, t0 = 0, antenne = 0;
    return {
      prepara: function (t, M) {
        b = M.bassi || 0; t0 = t; nota = M.nota || 0;
        var ph = (M.passo || 0) % 1;
        ali = 0.55 + 0.45 * Math.abs(Math.cos(Math.PI * ph));   // aperte fra un battere e l'altro, chiuse sul battere
        antenne += (nota - antenne) * 0.5;
      },
      pinta: function (x, y, hh, o) {
        var ax = Math.abs(x), lato = x < 0 ? -1 : 1;
        // il corpo, peloso, a righe
        var dc = ell(x, y, 0, 0.1, 0.09, 0.55);
        if (dc < 1) { var riga = Math.sin(y * 40) > 0.3; bianco(o, (riga ? 0.45 : 0.75) * cupola(dc, x / 0.1, y), hh, 0.95, dc > 0.8); return; }
        if (ell(x, y, 0, -0.5, 0.1, 0.09) < 1) { bianco(o, 0.7, hh, 0.95, 1); return; }
        // le antenne, piumate
        for (var k = -1; k <= 1; k += 2) {
          var tx = k * 0.42, ty = -1.0 + Math.sin(t0 * 25) * 0.02 * antenne;
          if (seg(x, y, k * 0.04, -0.56, tx, ty) < 0.012 + 0.02 * CH * (Math.sin(CH * 60) > 0 ? 1 : 0.3)) { metti(o, 0.8, 0.75, 0.65, 0.8, 1); return; }
        }
        // le ali: si chiudono stringendosi verso il corpo (ax / ali)
        if (ax < 0.07) { nulla(o); return; }
        var u = ax / ali, v = y;
        var dsup = ell(u, v, 0.62, -0.22, 0.62, 0.44), dinf = ell(u, v, 0.42, 0.38, 0.4, 0.36);
        if (dsup < 1 || dinf < 1) {
          var sup = dsup < 1, d = sup ? dsup : dinf;
          // l'occhio sull'ala: anelli, la pupilla che si accende sulle note
          var eo = sup ? ell(u, v, 0.66, -0.2, 0.2, 0.2) : ell(u, v, 0.42, 0.42, 0.12, 0.12);
          if (eo < 1) {
            if (eo < 0.35) { var p = 0.35 + 0.65 * nota; metti(o, 0.1 + 0.9 * p, 0.05 + 0.25 * p, 0.05, 1, 1); return; }
            if (eo < 0.6) { metti(o, 0.15, 0.15, 0.12, 0.9, 0); return; }
            if (eo < 0.8) { metti(o, 0.35, 0.95, 0.55, 0.9, 1); return; }
            bianco(o, 0.9, hh, 0.95, 1); return;
          }
          var ven = Math.abs(Math.sin(Math.atan2(v - (sup ? -0.1 : 0.2), u) * 7)) < 0.08;
          var l = (0.35 + 0.35 * (1 - d)) * (ali < 0.7 ? 0.8 : 1) * (ven ? 0.55 : 1);
          if (d > 0.88) metti(o, 0.85 * l + 0.2, 0.8 * l + 0.2, 0.7 * l + 0.15, 0.95, 1);
          else metti(o, 0.72 * l + 0.08, 0.66 * l + 0.07, 0.6 * l + 0.05, 0.85, ven);
          return;
        }
        // la polvere delle ali, che cade quando battono
        if (y > 0 && y < 1.3 && ax < 1.1 * ali && hh < 0.03 * (1 - ali + 0.3)) { metti(o, 0.85, 0.8, 0.7, 0.45, 0, 1); return; }
        nulla(o);
      }
    };
  })();

  /* ======================= IL TESCHIO =======================
     Bianco di codice: la mascella batte i denti sulle note, nelle orbite due braci rosse che
     si accendono sui colpi; sul battere la testa scatta di lato. */
  var TESCHIO = (function () {
    var mas = 0, brace = 0, b = 0, lato = 0, t0 = 0;
    return {
      prepara: function (t, M) {
        b = M.bassi || 0; t0 = t;
        var col = M.colpo || 0, nota = M.nota || 0;
        mas += ((0.05 + 0.3 * nota) - mas) * (nota > mas ? 0.8 : 0.25);   // batte i denti sulle note
        brace += ((col > 0.9 ? 1 : 0.25 + 0.4 * b) - brace) * (col > 0.9 ? 0.9 : 0.12);
        var ph = (M.passo || 0); lato = Math.sin(Math.PI * ph) * 0.07;
      },
      pinta: function (x, y, hh, o) {
        ruota(x, y, 0, 0.3, -lato, RR); x = RR[0]; y = RR[1];
        // le orbite: nere, con la brace in fondo
        for (var k = -1; k <= 1; k += 2) {
          var dor = ell(x, y, k * 0.3, -0.12, 0.2, 0.18);
          if (dor < 1) {
            var db = ell(x, y, k * 0.3, -0.1, 0.06, 0.06);
            if (db < 1) { var l = brace * (1 - db * 0.6); metti(o, l, 0.25 * l * l, 0.1 * l * l, 0.9 * brace + 0.1, 1); return; }
            metti(o, 0.05, 0.05, 0.05, 0.2, 0); if (dor > 0.85) { bianco(o, 0.5, hh, 0.9, 1); } return;
          }
        }
        // il naso
        if (y > 0.08 && y < 0.3 && Math.abs(x) < 0.09 * (y - 0.06) / 0.24 + 0.01) { metti(o, 0.05, 0.05, 0.05, 0.2, 1); return; }
        // i denti di sopra
        var dy = 0.42, dj = 0.42 + mas;
        if (y > dy - 0.02 && y < dy + 0.1 && Math.abs(x) < 0.34) { var gap = Math.abs(((x + 0.34) / 0.085) % 1 - 0.5) > 0.42; if (gap) { metti(o, 0.1, 0.1, 0.1, 0.4, 1); return; } bianco(o, 0.9, hh, 1, 1); return; }
        // la mascella: si apre sulle note
        var dm = ell(x, y, 0, dj + 0.16, 0.42, 0.2);
        if (dm < 1 && y > dj) {
          if (y < dj + 0.1 && Math.abs(x) < 0.32) { var gap2 = Math.abs(((x + 0.32) / 0.08) % 1 - 0.5) > 0.42; if (gap2) { metti(o, 0.1, 0.1, 0.1, 0.4, 1); return; } bianco(o, 0.85, hh, 1, 1); return; }
          bianco(o, 0.4 + 0.5 * cupola(dm, x / 0.4, (y - dj) / 0.3), hh, 0.95, dm > 0.85); return;
        }
        if (y > dy + 0.1 && y < dj && Math.abs(x) < 0.34) { metti(o, 0.6, 0.05, 0.05, 0.35 * mas / 0.35, 0); return; }   // la bocca aperta, rossa dentro
        // il cranio
        var dcr = ell(x, y, 0, -0.18, 0.62, 0.62), dzi = ell(x, y, 0, 0.22, 0.48, 0.3);
        if (dcr < 1 || dzi < 1) {
          var d = Math.min(dcr, dzi), crepa = Math.abs(x - 0.18 - Math.sin(y * 12) * 0.05) < 0.012 && y < -0.3;
          if (crepa) { metti(o, 0.8, 0.1, 0.08, 0.9, 1); return; }
          bianco(o, cupola(d, x / 0.6, (y + 0.2) / 0.6), hh, 0.95, d > 0.9);
          return;
        }
        nulla(o);
      }
    };
  })();

  /* ======================= GLI ELEFANTI =======================
     Tre elefanti in fila sulle zampe lunghe e sottili (come quelli di Dali'), con un obelisco
     rosso sulla schiena: camminano a tempo (un passo a battuta), la proboscide dondola e sul
     colpo si alza, le orecchie sventolano sulle note. Sotto, il deserto e le ombre lunghe. */
  var ELEFANTI = (function () {
    var b = 0, ph = 0, nota = 0, alza = 0, t0 = 0, giro = 0;
    var E = [{ x: -1.0, s: 0.46, f: 0 }, { x: 0.05, s: 0.54, f: 0.33 }, { x: 1.05, s: 0.46, f: 0.66 }];
    return {
      prepara: function (t, M) {
        b = M.bassi || 0; ph = M.passo || 0; t0 = t;
        nota += ((M.nota || 0) - nota) * 0.5;
        var col = M.colpo || 0;
        alza += ((col > 0.9 ? 1 : 0) - alza) * (col > 0.9 ? 0.8 : 0.1);
        giro = (ph * 0.04) % 1;   // la fila avanza piano
      },
      pinta: function (x, y, hh, o) {
        var suolo = 1.12;
        for (var i = 0; i < E.length; i++) {
          var e = E[i], s = e.s, X = ((e.x + giro * 2.6 + 1.3) % 2.6) - 1.3;
          if (Math.abs(x - X) > 0.95 * s * 1.6 + 0.1) continue;
          var yb = suolo - 2.3 * s - Math.abs(Math.sin(Math.PI * (ph + e.f))) * 0.03;   // il corpo, in alto sulle zampe
          var lx = x - X, ly = y - yb;
          // l'obelisco sulla schiena: rosso, a righe di codice
          var ox = lx + 0.05 * s, oyb = -0.32 * s, oyt = -1.25 * s;
          if (ly < oyb && ly > oyt && Math.abs(ox) < 0.09 * s * (ly - oyt) / (oyb - oyt) + 0.015 * s) { codice(o, 0.9, hh, 0.85, 0.95, Math.abs(ox) > 0.06 * s * (ly - oyt) / (oyb - oyt)); return; }
          if (Math.abs(ox) < 0.16 * s && ly > oyb - 0.03 * s && ly < oyb + 0.04 * s) { metti(o, 0.9, 0.75, 0.3, 0.9, 1); return; }   // la sella d'oro
          // la proboscide: quattro pezzi che dondolano, e sul colpo si alza
          var sw = Math.sin(Math.PI * (ph + e.f) * 0.5) * 0.35, px = 0.7 * s, py = 0.05 * s, an = 1.2 + sw * 0.3 - alza * 1.6, r = 0.075 * s, hit = false;
          for (var k = 0; k < 5; k++) {
            var ln = 0.2 * s * (1 - k * 0.08), qx = px + Math.cos(an) * ln, qy = py + Math.sin(an) * ln;
            if (seg(lx, ly, px, py, qx, qy) < r) { hit = true; break; }
            px = qx; py = qy; an += 0.18 + sw * 0.25 - alza * 0.35; r *= 0.85;
          }
          if (hit) { var anelli = Math.sin((lx + ly) / s * 60) > 0.6; metti(o, anelli ? 0.35 : 0.55, anelli ? 0.35 : 0.55, anelli ? 0.34 : 0.53, 0.9, anelli); return; }
          // la zanna
          if (seg(lx, ly, 0.66 * s, 0.12 * s, 0.86 * s, 0.24 * s) < 0.025 * s) { metti(o, 1, 0.97, 0.88, 1, 1); return; }
          // l'occhio
          if (ell(lx, ly, 0.6 * s, -0.08 * s, 0.03 * s, 0.025 * s) < 1) { metti(o, 1, 0.25, 0.15, 1, 1); return; }
          // l'orecchio: sventola sulle note
          var de = ell(lx, ly, 0.42 * s, 0.0, (0.18 + 0.08 * nota) * s, 0.26 * s);
          if (de < 1) { var l = 0.4 + 0.3 * (1 - de) + (de > 0.85 ? 0.25 : 0); metti(o, l, l * 0.95, l * 0.92, 0.9, de > 0.85); return; }
          // la testa e il corpo
          var dh = ell(lx, ly, 0.55 * s, -0.02 * s, 0.24 * s, 0.24 * s), dc = ell(lx, ly, 0, 0, 0.6 * s, 0.34 * s);
          if (dh < 1 || dc < 1) {
            var d = Math.min(dh, dc), lb = cupola(d, lx / (0.6 * s), ly / (0.34 * s)), pieghe = Math.sin(lx / s * 40 + Math.sin(ly / s * 20)) > 0.85;
            var g = (0.42 + 0.55 * lb) * (pieghe ? 0.72 : 1) + (d > 0.9 ? 0.25 : 0);
            metti(o, g, g * 0.96, g * 0.92, 0.92, d > 0.9 || pieghe); return;
          }
          // la coda
          if (seg(lx, ly, -0.58 * s, -0.05 * s, -0.68 * s + Math.sin(t0 * 4 + i) * 0.04 * s, 0.35 * s) < 0.018 * s) { metti(o, 0.5, 0.5, 0.48, 0.85, 1); return; }
          // le zampe lunghe e sottili, col ginocchio; un passo a battuta, alternate
          var ZX = [-0.38, -0.2, 0.22, 0.4];
          for (var z = 0; z < 4; z++) {
            var fase = Math.PI * (ph + e.f) + (z % 2 ? Math.PI : 0) + (z > 1 ? Math.PI / 2 : 0);
            var ax = ZX[z] * s, ay = 0.25 * s, fx = ax + Math.sin(fase) * 0.16 * s, fy = suolo - yb - Math.max(0, Math.cos(fase)) * 0.05;
            var kx = (ax + fx) / 2 + 0.05 * s, ky = (ay + fy) / 2;
            if (seg(lx, ly, ax, ay, kx, ky) < 0.03 * s + 0.006 || seg(lx, ly, kx, ky, fx, fy) < 0.024 * s + 0.006) { metti(o, 0.6, 0.6, 0.57, 0.95, 1); return; }
            if (ell(lx, ly, fx, fy, 0.045 * s, 0.02 * s) < 1) { metti(o, 0.5, 0.5, 0.48, 0.9, 1); return; }
          }
          // l'ombra lunga sulla sabbia
          if (y > suolo && y < suolo + 0.06 && x > X - 0.2 && x < X + 1.2 * s + 0.6 && hh < 0.6) { metti(o, 0.25, 0.18, 0.1, 0.4, 0, 1); return; }
        }
        // il deserto: la sabbia, una riga di codice ocra
        if (y > suolo && y < suolo + 0.14) { var sab = 0.35 + 0.3 * Math.sin(x * 9 + y * 30); metti(o, 0.85 * sab + 0.1, 0.6 * sab + 0.05, 0.25 * sab, 0.45 + 0.2 * b, 0, 1); return; }
        nulla(o);
      }
    };
  })();

  window.RKFigure = {
    lampadine: ballerini('lampadina'), margherite: ballerini('margherita'), corteo: ballerini('misto', 7),
    ragno: RAGNO, lumaca: LUMACA, carro: CARRO, coniglio: CONIGLIO, margherita: MARGHERITA,
    occhio: OCCHIO, cuore: CUORE, falena: FALENA, teschio: TESCHIO, elefanti: ELEFANTI
  };
})();
