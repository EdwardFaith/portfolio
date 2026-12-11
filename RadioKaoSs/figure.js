/* ============================================================
   Radio KaOsS live — LE FIGURE. Quello in cui la bocca si trasmuta,
   sui colpi della musica: il ragno sulla tela, il diavolo, la lumaca,
   il carro armato, il coniglio, la margherita. Sono dipinte a formule,
   come la bocca di liminal.exe: per ogni casella dello schermo
   rispondono «di che colore sei qui, e quanto forte» — e il volto
   (volto.js) ci mette sopra un simbolo di codice.

   Coordinate: x a destra, y in giu', la figura sta fra -1.3 e 1.3.
   Ogni figura ha:
     prepara(t, M)            una volta per fotogramma (le zampe, le corna,
                              quello che si muove col ritmo: M.bassi,
                              M.sillaba, M.colpo, M.alti)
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
  // una cupola: la luce che viene da in alto a sinistra
  function cupola(d, dx, dy) { return cl(0.3 + 0.55 * (1 - d * d) - dx * 0.22 - dy * 0.28); }

  /* ======================= IL RAGNO, sulla tela ======================= */
  var RAGNO = (function () {
    var L = [];   // le zampe: [ax, ay, kx, ky, fx, fy] (attacco, ginocchio, piede)
    var b = 0, v = 0, col = 0;
    for (var i = 0; i < 8; i++) L.push([0, 0, 0, 0, 0, 0]);
    var TH = [-0.95, -0.35, 0.3, 0.85];
    var OCC = [[-0.09, 0.2, 0.05], [0.07, 0.2, 0.05], [-0.16, 0.26, 0.028], [0.14, 0.26, 0.028], [-0.03, 0.28, 0.025], [0.01, 0.15, 0.022]];
    return {
      prepara: function (t, M) {
        b = M.bassi || 0; v = M.sillaba || 0; col = M.colpo || 0;
        for (var i = 0; i < 8; i++) {
          var lato = i < 4 ? 1 : -1, k = i % 4;
          var th = TH[k] + Math.sin(t * 5.5 + k * 1.7 + (lato > 0 ? 0 : 2.2)) * (0.05 + 0.1 * b);
          var c = Math.cos(th) * lato, s = Math.sin(th);
          var ax = 0.02 * lato, ay = 0.1;
          var kx = ax + c * 0.5, ky = ay + s * 0.42 - 0.34 - 0.08 * b;
          var fx = kx + c * 0.55, fy = ky + s * 0.5 + 0.5;
          var Z = L[i]; Z[0] = ax; Z[1] = ay; Z[2] = kx; Z[3] = ky; Z[4] = fx; Z[5] = fy;
        }
      },
      pinta: function (x, y, hh, o) {
        // gli occhi: rossi, lucidi
        var occ = OCC;
        for (var e = 0; e < occ.length; e++) {
          var de = ell(x, y, occ[e][0], occ[e][1], occ[e][2], occ[e][2]);
          if (de < 1) { if (de < 0.35) metti(o, 1, 0.95, 0.9, 1, 1); else if (de < 0.75) metti(o, 0.95, 0.12, 0.08, 1, 1); else metti(o, 0.2, 0.6, 0.35, 0.9, 1); return; }
        }
        // le zanne: si aprono con la voce
        for (var z = -1; z <= 1; z += 2) {
          var dz = seg(x, y, z * 0.06, 0.34, z * (0.08 + 0.05 * v), 0.52);
          if (dz < 0.028) { metti(o, 1, 0.35, 0.25, 0.9, 1); return; }
        }
        // il cefalotorace
        var dc = ell(x, y, -0.01, 0.12, 0.29, 0.26);
        if (dc < 1) { var lc = cupola(dc, (x + 0.01) / 0.29, (y - 0.12) / 0.26); var riga = Math.abs(Math.sin(Math.atan2(y - 0.12, x + 0.01) * 6)) < 0.18; codice(o, lc * (riga ? 0.7 : 1), hh, riga ? 0.6 : 0.2, 0.9, dc > 0.85); return; }
        // l'addome, gonfio, coi segni
        var ab = 1 + 0.05 * b;
        var da = ell(x, y, 0.3, -0.38, 0.46 * ab, 0.55 * ab);
        if (da < 1) {
          var la = cupola(da, (x - 0.3) / 0.46, (y + 0.38) / 0.55);
          var segno = Math.sin((y + 0.38) * 12 + Math.sin((x - 0.3) * 6) * 1.5) > 0.55 && Math.abs(x - 0.3) < 0.28;
          codice(o, la, hh, segno ? 0.85 : 0.25, 0.9, da > 0.88); return;
        }
        // le zampe: due segmenti, le giunture rosse, i peli
        for (var i = 0; i < 8; i++) {
          var Z = L[i];
          var d1 = seg(x, y, Z[0], Z[1], Z[2], Z[3]), h1 = CH;
          if (d1 < 0.045) { var g1 = h1 > 0.9; codice(o, 0.85 - d1 * 6, hh, g1 ? 0.9 : 0.3, 0.85, g1); return; }
          var d2 = seg(x, y, Z[2], Z[3], Z[4], Z[5]), h2 = CH;
          var r2 = 0.04 - 0.028 * h2;
          if (d2 < r2) { var g2 = h2 > 0.88 || h2 < 0.06; codice(o, 0.85 - d2 * 8, hh, g2 ? 0.9 : 0.3, 0.85, g2); return; }
          if (d2 < r2 + 0.025 && hh < 0.18) { metti(o, 0.3, 0.8, 0.45, 0.35, 0); return; }   // i peli
        }
        // la tela: raggi e giri, fatta di cifre
        var r = Math.sqrt(x * x + y * y), a = Math.atan2(y, x);
        if (r > 1.45) { nulla(o); return; }
        var sett = Math.PI * 2 / 12, am = ((a % sett) + sett) % sett;
        var rp = r * Math.cos(sett / 2) / Math.cos(am - sett / 2);
        var raggio = Math.min(am, sett - am) * r < 0.012, giro = ((rp / 0.21) % 1) < 0.08 && r > 0.08;
        if (raggio || giro) { metti(o, 0.25, 0.7 + 0.2 * col, 0.4, 0.32 + 0.3 * col * (1 - r / 1.45), 0, 1); return; }
        nulla(o);
      }
    };
  })();

  /* ======================= IL DIAVOLO ======================= */
  var DIAVOLO = (function () {
    var CORNO = [[-0.2, -0.62, 0.13], [-0.42, -0.88, 0.12], [-0.72, -0.92, 0.11], [-0.93, -0.72, 0.1], [-0.92, -0.48, 0.085], [-0.74, -0.38, 0.07], [-0.95, -0.36, 0.05], [-1.25, -0.42, 0.02]];
    var v = 0, b = 0, t0 = 0, col = 0;
    function corno(x, y) {   // la distanza dal corno sinistro (x gia' specchiata), e la lunghezza lungo il corno
      var best = 9, sL = 0;
      for (var i = 0; i < CORNO.length - 1; i++) {
        var A = CORNO[i], B = CORNO[i + 1], d = seg(x, y, A[0], A[1], B[0], B[1]);
        var r = A[2] + (B[2] - A[2]) * CH, dd = d - r;
        if (dd < best) { best = dd; sL = i + CH; }
      }
      CH = sL; return best;
    }
    return {
      prepara: function (t, M) { v = M.sillaba || 0; b = M.bassi || 0; t0 = t; col = M.colpo || 0; },
      pinta: function (x, y, hh, o) {
        var ax = Math.abs(x);
        // gli occhi: brace
        var deo = ell(x, y + (ax - 0.12) * 0.25, x < 0 ? -0.13 : 0.13, -0.27, 0.075, 0.032);
        if (deo < 1) { metti(o, 1, 0.25 + 0.5 * (1 - deo), 0.12, 1, 1); return; }
        if (deo < 2.2 && ax < 0.3) { metti(o, 1, 0.18, 0.08, 0.5 * (1 - (deo - 1) / 1.2), 1); return; }
        // la bocca: il ghigno si apre con la voce, i denti, le zanne
        var my = 0.04 + 0.9 * x * x, hb = (0.03 + 0.09 * v) * cl(1 - (x / 0.22) * (x / 0.22));
        if (ax < 0.22 && Math.abs(y - my) < hb + 0.035) {
          var dentro = Math.abs(y - my) < hb;
          var dente = ((x + 0.22) / 0.44 * 11) % 1 < 0.75, zanna = Math.abs(ax - 0.1) < 0.025;
          if (!dentro || (zanna && Math.abs(y - my) > hb * 0.2)) { metti(o, 1, 0.82, 0.7, dente ? 1 : 0.3, 1); return; }
          metti(o, 0.5, 0.05, 0.03, 0.55, 1); return;
        }
        // la testa: stretta al mento, le orecchie a punta
        var hy = y + 0.22, rxh = 0.31 * (hy > 0 ? (1 - 0.5 * cl(hy / 0.45)) : 1);
        var dh = ell(x, y, 0, -0.22, rxh, 0.46);
        var dor = seg(ax, y, 0.28, -0.22, 0.46, -0.45);
        if (dh < 1 || dor < 0.04 * (1 - CH * 0.8)) {
          var lh = cupola(Math.min(1, dh), x / 0.31, (y + 0.22) / 0.46);
          var ciglio = Math.abs(y - (-0.33 + ax * 0.25)) < 0.02 && ax < 0.24;
          var ruga = Math.abs(Math.sin(x * 26 + y * 4)) < 0.1 && y > -0.18;
          metti(o, (0.9 * lh + 0.08) * (ciglio || ruga ? 0.45 : 1), 0.22 * lh, 0.16 * lh, 0.85, dh > 0.9 || ciglio);
          return;
        }
        // le corna: a spirale, a anelli
        var dk = corno(-ax, y), sk = CH;
        if (dk < 0) { var anello = (sk * 4.5) % 1 < 0.35; var lk = 0.55 + 0.4 * (1 + dk * 8); metti(o, (0.75 * lk + 0.1) * (anello ? 0.55 : 1), 0.32 * lk, 0.25 * lk, 0.9, anello); return; }
        // il collo e le spalle: muscoli fatti di righe
        var dcol = seg(x, y, 0, 0.12, 0, 0.5);
        var ds = ell(x, y, 0, 0.92, 1.05, 0.58);
        if (dcol < 0.17 || ds < 1) {
          var musc = Math.sin(x * 9) * Math.sin(y * 7 + x * 2) > 0.45;
          var ls = cl(0.75 - 0.35 * Math.min(1, ds) - y * 0.1);
          metti(o, (0.85 * ls + 0.06) * (musc ? 1.2 : 0.8), 0.2 * ls, 0.14 * ls, 0.75, ds > 0.92);
          return;
        }
        // le fiamme, intorno: tremano coi bassi
        var r = Math.sqrt(x * x + (y + 0.2) * (y + 0.2));
        if (r < 1.45 && y < 0.75) {
          var n = Math.sin(x * 7 + t0 * 3) * Math.sin(y * 9 - t0 * 6) + Math.sin((x + y) * 5 - t0 * 4) * 0.5;
          if (n > 0.55 - 0.35 * b && hh < 0.7) { metti(o, 1, 0.42, 0.12, (0.25 + 0.4 * b + 0.3 * col) * cl(1.45 - r), 0, 1); return; }
        }
        nulla(o);
      }
    };
  })();

  /* ======================= LA LUMACA ======================= */
  var LUMACA = (function () {
    var b = 0, t0 = 0, v = 0;
    return {
      prepara: function (t, M) { b = M.bassi || 0; t0 = t; v = M.sillaba || 0; },
      pinta: function (x, y, hh, o) {
        // gli occhi in cima alle antenne, e le antenne: si allungano coi bassi, oscillano
        var l = 1 + 0.12 * b;
        var e1x = 0.92 + Math.sin(t0 * 1.3) * 0.05, e1y = -0.78 * l, e2x = 1.2 + Math.sin(t0 * 1.1 + 1) * 0.06, e2y = -0.68 * l;
        var de1 = ell(x, y, e1x, e1y, 0.055, 0.055), de2 = ell(x, y, e2x, e2y, 0.05, 0.05);
        if (de1 < 1 || de2 < 1) { var dd = Math.min(de1, de2); metti(o, dd < 0.4 ? 0.05 : 0.7, dd < 0.4 ? 0.1 : 1, dd < 0.4 ? 0.06 : 0.75, 1, 1); return; }
        var da1 = seg(x, y, 0.9, -0.12, e1x, e1y), da2 = seg(x, y, 1.02, -0.12, e2x, e2y);
        if (da1 < 0.03 + 0.015 * (1 - CH) || da2 < 0.028) { codice(o, 0.85, hh, 0.35, 0.9, 1); return; }
        var dt1 = seg(x, y, 1.12, 0.0, 1.32, 0.12 + Math.sin(t0 * 2) * 0.02);
        if (dt1 < 0.022) { codice(o, 0.8, hh, 0.3, 0.85, 1); return; }
        // la conchiglia: la spirale, a bande rosse e verdi
        var sx = x + 0.3, sy = y + 0.12, r = Math.sqrt(sx * sx + sy * sy);
        if (r < 0.7) {
          var a = Math.atan2(sy, sx);
          var q = Math.log(r + 0.012) / 0.42 - a / (Math.PI * 2);
          var solco = ((q % 1) + 1) % 1 < 0.1;
          var banda = Math.floor(q) % 2 === 0;
          var lr = cupola(r / 0.7, sx / 0.7, sy / 0.7) * (solco ? 0.35 : 1);
          var rigo = Math.abs(Math.sin(a * 40)) < 0.25;
          codice(o, lr * (rigo ? 1.15 : 1), hh, banda ? 0.75 : 0.18, 0.92, solco);
          return;
        }
        // la testa, il collo, il piede ondulato
        var dhd = ell(x, y, 1.0, -0.05, 0.2, 0.17), dn = seg(x, y, 0.5, 0.32, 0.95, -0.02);
        var fondo = 0.62 + 0.035 * Math.sin(x * 11 - t0 * 2.5);
        var piede = x > -1.0 && x < 1.08 && y > 0.3 - 0.06 * cl((x + 1) * 2) && y < fondo && !(x < -0.2 && y < 0.38);
        if (dhd < 1 || dn < 0.21 || piede) {
          var squame = Math.sin(x * 38) * Math.sin(y * 38) > 0.3;
          var lp = cl(0.75 - (y - 0.3) * 0.6 + (dhd < 1 ? 0.15 : 0));
          var bordo = piede && fondo - y < 0.04;
          codice(o, lp * (squame ? 1 : 0.7) + (bordo ? 0.4 : 0), hh, 0.22, 0.85, bordo || squame);
          return;
        }
        // la scia: il codice che resta per terra
        if (y > 0.6 && y < 0.72 && x > -1.3 && x < 0.9 && hh < 0.3) { codice(o, 0.5, hh, 0.4, 0.3, 0); o[5] = 1; return; }
        nulla(o);
      }
    };
  })();

  /* ======================= IL CARRO ARMATO ======================= */
  var CARRO = (function () {
    var b = 0, t0 = 0, col = 0, rinculo = 0;
    function box(x, y, cx, cy, hx, hy, r) { var qx = Math.abs(x - cx) - hx + r, qy = Math.abs(y - cy) - hy + r; var ox = Math.max(qx, 0), oy = Math.max(qy, 0); return Math.sqrt(ox * ox + oy * oy) + Math.min(Math.max(qx, qy), 0) - r; }
    return {
      prepara: function (t, M) { b = M.bassi || 0; t0 = t; col = M.colpo || 0; rinculo += ((col > 0.9 ? 1 : 0) - rinculo) * (col > 0.9 ? 0.8 : 0.08); },
      pinta: function (x, y, hh, o) {
        // la vampata del colpo, davanti alla bocca del cannone
        var mx = -1.3 + 0.1 * rinculo, my = -0.46;
        if (rinculo > 0.4) { var dv = ell(x, y, mx - 0.18, my - 0.03, 0.2 * rinculo, 0.1 * rinculo); if (dv < 1) { metti(o, 1, 0.75, 0.3, 1 - dv * 0.5, 1); return; } }
        // il cannone: rincula sui colpi
        var rc = 0.08 * rinculo;
        var dcan = seg(x, y, -0.25 + rc, -0.2, mx + rc * 0.2, my);
        if (dcan < 0.055 || (CH > 0.95 && dcan < 0.075)) { var colonna = ((x * 18) % 1 + 1) % 1 < 0.15; codice(o, 0.8 - dcan * 4, hh, colonna ? 0.9 : 0.25, 0.9, CH > 0.92); return; }
        // la mitragliatrice, l'antenna, il portello
        if (seg(x, y, 0.2, -0.45, -0.15, -0.5) < 0.018) { codice(o, 0.8, hh, 0.2, 0.85, 1); return; }
        if (seg(x, y, 0.62, -0.36, 0.66, -1.25) < 0.008) { codice(o, 0.9, hh, 0.5, 0.7, 1); return; }
        var dp = ell(x, y, 0.32, -0.42, 0.1, 0.05);
        if (dp < 1) { codice(o, 0.9 - dp * 0.4, hh, 0.3, 0.9, 1); return; }
        // la torretta
        var dtu = box(x, y, 0.08, -0.2, 0.44, 0.17, 0.08);
        if (dtu < 0) { var lt = cl(0.85 + dtu * 2 - (y + 0.2) * 0.8); var rivetto = Math.sin(x * 40) * Math.sin(y * 40) > 0.85; var col2 = ((x * 18) % 1 + 1) % 1 < 0.14; codice(o, lt * (rivetto ? 1.3 : 1), hh, col2 ? 0.9 : 0.22, 0.9, dtu > -0.025 || rivetto); return; }
        // le ruote, dentro il cingolo: girano coi bassi
        var cing = box(x, y, 0, 0.52, 1.05, 0.2, 0.18);
        if (cing < 0) {
          for (var k = 0; k < 6; k++) {
            var wx = -0.75 + k * 0.3, dw = ell(x, y, wx, 0.55, 0.13, 0.13);
            if (dw < 1) { var raggi = Math.sin(Math.atan2(y - 0.55, x - wx) * 6 + t0 * (3 + 6 * b)) > 0.6; codice(o, (dw > 0.8 ? 1 : 0.55) * (raggi ? 1.2 : 0.8), hh, 0.3, 0.9, dw > 0.8 || dw < 0.25); return; }
          }
          var maglia = (((x + t0 * (0.25 + 0.5 * b)) * 12) % 1 + 1) % 1 < 0.3;
          var esterno = cing > -0.05;
          codice(o, esterno ? (maglia ? 0.85 : 0.45) : 0.35, hh, 0.35, esterno ? 0.9 : 0.6, esterno);
          return;
        }
        // lo scafo: il davanti inclinato
        if (y > -0.04 && y < 0.36 && x > -1.0 + (0.36 - y) * 0.55 && x < 1.02 - (0.36 - y) * 0.25) {
          var lh = cl(0.8 - (y + 0.04) * 0.6);
          var col3 = ((x * 18) % 1 + 1) % 1 < 0.13, piastra = ((x + 1) * 3.2) % 1 < 0.03;
          codice(o, lh * (piastra ? 0.5 : 1), hh, col3 ? 0.88 : 0.2, 0.88, piastra);
          return;
        }
        // il codice che cola intorno
        if (hh < 0.025 && Math.abs(x) < 1.3 && y < 0.8 && y > -1.0) { codice(o, 0.6, hh, 0.3, 0.3, 0); o[5] = 1; return; }
        nulla(o);
      }
    };
  })();

  /* ======================= IL CONIGLIO ======================= */
  var CONIGLIO = (function () {
    var b = 0, t0 = 0, col = 0, scatto = 0;
    return {
      prepara: function (t, M) { b = M.bassi || 0; t0 = t; col = M.colpo || 0; scatto += ((col > 0.9 ? 1 : 0) - scatto) * (col > 0.9 ? 0.9 : 0.1); },
      pinta: function (x, y, hh, o) {
        var pelo = 0.75 + 0.25 * Math.sin(x * 34 + y * 9 + Math.sin(y * 13) * 2);   // il verso del pelo
        // l'occhio: grande, scuro, lucido
        var deo = ell(x, y, 0.6, -0.18, 0.06, 0.065);
        if (deo < 1) { if (ell(x, y, 0.585, -0.2, 0.018, 0.018) < 1) metti(o, 1, 1, 1, 1, 1); else if (deo < 0.55) metti(o, 0.03, 0.05, 0.03, 0.3, 1); else metti(o, 0.85, 0.45, 0.25, 1, 1); return; }
        // il naso, i baffi
        if (ell(x, y, 0.84, -0.04, 0.04, 0.03) < 1) { metti(o, 0.9, 0.45, 0.4, 0.95, 1); return; }
        for (var w = 0; w < 6; w++) {
          var wa = -0.35 + w * 0.14 + Math.sin(t0 * 3 + w) * 0.03 * (1 + b);
          if (seg(x, y, 0.8, 0.0, 0.8 + Math.cos(wa) * 0.55, 0.0 + Math.sin(wa) * 0.55) < 0.006) { metti(o, 0.75, 1, 0.8, 0.7, 1); return; }
        }
        // le orecchie: ritte, scattano sui colpi; dentro sono rosse
        var tw = 0.08 * scatto;
        var o1 = seg(x, y, 0.4, -0.38, 0.3 - tw, -1.08), h1 = CH;
        var o2 = seg(x, y, 0.56, -0.38, 0.64 + tw * 0.5, -1.02), h2 = CH;
        var r1 = 0.11 * Math.sin(Math.PI * (0.15 + 0.85 * h1)) + 0.02, r2 = 0.095 * Math.sin(Math.PI * (0.15 + 0.85 * h2)) + 0.02;
        if (o1 < r1 || o2 < r2) {
          var dentro = (o1 < r1 && o1 < r1 * 0.55) || (o2 < r2 && o2 < r2 * 0.5);
          if (dentro) metti(o, 0.95, 0.42, 0.3, 0.85, 0); else codice(o, 0.85 * pelo, hh, 0.12, 0.9, (o1 > r1 * 0.85 && o1 < r1) || (o2 > r2 * 0.85 && o2 < r2));
          return;
        }
        // la testa, il corpo, le zampe, la coda
        var dhd = ell(x, y, 0.5, -0.14, 0.33 + 0.02 * b, 0.3);
        var dbo = ell(x, y, -0.15, 0.35, 0.68 + 0.03 * b, 0.52);
        var dha = ell(x, y, -0.38, 0.52, 0.36, 0.32);
        var dpa = seg(x, y, 0.36, 0.45, 0.47, 0.85), dpi = ell(x, y, -0.12, 0.84, 0.32, 0.07);
        var dco = ell(x, y, -0.84, 0.24, 0.15, 0.15);
        if (dco < 1) { metti(o, 0.75, 1, 0.78, 0.8 + 0.2 * (1 - dco), dco > 0.7); return; }
        if (dhd < 1 || dbo < 1 || dha < 1 || dpa < 0.07 || dpi < 1) {
          var d = Math.min(dhd, dbo, dha, dpi);
          var lb = cupola(Math.min(1, d), (x - 0.2) / 0.8, (y - 0.2) / 0.6) * pelo;
          var macchia = Math.sin(x * 5 + 1) * Math.sin(y * 6) > 0.35;
          codice(o, lb + 0.08, hh, macchia ? 0.45 : 0.12, 0.88, d > 0.9);
          return;
        }
        // il codice che si sfalda dietro di lui
        if (x < -0.6 && x > -1.3 && Math.abs(y - 0.1) < 0.6 && hh < 0.05 + 0.05 * b) { codice(o, 0.6, hh, 0.3, 0.35, 0); o[5] = 1; return; }
        nulla(o);
      }
    };
  })();

  /* ======================= LA MARGHERITA ======================= */
  var MARGHERITA = (function () {
    var b = 0, t0 = 0, N = 24;
    return {
      prepara: function (t, M) { b = M.bassi || 0; t0 = t; },
      pinta: function (x, y, hh, o) {
        var cx = 0, cy = -0.18, dx = x - cx, dy = y - cy, r = Math.sqrt(dx * dx + dy * dy), a = Math.atan2(dy, dx);
        // il cuore: giallo, a spirale (i fiori del capolino)
        var rc = 0.27 * (1 + 0.04 * b);
        if (r < rc) {
          var q1 = Math.sin(a * 21 + r * 60), q2 = Math.sin(a * 13 - r * 55), pun = q1 * q2 > 0.25;
          var l = 0.6 + 0.4 * (1 - r / rc);
          metti(o, (pun ? 1 : 0.8) * l, (pun ? 0.82 : 0.55) * l, 0.08 * l, 0.95, 1); return;
        }
        // i petali: due giri, si allungano coi bassi, ruotano piano
        for (var giro = 0; giro < 2; giro++) {
          var rot = t0 * 0.06 + (giro ? Math.PI / N : 0);
          var aa = (a + rot) * N / (Math.PI * 2), idx = Math.floor(aa), u = aa - idx - 0.5;
          var Lp = (giro ? 0.92 : 1.02) * (1 + 0.06 * b) + 0.05 * Math.sin(idx * 3.7);
          if (r > rc * 0.9 && r < Lp) {
            var k = (r - rc * 0.9) / (Lp - rc * 0.9), lar = 0.46 * Math.pow(Math.sin(Math.PI * Math.min(1, k * 1.05)), 0.55);
            if (Math.abs(u) < lar) {
              var solco = Math.abs(u) < 0.045, bordo = Math.abs(u) > lar * 0.82;
              var lp = (giro ? 0.7 : 0.95) * (1 - 0.15 * k) * (solco ? 0.7 : 1);
              metti(o, lp, lp, lp * 0.98 + 0.02, giro ? 0.7 : 0.9, bordo || solco);
              return;
            }
          }
        }
        // il gambo e le foglie: verdi, fatti di codice
        if (seg(x, y, 0, 0.2, -0.05 + Math.sin(t0 * 0.8) * 0.02, 1.35) < 0.03) { metti(o, 0.35, 1, 0.4, 0.9, 1); return; }
        var f1 = ell((x + 0.32) * Math.cos(0.55) + (y - 0.88) * Math.sin(0.55), -(x + 0.32) * Math.sin(0.55) + (y - 0.88) * Math.cos(0.55), 0, 0, 0.36, 0.1);
        var f2 = ell((x - 0.34) * Math.cos(-0.45) + (y - 0.98) * Math.sin(-0.45), -(x - 0.34) * Math.sin(-0.45) + (y - 0.98) * Math.cos(-0.45), 0, 0, 0.34, 0.09);
        if (f1 < 1 || f2 < 1) { var d = Math.min(f1, f2); metti(o, 0.3, 0.95 - d * 0.3, 0.35, 0.85, d > 0.8); return; }
        // il polline che vola
        if (r < 1.35 && hh < 0.012) { metti(o, 0.9, 0.85, 0.4, 0.5, 0, 1); return; }
        nulla(o);
      }
    };
  })();

  window.RKFigure = { ragno: RAGNO, diavolo: DIAVOLO, lumaca: LUMACA, carro: CARRO, coniglio: CONIGLIO, margherita: MARGHERITA };
})();
