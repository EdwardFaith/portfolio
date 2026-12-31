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
   DA UN'IMMAGINE ALL'ALTRA NON SI PASSA DAL NERO: ogni carattere lascia
   il suo posto, si sparge, e va a fare il disegno dopo (morfosi()). Il
   primo a scomporsi e' il corridoio (o.uscita, da viaggio.js).
   Lo usa avvio.js:  LiminalStoria.avvia({ L, sezioni, guasto, calmo })
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalStoria) return;

  var FONT = 'Consolas,"Lucida Console","Courier New",monospace';
  var CSS = '#liminal canvas.storia,#liminal canvas.storia-luce{position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none}' +
    // il bagliore del fosforo: la stessa immagine, piccolissima, sommata sopra. Ingrandita dal browser e' gia' sfocata: niente filtri, che su uno schermo grande costano piu' del disegno
    '#liminal canvas.storia-luce{opacity:.5;mix-blend-mode:screen}';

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
        /* in piedi (telefono) il coniglio e' largo mezzo schermo: se attraversa lui il quadro finisce contro il bordo destro.
           Resta in mezzo, e scorrendo e' il mondo che gli corre incontro (via: quanto e' passato) */
        var stretto = W < H, via = stretto ? p : 0;
        // le ali fantasma, lontane: quelle dei conigli dei giri prima
        G.nuv.forEach(function (n, k) {   // le nuvole lontane corrono via: si vola
          var nx = (((n.x - t * 0.05 * (k + 1) - via * (0.5 + 0.25 * k)) % 1.4) + 1.4) % 1.4 * W - W * 0.2;
          c.save(); c.translate(nx, (0.15 + n.y) * H); c.scale(1, 0.18); alone(c, 0, 0, n.w * u * 1.6, ML, 0.4); c.restore();
        });
        for (k = 0; k < 2 + Math.min(G.giri || 0, 6); k++) {   // un'ala in piu' per ogni giro del loop
          var gx = W * (stretto ? ((0.32 + caso(k * 5.1) * 0.8 - via * 0.9) % 1.4 + 1.4) % 1.4 - 0.2 : 0.12 + caso(k * 5.1) * 0.8), gy2 = H * (0.12 + caso(k * 2.7) * 0.35), gs = u * (0.16 + caso(k * 9.3) * 0.12);
          c.save(); c.translate(gx - G.mx * u * 0.02, gy2); if (k % 2) c.scale(-1, 1); ala(c, 0, 0, gs, Math.sin(t * 1.6 + k) * 0.3, 0.26, L1); c.restore();
        }
        G.nebbia.forEach(function (n) {
          var nx = ((n.x + (stretto ? -t : t) * n.v * 2 - via * 1.6) % 1.3 + 1.3) % 1.3 * W - W * 0.15;
          c.save(); c.translate(nx, (n.y - 0.08) * H); c.scale(1, 0.1); alone(c, 0, 0, n.w * W, MV, 0.3); c.restore();
        });
        var e = easeIO(p), s = u * 0.3;
        var x = stretto ? lerp(cx - u * 0.15, cx + u * 0.03, e) : lerp(cx - u * 0.38, cx + u * 0.34, e), y = H * (stretto ? lerp(0.58, 0.44, e) : 0.52) - Math.sin(p * Math.PI) * u * 0.14 + Math.sin(t * 2.2) * u * 0.015;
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
          var py = ((q.ph + t * q.v) % 1.2 - 0.1) * H, px = (stretto ? ((q.x - via * 1.7) % 1.2 + 1.2) % 1.2 - 0.1 : q.x) * W + Math.sin(t * 0.9 + q.g) * u * 0.04;
          piuma(c, px, py, u * q.s * 1.6, Math.sin(t * 1.2 + q.g) * 0.8 + 0.4, 0.75, L1);
        });
        G.volo = { x: x, y: y, f: f };
        // lo stormo: uccelli neri che volano con lui, a onde, e lo superano
        for (k = 0; k < 9; k++) {
          var ux = (((caso(k * 3.7) + t * (0.05 + caso(k) * 0.05) + (stretto ? -0.8 : 0.6) * p) % 1.3 + 1.3) % 1.3 - 0.15) * W, uy = H * (0.18 + caso(k * 9.1) * 0.6) + Math.sin(t * 1.3 + k * 2) * u * 0.03, us = u * (0.05 + caso(k * 5.3) * 0.06);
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

  /* ================================================================
     LE NUOVE SCENE (11-26): le immagini di EB reinterpretate nello stile della storia
     (a codice; rosso, bianco, nero e grigio), animate scendendo. Si scende dentro il
     loop, fra il loop eterno (09) e il bambino col sole (10):
       11 la strega con la bottiglia (dentro, il coniglio)
       12 la tavola: le tre ragazze, i loro mostri, la luna con gli occhi
       13 il bambino truccato da clown che urla
       14 lo spettro di codice nel bosco, e la sagoma che arriva
       15 l'incappucciato sul sentiero, verso lo stagno
       16 il televisore acceso nel bosco, fra i lampioni
       17 gli uomini-lampione in ginocchio nella cattedrale
       18 la processione dei lampioni verso la piramide di luce
       19 la grotta dipinta, alla luce della torcia
       20 la strada in rovina: le teste a margherita
       21 la donna in piedi fra le rovine, il fumo
       22 l'incappucciato sopra la citta' che brucia
       23 le torri in rovina sulla costa
       24 il mare al tramonto: l'isola che e' una donna, la lumaca, il ragno
       25 la natura morta che marcisce davanti al mare
       26 l'angelo seduto col coniglio, l'occhio-sole e la ballerina
     ================================================================ */
  function controluce(c, L1, forma) {   // una sagoma nera con l'alone bianco intorno (si legge sul nero)
    tinta(c, MB, 0.18); forma(L1 * 2.4);
    tinta(c, MB, 0.45); forma(L1 * 0.9);
    tinta(c, MN, 1); forma(0);
  }
  // l'incappucciato: un mantello nero a campana, il cappuccio a punta; i piedi in (x, y)
  function cappuccio(c, x, y, h, o) {
    o = o || {};
    var sw = Math.sin(o.t || 0) * h * 0.01;
    controluce(c, o.L1, function (piu) {
      c.beginPath();
      c.moveTo(x + sw, y - h - piu);
      c.bezierCurveTo(x + h * 0.13 + piu, y - h * 0.96, x + h * 0.13 + piu, y - h * 0.74, x + h * 0.14 + piu, y - h * 0.62);
      c.bezierCurveTo(x + h * 0.2 + piu, y - h * 0.35, x + h * 0.26 + piu, y - h * 0.1, x + h * 0.29 + piu + sw, y + piu * 0.3);
      c.lineTo(x - h * 0.29 - piu + sw, y + piu * 0.3);
      c.bezierCurveTo(x - h * 0.26 - piu, y - h * 0.1, x - h * 0.2 - piu, y - h * 0.35, x - h * 0.14 - piu, y - h * 0.62);
      c.bezierCurveTo(x - h * 0.13 - piu, y - h * 0.74, x - h * 0.13 - piu, y - h * 0.96, x + sw, y - h - piu);
      c.fill();
    });
    if (o.occhi) { tinta(c, MR, 1); var e = Math.max(o.L1 * 0.6, h * 0.013); disco(c, x - h * 0.035, y - h * 0.84, e); disco(c, x + h * 0.035, y - h * 0.84, e); }
  }
  // un uomo (la giacca, i pantaloni): in piedi che cammina, o in ginocchio; sulla schiena, se c'e', un lampione acceso
  function omino(c, x, y, h, o) {
    var L1 = o.L1, ph = o.passo || 0, ginocchio = !!o.ginocchio, d = o.dir || 1;
    var anca = ginocchio ? [0, -h * 0.4] : [0, -h * 0.5], collo = [h * 0.02, anca[1] - h * 0.32], testa = [h * 0.03, collo[1] - h * 0.09];
    function forma(piu) {
      var q = piu / 2;
      c.save(); c.translate(x, y); c.scale(d, 1);
      if (ginocchio) {
        arto(c, anca[0], anca[1], h * 0.2, -h * 0.17, h * 0.05 + q, h * 0.04 + q);     // la coscia avanti
        arto(c, h * 0.2, -h * 0.17, h * 0.17, 0, h * 0.04 + q, h * 0.035 + q);          // il ginocchio a terra
        arto(c, anca[0] - h * 0.02, anca[1] + h * 0.02, -h * 0.05, -h * 0.03, h * 0.05 + q, h * 0.04 + q);
        arto(c, -h * 0.05, -h * 0.03, -h * 0.25, -h * 0.01, h * 0.04 + q, h * 0.03 + q); // la gamba dietro, stesa
      } else {
        [1, -1].forEach(function (s) {
          var fx = Math.sin(ph) * s * h * 0.14, gx = fx * 0.5, gy = -h * 0.26;
          arto(c, anca[0], anca[1], gx, gy, h * 0.05 + q, h * 0.04 + q);
          arto(c, gx, gy, fx, -h * 0.02, h * 0.04 + q, h * 0.032 + q);
          arto(c, fx, -h * 0.02, fx + h * 0.06, 0, h * 0.025 + q, h * 0.02 + q);
        });
      }
      arto(c, anca[0], anca[1], collo[0], collo[1] + h * 0.05, h * 0.08 + q, h * 0.1 + q);   // la giacca
      arto(c, collo[0], collo[1] + h * 0.04, testa[0], testa[1], h * 0.03 + q, h * 0.03 + q);
      disco(c, testa[0], testa[1], h * 0.062 + q);
      [1, -1].forEach(function (s) {   // le braccia lungo il corpo, che dondolano
        var bx = collo[0] + s * h * 0.07, by = collo[1] + h * 0.06, mx = bx + Math.sin(ph + (s > 0 ? 3.14 : 0)) * h * 0.08 * (ginocchio ? 0.2 : 1), my = by + h * 0.3;
        arto(c, bx, by, mx, my, h * 0.033 + q, h * 0.022 + q);
      });
      c.restore();
    }
    controluce(c, L1, forma);
    if (o.lampione) {   // il palo legato alla schiena, la lanterna accesa sopra la testa
      var bx2 = x - d * h * 0.06, by2 = y + collo[1] + h * 0.15, tx = x - d * h * 0.2, ty = y + collo[1] - h * 0.55;
      tinta(c, MB, 0.55); c.lineWidth = Math.max(L1 * 0.5, h * 0.015); linea(c, bx2, by2, tx, ty);
      var lu = o.luce == null ? 1 : o.luce;
      if (lu > 0.02) { alone(c, tx, ty - h * 0.05, h * 0.35, MB, 0.35 * lu); alone(c, tx, ty - h * 0.05, h * 0.1, MB, 0.9 * lu); }
      tinta(c, MB, 0.4 + 0.6 * lu); c.beginPath(); c.moveTo(tx - h * 0.04, ty); c.lineTo(tx + h * 0.04, ty); c.lineTo(tx + h * 0.055, ty - h * 0.1); c.lineTo(tx - h * 0.055, ty - h * 0.1); c.closePath(); c.fill();
      tinta(c, MB, 0.6); c.beginPath(); c.moveTo(tx - h * 0.065, ty - h * 0.1); c.lineTo(tx, ty - h * 0.15); c.lineTo(tx + h * 0.065, ty - h * 0.1); c.fill();
    }
  }
  // la testa a margherita: i petali bianchi, il cuore rosso; gira piano
  function testaMargherita(c, x, y, r, rot, L1) {
    var k;
    for (k = 0; k < 18; k++) { var a = rot + k / 18 * 6.2832; c.save(); c.translate(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55); c.rotate(a); tinta(c, MB, 0.95); ovale(c, 0, 0, r * 0.5, r * 0.14); c.restore(); }
    tinta(c, MV, 1); disco(c, x, y, r * 0.3);
    buca(c, function () { c.fillStyle = 'rgba(0,0,0,.35)'; for (var j = 0; j < 9; j++) disco(c, x + Math.cos(j * 2.4) * r * 0.16, y + Math.sin(j * 2.4) * r * 0.16, r * 0.04); });
  }
  /* un volto vero (non una maschera): la fronte, gli zigomi, la mascella che stringe al mento; le sopracciglia,
     gli occhi a mandorla, il naso, le labbra. s: l'altezza del viso. o: capelli (lunghi, neri, che lo incorniciano),
     cappuccio, occhi ('rossi': truccati di nero, l'iride rossa), clown (il trucco sbavato, la bocca rossa larga),
     naso (il naso rosso da clown), bocca (0 chiusa .. 1 spalancata), spalancati, lacrime (le colate nere), sangue,
     corpo (le spalle: 'nero' o 'chiaro'), rot */
  var G_t = 0;
  function volto(c, x, y, s, o) {
    o = o || {}; var L1 = o.L1, k; G_t = performance.now() / 1000;
    c.save(); c.translate(x, y); c.rotate(o.rot || 0);
    function faccia(piu, solo) {
      c.beginPath(); c.moveTo(0, -s * 0.44 - piu);
      c.bezierCurveTo(s * 0.21 + piu, -s * 0.45 - piu, s * 0.31 + piu, -s * 0.34, s * 0.31 + piu, -s * 0.14);
      c.bezierCurveTo(s * 0.31 + piu, s * 0.03, s * 0.28 + piu, s * 0.2, s * 0.2 + piu, s * 0.31);
      c.bezierCurveTo(s * 0.13 + piu, s * 0.41 + piu, s * 0.06, s * 0.45 + piu, 0, s * 0.45 + piu);
      c.bezierCurveTo(-s * 0.06, s * 0.45 + piu, -s * 0.13 - piu, s * 0.41 + piu, -s * 0.2 - piu, s * 0.31);
      c.bezierCurveTo(-s * 0.28 - piu, s * 0.2, -s * 0.31 - piu, s * 0.03, -s * 0.31 - piu, -s * 0.14);
      c.bezierCurveTo(-s * 0.31 - piu, -s * 0.34, -s * 0.21 - piu, -s * 0.45 - piu, 0, -s * 0.44 - piu);
      if (!solo) c.fill();
    }
    // dietro: le spalle, i capelli lunghi, il cappuccio
    if (o.corpo) {
      var spalle = function (piu) {
        c.beginPath(); c.moveTo(-s * 0.12 - piu, s * 0.3); c.lineTo(-s * 0.14 - piu, s * 0.55);
        c.bezierCurveTo(-s * 0.5 - piu, s * 0.6 - piu, -s * 0.85 - piu, s * 0.75 - piu, -s * 0.95 - piu, s * 1.5);
        c.lineTo(s * 0.95 + piu, s * 1.5); c.bezierCurveTo(s * 0.85 + piu, s * 0.75 - piu, s * 0.5 + piu, s * 0.6 - piu, s * 0.14 + piu, s * 0.55);
        c.lineTo(s * 0.12 + piu, s * 0.3); c.closePath(); c.fill();
      };
      if (o.corpo === 'chiaro') { tinta(c, MB, 0.55); spalle(0); tinta(c, MB, 0.85); c.lineWidth = Math.max(L1 * 0.6, s * 0.012); c.beginPath(); c.moveTo(-s * 0.16, s * 0.55); c.lineTo(0, s * 0.8); c.lineTo(s * 0.16, s * 0.55); c.stroke(); }
      else controluce(c, L1, spalle);
    }
    if (o.capelli) controluce(c, L1, function (piu) {
      ovale(c, 0, -s * 0.12, s * 0.42 + piu, s * 0.42 + piu);
      c.beginPath(); c.moveTo(-s * 0.42 - piu, -s * 0.12);
      c.bezierCurveTo(-s * 0.5 - piu, s * 0.4, -s * 0.62 - piu, s * 0.9, -s * 0.78 - piu, s * 1.5);
      c.lineTo(s * 0.78 + piu, s * 1.5); c.bezierCurveTo(s * 0.62 + piu, s * 0.9, s * 0.5 + piu, s * 0.4, s * 0.42 + piu, -s * 0.12); c.fill();
    });
    if (o.cappuccio) controluce(c, L1, function (piu) {
      c.beginPath(); c.moveTo(0, -s * 0.66 - piu);
      c.bezierCurveTo(s * 0.4 + piu, -s * 0.66 - piu, s * 0.5 + piu, -s * 0.3, s * 0.48 + piu, s * 0.1);
      c.bezierCurveTo(s * 0.5 + piu, s * 0.5, s * 0.75 + piu, s * 0.7, s * 1.0 + piu, s * 1.5);
      c.lineTo(-s * 1.0 - piu, s * 1.5);
      c.bezierCurveTo(-s * 0.75 - piu, s * 0.7, -s * 0.5 - piu, s * 0.5, -s * 0.48 - piu, s * 0.1);
      c.bezierCurveTo(-s * 0.5 - piu, -s * 0.3, -s * 0.4 - piu, -s * 0.66 - piu, 0, -s * 0.66 - piu); c.fill();
    });
    // la pelle: bianca, piu' in ombra da un lato, sotto gli zigomi e sotto il mento
    tinta(c, MB, o.clown ? 1 : 0.92); faccia(0);
    buca(c, function () {
      c.save(); faccia(0, true); c.clip();
      var g = c.createLinearGradient(-s * 0.1, 0, s * 0.34, 0); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.5)');
      c.fillStyle = g; c.fillRect(-s * 0.4, -s * 0.5, s * 0.8, s);
      c.fillStyle = 'rgba(0,0,0,.25)'; ovale(c, -s * 0.2, s * 0.1, s * 0.07, s * 0.12, 0.2); ovale(c, s * 0.2, s * 0.1, s * 0.07, s * 0.12, -0.2);   // sotto gli zigomi
      c.restore();
    });
    /* L'ORRORE: il viso non e' dritto. L'occhio sinistro spalancato, enorme, la pupilla dilatata che si mangia l'iride;
       il destro piu' piccolo, cadente, mezzo chiuso. Le orbite infossate, la pelle macchiata e crepata,
       la bocca storta che scende da un lato, i denti rotti */
    var ey = -s * 0.06, ex = s * 0.12, k2;
    var rr = rng(((x * 7 + y * 13) | 0) + 5);
    buca(c, function () {   // le orbite scavate, le macchie sulla pelle
      c.fillStyle = 'rgba(0,0,0,.55)'; ovale(c, -ex, ey + s * 0.01, s * 0.15, s * 0.11, -0.2); ovale(c, ex, ey + s * 0.03, s * 0.11, s * 0.085, 0.3);
      c.fillStyle = 'rgba(0,0,0,.4)'; for (k2 = 0; k2 < 9; k2++) ovale(c, (rr() - 0.5) * s * 0.5, (rr() - 0.4) * s * 0.7, s * (0.01 + rr() * 0.035), s * (0.008 + rr() * 0.025), rr() * 3);
    });
    tinta(c, MN, 0.85); c.lineWidth = Math.max(L1 * 0.35, s * 0.006);   // le crepe: partono dagli occhi e dalla bocca
    for (k2 = 0; k2 < 6; k2++) {
      var px = (k2 % 2 ? 1 : -1) * s * (0.1 + rr() * 0.1), py = k2 < 4 ? ey + s * 0.05 : s * 0.24, an = (k2 < 2 ? -1.6 : 1.4) + (rr() - 0.5) * 1.6;
      c.beginPath(); c.moveTo(px, py); for (var j = 0; j < 4; j++) { px += Math.cos(an) * s * 0.035; py += Math.sin(an) * s * 0.035; an += (rr() - 0.5) * 1.2; c.lineTo(px, py); } c.stroke();
    }
    function mandorla(cx0, cy0, w, h, inc) { c.save(); c.translate(cx0, cy0); c.rotate(inc); c.beginPath(); c.moveTo(-w, 0); c.quadraticCurveTo(0, -h * 2, w, 0); c.quadraticCurveTo(0, h * 1.6, -w, 0); c.fill(); c.restore(); }
    // le sopracciglia: una alzata (sopra l'occhio spalancato), l'altra schiacciata
    tinta(c, MN, 1); c.lineWidth = Math.max(L1 * 0.7, s * 0.022); c.lineCap = 'round';
    c.beginPath(); c.moveTo(-s * 0.03, ey - s * 0.09); c.quadraticCurveTo(-s * 0.15, ey - s * 0.2, -s * 0.25, ey - s * 0.09); c.stroke();
    c.beginPath(); c.moveTo(s * 0.04, ey - s * 0.045); c.quadraticCurveTo(s * 0.13, ey - s * 0.08, s * 0.22, ey - s * 0.02); c.stroke();
    [-1, 1].forEach(function (d) {
      var gr = d < 0, cx0 = d * ex - (gr ? s * 0.012 : 0), cy0 = ey + (gr ? -s * 0.005 : s * 0.025);
      var aw = s * (gr ? 0.105 : 0.075), ah = s * (gr ? (o.spalancati ? 0.075 : 0.062) : 0.018), inc = gr ? -0.08 : 0.28;
      if (o.occhi === 'rossi' || o.clown) {   // il trucco nero sbavato
        tinta(c, MN, 1); ovale(c, cx0, cy0 + s * 0.01, aw * 1.15, Math.max(ah * 2.6, s * 0.07), d * 0.25);
        if (o.clown) { c.beginPath(); c.moveTo(cx0 - aw * 0.7, cy0 + ah); c.lineTo(cx0 - aw * 0.15, cy0 + s * 0.16); c.lineTo(cx0 + aw * 0.4, cy0 + ah * 1.2); c.fill(); }
      }
      tinta(c, MB, 1); mandorla(cx0, cy0, aw, ah, inc);   // il bianco
      tinta(c, MV, 0.9); c.lineWidth = Math.max(L1 * 0.3, s * 0.004);   // le vene rosse nel bianco
      for (var v = 0; v < (gr ? 6 : 3); v++) { var va = v / 6 * 6.283 + 0.3, vr = aw * 0.95; c.beginPath(); c.moveTo(cx0 + Math.cos(va) * vr, cy0 + Math.sin(va) * ah * 1.1); c.quadraticCurveTo(cx0 + Math.cos(va + 0.3) * vr * 0.7, cy0 + Math.sin(va + 0.3) * ah * 0.8, cx0 + Math.cos(va) * vr * 0.45, cy0 + Math.sin(va) * ah * 0.4); c.stroke(); }
      var ir = gr ? s * 0.046 : s * 0.02, gx2 = gr ? -s * 0.004 + Math.sin(G_t * 0.7) * s * 0.01 : s * 0.006;
      c.save(); c.beginPath(); c.translate(cx0, cy0); c.rotate(inc); c.moveTo(-aw, 0); c.quadraticCurveTo(0, -ah * 2, aw, 0); c.quadraticCurveTo(0, ah * 1.6, -aw, 0); c.restore(); c.save(); c.clip();
      tinta(c, MR, 1); disco(c, cx0 + gx2, cy0, ir);   // l'iride
      tinta(c, MN, 1); disco(c, cx0 + gx2, cy0, ir * (gr ? 0.82 + 0.08 * Math.sin(G_t * 3) : 0.5));   // la pupilla: dilatata, si mangia l'iride
      c.restore();
      tinta(c, MB, 1); disco(c, cx0 + gx2 - ir * 0.35, cy0 - ir * 0.35, Math.max(L1 * 0.22, s * 0.006));
      if (!gr) { tinta(c, MN, 1); c.lineWidth = Math.max(L1 * 0.5, s * 0.014); c.beginPath(); c.moveTo(cx0 - aw * 1.05, cy0 - ah * 0.6); c.quadraticCurveTo(cx0, cy0 - ah * 2.8, cx0 + aw * 1.05, cy0 + ah * 0.2); c.stroke(); }   // la palpebra pesante, cadente
      if (o.lacrime) { tinta(c, MN, 0.95); c.lineWidth = Math.max(L1 * 0.5, s * 0.014); c.beginPath(); c.moveTo(cx0 - aw * 0.2, cy0 + ah * 1.4); c.quadraticCurveTo(cx0 - aw * 0.05, cy0 + s * 0.1, cx0 - aw * 0.35, cy0 + ah + s * 0.22 * o.lacrime); c.stroke(); }
    });
    // il naso: storto, le narici nere
    tinta(c, MN, 0.6); c.lineWidth = Math.max(L1 * 0.4, s * 0.01);
    c.beginPath(); c.moveTo(s * 0.02, -s * 0.02); c.quadraticCurveTo(s * 0.06, s * 0.06, s * 0.035, s * 0.1); c.stroke();
    tinta(c, MN, 1); ovale(c, -s * 0.015, s * 0.108, s * 0.017, s * 0.01, 0.3); ovale(c, s * 0.045, s * 0.105, s * 0.015, s * 0.009, -0.2);
    if (o.naso) {   // il naso da pagliaccio: una palla rossa, lucida
      tinta(c, MN, 1); disco(c, s * 0.016, s * 0.095, s * 0.064);
      tinta(c, MR, 1); disco(c, s * 0.01, s * 0.085, s * 0.058);
      tinta(c, MB, 0.95); ovale(c, -s * 0.008, s * 0.065, s * 0.016, s * 0.011, -0.5);
    }
    // la bocca: storta, scende da un lato; aperta mostra i denti rotti
    var b = Math.max(0.3, o.bocca || 0), my = s * 0.24 + b * s * 0.03;
    c.save(); c.translate(s * 0.02, my); c.rotate(0.2);
    if (o.clown) { tinta(c, MV, 0.9); c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(-s * 0.23, -s * 0.16); c.quadraticCurveTo(-s * 0.12, s * 0.06, 0, s * 0.05); c.quadraticCurveTo(s * 0.14, s * 0.06, s * 0.2, -s * 0.06); c.stroke(); }
    var lw = s * (0.1 + b * 0.03), lh = s * (0.02 + b * 0.11);
    tinta(c, MV, 1);
    c.beginPath(); c.moveTo(-lw, -s * 0.02); c.quadraticCurveTo(-lw * 0.4, -lh - s * 0.03, lw * 0.1, -lh - s * 0.005); c.quadraticCurveTo(lw * 0.6, -lh - s * 0.02, lw, s * 0.015);
    c.quadraticCurveTo(lw * 0.6, lh + s * 0.05, 0, lh + s * 0.04); c.quadraticCurveTo(-lw * 0.6, lh + s * 0.035, -lw, -s * 0.02); c.fill();
    tinta(c, MN, 1); c.beginPath(); c.moveTo(-lw * 0.85, -s * 0.015); c.quadraticCurveTo(-lw * 0.3, -lh * 0.95, lw * 0.15, -lh * 0.85); c.quadraticCurveTo(lw * 0.6, -lh * 0.8, lw * 0.85, s * 0.012); c.quadraticCurveTo(lw * 0.4, lh * 1.05, -lw * 0.1, lh * 0.95); c.quadraticCurveTo(-lw * 0.6, lh * 0.8, -lw * 0.85, -s * 0.015); c.fill();
    for (k2 = 0; k2 < 8; k2++) {   // i denti: storti, di altezza diversa, qualcuno manca
      if (rr() < 0.25) continue;
      var tx = -lw * 0.7 + k2 * lw * 0.19, th = lh * (0.25 + rr() * 0.45);
      tinta(c, MB, 0.75 + rr() * 0.25); c.save(); c.translate(tx, -lh * 0.75 + (k2 - 3.5) * (k2 - 3.5) * lh * 0.012); c.rotate((rr() - 0.5) * 0.5); c.fillRect(-lw * 0.07, 0, lw * 0.14, th); c.restore();
      if (k2 % 3 === 1) { tinta(c, MB, 0.6); c.fillRect(tx - lw * 0.05, lh * 0.75 - th * 0.6, lw * 0.11, th * 0.6); }
    }
    c.restore();
    if (o.sangue) { tinta(c, MR, 1); c.lineWidth = Math.max(L1 * 0.6, s * 0.02); c.beginPath(); c.moveTo(lw * 0.8, my + s * 0.04); c.quadraticCurveTo(lw * 1.0, my + s * 0.2, lw * 0.6, my + s * 0.15 + o.sangue * s * 0.5); c.stroke(); disco(c, lw * 0.6, my + s * 0.15 + o.sangue * s * 0.5, s * 0.02); }
    // davanti: le ciocche che incorniciano il viso, l'orlo del cappuccio
    if (o.capelli) {
      tinta(c, MN, 1);
      [-1, 1].forEach(function (d) { c.beginPath(); c.moveTo(-d * s * 0.02, -s * 0.46); c.bezierCurveTo(d * s * 0.2, -s * 0.48, d * s * 0.36, -s * 0.38, d * s * 0.34, -s * 0.05); c.bezierCurveTo(d * s * 0.33, s * 0.25, d * s * 0.37, s * 0.55, d * s * 0.42, s * 0.9); c.lineTo(d * s * 0.27, s * 0.9); c.bezierCurveTo(d * s * 0.27, s * 0.5, d * s * 0.29, s * 0.1, d * s * 0.27, -s * 0.15); c.bezierCurveTo(d * s * 0.25, -s * 0.33, d * s * 0.12, -s * 0.4, -d * s * 0.02, -s * 0.4); c.fill(); });
    }
    if (o.cappuccio) {
      tinta(c, MN, 1); c.beginPath();
      c.ellipse(0, -s * 0.04, s * 0.47, s * 0.62, 0, 0, 6.2832); c.ellipse(0, s * 0.02, s * 0.33, s * 0.5, 0, 6.2832, 0, true);
      c.fill('evenodd');
    }
    c.restore();
  }
  // un palazzo in rovina: i piani, le finestre vuote, la cima spezzata
  function rovina(c, x, yb, w, h, seme, L1, a) {
    a = a == null ? 1 : a;
    var r = rng(seme | 0), cima = [], k, n = 6;
    for (k = 0; k <= n; k++) cima.push(yb - h * (0.75 + r() * 0.25) * (k === 0 || k === n ? 0.9 : 1));
    c.beginPath(); c.moveTo(x, yb);
    for (k = 0; k <= n; k++) c.lineTo(x + w * k / n, cima[k]);
    c.lineTo(x + w, yb); c.closePath();
    tinta(c, MV, 0.12 * a); c.fill();
    tinta(c, MV, 0.6 * a); c.lineWidth = L1 * 0.5; c.stroke();
    var piani = Math.max(2, Math.round(h / (w * 0.35))), col = Math.max(2, Math.round(w / (h * 0.12)));
    for (var pi = 0; pi < piani; pi++) for (var cj = 0; cj < col; cj++) {
      var fx = x + w * (cj + 0.25) / col, fy = yb - h * (pi + 0.7) / (piani + 0.4), fw = w / col * 0.5, fh = h / piani * 0.45;
      if (fy - fh < Math.min(cima[Math.floor(cj / col * n)], cima[Math.ceil(cj / col * n)])) continue;
      if (r() < 0.15) continue;
      if (r() < 0.12) { tinta(c, MR, 1); c.fillRect(fx, fy - fh, fw, fh); continue; }   // una finestra che brucia
      tinta(c, MN, 1); c.fillRect(fx, fy - fh, fw, fh);
    }
  }
  function montagne(c, W, y0, alt, seme, k, a, L1) {
    var r = rng(seme), x = -20, pts = [[x, y0]];
    while (x < W + 20) { x += 20 + r() * 60; pts.push([x, y0 - alt * (0.3 + r() * 0.7)]); x += 10 + r() * 40; pts.push([x, y0 - alt * (0.1 + r() * 0.3)]); }
    c.beginPath(); c.moveTo(-20, y0 + 2); pts.forEach(function (q) { c.lineTo(q[0], q[1]); }); c.lineTo(W + 20, y0 + 2); c.closePath();
    tinta(c, k, a * 0.15); c.fill(); tinta(c, k, a); c.lineWidth = L1 * 0.6; c.stroke();
  }
  function fumo(c, x, y, h, t, a, u) {   // una colonna di fumo che sale e si allarga
    for (var k = 0; k < 14; k++) { var f = ((k / 14) + t * 0.04) % 1; c.save(); c.translate(x + Math.sin(f * 4 + k) * h * 0.08 + f * h * 0.25, y - f * h); c.scale(1, 0.7); alone(c, 0, 0, u * (0.04 + f * 0.14), ML, a * (1 - f) * 0.9); c.restore(); }
  }
  function fuoco(c, x, y, s, t, L1) {   // un fuoco lontano: la brace rossa, le scintille
    alone(c, x, y, s * 3, MB, 0.18);
    for (var k = 0; k < 6; k++) { var f = (caso(k * 3.1 + x) + t * 1.5) % 1; tinta(c, MR, 1); disco(c, x + (caso(k + y) - 0.5) * s, y - f * s * 1.4, Math.max(L1 * 0.45, s * 0.12 * (1 - f))); }
  }
  function alberoNero(c, x, yb, h, seme, L1, k, a) {   // un albero spoglio coi rami che si torcono
    var r = rng(seme);
    function ramo(x0, y0, an, l, w, d) {
      var x1 = x0 + Math.cos(an) * l, y1 = y0 + Math.sin(an) * l;
      tinta(c, k, a); arto(c, x0, y0, x1, y1, w, w * 0.65);
      if (d <= 0) return;
      ramo(x1, y1, an - 0.3 - r() * 0.5, l * (0.55 + r() * 0.2), w * 0.6, d - 1);
      ramo(x1, y1, an + 0.25 + r() * 0.5, l * (0.5 + r() * 0.2), w * 0.55, d - 1);
    }
    ramo(x, yb, -Math.PI / 2 + (r() - 0.5) * 0.2, h * 0.45, h * 0.035, 4);
  }

  var S11 = {   // LA STREGA: la luna piena in cima, il cielo che brucia fra gli alberi neri; lei, i capelli lunghi,
                // punta il dito verso di te e tiene la bottiglia per il collo: dentro, il coniglio. Ci si entra
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      var s = u * (0.34 + easeIO(tratto(p, 0, 0.5)) * 0.06), fy = H * 0.34;
      var gx = cx - s * 0.02, gy = fy + s * 1.18, gw = s * 0.13, gh = s * 0.5;   // la bottiglia
      var z = 1 + Math.pow(tratto(p, 0.62, 1), 2.4) * 11;
      c.save(); zoomVerso(c, gx, gy + gh * 0.15, z);
      c.fillStyle = sfuma(c, 0, 0, 0, H, MV, 0.75, 0.15); c.fillRect(0, 0, W, H);   // il cielo: rosso acceso in alto, che si spegne
      alone(c, cx, H * 0.03, u * 0.3, MB, 0.5); tinta(c, MB, 1); disco(c, cx, H * 0.03, u * 0.075);   // la luna, tagliata dal bordo
      tinta(c, MN, 1); c.lineWidth = L1; linea(c, cx + u * 0.03, H * 0.05, cx + u * 0.13, H * 0.03);   // un ramo davanti alla luna
      for (k = 0; k < 6; k++) alberoNero(c, k < 3 ? W * (0.02 + k * 0.11) : W * (0.76 + (k - 3) * 0.11), H * 1.02, H * (1.05 + caso(k) * 0.35), 30 + k, L1, MN, 1);
      volto(c, cx, fy, s, { capelli: true, occhi: 'rossi', L1: L1, corpo: 'nero' });
      // il braccio che viene avanti, la mano che punta in giu', l'indice teso
      var hx = cx - s * 0.04, hy = fy + s * 0.82;
      controluce(c, L1, function (piu) { arto(c, cx - s * 0.35, fy + s * 1.2, hx - s * 0.02, hy, s * 0.11 + piu, s * 0.08 + piu); });
      tinta(c, MB, 0.95); ovale(c, hx, hy, s * 0.13, s * 0.095, -0.2);   // il pugno
      for (k = 0; k < 3; k++) { c.lineWidth = s * 0.035; linea(c, hx - s * 0.07 + k * s * 0.045, hy - s * 0.05, hx - s * 0.06 + k * s * 0.045, hy + s * 0.04); }
      c.lineWidth = s * 0.04; c.lineCap = 'round'; linea(c, hx + s * 0.06, hy - s * 0.02, hx + s * 0.09, hy + s * 0.12);   // l'indice
      tinta(c, MR, 1); disco(c, hx + s * 0.09, hy + s * 0.125, s * 0.012);   // l'unghia rossa
      // la bottiglia, appesa per il collo: si accende
      alone(c, gx, gy, gw * 3.2, MB, 0.3 + 0.12 * Math.sin(t * 2));
      c.beginPath();
      c.moveTo(gx - gw * 0.3, gy - gh * 0.7); c.lineTo(gx - gw * 0.3, gy - gh * 0.35); c.quadraticCurveTo(gx - gw, gy - gh * 0.25, gx - gw, gy - gh * 0.05);
      c.lineTo(gx - gw, gy + gh * 0.44); c.quadraticCurveTo(gx - gw, gy + gh * 0.5, gx - gw * 0.8, gy + gh * 0.5); c.lineTo(gx + gw * 0.8, gy + gh * 0.5); c.quadraticCurveTo(gx + gw, gy + gh * 0.5, gx + gw, gy + gh * 0.44);
      c.lineTo(gx + gw, gy - gh * 0.05); c.quadraticCurveTo(gx + gw, gy - gh * 0.25, gx + gw * 0.3, gy - gh * 0.35); c.lineTo(gx + gw * 0.3, gy - gh * 0.7); c.closePath();
      tinta(c, MB, 0.25); c.fill(); tinta(c, MB, 0.9); c.lineWidth = Math.max(L1 * 0.6, s * 0.01); c.stroke();
      tinta(c, MB, 0.6); c.lineWidth = Math.max(L1 * 0.6, s * 0.012); linea(c, gx - gw * 0.72, gy - gh * 0.08, gx - gw * 0.72, gy + gh * 0.38);   // il riflesso del vetro
      tinta(c, MB, 0.9); c.fillRect(gx - gw * 0.36, gy - gh * 0.74, gw * 0.72, gh * 0.06);   // l'orlo del collo
      var salta = Math.abs(Math.sin(t * 2.2)) * gh * 0.06;
      coniglio(c, gx, gy + gh * 0.38 - salta, gw * 0.9, { salto: 0, L1: L1 / z, buio: false });
      c.restore();
    }
  };

  function ragazza(c, x, y, s, o, L1) {   // una ragazza seduta al tavolo: le spalle, le braccia sul tavolo
    var col = o.felpa ? 0.62 : 0.5;
    tinta(c, MB, col);
    c.beginPath(); c.moveTo(x - s * 0.15, y + s * 0.3); c.bezierCurveTo(x - s * 0.55, y + s * 0.5, x - s * 0.62, y + s * 0.7, x - s * 0.6, y + s * 1.25);
    c.lineTo(x + s * 0.6, y + s * 1.25); c.bezierCurveTo(x + s * 0.62, y + s * 0.7, x + s * 0.55, y + s * 0.5, x + s * 0.15, y + s * 0.3); c.fill();
    tinta(c, MB, 0.9); c.lineWidth = Math.max(L1 * 0.6, s * 0.012); c.beginPath(); c.moveTo(x - s * 0.15, y + s * 0.52); c.lineTo(x, y + s * 0.72); c.lineTo(x + s * 0.15, y + s * 0.52); c.stroke();   // lo scollo
    volto(c, x, y, s, o);
  }
  var S12 = {   // LA TAVOLA: tre ragazze sedute, quella in mezzo le abbraccia; a sinistra il clown, a destra quella che sanguina.
                // Dietro: il corpo appeso, la luna con la faccia, gli occhi e i mostri che si affacciano
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      // il fondo: a sinistra il bosco, a destra il cielo di simboli
      alberoNero(c, cx - u * 0.72, H * 0.95, H * 0.85, 120, L1, MB, 0.35);
      alberoNero(c, cx - u * 0.55, H * 0.95, H * 0.6, 121, L1, MB, 0.25);
      var lx = cx + u * 0.5, ly = H * 0.14;   // la luna crescente, con il profilo
      tinta(c, MB, 0.9); disco(c, lx, ly, u * 0.1); buca(c, function () { c.fillStyle = 'rgba(0,0,0,1)'; disco(c, lx - u * 0.05, ly - u * 0.02, u * 0.09); });
      tinta(c, MN, 1); disco(c, lx + u * 0.055, ly - u * 0.015, u * 0.007);
      for (k = 0; k < 8; k++) {
        var ex = cx + u * (0.28 + caso(k * 3.1) * 0.5), ey = H * (0.06 + caso(k * 7.7) * 0.32), ap = easeIO(tratto(p, 0.05 + k * 0.07, 0.18 + k * 0.07)) * battito(t + k);
        if (ap > 0.02) occhio(c, ex, ey, u * (0.03 + caso(k) * 0.025), { L1: L1, ap: ap, gx: Math.sin(t * 0.5 + k) * 0.6, gy: 0, pup: 0.4, ciglia: 0.6, t: t });
      }
      for (k = 0; k < 14; k++) { tinta(c, MB, 0.6); var sx = cx + u * (0.25 + caso(k * 9.1) * 0.6), sy = H * caso(k * 4.4) * 0.45; c.lineWidth = L1 * 0.5; linea(c, sx - L1 * 2, sy, sx + L1 * 2, sy); linea(c, sx, sy - L1 * 2, sx, sy + L1 * 2); }
      for (k = 0; k < 4; k++) {   // i mostri a destra: facce lunghe, occhi vuoti, che si affacciano
        var mx = cx + u * (0.55 + k * 0.08), my = H * (0.42 + (k % 2) * 0.06) - tratto(p, 0.2 + k * 0.1, 0.5 + k * 0.1) * u * 0.05, ms = u * 0.09;
        tinta(c, MB, 0.4); ovale(c, mx, my, ms * 0.3, ms * 0.6);
        tinta(c, MN, 1); ovale(c, mx - ms * 0.1, my - ms * 0.1, ms * 0.07, ms * 0.1); ovale(c, mx + ms * 0.1, my - ms * 0.1, ms * 0.07, ms * 0.1); ovale(c, mx, my + ms * 0.3, ms * 0.08, ms * 0.12);
      }
      // il corpo appeso in alto, solo il contorno (senza dettagli)
      c.save(); c.translate(cx - u * 0.02, Math.sin(t * 0.6) * u * 0.01);
      tinta(c, MB, 0.45); c.lineWidth = L1 * 0.8; c.beginPath(); c.moveTo(-u * 0.15, 0); c.quadraticCurveTo(-u * 0.13, u * 0.18, -u * 0.08, u * 0.3); c.moveTo(u * 0.15, 0); c.quadraticCurveTo(u * 0.13, u * 0.18, u * 0.08, u * 0.3); c.stroke();
      tinta(c, MV, 0.9); for (k = 0; k < 4; k++) linea(c, -u * 0.015, u * (0.04 + k * 0.05), u * 0.015, u * (0.04 + k * 0.05));
      c.restore();
      // le tre ragazze
      var ty = H * 0.5, s = u * 0.22;
      ragazza(c, cx - u * 0.3, ty + s * 0.08, s * 0.92, { cappuccio: true, naso: true, L1: L1, felpa: true, rot: 0.08 }, L1);
      ragazza(c, cx + u * 0.3, ty + s * 0.06, s * 0.92, { cappuccio: true, L1: L1, felpa: true, rot: -0.12, bocca: 0.25, sangue: tratto(p, 0.2, 0.8) }, L1);
      ragazza(c, cx, ty - s * 0.12, s, { capelli: true, L1: L1, lacrime: tratto(p, 0.3, 0.9) }, L1);
      // le braccia di quella in mezzo, sulle spalle delle altre
      tinta(c, MB, 0.6); c.lineWidth = s * 0.06; c.lineCap = 'round';
      c.beginPath(); c.moveTo(cx - s * 0.45, ty + s * 0.6); c.quadraticCurveTo(cx - s * 0.9, ty + s * 0.35, cx - u * 0.3 + s * 0.3, ty + s * 0.5); c.stroke();
      c.beginPath(); c.moveTo(cx + s * 0.45, ty + s * 0.6); c.quadraticCurveTo(cx + s * 0.9, ty + s * 0.35, cx + u * 0.3 - s * 0.3, ty + s * 0.5); c.stroke();
      // il tavolo, le mani sopra
      var tv = H * 0.82;
      tinta(c, MB, 0.7); c.lineWidth = L1; linea(c, cx - u * 0.8, tv, cx + u * 0.8, tv);
      c.fillStyle = sfuma(c, 0, tv, 0, H, MB, 0.25, 0.04); c.fillRect(cx - u * 0.8, tv, u * 1.6, H - tv);
      [[-0.4, 0.12], [-0.1, 0.08], [0.08, -0.08], [0.4, -0.12]].forEach(function (m) { tinta(c, MB, 0.5); arto(c, cx + u * m[0], tv - u * 0.035, cx + u * (m[0] + m[1]), tv - u * 0.005, s * 0.07, s * 0.055); tinta(c, MB, 0.9); ovale(c, cx + u * (m[0] + m[1]), tv - u * 0.005, s * 0.09, s * 0.035); });
      // il sangue che cola sul braccio, la bottiglia e il bicchiere
      var cola = tratto(p, 0.35, 0.9);
      tinta(c, MR, 1); c.lineWidth = Math.max(L1, s * 0.025); linea(c, cx + u * 0.34, tv - u * 0.06, cx + u * 0.35, tv - u * 0.06 + cola * u * 0.06);
      tinta(c, MB, 0.7); c.lineWidth = L1 * 0.6; c.strokeRect(cx + u * 0.5, tv - u * 0.1, u * 0.035, u * 0.1); c.strokeRect(cx + u * 0.5 + u * 0.01, tv - u * 0.13, u * 0.015, u * 0.03); c.strokeRect(cx + u * 0.56, tv - u * 0.04, u * 0.025, u * 0.04);
    }
  };

  var S13 = {   // IL BAMBINO CLOWN CHE URLA: il cappuccio nero, il trucco sbavato, la bocca rossa dipinta fino alle guance; l'urlo cresce
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      var urlo = easeIO(tratto(p, 0.15, 0.6)), trema = urlo * (G.calmo ? 0 : 1) * u * 0.006;
      c.fillStyle = sfuma(c, 0, 0, 0, H, ML, 0.35, 0.15); c.fillRect(0, 0, W, H);   // il telo dietro: grigio, con le pieghe
      for (k = 0; k < 9; k++) { tinta(c, ML, 0.35); c.lineWidth = L1 * 0.6; var px = W * (k + 0.5) / 9 + Math.sin(t * 0.3 + k) * u * 0.01; linea(c, px, 0, px + u * 0.02, H); }
      for (k = 0; k < 7; k++) {   // le onde dell'urlo
        var f = (k / 7 + t * 0.4) % 1, r = u * (0.4 + f * 0.9);
        tinta(c, MB, 0.3 * urlo * (1 - f)); c.lineWidth = L1 * 0.7; c.beginPath(); c.arc(cx, H * 0.45, r, 0, 6.283); c.stroke();
      }
      var s = u * (0.6 + urlo * 0.1);
      volto(c, cx + (Math.random() - 0.5) * trema, H * 0.42 + (Math.random() - 0.5) * trema, s, { cappuccio: true, corpo: 'nero', clown: true, naso: true, L1: L1, bocca: 0.2 + urlo * 0.8, spalancati: urlo > 0.4, lacrime: 0.6 + urlo * 0.4, rot: -0.04 });
    }
  };

  function zampaPollo(c, x, y, h, d, L1, t) {   // una zampa di gallina: la coscia, il ginocchio all'indietro, lo stinco a squame, tre dita con gli artigli
    var kx = x + d * h * 0.13, ky = y - h * 0.6, ax = x + d * h * 0.04, ay = y - h * 0.12, k;
    tinta(c, MB, 0.85); arto(c, x - d * h * 0.02, y - h, kx, ky, h * 0.06, h * 0.035);   // la coscia secca
    tinta(c, MB, 0.95); disco(c, kx, ky, h * 0.04);                                      // il ginocchio nodoso
    arto(c, kx, ky, ax, ay, h * 0.03, h * 0.026);                                        // lo stinco
    tinta(c, MN, 0.9); c.lineWidth = Math.max(L1 * 0.4, h * 0.006);                       // le squame
    for (k = 1; k < 9; k++) { var q = k / 9, sx = lerp(kx, ax, q), sy = lerp(ky, ay, q); linea(c, sx - h * 0.028, sy - h * 0.008, sx + h * 0.028, sy + h * 0.008); }
    tinta(c, MB, 0.95); disco(c, ax, ay, h * 0.032);
    var mv = Math.sin(t * 3 + d) * 0.08;
    [-0.15, 0.01, 0.15].forEach(function (dx) {   // le tre dita lunghe, aperte
      var ex = ax + dx * h + mv * h * 0.1, ey = y;
      tinta(c, MB, 0.92); arto(c, ax, ay, ex, ey, h * 0.022, h * 0.012);
      tinta(c, MR, 1); c.lineWidth = Math.max(L1 * 0.6, h * 0.012); c.beginPath(); c.moveTo(ex, ey); c.quadraticCurveTo(ex + dx * h * 0.25, ey, ex + dx * h * 0.3, ey + h * 0.03); c.stroke();   // l'artiglio
    });
    tinta(c, MB, 0.9); arto(c, ax, ay, ax - d * h * 0.1, y - h * 0.02, h * 0.015, h * 0.01);   // il dito dietro
  }
  var S14 = {   // LA DONNA DEL BOSCO: una sagoma nera, i capelli lunghi, il vestito sfrangiato, gli occhi rossi;
                // sotto il vestito, al posto delle gambe, due zampe di gallina. Fa un passo verso di te
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      for (k = 0; k < 9; k++) { var tx = W * (k < 5 ? 0.02 + k * 0.08 : 0.7 + (k - 5) * 0.09); tinta(c, MV, 0.4); arto(c, tx, H * 1.02, tx + (caso(k) - 0.5) * u * 0.05, -10, u * (0.015 + caso(k * 3) * 0.03), u * 0.01); }
      for (k = 0; k < 6; k++) { c.save(); c.translate(((caso(k * 2.2) + t * 0.01 * (k + 1)) % 1.2 - 0.1) * W, H * (0.82 + caso(k) * 0.14)); c.scale(1, 0.15); alone(c, 0, 0, u * 0.5, MB, 0.2); c.restore(); }   // la nebbia bassa
      var av = easeIO(p), h = Math.min(H * 0.85, Math.max(u * 0.8, H * 0.6)) * (0.92 + av * 0.12), x = cx, y = H * 0.95, gl = G.calmo ? 0 : (Math.sin(t * 13) > 0.9 ? (caso(Math.floor(t * 20)) - 0.5) * u * 0.03 : 0);
      x += gl;
      var passo = Math.sin(p * 9) * 0.5 + 0.5;
      zampaPollo(c, x - h * 0.05, y - passo * h * 0.02, h * 0.36, -1, L1, t);
      zampaPollo(c, x + h * 0.05, y - (1 - passo) * h * 0.02, h * 0.36, 1, L1, t);
      controluce(c, L1, function (piu) {
        var q = piu / 2;
        ovale(c, x, y - h * 0.88, h * 0.06 + q, h * 0.075 + q);   // la testa
        c.beginPath(); c.moveTo(x - h * 0.07 - q, y - h * 0.9); c.quadraticCurveTo(x - h * 0.12 - q, y - h * 0.7, x - h * 0.13 - q, y - h * 0.5); c.lineTo(x + h * 0.13 + q, y - h * 0.5); c.quadraticCurveTo(x + h * 0.12 + q, y - h * 0.7, x + h * 0.07 + q, y - h * 0.9); c.fill();   // i capelli lunghi
        arto(c, x, y - h * 0.76, x, y - h * 0.5, h * 0.075 + q, h * 0.06 + q);   // il busto
        c.beginPath(); c.moveTo(x - h * 0.07 - q, y - h * 0.52); c.lineTo(x - h * 0.17 - q, y - h * 0.32);
        for (k = 0; k <= 10; k++) c.lineTo(x - h * 0.17 - q + k * (h * 0.34 + piu) / 10, y - h * (0.3 - (k % 2) * 0.07) + Math.sin(t * 2 + k) * h * 0.008 + q);   // l'orlo sfrangiato
        c.lineTo(x + h * 0.07 + q, y - h * 0.52); c.fill();
        arto(c, x - h * 0.08, y - h * 0.74, x - h * 0.14, y - h * 0.46, h * 0.022 + q, h * 0.015 + q); arto(c, x - h * 0.14, y - h * 0.46, x - h * 0.15, y - h * 0.38, h * 0.015 + q, h * 0.008 + q);   // le braccia lunghe, le dita
        arto(c, x + h * 0.08, y - h * 0.74, x + h * 0.14, y - h * 0.46, h * 0.022 + q, h * 0.015 + q); arto(c, x + h * 0.14, y - h * 0.46, x + h * 0.16, y - h * 0.38, h * 0.015 + q, h * 0.008 + q);
      });
      tinta(c, MR, 1); disco(c, x - h * 0.022, y - h * 0.885, Math.max(L1 * 0.8, h * 0.011)); disco(c, x + h * 0.022, y - h * 0.885, Math.max(L1 * 0.8, h * 0.011));   // gli occhi accesi
      alone(c, x, y - h * 0.885, h * 0.05, MR, 0.5);
      for (k = 0; k < 6; k++) { var gy = y - h * caso(k * 5.5 + Math.floor(t * 3)) * 0.9; tinta(c, MV, 0.55); c.fillRect(x - h * 0.15, gy, h * 0.3 * caso(k + Math.floor(t * 3)), L1 * 0.5); }   // le righe del guasto
    }
  };

  var S15 = {   // L'INCAPPUCCIATO SUL SENTIERO: il bosco fitto, gli alberi storti col muschio, lo stagno in fondo; lui va
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      var vy = H * 0.5;
      alone(c, cx + u * 0.02, vy, u * 0.45, MB, 0.25);
      tinta(c, MB, 0.18); ovale(c, cx + u * 0.04, vy + u * 0.02, u * 0.22, u * 0.035);   // lo stagno
      for (k = 0; k < 16; k++) { var sx = cx + u * 0.04 + (caso(k * 3.3) - 0.5) * u * 0.4, sy = vy + u * 0.02 + (caso(k) - 0.5) * u * 0.05; tinta(c, MB, 0.45 + 0.3 * Math.sin(t * 2 + k)); ovale(c, sx, sy, u * 0.012, u * 0.004); }
      c.fillStyle = sfuma(c, 0, vy, 0, H, MB, 0.06, 0.22);   // il sentiero di terra
      c.beginPath(); c.moveTo(cx - u * 0.03, vy + u * 0.03); c.lineTo(cx + u * 0.05, vy + u * 0.03); c.quadraticCurveTo(cx + u * 0.12, H * 0.75, cx + u * 0.45, H); c.lineTo(cx - u * 0.35, H); c.quadraticCurveTo(cx - u * 0.1, H * 0.75, cx - u * 0.03, vy + u * 0.03); c.fill();
      for (k = 0; k < 12; k++) {   // i tronchi storti, piu' grandi davanti; si piegano verso il sentiero
        var lato = k % 2 ? 1 : -1, d = 1 - (k >> 1) / 6, x0 = cx + lato * u * (0.25 + d * 0.5) + (caso(k) - 0.5) * u * 0.08, w = u * (0.012 + d * 0.05), yb = lerp(vy + u * 0.04, H * 1.05, d);
        var top = -H * 0.1, piega = lato * -u * (0.04 + d * 0.12);
        tinta(c, d > 0.6 ? MN : MV, d > 0.6 ? 1 : 0.5 + d * 0.3);
        c.beginPath(); c.moveTo(x0 - w, yb); c.bezierCurveTo(x0 - w * 1.3, yb - (yb - top) * 0.4, x0 + piega - w * 0.6, yb - (yb - top) * 0.7, x0 + piega * 1.4 - w * 0.4, top); c.lineTo(x0 + piega * 1.4 + w * 0.4, top); c.bezierCurveTo(x0 + piega + w * 0.6, yb - (yb - top) * 0.7, x0 + w * 1.3, yb - (yb - top) * 0.4, x0 + w, yb); c.fill();
        if (d > 0.6) { tinta(c, ML, 0.9); for (var j = 0; j < 7; j++) { var my = lerp(yb, top, j / 8 + 0.03); ovale(c, x0 + piega * (j / 7) - lato * w * 0.75, my, w * 0.22, w * 0.5); } }   // il muschio sul tronco
        if (d <= 0.6) { tinta(c, MV, 0.4); c.lineWidth = w * 0.5; linea(c, x0 + piega, yb - (yb - top) * 0.5, x0 + piega - lato * u * 0.12, yb - (yb - top) * 0.62); }   // un ramo verso il sentiero
      }
      c.fillStyle = sfuma(c, 0, 0, 0, H * 0.3, MV, 0.45, 0); c.fillRect(0, 0, W, H * 0.3);   // le chiome che chiudono il cielo
      for (k = 0; k < 18; k++) { var rx = cx + (caso(k * 1.9) - 0.5) * u * 1.3, ry = H * (0.62 + caso(k * 4.4) * 0.35), sw = Math.sin(t * 1.4 + k) * L1; tinta(c, MB, 0.55); c.lineWidth = L1 * 0.4; linea(c, rx, ry, rx + sw, ry - u * 0.07); ovale(c, rx + sw, ry - u * 0.08, L1 * 0.6, L1 * 1.6); }   // i fiori bianchi alti
      var va = easeIO(p), h = u * (0.42 - va * 0.3);
      cappuccio(c, cx + Math.sin(p * 10) * u * 0.005 + va * u * 0.02, lerp(H * 0.88, vy + u * 0.04, va), h, { L1: L1, t: p * 20 });
    }
  };

  var S16 = {   // IL TELEVISORE NEL BOSCO: i lampioni in fila che si accendono, la nebbia; ci si avvicina al televisore, e la neve riempie tutto
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, z = 1 + Math.pow(tratto(p, 0.5, 1), 2.4) * 10, k;
      var ty = H * 0.64;
      c.save(); zoomVerso(c, cx, ty - u * 0.04, z);
      for (k = 0; k < 8; k++) { var tx = W * (k < 4 ? 0.05 + k * 0.1 : 0.62 + (k - 4) * 0.11); tinta(c, MV, 0.5); arto(c, tx, H * 1.05, tx + (caso(k) - 0.5) * u * 0.04, -10, u * 0.035, u * 0.02); }
      for (k = 0; k < 10; k++) {   // i lampioni, in due file verso il fondo
        var lato = k % 2 ? 1 : -1, d = (k >> 1) / 5, lx = cx + lato * u * (0.55 - d * 0.35), lb = H * (0.92 - d * 0.22), lh = u * (0.45 - d * 0.25), on = tratto(p, d * 0.25, d * 0.25 + 0.08) * (0.85 + 0.15 * Math.sin(t * 7 + k * 2));
        tinta(c, MB, 0.6); c.lineWidth = Math.max(L1 * 0.5, lh * 0.03); linea(c, lx, lb, lx, lb - lh);
        if (on > 0.02) { alone(c, lx, lb - lh, lh * 0.5, MB, 0.4 * on); }
        tinta(c, MB, 0.3 + 0.7 * on); c.beginPath(); c.moveTo(lx - lh * 0.06, lb - lh); c.lineTo(lx + lh * 0.06, lb - lh); c.lineTo(lx + lh * 0.08, lb - lh * 1.14); c.lineTo(lx - lh * 0.08, lb - lh * 1.14); c.fill();
      }
      for (k = 0; k < 6; k++) { c.save(); c.translate(((caso(k * 2.7) + t * 0.008 * (k + 1)) % 1.2 - 0.1) * W, H * (0.78 + caso(k) * 0.15)); c.scale(1, 0.12); alone(c, 0, 0, u * 0.45, MB, 0.2); c.restore(); }
      var tw = u * 0.2, th = u * 0.15;   // il televisore
      tinta(c, MB, 0.35); c.fillRect(cx - tw / 2, ty - th, tw, th);
      tinta(c, MB, 0.7); c.lineWidth = L1 * 0.6; c.strokeRect(cx - tw / 2, ty - th, tw, th);
      var sx = cx - tw * 0.4, sy = ty - th * 0.88, sw = tw * 0.8, sh = th * 0.72;
      alone(c, cx, ty - th / 2, tw * 1.3, MB, 0.35);
      for (k = 0; k < 160; k++) { tinta(c, MB, 0.3 + 0.7 * caso(k * 3.1 + Math.floor(t * 20))); c.fillRect(sx + caso(k * 1.7 + Math.floor(t * 20)) * sw, sy + caso(k * 5.3 + Math.floor(t * 20)) * sh, sw * 0.04, sh * 0.03); }   // la neve
      c.restore();
    }
  };

  var S17 = {   // GLI UOMINI-LAMPIONE: in ginocchio nella cattedrale in rovina; i lampioni sulla schiena si accendono uno alla volta
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      for (k = 0; k < 7; k++) {   // gli archi gotici, uno dentro l'altro
        var d = k / 7, aw = u * (1.1 - d * 0.7), ah = H * (0.95 - d * 0.45), ay = H * 0.9;
        tinta(c, MV, 0.5 - d * 0.3); c.lineWidth = L1 * (1.2 - d * 0.6);
        c.beginPath(); c.moveTo(cx - aw / 2, ay); c.lineTo(cx - aw / 2, ay - ah * 0.55); c.quadraticCurveTo(cx - aw / 2, ay - ah, cx, ay - ah * 1.05); c.quadraticCurveTo(cx + aw / 2, ay - ah, cx + aw / 2, ay - ah * 0.55); c.lineTo(cx + aw / 2, ay); c.stroke();
      }
      var rx = cx, ry = H * 0.28, rr = u * 0.08;   // il rosone, che brilla
      alone(c, rx, ry, rr * 3, MB, 0.3); tinta(c, MB, 0.8); c.lineWidth = L1 * 0.6; c.beginPath(); c.arc(rx, ry, rr, 0, 6.283); c.stroke();
      for (k = 0; k < 8; k++) { var a = k / 8 * 6.283 + t * 0.05; linea(c, rx, ry, rx + Math.cos(a) * rr, ry + Math.sin(a) * rr); tinta(c, MB, 0.5); disco(c, rx + Math.cos(a) * rr * 0.6, ry + Math.sin(a) * rr * 0.6, rr * 0.16); tinta(c, MB, 0.8); }
      for (k = 0; k < 14; k++) { var dx = caso(k * 3.9) * W, dl = H * (0.2 + caso(k) * 0.4) * (0.6 + 0.4 * tratto(p, 0, 0.6)); tinta(c, MN, 1); c.lineWidth = L1 * (0.6 + caso(k * 2) * 1.2); linea(c, dx, 0, dx + Math.sin(k) * L1, dl); }   // il nero che cola dai muri
      for (k = 0; k < 6; k++) {   // gli uomini in ginocchio, di profilo, guardano tutti verso destra
        var ox = cx + (k - 2.5) * u * 0.2, oy = H * (0.9 + (k % 2) * 0.03), on = tratto(p, 0.1 + k * 0.1, 0.18 + k * 0.1) * (0.9 + 0.1 * Math.sin(t * 9 + k));
        omino(c, ox, oy, u * 0.3, { ginocchio: true, lampione: true, luce: on, L1: L1, dir: 1 });
      }
      c.fillStyle = sfuma(c, 0, H * 0.88, 0, H, MV, 0.05, 0.2); c.fillRect(0, H * 0.88, W, H * 0.12);   // le macerie per terra
    }
  };

  var S18 = {   // LA PROCESSIONE: gli uomini coi lampioni camminano in fila verso la piramide di luce, fra le montagne
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      montagne(c, W, H * 0.6, H * 0.35, 18, ML, 0.6, L1);
      var px = cx + u * 0.35, py = H * 0.6, ph = H * (0.45 + tratto(p, 0, 1) * 0.08), pw = ph * 0.9;   // la piramide di luci
      alone(c, px, py - ph * 0.6, ph * 0.9, MB, 0.3);
      tinta(c, MB, 0.12); c.beginPath(); c.moveTo(px, py - ph); c.lineTo(px + pw / 2, py); c.lineTo(px - pw / 2, py); c.fill();
      for (k = 0; k < 220; k++) { var fy = Math.sqrt(caso(k * 1.3)), fx = (caso(k * 7.1) - 0.5) * fy; tinta(c, MB, 0.4 + 0.6 * Math.abs(Math.sin(t * (1 + caso(k) * 3) + k))); disco(c, px + fx * pw, py - ph + fy * ph, L1 * (0.3 + caso(k * 2.2) * 0.4)); }
      c.fillStyle = sfuma(c, 0, py, 0, H, MV, 0.12, 0.3); c.fillRect(0, py, W, H - py);   // la pietraia
      for (k = 0; k < 40; k++) { tinta(c, MV, 0.5); var sx = caso(k * 3.3) * W, sy = py + Math.pow(caso(k * 1.1), 0.7) * (H - py); c.lineWidth = L1 * 0.5; c.strokeRect(sx, sy, u * 0.03 * (sy / H), u * 0.012 * (sy / H)); }
      for (k = 0; k < 10; k++) {   // la fila: dal davanti al fondo, verso la piramide
        var f = ((k / 10) + p * 0.35) % 1, d = Math.pow(f, 0.8), ox = lerp(cx - u * 0.7, px - pw * 0.1, d), oy = lerp(H * 1.02, py + u * 0.02, d), oh = u * (0.5 - d * 0.44);
        omino(c, ox, oy, oh, { passo: t * 3 + k, lampione: true, luce: 0.8 + 0.2 * Math.sin(t * 7 + k), L1: L1, dir: 1 });
      }
    }
  };

  var S19 = {   // LA GROTTA DIPINTA: le stalattiti, e sulla parete gli animali dipinti: li scopre la luce della torcia che passa
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      var lx = lerp(W * 0.1, W * 0.9, easeIO(p)) + Math.sin(t * 1.3) * u * 0.02, ly = H * 0.5 + Math.sin(t * 0.9) * u * 0.02;   // la torcia
      c.fillStyle = sfuma(c, 0, 0, 0, H, MB, 0.08, 0.03); c.fillRect(0, 0, W, H);
      function animale(x, y, s, tipo, k2) {   // un animale dipinto: il corpo, la gobba, le zampe, le corna
        var vis = cl(1 - Math.hypot(x - lx, y - ly) / (u * 0.55)); if (vis <= 0.02) return;
        var corre = Math.sin(t * 4 + k2) * s * 0.03;
        tinta(c, tipo === 1 ? MB : MV, 0.85 * vis);
        ovale(c, x, y, s * 0.5, s * 0.25); ovale(c, x + s * 0.15, y - s * 0.12, s * 0.25, s * 0.18); ovale(c, x + s * 0.5, y - s * 0.02, s * 0.14, s * 0.11);
        c.lineWidth = s * 0.07; [-0.35, -0.2, 0.2, 0.35].forEach(function (q, i) { linea(c, x + q * s, y + s * 0.15, x + q * s + (i % 2 ? corre : -corre), y + s * 0.45); });
        c.lineWidth = s * 0.04; c.beginPath(); c.moveTo(x + s * 0.55, y - s * 0.1); c.quadraticCurveTo(x + s * 0.75, y - s * 0.3, x + s * 0.62, y - s * 0.42); c.stroke();
      }
      animale(cx - u * 0.1, H * 0.42, u * 0.35, 0, 1); animale(cx + u * 0.35, H * 0.28, u * 0.2, 1, 2); animale(cx + u * 0.4, H * 0.5, u * 0.18, 0, 3); animale(cx - u * 0.5, H * 0.33, u * 0.2, 1, 4);
      var vh = cl(1 - Math.hypot(cx - u * 0.15 - lx, H * 0.7 - ly) / (u * 0.5));   // il cacciatore con l'arco, i punti rossi
      if (vh > 0.02) { tinta(c, MV, vh); c.lineWidth = L1 * 0.8; var hx = cx - u * 0.15, hy = H * 0.7; linea(c, hx, hy, hx, hy + u * 0.06); disco(c, hx, hy - u * 0.012, u * 0.01); linea(c, hx, hy + u * 0.06, hx - u * 0.02, hy + u * 0.1); linea(c, hx, hy + u * 0.06, hx + u * 0.02, hy + u * 0.1); c.beginPath(); c.arc(hx + u * 0.03, hy + u * 0.025, u * 0.03, -1.2, 1.2); c.stroke(); for (k = 0; k < 10; k++) { tinta(c, MR, 1); disco(c, hx + u * 0.08 + (k % 5) * u * 0.02, hy + Math.floor(k / 5) * u * 0.02, u * 0.006); } }
      alone(c, lx, ly, u * 0.6, MB, 0.22); alone(c, lx, ly, u * 0.06, MB, 0.9);   // la luce
      for (k = 0; k < 16; k++) {   // le stalattiti dall'alto, le stalagmiti dal basso
        var sx = caso(k * 2.9) * W, sl = H * (0.1 + caso(k * 5.1) * 0.25), sw = u * (0.015 + caso(k) * 0.03);
        tinta(c, MV, 0.55); c.beginPath(); c.moveTo(sx - sw, 0); c.lineTo(sx, sl); c.lineTo(sx + sw, 0); c.fill();
        if (k % 2) { c.beginPath(); c.moveTo(sx - sw, H); c.lineTo(sx + sw * 0.3, H - sl * 0.7); c.lineTo(sx + sw, H); c.fill(); }
      }
      buio(c, 0, H / 2, u * 0.5, 0.7); buio(c, W, H / 2, u * 0.5, 0.7);
    }
  };

  var S20 = {   // LA STRADA IN ROVINA: il cielo rosso, la strada dritta verso il sole; gente con la testa a margherita che cammina
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      var vy = H * 0.42;
      c.fillStyle = sfuma(c, 0, 0, 0, vy, MV, 0.5, 0.15); c.fillRect(0, 0, W, vy);   // il cielo rosso
      alone(c, cx, vy, u * 0.25, MB, 0.6); tinta(c, MB, 1); disco(c, cx, vy, u * 0.035);
      c.fillStyle = sfuma(c, 0, vy, 0, H, MB, 0.06, 0.16); c.beginPath(); c.moveTo(cx - u * 0.02, vy); c.lineTo(cx + u * 0.02, vy); c.lineTo(cx + u * 0.9, H); c.lineTo(cx - u * 0.9, H); c.fill();   // la strada
      for (k = 0; k < 10; k++) { var f = Math.pow(((k / 10) + p * 0.5) % 1, 2), y1 = lerp(vy, H, f), y2 = lerp(vy, H, f + 0.02); tinta(c, MB, 0.7); c.lineWidth = L1 * (0.5 + f * 2); linea(c, cx, y1, cx, y2); }   // la riga di mezzo che corre
      for (k = 0; k < 8; k++) {   // le rovine ai lati, in prospettiva
        var lato = k % 2 ? 1 : -1, d = (k >> 1) / 4, bw = u * (0.45 - d * 0.32), bh = H * (0.55 - d * 0.32), bx = cx + lato * u * (0.25 + (1 - d) * 0.55) - (lato < 0 ? bw : 0);
        rovina(c, bx, vy + (H - vy) * (0.55 - d * 0.45), bw, bh, 200 + k, L1, 0.9 - d * 0.4);
      }
      for (k = 0; k < 5; k++) { var px2 = cx + (k % 2 ? 1 : -1) * u * (0.2 + k * 0.12); tinta(c, MB, 0.5); c.lineWidth = L1 * 0.5; linea(c, px2, vy + u * 0.1, px2, vy - u * (0.2 + k * 0.05)); }   // i pali della luce
      for (k = 0; k < 6; k++) {   // le teste a margherita: camminano verso di noi
        var f2 = ((k / 6) + p * 0.6) % 1, d2 = Math.pow(f2, 1.6), mx = cx + (caso(k * 3.7) - 0.5) * u * (0.2 + d2 * 1.2), my = lerp(vy + u * 0.03, H * 1.05, d2), mh = u * (0.06 + d2 * 0.55);
        omino(c, mx, my, mh, { passo: t * 3 + k, L1: L1, dir: k % 2 ? 1 : -1 });
        tinta(c, MB, 0.7); c.lineWidth = Math.max(L1 * 0.5, mh * 0.015); linea(c, mx, my - mh * 0.85, mx, my - mh * 1.4);   // il gambo
        testaMargherita(c, mx, my - mh * 1.45, mh * 0.2, t * 0.3 + k, L1);
      }
    }
  };

  var S21 = {   // LA DONNA FRA LE ROVINE: i palazzi sventrati, il fumo nero che sale, i fuochi; lei ferma in mezzo, di spalle
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, z = 1 + easeIO(p) * 0.5, k;
      c.save(); zoomVerso(c, cx, H * 0.6, z);
      montagne(c, W, H * 0.45, H * 0.2, 21, ML, 0.5, L1);
      fumo(c, cx - u * 0.05, H * 0.55, H * 0.6, t, 0.8, u); fumo(c, cx + u * 0.12, H * 0.6, H * 0.45, t + 3, 0.6, u);
      rovina(c, cx - u * 0.9, H * 0.78, u * 0.38, H * 0.48, 301, L1, 1); rovina(c, cx - u * 0.5, H * 0.7, u * 0.25, H * 0.35, 302, L1, 0.8);
      rovina(c, cx + u * 0.45, H * 0.78, u * 0.42, H * 0.42, 303, L1, 1); rovina(c, cx + u * 0.25, H * 0.68, u * 0.2, H * 0.28, 304, L1, 0.7);
      for (k = 0; k < 5; k++) fuoco(c, cx + (caso(k * 2.1) - 0.5) * u * 0.6, H * (0.66 + caso(k) * 0.06), u * 0.02, t + k, L1);
      c.fillStyle = sfuma(c, 0, H * 0.7, 0, H, MV, 0.1, 0.3); c.fillRect(0, H * 0.7, W, H * 0.3);   // le macerie
      for (k = 0; k < 50; k++) { tinta(c, k % 7 ? MV : MB, 0.5); var rx = caso(k * 1.3) * W, ry = H * (0.72 + caso(k * 4.7) * 0.28), rs = u * (0.01 + caso(k) * 0.04); c.save(); c.translate(rx, ry); c.rotate(caso(k * 9)); c.fillRect(-rs, -rs * 0.3, rs * 2, rs * 0.6); c.restore(); }
      var h = u * 0.42, x = cx, y = H * 0.74;   // la donna, ferma, di spalle
      controluce(c, L1, function (piu) {
        var q = piu / 2;
        ovale(c, x, y - h * 0.92, h * 0.055 + q, h * 0.07 + q);
        arto(c, x, y - h * 0.85, x, y - h * 0.78, h * 0.025 + q, h * 0.03 + q);
        c.beginPath(); c.moveTo(x - h * 0.09 - q, y - h * 0.78); c.quadraticCurveTo(x - h * 0.06 - q, y - h * 0.6, x - h * 0.05 - q, y - h * 0.55); c.quadraticCurveTo(x - h * 0.1 - q, y - h * 0.45, x - h * 0.07 - q, y - h * 0.4);
        c.lineTo(x + h * 0.07 + q, y - h * 0.4); c.quadraticCurveTo(x + h * 0.1 + q, y - h * 0.45, x + h * 0.05 + q, y - h * 0.55); c.quadraticCurveTo(x + h * 0.06 + q, y - h * 0.6, x + h * 0.09 + q, y - h * 0.78); c.fill();
        arto(c, x - h * 0.04, y - h * 0.42, x - h * 0.035, y - h * 0.02, h * 0.04 + q, h * 0.022 + q); arto(c, x + h * 0.04, y - h * 0.42, x + h * 0.035, y - h * 0.02, h * 0.04 + q, h * 0.022 + q);
        arto(c, x - h * 0.085, y - h * 0.77, x - h * 0.1, y - h * 0.45, h * 0.022 + q, h * 0.016 + q); arto(c, x + h * 0.085, y - h * 0.77, x + h * 0.1, y - h * 0.45, h * 0.022 + q, h * 0.016 + q);
      });
      c.restore();
    }
  };

  var S22 = {   // SOPRA LA CITTA' CHE BRUCIA: dall'alto della collina, i palazzi fino all'orizzonte, i fuochi, il fumo; l'incappucciato guarda
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      for (k = 0; k < 8; k++) { c.save(); c.translate(((caso(k * 4.3) + t * 0.005 * (k + 1)) % 1.3 - 0.15) * W, H * (0.05 + caso(k) * 0.2)); c.scale(1, 0.3); alone(c, 0, 0, u * 0.6, ML, 0.35); c.restore(); }   // le nuvole basse
      var oy = H * 0.42;
      for (k = 0; k < 140; k++) {   // la citta': file di palazzi, piu' piccoli lontano
        var d = caso(k * 1.7), bx = caso(k * 3.1) * W, by = oy + Math.pow(d, 1.5) * H * 0.55, bw = u * (0.015 + d * 0.06), bh = u * (0.03 + caso(k * 7) * 0.08) * (0.3 + d);
        tinta(c, MV, 0.15 + d * 0.35); c.fillRect(bx, by - bh, bw, bh); tinta(c, MV, 0.5 + d * 0.3); c.lineWidth = L1 * 0.35; c.strokeRect(bx, by - bh, bw, bh);
      }
      for (k = 0; k < 6; k++) { var fx = W * (0.15 + caso(k * 5.5) * 0.7), fy = oy + H * (0.03 + caso(k * 2.2) * 0.12); fuoco(c, fx, fy, u * 0.025, t + k, L1); fumo(c, fx, fy, H * (0.35 + tratto(p, 0, 1) * 0.15), t + k * 2, 0.75, u); }
      c.fillStyle = sfuma(c, W, H, W * 0.5, H * 0.4, MV, 0.3, 0.05);   // la collina di pietre, a destra
      c.beginPath(); c.moveTo(W * 0.45, H); c.lineTo(W * 1.05, H * 0.15); c.lineTo(W * 1.05, H); c.fill();
      for (k = 0; k < 40; k++) { var t2 = caso(k * 2.7), sx = lerp(W * 0.5, W, t2) + caso(k) * u * 0.1, sy = lerp(H, H * 0.2, t2 * caso(k * 5.5)); if (sy < lerp(H, H * 0.15, (sx - W * 0.45) / (W * 0.6))) continue; tinta(c, MV, 0.55); c.lineWidth = L1 * 0.5; ovale(c, sx, sy, u * 0.02, u * 0.01); }
      var gu = easeIO(tratto(p, 0, 0.6));
      cappuccio(c, cx - u * 0.05, H * 0.86, u * (0.3 + gu * 0.05), { L1: L1, t: t * 0.5 });
    }
  };

  var S23 = {   // LE TORRI SULLA COSTA: le montagne nella nebbia, il mare che batte, le torri sventrate fra gli alberi; qualcosa cade
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      for (k = 0; k < 7; k++) { c.save(); c.translate(((caso(k * 2.2) + t * 0.006 * (k + 1)) % 1.3 - 0.15) * W, H * (0.05 + caso(k) * 0.2)); c.scale(1, 0.35); alone(c, 0, 0, u * 0.6, MB, 0.18); c.restore(); }
      montagne(c, W, H * 0.48, H * 0.3, 23, ML, 0.6, L1);
      mare10(c, G, t, H * 0.52, 1, 0);
      var tz = H * 0.62;
      c.fillStyle = sfuma(c, 0, tz - H * 0.1, 0, tz + H * 0.1, MV, 0.3, 0.1);   // il promontorio coi boschi
      c.beginPath(); c.moveTo(W * 0.15, tz + H * 0.05); c.quadraticCurveTo(W * 0.4, tz - H * 0.12, W * 0.75, tz - H * 0.06); c.lineTo(W * 1.05, tz - H * 0.02); c.lineTo(W * 1.05, tz + H * 0.15); c.lineTo(W * 0.15, tz + H * 0.15); c.fill();
      for (k = 0; k < 9; k++) {   // le torri
        var bx = W * (0.38 + k * 0.065), bw = u * 0.05, bh = H * (0.22 + caso(k * 3.3) * 0.16), cr = tratto(p, 0.3 + k * 0.05, 0.6 + k * 0.05);
        rovina(c, bx, tz - H * 0.02, bw, bh * (1 - cr * 0.3), 400 + k, L1, 0.95);
        if (cr > 0 && cr < 1) for (var j = 0; j < 5; j++) { tinta(c, MV, 0.8); var py = tz - bh + cr * bh * (0.6 + j * 0.1); c.fillRect(bx + caso(j + k) * bw, py, u * 0.008, u * 0.008); }   // i pezzi che cadono
      }
      for (k = 0; k < 30; k++) { var wx = W * (0.05 + k * 0.03), wy = tz + H * (0.1 + Math.sin(k * 0.6) * 0.03), sp = Math.max(0, Math.sin(t * 1.2 + k * 0.4)); tinta(c, MB, 0.6 * sp); disco(c, wx, wy - sp * u * 0.02, L1 * (0.5 + sp)); }   // la schiuma sugli scogli
      for (k = 0; k < 6; k++) { var gx = W * (0.05 + k * 0.17); tinta(c, MV, 0.6); for (var g = 0; g < 7; g++) { c.lineWidth = L1 * 0.5; linea(c, gx + g * L1, H, gx + g * L1 + Math.sin(t + g + k) * L1 * 2, H - u * (0.05 + caso(g + k) * 0.08)); } }   // l'erba in primo piano
    }
  };

  var S24 = {   // IL MARE AL TRAMONTO: l'isola che e' una donna distesa; poi passa la lumaca gigante; poi il ragno, che cammina sull'acqua
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      var yo = H * 0.56;
      for (k = 0; k < 8; k++) { c.save(); c.translate(caso(k * 3.3) * W, H * (0.08 + caso(k) * 0.3)); c.scale(1, 0.12); alone(c, 0, 0, u * 0.5, MV, 0.35); c.restore(); }
      alone(c, cx, yo - u * 0.05, u * 0.35, MB, 0.45); tinta(c, MB, 1); disco(c, cx, yo - u * 0.06, u * 0.03);   // il sole basso
      // l'isola-donna: la testa, il seno, il ventre, le ginocchia, i piedi (solo il profilo, nero)
      var ia = 1 - tratto(p, 0.85, 1) * 0.5;
      controluce(c, L1, function (piu) {
        c.beginPath(); c.moveTo(cx - u * 0.75, yo + piu);
        c.lineTo(cx - u * 0.72, yo - u * 0.1 - piu); c.quadraticCurveTo(cx - u * 0.66, yo - u * 0.17 - piu, cx - u * 0.58, yo - u * 0.12 - piu);   // la testa
        c.quadraticCurveTo(cx - u * 0.48, yo - u * 0.08 - piu, cx - u * 0.38, yo - u * 0.16 - piu); c.quadraticCurveTo(cx - u * 0.3, yo - u * 0.2 - piu, cx - u * 0.2, yo - u * 0.12 - piu);   // il petto
        c.quadraticCurveTo(cx - u * 0.05, yo - u * 0.06 - piu, cx + u * 0.12, yo - u * 0.1 - piu);   // il ventre
        c.quadraticCurveTo(cx + u * 0.28, yo - u * 0.14 - piu, cx + u * 0.35, yo - u * 0.05 - piu);   // le ginocchia
        c.lineTo(cx + u * 0.6, yo - u * 0.06 - piu); c.lineTo(cx + u * 0.66, yo - u * 0.12 - piu); c.lineTo(cx + u * 0.7, yo - u * 0.04 - piu); c.lineTo(cx + u * 0.74, yo - u * 0.11 - piu); c.lineTo(cx + u * 0.78, yo + piu);   // i piedi
        c.closePath(); c.fill();
      });
      // la lumaca: attraversa davanti all'isola
      var lp = tratto(p, 0.25, 0.65);
      if (lp > 0 && lp < 1) {
        var lx = lerp(-u * 0.6, W + u * 0.6, lp), ls = u * 0.35;
        controluce(c, L1, function (piu) { ovale(c, lx - ls * 0.1, yo - ls * 0.5, ls * 0.48 + piu, ls * 0.5 + piu); c.beginPath(); c.moveTo(lx - ls * 0.7, yo + piu); c.quadraticCurveTo(lx + ls * 0.4, yo - ls * 0.15 - piu, lx + ls * 0.7, yo - ls * 0.45 - piu); c.lineTo(lx + ls * 0.75, yo - ls * 0.3 + piu); c.lineTo(lx + ls * 0.6, yo + piu); c.fill(); c.lineWidth = ls * 0.035 + piu; c.lineCap = 'round'; var an = Math.sin(t * 2) * 0.1; linea(c, lx + ls * 0.68, yo - ls * 0.42, lx + ls * 0.78 + an * ls, yo - ls * 0.8); linea(c, lx + ls * 0.7, yo - ls * 0.42, lx + ls * 0.95 - an * ls, yo - ls * 0.72); });
        tinta(c, MB, 0.45); c.lineWidth = L1 * 0.5; c.beginPath(); for (k = 0; k < 60; k++) { var a = k * 0.25, r = ls * 0.45 * (1 - k / 60); if (k) c.lineTo(lx - ls * 0.1 + Math.cos(a) * r, yo - ls * 0.5 + Math.sin(a) * r); else c.moveTo(lx - ls * 0.1 + Math.cos(a) * r, yo - ls * 0.5 + Math.sin(a) * r); } c.stroke();   // la spirale del guscio
      }
      // il ragno: cammina sull'acqua, nero contro il sole
      var rp = tratto(p, 0.6, 1);
      if (rp > 0) {
        var rx = lerp(W + u * 0.5, cx - u * 0.1, easeIO(rp)), rs = u * 0.32, ry = yo - rs * 0.55, pas = t * 6;
        controluce(c, L1, function (piu) {
          ovale(c, rx - rs * 0.25, ry, rs * 0.38 + piu, rs * 0.3 + piu); ovale(c, rx + rs * 0.2, ry + rs * 0.05, rs * 0.2 + piu, rs * 0.17 + piu);
          for (var z = 0; z < 8; z++) {
            var lato = z < 4 ? -1 : 1, i = z % 4, sw = Math.sin(pas + z * 1.7) * rs * 0.08, bx = rx + (i - 1.5) * rs * 0.12, ky = ry - rs * 0.35 - (i % 2) * rs * 0.1, fx = rx + lato * rs * (0.3 + i * 0.25) + sw;
            arto(c, bx, ry, bx + lato * rs * 0.2 + sw * 0.5, ky, rs * 0.035 + piu / 2, rs * 0.028 + piu / 2); arto(c, bx + lato * rs * 0.2 + sw * 0.5, ky, fx, yo, rs * 0.028 + piu / 2, rs * 0.015 + piu / 2);
          }
        });
        for (k = 0; k < 8; k++) { tinta(c, MB, 0.5); c.lineWidth = L1 * 0.5; c.beginPath(); c.ellipse(rx + (k - 3.5) * rs * 0.2, yo + 2, rs * 0.05 * (1 + (t * 2 + k) % 1), rs * 0.01, 0, 0, 6.283); c.stroke(); }   // i cerchi dove poggia
      }
      tinta(c, MB, 0.6); c.fillRect(W * 0.8, yo - u * 0.012, u * 0.05, u * 0.012); c.fillRect(W * 0.81, yo - u * 0.02, u * 0.012, u * 0.008);   // la nave lontana
      G.sole10 = { x: cx, y: yo - u * 0.06, r: u * 0.05 };   // il riflesso del sole basso
      mare10(c, G, t, yo, 1, 1);
    }
  };

  function fruttoMarcio(c, x, y, r, marcio, aperto, t, L1, seme) {   // un frutto rotondo, incrostato; aperto: dentro i chicchi
    var rr = rng(seme), k;
    tinta(c, MB, 0.55); disco(c, x, y, r);
    buca(c, function () { c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.arc(x + r * 0.3, y + r * 0.2, r * 0.95, 0, 6.283); c.fill(); });   // l'ombra
    for (k = 0; k < 26; k++) {   // le croste: macchie scure, rosse, bianche (la muffa)
      var a = rr() * 6.283, d = Math.sqrt(rr()) * r * 0.9, kk = rr();
      if (kk > 0.3 + marcio * 0.6) continue;
      tinta(c, kk < 0.12 ? MB : kk < 0.3 ? MV : MN, kk < 0.12 ? 0.85 : 1); ovale(c, x + Math.cos(a) * d, y + Math.sin(a) * d, r * (0.05 + rr() * 0.12), r * (0.04 + rr() * 0.08), a);
    }
    if (aperto) {
      tinta(c, MN, 1); c.beginPath(); c.moveTo(x - r * 0.2, y - r * 0.95); c.quadraticCurveTo(x + r * 0.7, y - r * 0.3, x + r * 0.1, y + r * 0.9); c.quadraticCurveTo(x + r * 0.9, y + r * 0.2, x + r * 0.95, y - r * 0.1); c.quadraticCurveTo(x + r * 0.7, y - r * 0.8, x - r * 0.2, y - r * 0.95); c.fill();
      for (k = 0; k < 30; k++) { var a2 = rr() * 6.283, d2 = Math.sqrt(rr()) * r * 0.5; if (rr() < marcio * 0.6) continue; tinta(c, MR, 1); disco(c, x + r * 0.5 + Math.cos(a2) * d2 * 0.6, y + Math.sin(a2) * d2 * 1.3, r * 0.055); }
    }
    tinta(c, MB, 0.75); for (k = 0; k < 5; k++) { c.beginPath(); c.moveTo(x - r * 0.12 + k * r * 0.06, y - r * 0.95); c.lineTo(x - r * 0.1 + k * r * 0.06, y - r * 1.15); c.lineTo(x - r * 0.07 + k * r * 0.06, y - r * 0.95); c.fill(); }   // la corona
  }
  function fioreSecco(c, x, y, r, rot) {
    for (var k = 0; k < 10; k++) { var a = rot + k / 10 * 6.283; c.save(); c.translate(x + Math.cos(a) * r * 0.5, y + Math.sin(a) * r * 0.25); c.rotate(a); tinta(c, MB, 0.5); ovale(c, 0, 0, r * 0.4, r * 0.12); c.restore(); }
    tinta(c, MV, 0.95); ovale(c, x, y, r * 0.3, r * 0.17);
  }
  var S25 = {   // LA NATURA MORTA: sul tavolo di legno vecchio, davanti al mare grigio, due frutti che marciscono
                // e i fiori secchi sparsi; le mosche arrivano
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k, marcio = easeIO(p);
      c.fillStyle = sfuma(c, 0, 0, 0, H * 0.5, ML, 0.6, 0.2); c.fillRect(0, 0, W, H * 0.5);   // il mare sfocato
      for (k = 0; k < 9; k++) { tinta(c, MB, 0.18 + 0.1 * Math.sin(t + k)); c.lineWidth = L1 * (1 + k * 0.2); c.beginPath(); for (var x = 0; x <= W; x += u * 0.03) { var y = H * (0.12 + k * 0.045) + Math.sin(x * 0.005 + t * 0.5 + k * 1.3) * u * 0.012; if (x) c.lineTo(x, y); else c.moveTo(x, y); } c.stroke(); }
      var ty = H * 0.56, tl = u * 0.62;   // il tavolo, in prospettiva: il piano e il fianco
      tinta(c, MB, 0.32); c.beginPath(); c.moveTo(cx - tl * 0.92, ty); c.lineTo(cx + tl * 0.92, ty); c.lineTo(cx + tl, ty + H * 0.15); c.lineTo(cx - tl, ty + H * 0.15); c.fill();
      tinta(c, MB, 0.5); c.lineWidth = L1 * 0.5; for (k = 0; k < 7; k++) { var yy = ty + k * H * 0.022; c.beginPath(); c.moveTo(cx - tl * (0.92 + k * 0.012), yy); for (var xx = -0.9; xx <= 0.9; xx += 0.1) c.lineTo(cx + tl * xx, yy + Math.sin(xx * 9 + k) * L1 * 0.6); c.stroke(); }   // le venature
      tinta(c, MB, 0.2); c.fillRect(cx - tl, ty + H * 0.15, tl * 2, H * 0.3);
      tinta(c, MB, 0.55); c.lineWidth = L1 * 0.6; c.strokeRect(cx - tl, ty + H * 0.15, tl * 2, H * 0.3);
      tinta(c, MN, 1); c.fillRect(cx - tl * 0.95, ty + H * 0.17, tl * 1.9, L1 * 0.8);   // lo spacco nel legno
      fruttoMarcio(c, cx - u * 0.15, ty - u * 0.1, u * 0.115, 0.3 + marcio * 0.7, false, t, L1, 7);
      fruttoMarcio(c, cx + u * 0.12, ty - u * 0.11, u * 0.12, 0.2 + marcio * 0.8, true, t, L1, 11);
      [[-0.45, 0.04], [-0.3, 0.07], [0.32, 0.03], [0.42, 0.08], [0.0, 0.09], [-0.05, 0.03], [0.25, 0.1]].forEach(function (f, i) { fioreSecco(c, cx + u * f[0], ty + u * f[1], u * (0.045 - marcio * 0.012), i * 1.3); });
      for (k = 0; k < 8; k++) { tinta(c, MB, 0.4); c.save(); c.translate(cx + u * (caso(k * 3.7) - 0.5) * 0.9, ty + u * (0.02 + caso(k) * 0.09)); c.rotate(caso(k * 5) * 3); ovale(c, 0, 0, u * 0.02, u * 0.006); c.restore(); }   // le foglie secche
      for (k = 0; k < Math.floor(2 + marcio * 8); k++) { var fa = t * (2 + caso(k)) + k * 3, flx = cx + Math.sin(fa) * u * (0.1 + caso(k) * 0.3), fly = ty - u * (0.25 + Math.sin(fa * 1.7) * 0.08); tinta(c, MN, 1); disco(c, flx, fly, L1 * 0.7); tinta(c, MB, 0.6); ovale(c, flx - L1, fly - L1 * 0.6, L1 * 0.8, L1 * 0.35); ovale(c, flx + L1, fly - L1 * 0.6, L1 * 0.8, L1 * 0.35); }   // le mosche
    }
  };

  var S26 = {   // L'ANGELO SEDUTO: a gambe incrociate, la camicia chiara, il coniglio bianco in braccio; la testa e' tutta nera.
                // Le ali bianche si aprono; dietro, il grande occhio-sole con la ballerina; ai lati le torri e le figure dagli occhi accesi
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k;
      c.fillStyle = sfuma(c, 0, 0, 0, H, MV, 0.55, 0.1); c.fillRect(0, 0, W, H);   // il cielo rosso
      var ox = cx, oy = H * 0.2, orr = u * 0.27;   // l'occhio-sole: il disco, l'orlo, i raggi, il bianco in mezzo
      alone(c, ox, oy, orr * 1.5, MB, 0.3);
      tinta(c, MB, 0.22); disco(c, ox, oy, orr);
      tinta(c, MV, 0.8); c.lineWidth = L1 * 1.4; c.beginPath(); c.arc(ox, oy, orr, 0, 6.283); c.stroke();
      for (k = 0; k < 120; k++) { var a0 = caso(k * 2.3) * 6.283, d0 = Math.sqrt(caso(k * 4.1)) * orr; tinta(c, MB, 0.3 + 0.5 * caso(k)); disco(c, ox + Math.cos(a0) * d0, oy + Math.sin(a0) * d0, L1 * 0.35); }   // la polvere di stelle
      for (k = 0; k < 6; k++) { var a = k / 6 * 6.283 + 0.4; tinta(c, MB, 0.8); c.lineWidth = L1 * 0.7; linea(c, ox + Math.cos(a) * orr * 0.35, oy + Math.sin(a) * orr * 0.35, ox + Math.cos(a) * orr * 0.95, oy + Math.sin(a) * orr * 0.95); }
      alone(c, ox, oy, orr * 0.55, MB, 0.95); tinta(c, MB, 1); disco(c, ox, oy, orr * 0.2);
      c.save(); c.translate(ox, oy - orr * 0.1); c.rotate(Math.sin(t * 0.8) * 0.25); var bs = orr * 0.55;   // la ballerina, nera, in punta
      tinta(c, MN, 1);
      disco(c, 0, -bs * 0.45, bs * 0.06); arto(c, 0, -bs * 0.38, 0, -bs * 0.1, bs * 0.045, bs * 0.035);
      c.beginPath(); c.ellipse(0, -bs * 0.08, bs * 0.17, bs * 0.045, 0.15, 0, 6.283); c.fill();
      arto(c, 0, -bs * 0.06, bs * 0.02, bs * 0.42, bs * 0.025, bs * 0.013); arto(c, 0, -bs * 0.06, -bs * 0.2, bs * 0.08, bs * 0.025, bs * 0.015); arto(c, -bs * 0.2, bs * 0.08, -bs * 0.4, bs * 0.04, bs * 0.015, bs * 0.01);
      arto(c, -bs * 0.03, -bs * 0.34, -bs * 0.35, -bs * 0.55, bs * 0.018, bs * 0.01); arto(c, bs * 0.03, -bs * 0.34, bs * 0.4, -bs * 0.3, bs * 0.018, bs * 0.01);
      c.restore();
      tinta(c, MN, 1); c.lineWidth = L1 * 1.2; linea(c, ox - orr * 1.1, oy + orr * 0.4, ox + orr * 0.2, oy + orr * 0.05); linea(c, ox - orr * 0.7, oy + orr * 0.25, ox - orr * 0.8, oy + orr * 0.6);   // il ramo spezzato davanti
      for (var lato = -1; lato <= 1; lato += 2) {   // le torri nere, storte, e le figure con gli occhi accesi
        var tx = cx + lato * u * 0.62;
        tinta(c, MN, 1); c.beginPath(); c.moveTo(tx - u * 0.14, H); for (var j = 0; j <= 8; j++) c.lineTo(tx - u * 0.14 + j * u * 0.035, H * (0.12 + caso(j + lato * 5) * 0.25)); c.lineTo(tx + u * 0.14, H); c.fill();
        for (k = 0; k < 3; k++) { var fx = tx + lato * -u * (0.12 + k * 0.05), fy = H * (0.35 + k * 0.07); tinta(c, MN, 1); ovale(c, fx, fy, u * 0.02, u * 0.04); tinta(c, MR, 1); disco(c, fx - u * 0.007, fy - u * 0.01, L1 * 0.6); disco(c, fx + u * 0.007, fy - u * 0.01, L1 * 0.6); }
      }
      // l'angelo
      var ap = easeIO(tratto(p, 0.1, 0.6)), s = Math.max(u * 0.6, H * 0.42), ax = cx, ay = H * 0.97;   // sul telefono (in verticale) piu' grande
      alaPiume(c, ax - s * 0.12, ay - s * 0.7, s * 0.95, -2.5 - ap * 0.4, Math.sin(t * 1.5) * 0.12, MB, 0.95);
      c.save(); c.translate(ax, 0); c.scale(-1, 1); c.translate(-ax, 0); alaPiume(c, ax - s * 0.12, ay - s * 0.7, s * 0.95, -2.5 - ap * 0.4, Math.sin(t * 1.5 + 0.5) * 0.12, MB, 0.95); c.restore();
      // l'angelo e' una sagoma tutta nera: la testa, le spalle, le braccia, le gambe incrociate; bianco solo il coniglio (e le ali)
      controluce(c, L1, function (piu) {
        var q = piu / 2;
        ovale(c, ax, ay - s * 0.95, s * 0.14 + piu, s * 0.17 + piu);
        ovale(c, ax - s * 0.14, ay - s * 0.94, s * 0.025 + piu, s * 0.04 + piu); ovale(c, ax + s * 0.14, ay - s * 0.94, s * 0.025 + piu, s * 0.04 + piu);
        arto(c, ax, ay - s * 0.72, ax, ay - s * 0.82, s * 0.055 + q, s * 0.06 + q);
        c.beginPath(); c.moveTo(ax - s * 0.08, ay - s * 0.72 - q); c.lineTo(ax - s * 0.27 - piu, ay - s * 0.66 - q); c.quadraticCurveTo(ax - s * 0.33 - piu, ay - s * 0.6, ax - s * 0.3 - piu, ay - s * 0.45);
        c.lineTo(ax - s * 0.22 - piu, ay - s * 0.2); c.lineTo(ax + s * 0.22 + piu, ay - s * 0.2); c.lineTo(ax + s * 0.3 + piu, ay - s * 0.45); c.quadraticCurveTo(ax + s * 0.33 + piu, ay - s * 0.6, ax + s * 0.27 + piu, ay - s * 0.66 - q); c.lineTo(ax + s * 0.08, ay - s * 0.72 - q); c.closePath(); c.fill();
        c.beginPath(); c.ellipse(ax, ay - s * 0.13, s * 0.44 + piu, s * 0.13 + piu, 0, 0, 6.283); c.fill();   // le gambe incrociate
        ovale(c, ax - s * 0.4, ay - s * 0.07, s * 0.08 + q, s * 0.035 + q); ovale(c, ax + s * 0.4, ay - s * 0.07, s * 0.08 + q, s * 0.035 + q);   // i piedi
        arto(c, ax - s * 0.28, ay - s * 0.6, ax - s * 0.2, ay - s * 0.3, s * 0.05 + q, s * 0.045 + q); arto(c, ax + s * 0.28, ay - s * 0.6, ax + s * 0.2, ay - s * 0.3, s * 0.05 + q, s * 0.045 + q);   // le braccia
      });
      alone(c, ax, ay - s * 0.36, s * 0.2, MB, 0.35); coniglio(c, ax, ay - s * 0.28, s * 0.27, { salto: 0, L1: L1, buio: false, dir: 1 });   // il coniglio bianco in braccio
      tinta(c, MN, 1); ovale(c, ax - s * 0.16, ay - s * 0.27, s * 0.055, s * 0.04); ovale(c, ax + s * 0.16, ay - s * 0.27, s * 0.055, s * 0.04);   // le mani nere che lo tengono
    }
  };

  [S11, S12, S13, S14, S15, S16, S17, S18, S19, S20, S21, S22, S23, S24, S25, S26].forEach(function (S) { S.codice = true; });
  // ogni sezione dice la sua scena: le storie 05-09, e fra l'una e l'altra una transizione
  /* ================================================================
     LE SCENE DI GRUBBED HOST (27-37): le foto nuove di EB reinterpretate nello stile della storia,
     a codice, animate. AU: l'ascolto (voce, colpo, bassi, lampo), lo passa la regia del video.
       27 il ragno nella tempesta          32 la bambina col coniglio, il castello, l'albero
       29 l'uomo che prega fra le ossa     33 la processione che entra nella bocca
       30 il castello sospeso, il viandante 34 la donna dei fili, l'occhio rosso
       31 le tre facce che sanguinano      35 la donna che balla fra le tartarughe
       36 la maschera da maiale in autostrada  37 i due conigli
     ================================================================ */
  function AU() { return window.STORIA_AUDIO || { voce: 0, colpo: 0, bassi: 0, lampo: 0 }; }
  // il ragno nero, alto sulle zampe: il corpo in (x, y), i piedi sulla linea yb
  function ragnoAlto(c, x, y, yb, rs, pas, L1) {
    controluce(c, L1, function (piu) {
      ovale(c, x - rs * 0.22, y - rs * 0.05, rs * 0.42 + piu, rs * 0.34 + piu, -0.15);
      ovale(c, x + rs * 0.26, y + rs * 0.08, rs * 0.2 + piu, rs * 0.17 + piu);
      for (var z = 0; z < 8; z++) {
        var lato = z < 4 ? -1 : 1, i = z % 4, sw = Math.sin(pas + z * 1.7) * rs * 0.12, lift = Math.max(0, Math.sin(pas + z * 1.7)) * rs * 0.1;
        var bx = x + (i - 1.5) * rs * 0.12, kx = bx + lato * rs * (0.35 + i * 0.12) + sw * 0.5, ky = y - rs * (0.45 + (i % 2) * 0.15);
        var fx = x + lato * rs * (0.55 + i * 0.32) + sw, fy = yb - lift;
        arto(c, bx, y, kx, ky, rs * 0.045 + piu / 2, rs * 0.035 + piu / 2);
        arto(c, kx, ky, fx, fy, rs * 0.035 + piu / 2, rs * 0.012 + piu / 2);
      }
    });
    tinta(c, MR, 1); for (var e = 0; e < 4; e++) disco(c, x + rs * 0.34 + (e % 2) * rs * 0.05, y + rs * 0.02 + (e > 1 ? rs * 0.05 : 0), Math.max(L1 * 0.6, rs * 0.018));   // gli occhi
  }
  // uno scheletro disteso: il teschio (la mascella si apre), la colonna, le costole, le ossa lunghe
  function scheletro(c, x, y, s, rot, mascella, L1) {
    c.save(); c.translate(x, y); c.rotate(rot);
    tinta(c, MB, 0.85); c.lineWidth = Math.max(L1 * 0.6, s * 0.025);
    linea(c, s * 0.12, 0, s * 0.95, 0);                                   // la colonna
    for (var k = 0; k < 7; k++) { var rx = s * (0.25 + k * 0.08); c.beginPath(); c.ellipse(rx, 0, s * 0.03, s * (0.2 - k * 0.015), 0, -1.4, 1.4); c.stroke(); c.beginPath(); c.ellipse(rx, 0, s * 0.03, s * (0.2 - k * 0.015), 0, 1.75, 4.5); c.stroke(); }
    arto(c, s * 0.95, 0, s * 1.4, s * 0.12, s * 0.025, s * 0.02); arto(c, s * 0.95, 0, s * 1.38, -s * 0.15, s * 0.025, s * 0.02);   // le gambe
    arto(c, s * 0.3, s * 0.18, s * 0.6, s * 0.35, s * 0.02, s * 0.015);   // un braccio
    disco(c, 0, 0, s * 0.16);                                             // il cranio
    tinta(c, MN, 1); disco(c, -s * 0.05, -s * 0.05, s * 0.045); disco(c, s * 0.05, -s * 0.05, s * 0.045); disco(c, 0, s * 0.03, s * 0.02);
    tinta(c, MB, 0.85); c.save(); c.translate(0, s * 0.1); c.rotate(mascella * 0.5); c.fillRect(-s * 0.09, 0, s * 0.18, s * 0.06);
    tinta(c, MN, 1); for (k = 0; k < 5; k++) c.fillRect(-s * 0.08 + k * s * 0.035, 0, s * 0.008, s * 0.03); c.restore();
    tinta(c, MN, 1); c.fillRect(-s * 0.09, s * 0.1, s * 0.18, s * 0.015);
    c.restore();
  }
  function piog(c, G, t, k0, a) {   // la pioggia di codice dietro (colonne che cadono)
    var W = G.W, H = G.H, L1 = G.L1;
    for (var k = 0; k < 40; k++) { var x = caso(k * 3.7 + k0) * W, v = 0.1 + caso(k * 1.9) * 0.3, y = ((t * v + caso(k * 5.1)) % 1.4 - 0.2) * H; tinta(c, MV, a * (0.4 + 0.6 * caso(k))); c.lineWidth = L1 * 0.6; linea(c, x, y - H * 0.15, x, y); tinta(c, MB, a); disco(c, x, y, L1 * 0.5); }
  }

  var S27 = {   // IL RAGNO NELLA TEMPESTA: il cielo grigio, le nuvole che corrono, i lampi; il ragno esce dalla nebbia e viene avanti
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k, A = AU(), yo = H * 0.62;
      c.fillStyle = sfuma(c, 0, 0, 0, yo, ML, 0.55, 0.3); c.fillRect(0, 0, W, yo);
      for (k = 0; k < 16; k++) { var nx = ((caso(k * 1.3) + t * 0.012 * (1 + caso(k))) % 1.4 - 0.2) * W; c.save(); c.translate(nx, H * (0.03 + caso(k * 7) * 0.4)); c.scale(1, 0.22); alone(c, 0, 0, u * (0.3 + caso(k * 3) * 0.45), ML, 0.55); c.restore(); }
      var lam = Math.max(A.lampo, A.colpo > 0.9 ? 0.7 : 0);
      if (lam > 0.05) {
        c.fillStyle = 'rgba(' + MB + ',' + (0.22 * lam).toFixed(2) + ')'; c.fillRect(0, 0, W, yo);
        var sd = Math.floor(t * 3), lx = W * (0.1 + caso(sd) * 0.8), ly = 0; tinta(c, MB, lam); c.lineWidth = L1; c.beginPath(); c.moveTo(lx, 0);
        for (k = 0; k < 9; k++) { lx += (caso(k * 1.7 + sd * 3) - 0.5) * u * 0.1; ly += yo / 9; c.lineTo(lx, ly); } c.stroke();
      }
      var a = easeIO(tratto(p, 0, 0.9)), rs = u * (0.3 + 0.25 * a), rx = cx - u * 0.05 + Math.sin(t * 0.4) * u * 0.06, ry = yo - rs * 0.8 + Math.abs(Math.sin(t * 3)) * rs * 0.03;
      ragnoAlto(c, rx, ry, yo + rs * 0.15, rs, t * 3.2 + A.bassi, L1);
      for (k = 0; k < 10; k++) { c.save(); c.translate(rx + (caso(k) - 0.5) * rs * 3 + Math.sin(t * 0.5 + k) * u * 0.05, yo + (caso(k * 2) - 0.6) * u * 0.06); c.scale(1, 0.3); alone(c, 0, 0, u * (0.15 + caso(k * 3) * 0.2), ML, 0.6); c.restore(); }   // la nebbia intorno alle zampe
      mare10(c, G, t * 1.8, yo, 1, 0);
    }
  };

  var S31 = {   // LE TRE FACCE: il rosso che cola, gli occhi rossi spalancati; le bocche si aprono sulla voce, ridono, sanguinano
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, k, A = AU();
      c.fillStyle = sfuma(c, 0, 0, W, H, MV, 0.6, 0.2); c.fillRect(0, 0, W, H);
      for (k = 0; k < 18; k++) { tinta(c, MV, 0.9); c.lineWidth = L1 * (0.6 + caso(k) * 2); var x0 = caso(k * 3.3) * W; linea(c, x0, 0, x0 + (caso(k * 7) - 0.3) * u * 0.6, H * (0.3 + caso(k * 2) * 0.7) * (0.6 + 0.4 * p)); }
      var b = 0.35 + A.voce * 0.65, tr = u * 0.006 * A.colpo, zz = 1 + 0.15 * easeIO(p);
      function f(x, y, s, r, ph) { volto(c, x + (Math.random() - 0.5) * tr, y + (Math.random() - 0.5) * tr, s * zz, { L1: L1, occhi: 'rossi', bocca: Math.min(1, b + 0.15 * Math.sin(t * 5 + ph)), spalancati: true, lacrime: 1, sangue: 0.3 + p, capelli: true, rot: r + Math.sin(t * 1.3 + ph) * 0.06 }); }
      f(W * 0.9, H * 0.62, u * 0.62, 0.15, 2);
      f(W * 0.22, H * 0.58, u * 0.78, 0.4, 0);
      f(W * 0.52, H * 0.38, u * 0.72, -0.18, 1);
      // la mano con le unghie, sulla guancia di quella a sinistra
      for (k = 0; k < 4; k++) { var hx = W * (0.15 + k * 0.035), hy = H * 0.78; tinta(c, MB, 0.9); arto(c, hx, H, hx + u * 0.02, hy - k * u * 0.02, u * 0.022, u * 0.016); tinta(c, MR, 1); disco(c, hx + u * 0.02, hy - k * u * 0.02, u * 0.014); }
    }
  };

  var S33 = {   // LA PROCESSIONE: tutti in fila sul nastro, tirati da una corda legata al guscio della lumaca,
                // camminano verso la testa enorme che apre la bocca e se li mangia
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, k, A = AU();
      c.fillStyle = sfuma(c, 0, 0, 0, H, MV, 0.2, 0.45); c.fillRect(0, 0, W, H);
      piog(c, G, t, 33, 0.25);
      var y0 = H * 0.66, sl = -0.04;
      function yA(x) { return y0 + (x - W * 0.5) * sl; }
      tinta(c, MB, 0.8); c.beginPath(); c.moveTo(0, yA(0)); c.lineTo(W, yA(W)); c.lineTo(W, yA(W) + u * 0.03); c.lineTo(0, yA(0) + u * 0.03); c.fill();   // il nastro
      // la testa a destra, di profilo: la mascella scende, mastica sui colpi
      var hx = W * 0.86, hy = H * 0.5, hs = u * 0.75, ap = 0.25 + 0.35 * easeIO(p) + 0.35 * A.colpo + 0.2 * A.voce;
      controluce(c, L1, function (piu) {
        c.beginPath(); c.moveTo(W + 10, -10); c.lineTo(hx - hs * 0.02 - piu, -10); c.quadraticCurveTo(hx - hs * 0.25 - piu, hy - hs * 0.45, hx - hs * 0.18 - piu, hy - hs * 0.28);   // la fronte
        c.lineTo(hx - hs * 0.3 - piu, hy - hs * 0.12); c.lineTo(hx - hs * 0.2 - piu, hy - hs * 0.08);   // il naso
        c.lineTo(hx - hs * 0.22 - piu, hy - ap * hs * 0.05); c.lineTo(hx + hs * 0.05, hy); c.lineTo(W + 10, hy); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(W + 10, hy + ap * hs * 0.22); c.lineTo(hx + hs * 0.05, hy + ap * hs * 0.22); c.lineTo(hx - hs * 0.2 - piu, hy + ap * hs * 0.26); c.quadraticCurveTo(hx - hs * 0.24 - piu, hy + hs * 0.45 + ap * hs * 0.2, hx - hs * 0.05, hy + hs * 0.55); c.lineTo(hx, H + 10); c.lineTo(W + 10, H + 10); c.fill();   // la mascella
      });
      tinta(c, MB, 0.95); for (k = 0; k < 6; k++) { var zx = hx - hs * 0.2 + k * hs * 0.04; c.beginPath(); c.moveTo(zx, hy - ap * hs * 0.02); c.lineTo(zx + hs * 0.015, hy + hs * 0.05); c.lineTo(zx + hs * 0.03, hy - ap * hs * 0.02); c.fill(); c.beginPath(); c.moveTo(zx, hy + ap * hs * 0.24); c.lineTo(zx + hs * 0.015, hy + ap * hs * 0.18); c.lineTo(zx + hs * 0.03, hy + ap * hs * 0.24); c.fill(); }
      tinta(c, MR, 1); disco(c, hx - hs * 0.08, hy - hs * 0.3, u * 0.012);
      var bocx = hx - hs * 0.2;
      // la lumaca a sinistra, la corda
      var lx = W * 0.07, ly = yA(lx), ls = u * 0.32;
      controluce(c, L1, function (piu) { ovale(c, lx + ls * 0.25, ly - ls * 0.5, ls * 0.42 + piu, ls * 0.45 + piu); c.beginPath(); c.moveTo(lx - ls * 0.6, ly + piu); c.lineTo(lx - ls * 0.35, ly - ls * 0.35 - piu); c.lineTo(lx + ls * 0.7, ly - piu); c.fill(); c.lineWidth = ls * 0.03 + piu; var an = Math.sin(t * 2.2) * 0.1; linea(c, lx - ls * 0.45, ly - ls * 0.3, lx - ls * 0.7 + an * ls, ly - ls * 0.75); linea(c, lx - ls * 0.42, ly - ls * 0.3, lx - ls * 0.55 - an * ls, ly - ls * 0.8); });
      tinta(c, MB, 0.5); c.lineWidth = L1 * 0.5; c.beginPath(); for (k = 0; k < 50; k++) { var a = k * 0.3, r = ls * 0.38 * (1 - k / 50); c.lineTo(lx + ls * 0.25 + Math.cos(a) * r, ly - ls * 0.5 + Math.sin(a) * r); } c.stroke();
      tinta(c, MB, 0.9); c.lineWidth = L1 * 0.8; linea(c, lx + ls * 0.5, ly - ls * 0.4, bocx, hy + ap * hs * 0.1);
      // la fila: camminano verso la bocca e ci spariscono dentro
      var vel = u * 0.05, giro = bocx - lx - ls * 0.6;
      for (k = 0; k < 13; k++) {
        var fx = lx + ls * 0.7 + ((k / 13) * giro + t * vel) % giro, fy = yA(fx), fh = u * (0.17 + caso(k * 3.3) * 0.13) * (caso(k) < 0.2 ? 0.55 : 1);
        if (fx > bocx - u * 0.02) continue;
        if (k % 5 === 3) { controluce(c, L1, function (piu) { ovale(c, fx, fy - fh * 0.3, fh * 0.32 + piu, fh * 0.13 + piu); disco(c, fx + fh * 0.32, fy - fh * 0.45, fh * 0.1 + piu); for (var z = 0; z < 4; z++) arto(c, fx - fh * 0.2 + z * fh * 0.13, fy - fh * 0.25, fx - fh * 0.2 + z * fh * 0.13 + Math.sin(t * 9 + z) * fh * 0.05, fy, fh * 0.03 + piu / 2, fh * 0.02 + piu / 2); }); continue; }   // il cane
        omino(c, fx, fy, fh, { L1: L1, passo: t * 6 + k, dir: 1 });
        if (k % 4 === 1) { tinta(c, MB, 0.9); c.lineWidth = L1 * 0.7; c.beginPath(); c.arc(fx - fh * 0.2, fy - fh * 0.12, fh * 0.12, 0, 6.283); c.stroke(); c.beginPath(); c.arc(fx + fh * 0.25, fy - fh * 0.12, fh * 0.12, 0, 6.283); c.stroke(); }   // la bicicletta
      }
    }
  };

  var S34 = {   // LA DONNA DEI FILI: il viso nel buio, i capelli sono cavi che si agitano; dall'occhio rosso escono i fili rossi
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k, A = AU();
      var fx = cx - u * 0.05, fy = H * 0.5, fs = u * 0.85, cresce = 0.5 + 0.5 * easeIO(p);
      for (k = 0; k < 70; k++) {   // i cavi dietro la testa: verso destra e in basso
        var a0 = -1.2 + caso(k * 2.3) * 2.6, l = u * (0.5 + caso(k * 4.1) * 0.9) * cresce, ox = fx + Math.cos(a0) * fs * 0.25, oy = fy + Math.sin(a0) * fs * 0.3 - fs * 0.1;
        var w1 = Math.sin(t * (1.5 + caso(k)) + k) * u * 0.08 * (1 + A.bassi), w2 = Math.cos(t * 1.1 + k * 0.7) * u * 0.1;
        tinta(c, caso(k * 9) < 0.25 ? MV : caso(k * 9) < 0.6 ? MB : ML, 0.55 + 0.35 * caso(k)); c.lineWidth = L1 * (0.6 + caso(k * 5) * 1.4);
        c.beginPath(); c.moveTo(ox, oy); c.bezierCurveTo(ox + l * 0.3 + w1, oy + Math.sin(a0) * l * 0.2, ox + l * 0.6 + w2, oy + l * (0.1 + caso(k * 3) * 0.4) + w1, ox + l * 0.9, oy + l * (0.2 + caso(k * 7) * 0.6)); c.stroke();
      }
      var ex = fx + fs * 0.1, ey = fy - fs * 0.08, gl = 0.6 + 0.4 * A.bassi + 0.3 * A.colpo;
      alone(c, ex, ey, u * 0.12 * gl, MR, 0.8); tinta(c, MR, 1); disco(c, ex, ey, u * 0.02);
      for (k = 0; k < 9; k++) {   // i fili rossi dall'occhio: uno fa il ricciolo a sinistra
        var ll = u * (0.2 + caso(k * 1.7) * 0.5) * cresce, an = 3.3 + (caso(k * 3.9) - 0.5) * 1.2, ww = Math.sin(t * 2 + k) * u * 0.06;
        tinta(c, MV, 0.95); c.lineWidth = L1 * (1 + caso(k) * 1.5); c.beginPath(); c.moveTo(ex, ey);
        if (k === 0) { for (var s2 = 0; s2 < 40; s2++) { var q = s2 / 39, rr = u * 0.12 * (1 - q * 0.6); c.lineTo(ex - u * 0.25 - q * u * 0.15 + Math.cos(q * 9 + t) * rr, ey + Math.sin(q * 9 + t) * rr); } }
        else c.bezierCurveTo(ex + Math.cos(an) * ll * 0.3, ey + Math.sin(an) * ll * 0.3 + ww, ex + Math.cos(an) * ll * 0.7 - ww, ey + Math.sin(an) * ll * 0.7, ex + Math.cos(an) * ll, ey + Math.sin(an) * ll + ww);
        c.stroke();
      }
      volto(c, fx, fy, fs, { L1: L1, occhi: 'rossi', bocca: 0.15 + A.voce * 0.3, rot: -0.22 + Math.sin(t * 0.6) * 0.04, lacrime: 0.5 });
      alone(c, ex, ey, u * 0.1 * gl, MR, 0.9); tinta(c, MR, 1); disco(c, ex, ey, u * 0.016);
      for (k = 0; k < 3; k++) { tinta(c, MR, 1); c.lineWidth = L1 * 0.8; var dl = ((t * 0.3 + k * 0.33) % 1) * u * 0.25; linea(c, ex - u * 0.01 + k * u * 0.01, ey, ex - u * 0.01 + k * u * 0.01, ey + dl); }   // le lacrime rosse
    }
  };

  // l'uomo in ginocchio che prega: la testa china sulle mani giunte, la schiena curva; guarda verso +x (d = -1: verso sinistra)
  function pregatore(c, x, y, h, d, dondola, L1) {
    c.save(); c.translate(x, y); c.scale(d, 1); c.rotate(dondola);
    controluce(c, L1, function (piu) {
      var q = piu / 2;
      arto(c, -h * 0.26, -h * 0.03, h * 0.12, -h * 0.05, h * 0.045 + q, h * 0.055 + q);        // lo stinco a terra
      ovale(c, -h * 0.3, -h * 0.03, h * 0.07 + q, h * 0.03 + q);                            // il piede
      arto(c, h * 0.12, -h * 0.07, -h * 0.1, -h * 0.36, h * 0.07 + q, h * 0.085 + q);         // la coscia
      c.beginPath(); c.moveTo(-h * 0.17, -h * 0.32 + piu); c.quadraticCurveTo(-h * 0.2 - piu, -h * 0.62, -h * 0.02, -h * 0.75 - piu);   // la schiena curva
      c.quadraticCurveTo(h * 0.1, -h * 0.76 - piu, h * 0.12 + piu, -h * 0.66); c.lineTo(h * 0.04 + piu, -h * 0.4); c.lineTo(-h * 0.04, -h * 0.3 + piu); c.closePath(); c.fill();
      ovale(c, h * 0.13, -h * 0.74, h * 0.07 + q, h * 0.075 + q, 0.5);                        // la testa china
      arto(c, h * 0.04, -h * 0.66, h * 0.12, -h * 0.5, h * 0.035 + q, h * 0.03 + q);           // il braccio
      arto(c, h * 0.12, -h * 0.5, h * 0.2, -h * 0.66, h * 0.03 + q, h * 0.028 + q);            // l'avambraccio
      ovale(c, h * 0.21, -h * 0.68, h * 0.03 + q, h * 0.06 + q, -0.3);                          // le mani giunte
    });
    c.restore();
  }
  var S29 = {   // L'UOMO CHE PREGA: in ginocchio sulla roccia, sotto la colonna di luce che scende e gira; intorno le ossa
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, k, A = AU(), bx = W * 0.5, yr = H * 0.72;
      piog(c, G, t, 29, 0.3);
      montagne(c, W, H * 0.66, H * 0.2, 291, ML, 0.45, L1);
      var lu = 0.55 + 0.45 * easeIO(tratto(p, 0, 0.6)) + 0.35 * A.bassi;
      alone(c, bx, yr, u * 0.55 * lu, MB, 0.35);
      c.fillStyle = sfuma(c, bx - u * 0.05, 0, bx + u * 0.05, 0, MB, 0, 0.6 * lu); c.fillRect(bx - u * 0.05, 0, u * 0.05, yr);
      c.fillStyle = sfuma(c, bx, 0, bx + u * 0.05, 0, MB, 0.6 * lu, 0); c.fillRect(bx, 0, u * 0.05, yr);
      tinta(c, MB, 1); c.fillRect(bx - L1 * 0.8 + Math.sin(t * 17) * L1 * 0.3, 0, L1 * 1.6, yr);          // il filo di luce
      for (k = 0; k < 9; k++) {   // gli anelli di codice: girano intorno al raggio, si stringono verso l'alto
        var ry = H * (0.05 + k * 0.065), rr = u * (0.05 + k * 0.016) * (1 + 0.15 * Math.sin(t * 2 + k)), a0 = t * (1 + k * 0.25) * (k % 2 ? 1 : -1);
        tinta(c, MB, 0.5 + 0.4 * lu); c.lineWidth = L1 * 0.6; c.setLineDash([L1 * 2, L1 * 1.5]); c.beginPath(); c.ellipse(bx, ry, rr, rr * 0.18, 0, a0, a0 + 5); c.stroke(); c.setLineDash([]);
      }
      // la roccia: nera, col bordo di luce; la punta storta a sinistra
      controluce(c, L1, function (piu) {
        c.beginPath(); c.moveTo(-10, H + 10); c.lineTo(-10, H * 0.62); c.lineTo(W * 0.08, H * 0.48 - piu); c.lineTo(W * 0.15, H * 0.12 - piu); c.lineTo(W * 0.2, H * 0.45 - piu); c.lineTo(W * 0.3, H * 0.6 - piu);
        c.lineTo(W * 0.4, yr - piu); c.lineTo(W * 0.64, yr - piu); c.lineTo(W * 0.68, H * 0.82); c.lineTo(W * 0.66, H + 10); c.closePath(); c.fill();
      });
      tinta(c, MB, 0.35); c.lineWidth = L1 * 0.5; for (k = 0; k < 7; k++) linea(c, W * (0.15 - k * 0.012), H * (0.14 + k * 0.05), W * (0.08 + k * 0.03), H * (0.55 + k * 0.05));   // le venature della punta
      tinta(c, MB, 0.9); c.lineWidth = L1 * 0.7; linea(c, W * 0.4, yr, W * 0.64, yr);   // il ciglio illuminato
      pregatore(c, bx + u * 0.06, yr, u * 0.42, -1, Math.sin(t * 1.6) * 0.05 + A.colpo * 0.04, L1);
      // le ossa, ai piedi della roccia: le mascelle battono sulla voce
      var m = A.voce;
      scheletro(c, W * 0.12, H * 0.9, u * 0.2, -0.1, m, L1); scheletro(c, W * 0.28, H * 0.82, u * 0.16, 0.25, m * 0.7 + 0.2 * Math.sin(t * 7), L1);
      scheletro(c, W * 0.86, H * 0.88, u * 0.15, 3.3, m, L1); scheletro(c, W * 0.2, H * 0.98, u * 0.2, 0.05, m * 0.9, L1);
    }
  };

  // il castello appeso: nero, il bordo di luce, le finestre accese; sotto pende a punte e cola codice
  var S30 = {   // IL CASTELLO SOSPESO: le torri appese nel buio; le guglie di roccia; il viandante cammina verso la luce
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k, A = AU();
      c.fillStyle = sfuma(c, 0, 0, 0, H * 0.7, MV, 0.05, 0.35); c.fillRect(0, 0, W, H * 0.7);   // il cielo che si arrossa in basso
      var zy = easeIO(p), qy = H * (0.06 + 0.05 * zy) + Math.sin(t * 0.6) * H * 0.012, sc = u * (0.95 + 0.25 * zy);
      var tor = []; for (k = 0; k < 13; k++) tor.push({ x: (caso(k * 2.1) - 0.5) * 1.15, w: 0.025 + caso(k * 1.1) * 0.035, h: 0.15 + caso(k * 4.3) * 0.28, b: 0.36 + caso(k * 3.3) * 0.06 });
      tor.sort(function (a, b) { return b.h - a.h; });
      function sagomaCastello(piu) {
        c.beginPath(); c.moveTo(cx - sc * 0.62 - piu, qy + sc * 0.4);
        for (k = 0; k <= 40; k++) { var xx = -0.62 + k / 40 * 1.24, pl = (0.12 + 0.3 * caso(Math.floor(k / 2) * 5.7)) * (1 - Math.pow(Math.abs(xx) / 0.62, 3) * 0.6); c.lineTo(cx + xx * sc, qy + sc * (0.42 + (k % 2 ? pl : 0.02)) + piu); }   // le punte che pendono
        c.lineTo(cx + sc * 0.62 + piu, qy + sc * 0.4); c.closePath(); c.fill();
        tor.forEach(function (T) {
          var tx = cx + T.x * sc, tw = T.w * sc, top = qy + (T.b - T.h) * sc;
          c.fillRect(tx - tw - piu, top - piu, tw * 2 + piu * 2, (T.h + 0.04) * sc + piu);
          c.beginPath(); c.moveTo(tx - tw * 1.35 - piu, top); c.lineTo(tx, top - tw * 3.2 - piu); c.lineTo(tx + tw * 1.35 + piu, top); c.fill();
        });
      }
      controluce(c, L1, sagomaCastello);
      tor.forEach(function (T, i) {   // le finestre: poche accese, una rossa; la luce va e viene coi bassi
        var tx = cx + T.x * sc, tw = T.w * sc, top = qy + (T.b - T.h) * sc;
        for (var f = 0; f < 4; f++) { var on = caso(i * 7 + f * 3.1); if (on < 0.45) continue; tinta(c, on > 0.9 ? MR : MB, on > 0.9 ? 1 : 0.5 + 0.4 * A.bassi * on); c.fillRect(tx - tw * 0.25, top + T.h * sc * (0.15 + f * 0.2), tw * 0.5, T.h * sc * 0.07); }
        tinta(c, MB, 0.45); c.lineWidth = L1 * 0.4; linea(c, tx, top - tw * 3.2, tx, top - tw * 4.5);   // le antenne
      });
      for (k = 0; k < 26; k++) {   // il codice che cola dalle punte
        var gx0 = cx + (-0.6 + k / 25 * 1.2) * sc, f2 = (t * (0.25 + caso(k) * 0.5) + caso(k * 9)) % 1, gy = qy + sc * 0.5 + f2 * H * 0.5;
        tinta(c, MV, 0.9 * (1 - f2)); c.lineWidth = L1 * 0.6; linea(c, gx0, gy - u * 0.04, gx0, gy); tinta(c, MB, 0.8 * (1 - f2)); disco(c, gx0, gy, L1 * 0.55);
      }
      // il deserto: la scia di luce verso l'orizzonte, le guglie nere ai lati
      var yo = H * 0.68;
      tinta(c, MB, 0.6); c.lineWidth = L1 * 0.5; linea(c, 0, yo, W, yo);
      c.fillStyle = sfuma(c, 0, yo, 0, H, MB, 0.25, 0.05); c.beginPath(); c.moveTo(cx - u * 0.02, yo); c.lineTo(cx + u * 0.02, yo); c.lineTo(cx + u * 0.5, H); c.lineTo(cx - u * 0.7, H); c.fill();
      for (k = 0; k < 10; k++) { var ly = yo + Math.pow((k + 1) / 10, 1.8) * (H - yo); tinta(c, MB, 0.15 + 0.15 * Math.abs(Math.sin(t * 0.7 + k))); c.lineWidth = L1 * 0.4; linea(c, 0, ly, W, ly + Math.sin(t * 0.5 + k) * L1); }
      [[0.06, 0.42, 0.11], [0.17, 0.3, 0.08], [0.27, 0.55, 0.05], [0.8, 0.34, 0.1], [0.92, 0.46, 0.08], [0.71, 0.58, 0.04]].forEach(function (g) {
        controluce(c, L1, function (piu) { var gx = g[0] * W, gh = (yo - g[1] * H), gw = g[2] * W; c.beginPath(); c.moveTo(gx - gw - piu, yo + 2); c.lineTo(gx - gw * 0.2, yo - gh - piu); c.lineTo(gx + gw * 0.15 + piu, yo - gh * 0.75 - piu); c.lineTo(gx + gw * 0.9 + piu, yo + 2); c.fill(); });
      });
      // il viandante: piccolo, la sua ombra lunga, va verso il castello
      var wp = easeIO(p), wh = u * (0.16 - wp * 0.07), wx = cx - u * (0.32 - wp * 0.25), wy = H * (0.95 - wp * 0.2);
      tinta(c, MN, 1); c.beginPath(); c.moveTo(wx - wh * 0.08, wy); c.lineTo(wx - wh * 1.4, wy + wh * 0.25); c.lineTo(wx - wh * 1.35, wy + wh * 0.32); c.lineTo(wx + wh * 0.08, wy + 2); c.fill();
      omino(c, wx, wy, wh, { L1: L1, passo: t * 4, dir: 1 });
    }
  };

  var S32 = {   // LA BAMBINA COL CONIGLIO: il cielo rosso, la luna, le montagne a punta, il demone alato nella grotta;
                // dietro di lei il castello sotto l'albero di Natale, che prende fuoco
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, k, A = AU();
      c.fillStyle = sfuma(c, 0, 0, 0, H, MV, 0.6, 0.08); c.fillRect(0, 0, W, H);
      for (k = 0; k < 7; k++) { c.save(); c.translate(((caso(k) + t * 0.008) % 1.3 - 0.15) * W, H * (0.12 + caso(k * 3) * 0.35)); c.scale(1, 0.2); alone(c, 0, 0, u * 0.35, ML, 0.5); c.restore(); }
      var mx = W * 0.13, my = H * 0.15;   // la luna: il disco bianco, l'anello, un occhio che si apre
      alone(c, mx, my, u * 0.25, MB, 0.45); tinta(c, MB, 0.95); disco(c, mx, my, u * 0.075);
      tinta(c, MN, 1); c.lineWidth = L1 * 0.8; c.beginPath(); c.arc(mx, my, u * 0.062, 0, 6.283); c.stroke();
      occhio(c, mx, my, u * 0.04, { L1: L1, ap: 0.3 + 0.7 * easeIO(tratto(p, 0.2, 0.7)), gx: Math.sin(t) * 0.5, pup: A.bassi, t: t });
      controluce(c, L1, function (piu) { for (k = 0; k < 4; k++) { var px = W * (0.2 + k * 0.1); c.beginPath(); c.moveTo(px - u * 0.09 - piu, H * 0.62); c.lineTo(px + (caso(k) - 0.5) * u * 0.05, H * (0.1 + caso(k * 2) * 0.15) - piu); c.lineTo(px + u * 0.09 + piu, H * 0.62); c.fill(); } });
      // la grotta e il demone: le ali battono, gli occhi rossi
      controluce(c, L1, function (piu) { ovale(c, W * 0.14, H * 0.66, u * 0.2 + piu, u * 0.14 + piu); });
      var dx = W * 0.14, dy = H * 0.67, ds = u * 0.12, ba = Math.sin(t * 7) * 0.45;
      for (var l = -1; l <= 1; l += 2) { c.save(); c.translate(dx, dy - ds * 0.2); c.scale(l, 1); c.rotate(ba - 0.2); tinta(c, MB, 0.7); c.lineWidth = L1 * 0.6; c.beginPath(); c.moveTo(0, 0); c.lineTo(ds * 1.3, -ds * 0.9); c.lineTo(ds * 1.15, -ds * 0.3); c.lineTo(ds * 1.4, ds * 0.05); c.lineTo(ds * 0.9, -ds * 0.05); c.lineTo(ds * 1.0, ds * 0.4); c.lineTo(ds * 0.3, ds * 0.1); c.stroke(); c.restore(); }
      tinta(c, MR, 1); disco(c, dx - ds * 0.12, dy - ds * 0.3, L1); disco(c, dx + ds * 0.12, dy - ds * 0.3, L1);
      tinta(c, MB, 0.6); c.lineWidth = L1 * 0.5; c.beginPath(); c.moveTo(dx - ds * 0.2, dy - ds * 0.55); c.lineTo(dx - ds * 0.12, dy - ds * 0.75); c.moveTo(dx + ds * 0.2, dy - ds * 0.55); c.lineTo(dx + ds * 0.12, dy - ds * 0.75); c.stroke();   // le corna
      // l'albero di Natale: nero col bordo di luce, le palle che si accendono; poi prende fuoco
      var ax = W * 0.84, ay = H * 0.04, ah = H * 0.58, br = easeIO(tratto(p, 0.35, 1));
      controluce(c, L1, function (piu) { c.beginPath(); c.moveTo(ax, ay - piu); for (k = 0; k < 5; k++) { var yy = ay + ah * (k + 1) / 5, ww = u * 0.07 * (k + 1.4); c.lineTo(ax + ww + piu, yy); c.lineTo(ax + ww * 0.55, yy); } c.lineTo(ax - u * 0.07 * 6.4 * 0.55, ay + ah); for (k = 4; k >= 0; k--) { var yy2 = ay + ah * (k + 1) / 5, ww2 = u * 0.07 * (k + 1.4); c.lineTo(ax - ww2 * 0.55, yy2); c.lineTo(ax - ww2 - piu, yy2); } c.closePath(); c.fill(); });
      for (k = 0; k < 34; k++) { var q = caso(k * 3.1), yy3 = ay + ah * (0.12 + q * 0.85), xx3 = ax + (caso(k * 5.3) - 0.5) * u * 0.75 * (0.12 + q * 0.85); var acc = ((k + Math.floor(t * 4)) % 7 === 0); tinta(c, acc ? MR : MB, acc ? 1 : 0.7); c.lineWidth = L1 * 0.5; c.beginPath(); c.arc(xx3, yy3, u * 0.011, 0, 6.283); if (acc) c.fill(); else c.stroke(); }
      tinta(c, MB, 1); disco(c, ax, ay, u * 0.018); alone(c, ax, ay, u * 0.07, MB, 0.6);
      for (k = 0; k < Math.floor(16 * br); k++) fuoco(c, ax + (caso(k * 7.7) - 0.5) * u * 0.45 * (0.3 + caso(k)), ay + ah * (0.25 + caso(k * 2.2) * 0.7), u * 0.035, t, L1);
      // il castello: nero, il portone, le finestre rosse
      var kx = W * 0.68, ky = H * 0.5, kw = u * 0.55, kh = u * 0.3;
      controluce(c, L1, function (piu) {
        c.fillRect(kx - piu, ky - piu, kw + piu * 2, kh + H);
        for (k = 0; k < 4; k++) { var tx = kx + k * kw / 3 - u * 0.04; c.fillRect(tx - piu, ky - u * 0.1 - piu, u * 0.08 + piu * 2, kh); for (var m = 0; m < 3; m++) c.fillRect(tx + m * u * 0.03 - piu, ky - u * 0.135 - piu, u * 0.018 + piu * 2, u * 0.04); }
      });
      tinta(c, MB, 0.75); c.lineWidth = L1 * 0.6; c.beginPath(); c.moveTo(kx + kw * 0.42, ky + kh); c.lineTo(kx + kw * 0.42, ky + kh * 0.5); c.arc(kx + kw * 0.5, ky + kh * 0.5, kw * 0.08, 3.14, 0); c.lineTo(kx + kw * 0.58, ky + kh); c.stroke();
      for (k = 0; k < 7; k++) { tinta(c, k % 3 ? MB : MR, k % 3 ? 0.55 : 1); c.fillRect(kx + u * 0.03 + k * kw / 7, ky + kh * 0.25, u * 0.012, u * 0.035); }
      // lei: i capelli neri, il viso bianco col livido, gli occhi tristi; il coniglio bianco stretto al petto
      var gx = W * 0.47, gy = H * 0.36 + Math.sin(t * 1.4) * u * 0.004, gs = u * 0.52 * (1 + 0.06 * easeIO(p));
      volto(c, gx, gy, gs, { L1: L1, capelli: true, corpo: 'nero', bocca: 0.08, lacrime: 0.25 + 0.5 * p, rot: Math.sin(t * 0.6) * 0.04 });
      alone(c, gx + gs * 0.12, gy - gs * 0.04, gs * 0.08, MV, 0.85);   // il livido
      alone(c, gx, gy + gs * 1.0, gs * 0.45, MB, 0.25);
      coniglio(c, gx - gs * 0.05, gy + gs * 1.18, gs * 0.42, { salto: 0, L1: L1, buio: false, dir: 1 });
      tinta(c, MB, 0.85); ovale(c, gx - gs * 0.02, gy + gs * 0.78, gs * 0.11, gs * 0.045, 0.2); ovale(c, gx + gs * 0.18, gy + gs * 1.12, gs * 0.08, gs * 0.05, -0.4);   // le mani
      tinta(c, MN, 1); c.lineWidth = L1 * 0.4; for (k = 0; k < 3; k++) linea(c, gx - gs * 0.08 + k * gs * 0.05, gy + gs * 0.76, gx - gs * 0.07 + k * gs * 0.05, gy + gs * 0.81);
    }
  };

  // lei, col vestito bianco senza spalline: il corpo che dondola sui piedi, la testa abbandonata, un braccio teso nel vuoto
  function donnaBianca(c, x, y, h, o) {
    var t = o.t, L1 = o.L1, sw = o.dondola || 0, k;
    c.save(); c.translate(x, y); c.rotate(sw);
    var vita = -h * 0.5, pet = -h * 0.66, spal = -h * 0.72;
    // la gonna: larga, le pieghe, l'orlo che ondeggia; le macchie
    var g = c.createLinearGradient(0, vita, 0, 0); g.addColorStop(0, 'rgba(' + MB + ',.95)'); g.addColorStop(1, 'rgba(' + MB + ',.7)'); c.fillStyle = g;
    c.beginPath(); c.moveTo(-h * 0.07, vita);
    c.quadraticCurveTo(-h * 0.2, -h * 0.25, -h * 0.25 + Math.sin(t * 2.2) * h * 0.015, -h * 0.02);
    for (k = 0; k <= 10; k++) c.lineTo(-h * 0.25 + k * h * 0.05 + Math.sin(t * 2.2 + k) * h * 0.012, -h * 0.02 + Math.sin(k * 2.1 + t * 3) * h * 0.012);
    c.quadraticCurveTo(h * 0.2, -h * 0.25, h * 0.07, vita); c.closePath(); c.fill();
    tinta(c, MN, 0.7); c.lineWidth = Math.max(L1 * 0.4, h * 0.003);
    for (k = 0; k < 7; k++) { var fx = -h * 0.05 + k * h * 0.017; c.beginPath(); c.moveTo(fx, vita + h * 0.04); c.quadraticCurveTo(fx * 2.2, -h * 0.25, fx * 3.4 + Math.sin(t * 2 + k) * h * 0.01, -h * 0.03); c.stroke(); }   // le pieghe
    for (k = 0; k < 16; k++) { tinta(c, caso(k * 3) < 0.3 ? MV : MN, 0.85); ovale(c, (caso(k * 2.7) - 0.5) * h * 0.3 * caso(k * 4.4) * 1.6, vita + caso(k * 4.4) * h * 0.45, h * 0.008 * (1 + caso(k) * 2), h * 0.012 * (1 + caso(k * 5) * 2), caso(k) * 3); }   // lo sporco
    // il corpetto
    tinta(c, MB, 0.95); c.beginPath(); c.moveTo(-h * 0.075, vita); c.lineTo(-h * 0.085, pet); c.quadraticCurveTo(0, pet - h * 0.03, h * 0.085, pet); c.lineTo(h * 0.075, vita); c.closePath(); c.fill();
    tinta(c, MN, 0.8); c.lineWidth = Math.max(L1 * 0.4, h * 0.003); linea(c, -h * 0.07, vita, h * 0.07, vita);
    // la pelle: spalle, braccia, collo (grigio chiaro, magre, troppo lunghe)
    var pelle = 'rgba(' + MB + ',.72)';
    c.fillStyle = pelle; c.beginPath(); c.moveTo(-h * 0.085, pet); c.quadraticCurveTo(-h * 0.1, spal, -h * 0.06, spal - h * 0.01); c.lineTo(h * 0.06, spal - h * 0.01); c.quadraticCurveTo(h * 0.1, spal, h * 0.085, pet); c.closePath(); c.fill();
    var bt = Math.sin(t * 1.7) * 0.25;
    c.fillStyle = pelle;
    arto(c, -h * 0.08, spal + h * 0.01, -h * 0.25, spal - h * 0.02 + bt * h * 0.1, h * 0.022, h * 0.017);          // il braccio teso
    arto(c, -h * 0.25, spal - h * 0.02 + bt * h * 0.1, -h * 0.42, spal + h * 0.02 + bt * h * 0.2, h * 0.017, h * 0.012);
    for (k = 0; k < 4; k++) arto(c, -h * 0.42, spal + h * 0.02 + bt * h * 0.2, -h * 0.47, spal + h * 0.03 + bt * h * 0.2 + (k - 1.5) * h * 0.012, h * 0.006, h * 0.003);   // le dita lunghe
    arto(c, h * 0.08, spal + h * 0.01, h * 0.11, -h * 0.5, h * 0.021, h * 0.016);                                  // l'altro, lungo il fianco
    arto(c, h * 0.11, -h * 0.5, h * 0.12, -h * 0.36, h * 0.016, h * 0.011);
    arto(c, 0, spal, h * 0.01, spal - h * 0.06, h * 0.025, h * 0.022);                                              // il collo
    // la testa: abbandonata all'indietro, i capelli chiari che pendono
    c.save(); c.translate(h * 0.015, spal - h * 0.07); c.rotate(-0.7 + Math.sin(t * 1.3) * 0.2);
    tinta(c, MB, 0.5); c.beginPath(); c.moveTo(-h * 0.05, -h * 0.05); c.quadraticCurveTo(-h * 0.11, h * 0.08, -h * 0.09 + Math.sin(t * 2) * h * 0.01, h * 0.2); c.lineTo(h * 0.06, h * 0.1); c.quadraticCurveTo(h * 0.07, -h * 0.07, -h * 0.05, -h * 0.05); c.fill();
    tinta(c, MB, 0.88); ovale(c, 0, -h * 0.02, h * 0.04, h * 0.055);
    tinta(c, MN, 1); c.lineWidth = Math.max(L1 * 0.4, h * 0.003); linea(c, -h * 0.025, -h * 0.03, -h * 0.005, -h * 0.025); linea(c, h * 0.008, -h * 0.025, h * 0.028, -h * 0.03);   // gli occhi chiusi
    tinta(c, MV, 0.9); ovale(c, h * 0.002, h * 0.015, h * 0.012, h * 0.005);
    tinta(c, MB, 0.55); for (k = 0; k < 9; k++) { c.lineWidth = Math.max(L1 * 0.4, h * 0.004); c.beginPath(); c.moveTo(-h * 0.04 + k * h * 0.009, -h * 0.06); c.quadraticCurveTo(-h * 0.07 + k * h * 0.01, h * 0.06, -h * 0.08 + k * h * 0.013 + Math.sin(t * 2 + k) * h * 0.01, h * 0.2); c.stroke(); }
    c.restore();
    c.restore();
  }
  var S35 = {   // LA DONNA CHE BALLA: il viale di notte, i lampioni accesi, gli alberi neri; lei col vestito bianco sporco
                // dondola come un pendolo rotto; per terra le tartarughe strisciano fra i rifiuti
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, k, A = AU(), vx = W * 0.22, vy = H * 0.6;
      c.fillStyle = sfuma(c, 0, 0, 0, vy, ML, 0.25, 0.05); c.fillRect(0, 0, W, vy);
      // il palazzo a destra: solo il bordo e le finestre, qualcuna accesa
      tinta(c, MB, 0.4); c.lineWidth = L1 * 0.5; for (k = 0; k < 6; k++) { var bxp = W * (0.62 + k * 0.065); linea(c, bxp, H * 0.02, bxp, vy + H * 0.05); for (var j = 0; j < 5; j++) { var on = caso(k * 9 + j * 3) > 0.75; tinta(c, on ? MB : MB, on ? 0.75 : 0.25); c.lineWidth = L1 * 0.5; c.strokeRect(bxp + u * 0.015, H * (0.06 + j * 0.1), u * 0.03, u * 0.05); if (on) c.fillRect(bxp + u * 0.015, H * (0.06 + j * 0.1), u * 0.03, u * 0.05); } }
      // il selciato: le righe verso il fondo
      for (k = 0; k < 16; k++) { tinta(c, MB, 0.22); c.lineWidth = L1 * 0.45; linea(c, vx, vy, (k / 15) * W * 1.5 - W * 0.25, H); }
      for (k = 0; k < 7; k++) { var ly = vy + Math.pow((k + 1) / 7, 2) * (H - vy); tinta(c, MB, 0.18); linea(c, 0, ly, W, ly); }
      // il viale: gli alberi neri col bordo di luce e i lampioni che sfarfallano
      for (k = 6; k >= 0; k--) {
        var q = Math.pow(k / 6, 1.4), lxp = lerp(W * 0.04, vx, q), lh = lerp(H * 0.85, H * 0.1, q), lb = lerp(H * 0.96, vy, q);
        tinta(c, MB, 0.4); arto(c, lxp + u * 0.06 * (1 - q), lb, lxp + u * 0.05 * (1 - q), lb - lh * 0.6, u * 0.008 * (1 - q * 0.7) + L1 * 0.3, L1 * 0.3);
        alberoNero(c, lxp + u * 0.05 * (1 - q), lb - lh * 0.6, lh * 0.6, 350 + k, L1, MB, 0.35);
        tinta(c, MB, 0.7); c.lineWidth = L1 * 0.6; linea(c, lxp, lb, lxp, lb - lh * 0.55);
        var fl = caso(k) < 0.3 ? (Math.sin(t * 13 + k) > 0.3 ? 1 : 0.3) : 0.9;
        alone(c, lxp, lb - lh * 0.57, u * 0.1 * (1 - q * 0.6), MB, 0.55 * fl); tinta(c, MB, fl); disco(c, lxp, lb - lh * 0.57, u * 0.014 * (1 - q * 0.6));
      }
      // la panchina e la bicicletta: nere col bordo
      controluce(c, L1, function (piu) { c.fillRect(W * 0.7 - piu, H * 0.72 - piu, u * 0.42 + piu * 2, u * 0.03 + piu * 2); c.fillRect(W * 0.7 - piu, H * 0.78 - piu, u * 0.42 + piu * 2, u * 0.02 + piu * 2); c.fillRect(W * 0.71 - piu, H * 0.72, u * 0.015 + piu * 2, H * 0.14); c.fillRect(W * 0.7 + u * 0.39 - piu, H * 0.72, u * 0.015 + piu * 2, H * 0.14); });
      tinta(c, MB, 0.6); c.lineWidth = L1 * 0.7; [0.36, 0.45].forEach(function (bx) { c.beginPath(); c.arc(W * bx, H * 0.73, u * 0.055, 0, 6.283); c.stroke(); }); c.beginPath(); c.moveTo(W * 0.36, H * 0.73); c.lineTo(W * 0.4, H * 0.66); c.lineTo(W * 0.45, H * 0.73); c.moveTo(W * 0.4, H * 0.66); c.lineTo(W * 0.43, H * 0.64); c.stroke();
      // lei
      alone(c, W * 0.55, H * 0.5, u * 0.45, MB, 0.18);
      donnaBianca(c, W * 0.55, H * 0.98, u * 0.78, { t: t, L1: L1, dondola: Math.sin(t * 1.1) * 0.09 + A.colpo * 0.05 });
      // le tartarughe, sempre di piu', e i rifiuti
      var n = 7 + Math.floor(easeIO(p) * 12);
      for (k = 0; k < n; k++) {
        var tz = 0.25 + caso(k * 3.3) * 0.75, tx = ((caso(k * 1.9) - t * 0.01 * (0.4 + caso(k))) % 1 + 1) % 1 * W * 0.75, ty = lerp(vy + u * 0.04, H * 0.99, tz), ts = u * 0.055 * tz;
        controluce(c, L1, function (piu) { ovale(c, tx, ty, ts + piu, ts * 0.55 + piu); disco(c, tx - ts * 1.05 + Math.sin(t * 4 + k) * ts * 0.1, ty + ts * 0.05, ts * 0.22 + piu); });
        tinta(c, MB, 0.6); c.lineWidth = L1 * 0.4; c.beginPath(); c.ellipse(tx, ty - ts * 0.05, ts * 0.55, ts * 0.3, 0, 0, 6.283); c.stroke(); linea(c, tx - ts * 0.55, ty - ts * 0.05, tx + ts * 0.55, ty - ts * 0.05);   // il guscio a piastre
        tinta(c, caso(k * 8) < 0.35 ? MR : MB, 0.7); c.fillRect(tx + u * 0.12 * (caso(k) - 0.3), ty + ts * 0.6, u * 0.014, u * 0.008);
      }
    }
  };

  // la maschera da maiale col trucco da clown: bianca, le orecchie che sbattono, il grugno, i rombi neri sugli occhi,
  // il ghigno rosso dipinto che va da guancia a guancia; la bocca vera, nera, si apre sulla voce
  function maiale(c, x, y, s, o) {
    var L1 = o.L1, t = o.t, k, ap = o.bocca || 0;
    c.save(); c.translate(x, y); c.rotate(o.rot || 0);
    var lw = Math.max(L1 * 0.5, s * 0.006);
    for (var l = -1; l <= 1; l += 2) {   // le orecchie: grandi, flosce, sbattono sui colpi
      var fl = 0.35 + Math.sin(t * 4 + l) * 0.08 + (o.scatto || 0) * 0.35;
      c.save(); c.translate(l * s * 0.3, -s * 0.36); c.scale(l, 1); c.rotate(-fl);
      tinta(c, MB, 0.88); c.beginPath(); c.moveTo(-s * 0.06, s * 0.06); c.quadraticCurveTo(s * 0.05, -s * 0.38, s * 0.36, -s * 0.12); c.quadraticCurveTo(s * 0.22, s * 0.02, s * 0.12, s * 0.12); c.closePath(); c.fill();
      tinta(c, MV, 0.65); c.beginPath(); c.moveTo(-s * 0.01, s * 0.04); c.quadraticCurveTo(s * 0.07, -s * 0.26, s * 0.28, -s * 0.1); c.quadraticCurveTo(s * 0.17, s * 0.0, s * 0.09, s * 0.08); c.closePath(); c.fill();
      tinta(c, MN, 0.9); c.lineWidth = lw; c.beginPath(); c.moveTo(-s * 0.06, s * 0.06); c.quadraticCurveTo(s * 0.05, -s * 0.38, s * 0.36, -s * 0.12); c.stroke();
      c.restore();
    }
    function testa() { c.beginPath(); c.moveTo(0, -s * 0.5); c.bezierCurveTo(s * 0.3, -s * 0.52, s * 0.47, -s * 0.24, s * 0.45, s * 0.08); c.bezierCurveTo(s * 0.44, s * 0.36, s * 0.22, s * 0.52, 0, s * 0.53); c.bezierCurveTo(-s * 0.22, s * 0.52, -s * 0.44, s * 0.36, -s * 0.45, s * 0.08); c.bezierCurveTo(-s * 0.47, -s * 0.24, -s * 0.3, -s * 0.52, 0, -s * 0.5); c.closePath(); }
    tinta(c, MB, 0.93); testa(); c.fill();
    buca(c, function () { c.save(); testa(); c.clip(); var g = c.createRadialGradient(-s * 0.08, -s * 0.12, s * 0.1, 0, 0, s * 0.6); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = g; c.fillRect(-s, -s, s * 2, s * 2); c.restore(); });   // il volume
    tinta(c, MN, 0.75); c.lineWidth = lw; for (k = 0; k < 4; k++) { c.beginPath(); c.arc(0, -s * 0.05, s * (0.32 + k * 0.035), 3.75 + k * 0.05, 5.67 - k * 0.05); c.stroke(); }   // le rughe della fronte
    // il trucco: i rombi neri sopra e sotto gli occhi, colano
    for (l = -1; l <= 1; l += 2) {
      var ox = l * s * 0.17, oy = -s * 0.15;
      tinta(c, MN, 1); c.beginPath(); c.moveTo(ox, oy - s * 0.2); c.lineTo(ox + s * 0.07, oy); c.lineTo(ox, oy + s * 0.18); c.lineTo(ox - s * 0.07, oy); c.closePath(); c.fill();
      c.lineWidth = Math.max(L1 * 0.6, s * 0.012); c.beginPath(); c.moveTo(ox, oy + s * 0.18); c.quadraticCurveTo(ox + l * s * 0.01, oy + s * 0.27, ox - l * s * 0.005, oy + s * 0.3 + (o.cola || 0) * s * 0.1); c.stroke();
      tinta(c, MB, 1); c.beginPath(); c.moveTo(ox - s * 0.045, oy); c.quadraticCurveTo(ox, oy - s * 0.035, ox + s * 0.045, oy); c.quadraticCurveTo(ox, oy + s * 0.03, ox - s * 0.045, oy); c.fill();   // l'occhio vero, umano
      tinta(c, MR, 1); disco(c, ox + (o.gx || 0) * s * 0.012, oy, s * 0.016); tinta(c, MN, 1); disco(c, ox + (o.gx || 0) * s * 0.012, oy, s * 0.008);
      tinta(c, MV, 1); c.lineWidth = Math.max(L1 * 0.8, s * 0.018); c.beginPath(); c.arc(ox, oy - s * 0.13, s * 0.08, 3.6, 5.8); c.stroke();   // le sopracciglia rosse, alzate
    }
    // il grugno: sporge, lucido, le narici nere
    tinta(c, MB, 1); ovale(c, 0, s * 0.13, s * 0.16, s * 0.11);
    buca(c, function () { c.fillStyle = 'rgba(0,0,0,.35)'; ovale(c, s * 0.03, s * 0.18, s * 0.15, s * 0.07); });
    tinta(c, MN, 1); c.lineWidth = lw * 1.5; c.beginPath(); c.ellipse(0, s * 0.13, s * 0.16, s * 0.11, 0, 0, 6.283); c.stroke();
    ovale(c, -s * 0.055, s * 0.135, s * 0.028, s * 0.05, 0.2); ovale(c, s * 0.055, s * 0.135, s * 0.028, s * 0.05, -0.2);
    tinta(c, MV, 0.6); ovale(c, 0, s * 0.06, s * 0.08, s * 0.02);
    // il ghigno dipinto, da guancia a guancia; in mezzo la bocca vera
    tinta(c, MR, 1); c.beginPath(); c.moveTo(-s * 0.38, s * 0.04); c.quadraticCurveTo(-s * 0.2, s * 0.44, 0, s * 0.4); c.quadraticCurveTo(s * 0.2, s * 0.44, s * 0.38, s * 0.04);
    c.quadraticCurveTo(s * 0.22, s * 0.32, 0, s * 0.3); c.quadraticCurveTo(-s * 0.22, s * 0.32, -s * 0.38, s * 0.04); c.fill();
    tinta(c, MN, 1); c.beginPath(); c.moveTo(-s * 0.13, s * 0.33); c.quadraticCurveTo(0, s * (0.35 + ap * 0.14), s * 0.13, s * 0.33); c.quadraticCurveTo(0, s * 0.31, -s * 0.13, s * 0.33); c.fill();
    if (ap > 0.15) { tinta(c, MB, 0.85); for (k = 0; k < 5; k++) c.fillRect(-s * 0.09 + k * s * 0.038, s * 0.325, s * 0.02, s * 0.025 * ap); }
    // lo sporco sulla maschera
    for (k = 0; k < 22; k++) { tinta(c, caso(k * 3.7) < 0.3 ? MV : MN, 0.6); ovale(c, (caso(k * 1.3) - 0.5) * s * 0.75, (caso(k * 2.9) - 0.45) * s * 0.85, s * 0.008 * (1 + caso(k) * 2), s * 0.006 * (1 + caso(k * 4) * 2), caso(k) * 3); }
    tinta(c, MN, 0.9); c.lineWidth = lw * 1.4; testa(); c.stroke();
    c.restore();
  }
  var S36 = {   // LA MASCHERA DA MAIALE: in mezzo all'autostrada vuota, il cielo grigio; le corsie scappano verso il fondo,
                // i fari arrivano da dietro. Lui stringe la borsa con le mani sporche; la testa annuisce sul battere
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = W * 0.5, k, A = AU(), vx = W * 0.5, vy = H * 0.5;
      c.fillStyle = sfuma(c, 0, 0, 0, vy, ML, 0.45, 0.12); c.fillRect(0, 0, W, vy);
      for (k = 0; k < 6; k++) { c.save(); c.translate(((caso(k) + t * 0.006) % 1.3 - 0.15) * W, H * (0.05 + caso(k * 3) * 0.3)); c.scale(1, 0.2); alone(c, 0, 0, u * 0.4, ML, 0.45); c.restore(); }
      // i muri di cemento ai lati, il guard-rail
      tinta(c, MB, 0.3); c.lineWidth = L1 * 0.5; for (k = 0; k < 5; k++) { linea(c, 0, H * (0.25 + k * 0.05), vx, vy); linea(c, W, H * (0.28 + k * 0.05), vx, vy); }
      // la strada: le corsie, le strisce che vengono avanti a tempo
      for (k = -3; k <= 3; k++) { tinta(c, MB, k === 0 ? 0.25 : 0.5); c.lineWidth = L1 * 0.6; linea(c, vx, vy, vx + k * W * 0.32, H); }
      for (k = 0; k < 9; k++) { var f = ((k / 9 + t * (0.35 + 0.3 * A.bassi)) % 1), z = f * f; var yy = lerp(vy, H * 1.1, z); tinta(c, MB, 0.95 * z); c.lineWidth = L1 * (0.5 + z * 4); [-1, 1].forEach(function (j) { linea(c, vx + j * (yy - vy) * 0.32, yy, vx + j * (yy - vy + H * 0.05 * z) * 0.32, yy + H * 0.05 * z); }); }
      // il portale coi cartelli: nero col bordo
      controluce(c, L1, function (piu) { c.fillRect(W * 0.05 - piu, H * 0.06 - piu, W * 0.9 + piu * 2, L1 * 2 + piu * 2); c.fillRect(W * 0.06 - piu, H * 0.06, L1 * 2 + piu * 2, H * 0.36); c.fillRect(W * 0.94 - piu, H * 0.06, L1 * 2 + piu * 2, H * 0.36); [0.1, 0.22, 0.7, 0.82].forEach(function (sx) { c.fillRect(W * sx - piu, H * 0.07 - piu, u * 0.16 + piu * 2, u * 0.08 + piu * 2); }); });
      [0.1, 0.22, 0.7, 0.82].forEach(function (sx, i) { tinta(c, MB, 0.75); c.lineWidth = L1 * 0.5; linea(c, W * sx + u * 0.015, H * 0.07 + u * 0.025, W * sx + u * (0.06 + caso(i) * 0.08), H * 0.07 + u * 0.025); linea(c, W * sx + u * 0.015, H * 0.07 + u * 0.05, W * sx + u * 0.07, H * 0.07 + u * 0.05); if (i === 2) { c.beginPath(); c.moveTo(W * sx + u * 0.12, H * 0.07 + u * 0.06); c.lineTo(W * sx + u * 0.12, H * 0.07 + u * 0.02); c.lineTo(W * sx + u * 0.105, H * 0.07 + u * 0.035); c.stroke(); } });
      for (k = 0; k < 3; k++) { var cf = (t * 0.12 + k / 3) % 1, cz = cf * cf * cf, cxp = vx + (k - 1) * u * 0.3 * cz, cyp = lerp(vy, H * 0.95, cz); alone(c, cxp - u * 0.05 * cz, cyp, u * 0.15 * cz + L1, MB, 0.75); alone(c, cxp + u * 0.05 * cz, cyp, u * 0.15 * cz + L1, MB, 0.75); }   // i fari
      tinta(c, MR, 1); disco(c, vx - u * 0.02, vy + L1, L1 * 0.7); disco(c, vx + u * 0.015, vy + L1, L1 * 0.7);   // i fanali lontani
      // lui: il giaccone nero di velluto, le spalle larghe
      var nod = A.colpo * 0.06 + Math.sin(t * 2.2) * 0.025, s = u * (0.62 + 0.08 * easeIO(p)), hx = cx + Math.sin(t * 0.7) * u * 0.01, hy = H * 0.34 + nod * u * 0.25;
      controluce(c, L1, function (piu) { arto(c, hx, hy + s * 0.3, hx, hy + s * 0.62, s * 0.2 + piu, s * 0.26 + piu); });   // il collo
      controluce(c, L1, function (piu) {
        c.beginPath(); c.moveTo(hx - s * 0.95 - piu, H + 10); c.bezierCurveTo(hx - s * 0.92 - piu, hy + s * 0.8, hx - s * 0.6, hy + s * 0.58 - piu, hx - s * 0.2, hy + s * 0.55 - piu);
        c.lineTo(hx + s * 0.2, hy + s * 0.55 - piu); c.bezierCurveTo(hx + s * 0.6, hy + s * 0.58 - piu, hx + s * 0.92 + piu, hy + s * 0.75, hx + s * 0.95 + piu, H + 10); c.closePath(); c.fill();
      });
      tinta(c, MB, 0.16); c.lineWidth = L1 * 0.5; for (k = 0; k < 28; k++) { var vxl = hx - s * 0.85 + k * s * 0.062; linea(c, vxl, hy + s * 0.62 + Math.abs(vxl - hx) * 0.12, vxl + s * 0.02, H); }   // le coste del velluto
      tinta(c, MB, 0.55); c.lineWidth = L1 * 0.7; c.beginPath(); c.moveTo(hx - s * 0.2, hy + s * 0.48); c.lineTo(hx - s * 0.05, hy + s * 0.85); c.lineTo(hx - s * 0.3, hy + s * 0.75); c.moveTo(hx + s * 0.2, hy + s * 0.48); c.lineTo(hx + s * 0.05, hy + s * 0.85); c.lineTo(hx + s * 0.3, hy + s * 0.75); c.stroke();   // il bavero
      for (k = 0; k < 3; k++) { tinta(c, MB, 0.6); c.beginPath(); c.arc(hx + s * 0.02, hy + s * (0.95 + k * 0.17), s * 0.016, 0, 6.283); c.stroke(); }   // i bottoni
      maiale(c, hx, hy, s * 0.82, { L1: L1, t: t, rot: Math.sin(t * 1.5) * 0.05 + nod, bocca: A.voce, scatto: A.colpo, gx: Math.sin(t * 0.9), cola: p });
      // la borsa e le mani sporche che la stringono
      var by = H * 0.83;
      controluce(c, L1, function (piu) { c.beginPath(); c.moveTo(hx - s * 0.42 - piu, H + 10); c.lineTo(hx - s * 0.36 - piu, by - piu); c.quadraticCurveTo(hx, by - s * 0.05 - piu, hx + s * 0.36 + piu, by - piu); c.lineTo(hx + s * 0.42 + piu, H + 10); c.fill(); });
      tinta(c, MB, 0.7); c.lineWidth = L1; c.beginPath(); c.arc(hx, by, s * 0.16, 3.3, 6.1); c.stroke(); c.beginPath(); c.arc(hx, by, s * 0.12, 3.4, 6.0); c.stroke();
      tinta(c, MB, 0.45); c.lineWidth = L1 * 0.5; c.setLineDash([L1 * 1.5, L1]); c.beginPath(); c.moveTo(hx - s * 0.36, by + s * 0.05); c.quadraticCurveTo(hx, by, hx + s * 0.36, by + s * 0.05); c.stroke(); c.setLineDash([]);   // la cucitura
      for (var l = -1; l <= 1; l += 2) {
        var mxh = hx + l * s * 0.08, myh = by - s * 0.13;
        tinta(c, MB, 0.85); ovale(c, mxh, myh, s * 0.075, s * 0.05, l * 0.3);
        tinta(c, MN, 1); c.lineWidth = L1 * 0.45; for (k = 0; k < 3; k++) linea(c, mxh - s * 0.04 + k * s * 0.028, myh - s * 0.03, mxh - s * 0.035 + k * s * 0.028, myh + s * 0.03);
        for (k = 0; k < 5; k++) { tinta(c, MN, 0.8); disco(c, mxh + (caso(k * 3 + l) - 0.5) * s * 0.11, myh + (caso(k * 7 + l) - 0.5) * s * 0.07, L1 * 0.5); }
      }
    }
  };

  var S37 = {   // I DUE CONIGLI: bianchi nel buio; uno sta fermo, l'altro gli si appoggia e lo mordicchia; poi gli occhi si accendono rossi
    disegna: function (c, G, p, t) {
      var W = G.W, H = G.H, u = G.u, L1 = G.L1, cx = G.cx, k, A = AU();
      piog(c, G, t, 37, 0.2);
      var rosso = easeIO(tratto(p, 0.45, 0.8));
      alone(c, cx - u * 0.25, H * 0.75, u * 0.5, MB, 0.2); alone(c, cx + u * 0.2, H * 0.75, u * 0.5, MB, 0.2);
      coniglio(c, cx - u * 0.35, H * 0.95, u * 0.55, { salto: 0, L1: L1, buio: false, dir: 1, rot: Math.sin(t * 6) * 0.02 * (1 + A.colpo * 3) });
      coniglio(c, cx + u * 0.3, H * 0.97, u * 0.62, { salto: 0, L1: L1, buio: false, dir: -1, rot: -0.15 + Math.sin(t * 9) * 0.03 + A.colpo * 0.05 });
      if (rosso > 0.02) {
        tinta(c, MR, rosso); disco(c, cx - u * 0.12, H * 0.7, u * 0.015); disco(c, cx + u * 0.08, H * 0.68, u * 0.015);
        for (k = 0; k < 5; k++) { tinta(c, MR, rosso); c.lineWidth = L1; var dl = ((t * 0.25 + k * 0.2) % 1) * u * 0.3 * rosso; linea(c, cx - u * 0.05 + k * u * 0.02, H * 0.74, cx - u * 0.05 + k * u * 0.02, H * 0.74 + dl); }
      }
    }
  };
  [S27, S29, S30, S31, S32, S33, S34, S35, S36, S37].forEach(function (S) { S.codice = true; });

  var PER = { '05': SCENE[0], '06': SCENE[1], '07': SCENE[2], '08': SCENE[3], '09': SCENE[4], '10': S10, '11': S11, '12': S12, '13': S13, '14': S14, '15': S15, '16': S16, '17': S17, '18': S18, '19': S19, '20': S20, '21': S21, '22': S22, '23': S23, '24': S24, '25': S25, '26': S26, '27': S27, '29': S29, '30': S30, '31': S31, '32': S32, '33': S33, '34': S34, '35': S35, '36': S36, '37': S37, occhio: T_OCCHIO, bocca: T_BOCCA, tela: T_TELA, porta: T_PORTA };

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
    /* o.fisso (il sito classico): la scena sta ferma dietro la pagina, come un fondale; le sezioni
       ci scorrono sopra e la scoprono. Si disegna solo quella piu' in vista, e la storia va avanti
       morbida: segue lo scorrimento con un poco di inerzia, invece che a scatti.
       o.passo: ogni quanti millisecondi si ridisegna (33 = trenta volte al secondo) */
    var fisso = !!o.fisso, PASSO = o.passo || 33, liscio = [], oraPrima = 0;
    /* o.continuo (con o.fisso): la scena non c'e' solo negli intermezzi, sta dietro a tutta la pagina.
       Fra un intermezzo e l'altro resta quella piu' vicina, a pezzi e lenta (o.passoFermo); quando si
       passa alla scena dopo, si scompone e si ricompone */
    var continuo = !!o.continuo, PASSO_FERMO = o.passoFermo || PASSO * 3, passoOra = PASSO, ultima = null;
    /* o.luce === false: niente bagliore sfocato (sul telefono pesa); o.dprMax: la risoluzione massima;
       o.fs: i caratteri (piu' grandi = meno caratteri = piu' leggero) */
    var frangia = o.luce !== false, conLuce = o.luce !== false, DPR_MAX = o.dprMax || 1.5, FS = o.fs || 0, quieto = false;
    /* con o.fisso le misure delle sezioni si prendono una volta (e quando la pagina cambia), non a ogni
       fotogramma: chiedere al browser dove sta una sezione lo costringe a rifare i conti di tutta la pagina */
    var geo = null, sy = window.scrollY, mossoAlle = 0;
    /* o.passoQuieto: quando non si scorre, la scena respira piu' lenta (meno fotogrammi, stesso movimento) */
    var PASSO_QUIETO = o.passoQuieto || PASSO;
    /* o.levigato: la risoluzione del disegno morbido sotto i caratteri (0.5 = meta') */
    var LEV = o.levigato || 0.5;
    /* la posizione si legge quando si scorre (allora il browser ha i conti fatti), non dentro il disegno */
    if (fisso) addEventListener('scroll', function () { sy = window.scrollY; mossoAlle = performance.now(); }, { passive: true });
    function rimisura() { geo = sezioni.map(function (el) { var r = el.getBoundingClientRect(); return { t: r.top + sy, h: r.height }; }); quieto = false; }
    function rett(k) {
      if (!fisso) return sezioni[k].getBoundingClientRect();
      if (!geo) rimisura();
      var t = geo[k].t - sy; return { top: t, bottom: t + geo[k].h, height: geo[k].h };
    }
    if (fisso) {
      if ('ResizeObserver' in window) new ResizeObserver(function () { geo = null; }).observe(document.body);
      addEventListener('resize', function () { geo = null; });
      setInterval(function () { geo = null; }, 4000);
    }
    var guasto = typeof o.guasto === 'function' ? o.guasto : function () { return 0; };
    if (!L || !sezioni.length) return null;
    if (!document.getElementById('lm-storia-css')) {
      var st = document.createElement('style'); st.id = 'lm-storia-css'; st.textContent = CSS; document.head.appendChild(st);
    }
    var cv = document.createElement('canvas'); cv.className = 'storia'; cv.setAttribute('aria-hidden', 'true');
    L.insertBefore(cv, L.querySelector('.pagina'));
    var X = cv.getContext('2d');
    var cv2 = document.createElement('canvas'); cv2.className = 'storia-luce'; cv2.setAttribute('aria-hidden', 'true');
    L.insertBefore(cv2, L.querySelector('.pagina')); cv.style.visibility = cv2.style.visibility = 'hidden';   // finche' non c'e' una scena da mostrare
    var Y = cv2.getContext('2d');
    if (!conLuce) cv2.style.display = 'none';
    var pmx = 0, pmy = 0, scossaFino = 0, sopra = false;
    function punta(e) { pmx = e.clientX / innerWidth * 2 - 1; pmy = e.clientY / innerHeight * 2 - 1; }
    addEventListener('pointermove', punta, { passive: true });
    var M = document.createElement('canvas'), MC = M.getContext('2d', { willReadFrequently: true });
    var U = document.createElement('canvas'), UC = U.getContext('2d');   // il disegno levigato
    var G = null, W = 0, H = 0, dpr = 1, vivo = true, prima = 0, pulito = true, inVista = false, secchi = [], caselle = null;
    /* LA SCOMPOSIZIONE (solo con o.fisso): quando la scena arriva e' a pezzi, tessere di codice sparse
       che volano al loro posto e la ricompongono, dall'alto in basso; quando se ne va si scompone di nuovo.
       scompo: 0 tutta a pezzi, 1 intera */
    var scompo = 0, B = document.createElement('canvas'), BC = B.getContext('2d'), TS = null;
    function preparaTessere() {
      /* le tessere sono strisce di codice: larghe, basse due righe di caratteri. Arrivano di lato, come un
         nastro che riprende il segnale, e si rimettono in fila */
      var alto = Math.max(4, Math.round(G.ch * (W < 700 ? 3 : 2) * dpr)), pezzi = W < 700 ? 4 : 7;
      var nx = pezzi, ny = Math.ceil(cv.height / alto), n = nx * ny, largo = Math.ceil(cv.width / nx);
      TS = { alto: alto, largo: largo, nx: nx, ny: ny, s: new Float32Array(n), dx: new Float32Array(n), dy: new Float32Array(n), w: cv.width, h: cv.height };
      for (var i = 0; i < n; i++) {
        var riga = Math.floor(i / nx), lato = caso(riga * 3.1 + (i % nx) * 0.7) < 0.5 ? -1 : 1;
        TS.s[i] = 0.55 * caso(i * 0.913 + 7.7) + 0.45 * riga / ny;   // chi si ricompone prima: un po' a caso, un po' dall'alto
        TS.dx[i] = lato * (0.35 + 0.65 * caso(i * 2.71 + 1.3)) * 1.25;
        TS.dy[i] = (caso(i * 5.3 + 0.2) - 0.35) * 0.22;
      }
    }
    function tessere(k) {
      if (!TS || TS.w !== cv.width || TS.h !== cv.height) preparaTessere();
      if (B.width !== cv.width || B.height !== cv.height) { B.width = cv.width; B.height = cv.height; }
      BC.setTransform(1, 0, 0, 1, 0, 0); BC.clearRect(0, 0, B.width, B.height); BC.drawImage(cv, 0, 0);
      X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, cv.width, cv.height);
      var lw = TS.largo, lh = TS.alto, nx = TS.nx, n = TS.s.length, spanX = cv.width, spanY = cv.height;
      for (var i = 0; i < n; i++) {
        var q = cl((k - TS.s[i] * 0.6) / 0.4);
        if (q <= 0.01) continue;
        var e = 1 - q; e = e * e * (3 - 2 * e);   // arrivano veloci e si posano piano
        var sx = (i % nx) * lw, sy = Math.floor(i / nx) * lh, ox = TS.dx[i] * e * spanX, oy = TS.dy[i] * e * spanY;
        X.globalAlpha = Math.min(1, q * 1.3);
        X.drawImage(B, sx, sy, lw, lh, sx + ox, sy + oy, lw, lh);
        if (frangia && e > 0.12) {   // in viaggio lasciano la frangia rossa, come il nastro di liminal
          X.globalAlpha = 0.22 * e * q; X.globalCompositeOperation = 'lighter';
          X.drawImage(B, sx, sy, lw, lh, sx + ox - ox * 0.08 - 3, sy + oy, lw, lh);
          X.globalCompositeOperation = 'source-over';
        }
      }
      X.globalAlpha = 1;
      X.setTransform(dpr, 0, 0, dpr, 0, 0);
    }

    function misura() {
      var w = fisso ? innerWidth : (L.clientWidth || innerWidth), h = fisso ? innerHeight : (L.clientHeight || innerHeight);
      if (G && w === W && h === H) return;
      /* sul telefono la barra del browser va e viene: l'altezza cambia di poco, la tela si stira e basta */
      if (G && fisso && w === W && Math.abs(h - H) < 160) return;
      W = w; H = h;
      dpr = (window.Peso ? Peso.densita(W, H, DPR_MAX, .9) : Math.min(window.devicePixelRatio || 1, DPR_MAX));
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cv2.width = Math.round(W / 12); cv2.height = Math.round(H / 12);
      var fs = FS ? FS : W < 600 ? 5 : W < 1100 ? 6 : W < 1700 ? 6 : W < 2400 ? 7 : 8; if (!FS && W >= 900 && window.Peso && Peso.leggero) fs++;   // caratteri piccolissimi: l'immagine e' fatta di codice   // caratteri piccoli: piu' dettaglio
      X.setTransform(1, 0, 0, 1, 0, 0); X.font = fs + 'px ' + FONT;
      var cw = X.measureText('0').width || fs * 0.55, ch = Math.round(fs * 1.15);
      G = { W: W, H: H, fs: fs, cw: cw, ch: ch, L1: (cw + ch) / 2, u: Math.min(W, H), cx: W > 900 ? W * 0.58 : W * 0.5, calmo: calmo, mx: 0, my: 0, giri: 0 };
      G.cols = Math.ceil(W / cw); G.rows = Math.ceil(H / ch);
      M.width = G.cols; M.height = G.rows;
      prepara(G);
      secchi = SECCHI.map(function () { return new Uint16Array(G.cols).fill(32); });
      caselle = new Float32Array(G.cols * G.rows);
      for (var i = 0; i < caselle.length; i++) caselle[i] = caso(i * 0.731 + 3.1);
      vento = null;
    }

    /* ---------------- LA MORFOSI ----------------
       Due griglie di caratteri, quella che se ne va (A) e quella che arriva (B). Ogni casella ha una direzione sua: un vento a
       gorghi, uguale per i vicini, piu' un po' di caso. Finche' k sale verso la meta' i pezzi di A partono col vento; dalla meta'
       in poi arrivano quelli di B, e si posano. In mezzo lo schermo e' pieno di codice, mai vuoto. k: 0 tutto A, 1 tutto B */
    var vento = null, misto = null, KC = null, KX = null, KI = null;
    function creaVento() {
      var n = G.cols * G.rows, i = 0, r, q; vento = { x: new Float32Array(n), y: new Float32Array(n), q: new Float32Array(n) }; misto = new Uint8ClampedArray(n * 4);
      for (r = 0; r < G.rows; r++) for (q = 0; q < G.cols; q++, i++) {
        var u = q / G.cols * 6.3 * (G.W / G.H), v = r / G.rows * 6.3, a = 2.2 * Math.sin(u * 0.9 + 1.3 * Math.sin(v * 0.7)) + 1.9 * Math.sin(v * 1.1 + u * 0.4 + 2), f = 0.35 + 0.65 * Math.abs(Math.sin(u * 0.6 + v * 0.8 + 1)), h = caselle[i], h2 = (h * 57.3) % 1;
        vento.x[i] = (Math.cos(a) * f * 0.20 + (h - 0.5) * 0.10) * G.cols; vento.y[i] = (Math.sin(a) * f * 0.24 + (h2 - 0.5) * 0.12) * G.rows;
        vento.q[i] = 0.30 + 0.24 * (0.5 + 0.5 * Math.sin(u * 1.3 - v * 0.9)) + 0.16 * h;   // quando passa da A a B
      }
    }
    function morfosi(A, B, k) {
      if (!vento) creaVento(); var cols = G.cols, rows = G.rows, i = 0, r, q, eA = Math.min(1, k / 0.62), eB = Math.min(1, (1 - k) / 0.62); eA = eA * eA * (3 - 2 * eA); eB = eB * eB * (3 - 2 * eB);
      for (r = 0; r < rows; r++) for (q = 0; q < cols; q++, i++) {
        var daB = k > vento.q[i], e = daB ? eB : eA, x = Math.round(q - vento.x[i] * e * (daB ? -1 : 1)), y = Math.round(r - vento.y[i] * e * (daB ? -1 : 1)), D = daB ? B : A, j = i * 4;
        // chi esce da un bordo rientra dall'altro: niente zone vuote
        x = x < 0 ? -x : x >= cols ? 2 * cols - 2 - x : x; y = y < 0 ? -y : y >= rows ? 2 * rows - 2 - y : y; if (x < 0 || y < 0 || x >= cols || y >= rows) { misto[j + 3] = 0; continue; }
        var s = (y * cols + x) * 4; misto[j] = D[s]; misto[j + 1] = D[s + 1]; misto[j + 2] = D[s + 2]; misto[j + 3] = D[s + 3];
      }
      return misto;
    }
    /* il corridoio (o un'immagine qualsiasi) nei colori della maschera: rosso il rosso, bianco il resto. La foto arriva capovolta */
    var Mc = null;
    function daFoto(P, forza) {
      var cols = G.cols, rows = G.rows, n = cols * rows * 4; if (!Mc || Mc.length !== n) Mc = new Uint8ClampedArray(n);
      if (!KC) { KC = document.createElement('canvas'); KX = KC.getContext('2d'); } if (KC.width !== cols || KC.height !== rows) { KC.width = cols; KC.height = rows; KI = KX.createImageData(cols, rows); }
      for (var r = 0; r < rows; r++) for (var q = 0; q < cols; q++) {
        var a = ((rows - 1 - r) * cols + q) * 4, b = (r * cols + q) * 4, R = P[a], V = P[a + 1], Z = P[a + 2], l = Math.max(R, V, Z) / 255, ro = R > V * 1.75 && R > 24;
        Mc[b] = ro ? 0 : 255; Mc[b + 1] = 255; Mc[b + 2] = ro ? 0 : 255; Mc[b + 3] = Math.min(255, Math.pow(l, 0.62) * 300 * forza);
        KI.data[b] = R; KI.data[b + 1] = V; KI.data[b + 2] = Z; KI.data[b + 3] = 255;
      }
      KX.putImageData(KI, 0, 0); return Mc;
    }
    function maschera(v, t) {
      var cw = G.cw, ch = G.ch;
      MC.setTransform(1, 0, 0, 1, 0, 0); MC.globalAlpha = 1; MC.globalCompositeOperation = 'source-over'; MC.clearRect(0, 0, G.cols, G.rows);
      G.oy = v.oy; MC.setTransform(1 / cw, 0, 0, 1 / ch, 0, v.oy / ch); MC.save(); MC.beginPath(); MC.rect(0, 0, W, H); MC.clip(); v.s.disegna(MC, G, v.p, t); MC.restore();
      return MC.getImageData(0, 0, G.cols, G.rows).data;
    }

    function disegna(ora) {
      if (L.classList.contains('lm-fuori') && !L.classList.contains('lm-fuori-storia')) return;
      misura();
      var t = calmo ? 0 : ora / 1000, vis = [], k;
      var dt = oraPrima ? Math.min(0.1, (ora - oraPrima) / 1000) : 0; oraPrima = ora;
      for (k = 0; k < sezioni.length; k++) {
        var r = rett(k);
        if (r.bottom <= 0 || r.top >= H) { liscio[k] = null; continue; }
        var oy = r.top > 0 ? r.top : (r.bottom < H ? r.bottom - H : 0), pp = cl(-r.top / Math.max(1, r.height - H));
        if (fisso) {
          oy = 0;
          if (liscio[k] == null || calmo) liscio[k] = pp;
          else liscio[k] += (pp - liscio[k]) * Math.min(1, dt * 7);
          pp = liscio[k];
        }
        vis.push({ s: PER[sezioni[k].dataset.n] || SCENE[0], oy: oy, p: pp, quanto: Math.min(H, r.bottom) - Math.max(0, r.top), el: sezioni[k], cima: r.top });
      }
      if (continuo && !vis.length) {   // nessun intermezzo in vista: resta quello piu' vicino, fermo al suo capo
        var vicino = -1, dist = H * 2.4;
        for (k = 0; k < sezioni.length; k++) {
          var r2 = rett(k), d2 = r2.top >= H ? r2.top - H : -r2.bottom;
          if (d2 < dist) { dist = d2; vicino = k; }
        }
        if (vicino >= 0) {
          var r3 = rett(vicino), p3 = r3.top >= H ? 0 : 1;
          if (liscio[vicino] == null || calmo) liscio[vicino] = p3; else liscio[vicino] += (p3 - liscio[vicino]) * Math.min(1, dt * 7);
          vis.push({ s: PER[sezioni[vicino].dataset.n] || SCENE[0], oy: 0, p: liscio[vicino], quanto: 0, el: sezioni[vicino] });
        }
      }
      if (fisso && vis.length > 1) { vis.sort(function (a, b) { return b.quanto - a.quanto; }); vis.length = 1; }
      /* il cambio: il corridoio che diventa il primo disegno, o un disegno che diventa quello dopo */
      var esce = null, km = -1, foto = null;
      if (!fisso && !calmo) {
        esce = o.uscita ? o.uscita() : null; if (esce && !(esce.a > 0.002 && esce.b < 1)) esce = null;
        if (esce) foto = esce.campione(G.cols, G.rows);
        if (foto) { km = esce.b; vis = [{ s: PER[sezioni[0].dataset.n] || SCENE[0], oy: 0, p: 0, quanto: H, el: sezioni[0], cima: 0 }]; }
        else if (vis.length === 2 && vis[1].cima > 0) { km = cl(1 - vis[1].cima / H); vis[0].oy = vis[1].oy = 0; }
      }
      if (!!foto !== sopra) { sopra = !!foto; cv.style.zIndex = cv2.style.zIndex = sopra ? 30 : ''; }   // mentre il corridoio si scompone la storia gli sta davanti
      inVista = vis.length > 0;
      if (fisso) {
        if (!inVista) { scompo = 0; ultima = null; }
        else {
          if (vis[0].el !== ultima) { if (ultima) scompo = 0; ultima = vis[0].el; }   // un'altra scena: si scompone e si ricompone
          var fv = cl(vis[0].quanto / H), mira = calmo ? 1 : cl((fv - 0.1) / 0.72);
          mira = mira * mira * (3 - 2 * mira);
          if (continuo) mira = calmo ? 1 : 0.34 + 0.66 * mira;   // dietro le sezioni resta un poco a pezzi
          passoOra = continuo && fv <= 0 ? PASSO_FERMO : (ora - mossoAlle < 400 || scompo < 0.99 ? PASSO : PASSO_QUIETO);
          scompo += (mira - scompo) * Math.min(1, dt * 2.6);
          if (Math.abs(mira - scompo) < 0.002) scompo = mira;
          /* fra un intermezzo e l'altro, quando la scena si e' posata, il quadro resta fermo: niente
             ridisegno mentre leggi (il telefono respira, e la scena sotto il velo non si nota ferma) */
          var posata = continuo && fv <= 0 && scompo === mira && Math.abs(vis[0].p - Math.round(vis[0].p)) < 0.002;
          if (posata && quieto) return;
          quieto = posata;
        }
      }
      var aPezzi = fisso && scompo < 0.995;
      if (!inVista) { if (!pulito) { X.setTransform(1, 0, 0, 1, 0, 0); X.clearRect(0, 0, cv.width, cv.height); Y.clearRect(0, 0, cv2.width, cv2.height); pulito = true; cv.style.visibility = cv2.style.visibility = 'hidden'; } return; }
      if (cv.style.visibility) cv.style.visibility = cv2.style.visibility = '';   // vuota non si compone: una tela grande costa anche se non c'e' niente
      G.giri = o.giri ? o.giri() : 0;
      if (!calmo) { G.mx += (pmx - G.mx) * 0.06; G.my += (pmy - G.my) * 0.06; }
      pulito = false;
      var cols = G.cols, rows = G.rows, cw = G.cw, ch = G.ch;
      // 1 · la maschera: ogni scena disegna le sue figure, una casella per carattere
      G.extra = 0; G.volo = null; G.preso = null; G.limpido = 0;
      var d;
      if (foto) d = morfosi(daFoto(foto, esce.a), km > 0 ? maschera(vis[0], t) : Mc, km);
      else if (km >= 0) { var dA = maschera(vis[0], t); d = morfosi(dA, maschera(vis[1], t), km); }
      else {
      MC.setTransform(1, 0, 0, 1, 0, 0); MC.globalAlpha = 1; MC.globalCompositeOperation = 'source-over';
      MC.clearRect(0, 0, cols, rows);
      vis.forEach(function (v) {
        G.oy = v.oy;
        MC.setTransform(1 / cw, 0, 0, 1 / ch, 0, v.oy / ch);
        MC.save(); MC.beginPath(); MC.rect(0, 0, W, H); MC.clip(); v.s.disegna(MC, G, v.p, t); MC.restore();
      });
      d = MC.getImageData(0, 0, cols, rows).data;
      }
      var giri = G.giri, cr = cl(guasto() * 0.5 + G.extra + giri * 0.06);
      if (ora < scossaFino) cr = Math.max(cr, 0.85);   // il salto del loop: un colpo di guasto
      if (G.limpido) cr = Math.min(cr, 0.04 + (1 - G.limpido) * cr);   // la 10: il disegno pulito, niente strappi
      // 2 · lo schermo: i fondi, poi il nero della sagoma, poi i segni
      X.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (foto) {   // sotto ai caratteri il corridoio sfocato, che sparisce mentre si scompone
        X.clearRect(0, 0, W, H); X.fillStyle = 'rgba(3,3,3,' + esce.a.toFixed(3) + ')'; X.fillRect(0, 0, W, H);
        X.globalAlpha = 0.5 * esce.a * (1 - tratto(km, 0, 0.42)); if (X.globalAlpha > 0.01) X.drawImage(KC, 0, 0, W, H); X.globalAlpha = 1;
      } else if (calmo || aPezzi) X.clearRect(0, 0, W, H);
      else { X.globalCompositeOperation = 'destination-out'; X.fillStyle = 'rgba(0,0,0,.5)'; X.fillRect(0, 0, W, H); X.globalCompositeOperation = 'source-over'; }   // il fosforo: quello di prima sfuma, non sparisce
      if (km < 0) vis.forEach(function (v) { if (v.s.fondo) { X.save(); X.translate(0, v.oy); v.s.fondo(X, G, v.p, t); X.restore(); } });
      /* 1b · IL DISEGNO LEVIGATO: la stessa scena, disegnata anche a piena risoluzione (a meta', per il peso)
         nei colori dello schermo (il verde del terminale, il bianco, il nero pieno), sotto i segni: le figure
         si leggono intere e morbide, e i caratteri ci stanno sopra come una trama */
      var velato = km >= 0 && (foto ? km < 0.62 : km > 0.38 && km < 0.62) ? 0 : 1, Uw = Math.ceil(W * LEV), Uh = Math.ceil(H * LEV);
      if (U.width !== Uw || U.height !== Uh) { U.width = Uw; U.height = Uh; }
      UC.setTransform(1, 0, 0, 1, 0, 0); UC.globalAlpha = 1; UC.globalCompositeOperation = 'source-over'; UC.clearRect(0, 0, Uw, Uh);
      var pal = [MV, MB, MR, MN, ML];
      MV = '205,40,32'; MB = '240,236,226'; MR = '255,59,43'; MN = '0,0,0'; ML = '96,78,74';
      try {
        vis.forEach(function (v, n) { if (km >= 0) { var av = foto || n ? tratto(km, 0.62, 1) : 1 - tratto(km, 0, 0.38); if (av <= 0.01) return; UC.globalAlpha = 1; velato = av; if (foto || n === (km < 0.5 ? 0 : 1)) { /* uno solo per volta */ } else return; } UC.setTransform(LEV, 0, 0, LEV, 0, v.oy * LEV); UC.save(); UC.beginPath(); UC.rect(0, 0, W, H); UC.clip(); v.s.disegna(UC, G, v.p, t); UC.restore(); });
      } finally { MV = pal[0]; MB = pal[1]; MR = pal[2]; MN = pal[3]; ML = pal[4]; }
      var aU = 0.88 * velato;   // forte: le figure devono vedersi bene
      vis.forEach(function (v) { if (v.s.codice) aU = Math.min(aU, 0.14 * velato); });   // le scene nuove: comanda il codice, il disegno levigato fa solo da ombra
      X.globalAlpha = aU; X.drawImage(U, 0, 0, W, H); X.globalAlpha = 1;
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
            X.fillStyle = 'rgba(200,190,184,.35)'; X.fillText(riga, x0 - 2.5, y);
          }
          X.fillStyle = SECCHI[k]; X.fillText(riga, x0, y);
          secchi[k].fill(32, mn[k], mx[k] + 1);
        }
      }
      // la vignetta: i bordi si spengono; poi il bagliore
      X.globalCompositeOperation = foto ? 'source-over' : 'destination-out';
      var vg = X.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.38, W / 2, H / 2, Math.max(W, H) * 0.78);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,' + ((0.7 - 0.35 * (G.limpido || 0)) * (foto ? km : 1)).toFixed(2) + ')');
      X.fillStyle = vg; X.fillRect(0, 0, W, H);
      X.globalCompositeOperation = 'source-over';
      if (aPezzi) tessere(scompo);
      if (conLuce) { Y.clearRect(0, 0, cv2.width, cv2.height); Y.imageSmoothingQuality = 'high'; Y.drawImage(cv, 0, 0, cv2.width, cv2.height); Y.globalCompositeOperation = 'lighter'; Y.drawImage(cv2, 0, 0); Y.globalCompositeOperation = 'source-over'; }
    }

    var costo = 0, alleg = 0, gradino = 0;
    function giro(ora) {
      if (!vivo) return;
      if (!document.body.contains(L)) { vivo = false; return; }
      requestAnimationFrame(giro);
      if (prima && ora - prima < passoOra) return;   // trenta volte al secondo bastano (o quanto dice o.passo)
      prima = ora;
      if (document.hidden) return;
      var t0 = performance.now(); disegna(ora);
      /* se disegnare costa troppo (schermo grande, computer lento) si toglie peso un poco alla volta, senza togliere niente dal
         disegno: prima la risoluzione, poi la grandezza dei caratteri, per ultimo i fotogrammi */
      if (!fisso && inVista) { costo += (performance.now() - t0 - costo) * 0.12; if (costo > 19 && ora - alleg > 1600 && gradino < 4) { alleg = ora; gradino++; if (gradino === 1) DPR_MAX = 1; else if (gradino === 2) { LEV = 0.34; FS = (G ? G.fs : 7) + 1.5; } else if (gradino === 3) FS += 2; else passoOra = PASSO = 50; G = null; costo = 12; } }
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

  window.LiminalStoria = { avvia: avvia, scene: Object.keys(PER) };   // scene: i nomi di tutte le scene (li usa il montatore)
})();
