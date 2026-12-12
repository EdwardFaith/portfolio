/* ============================================================
   liminal.exe — la storia fatta di caratteri, sotto le otto porte.
   Solo immagine: nessuna scritta, nessun nome. Scendendo, dopo
   «Le porte sono otto», i disegni di EB (le bozze 05-09) si
   ricompongono coi caratteri, come un'incisione: ogni figura e'
   disegnata in una maschera piccola (una casella per carattere),
   con luci e ombre; poi ogni casella diventa un segno, dal piu'
   leggero (.) al piu' pieno (@), e i bordi diventano / \ | -.
   Il verde e' quello del terminale; piu' il programma si guasta
   (C) piu' si macchia del rosso di liminal e le righe si strappano.
     05 · il ragno risale verso il cielo (contro lo scorrimento)
     06 · la sagoma nera prende un coniglio, nel tunnel del bosco
     07 · il coniglio prende il volo
     08 · il coniglio viene preso dal ragno, nella tela
     09 · il loop eterno: sagoma, coniglio, volo, ragno, e daccapo
     10 · il bambino con le ali vola verso il sole, brucia, cade nel mare; la spiaggia; torna sagoma, e daccapo (06)
   Ogni sezione e' lunga; la scena sta ferma (sticky) e va avanti
   con lo scorrimento. Il colore nella maschera dice cos'e' una
   cosa: verde = bosco, tela, stelle lontane; bianco = luce
   (coniglio, ragno, luna); rosso = gli occhi; blu = il nero pieno
   (la sagoma: un buco nel disegno).
   Lo usa avvio.js:  LiminalStoria.avvia({ L, sezioni, guasto, calmo })
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalStoria) return;

  var FONT = 'Consolas,"Lucida Console","Courier New",monospace';
  var CSS = '#liminal canvas.storia,#liminal canvas.storia-luce{position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}' +
    // il bagliore del fosforo: la stessa immagine, piccola, sfocata e accesa, sommata sopra
    '#liminal canvas.storia-luce{filter:blur(7px) brightness(1.8) saturate(1.4);opacity:.6;mix-blend-mode:screen}';

  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, p) { return a + (b - a) * p; }
  function easeIO(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function tratto(p, a, b) { return cl((p - a) / (b - a)); }   // quanto e' avanti p fra a e b
  function rng(s) { return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function caso(n) { var v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }

  /* ---------------- la maschera: colori, luci, ombre ---------------- */
  var MV = '0,255,0', MB = '255,255,255', MR = '255,0,0', MN = '0,0,255', ML = '0,255,255';   // ML: il lontano (blu-verde freddo)
  function tinta(c, k, a) { var s = 'rgba(' + k + ',' + a + ')'; c.fillStyle = s; c.strokeStyle = s; }
  function linea(c, x1, y1, x2, y2) { c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); }
  function disco(c, x, y, r) { c.beginPath(); c.arc(x, y, Math.max(0.1, r), 0, 6.2832); c.fill(); }
  function ovale(c, x, y, rx, ry, rot) { c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot || 0, 0, 6.2832); c.fill(); }
  function sfuma(c, x1, y1, x2, y2, k, a1, a2) {
    var g = c.createLinearGradient(x1, y1, x2, y2);
    g.addColorStop(0, 'rgba(' + k + ',' + a1 + ')'); g.addColorStop(1, 'rgba(' + k + ',' + a2 + ')');
    return g;
  }
  function alone(c, x, y, r, k, a) {   // una luce tonda che sfuma
    var g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + k + ',' + a + ')'); g.addColorStop(1, 'rgba(' + k + ',0)');
    c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
  }
  // togliere luce: le ombre, le nervature, il buio intorno a una figura che la stacca dal fondo
  function buca(c, fn) { var o = c.globalCompositeOperation; c.globalCompositeOperation = 'destination-out'; fn(); c.globalCompositeOperation = o; }
  function buio(c, x, y, r, a) { buca(c, function () { alone(c, x, y, r, '0,0,0', a); }); }

  /* ---------------- il ragno ---------------- */
  // le zampe del lato destro: ginocchio, caviglia, piede (unita' di s; la testa e' verso -y)
  var ZAMPE = [
    [[0.26, -0.38], [0.36, -0.7], [0.4, -0.98]],
    [[0.4, -0.24], [0.66, -0.34], [0.88, -0.42]],
    [[0.42, 0.0], [0.7, 0.14], [0.9, 0.3]],
    [[0.32, 0.22], [0.46, 0.56], [0.54, 0.92]]
  ];
  function ragno(c, x, y, s, ang, t, passo, L1) {
    var dett = s > 70, k, j, lato, i;
    c.save(); c.translate(x, y); c.rotate(ang || 0);
    buio(c, 0, s * 0.1, s * 1.2, 0.8);
    c.lineCap = 'round'; c.lineJoin = 'round';
    for (lato = -1; lato <= 1; lato += 2) for (i = 0; i < 4; i++) {
      var w = Math.sin(t * 9 + i * 1.7 + lato * 1.3) * 0.06 * passo;
      var P = [[lato * s * 0.1, -s * 0.08 + i * s * 0.055]];
      for (j = 0; j < 3; j++) { var q = ZAMPE[i][j]; P.push([lato * (q[0] + w * (j + 1) * 0.25) * s, (q[1] + w * (j ? 1 : 0.3)) * s]); }
      for (j = 0; j < 3; j++) {
        var a = P[j], b = P[j + 1], lw = Math.max(L1 * 0.7, s * (0.05 - j * 0.013));
        tinta(c, MB, 0.9 - j * 0.14); c.lineWidth = lw; linea(c, a[0], a[1], b[0], b[1]);
        if (dett) {   // i peli, di qua e di la'
          var dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), nx = -dy / len, ny = dx / len, n = Math.floor(len / (s * 0.065)), hl = s * 0.045;
          tinta(c, MB, 0.5); c.lineWidth = Math.max(L1 * 0.28, s * 0.007);
          for (k = 1; k < n; k++) { var f = k / n, px = a[0] + dx * f, py = a[1] + dy * f, sg = k % 2 ? 1 : -1; linea(c, px, py, px + nx * sg * hl + dx / len * hl * 0.6, py + ny * sg * hl + dy / len * hl * 0.6); }
        }
        tinta(c, MB, 1); disco(c, b[0], b[1], lw * 0.62);   // il giunto
      }
    }
    tinta(c, MB, 0.8); c.lineWidth = Math.max(L1 * 0.6, s * 0.03);   // i pedipalpi
    for (lato = -1; lato <= 1; lato += 2) { c.beginPath(); c.moveTo(lato * s * 0.06, -s * 0.2); c.lineTo(lato * s * 0.13, -s * 0.32); c.lineTo(lato * s * 0.08, -s * 0.41); c.stroke(); }
    // l'addome: la luce in alto, il disegno a frecce sul dorso
    var g = c.createRadialGradient(-s * 0.08, s * 0.22, s * 0.02, 0, s * 0.36, s * 0.43);
    g.addColorStop(0, 'rgba(255,255,255,.9)'); g.addColorStop(0.55, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,.2)');
    c.fillStyle = g; ovale(c, 0, s * 0.36, s * 0.3, s * 0.42);
    buca(c, function () {
      c.strokeStyle = 'rgba(0,0,0,.62)'; c.fillStyle = 'rgba(0,0,0,.55)'; c.lineWidth = Math.max(L1 * 0.5, s * 0.024);
      for (k = 0; k < 5; k++) { var yy = s * (0.2 + k * 0.1), ww = s * (0.17 - k * 0.026); c.beginPath(); c.moveTo(-ww, yy); c.lineTo(0, yy + s * 0.055); c.lineTo(ww, yy); c.stroke(); }
      disco(c, -s * 0.13, s * 0.3, s * 0.026); disco(c, s * 0.13, s * 0.3, s * 0.026);
      disco(c, -s * 0.1, s * 0.5, s * 0.02); disco(c, s * 0.1, s * 0.5, s * 0.02);
    });
    // il petto, i cheliceri
    var g2 = c.createRadialGradient(0, -s * 0.12, 0, 0, -s * 0.06, s * 0.21);
    g2.addColorStop(0, 'rgba(255,255,255,.95)'); g2.addColorStop(1, 'rgba(255,255,255,.35)');
    c.fillStyle = g2; ovale(c, 0, -s * 0.06, s * 0.18, s * 0.2);
    buca(c, function () { c.fillStyle = 'rgba(0,0,0,.5)'; ovale(c, 0, -s * 0.02, s * 0.025, s * 0.05); });
    tinta(c, MB, 0.75); ovale(c, -s * 0.05, -s * 0.27, s * 0.04, s * 0.065, 0.2); ovale(c, s * 0.05, -s * 0.27, s * 0.04, s * 0.065, -0.2);
    // gli occhi: due grandi, quattro piccoli
    tinta(c, MR, 1);
    var e = Math.max(L1 * 0.5, s * 0.032), e2 = Math.max(L1 * 0.36, s * 0.016);
    disco(c, -s * 0.05, -s * 0.19, e); disco(c, s * 0.05, -s * 0.19, e);
    if (dett) { disco(c, -s * 0.11, -s * 0.15, e2); disco(c, s * 0.11, -s * 0.15, e2); disco(c, -s * 0.025, -s * 0.235, e2); disco(c, s * 0.025, -s * 0.235, e2); }
    c.restore();
  }

  /* ---------------- l'ala: remiganti lunghe con la loro nervatura, copritrici corte sopra ---------------- */
  function ala(c, x, y, s, battito, a, L1) {
    c.save(); c.translate(x, y); c.rotate(battito);
    var k, an, len;
    for (k = 0; k < 9; k++) {
      an = -2.95 + k * 0.15; len = s * (0.8 - Math.abs(k - 2) * 0.045);
      c.save(); c.rotate(an);
      c.fillStyle = sfuma(c, 0, 0, len, 0, MB, a * 0.95, a * 0.4);
      ovale(c, len * 0.52, 0, len * 0.5, s * 0.042);
      if (s > 60) buca(c, function () { c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = Math.max(L1 * 0.25, s * 0.006); linea(c, s * 0.08, 0, len * 0.92, 0); });
      c.restore();
    }
    for (k = 0; k < 6; k++) {
      an = -2.75 + k * 0.2; len = s * 0.36;
      c.save(); c.rotate(an); c.fillStyle = sfuma(c, 0, 0, len, 0, MB, a, a * 0.7); ovale(c, len * 0.5, 0, len * 0.5, s * 0.065); c.restore();
    }
    c.restore();
  }
  // una piuma sola, che cade
  function piuma(c, x, y, s, rot, a, L1) {
    c.save(); c.translate(x, y); c.rotate(rot);
    c.fillStyle = sfuma(c, -s, 0, s, 0, MB, a * 0.4, a); ovale(c, 0, 0, s, s * 0.22);
    buca(c, function () { c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = Math.max(L1 * 0.22, s * 0.04); linea(c, -s * 0.9, 0, s * 0.9, 0); });
    c.restore();
  }

  /* ---------------- un uccello nero (una rondine, un corvo): il corpo, le ali che battono, la coda a forbice ---------------- */
  function uccello(c, x, y, s, batt, L1) {
    function forma(piu) {
      ovale(c, x, y, s * 0.42 + piu, s * 0.11 + piu, 0);                      // il corpo
      disco(c, x + s * 0.4, y - s * 0.04, s * 0.1 + piu);                      // la testa
      c.beginPath(); c.moveTo(x + s * 0.5, y - s * 0.06); c.lineTo(x + s * 0.66 + piu, y - s * 0.02); c.lineTo(x + s * 0.5, y + s * 0.01); c.fill();   // il becco
      [1, -1].forEach(function (lato) {   // le due ali: la vicina si alza e si abbassa, la lontana fa lo stesso un po' dietro
        var a = batt * lato * 0.9, tip = [x - s * 0.15 + Math.cos(-1.9 + a) * s * 1.05, y + Math.sin(-1.9 + a * 1.4) * s * 0.95 * lato];
        c.beginPath(); c.moveTo(x + s * 0.18, y - s * 0.05);
        c.quadraticCurveTo(x - s * 0.05, tip[1] * 0.6 + y * 0.4 - s * 0.05, tip[0], tip[1]);
        c.quadraticCurveTo(x - s * 0.25, y - s * 0.02, x - s * 0.2, y + s * 0.03); c.closePath(); c.fill();
      });
      c.beginPath(); c.moveTo(x - s * 0.36, y); c.lineTo(x - s * 0.78, y - s * 0.16); c.lineTo(x - s * 0.55, y + s * 0.01); c.lineTo(x - s * 0.78, y + s * 0.15); c.closePath(); c.fill();   // la coda
    }
    tinta(c, MB, 0.22); forma(L1 * 2.2);
    tinta(c, MB, 0.55); forma(L1 * 0.9);
    tinta(c, MN, 1); forma(0);
  }

  /* ---------------- un'ala di piume vere (la stessa dell'arcangelo): l'osso col gomito e il polso, le remiganti
     separate che pendono indietro, le copritrici a scaglie. a0: dove punta l'ala (-pi/2 in su, pi indietro) ---------------- */
  function alaPiume(c, rx, ry, h, a0, batt, k, a) {
    a0 = a0 - batt * 0.45;
    var ex = rx + Math.cos(a0) * h * 0.3, ey = ry + Math.sin(a0) * h * 0.3, a1 = a0 - 0.35 - batt * 0.2, wx = ex + Math.cos(a1) * h * 0.26, wy = ey + Math.sin(a1) * h * 0.26;
    tinta(c, k, a);
    arto(c, rx, ry, ex, ey, h * 0.035, h * 0.025); arto(c, ex, ey, wx, wy, h * 0.025, h * 0.015);
    for (var n = 0; n < 22; n++) {
      var f = n / 21, bx, by;
      if (f < 0.45) { var q = f / 0.45; bx = lerp(wx, ex, q); by = lerp(wy, ey, q); } else { var q2 = (f - 0.45) / 0.55; bx = lerp(ex, rx, q2); by = lerp(ey, ry, q2); }
      var an = a1 - 0.25 - f * (1.55 + batt * 0.3), ln = h * (f < 0.3 ? 0.62 - f * 0.4 : 0.5 - (f - 0.3) * 0.45), w = h * (0.022 + 0.01 * (1 - f));
      c.save(); c.translate(bx, by); c.rotate(an);
      c.beginPath(); c.moveTo(0, -w * 0.6); c.quadraticCurveTo(ln * 0.55, -w * 1.2, ln, 0); c.quadraticCurveTo(ln * 0.55, w * 1.1, 0, w * 0.6); c.closePath(); c.fill();
      c.restore();
    }
    for (n = 0; n < 10; n++) { var f3 = n / 9, px = lerp(wx, rx, f3), py = lerp(wy, ry, f3), an3 = a1 - 0.8 - f3 * 0.6; c.save(); c.translate(px, py); c.rotate(an3); ovale(c, h * 0.08, 0, h * 0.09, h * 0.03); c.restore(); }
  }

  /* ---------------- il coniglio: seduto (salto 0) o lanciato (salto 1); guarda verso +x ---------------- */
  function coniglio(c, x, y, s, o) {
    var L1 = o.L1, ex, ey, mx, my, k, dett = s > 60;
    c.save(); c.translate(x, y); c.rotate(o.rot || 0); c.scale(o.dir || 1, 1);
    if (o.buio !== false) buio(c, 0, -s * 0.1, s * 1.15, 0.75);
    if (o.ali > 0) alaPiume(c, -s * 0.02, -s * 0.14, s * 1.15 * o.ali, -2.05, (o.battito || 0) * 0.8, MB, 0.5);   // l'ala lontana
    var g = c.createLinearGradient(0, -s * 0.8, 0, s * 0.4);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.55, 'rgba(255,255,255,.82)'); g.addColorStop(1, 'rgba(255,255,255,.4)');
    c.fillStyle = g;
    var corpo;
    if (!o.salto) {
      ovale(c, 0, 0, s * 0.42, s * 0.3, -0.25);                  // il corpo
      disco(c, -s * 0.2, s * 0.08, s * 0.27);                    // la coscia
      ovale(c, -s * 0.1, s * 0.31, s * 0.27, s * 0.06);           // la zampa dietro, a terra
      ovale(c, s * 0.3, s * 0.26, s * 0.06, s * 0.1, 0.1);        // la zampa davanti
      disco(c, s * 0.36, -s * 0.3, s * 0.19);                    // la testa
      ovale(c, s * 0.5, -s * 0.25, s * 0.1, s * 0.08);            // il muso
      ovale(c, s * 0.27, -s * 0.66, s * 0.065, s * 0.25, -0.18);  // le orecchie
      ovale(c, s * 0.41, -s * 0.68, s * 0.06, s * 0.24, 0.2);
      disco(c, -s * 0.46, -s * 0.06, s * 0.09);                  // la coda
      buca(c, function () {   // le ombre: la pancia, la piega della coscia, dentro le orecchie
        c.fillStyle = 'rgba(0,0,0,.4)'; ovale(c, s * 0.08, s * 0.22, s * 0.24, s * 0.06);
        c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = Math.max(L1 * 0.4, s * 0.02);
        c.beginPath(); c.arc(-s * 0.2, s * 0.08, s * 0.25, -0.7, 1.2); c.stroke();
        c.fillStyle = 'rgba(0,0,0,.5)'; ovale(c, s * 0.27, -s * 0.63, s * 0.024, s * 0.17, -0.18); ovale(c, s * 0.41, -s * 0.65, s * 0.022, s * 0.16, 0.2);
      });
      buca(c, function () { c.fillStyle = 'rgba(0,0,0,.22)'; ovale(c, s * 0.03, s * 0.05, s * 0.33, s * 0.2, -0.25); disco(c, -s * 0.18, s * 0.11, s * 0.19); disco(c, s * 0.38, -s * 0.28, s * 0.12); });   // la luce di contorno: dentro un poco piu' scuro
      ex = s * 0.42; ey = -s * 0.34; mx = s * 0.58; my = -s * 0.25;
      corpo = [0, 0, s * 0.46, s * 0.34, -0.25];
    } else {
      ovale(c, 0, 0, s * 0.5, s * 0.22, -0.12);
      ovale(c, -s * 0.56, s * 0.16, s * 0.32, s * 0.075, 0.35);   // le zampe dietro, tese
      ovale(c, s * 0.48, s * 0.17, s * 0.22, s * 0.06, -0.55);    // le zampe davanti
      disco(c, s * 0.5, -s * 0.2, s * 0.18);
      ovale(c, s * 0.64, -s * 0.15, s * 0.09, s * 0.07);
      ovale(c, s * 0.25, -s * 0.45, s * 0.06, s * 0.27, -1.05);   // le orecchie, all'indietro
      ovale(c, s * 0.33, -s * 0.5, s * 0.055, s * 0.25, -0.85);
      disco(c, -s * 0.5, -s * 0.1, s * 0.08);
      buca(c, function () {
        c.fillStyle = 'rgba(0,0,0,.4)'; ovale(c, 0, s * 0.15, s * 0.36, s * 0.05, -0.12);
        c.strokeStyle = 'rgba(0,0,0,.5)'; c.lineWidth = Math.max(L1 * 0.4, s * 0.018);
        c.beginPath(); c.arc(-s * 0.32, s * 0.02, s * 0.2, -0.4, 1.4); c.stroke();
        c.fillStyle = 'rgba(0,0,0,.5)'; ovale(c, s * 0.25, -s * 0.45, s * 0.02, s * 0.18, -1.05);
      });
      c.fillStyle = g; ovale(c, -s * 0.88, s * 0.25, s * 0.13, s * 0.035, 0.25); ovale(c, s * 0.68, s * 0.27, s * 0.06, s * 0.025, -0.4);   // i piedi lunghi, le zampine
      buca(c, function () { c.fillStyle = 'rgba(0,0,0,.22)'; ovale(c, -s * 0.02, s * 0.03, s * 0.42, s * 0.14, -0.12); disco(c, s * 0.5, -s * 0.19, s * 0.11); });
      ex = s * 0.56; ey = -s * 0.24; mx = s * 0.72; my = -s * 0.15;
      corpo = [0, 0, s * 0.54, s * 0.26, -0.12];
    }
    if (dett) {
      // il pelo: ciuffi sul bordo del corpo
      tinta(c, MB, 0.55); c.lineWidth = Math.max(L1 * 0.28, s * 0.01);
      for (k = 0; k < 22; k++) {
        var an = k / 22 * 6.2832, ca = Math.cos(an), sa = Math.sin(an), cr = Math.cos(corpo[4]), sr = Math.sin(corpo[4]);
        var px = corpo[0] + ca * corpo[2] * cr - sa * corpo[3] * sr, py = corpo[1] + ca * corpo[2] * sr + sa * corpo[3] * cr;
        var ll = s * (0.035 + caso(k * 3.7) * 0.04), dd = Math.hypot(px, py) || 1;
        linea(c, px, py, px + px / dd * ll + (caso(k) - 0.5) * ll, py + py / dd * ll);
      }
      // i baffi
      tinta(c, MB, 0.5); c.lineWidth = Math.max(L1 * 0.25, s * 0.006);
      for (k = -1; k <= 1; k++) linea(c, mx, my, mx + s * 0.22, my + k * s * 0.06 - s * 0.02);
    }
    if (o.ali > 0) alaPiume(c, s * 0.06, -s * 0.12, s * 1.2 * o.ali, -2.35, (o.battito || 0) * 0.8, MB, 0.95);   // l'ala davanti
    tinta(c, MR, 1); disco(c, ex, ey, Math.max(L1 * 0.55, s * 0.04));
    c.restore();
  }

  /* ---------------- la sagoma: nera piena, un buco nel disegno, con un alone e due occhi bianchi ---------------- */
  function sagoma(c, x, y, h, o) {
    var dir = o.dir || 1, ch = o.chino || 0, ph = o.passo || 0;
    var anca = [0, -h * 0.47];
    var collo = [Math.sin(ch) * h * 0.33, anca[1] - Math.cos(ch) * h * 0.33];
    var testa = [collo[0] + Math.sin(ch) * h * 0.1, collo[1] - Math.cos(ch) * h * 0.1];
    var spalla = [collo[0] + Math.sin(ch) * h * 0.02, collo[1] + h * 0.05];
    var mani = o.mani ? [(o.mani[0] - x) * dir, o.mani[1] - y] : null;
    function forma(piu) {
      var q = piu / 2;
      c.lineCap = 'round'; c.lineJoin = 'round';
      // le gambe, lunghe e secche: coscia, polpaccio, il piede
      [1, -1].forEach(function (s) {
        var fx = Math.sin(ph) * s * h * 0.13, gx = fx * 0.5 + h * 0.035, gy = -h * 0.25;
        arto(c, anca[0] + s * h * 0.02, anca[1], gx, gy, h * 0.042 + q, h * 0.027 + q);
        arto(c, gx, gy, fx, -h * 0.014, h * 0.027 + q, h * 0.016 + q);
        arto(c, fx, -h * 0.012, fx + h * 0.065, 0, h * 0.015 + q, h * 0.01 + q);
      });
      // il busto: stretto in vita, le spalle ossute; il collo lungo; la testa un po' allungata, china
      arto(c, anca[0], anca[1] + h * 0.02, collo[0], collo[1] + h * 0.07, h * 0.052 + q, h * 0.08 + q);
      arto(c, spalla[0] - h * 0.06, spalla[1] + h * 0.01, spalla[0] + h * 0.06, spalla[1] + h * 0.015, h * 0.03 + q, h * 0.03 + q);
      arto(c, collo[0], collo[1] + h * 0.05, testa[0], testa[1] + h * 0.02, h * 0.026 + q, h * 0.022 + q);
      ovale(c, testa[0], testa[1], h * 0.066 + q, h * 0.084 + q, ch * 0.6);
      // le braccia, verso le mani se ci sono; le dita lunghe
      [0, 1].forEach(function (k) {
        var hx, hy;
        if (mani) { hx = mani[0] - k * h * 0.03; hy = mani[1] + k * h * 0.02; }
        else { hx = spalla[0] + h * 0.05 + Math.sin(ph + k * 3.14) * h * 0.07; hy = spalla[1] + h * 0.32; }
        var dx = hx - spalla[0], dy = hy - spalla[1], d = Math.hypot(dx, dy), max = h * 0.44;
        if (d > max) { hx = spalla[0] + dx / d * max; hy = spalla[1] + dy / d * max; dx = hx - spalla[0]; dy = hy - spalla[1]; }
        var gx = (spalla[0] + hx) / 2 + h * 0.025, gy = (spalla[1] + hy) / 2 + h * 0.05;
        arto(c, spalla[0], spalla[1], gx, gy, h * 0.026 + q, h * 0.019 + q);
        arto(c, gx, gy, hx, hy, h * 0.019 + q, h * 0.013 + q);
        var lw = c.lineWidth; c.lineWidth = h * 0.011 + piu;
        for (var f = -1.5; f <= 1.5; f++) { var an = Math.atan2(hy - gy, hx - gx) + f * 0.22; linea(c, hx, hy, hx + Math.cos(an) * h * 0.075, hy + Math.sin(an) * h * 0.075); }
        c.lineWidth = lw;
      });
    }
    c.save(); c.translate(x, y); c.scale(dir, 1);
    tinta(c, MB, 0.22); forma(o.L1 * 2.4);   // l'alone largo
    tinta(c, MB, 0.38); forma(o.L1 * 1.1);   // e quello stretto: il bordo
    tinta(c, MN, 1); forma(0);               // il nero
    // gli stracci: la sagoma si sfrangia ai lati come inchiostro; i capelli
    c.lineWidth = Math.max(o.L1 * 0.5, h * 0.012); c.lineCap = 'round';
    for (var k = 0; k < 16; k++) {
      var f = k / 16, bx = lerp(anca[0], collo[0], f), by = lerp(anca[1], collo[1], f) + h * 0.03, sd = k % 2 ? 1 : -1, ln = h * (0.03 + caso(k * 4.3) * 0.06);
      linea(c, bx + sd * h * 0.06, by, bx + sd * (h * 0.06 + ln), by + ln * 0.8);
    }

    tinta(c, MB, 1);
    var e = Math.max(o.L1 * 0.42, h * 0.016);
    disco(c, testa[0] + h * 0.028, testa[1] - h * 0.012, e); disco(c, testa[0] + h * 0.07, testa[1] - h * 0.006, e);
    c.restore();
  }

  /* ---------------- quello che non cambia: stelle, bosco, tela, piume ---------------- */
  function prepara(G) {
    var r = rng(505), k, i;
    G.stelle = [];
    for (k = 0; k < 150; k++) G.stelle.push({ x: r(), y: r() * 0.75, r: 0.4 + r() * 0.55, a: 0.3 + r() * 0.7, f: 0.6 + r() * 2.4, ph: r() * 6.3, croce: r() < 0.08, verde: r() < 0.35 });
    G.cost = [];
    [[0.28, 0.2], [0.6, 0.1], [0.46, 0.38]].forEach(function (cc) {
      var pts = [], n = 4 + Math.floor(r() * 3);
      for (i = 0; i < n; i++) pts.push([cc[0] + (r() - 0.5) * 0.2, cc[1] + (r() - 0.5) * 0.16]);
      pts.sort(function (a, b) { return a[0] - b[0]; });
      G.cost.push(pts);
    });
    G.nuv = [];
    for (k = 0; k < 5; k++) G.nuv.push({ x: r() * 1.2, y: 0.08 + r() * 0.4, w: 0.12 + r() * 0.2, h: 0.02 + r() * 0.025 });
    G.cime = [];
    for (k = 0; k <= 60; k++) G.cime.push([k / 60, k % 2 ? 0.05 + r() * 0.13 : 0.012 + r() * 0.03]);
    // il bosco: tronchi ai lati, rami che salgono; misure in frazioni dello schermo
    G.alberi = [];
    function ramo(x, y, ang, len, w, a, prof) {
      var x2 = x + Math.cos(ang) * len, y2 = y + Math.sin(ang) * len * 1.4;
      G.alberi.push([x, y, x2, y2, w, a, 0]);
      if (prof <= 0) return;
      for (var j = 0; j < 2; j++) ramo(lerp(x, x2, 0.45 + r() * 0.4), lerp(y, y2, 0.45 + r() * 0.4), ang + (r() - 0.5) * 1.1, len * (0.45 + r() * 0.25), w * 0.55, a * 0.85, prof - 1);
    }
    for (k = 0; k < 12; k++) {
      var lato = k % 2 ? 1 : -1, dist = 0.1 + r() * 0.42, x = 0.5 + lato * dist + (G.cx / G.W - 0.5);
      var w = 0.004 + r() * 0.011, a = 0.28 + r() * 0.42, cima = -0.05 + r() * 0.15;
      var lean = (r() - 0.5) * 0.05 - lato * 0.02;
      G.alberi.push([x, 1.05, x + lean, cima, w, a, 1]);
      for (i = 0; i < 6; i++) {
        var yy = lerp(1, cima, 0.2 + i * 0.13 + r() * 0.08), xx = lerp(x, x + lean, (1 - yy) / (1 - cima));
        var verso = r() < 0.65 ? -lato : lato;   // piu' spesso verso il tunnel
        ramo(xx, yy, -Math.PI / 2 + verso * (0.5 + r() * 0.6), 0.05 + r() * 0.08, w * 0.5, a * 0.9, 2);
      }
    }
    G.raggi = [];
    for (k = 0; k < 16; k++) G.raggi.push({ a: k / 16 * 6.2832 + (r() - 0.5) * 0.18, l: 0.85 + r() * 0.35 });
    G.piume = [];
    for (k = 0; k < 9; k++) G.piume.push({ x: r(), ph: r(), v: 0.03 + r() * 0.04, s: 0.02 + r() * 0.02, g: r() * 6.3 });
    G.nebbia = [];
    for (k = 0; k < 6; k++) G.nebbia.push({ x: r(), y: 0.74 + r() * 0.16, w: 0.15 + r() * 0.2, v: (r() - 0.5) * 0.02 });
  }

  /* ---------------- l'occhio: mandorla, palpebre, ciglia, iride a raggi, vene rosse ---------------- */
  // o: L1, ap (apertura 0..1), gx/gy (lo sguardo, -1..1), pup (la pupilla si allarga, 0..1+), ciglia (lunghezza), cK (colore ciglia), lacrime, t
  function occhio(c, x, y, w, o) {
    var L1 = o.L1, ap = cl(o.ap), h = w * 0.42 * ap, k, i;
    c.save(); c.translate(x, y);
    buio(c, 0, 0, w * 1.7, 0.85);
    function mandorla() { c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, -h * 2, w, 0); c.quadraticCurveTo(0, h * 1.6, -w, 0); c.closePath(); }
    // la piega della palpebra, il sopracciglio d'ombra
    c.lineCap = 'round';
    tinta(c, MB, 0.38); c.lineWidth = Math.max(L1 * 0.5, w * 0.014);
    c.beginPath(); c.moveTo(-w * 1.02, -w * 0.02); c.quadraticCurveTo(0, -w * 0.42 - h * 1.5, w * 1.02, -w * 0.02); c.stroke();
    tinta(c, MB, 0.18); c.beginPath(); c.moveTo(-w * 0.8, w * 0.1); c.quadraticCurveTo(0, w * 0.1 + h * 1.6, w * 0.8, w * 0.1); c.stroke();
    if (ap > 0.03) {
      c.save(); mandorla(); c.clip();
      var gs = c.createRadialGradient(0, 0, 0, 0, 0, w);
      gs.addColorStop(0, 'rgba(255,255,255,.55)'); gs.addColorStop(0.7, 'rgba(255,255,255,.3)'); gs.addColorStop(1, 'rgba(255,255,255,.08)');
      c.fillStyle = gs; c.fillRect(-w, -h * 2, w * 2, h * 4);
      // le vene: dagli angoli verso l'iride, rotte
      tinta(c, MR, 0.65); c.lineWidth = Math.max(L1 * 0.22, w * 0.004);
      for (k = 0; k < 8; k++) {
        var sd = k % 2 ? 1 : -1, vx = sd * w * 0.98, vy = (caso(k * 3.7) - 0.5) * h * 0.8;
        c.beginPath(); c.moveTo(vx, vy);
        for (i = 1; i <= 4; i++) { vx -= sd * w * (0.08 + caso(k + i * 1.3) * 0.06); vy += (caso(k * 7 + i) - 0.5) * h * 0.4; c.lineTo(vx, vy); }
        c.stroke();
      }
      // l'iride: anello chiaro, raggi scavati, il bordo scuro, poi la pupilla
      var ix = (o.gx || 0) * w * 0.32, iy = (o.gy || 0) * h * 0.25, ri = w * 0.44, rp = ri * Math.min(1.4, 0.34 + (o.pup || 0));
      var gi = c.createRadialGradient(ix, iy, ri * 0.2, ix, iy, ri);
      gi.addColorStop(0, 'rgba(255,255,255,1)'); gi.addColorStop(0.6, 'rgba(255,255,255,.75)'); gi.addColorStop(1, 'rgba(255,255,255,.45)');
      c.fillStyle = gi; disco(c, ix, iy, ri);
      buca(c, function () {
        c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = Math.max(L1 * 0.25, ri * 0.012);
        for (k = 0; k < 30; k++) { var an = k / 44 * 6.2832 + caso(k) * 0.08, r1 = rp * 1.05, r2 = ri * (0.78 + caso(k * 2.2) * 0.2); linea(c, ix + Math.cos(an) * r1, iy + Math.sin(an) * r1, ix + Math.cos(an) * r2, iy + Math.sin(an) * r2); }
        c.lineWidth = ri * 0.07; c.strokeStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.arc(ix, iy, ri * 0.95, 0, 6.2832); c.stroke();
        c.lineWidth = ri * 0.04; c.strokeStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(ix, iy, rp * 1.5, 0, 6.2832); c.stroke();
      });
      tinta(c, MR, 0.9); c.lineWidth = Math.max(L1 * 0.5, ri * 0.03); c.beginPath(); c.arc(ix, iy, rp * 1.22, 0, 6.2832); c.stroke();   // il rosso intorno alla pupilla
      tinta(c, MN, 1); disco(c, ix, iy, rp);
      tinta(c, MB, 1); disco(c, ix - ri * 0.3, iy - ri * 0.32, ri * 0.11); tinta(c, MB, 0.6); disco(c, ix + ri * 0.22, iy + ri * 0.2, ri * 0.05);   // il riflesso
      buca(c, function () { c.fillStyle = sfuma(c, 0, -h, 0, -h * 0.2, '0,0,0', 0.75, 0); c.fillRect(-w, -h * 2, w * 2, h * 1.8); });   // l'ombra della palpebra
      c.restore();
    }
    // il bordo delle palpebre
    tinta(c, MB, 0.95); c.lineWidth = Math.max(L1 * 0.8, w * 0.024);
    c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, -h * 2, w, 0); c.stroke();
    tinta(c, MB, 0.55); c.lineWidth = Math.max(L1 * 0.5, w * 0.012);
    c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, h * 1.6, w, 0); c.stroke();
    // le ciglia: sopra lunghe e curve, sotto corte
    var cg = o.ciglia || 1, cK = o.cK || MB;
    tinta(c, cK, 0.85); c.lineWidth = Math.max(L1 * 0.4, w * 0.008);
    for (k = 1; k < 26; k++) {
      var q = k / 26, px = lerp(lerp(-w, 0, q), lerp(0, w, q), q), py = lerp(lerp(0, -h * 2, q), lerp(-h * 2, 0, q), q);
      var an2 = -Math.PI / 2 + (q - 0.5) * 2.2, ln = w * (0.12 + 0.1 * Math.sin(q * Math.PI)) * cg, cu = (q - 0.5) * 0.5;
      c.beginPath(); c.moveTo(px, py); c.quadraticCurveTo(px + Math.cos(an2) * ln * 0.6, py + Math.sin(an2) * ln * 0.6, px + Math.cos(an2 + cu) * ln, py + Math.sin(an2 + cu) * ln); c.stroke();
    }
    tinta(c, cK, 0.5);
    for (k = 2; k < 16; k++) {
      var q2 = k / 17, qx = lerp(lerp(-w, 0, q2), lerp(0, w, q2), q2), qy = lerp(lerp(0, h * 1.6, q2), lerp(h * 1.6, 0, q2), q2);
      var an3 = Math.PI / 2 - (q2 - 0.5) * 1.8, l2 = w * 0.06 * Math.min(cg, 3);
      linea(c, qx, qy, qx + Math.cos(an3) * l2, qy + Math.sin(an3) * l2);
    }
    // le lacrime rosse, dall'angolo di dentro
    if (o.lacrime) for (k = 0; k < 4; k++) {
      var fl = ((o.t || 0) * 0.35 + k / 4) % 1;
      tinta(c, MR, 0.95 * (1 - fl)); ovale(c, -w * 0.82 - fl * w * 0.04, h * 0.3 + fl * w * 1.1, Math.max(L1 * 0.5, w * 0.018), Math.max(L1 * 0.8, w * 0.03));
    }
    c.restore();
  }
  function battito(t) { var b = (t % 4.7) / 4.7; return b < 0.035 ? 1 - Math.sin(b / 0.035 * Math.PI) : 1; }   // ogni tanto l'occhio sbatte

  /* ---------------- la bocca: labbra con l'arco, i denti, la lingua rossa, il buio dentro ---------------- */
  function bocca(c, x, y, w, ap, L1, t) {
    var k, h = w * 0.6 * ap;
    c.save(); c.translate(x, y);
    buio(c, 0, 0, w * 1.7, 0.85);
    function dentro() { c.beginPath(); c.moveTo(-w * 0.9, 0); c.bezierCurveTo(-w * 0.5, -h * 1.05, w * 0.5, -h * 1.05, w * 0.9, 0); c.bezierCurveTo(w * 0.5, h * 1.2, -w * 0.5, h * 1.2, -w * 0.9, 0); c.closePath(); }
    if (ap > 0.02) {
      tinta(c, MN, 1); dentro(); c.fill();   // il buio della gola
      c.save(); dentro(); c.clip();
      // i denti: sopra e sotto, uno per uno, con l'ombra fra l'uno e l'altro
      for (k = -5; k <= 5; k++) {
        var dx = k * w * 0.15, dw = w * (0.056 - Math.abs(k) * 0.003), dh = w * (0.15 - Math.abs(k) * 0.01);
        var g = c.createLinearGradient(0, -h * 0.9, 0, -h * 0.9 + dh * 1.6);
        g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(255,255,255,.45)');
        c.fillStyle = g; c.beginPath(); c.roundRect ? c.roundRect(dx - dw, -h * 1.1, dw * 2, dh * 1.5 + h * 0.2, dw * 0.6) : c.rect(dx - dw, -h * 1.1, dw * 2, dh * 1.5 + h * 0.2); c.fill();
        c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.roundRect ? c.roundRect(dx - dw * 0.9, h * 1.05 - dh * 1.3, dw * 1.8, dh * 1.4 + h * 0.2, dw * 0.6) : c.rect(dx - dw * 0.9, h * 1.05 - dh * 1.3, dw * 1.8, dh * 1.4 + h * 0.2); c.fill();
      }
      buca(c, function () { c.fillStyle = 'rgba(0,0,0,.9)'; for (k = -5; k <= 5; k++) { c.fillRect(k * w * 0.15 + w * 0.06, -h * 1.2, w * 0.03, h * 2.4); } });   // il buio fra un dente e l'altro
      // la lingua
      tinta(c, MR, 0.85); ovale(c, Math.sin(t * 1.3) * w * 0.05, h * 0.95, w * 0.42, h * 0.45);
      buca(c, function () { c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = Math.max(L1 * 0.4, w * 0.01); linea(c, 0, h * 0.6, 0, h * 1.2); });
      c.restore();
    }
    // le labbra: sopra con l'arco di cupido, sotto piena; la luce sopra, le pieghe verticali
    var gl = c.createLinearGradient(0, -h - w * 0.3, 0, h + w * 0.35);
    gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(0.45, 'rgba(255,255,255,.95)'); gl.addColorStop(1, 'rgba(255,255,255,.4)');
    c.fillStyle = gl;
    c.beginPath(); c.moveTo(-w, 0);
    c.bezierCurveTo(-w * 0.7, -h * 0.4 - w * 0.25, -w * 0.25, -h - w * 0.36, 0, -h - w * 0.22);   // l'arco
    c.bezierCurveTo(w * 0.25, -h - w * 0.36, w * 0.7, -h * 0.4 - w * 0.25, w, 0);
    c.bezierCurveTo(w * 0.5, -h * 1.05, -w * 0.5, -h * 1.05, -w, 0); c.fill();
    c.beginPath(); c.moveTo(-w, 0);
    c.bezierCurveTo(-w * 0.5, h * 1.2, w * 0.5, h * 1.2, w, 0);
    c.bezierCurveTo(w * 0.7, h * 0.5 + w * 0.35, -w * 0.7, h * 0.5 + w * 0.35, -w, 0); c.fill();
    buca(c, function () {
      c.strokeStyle = 'rgba(0,0,0,.4)'; c.lineWidth = Math.max(L1 * 0.3, w * 0.008);
      for (k = -7; k <= 7; k++) { var px = k * w * 0.1; linea(c, px, -h - w * 0.2 + Math.abs(k) * w * 0.02, px * 1.02, -h * 0.9 - w * 0.03); linea(c, px, h + w * 0.28 - Math.abs(k) * w * 0.025, px * 1.02, h * 1.0 + w * 0.04); }
      c.fillStyle = 'rgba(0,0,0,.5)'; ovale(c, 0, -h - w * 0.06, w * 0.06, w * 0.05);
    });
    if (ap > 0.02) buca(c, function () { c.strokeStyle = 'rgba(0,0,0,.9)'; c.lineWidth = Math.max(L1 * 1.2, w * 0.03); dentro(); c.stroke(); });   // il bordo dentro le labbra
    if (ap <= 0.02) { buca(c, function () { c.strokeStyle = 'rgba(0,0,0,.85)'; c.lineWidth = Math.max(L1, w * 0.025); c.beginPath(); c.moveTo(-w, 0); c.bezierCurveTo(-w * 0.4, w * 0.04, w * 0.4, w * 0.04, w, 0); c.stroke(); }); }
    c.restore();
  }

  /* ---------------- la porta: il telaio, la porta che si apre, la luce per terra, la serratura rossa ---------------- */
  function porta(c, x, y, h, ap, luce, L1) {
    var w = h * 0.44, k;
    c.save(); c.translate(x, y);
    buio(c, 0, 0, h * 1.2, 0.85);
    // la luce di la': esce dal vano e si allunga per terra verso di noi
    var gl = c.createLinearGradient(0, -h / 2, 0, h / 2);
    gl.addColorStop(0, 'rgba(255,255,255,' + (0.6 * luce) + ')'); gl.addColorStop(1, 'rgba(255,255,255,' + (0.95 * luce) + ')');
    c.fillStyle = gl; c.fillRect(-w / 2, -h / 2, w, h);
    alone(c, -w / 2 + w * ap * 0.5, 0, h * 0.9, MB, 0.35 * luce * ap);
    c.fillStyle = sfuma(c, 0, h / 2, 0, h * 1.4, MB, 0.6 * luce * ap, 0);
    c.beginPath(); c.moveTo(-w / 2, h / 2); c.lineTo(-w / 2 + w * ap, h / 2); c.lineTo(-w / 2 + w * ap * 2.6, h * 1.4); c.lineTo(-w * 0.9, h * 1.4); c.closePath(); c.fill();
    // il telaio
    tinta(c, MB, 0.8); c.lineWidth = Math.max(L1, h * 0.03);
    c.strokeRect(-w / 2 - h * 0.02, -h / 2 - h * 0.02, w + h * 0.04, h + h * 0.02);
    // la porta: incernierata a destra, si apre verso di noi (si stringe e si allunga)
    var dx = w / 2, sx = -w / 2 + w * ap, dy = h * 0.06 * ap;
    var gp = c.createLinearGradient(sx, 0, dx, 0);
    gp.addColorStop(0, 'rgba(255,255,255,.3)'); gp.addColorStop(1, 'rgba(255,255,255,.1)');
    buca(c, function () { c.fillStyle = '#000'; c.beginPath(); c.moveTo(sx, -h / 2 - dy); c.lineTo(dx, -h / 2); c.lineTo(dx, h / 2); c.lineTo(sx, h / 2 + dy); c.closePath(); c.fill(); });   // la porta copre la luce
    c.fillStyle = gp;
    c.beginPath(); c.moveTo(sx, -h / 2 - dy); c.lineTo(dx, -h / 2); c.lineTo(dx, h / 2); c.lineTo(sx, h / 2 + dy); c.closePath(); c.fill();
    tinta(c, MB, 0.95); c.lineWidth = Math.max(L1 * 0.7, h * 0.012); linea(c, sx, -h / 2 - dy, sx, h / 2 + dy);   // lo spigolo in luce
    tinta(c, MB, 0.4); c.lineWidth = Math.max(L1 * 0.4, h * 0.006); linea(c, sx, -h / 2 - dy, dx, -h / 2); linea(c, sx, h / 2 + dy, dx, h / 2);
    var dw = dx - sx;
    if (dw > L1 * 2) {
      (function (fn) { fn(); })(function () {   // i pannelli, segnati in luce sulla porta scura
        c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = Math.max(L1 * 0.4, h * 0.008);
        for (k = 0; k < 4; k++) {
          var y0 = -h / 2 + h * (0.06 + k * 0.23), y1 = y0 + h * 0.19, i0 = 0.14, i1 = 0.86;
          c.strokeStyle = 'rgba(255,255,255,.45)'; c.beginPath(); c.moveTo(lerp(sx, dx, i0), y0 - dy * (1 - i0) * (0.5 - (y0 + h / 2) / h) * 2); c.lineTo(lerp(sx, dx, i1), y0); c.lineTo(lerp(sx, dx, i1), y1); c.lineTo(lerp(sx, dx, i0), y1 + dy * (1 - i0) * ((y1 + h / 2) / h - 0.5) * 2); c.closePath(); c.stroke();
        }
      });
      tinta(c, MR, 1); disco(c, lerp(sx, dx, 0.12), h * 0.03, Math.max(L1 * 0.6, h * 0.016));   // la serratura
      ovale(c, lerp(sx, dx, 0.12), h * 0.06, Math.max(L1 * 0.3, h * 0.006), Math.max(L1 * 0.6, h * 0.02));
    }
    c.restore();
  }

  /* ---------------- le transizioni fra le scene ---------------- */
  function stelleLontane(c, G, a) {
    if (a <= 0.01) return;
    G.stelle.forEach(function (s) { tinta(c, s.verde ? MV : ML, s.a * a); disco(c, s.x * G.W, s.y * G.H, G.L1 * s.r * 0.8); });
  }
  function zoomVerso(c, x, y, z) { c.translate(x, y); c.scale(z, z); c.translate(-x, -y); }
  var T_OCCHIO = {   // l'occhio si apre, guarda, sbatte, piange; poi ci si cade dentro, nella pupilla
    disegna: function (c, G, p, t) {
      var u = G.u, cx = G.W / 2, cy = G.H * 0.5, ap = easeIO(tratto(p, 0.04, 0.3)) * battito(t), z = 1 + Math.pow(tratto(p, 0.6, 1), 3) * 26;
      stelleLontane(c, G, 1 - tratto(p, 0, 0.35));
      c.save(); zoomVerso(c, cx, cy, z);
      occhio(c, cx, cy, u * 0.36, { L1: G.L1 / z, ap: ap, gx: tratto(p, 0.6, 0.75) > 0 ? 0 : G.mx * 0.9 + Math.sin(t * 0.4) * 0.3, gy: tratto(p, 0.6, 0.75) > 0 ? 0 : G.my * 0.6, pup: tratto(p, 0.45, 0.8) * 1.1, ciglia: 1, lacrime: true, t: t });
      c.restore();
      if (p > 0.93) { tinta(c, MN, 1); c.fillRect(0, 0, G.W, G.H); }
    }
  };
  var T_BOCCA = {   // la bocca si apre; il coniglio, preso, ci cade dentro; poi il buio della gola
    disegna: function (c, G, p, t) {
      var u = G.u, cx = G.W / 2, cy = G.H * 0.56, ap = easeIO(tratto(p, 0.18, 0.5)) * (0.75 + 0.25 * Math.sin(t * 1.1)), z = 1 + Math.pow(tratto(p, 0.62, 1), 3) * 22;
      c.save(); zoomVerso(c, cx, cy + u * 0.02, z);
      bocca(c, cx, cy, u * 0.34, ap, G.L1 / z, t);
      var fc = tratto(p, 0.32, 0.6);
      if (fc > 0 && fc < 1) coniglio(c, cx + Math.sin(fc * 5) * u * 0.03, lerp(-u * 0.2, cy, easeIO(fc)), u * 0.1 * (1 - fc * 0.5), { L1: G.L1, rot: fc * 4, buio: false });
      c.restore();
      if (p > 0.93) { tinta(c, MN, 1); c.fillRect(0, 0, G.W, G.H); }
    }
  };
  var T_TELA = {   // un occhio verde: le ciglia si allungano fino ai bordi e diventano la tela; poi l'occhio si chiude
    disegna: function (c, G, p, t) {
      var u = G.u, L1 = G.L1, cx = G.W / 2, cy = G.H * 0.45, k;
      var ap = easeIO(tratto(p, 0.05, 0.25)) * (1 - easeIO(tratto(p, 0.7, 0.92))) * battito(t + 2);
      var cg = 1 + Math.pow(tratto(p, 0.2, 0.7), 2) * 14;
      // i fili fra le ciglia: la spirale della tela si tesse mentre si allungano
      var giri2 = tratto(p, 0.4, 0.9) * 12;
      tinta(c, MV, 0.55); c.lineWidth = L1 * 0.4;
      for (k = 1; k <= giri2; k++) {
        var r = u * (0.12 + k * 0.08), q = Math.min(1, giri2 - k + 1);
        c.beginPath();
        for (var i = 0; i <= 26 * q; i++) { var an = -Math.PI / 2 + (i / 26 - 0.5) * 2.6 * 1.25, rr = r * (1 - 0.04 * Math.sin(i * 1.3)); if (i === 0) c.moveTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * 0.85); else c.lineTo(cx + Math.cos(an) * rr, cy + Math.sin(an) * rr * 0.85); }
        c.stroke();
      }
      occhio(c, cx, cy, u * 0.22, { L1: L1, ap: ap, gx: G.mx * 0.8, gy: G.my * 0.5, pup: 0.1 + tratto(p, 0.5, 0.8) * 0.3, ciglia: cg, cK: MV, t: t });
      for (k = 0; k < 18; k++) {   // le gocce di rugiada sui fili
        var dr = u * (0.3 + caso(k * 3.3) * 0.6) * tratto(p, 0.45, 0.8), da = -Math.PI / 2 + (caso(k * 1.7) - 0.5) * 2.4;
        if (dr > 0) alone(c, cx + Math.cos(da) * dr, cy + Math.sin(da) * dr * 0.85, L1 * (1.2 + Math.sin(t * 2 + k)), MB, 0.9);
      }
    }
  };
  var T_PORTA = {   // una porta nel buio: si avvicina, si apre, la luce esce; ci si entra
    disegna: function (c, G, p, t) {
      var u = G.u, cx = G.W / 2, cy = G.H * 0.5, ap = easeIO(tratto(p, 0.25, 0.55)), z = (0.7 + tratto(p, 0, 0.25) * 0.3) * (1 + Math.pow(tratto(p, 0.58, 1), 3) * 18);
      c.save(); zoomVerso(c, cx - u * 0.05, cy, z);
      porta(c, cx, cy, u * 0.62, ap * 0.92, (0.6 + 0.15 * Math.sin(t * 3)) * (1 - tratto(p, 0.85, 1)), G.L1 / z);
      c.restore();
      for (var k = 0; k < 24; k++) {   // la polvere nella luce
        var fx = cx - u * 0.12 + caso(k * 2.1) * u * 0.26 * ap, fy = cy + (((caso(k * 4.4) + t * 0.03 * (1 + caso(k))) % 1) - 0.5) * u * 0.55;
        alone(c, fx, fy, G.L1 * 1.4, MB, 0.8 * ap * (1 - tratto(p, 0.7, 0.9)));
      }
    }
  };

  /* ---------------- le cinque scene ---------------- */
  var SCENE = [
    { // 05 · RISALITA VERSO IL CIELO: il ragno sale mentre si scende
      disegna: function (c, G, p, t) {
        var W = G.W, H = G.H, u = G.u, L1 = G.L1, k;
        G.nuv.forEach(function (n, k) {   // nuvole basse, lente
          var nx = ((n.x + t * 0.006 * (k + 1)) % 1.4 - 0.2) * W;
          c.save(); c.translate(nx, n.y * H); c.scale(1, n.h / n.w); alone(c, 0, 0, n.w * u, MB, 0.2); c.restore();
        });
        // la nebulosa: una fascia lontana di polvere di stelle, fredda
        c.save(); c.translate(W * 0.45 - G.mx * u * 0.01, H * 0.3); c.rotate(-0.32); c.scale(1, 0.2); alone(c, 0, 0, W * 0.6, ML, 0.42); c.restore();
        c.save(); c.translate(W * 0.64 - G.mx * u * 0.01, H * 0.2); c.rotate(-0.42); c.scale(1, 0.09); alone(c, 0, 0, W * 0.34, ML, 0.55); c.restore();
        G.stelle.forEach(function (s) {
          var a = s.a * (0.5 + 0.5 * Math.sin(t * s.f + s.ph)), x = s.x * W - G.mx * u * (s.verde ? 0.008 : 0.016), y = s.y * H - G.my * u * 0.008;
          tinta(c, s.verde ? MV : MB, a);
          if (s.croce) {   // le stelle grandi: quattro punte che sfumano
            disco(c, x, y, L1 * 0.7);
            c.lineWidth = L1 * 0.55;
            c.strokeStyle = sfuma(c, x - L1 * 4, y, x + L1 * 4, y, MB, 0, a); linea(c, x - L1 * 4, y, x, y);
            c.strokeStyle = sfuma(c, x, y, x + L1 * 4, y, MB, a, 0); linea(c, x, y, x + L1 * 4, y);
            c.strokeStyle = sfuma(c, x, y - L1 * 3, x, y, MB, 0, a); linea(c, x, y - L1 * 3, x, y);
            c.strokeStyle = sfuma(c, x, y, x, y + L1 * 3, MB, a, 0); linea(c, x, y, x, y + L1 * 3);
          } else disco(c, x, y, L1 * s.r);
        });
        var sf = (t / 7) % 1;   // ogni tanto una stella cadente
        if (!G.calmo && sf < 0.1) {
          var qf = sf / 0.1, x1s = W * 0.15 + u * 0.5 * qf, y1s = H * 0.06 + u * 0.2 * qf, x0s = x1s - u * 0.2, y0s = y1s - u * 0.08;
          c.strokeStyle = sfuma(c, x0s, y0s, x1s, y1s, MB, 0, 0.95 * (1 - qf * 0.6)); c.lineWidth = L1 * 0.6; linea(c, x0s, y0s, x1s, y1s);
          alone(c, x1s, y1s, L1 * 2.2, MB, 1);
        }
        // le costellazioni: si collegano punto per punto mentre scendi
        c.lineCap = 'round';
        G.cost.forEach(function (cs, j) {
          var pr = tratto(p, 0.04 + j * 0.12, 0.34 + j * 0.12) * (cs.length - 1);
          tinta(c, MV, 0.45); c.lineWidth = L1 * 0.45;
          for (var i = 0; i < cs.length - 1 && i < pr; i++) {
            var a = cs[i], b = cs[i + 1], f = Math.min(1, pr - i);
            linea(c, a[0] * W, a[1] * H, lerp(a[0], b[0], f) * W, lerp(a[1], b[1], f) * H);
          }
          cs.forEach(function (q) { alone(c, q[0] * W, q[1] * H, L1 * 2.2, MB, 0.9); });
        });
        // la luna: l'alone, la falce, i crateri, il lato in ombra
        var lx = W * (W > 900 ? 0.84 : 0.8) - G.mx * u * 0.025, ly = H * 0.17 - G.my * u * 0.012, lr = u * 0.09;
        alone(c, lx, ly, lr * 2.8, MB, 0.22);
        var gl = c.createRadialGradient(lx - lr * 0.5, ly + lr * 0.2, 0, lx, ly, lr);
        gl.addColorStop(0, 'rgba(255,255,255,1)'); gl.addColorStop(1, 'rgba(255,255,255,.6)');
        c.fillStyle = gl; disco(c, lx, ly, lr);
        buca(c, function () {
          c.fillStyle = 'rgba(0,0,0,.93)'; disco(c, lx + lr * 0.5, ly - lr * 0.24, lr * 0.92);
          c.fillStyle = 'rgba(0,0,0,.35)'; disco(c, lx - lr * 0.6, ly + lr * 0.12, lr * 0.13); disco(c, lx - lr * 0.3, ly + lr * 0.6, lr * 0.09); disco(c, lx - lr * 0.72, ly - lr * 0.32, lr * 0.08); disco(c, lx - lr * 0.1, ly + lr * 0.82, lr * 0.06);
        });
        // in fondo, le cime del bosco che viene (la 06), con la nebbia sopra
        c.fillStyle = sfuma(c, 0, H * 0.82, 0, H, MV, 0.15 + p * 0.25, 0.5 + p * 0.3);
        c.beginPath(); c.moveTo(0, H);
        G.cime.forEach(function (q) { c.lineTo(q[0] * W, H - q[1] * H * (0.5 + p * 0.9)); });
        c.lineTo(W, H); c.closePath(); c.fill();
        // il ragno: risale il suo filo, contro lo scorrimento; sul filo scorre una goccia di luce
        var e = easeIO(p), s = u * 0.17, ry = lerp(H * 0.8, -s * 1.6, e), rx = G.cx + Math.sin(t * 0.7) * u * 0.012;
        tinta(c, MB, 0.5); c.lineWidth = L1 * 0.42; linea(c, G.cx, -10, rx, ry - s * 0.3);
        for (k = 0; k < 3; k++) { var gy = ((t * 0.25 + k / 3) % 1) * (ry - s * 0.3); alone(c, lerp(G.cx, rx, gy / Math.max(1, ry)), gy, L1 * 1.6, MB, 0.9); }
        ragno(c, rx, ry, s, 0, t, G.calmo ? 0 : 1, L1);
      }
    },
    { // 06 · LA SAGOMA PRENDE UN CONIGLIO: il tunnel del bosco, la luce in fondo
      fondo: function (X, G, p) {
        var cx = G.cx, cy = G.H * 0.48, r = G.u * (0.38 + p * 0.25);
        var g = X.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, 'rgba(233,226,214,.16)'); g.addColorStop(1, 'rgba(233,226,214,0)');
        X.fillStyle = g; X.fillRect(cx - r, cy - r, r * 2, r * 2);
      },
      disegna: function (c, G, p, t) {
        var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, cy = H * 0.48, z = 1 + easeIO(p) * 0.6, k, i;
        // la luce in fondo, e i suoi raggi
        var gl = c.createRadialGradient(cx, cy, 0, cx, cy, u * 0.3 * z);
        gl.addColorStop(0, 'rgba(255,255,255,.55)'); gl.addColorStop(0.5, 'rgba(255,255,255,.18)'); gl.addColorStop(1, 'rgba(255,255,255,0)');
        c.fillStyle = gl; c.fillRect(0, 0, W, H);
        for (k = 0; k < 9; k++) {
          var ar = Math.PI * 0.95 + k / 8 * Math.PI * 1.1 + Math.sin(t * 0.2 + k) * 0.03, lr = u * 1.3;
          c.fillStyle = sfuma(c, cx, cy, cx + Math.cos(ar) * lr, cy + Math.sin(ar) * lr, MB, 0.13, 0);
          c.beginPath(); c.moveTo(cx, cy); c.lineTo(cx + Math.cos(ar - 0.035) * lr, cy + Math.sin(ar - 0.035) * lr); c.lineTo(cx + Math.cos(ar + 0.035) * lr, cy + Math.sin(ar + 0.035) * lr); c.fill();
        }
        // gli archi del tunnel: vengono incontro, uno dopo l'altro
        c.lineCap = 'round'; c.lineJoin = 'round';
        for (k = 0; k < 9; k++) {
          var f = (k / 9 + p * 0.9 + t * 0.004) % 1, R = u * 0.12 * Math.pow(9, f);
          var al = Math.min(1, f * 5) * (f > 0.85 ? (1 - f) / 0.15 : 1);
          if (al <= 0.02) continue;
          tinta(c, MV, 0.32 * al); c.lineWidth = L1 * (0.5 + f * 1.8);
          c.beginPath();
          for (i = 0; i <= 40; i++) {
            var an = Math.PI * 0.9 + i / 40 * Math.PI * 1.2, j = 1 + (caso(k * 31 + i) - 0.5) * 0.18;
            var x = cx + Math.cos(an) * R * 0.95 * j, y = cy + Math.sin(an) * R * 1.15 * j;
            if (i) c.lineTo(x, y); else c.moveTo(x, y);
          }
          c.stroke();
        }
        // il bosco lontano, freddo, piu' piccolo: dietro, come in uno specchio
        var zl = 0.6 + z * 0.15, ol = -G.mx * u * 0.02;
        G.alberi.forEach(function (sg) {
          tinta(c, ML, sg[5] * 0.4); c.lineWidth = Math.max(L1 * 0.4, sg[4] * W * zl * 0.7);
          linea(c, cx + ((1 - sg[0]) * W - cx) * zl + ol, cy + (sg[1] * H - cy) * zl, cx + ((1 - sg[2]) * W - cx) * zl + ol, cy + (sg[3] * H - cy) * zl);
        });
        // il bosco: si apre mentre si entra. I tronchi hanno un lato in luce (verso il tunnel)
        G.alberi.forEach(function (sg) {
          var x1 = cx + (sg[0] * W - cx) * z, y1 = cy + (sg[1] * H - cy) * z, x2 = cx + (sg[2] * W - cx) * z, y2 = cy + (sg[3] * H - cy) * z, lw = Math.max(L1 * 0.5, sg[4] * W * z);
          tinta(c, MV, sg[5] * 0.45); c.lineWidth = lw; linea(c, x1, y1, x2, y2);
          if (sg[6] && lw > L1 * 1.5) {
            var o = (x1 < cx ? 1 : -1) * lw * 0.25;
            tinta(c, MV, Math.min(1, sg[5] * 1.5)); c.lineWidth = lw * 0.3; linea(c, x1 + o, y1, x2 + o, y2);
            buca(c, function () { c.fillStyle = 'rgba(0,0,0,.5)'; for (var n = 1; n < 6; n++) { var q = caso(n + sg[0] * 99); ovale(c, lerp(x1, x2, q) - o, lerp(y1, y2, q), lw * 0.18, lw * 0.4); } });
          }
        });
        var gy = H * 0.8;
        c.fillStyle = sfuma(c, 0, gy, 0, H, MV, 0.04, 0.16); c.fillRect(0, gy, W, H - gy);
        G.nebbia.forEach(function (n) {   // la nebbia bassa
          var nx = ((n.x + t * n.v) % 1.3 + 1.3) % 1.3 * W - W * 0.15;
          c.save(); c.translate(nx, n.y * H); c.scale(1, 0.12); alone(c, 0, 0, n.w * W, MB, 0.18); c.restore();
        });
        alone(c, cx, gy, u * 0.3, MB, 0.2);   // la luce per terra
        for (k = 0; k < 16; k++) {   // le lucciole
          var lx2 = caso(k * 7.7) * W + Math.sin(t * 0.5 + k) * u * 0.05, ly2 = H * 0.35 + caso(k * 3.1) * H * 0.45 + Math.cos(t * 0.7 + k * 1.3) * u * 0.04, la = 0.5 + 0.5 * Math.sin(t * 2.3 + k * 2.1);
          alone(c, lx2, ly2, L1 * (1.3 + la), MB, la * 0.95);
        }
        // la sagoma arriva, si china, prende il coniglio e se lo porta al petto
        var h = u * 0.44 * (1 + p * 0.12);
        var cam = tratto(p, 0, 0.5), fx = lerp(cx - u * 0.52, cx - u * 0.17, easeIO(cam));
        var chino = tratto(p, 0.4, 0.62) * 0.6 * (1 - tratto(p, 0.8, 1) * 0.75);
        var presa = easeIO(tratto(p, 0.66, 0.95)), cs = u * 0.17;
        var rbx = lerp(cx + u * 0.07, fx + h * 0.2, presa), rby = lerp(gy - cs * 0.32, gy - h * 0.62, presa);
        var lotta = G.calmo ? 0 : Math.sin(t * 21) * 0.06 * presa;
        var mani = p > 0.45 ? [rbx - cs * 0.15, rby + cs * 0.05] : null;
        buca(c, function () { c.fillStyle = 'rgba(0,0,0,.5)'; ovale(c, fx + h * 0.05, gy, h * 0.18, h * 0.025); });   // l'ombra per terra
        sagoma(c, fx, gy, h, { chino: chino, passo: cam * Math.PI * 4, mani: mani, L1: L1 });
        coniglio(c, rbx, rby, cs, { salto: 0, dir: -1, rot: -0.2 * presa + lotta, L1: L1 });
      }
    },
    { // 07 · IL CONIGLIO PRENDE IL VOLO
      fondo: function (X, G) {   // le scie di colore dietro al coniglio
        var st = G.volo; if (!st) return;
        for (var k = 0; k < 12; k++) {
          var y = st.y + (caso(k * 3.3) - 0.5) * G.u * 0.22, len = G.u * (0.25 + caso(k * 7.1) * 0.6) * st.f, x1 = st.x - G.u * 0.14 - caso(k * 1.9) * G.u * 0.1;
          var g = X.createLinearGradient(x1 - len, 0, x1, 0);
          g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, k % 2 ? 'rgba(255,0,40,.3)' : 'rgba(233,226,214,.2)');
          X.fillStyle = g; X.fillRect(x1 - len, y, len, Math.max(1, G.ch * 0.2));
        }
      },
      disegna: function (c, G, p, t) {
        var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
        // le ali fantasma, lontane: quelle dei conigli dei giri prima
        G.nuv.forEach(function (n, k) {   // le nuvole lontane corrono via: si vola
          var nx = (((n.x - t * 0.05 * (k + 1)) % 1.4) + 1.4) % 1.4 * W - W * 0.2;
          c.save(); c.translate(nx, (0.15 + n.y) * H); c.scale(1, 0.18); alone(c, 0, 0, n.w * u * 1.6, ML, 0.4); c.restore();
        });
        for (k = 0; k < 2 + Math.min(G.giri || 0, 6); k++) {   // un'ala in piu' per ogni giro del loop
          var gx = W * (0.12 + caso(k * 5.1) * 0.8), gy2 = H * (0.12 + caso(k * 2.7) * 0.35), gs = u * (0.16 + caso(k * 9.3) * 0.12);
          c.save(); c.translate(gx - G.mx * u * 0.02, gy2); if (k % 2) c.scale(-1, 1); ala(c, 0, 0, gs, Math.sin(t * 1.6 + k) * 0.3, 0.26, L1); c.restore();
        }
        G.nebbia.forEach(function (n) {
          var nx = ((n.x + t * n.v * 2) % 1.3 + 1.3) % 1.3 * W - W * 0.15;
          c.save(); c.translate(nx, (n.y - 0.08) * H); c.scale(1, 0.1); alone(c, 0, 0, n.w * W, MV, 0.3); c.restore();
        });
        var e = easeIO(p), s = u * 0.3;
        var x = lerp(cx - u * 0.38, cx + u * 0.34, e), y = H * 0.52 - Math.sin(p * Math.PI) * u * 0.14 + Math.sin(t * 2.2) * u * 0.015;
        var ali = easeIO(tratto(p, 0, 0.22)), batt = G.calmo ? -0.35 : Math.sin(t * 8) * 0.55 - 0.1;
        var f = 0.3 + tratto(p, 0, 0.3) * 0.7;
        c.lineCap = 'round';
        for (k = 0; k < 9; k++) {   // le linee della velocita'
          var yy = y + (caso(k * 3.3) - 0.5) * u * 0.2, len = u * (0.2 + caso(k * 7.1) * 0.55) * f, x1 = x - s * 0.5 - caso(k * 1.9) * u * 0.08;
          c.strokeStyle = sfuma(c, x1 - len, 0, x1, 0, k % 3 ? MV : MB, 0, 0.3 + caso(k * 5.7) * 0.4); c.lineWidth = L1 * (0.4 + caso(k * 2.3) * 0.7);
          linea(c, x1 - len, yy, x1, yy);
        }
        for (k = 0; k < 40; k++) {   // la polvere di luce che si lascia dietro
          var d = ((caso(k * 1.3) + t * 0.4) % 1), px = x - s * 0.4 - d * u * 0.7 * f, py = y + (caso(k * 2.9) - 0.5) * u * 0.3 * d + Math.sin(t * 3 + k) * L1;
          tinta(c, caso(k * 4.1) < 0.6 ? MB : MV, (1 - d) * 0.9); disco(c, px, py, L1 * (0.35 + caso(k * 5.3) * 0.5));
        }
        G.piume.forEach(function (q) {   // le piume che cadono
          var py = ((q.ph + t * q.v) % 1.2 - 0.1) * H, px = q.x * W + Math.sin(t * 0.9 + q.g) * u * 0.04;
          piuma(c, px, py, u * q.s * 1.6, Math.sin(t * 1.2 + q.g) * 0.8 + 0.4, 0.75, L1);
        });
        G.volo = { x: x, y: y, f: f };
        // lo stormo: uccelli neri che volano con lui, a onde, e lo superano
        for (k = 0; k < 9; k++) {
          var ux = ((caso(k * 3.7) + t * (0.05 + caso(k) * 0.05) + p * 0.6) % 1.3 - 0.15) * W, uy = H * (0.18 + caso(k * 9.1) * 0.6) + Math.sin(t * 1.3 + k * 2) * u * 0.03, us = u * (0.05 + caso(k * 5.3) * 0.06);
          if (Math.abs(ux - x) < s * 0.8 && Math.abs(uy - y) < s * 0.6) continue;
          uccello(c, ux, uy, us, G.calmo ? 0.3 : Math.sin(t * (7 + caso(k) * 4) + k), L1);
        }
        coniglio(c, x, y, s, { salto: 1, ali: ali, battito: batt, rot: -0.12, L1: L1 });
      }
    },
    { // 08 · PRESO DAL RAGNO: la tela si tesse, il ragno scende
      fondo: function (X, G, p, t) {
        var cap = tratto(p, 0.8, 0.95); if (!cap || !G.preso) return;
        var r = G.u * 0.32, x = G.preso[0], y = G.preso[1];
        var g = X.createRadialGradient(x, y, 0, x, y, r);
        g.addColorStop(0, 'rgba(196,33,28,' + (0.28 * cap * (0.6 + 0.4 * Math.sin(t * 14))).toFixed(3) + ')'); g.addColorStop(1, 'rgba(196,33,28,0)');
        X.fillStyle = g; X.fillRect(x - r, y - r, r * 2, r * 2);
      },
      disegna: function (c, G, p, t) {
        var u = G.u, L1 = G.L1, wx = G.cx + u * 0.05, wy = G.H * 0.45, R = u * 0.62, n = G.raggi.length, i, j;
        function ang(i) { return G.raggi[i % n].a + (i >= n ? 6.2832 : 0); }
        alone(c, wx, wy, R * 1.1, MV, 0.08);   // il buio verde dove sta la tela
        var mlx = wx + u * 0.28 - G.mx * u * 0.03, mly = wy - u * 0.22 - G.my * u * 0.015;   // la luna grande, dietro la tela
        alone(c, mlx, mly, u * 0.48, ML, 0.18);
        c.fillStyle = sfuma(c, mlx - u * 0.2, mly - u * 0.2, mlx + u * 0.2, mly + u * 0.2, ML, 0.4, 0.06); disco(c, mlx, mly, u * 0.2);
        buca(c, function () { c.fillStyle = 'rgba(0,0,0,.3)'; disco(c, mlx - u * 0.06, mly + u * 0.04, u * 0.035); disco(c, mlx + u * 0.07, mly - u * 0.07, u * 0.025); disco(c, mlx + u * 0.03, mly + u * 0.1, u * 0.02); });
        // i raggi della tela, dal centro in fuori
        var pr = tratto(p, 0, 0.22);
        c.lineCap = 'round';
        G.raggi.forEach(function (rg) {
          var l = R * rg.l * pr, x2 = wx + Math.cos(rg.a) * l, y2 = wy + Math.sin(rg.a) * l;
          c.strokeStyle = sfuma(c, wx, wy, x2, y2, MV, 0.75, 0.35); c.lineWidth = L1 * 0.75; linea(c, wx, wy, x2, y2);
        });
        // la spirale, giro dopo giro, che si affloscia fra un raggio e l'altro; sugli incroci la rugiada
        var gocce = [];
        for (j = 0; j < 10; j++) {
          var vis = tratto(p, 0.1 + j * 0.03, 0.14 + j * 0.03); if (!vis) break;
          var rr = R * (0.08 + j * 0.095), tot = Math.ceil(n * vis);
          tinta(c, MV, 0.55); c.lineWidth = L1 * 0.65; c.beginPath();
          for (i = 0; i <= tot; i++) {
            var a1 = ang(i), px = wx + Math.cos(a1) * rr, py = wy + Math.sin(a1) * rr;
            if (caso(i * 17 + j * 5) < 0.3) gocce.push([px, py, i * 1.7 + j]);
            if (!i) { c.moveTo(px, py); continue; }
            var mid = (ang(i - 1) + a1) / 2;
            c.quadraticCurveTo(wx + Math.cos(mid) * rr * 0.88, wy + Math.sin(mid) * rr * 0.88, px, py);
          }
          c.stroke();
        }
        gocce.forEach(function (g) { alone(c, g[0], g[1], L1 * 1.5, MB, 0.5 + 0.5 * Math.sin(t * 2 + g[2])); });
        // il coniglio, preso nella tela: si dibatte, poi il bozzolo lo chiude
        var cap = tratto(p, 0.78, 0.92), bx = wx - u * 0.14, by = wy + u * 0.15, cs = u * 0.16;
        var lotta = G.calmo ? 0 : Math.sin(t * 23) * u * 0.006 * (1 - cap * 0.8);
        coniglio(c, bx + lotta, by, cs, { salto: 1, ali: 0.85, battito: -0.5 + (G.calmo ? 0 : Math.sin(t * 17) * 0.14 * (1 - cap)), rot: 0.55, L1: L1 });
        if (cap) {
          c.lineWidth = L1 * 0.55;
          for (i = 0; i < 9; i++) { tinta(c, MB, (0.35 + caso(i) * 0.3) * cap); c.beginPath(); c.ellipse(bx, by, u * 0.12 * (1 - i * 0.04), u * 0.055, 0.5 + i * 0.3, 0, 6.2832 * cap); c.stroke(); }
        }
        // il ragno: scende lungo il suo filo e arriva
        var m = easeIO(tratto(p, 0.28, 0.84));
        var sx = lerp(wx + u * 0.62, bx + u * 0.17, m), sy = lerp(wy - u * 0.62, by - u * 0.13, m);
        tinta(c, MB, 0.4); c.lineWidth = L1 * 0.4; linea(c, wx + u * 0.9, wy - u * 0.9, sx, sy);
        ragno(c, sx, sy, u * 0.3, Math.atan2(bx - sx, -(by - sy)), t, m < 1 ? 1 : 0.25, L1);
        G.preso = [bx, by];
        G.extra = Math.max(G.extra, cap * 0.45);
      }
    },
    { // 09 · IL LOOP ETERNO: sagoma, coniglio, volo, ragno, e daccapo
      disegna: function (c, G, p, t) {
        var u = G.u, L1 = G.L1, cx = G.cx, cy = G.H * 0.5, R = u * 0.3, k;
        var rot = easeIO(p) * Math.PI * 0.5;
        var att = Math.floor(((p * 2.2) % 1) * 4);   // il passo acceso del ciclo
        G.extra = Math.max(G.extra, tratto(p, 0.8, 1) * 0.7);   // alla fine il loop si rompe nel crollo
        for (k = 0; k < 140; k++) {   // il vortice: tutto gira verso il centro, per sempre
          var fr = (k * 0.618034 + t * 0.025) % 1, ar = k * 2.39996 + t * 0.25 + fr * 4, rv = R * (0.15 + fr * 1.6);
          tinta(c, ML, 0.7 * Math.sin(fr * Math.PI)); disco(c, cx + Math.cos(ar) * rv, cy + Math.sin(ar) * rv, L1 * (0.3 + fr * 0.5));
        }
        // l'anello di fuori, lento, al contrario
        c.lineWidth = L1 * 0.5; tinta(c, MV, 0.22); c.setLineDash([L1 * 0.6, L1 * 1.6]); c.lineDashOffset = t * L1 * 3;
        c.beginPath(); c.arc(cx, cy, R * 1.32, 0, 6.2832); c.stroke(); c.setLineDash([]);
        alone(c, cx, cy, R * 0.75, MV, 0.1);
        c.lineCap = 'round'; c.lineWidth = L1 * 0.9;
        for (k = 0; k < 4; k++) {   // le frecce: la luce scorre lungo il cerchio
          var a0 = rot - Math.PI / 2 + k * Math.PI / 2 + 0.42, a1 = a0 + Math.PI / 2 - 0.84;
          tinta(c, MV, k === att ? 0.95 : 0.5);
          c.setLineDash([L1 * 2.2, L1 * 1.2]); c.lineDashOffset = -t * L1 * 6;
          c.beginPath(); c.arc(cx, cy, R, a0, a1); c.stroke(); c.setLineDash([]);
          var hx = cx + Math.cos(a1) * R, hy = cy + Math.sin(a1) * R, tg = a1 + Math.PI / 2, hl = L1 * 2.6;
          linea(c, hx, hy, hx - Math.cos(tg - 0.55) * hl, hy - Math.sin(tg - 0.55) * hl);
          linea(c, hx, hy, hx - Math.cos(tg + 0.55) * hl, hy - Math.sin(tg + 0.55) * hl);
        }
        for (k = 0; k < 10; k++) {   // le scintille che girano
          var as = rot + t * 0.9 + k / 10 * 6.2832;
          alone(c, cx + Math.cos(as) * R, cy + Math.sin(as) * R, L1 * 1.4, MB, 0.7);
        }
        for (k = 0; k < 4; k++) {
          var an = rot - Math.PI / 2 + k * Math.PI / 2, x = cx + Math.cos(an) * R, y = cy + Math.sin(an) * R;
          c.globalAlpha = k === att ? 1 : 0.5;
          if (k === 0) {
            alone(c, x, y, u * 0.12, MB, 0.55);
            sagoma(c, x, y + u * 0.085, u * 0.17, { L1: L1 });
          } else if (k === 1) coniglio(c, x, y, u * 0.09, { salto: 0, L1: L1 });
          else if (k === 2) coniglio(c, x, y, u * 0.09, { salto: 1, ali: 1, battito: G.calmo ? -0.3 : Math.sin(t * 8) * 0.5, L1: L1 });
          else ragno(c, x, y, u * 0.11, 0, t, 0.5, L1);
          c.globalAlpha = 1;
        }
      }
    }
  ];

  // un arto: un tronco di cono (piu' largo all'attacco), con le estremita' tonde
  function arto(c, x1, y1, x2, y2, w1, w2) {
    var dx = x2 - x1, dy = y2 - y1, l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    c.beginPath(); c.moveTo(x1 + nx * w1, y1 + ny * w1); c.lineTo(x2 + nx * w2, y2 + ny * w2); c.lineTo(x2 - nx * w2, y2 - ny * w2); c.lineTo(x1 - nx * w1, y1 - ny * w1); c.closePath(); c.fill();
    disco(c, x1, y1, w1); disco(c, x2, y2, w2);
  }
  function arcangelo(c, x, y, h, o) {
    var t = o.t || 0, br = o.brucia || 0, cade = o.cade || 0, batt = o.batt || 0;
    c.save(); c.translate(x, y); c.rotate(o.rot || 0);
    var col = o.col || '#fff'; c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    // le ali: attaccate dietro le spalle, vanno indietro e in su (mai sopra la testa); dall'osso pendono
    // le piume, separate, verso dietro e in giu'. Quella lontana un po' piu' chiara
    function ala(lontana) {
      var rx = -h * 0.05, ry = -h * 0.27;
      var a0 = (lontana ? -2.25 : -2.55) - batt * 0.45 - cade * 1.35, L1 = h * 0.3, L2 = h * 0.26;
      var ex = rx + Math.cos(a0) * L1, ey = ry + Math.sin(a0) * L1;                 // il gomito dell'ala
      var a1 = a0 - 0.35 - batt * 0.2, wx = ex + Math.cos(a1) * L2, wy = ey + Math.sin(a1) * L2;   // il polso
      c.globalAlpha = lontana ? 0.55 : 0.95;
      arto(c, rx, ry, ex, ey, h * 0.035, h * 0.025); arto(c, ex, ey, wx, wy, h * 0.025, h * 0.015);
      var n = 22;
      for (var k = 0; k < n; k++) {
        if (br > 0 && caso(k * 3.7 + (lontana ? 50 : 0)) < br * 0.8) continue;   // bruciando le piume se ne vanno
        var f = k / (n - 1);   // 0 la punta (dal polso), 1 la radice (vicino al corpo)
        var bx, by;
        if (f < 0.45) { var q = f / 0.45; bx = lerp(wx, ex, q); by = lerp(wy, ey, q); } else { var q2 = (f - 0.45) / 0.55; bx = lerp(ex, rx, q2); by = lerp(ey, ry, q2); }
        var an = a1 - 0.25 - f * (1.55 + batt * 0.3) + cade * 0.4 * Math.sin(t * 7 + k);   // la direzione della piuma
        var ln = h * (f < 0.3 ? 0.62 - f * 0.4 : 0.5 - (f - 0.3) * 0.45) * (1 - (lontana ? 0.1 : 0)) * (1 - br * 0.35 * caso(k * 9.1));
        var w = h * (0.022 + 0.01 * (1 - f));
        c.save(); c.translate(bx, by); c.rotate(an);
        c.beginPath(); c.moveTo(0, -w * 0.6); c.quadraticCurveTo(ln * 0.55, -w * 1.2, ln, 0); c.quadraticCurveTo(ln * 0.55, w * 1.1, 0, w * 0.6); c.closePath(); c.fill();
        c.restore();
      }
      for (k = 0; k < 10; k++) {   // le copritrici: piume corte sull'osso, a scaglie
        var f3 = k / 9, px = lerp(wx, rx, f3), py = lerp(wy, ry, f3), an3 = a1 - 0.8 - f3 * 0.6;
        c.save(); c.translate(px, py); c.rotate(an3); ovale(c, h * 0.08, 0, h * 0.09, h * 0.03); c.restore();
      }
      c.globalAlpha = 1;
    }
    ala(true);
    var mov = Math.sin(t * 9), mov2 = Math.sin(t * 7 + 1.3);
    // il busto: le spalle, il torace, la vita, il bacino
    c.beginPath();
    c.moveTo(-h * 0.085, -h * 0.31);
    c.bezierCurveTo(-h * 0.1, -h * 0.22, -h * 0.06, -h * 0.13, -h * 0.05, -h * 0.07);
    c.bezierCurveTo(-h * 0.07, -h * 0.02, -h * 0.07, h * 0.03, -h * 0.05, h * 0.06);
    c.lineTo(h * 0.05, h * 0.06);
    c.bezierCurveTo(h * 0.07, h * 0.03, h * 0.065, -h * 0.02, h * 0.05, -h * 0.07);
    c.bezierCurveTo(h * 0.06, -h * 0.13, h * 0.1, -h * 0.22, h * 0.085, -h * 0.31);
    c.quadraticCurveTo(0, -h * 0.35, -h * 0.085, -h * 0.31); c.fill();
    arto(c, 0, -h * 0.32, h * 0.012, -h * 0.385, h * 0.03, h * 0.027);   // il collo
    // la testa (guarda in su, verso il sole), i riccioli
    ovale(c, h * 0.015, -h * 0.445, h * 0.058, h * 0.068, 0.25);
    for (var r = 0; r < 7; r++) disco(c, -h * 0.02 + Math.cos(r * 0.9 - 2.9) * h * 0.055, -h * 0.46 + Math.sin(r * 0.9 - 2.9) * h * 0.05, h * 0.026);
    // le braccia: salendo, una tesa verso il sole e l'altra indietro e in giu'; cadendo, annaspano
    var B = cade > 0.05
      ? [[h * 0.07, -h * 0.29, h * 0.24, -h * (0.22 + 0.1 * mov), h * 0.4, -h * (0.12 + 0.18 * mov)], [-h * 0.07, -h * 0.29, -h * 0.22, -h * (0.2 - 0.1 * mov2), -h * 0.38, -h * (0.3 - 0.16 * mov2)]]
      : [[h * 0.07, -h * 0.3, h * 0.14, -h * 0.5, h * 0.2, -h * 0.7], [-h * 0.07, -h * 0.28, -h * 0.2, -h * 0.16, -h * 0.33, -h * 0.03]];
    B.forEach(function (b) {
      arto(c, b[0], b[1], b[2], b[3], h * 0.026, h * 0.02); arto(c, b[2], b[3], b[4], b[5], h * 0.02, h * 0.014);
      var an = Math.atan2(b[5] - b[3], b[4] - b[2]);   // la mano, le dita aperte
      c.lineWidth = h * 0.009;
      for (var d = -2; d <= 2; d++) linea(c, b[4], b[5], b[4] + Math.cos(an + d * 0.3) * h * 0.045, b[5] + Math.sin(an + d * 0.3) * h * 0.045);
    });
    // le gambe: coscia, polpaccio, piede; una tesa e una piegata (come chi si spinge in su); cadendo scalciano
    var Gm = cade > 0.05
      ? [[-h * 0.03, h * 0.05, -h * 0.12, h * 0.24, -h * (0.08 + 0.06 * mov2), h * 0.44], [h * 0.03, h * 0.05, h * 0.16, h * 0.2, h * (0.12 + 0.07 * mov), h * 0.4]]
      : [[-h * 0.03, h * 0.05, -h * 0.05, h * 0.27, -h * 0.07, h * 0.5], [h * 0.03, h * 0.05, h * 0.13, h * 0.22, h * 0.06, h * 0.4]];
    Gm.forEach(function (g) {
      arto(c, g[0], g[1], g[2], g[3], h * 0.045, h * 0.028); arto(c, g[2], g[3], g[4], g[5], h * 0.028, h * 0.015);
      var an = Math.atan2(g[5] - g[3], g[4] - g[2]); arto(c, g[4], g[5], g[4] + Math.cos(an + 0.5) * h * 0.06, g[5] + Math.sin(an + 0.5) * h * 0.06, h * 0.014, h * 0.01);
    });
    ala(false);
    // la brace: dove brucia il disegno diventa rosso (solo dove c'e' gia' qualcosa): parte dalle ali e dagli orli
    if (br > 0 && !o.senzaBrace) {
      c.globalCompositeOperation = 'source-atop';
      for (var k2 = 0; k2 < 40; k2++) {
        if (caso(k2 * 1.9) > br * 1.15) continue;
        c.fillStyle = 'rgba(255,255,255,' + (0.55 + 0.45 * Math.abs(Math.sin(t * 5 + k2))).toFixed(2) + ')';   // brucia: il nero si accende di codice bianco
        var bx2 = -h * 0.1 - caso(k2 * 4.3) * h * 0.55 * (k2 % 3 ? 1 : 0.2), by2 = (caso(k2 * 7.7) - 0.7) * h * 0.9;
        disco(c, bx2, by2, h * (0.03 + 0.07 * caso(k2 * 2.2)) * (0.4 + br));
      }
      c.globalCompositeOperation = 'source-over';
    }
    c.restore();
  }
  /* ---------------- 10 · IL BAMBINO CON LE ALI, IL SOLE, IL MARE, LA SPIAGGIA ----------------
     A codice come tutto il resto. Una sola figura: un bambino in sagoma nera con le ali.
     Sale verso il sole lasciando una scia di codice; arriva a toccarlo e brucia (il nero si
     accende di codice bianco, le piume si staccano); cade, la camera lo segue giu', entra nel
     mare (lo spruzzo, i cerchi, scende sotto l'acqua). Poi la spiaggia: le onde lo portano a
     riva, resta steso; si rialza senza ali, ed e' la sagoma: se ne va nel bosco, verso il
     coniglio (la 06). E il loop ricomincia. ---------------- */
  function cielo10(c, G, t, su, luce, k0) {   // il sole, i raggi, le nuvole, le stelle; su: quanto e' salita la camera
    var W = G.W, H = G.H, u = G.u, L1 = G.L1, S = G.sole10, k;
    var sx = S.x, sy = S.y - su;
    if (sy + S.r * 6 < 0) return;
    alone(c, sx, sy, S.r * 4.5, MB, 0.16 * luce);
    alone(c, sx, sy, S.r * 2.2, MB, 0.4 * luce);
    c.lineCap = 'round';
    for (k = 0; k < 30; k++) {   // i raggi, lunghi verso il basso
      var an = (k / 30) * 6.2832 + t * 0.03, ln = S.r * (1.5 + 1.6 * caso(k * 3.7) * (Math.sin(an) > 0 ? 1.6 : 0.7) + 0.15 * Math.sin(t * 2 + k));
      c.strokeStyle = sfuma(c, sx + Math.cos(an) * S.r, sy + Math.sin(an) * S.r, sx + Math.cos(an) * ln, sy + Math.sin(an) * ln, MB, 0.6 * luce, 0);
      c.lineWidth = L1 * (k % 3 ? 0.5 : 1.1); linea(c, sx + Math.cos(an) * S.r, sy + Math.sin(an) * S.r, sx + Math.cos(an) * ln, sy + Math.sin(an) * ln);
    }
    var gd = c.createRadialGradient(sx - S.r * 0.2, sy - S.r * 0.2, 0, sx, sy, S.r);
    gd.addColorStop(0, 'rgba(255,255,255,' + luce + ')'); gd.addColorStop(1, 'rgba(255,255,255,' + (0.92 * luce) + ')');
    c.fillStyle = gd; disco(c, sx, sy, S.r);
    // le nuvole: banchi lontani (freddi), l'orlo verso il sole acceso
    G.nubi10.forEach(function (n) {
      var nx = n.x + Math.sin(t * 0.02 * n.v + n.d * 6) * u * 0.02, ny = n.y - su * (0.7 + n.d * 0.3);
      if (ny < -n.r || ny > H + n.r) return;
      c.save(); c.translate(nx, ny); c.scale(1, 0.55); alone(c, 0, 0, n.r, MB, 0.16 * luce); c.restore();
      var dx = sx - nx, dy = sy - ny, dd = Math.hypot(dx, dy) || 1;
      if (dd < u * 1.1) { c.save(); c.translate(nx + dx / dd * n.r * 0.35, ny + dy / dd * n.r * 0.2); c.scale(1, 0.45); alone(c, 0, 0, n.r * 0.6, MB, 0.3 * luce * (1 - dd / (u * 1.1))); c.restore(); }
    });
  }
  function mare10(c, G, t, y0, luce, riflesso) {   // il mare dall'orizzonte y0 in giu': le onde a codice, il riflesso del sole
    var W = G.W, H = G.H, u = G.u, L1 = G.L1, j, xx;
    if (y0 > H) return;
    c.fillStyle = sfuma(c, 0, y0, 0, H, MV, 0.1 * luce, 0.03 * luce); c.fillRect(0, y0, W, H - y0);
    tinta(c, MB, 0.55 * luce); c.lineWidth = L1 * 0.5; linea(c, 0, y0, W, y0);   // l'orizzonte
    for (j = 0; j < 30; j++) {
      var zz = j / 29, wy = y0 + 3 + Math.pow(zz, 1.8) * Math.max(10, H - y0) * 1.1, amp = L1 * (0.3 + zz * 2.5), lam = u * (0.04 + zz * 0.25), ph = t * (0.4 + zz * 0.8) + j * 1.7;
      if (wy > H + 10) break;
      c.lineWidth = L1 * (0.22 + zz * 0.55);
      for (xx = -20; xx < W; xx += u * 0.02 * (1 + zz * 2)) {
        var st = u * 0.02 * (1 + zz * 2), s1 = Math.sin(xx / lam * 6.283 + ph) + 0.4 * Math.sin(xx / lam * 14.3 - ph * 1.2 + j), s2 = Math.sin((xx + st) / lam * 6.283 + ph) + 0.4 * Math.sin((xx + st) / lam * 14.3 - ph * 1.2 + j);
        if (caso(Math.floor(xx / 37) * 3.1 + j * 7.7) < 0.3) continue;
        if (s1 > 0.95) tinta(c, MB, (0.6 + 0.4 * zz) * luce); else tinta(c, MV, (0.3 + 0.5 * zz) * luce);
        linea(c, xx, wy - s1 * amp, xx + st, wy - s2 * amp);
      }
    }
    if (riflesso > 0) for (j = 0; j < 40; j++) {   // il riflesso: trattini bianchi che tremano sotto il sole
      var z2 = Math.pow(caso(j * 1.3), 1.3), ry = y0 + 4 + z2 * (H - y0) * 0.9, rw = u * (0.01 + z2 * 0.06) * (0.5 + caso(j * 5.1)), rx = G.sole10.x + (caso(j * 3.7) - 0.5) * G.sole10.r * (0.6 + z2 * 2) + Math.sin(t * 1.5 + j) * L1;
      tinta(c, MB, (0.3 + 0.5 * Math.abs(Math.sin(t * 2 + j * 1.7))) * riflesso * luce); c.lineWidth = L1 * (0.4 + z2); linea(c, rx - rw / 2, ry, rx + rw / 2, ry);
    }
  }
  // il bambino: la sagoma nera (un buco nel disegno) con l'alone bianco intorno, come la sagoma della 06
  function bimbo10(c, x, y, h, o) {
    var bat = o.batt || 0, base = { t: o.t, brucia: o.brucia, cade: o.cade, rot: o.rot, batt: bat };
    c.save(); c.translate(x, y); c.scale(1.07, 1.07); c.translate(-x, -y);
    arcangelo(c, x, y, h, { t: o.t, brucia: o.brucia, cade: o.cade, rot: o.rot, batt: bat, col: 'rgba(255,255,255,.3)', senzaBrace: true });
    c.restore();
    base.col = 'rgb(' + MN + ')';
    arcangelo(c, x, y, h, base);
  }
  function prepara10(G) {
    if (G.nubi10 && G.nubi10.W === G.W && G.nubi10.H === G.H) return;
    var r = rng(1010), W = G.W, H = G.H, u = G.u, L = [];
    [[0.08, 0.5, 0.24, 0.1, 26], [0.92, 0.52, 0.24, 0.11, 26], [0.16, 0.12, 0.26, 0.07, 18], [0.86, 0.1, 0.26, 0.07, 18], [0.5, 0.64, 0.7, 0.04, 24]].forEach(function (b) {
      for (var k = 0; k < b[4]; k++) {
        var gx = (r() + r() + r() - 1.5) / 1.5, gy = r() + r() - 1;
        L.push({ x: (b[0] + gx * b[2]) * W, y: (b[1] + gy * b[3]) * H, r: u * (0.05 + r() * r() * 0.14), v: 0.5 + r() * 1.5, d: r() });
      }
    });
    L.W = W; L.H = H; G.nubi10 = L;
    G.piume10 = []; for (var k = 0; k < 14; k++) G.piume10.push({ x: r(), y: r(), a: r() * 6.3, s: 0.6 + r() * 0.8 });
  }
  var S10 = {
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, k;
      G.limpido = Math.max(G.limpido, tratto(p, 0, 0.05) * (1 - tratto(p, 0.97, 1)));
      G.sole10 = { x: G.cx + u * 0.02, y: H * 0.24, r: u * 0.13 };
      prepara10(G);
      var S = G.sole10, Yh = H * 0.74, luce = tratto(p, 0, 0.06);
      var spiaggia = tratto(p, 0.84, 0.88);   // il passaggio alla spiaggia (un nero in mezzo)
      if (p >= 0.665 && p < 0.88) {
        /* L'ABISSO: sotto il mare. In alto la superficie che si allontana, la luce che scende a fasci;
           le pareti di roccia ai lati che si stringono e corrono in su; la neve marina; lui che affonda
           girando piano, le ali che galleggiano, le bolle che salgono, sempre piu' piccolo e piu' buio,
           finche' il nero se lo prende */
        var d = easeIO(tratto(p, 0.665, 0.85)), vis2 = 1 - spiaggia, prof = d * H * 2.6;
        c.globalAlpha = vis2;
        var ys = H * 0.1 - prof * 0.55;   // la superficie, che sale via
        if (ys > -H * 0.2) {
          tinta(c, MV, 0.12); c.fillRect(0, 0, W, Math.max(0, ys));
          tinta(c, MB, 0.85); c.lineWidth = L1 * 0.9; c.beginPath();
          for (var xs = 0; xs <= W; xs += u * 0.015) { var yy0 = ys + Math.sin(xs * 0.02 + t * 1.6) * L1 * 1.2 + Math.sin(xs * 0.051 - t) * L1 * 0.6; if (xs) c.lineTo(xs, yy0); else c.moveTo(xs, yy0); }
          c.stroke();
        }
        for (k = 0; k < 11; k++) {   // i fasci di luce dall'alto, che oscillano e si spengono scendendo
          var bxr = W * (0.08 + k * 0.085) + Math.sin(t * 0.3 + k * 1.7) * u * 0.04, lun = H * (0.5 + caso(k * 3.1) * 0.6), inc = (caso(k * 7.7) - 0.5) * 0.35;
          c.fillStyle = sfuma(c, bxr, ys, bxr + inc * lun, ys + lun, MB, 0.42 * (1 - d * 0.8) * (0.55 + 0.45 * Math.sin(t * 0.8 + k)), 0);
          var lw2 = u * (0.015 + caso(k * 5.3) * 0.03);
          c.beginPath(); c.moveTo(bxr - lw2, ys); c.lineTo(bxr + lw2, ys); c.lineTo(bxr + inc * lun + lw2 * 3, ys + lun); c.lineTo(bxr + inc * lun - lw2 * 3, ys + lun); c.fill();
        }
        c.fillStyle = sfuma(c, 0, Math.max(0, ys), 0, H, MV, 0.1 * (1 - d), 0); c.fillRect(0, Math.max(0, ys), W, H);   // l'acqua, sempre piu' buia
        // le pareti dell'abisso: roccia a spigoli, si stringono scendendo
        for (var lato = -1; lato <= 1; lato += 2) {
          c.beginPath();
          var x0w = lato < 0 ? 0 : W; c.moveTo(x0w, -10);
          for (var yw = -10; yw <= H + 20; yw += u * 0.03) {
            var mondo = yw + prof, stretta = 0.04 + 0.3 * cl((mondo - H * 0.3) / (H * 2.6));
            var rx = W * stretta + (caso(Math.floor(mondo / (u * 0.03)) * 1.37 + lato * 9) - 0.5) * u * 0.07 + Math.sin(mondo * 0.006 + lato) * u * 0.05;
            c.lineTo(lato < 0 ? rx : W - rx, yw);
          }
          c.lineTo(x0w, H + 20); c.closePath();
          tinta(c, MV, 0.07); c.fill();
          tinta(c, MV, 0.55); c.lineWidth = L1 * 0.7; c.stroke();
        }
        for (k = 0; k < 140; k++) {   // la neve marina, che scende piano mentre si affonda
          var mx = caso(k * 2.3) * W + Math.sin(t * 0.3 + k) * L1 * 2, my = (((caso(k * 5.9) * H * 3 + t * 6 - prof * 0.9) % H) + H) % H;
          tinta(c, MB, 0.3 + 0.45 * caso(k * 1.1)); disco(c, mx, my, L1 * (0.3 + 0.35 * caso(k * 4.4)));
        }
        // lui: affonda girando piano, le ali che galleggiano
        var ax = W * 0.5 + Math.sin(t * 0.4) * u * 0.05, ay = H * 0.34 + d * H * 0.26, ah = u * 0.3 * (1 - 0.82 * d);
        for (k = 0; k < 24; k++) {   // le bolle che salgono da lui
          var bz = (caso(k * 3.7) + t * (0.15 + caso(k) * 0.2)) % 1;
          tinta(c, MB, 0.7 * (1 - bz) * (1 - d * 0.7)); c.lineWidth = L1 * 0.4;
          c.beginPath(); c.arc(ax + (caso(k * 1.3) - 0.5) * ah * 0.6 + Math.sin(t * 2 + k) * L1, ay - bz * H * 0.45, L1 * (0.4 + caso(k * 2.2) * 0.9) * (1 + bz), 0, 6.283); c.stroke();
        }
        if (ah > L1 * 1.5) {
          c.globalAlpha = vis2 * (1 - d * 0.35);
          bimbo10(c, ax, ay, ah, { t: t, brucia: 0, cade: 1, rot: Math.PI * 0.92 + Math.sin(t * 0.25) * 0.3 + d * 2.2, batt: -0.4 + Math.sin(t * 0.7) * 0.25 });
          c.globalAlpha = vis2;
        }
        buio(c, W / 2, H * 1.05, u * (0.4 + d * 1.2), 0.9 * d);   // il fondo: il nero che sale e se lo prende
        c.globalAlpha = 1;
      } else if (p < 0.665) {
        var vis = 1 - spiaggia;
        c.globalAlpha = vis;
        // la camera: ferma mentre sale, poi segue la caduta giu' fino al mare, poi entra sott'acqua
        var cad = tratto(p, 0.5, 0.66), su = easeIO(cad) * H * 0.62 + easeIO(tratto(p, 0.66, 0.74)) * H * 0.25;
        cielo10(c, G, t, su, luce);
        mare10(c, G, t, Yh - su, luce, 1 - cad * 0.6);
        // il bambino: la strada di salita (verso il sole), la sosta al sole, la caduta (verso il mare)
        var P0 = [W * 0.14, H * 0.92], C0 = [W * 0.18, H * 0.4], P1 = [S.x - S.r * 0.75, S.y + S.r * 0.75], x, y, h, rot, br = 0, cade = 0;
        var e = easeIO(tratto(p, 0.05, 0.42)), m = 1 - e;
        if (p < 0.42) {
          x = m * m * P0[0] + 2 * m * e * C0[0] + e * e * P1[0]; y = m * m * P0[1] + 2 * m * e * C0[1] + e * e * P1[1];
          var dx = 2 * m * (C0[0] - P0[0]) + 2 * e * (P1[0] - C0[0]), dy = 2 * m * (C0[1] - P0[1]) + 2 * e * (P1[1] - C0[1]);
          h = u * lerp(0.2, 0.3, e); rot = Math.atan2(dx, -dy) * 0.8;
        } else if (p < 0.5) {
          var k1 = tratto(p, 0.42, 0.5);
          x = P1[0] + Math.sin(t * 23) * L1 * 0.4 * k1; y = P1[1]; h = u * 0.3; rot = 0.55 + Math.sin(t * 17) * 0.05 * k1; br = k1 * 0.7;
        } else {
          var f = tratto(p, 0.5, 0.7), g = Math.pow(f, 1.6);
          x = lerp(P1[0], W * 0.72, f) + Math.sin(f * 9) * u * 0.03; y = lerp(P1[1], Yh + u * 0.05, g) - su;
          h = u * 0.3 * (1 - 0.2 * f); rot = Math.PI * 0.85 + f * 5; br = 0.7 + 0.3 * f; cade = 1;
          if (p > 0.66) { var sotto = tratto(p, 0.66, 0.74); y = Yh - su + u * 0.03 + sotto * u * 0.35; br = 0.3 * (1 - sotto); }   // sotto l'acqua scende piano
        }
        // la scia di codice dietro di lui: punti che restano dove e' passato
        if (p > 0.06 && p < 0.7) {
          for (k = 0; k < 70; k++) {
            var ag = k / 70, q = Math.max(0.05, p - ag * 0.2), ee = easeIO(tratto(q, 0.05, 0.42)), mm = 1 - ee, qx, qy;
            if (q < 0.42) { qx = mm * mm * P0[0] + 2 * mm * ee * C0[0] + ee * ee * P1[0]; qy = mm * mm * P0[1] + 2 * mm * ee * C0[1] + ee * ee * P1[1]; }
            else if (q < 0.5) { qx = P1[0]; qy = P1[1]; }
            else { var ff = tratto(q, 0.5, 0.7); qx = lerp(P1[0], W * 0.72, ff) + Math.sin(ff * 9) * u * 0.03; qy = lerp(P1[1], Yh + u * 0.05, Math.pow(ff, 1.6)) - su; }
            for (var l = 0; l < 2; l++) {
              var hh = caso(k * 7.1 + l * 31), sp = (hh - 0.5) * u * 0.05 * (0.4 + ag);
              tinta(c, MB, (1 - ag) * (0.45 + 0.5 * caso(k * 3.3 + l)));
              disco(c, qx + sp, qy + u * 0.12 + ag * ag * u * 0.06 * (p < 0.5 ? 1 : -1), L1 * 0.45);
            }
          }
        }
        // le piume che si staccano bruciando, e cadono piano
        if (p > 0.44) G.piume10.forEach(function (pm, j) {
          var dd = tratto(p, 0.44 + j * 0.006, 0.74), px = P1[0] + (pm.x - 0.5) * u * 0.4 + Math.sin(t + j) * u * 0.03, py = P1[1] + dd * H * 0.7 - su;
          if (dd > 0 && dd < 1) piuma(c, px, py, u * 0.022 * pm.s, pm.a + t * 0.8, 0.85 * (1 - dd), L1);
        });
        if (p < 0.74) {
          if (p > 0.66) c.globalAlpha = vis * (1 - tratto(p, 0.66, 0.74) * 0.75);   // sotto l'acqua si vede appena
          bimbo10(c, x, y, h, { t: t, brucia: br, cade: cade, rot: rot, batt: cade ? Math.sin(t * 11) * 0.5 : Math.sin(t * 4.5) * 0.35 });
          c.globalAlpha = vis;
          if (br > 0.2) for (k = 0; k < 18; k++) {   // le scintille di codice che salgono dal fuoco
            var fz = (caso(k * 7.3) + t * (1 + caso(k))) % 1;
            tinta(c, MB, (1 - fz) * br); disco(c, x + (caso(k * 2.7) - 0.5) * h * 0.8, y - fz * h * 0.8 + (caso(k * 4.1) - 0.5) * h * 0.4, L1 * (0.4 + 0.5 * (1 - fz)));
          }
        }
        // lo spruzzo e i cerchi, dove entra nell'acqua; poi le bolle che salgono
        var sp2 = tratto(p, 0.645, 0.74);
        if (sp2 > 0) {
          var ix = W * 0.72 + Math.sin(9) * u * 0.03, iy = Yh - su;
          for (k = 0; k < 60; k++) {
            var an2 = -Math.PI * (0.2 + caso(k * 1.7) * 0.6), v = u * (0.1 + caso(k * 3.9) * 0.3), tau = sp2 * 1.3;
            var spx = ix + Math.cos(an2) * v * tau, spy = iy + Math.sin(an2) * v * tau + u * 0.45 * tau * tau;
            if (spy < iy + 3) { tinta(c, MB, 0.9 * (1 - sp2)); disco(c, spx, spy, L1 * 0.55); }
          }
          c.lineWidth = L1 * 0.6;
          for (k = 0; k < 4; k++) { var rr = u * (0.02 + sp2 * 0.32) * (1 - k * 0.22); tinta(c, MB, 0.6 * (1 - sp2)); c.beginPath(); c.ellipse(ix, iy + 2, rr, rr * 0.14, 0, 0, 6.283); c.stroke(); }
          for (k = 0; k < 16; k++) { var bz = (caso(k * 5.3) + t * 0.4) % 1; tinta(c, MB, 0.6 * sp2 * (1 - bz)); disco(c, ix + (caso(k * 1.1) - 0.5) * u * 0.1, iy + u * 0.35 * (1 - bz) + u * 0.04, L1 * (0.4 + caso(k) * 0.5)); }
        }
        c.globalAlpha = 1;
      } else {
        if (p < 0.88) return;
        /* LA SPIAGGIA: il mare di notte, la riva; le onde lo portano su e tornano indietro.
           Resta steso sulla sabbia, le ali bagnate; poi si alza (senza ali: e' la sagoma) e va nel bosco */
        var vb = tratto(p, 0.88, 0.91) * (1 - tratto(p, 0.985, 1)), Yo = H * 0.36;
        c.globalAlpha = vb;
        // la luna bassa, il suo riflesso; le stelle
        var lx = W * 0.78, ly = H * 0.18, lr = u * 0.05;
        alone(c, lx, ly, lr * 3, MB, 0.2); tinta(c, MB, 0.9); disco(c, lx, ly, lr);
        buca(c, function () { c.fillStyle = 'rgba(0,0,0,.9)'; disco(c, lx + lr * 0.45, ly - lr * 0.2, lr * 0.9); });
        G.stelle.forEach(function (st, j) { if (j % 3 || st.y * H > Yo - 6) return; tinta(c, st.verde ? MV : MB, st.a * (0.5 + 0.5 * Math.sin(t * st.f + st.ph))); disco(c, st.x * W, st.y * H, L1 * st.r * 0.8); });
        // il mare lontano, a righe
        for (k = 0; k < 16; k++) {
          var zy = Yo + Math.pow(k / 15, 1.6) * H * 0.26, ampy = L1 * (0.2 + k * 0.08);
          tinta(c, k % 4 ? MV : MB, 0.25 + k * 0.03); c.lineWidth = L1 * (0.35 + k * 0.04); c.beginPath();
          for (var xs = 0; xs <= W; xs += u * 0.02) { var yw = zy + Math.sin(xs * 0.01 + t * (0.6 + k * 0.05) + k) * ampy; if (xs) c.lineTo(xs, yw); else c.moveTo(xs, yw); }
          c.stroke();
        }
        tinta(c, MB, 0.3); for (k = 0; k < 18; k++) { var rz = caso(k * 1.9); c.lineWidth = L1 * 0.4; var rxx = lx + (caso(k * 3.1) - 0.5) * u * 0.08 * (1 + rz * 2), ryy = Yo + 4 + rz * H * 0.24; linea(c, rxx - u * 0.02, ryy, rxx + u * 0.02, ryy); }
        // la riva: la schiuma che sale e si ritira (onde vere, lente), la sabbia bagnata, la sabbia asciutta
        var Ys = H * 0.66, onda = Math.sin(t * 0.55) * 0.5 + 0.5, cresta = Ys - H * 0.06 + onda * H * 0.08;
        c.fillStyle = sfuma(c, 0, Ys - H * 0.04, 0, H, MB, 0.06, 0.14); c.fillRect(0, Ys - H * 0.04, W, H);   // la sabbia
        for (k = 0; k < 220; k++) { var gx2 = caso(k * 2.3) * W, gy2 = Ys + caso(k * 5.7) * (H - Ys); tinta(c, MB, 0.25 + 0.35 * caso(k)); disco(c, gx2, gy2, L1 * 0.35); }   // i granelli
        c.lineCap = 'round';
        for (k = 0; k < 3; k++) {   // tre lingue di schiuma, una dietro l'altra
          var ck = cresta - k * H * 0.035 + Math.sin(t * 0.55 - k * 0.9) * H * 0.02;
          tinta(c, MB, 0.7 - k * 0.18); c.lineWidth = L1 * (1.1 - k * 0.25); c.beginPath();
          for (var xs2 = 0; xs2 <= W; xs2 += u * 0.015) { var yf = ck + Math.sin(xs2 * 0.012 + k * 2 + t * 0.3) * H * 0.012 + Math.sin(xs2 * 0.041 + k) * H * 0.006; if (xs2) c.lineTo(xs2, yf); else c.moveTo(xs2, yf); }
          c.stroke();
        }
        c.fillStyle = sfuma(c, 0, Yo + H * 0.2, 0, cresta, MV, 0.06, 0.18); c.fillRect(0, Yo + H * 0.2, W, cresta - Yo - H * 0.2);   // l'acqua bassa che arriva
        // le piume sparse sulla sabbia
        G.piume10.forEach(function (pm, j) { if (j % 2) return; piuma(c, W * (0.25 + pm.x * 0.5), Ys + H * 0.06 + pm.y * H * 0.16, u * 0.02 * pm.s, pm.a, 0.55, L1); });
        // lui: steso sulla riva, la schiuma che gli arriva addosso; poi si alza ed e' la sagoma, e va nel bosco
        var bx = W * 0.45, by = Ys + H * 0.08, alza = easeIO(tratto(p, 0.935, 0.96)), va = easeIO(tratto(p, 0.96, 0.995));
        if (alza < 0.02) {
          bimbo10(c, bx, by, u * 0.26, { t: 0, brucia: 0, cade: 1, rot: Math.PI / 2 + Math.sin(t * 0.55) * 0.02, batt: -0.6 });   // steso, le ali aperte e bagnate
        } else {
          var hs = u * 0.42 * alza + u * 0.12;
          // il bosco, a destra: dove andra'
          G.alberi.forEach(function (sg) { if (sg[0] < 0.62) return; tinta(c, MV, sg[5] * 0.5 * alza); c.lineWidth = Math.max(L1 * 0.5, sg[4] * W); linea(c, sg[0] * W, Ys + H * 0.05, sg[2] * W, sg[3] * H * 0.6); });
          sagoma(c, lerp(bx, W * 0.86, va), by + H * 0.04, hs, { passo: va * Math.PI * 6, L1: L1, chino: (1 - alza) * 0.8 });
        }
        c.globalAlpha = 1;
      }
    }
  };

  // ogni sezione dice la sua scena: le storie 05-09, e fra l'una e l'altra una transizione
  var PER = { '05': SCENE[0], '06': SCENE[1], '07': SCENE[2], '08': SCENE[3], '09': SCENE[4], '10': S10, occhio: T_OCCHIO, bocca: T_BOCCA, tela: T_TELA, porta: T_PORTA };

  /* ---------------- i segni: dal piu' leggero al piu' pieno ---------------- */
  var RAMPA_B = '.\'`^",:;Il!i><~+_-?][}{1)(|tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$';
  var RAMPA_V = '.,:;-=+*o0O8#%@';
  var ROTTI = '#%&@$?!<>/\\|01';
  var LIV = 6;   // le intensita' per colore
  function secchiColore() {
    var s = [], k;
    for (k = 0; k < LIV; k++) { var a = (0.16 + 0.84 * k / (LIV - 1)).toFixed(2); s.push(k === LIV - 1 ? 'rgba(255,96,78,1)' : 'rgba(206,44,36,' + a + ')'); }   // 0-5 il rosso (era il verde del terminale)
    for (k = 0; k < LIV; k++) { var b = (0.18 + 0.82 * k / (LIV - 1)).toFixed(2); s.push(k === LIV - 1 ? 'rgba(250,247,240,1)' : 'rgba(233,226,214,' + b + ')'); }   // 6-11 il bianco
    s.push('rgba(255,59,43,1)');                                   // 12 gli occhi
    s.push('rgba(196,33,28,.5)', 'rgba(232,46,36,.95)');          // 13-14 il verde che si guasta
    for (k = 0; k < 5; k++) s.push('rgba(150,136,130,' + (0.14 + 0.66 * k / 4).toFixed(2) + ')');   // 15-19 il lontano: grigio
    return s;
  }
  var SECCHI = secchiColore();
  var cBar = 124, cMeno = 45, cSl = 47, cBs = 92, cAt = 64;
  function codici(s) { var a = new Uint16Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
  var aRB = codici(RAMPA_B), aRV = codici(RAMPA_V), aRO = codici(ROTTI);

  function avvia(o) {
    var L = o.L, sezioni = Array.prototype.slice.call(o.sezioni || []), calmo = !!o.calmo;
    var guasto = typeof o.guasto === 'function' ? o.guasto : function () { return 0; };
    if (!L || !sezioni.length) return null;
    if (!document.getElementById('lm-storia-css')) {
      var st = document.createElement('style'); st.id = 'lm-storia-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    var cv = document.createElement('canvas'); cv.className = 'storia'; cv.setAttribute('aria-hidden', 'true');
    L.insertBefore(cv, L.querySelector('.pagina'));
    var X = cv.getContext('2d');
    var cv2 = document.createElement('canvas'); cv2.className = 'storia-luce'; cv2.setAttribute('aria-hidden', 'true');
    L.insertBefore(cv2, L.querySelector('.pagina'));
    var Y = cv2.getContext('2d');
    var pmx = 0, pmy = 0, scossaFino = 0;
    function punta(e) { pmx = e.clientX / innerWidth * 2 - 1; pmy = e.clientY / innerHeight * 2 - 1; }
    addEventListener('pointermove', punta, { passive: true });
    var M = document.createElement('canvas'), MC = M.getContext('2d', { willReadFrequently: true });
    var U = document.createElement('canvas'), UC = U.getContext('2d');   // il disegno levigato
    var G = null, W = 0, H = 0, dpr = 1, vivo = true, prima = 0, pulito = true, inVista = false, secchi = [], caselle = null;

    function misura() {
      var w = L.clientWidth || innerWidth, h = L.clientHeight || innerHeight;
      if (G && w === W && h === H) return;
      W = w; H = h;
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv2.width = Math.round(W / 2); cv2.height = Math.round(H / 2);
      var fs = W < 600 ? 6 : W < 1100 ? 7 : W < 1700 ? 8 : W < 2400 ? 9 : 11;   // caratteri piccoli: piu' dettaglio
      X.setTransform(1, 0, 0, 1, 0, 0); X.font = fs + 'px ' + FONT;
      var cw = X.measureText('0').width || fs * 0.55, ch = Math.round(fs * 1.15);
      G = { W: W, H: H, fs: fs, cw: cw, ch: ch, L1: (cw + ch) / 2, u: Math.min(W, H), cx: W > 900 ? W * 0.58 : W * 0.5, calmo: calmo, mx: 0, my: 0, giri: 0 };
      G.cols = Math.ceil(W / cw); G.rows = Math.ceil(H / ch);
      M.width = G.cols; M.height = G.rows;
      prepara(G);
      secchi = SECCHI.map(function () { return new Uint16Array(G.cols).fill(32); });
      caselle = new Float32Array(G.cols * G.rows);
      for (var i = 0; i < caselle.length; i++) caselle[i] = caso(i * 0.731 + 3.1);
    }

    function disegna(ora) {
      if (L.classList.contains('lm-fuori')) return;
      misura();
      var t = calmo ? 0 : ora / 1000, vis = [], k;
      for (k = 0; k < sezioni.length; k++) {
        var r = sezioni[k].getBoundingClientRect();
        if (r.bottom <= 0 || r.top >= H) continue;
        var oy = r.top > 0 ? r.top : (r.bottom < H ? r.bottom - H : 0);
        vis.push({ s: PER[sezioni[k].dataset.n] || SCENE[0], oy: oy, p: cl(-r.top / Math.max(1, r.height - H)) });
      }
      inVista = vis.length > 0;
      if (!inVista) { if (!pulito) { X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, cv.width, cv.height); Y.clearRect(0, 0, cv2.width, cv2.height); pulito = true; } return; }
      G.giri = o.giri ? o.giri() : 0;
      if (!calmo) { G.mx += (pmx - G.mx) * 0.06; G.my += (pmy - G.my) * 0.06; }
      pulito = false;
      var cols = G.cols, rows = G.rows, cw = G.cw, ch = G.ch;
      // 1 · la maschera: ogni scena disegna le sue figure, una casella per carattere
      G.extra = 0; G.volo = null; G.preso = null; G.limpido = 0;
      MC.setTransform(1, 0, 0, 1, 0, 0); MC.globalAlpha = 1; MC.globalCompositeOperation = 'source-over';
      MC.clearRect(0, 0, cols, rows);
      vis.forEach(function (v) {
        G.oy = v.oy;
        MC.setTransform(1 / cw, 0, 0, 1 / ch, 0, v.oy / ch);
        MC.save(); MC.beginPath(); MC.rect(0, 0, W, H); MC.clip(); v.s.disegna(MC, G, v.p, t); MC.restore();
      });
      var d = MC.getImageData(0, 0, cols, rows).data;
      var giri = G.giri, cr = cl(guasto() * 0.5 + G.extra + giri * 0.06);
      if (ora < scossaFino) cr = Math.max(cr, 0.85);   // il salto del loop: un colpo di guasto
      if (G.limpido) cr = Math.min(cr, 0.04 + (1 - G.limpido) * cr);   // la 10: il disegno pulito, niente strappi
      // 2 · lo schermo: i fondi, poi il nero della sagoma, poi i segni
      X.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (calmo) X.clearRect(0, 0, W, H);
      else { X.globalCompositeOperation = 'destination-out'; X.fillStyle = 'rgba(0,0,0,.5)'; X.fillRect(0, 0, W, H); X.globalCompositeOperation = 'source-over'; }   // il fosforo: quello di prima sfuma, non sparisce
      vis.forEach(function (v) { if (v.s.fondo) { X.save(); X.translate(0, v.oy); v.s.fondo(X, G, v.p, t); X.restore(); } });
      /* 1b · IL DISEGNO LEVIGATO: la stessa scena, disegnata anche a piena risoluzione (a meta', per il peso)
         nei colori dello schermo (il verde del terminale, il bianco, il nero pieno), sotto i segni: le figure
         si leggono intere e morbide, e i caratteri ci stanno sopra come una trama */
      var Uw = Math.ceil(W / 2), Uh = Math.ceil(H / 2);
      if (U.width !== Uw || U.height !== Uh) { U.width = Uw; U.height = Uh; }
      UC.setTransform(1, 0, 0, 1, 0, 0); UC.globalAlpha = 1; UC.globalCompositeOperation = 'source-over'; UC.clearRect(0, 0, Uw, Uh);
      var pal = [MV, MB, MR, MN, ML];
      MV = '205,40,32'; MB = '240,236,226'; MR = '255,59,43'; MN = '0,0,0'; ML = '96,78,74';
      try {
        vis.forEach(function (v) { UC.setTransform(0.5, 0, 0, 0.5, 0, v.oy * 0.5); UC.save(); UC.beginPath(); UC.rect(0, 0, W, H); UC.clip(); v.s.disegna(UC, G, v.p, t); UC.restore(); });
      } finally { MV = pal[0]; MB = pal[1]; MR = pal[2]; MN = pal[3]; ML = pal[4]; }
      X.globalAlpha = 0.88; X.drawImage(U, 0, 0, W, H); X.globalAlpha = 1;   // forte: le figure devono vedersi bene
      X.font = G.fs + 'px ' + FONT; X.textBaseline = 'top';
      var tick = Math.floor(t * 3), tickS = Math.floor(t * 10), brilla = calmo ? 0 : t * 0.7;
      var nRB = aRB.length, nRV = aRV.length, rotti = !calmo && cr > 0.05;
      var mn = new Int32Array(SECCHI.length), mx = new Int32Array(SECCHI.length);
      for (var r0 = 0; r0 < rows; r0++) {
        // la riga si strappa: piu' e' guasto, piu' spesso
        var banda = Math.floor(r0 / 4), off = 0;
        if (rotti && caso(banda * 5.3 + tickS * 1.37) < cr * cr * 0.16) off = (caso(banda * 2.1 + tickS) - 0.5) * cr * 70;
        for (k = 0; k < mn.length; k++) { mn[k] = cols; mx[k] = -1; }
        var nero0 = -1, y = r0 * ch, base = r0 * cols;
        X.fillStyle = '#000';
        for (var q = 0; q <= cols; q++) {
          var i = (base + q) * 4, a = q < cols ? d[i + 3] : 0;
          var R = d[i], Gc = d[i + 1], Bc = d[i + 2];
          if (a > 110 && Bc > 150 && R < 110 && Gc < 110) { if (nero0 < 0) nero0 = q; continue; }
          if (nero0 >= 0) nero0 = -1;   // il nero pieno: lo da' il disegno levigato, morbido (niente rettangoli a scalini)
          if (a < 14 || q >= cols) continue;
          var inten = a / 255, s, cod, h1 = caselle[base + q], verde = false;
          if (R > 170 && Gc < 100 && Bc < 100) { s = 12; cod = cAt; }
          else {
            var lont = Gc > 150 && Bc > 150 && R < 120;
            if (lont || Gc > R + 40) verde = true;
            else { inten *= R / 255; if (inten < 0.05) continue; }
            s = lont ? 15 + Math.min(4, Math.floor(inten * 5)) : (verde ? 0 : LIV) + Math.min(LIV - 1, Math.floor(inten * LIV));
            // il bordo: da che parte cresce la figura, e la linea che ci passa
            var aL = q > 0 ? d[i - 1] : 0, aR = q < cols - 1 ? d[i + 7] : 0;
            var aU = r0 > 0 ? d[i - cols * 4 + 3] : 0, aD = r0 < rows - 1 ? d[i + cols * 4 + 3] : 0;
            var gx = aR - aL, gy = aD - aU;
            if (inten < 0.8 && Math.abs(gx) + Math.abs(gy) > 170) {
              var sx = Math.abs(gx / cw), sy = Math.abs(gy / ch);
              cod = sx > sy * 2.2 ? cBar : sy > sx * 2.2 ? cMeno : (gx * gy > 0 ? cSl : cBs);
            } else {
              // il segno dall'intensita', con un tremolio: il disegno respira
              var tr = ((h1 * 13.7 + brilla) % 1 - 0.5) * 0.12;
              var v = cl(inten + tr);
              if (verde) cod = v > 0.45 && h1 < 0.3 ? (h1 < 0.15 ? 48 : 49) : aRV[Math.min(nRV - 1, (v * nRV) | 0)];
              else cod = aRB[Math.min(nRB - 1, (v * nRB) | 0)];
            }
            if (rotti) {   // il verde si guasta: diventa rosso, e qualche segno si rompe
              var h2 = (h1 * 7.31 + tick * 0.6180339) % 1;
              if (verde && h2 < (cr - 0.3) * 0.9) s = inten > 0.5 ? 14 : 13;
              if (h2 > 1 - cr * 0.05) cod = aRO[((h1 * 97 + tick) % 1 * aRO.length) | 0];
            }
          }
          if (giri && ((h1 * 3.7 + tick * 0.13) % 1) < giri * 0.03) continue;   // a ogni giro il disegno si mangia un po'
          secchi[s][q] = cod;
          if (q < mn[s]) mn[s] = q;
          if (q > mx[s]) mx[s] = q;
        }
        for (k = 0; k < SECCHI.length; k++) {
          if (mx[k] < 0) continue;
          var riga = String.fromCharCode.apply(null, secchi[k].subarray(mn[k], mx[k] + 1)), x0 = mn[k] * cw + off;
          if (off && (k === LIV - 1 || k === LIV * 2 - 1 || k === 14)) {   // lo strappo lascia le frange di colore
            X.fillStyle = 'rgba(255,0,40,.4)'; X.fillText(riga, x0 + 2.5, y);
            X.fillStyle = 'rgba(0,220,255,.35)'; X.fillText(riga, x0 - 2.5, y);
          }
          X.fillStyle = SECCHI[k]; X.fillText(riga, x0, y);
          secchi[k].fill(32, mn[k], mx[k] + 1);
        }
      }
      // la vignetta: i bordi si spengono; poi il bagliore
      X.globalCompositeOperation = 'destination-out';
      var vg = X.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.38, W / 2, H / 2, Math.max(W, H) * 0.78);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + (0.7 - 0.35 * (G.limpido || 0)).toFixed(2) + ')');
      X.fillStyle = vg; X.fillRect(0, 0, W, H);
      X.globalCompositeOperation = 'source-over';
      Y.clearRect(0, 0, cv2.width, cv2.height); Y.drawImage(cv, 0, 0, cv2.width, cv2.height);
    }

    function giro(ora) {
      if (!vivo) return;
      if (!document.body.contains(L)) { vivo = false; return; }
      requestAnimationFrame(giro);
      if (prima && ora - prima < 33) return;   // trenta volte al secondo bastano
      prima = ora;
      if (document.hidden) return;
      disegna(ora);
    }
    // a movimento ridotto: niente animazione, si ridisegna solo quando si scorre
    var inCoda = false;
    function scorre() { if (!inCoda && vivo) { inCoda = true; requestAnimationFrame(function (ora) { inCoda = false; disegna(ora); }); } }
    function ridim() { G = null; scorre(); }
    if (calmo) { L.addEventListener('scroll', scorre, { passive: true }); addEventListener('resize', ridim); scorre(); }
    else requestAnimationFrame(giro);

    return {
      inVista: function () {   // calcolato ora (non dall'ultimo disegno): chi scorre deve saperlo subito
        var h = L.clientHeight || innerHeight;
        for (var i = 0; i < sezioni.length; i++) { var r = sezioni[i].getBoundingClientRect(); if (r.bottom > 0 && r.top < h) return true; }
        return false;
      },
      scossa: function () { scossaFino = performance.now() + 420; },
      ferma: function () {
        vivo = false;
        L.removeEventListener('scroll', scorre); removeEventListener('resize', ridim);
        removeEventListener('pointermove', punta);
        if (cv.parentNode) cv.parentNode.removeChild(cv);
        if (cv2.parentNode) cv2.parentNode.removeChild(cv2);
      }
    };
  }

  window.LiminalStoria = { avvia: avvia };
})();
