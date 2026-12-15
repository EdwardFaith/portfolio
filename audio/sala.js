/* ============================================================
   LA SALA — l'orchestra nella cattedrale.
   La sala gotica e' disegnata a codice (dall'immagine di riferimento):
   le volte, le colonne a fascio, i rosoni, i gargoyle, i lampadari,
   il palco a gradoni, le balaustre. Al centro lo schermo grande: dentro
   ci va il montaggio (le visual), uno spot, o la bocca di Radio KaOsS.
   Davanti l'orchestra: sagome nere, minimali, che suonano davvero —
   gli archi con l'archetto, le trombe che si alzano, i timpani che
   battono, il gong che vibra, le arpe, il direttore che dirige il 4/4.
   Ogni sezione suona con la sua parte del suono:
     bassi        contrabbassi, violoncelli, timpani, tuba
     medi (voce)  viole, corni, tromboni, legni
     acuti        violini, arpe, flauto, marimba
     colpi        timpani, gong, grancassa, piatti
   E sopra c'e' la regia: le inquadrature come una ripresa televisiva
   (campo lungo, lo schermo, i primi piani delle sezioni), tagliate a
   tempo e scelte secondo quello che suona.
   Il mondo e' largo 1920 x 1080; la camera ci si muove dentro.
   ============================================================ */
(function () {
  'use strict';
  var WW = 1920, WH = 1080, SC = 2.4;
  var SCR = { x0: 388, x1: 1532, y0: 150, y1: 792 };     // lo schermo, nel mondo
  var NERO = '#030404', LEGNO = '#3a1c0d', LEGNO2 = '#7a4220', OTTONE = '#8c6a2a', OTTONE2 = '#e8c672', BRONZO = '#5e4526', ARGENTO = '#a9b2ad', PELLE = '#cfc6b0';
  function caso(n) { var v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }
  function tela(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, q) { return a + (b - a) * q; }
  function liscio(x) { x = cl(x); return x * x * (3 - 2 * x); }

  /* ======================= LO SFONDO (si disegna una volta) ======================= */
  function arcoAcuto(c, x0, x1, yb, h) {
    var w = x1 - x0, R = (w * w / 4 + h * h) / w, xm = (x0 + x1) / 2;
    var cs = x0 + R, cd = x1 - R;
    c.moveTo(x0, yb);
    c.arc(cs, yb, R, Math.PI, Math.atan2(-h, xm - cs) + Math.PI * 2, false);
    c.arc(cd, yb, R, Math.atan2(-h, xm - cd), 0, false);
  }
  function pietre(c, x0, y0, x1, y1, seme, forza) {
    var hh = 22, r = 0;
    for (var y = y0; y < y1; y += hh, r++) {
      var off = (r % 2) * 30;
      for (var x = x0 - off; x < x1; x += 60) {
        var q = caso(seme + x * 0.13 + y * 0.71);
        c.fillStyle = 'rgba(' + (q > 0.5 ? '170,200,180' : '0,0,0') + ',' + (0.025 + 0.05 * Math.abs(q - 0.5) * forza).toFixed(3) + ')';
        c.fillRect(x + 1, y + 1, 58, hh - 2);
      }
    }
  }
  function quadrilobo(c, x, y, r, luce) {
    c.save(); c.translate(x, y);
    c.lineWidth = r * 0.16; c.strokeStyle = luce; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke();
    c.fillStyle = '#040605';
    for (var k = 0; k < 4; k++) { var a = k * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.36, 0, 7); c.fill(); }
    c.beginPath(); c.arc(0, 0, r * 0.2, 0, 7); c.fill();
    c.lineWidth = r * 0.05; c.strokeStyle = luce;
    for (k = 0; k < 4; k++) { a = k * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.36, 0, 7); c.stroke(); }
    c.restore();
  }
  function fusto(c, x, w, y0, y1, verso) {   // un fusto di colonna: la luce dello schermo lo prende dal lato interno
    var g = c.createLinearGradient(x, 0, x + w, 0);
    var chiaro = 'rgba(58,74,65,1)', medio = 'rgba(22,29,26,1)', scuro = 'rgba(6,8,7,1)';
    if (verso > 0) { g.addColorStop(0, scuro); g.addColorStop(0.55, medio); g.addColorStop(0.9, chiaro); g.addColorStop(1, medio); }
    else { g.addColorStop(0, medio); g.addColorStop(0.1, chiaro); g.addColorStop(0.45, medio); g.addColorStop(1, scuro); }
    c.fillStyle = g; c.fillRect(x, y0, w, y1 - y0);
  }
  function capitello(c, x, w, y) {
    c.fillStyle = '#1e2723'; c.fillRect(x - 10, y - 12, w + 20, 12);     // l'abaco
    c.fillStyle = '#2b3631'; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + w + 8, y); c.lineTo(x + w, y + 30); c.lineTo(x, y + 30); c.closePath(); c.fill();
    c.fillStyle = '#121816';                                              // le foglie
    for (var k = 0; k < 5; k++) { var xx = x + w * (k + 0.5) / 5; c.beginPath(); c.ellipse(xx, y + 14, w / 12, 11, 0, 0, 7); c.fill(); }
    c.fillStyle = '#1e2723'; c.fillRect(x - 2, y + 30, w + 4, 5);
  }
  function gargoyle(c, x, y, s, verso) {
    c.save(); c.translate(x, y); c.scale(s * verso, s);
    c.fillStyle = '#1b2420'; c.fillRect(-26, 40, 52, 18);                // la mensola
    c.fillStyle = '#0b0f0d';
    c.beginPath();                                                       // il corpo accovacciato
    c.moveTo(-18, 40); c.quadraticCurveTo(-24, 10, -10, -6); c.quadraticCurveTo(0, -14, 12, -4);
    c.quadraticCurveTo(24, 8, 20, 40); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-6, -4); c.quadraticCurveTo(-30, -40, -44, -10); c.quadraticCurveTo(-36, -2, -24, 6); c.closePath(); c.fill();   // l'ala
    c.beginPath(); c.arc(14, -12, 11, 0, 7); c.fill();                     // la testa
    c.beginPath(); c.moveTo(8, -20); c.lineTo(4, -34); c.lineTo(13, -22); c.fill(); c.beginPath(); c.moveTo(18, -21); c.lineTo(24, -33); c.lineTo(22, -18); c.fill();   // le corna
    c.beginPath(); c.moveTo(20, -8); c.lineTo(32, -4); c.lineTo(22, -2); c.fill();   // il muso
    c.strokeStyle = 'rgba(120,150,130,.35)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-18, 40); c.quadraticCurveTo(-24, 10, -10, -6); c.quadraticCurveTo(0, -14, 12, -4); c.stroke();
    c.fillStyle = 'rgba(196,33,28,.7)'; c.beginPath(); c.arc(17, -13, 1.6, 0, 7); c.fill();   // l'occhio
    c.restore();
  }
  var FIAMME = [];
  function lampadario(c, x, y) {
    c.strokeStyle = '#0a0d0c'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y - 30); c.stroke();
    for (var k = -1; k <= 1; k += 2) { c.beginPath(); c.moveTo(x, y - 30); c.lineTo(x + k * 52, y); c.stroke(); }
    c.lineWidth = 4; c.beginPath(); c.ellipse(x, y, 58, 9, 0, 0, 7); c.stroke();
    for (k = 0; k < 6; k++) {
      var xx = x - 50 + k * 20; c.fillStyle = '#d8d0bc'; c.fillRect(xx - 2, y - 22, 4, 16);
      c.fillStyle = '#0a0d0c'; c.fillRect(xx - 4, y - 7, 8, 3);
      FIAMME.push([xx, y - 26, 1]);
    }
  }
  function candelabro(c, x, yb) {
    c.strokeStyle = '#0b0e0d'; c.fillStyle = '#0b0e0d'; c.lineWidth = 4;
    c.beginPath(); c.moveTo(x, yb); c.lineTo(x, yb - 230); c.stroke();
    c.beginPath(); c.moveTo(x - 26, yb); c.lineTo(x, yb - 24); c.lineTo(x + 26, yb); c.closePath(); c.fill();
    var bracci = [[-42, -200], [-28, -214], [-14, -226], [0, -240], [14, -226], [28, -214], [42, -200]];
    c.lineWidth = 2.5;
    bracci.forEach(function (b) {
      c.beginPath(); c.moveTo(x, yb - 190); c.quadraticCurveTo(x + b[0], yb - 190, x + b[0], yb + b[1] + 6); c.stroke();
      c.fillStyle = '#d8d0bc'; c.fillRect(x + b[0] - 2, yb + b[1] - 12, 4, 13);
      FIAMME.push([x + b[0], yb + b[1] - 15, 0.8]);
    });
  }
  function balaustra(c, x0, x1, ytop, ybase) {
    c.fillStyle = '#121815'; c.fillRect(x0, ytop - 14, x1 - x0, 14);
    c.fillStyle = '#26312c'; c.fillRect(x0, ytop - 14, x1 - x0, 3);
    c.fillStyle = '#0e1311'; c.fillRect(x0, ybase - 12, x1 - x0, 12);
    for (var x = x0 + 14; x < x1 - 8; x += 26) {
      c.fillStyle = '#151c19';
      c.beginPath(); c.moveTo(x - 5, ytop); c.quadraticCurveTo(x - 11, (ytop + ybase) / 2, x - 4, ybase - 12); c.lineTo(x + 4, ybase - 12); c.quadraticCurveTo(x + 11, (ytop + ybase) / 2, x + 5, ytop); c.closePath(); c.fill();
      c.fillStyle = 'rgba(110,140,120,.18)'; c.fillRect(x + 2, ytop + 4, 2, ybase - ytop - 18);
    }
  }
  function sfondo() {
    var bg = tela(WW * SC, WH * SC), c = bg.getContext('2d');
    c.scale(SC, SC);
    FIAMME = [];
    var g = c.createLinearGradient(0, 0, 0, WH);
    g.addColorStop(0, '#060807'); g.addColorStop(0.45, '#0c110f'); g.addColorStop(0.75, '#0b0f0d'); g.addColorStop(1, '#050606');
    c.fillStyle = g; c.fillRect(0, 0, WW, WH);
    pietre(c, 0, 0, WW, 840, 3.1, 1);
    // le arcate in fondo, dietro lo schermo
    c.lineCap = 'round';
    for (var i = 0; i < 5; i++) {
      var a0 = 300 + i * 264, a1 = a0 + 264;
      c.strokeStyle = 'rgba(120,150,132,.10)'; c.lineWidth = 9; c.beginPath(); arcoAcuto(c, a0 + 8, a1 - 8, 600, 470); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3; c.beginPath(); arcoAcuto(c, a0 + 20, a1 - 20, 600, 440); c.stroke();
      c.fillStyle = 'rgba(0,0,0,.25)'; c.fillRect(a0 - 6, 140, 12, 700);
    }
    // le costole della volta
    c.strokeStyle = 'rgba(130,160,142,.12)'; c.lineWidth = 7;
    [[330, 420, 760, -40], [520, 230, 960, -80], [1590, 420, 1160, -40], [1400, 230, 960, -80], [420, 330, 600, -60], [1500, 330, 1320, -60]].forEach(function (r) {
      c.beginPath(); c.moveTo(r[0], r[1]); c.quadraticCurveTo((r[0] + r[2]) / 2, r[1] * 0.1, r[2], r[3]); c.stroke();
    });
    // le colonne a fascio (la parte sopra il capitello la copre il muro dell'arco)
    for (var lato = 0; lato < 2; lato++) {
      c.save();
      if (lato) { c.translate(WW, 0); c.scale(-1, 1); }
      c.fillStyle = '#0b0f0d'; c.fillRect(0, 0, 150, 1000);   // il muro della navata laterale
      pietre(c, 0, 0, 150, 990, 2.2 + lato, 0.8);
      c.strokeStyle = 'rgba(120,150,132,.10)'; c.lineWidth = 6; c.beginPath(); arcoAcuto(c, 14, 136, 780, 240); c.stroke();
      fusto(c, 150, 66, 400, 990, 1); fusto(c, 214, 82, 400, 990, 1); fusto(c, 294, 58, 400, 990, 1);
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(214, 400, 3, 590); c.fillRect(294, 400, 3, 590);
      c.fillStyle = '#141a17'; c.fillRect(138, 950, 226, 40); c.fillStyle = '#26312c'; c.fillRect(138, 950, 226, 3);
      c.restore();
    }
    // il grande arco acuto davanti (il boccascena): sopra i capitelli e' muro di pietra, coi rosoni
    c.save();
    c.beginPath(); c.rect(0, 0, WW, 456); arcoAcuto(c, 352, 1568, 456, 660); c.closePath();
    var gp = c.createLinearGradient(0, 0, 0, 450); gp.addColorStop(0, '#050706'); gp.addColorStop(1, '#0e1311');
    c.fillStyle = gp; c.fill('evenodd');
    c.clip('evenodd'); pietre(c, 0, 0, WW, 460, 7.7, 1.2);
    for (var lt = 0; lt < 2; lt++) {
      c.save(); if (lt) { c.translate(WW, 0); c.scale(-1, 1); }
      // la finestra cieca: un arco acuto con dentro i lobi
      c.strokeStyle = 'rgba(120,150,132,.22)'; c.lineWidth = 6; c.beginPath(); arcoAcuto(c, 60, 340, 440, 300); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.beginPath(); arcoAcuto(c, 76, 324, 440, 280); c.stroke();
      c.strokeStyle = 'rgba(120,150,132,.16)'; c.lineWidth = 3; c.beginPath(); arcoAcuto(c, 80, 200, 440, 130); arcoAcuto(c, 200, 320, 440, 130); c.stroke();
      quadrilobo(c, 200, 230, 62, 'rgba(120,150,132,.32)');
      quadrilobo(c, 410, 70, 40, 'rgba(120,150,132,.2)');
      c.restore();
    }
    c.restore();
    for (var m = 0; m < 4; m++) {   // le modanature dell'arco
      c.strokeStyle = m % 2 ? 'rgba(4,5,5,.9)' : 'rgba(120,150,132,' + (0.26 - m * 0.06) + ')'; c.lineWidth = m % 2 ? 9 : 3;
      c.beginPath(); arcoAcuto(c, 352 + m * 14, 1568 - m * 14, 456, 660 - m * 10); c.stroke();
    }
    for (lato = 0; lato < 2; lato++) {
      c.save();
      if (lato) { c.translate(WW, 0); c.scale(-1, 1); }
      capitello(c, 150, 202, 440);
      gargoyle(c, 382, 600, 1.15, 1);
      lampadario(c, 70, 470);
      candelabro(c, 84, 900);
      c.restore();
    }
    // le fiamme del lato destro sono state registrate rovesciate: si raddrizzano
    var n = FIAMME.length / 2; for (i = n; i < FIAMME.length; i++) FIAMME[i][0] = WW - FIAMME[i][0];
    // il buio dietro e attorno allo schermo
    c.fillStyle = '#050706'; c.fillRect(SCR.x0 - 14, SCR.y0 - 20, SCR.x1 - SCR.x0 + 28, SCR.y1 - SCR.y0 + 40);
    // il palco: i gradoni delle percussioni, dei fiati, il piano degli archi, le scale
    function piano(x0, x1, y, h, faccia, luce) {
      c.fillStyle = luce; c.fillRect(x0, y, x1 - x0, h);
      c.fillStyle = 'rgba(150,180,160,.10)'; c.fillRect(x0, y, x1 - x0, 2);
      c.fillStyle = faccia; c.fillRect(x0, y + h, x1 - x0, 14);
    }
    piano(500, 1450, 786, 16, '#070908', '#151c19');
    piano(410, 1520, 816, 22, '#070908', '#171f1b');
    c.fillStyle = '#121815'; c.beginPath(); c.moveTo(380, 852); c.lineTo(1540, 852); c.lineTo(1700, 968); c.lineTo(220, 968); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 1.2;                       // le lastre del pavimento, in prospettiva
    for (i = 0; i <= 18; i++) { var xb = 380 + i * (1160 / 18), xf = 220 + i * (1480 / 18); c.beginPath(); c.moveTo(xb, 852); c.lineTo(xf, 968); c.stroke(); }
    [872, 896, 924, 954].forEach(function (y) { var q = (y - 852) / 116; c.beginPath(); c.moveTo(380 - 160 * q, y); c.lineTo(1540 + 160 * q, y); c.stroke(); });
    c.fillStyle = '#0c100e'; c.fillRect(220, 968, 1480, 22);
    c.fillStyle = 'rgba(150,180,160,.12)'; c.fillRect(220, 968, 1480, 2);
    for (i = 0; i < 4; i++) {                                                   // le scale davanti
      var ys = 990 + i * 24; c.fillStyle = i % 2 ? '#0d1210' : '#111714'; c.fillRect(440 - i * 20, ys, 1040 + i * 40, 24);
      c.fillStyle = 'rgba(150,180,160,.10)'; c.fillRect(440 - i * 20, ys, 1040 + i * 40, 2);
    }
    c.fillStyle = '#1d2622'; c.fillRect(900, 944, 120, 30); c.fillStyle = '#0e1311'; c.fillRect(900, 974, 120, 12);   // il podio del direttore
    // il pianoforte a coda e il verticale (fermi: suona il pianista)
    c.fillStyle = '#050606';
    c.beginPath(); c.moveTo(118, 880); c.lineTo(300, 840); c.quadraticCurveTo(352, 842, 344, 880); c.lineTo(332, 900); c.lineTo(132, 922); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(160,190,170,.25)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(118, 880); c.lineTo(300, 840); c.quadraticCurveTo(352, 842, 344, 880); c.stroke();
    c.fillStyle = '#050606'; c.fillRect(136, 920, 6, 44); c.fillRect(320, 898, 6, 52); c.fillRect(226, 910, 6, 48);
    c.beginPath(); c.moveTo(118, 880); c.lineTo(128, 836); c.lineTo(250, 808); c.lineTo(300, 840); c.closePath(); c.fill();   // il coperchio aperto
    c.fillStyle = '#d9d2c2'; c.fillRect(120, 878, 40, 5);                         // la tastiera
    c.fillStyle = '#2a170b'; c.fillRect(318, 880, 76, 76); c.fillStyle = '#3d2210'; c.fillRect(318, 880, 76, 6); c.fillStyle = '#d9d2c2'; c.fillRect(322, 910, 68, 4);
    // davanti: le balaustre e il buio in basso
    var fg = tela(WW * SC, WH * SC), f = fg.getContext('2d'); f.scale(SC, SC);
    balaustra(f, 0, 380, 952, 1080); balaustra(f, 1540, 1920, 952, 1080);
    f.fillStyle = '#121815'; f.fillRect(340, 930, 44, 150); f.fillRect(1536, 930, 44, 150);
    f.fillStyle = '#26312c'; f.fillRect(336, 926, 52, 6); f.fillRect(1532, 926, 52, 6);
    var gb = f.createLinearGradient(0, 960, 0, 1080); gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(1, 'rgba(0,0,0,.55)');
    f.fillStyle = gb; f.fillRect(0, 960, WW, 120);
    return { bg: bg, fg: fg };
  }
  // la luce dello schermo sulla sala: una maschera bianca (si colora a ogni fotogramma)
  function mascheraLuce() {
    var L = tela(480, 270), c = L.getContext('2d'); c.scale(0.25, 0.25);
    c.filter = 'blur(60px)';
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(SCR.x0 - 60, SCR.y0 - 50, SCR.x1 - SCR.x0 + 120, SCR.y1 - SCR.y0 + 90);   // l'alone dello schermo
    c.filter = 'blur(80px)';
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(960, 880, 720, 110, 0, 0, 7); c.fill();                            // il palco illuminato
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(300, 200, 90, 780); c.fillRect(1530, 200, 90, 780);                             // i fianchi delle colonne
    c.filter = 'none';
    return L;
  }
  /* ======================= LE SAGOME ======================= */
  function braccio(c, sx, sy, hx, hy, l1, l2, gomito) {   // spalla -> mano, il gomito si piega da solo
    var dx = hx - sx, dy = hy - sy, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01), a = Math.atan2(dy, dx);
    var cosB = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), b = Math.acos(Math.max(-1, Math.min(1, cosB))) * (gomito || 1);
    var ex = sx + Math.cos(a + b) * l1, ey = sy + Math.sin(a + b) * l1;
    c.lineCap = 'round'; c.lineJoin = 'round'; c.strokeStyle = NERO;
    c.lineWidth = 4.6; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
    c.lineWidth = 3.6; c.beginPath(); c.moveTo(ex, ey); c.lineTo(hx, hy); c.stroke();
    c.fillStyle = NERO; c.beginPath(); c.ellipse(hx, hy, 2.4, 2.1, a, 0, 7); c.fill();
  }
  // le persone non sono tutte uguali: capelli, vestito, corporatura
  function chi(i) { var q = caso(i * 7.31 + 0.5); return { capelli: Math.floor(caso(i * 3.7) * 4), gonna: q < 0.3, largo: 0.92 + caso(i * 5.1) * 0.16, testa: 0.94 + caso(i * 9.3) * 0.12 }; }
  function testa(c, x, y, P) {
    var r = 6.1 * P.testa;
    c.beginPath(); c.ellipse(x, y, r * 0.92, r * 1.12, 0, 0, 7); c.fill();
    if (P.capelli === 1) { c.beginPath(); c.moveTo(x - r * 0.95, y - r * 0.2); c.quadraticCurveTo(x - r * 1.3, y + r * 1.6, x - r * 0.6, y + r * 2.1); c.lineTo(x + r * 0.6, y + r * 2.1); c.quadraticCurveTo(x + r * 1.3, y + r * 1.6, x + r * 0.95, y - r * 0.2); c.closePath(); c.fill(); }   // i capelli lunghi
    else if (P.capelli === 2) { c.beginPath(); c.arc(x, y - r * 1.15, r * 0.45, 0, 7); c.fill(); }                                   // lo chignon
    else if (P.capelli === 3) { c.beginPath(); c.ellipse(x, y - r * 0.35, r * 1.02, r * 0.95, 0, Math.PI, 0); c.fill(); }             // i capelli folti
  }
  function busto(c, sy, P, alto) {   // dalle anche (y = alto) alle spalle (sy): spalle tonde, vita stretta
    var L = P.largo, sh = 12.5 * L, vi = 9.5 * L, an = 10.5 * L;
    c.beginPath();
    c.moveTo(-an, alto); c.quadraticCurveTo(-vi - 1, (alto + sy) / 2 + 4, -vi, (alto + sy) / 2);
    c.quadraticCurveTo(-sh, sy + 6, -sh, sy + 3); c.quadraticCurveTo(-sh + 1, sy - 1, -sh + 5, sy - 1.5);
    c.lineTo(-3.6, sy - 3); c.lineTo(-3.1, sy - 6); c.lineTo(3.1, sy - 6); c.lineTo(3.6, sy - 3);
    c.lineTo(sh - 5, sy - 1.5); c.quadraticCurveTo(sh - 1, sy - 1, sh, sy + 3); c.quadraticCurveTo(sh, sy + 6, vi, (alto + sy) / 2);
    c.quadraticCurveTo(vi + 1, (alto + sy) / 2 + 4, an, alto); c.closePath(); c.fill();
  }
  var ONDA = 0;   // quanto il busto di chi si sta disegnando ondeggia (radianti): lo decide la musica, figura per figura
  function seduto(c, respiro, chinato, P) {   // sedia, gambe, busto, testa: guarda verso di noi
    P = P || chi(0);
    c.strokeStyle = NERO; c.fillStyle = NERO; c.lineCap = 'round'; c.lineJoin = 'round';
    c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(0, 1, 20, 3.6, 0, 0, 7); c.fill(); c.fillStyle = NERO;   // l'ombra
    c.lineWidth = 1.6; c.beginPath(); c.moveTo(-13, 0); c.lineTo(-12, -25); c.moveTo(13, 0); c.lineTo(12, -25); c.moveTo(-11, -26); c.lineTo(-11.5, -48); c.moveTo(11, -26); c.lineTo(11.5, -48); c.stroke();
    if (P.gonna) {   // il vestito lungo
      c.beginPath(); c.moveTo(-10, -30); c.quadraticCurveTo(-16, -12, -17, 0); c.lineTo(17, 0); c.quadraticCurveTo(16, -12, 10, -30); c.closePath(); c.fill();
    } else {
      c.beginPath(); c.moveTo(-11, -30); c.lineTo(-2, -30); c.lineTo(-4.5, -22); c.lineTo(-7.5, -2); c.lineTo(-11.5, -2); c.lineTo(-12.5, -22); c.closePath(); c.fill();   // gamba sinistra: la coscia viene verso di noi
      c.beginPath(); c.moveTo(11, -30); c.lineTo(2, -30); c.lineTo(4.5, -22); c.lineTo(7.5, -2); c.lineTo(11.5, -2); c.lineTo(12.5, -22); c.closePath(); c.fill();
      c.beginPath(); c.ellipse(-10.5, -1, 5.5, 2.2, -0.1, 0, 7); c.ellipse(10.5, -1, 5.5, 2.2, 0.1, 0, 7); c.fill();
    }
    var sy = -54 - respiro;
    if (ONDA) { c.translate(0, -28); c.rotate(ONDA); c.translate(0, 28); }   // dalle anche in su: busto, testa, strumento, braccia
    busto(c, sy, P, -28);
    testa(c, chinato || 0, sy - 12.5, P);
    return sy;
  }
  function inPiedi(c, respiro, alto, P) {   // in piedi (percussionisti)
    var h = alto || 1; P = P || chi(1);
    c.strokeStyle = NERO; c.fillStyle = NERO; c.lineCap = 'round'; c.lineJoin = 'round';
    c.fillStyle = 'rgba(0,0,0,.45)'; c.beginPath(); c.ellipse(0, 1, 18, 3.4, 0, 0, 7); c.fill(); c.fillStyle = NERO;
    c.beginPath(); c.moveTo(-10, -50 * h); c.lineTo(-1, -50 * h); c.lineTo(-2.5, -26 * h); c.lineTo(-4, -1); c.lineTo(-9, -1); c.lineTo(-10.5, -26 * h); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(10, -50 * h); c.lineTo(1, -50 * h); c.lineTo(2.5, -26 * h); c.lineTo(4, -1); c.lineTo(9, -1); c.lineTo(10.5, -26 * h); c.closePath(); c.fill();
    c.beginPath(); c.ellipse(-7.5, -1, 5, 2, 0, 0, 7); c.ellipse(7.5, -1, 5, 2, 0, 0, 7); c.fill();
    var sy = -88 * h - respiro;
    if (ONDA) { c.translate(0, -48 * h); c.rotate(ONDA); c.translate(0, 48 * h); }
    busto(c, sy, P, -48 * h);
    testa(c, 0, sy - 12.5, P);
    return sy;
  }
  function leggio(c, x, y) {   // il leggio davanti, basso e di lato
    c.strokeStyle = '#020303'; c.lineWidth = 1.1; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - 26); c.moveTo(x - 5, y); c.lineTo(x, y - 5); c.lineTo(x + 5, y); c.stroke();
    c.fillStyle = '#020303'; c.beginPath(); c.moveTo(x - 7, y - 25); c.lineTo(x + 7, y - 25); c.lineTo(x + 6, y - 33); c.lineTo(x - 6, y - 33); c.closePath(); c.fill();
    c.fillStyle = 'rgba(220,210,190,.16)'; c.fillRect(x - 5, y - 32, 10, 0.8);
  }
  function luccica(c, x0, y0, x1, y1, col, w) { c.strokeStyle = col; c.lineWidth = w || 1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }

  // ----- gli strumenti, ognuno con chi lo suona -----
  function violino(c, S, p, s) {   // p: dove e' l'archetto (-1..1), s: quanto suona (0..1)
    var sy = seduto(c, S.respiro, 1.8, S.P), z = s.z;
    var ang = 0.28, vx = 5, vy = sy + 5;
    c.save(); c.translate(vx, vy); c.rotate(ang);
    c.fillStyle = LEGNO; c.beginPath(); c.ellipse(6 * z, 0, 8.5 * z, 4 * z, 0, 0, 7); c.fill();
    c.strokeStyle = LEGNO2; c.lineWidth = 0.8; c.beginPath(); c.ellipse(6 * z, 0, 8.5 * z, 4 * z, 0, 3.6, 5.4); c.stroke();
    c.strokeStyle = '#120804'; c.lineWidth = 1.8; c.beginPath(); c.moveTo(13 * z, 0); c.lineTo(24 * z, 0); c.stroke();
    c.fillStyle = '#120804'; c.beginPath(); c.arc(25 * z, 0, 1.8, 0, 7); c.fill();
    c.restore();
    var scx = vx + Math.cos(ang) * 21 * z, scy = vy + Math.sin(ang) * 21 * z;
    braccio(c, 11, sy + 3, scx, scy + 1, 12, 12, 1);
    // l'archetto: tocca le corde vicino al ponticello, va e viene
    var kx = vx + Math.cos(ang) * 4 * z, ky = vy + Math.sin(ang) * 4 * z + 1, dx = Math.cos(-0.42), dy = Math.sin(-0.42);
    var u = 6 + (p + 1) * 13 * (0.3 + 0.7 * s.a), hx = kx - dx * u, hy = ky - dy * u;
    c.strokeStyle = 'rgba(215,200,165,.5)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + dx * 38, hy + dy * 38); c.stroke();
    braccio(c, -11, sy + 3, hx, hy, 12, 12, -1);
  }
  function violoncello(c, S, p, s, grande) {
    var g = grande ? 1.45 : 1, sy = seduto(c, S.respiro, -1, S.P);
    c.save(); c.translate(0, -15 * g + (grande ? -4 : 0)); c.rotate(0.13);
    c.fillStyle = LEGNO;
    c.beginPath(); c.ellipse(0, 6 * g, 11 * g, 10 * g, 0, 0, 7); c.ellipse(0, -10 * g, 9 * g, 9 * g, 0, 0, 7); c.fill();
    c.strokeStyle = LEGNO2; c.lineWidth = 1; c.beginPath(); c.ellipse(0, 6 * g, 11 * g, 10 * g, 0, 3.8, 5.4); c.stroke();
    c.strokeStyle = '#120804'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, -16 * g); c.lineTo(0, -46 * g - 16); c.stroke(); c.fillStyle = '#120804'; c.beginPath(); c.arc(0, -46 * g - 17, 2.2, 0, 7); c.fill();
    c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 14 * g); c.lineTo(0, 22 * g); c.stroke();
    c.restore();
    braccio(c, 11, sy + 3, 4 * g, -20 * g - 24 * g, 12, 12, 1);
    var kx = 0, ky = -16 * g, dx = Math.cos(-0.1), dy = Math.sin(-0.1), u = 6 + (p + 1) * 12 * (0.3 + 0.7 * s.a);
    var hx = kx - dx * u, hy = ky - dy * u;
    c.strokeStyle = 'rgba(215,200,165,.5)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + dx * 40 * g, hy + dy * 40 * g); c.stroke();
    braccio(c, -11, sy + 3, hx, hy, 13, 13, -1);
  }
  function corno(c, S, s) {
    var sy = seduto(c, S.respiro, 0, S.P), su = s.a * 3;
    c.strokeStyle = OTTONE; c.lineWidth = 3.2; c.beginPath(); c.arc(7, sy + 16 - su, 9, 0, 7); c.stroke();
    c.strokeStyle = OTTONE2; c.lineWidth = 0.8; c.beginPath(); c.arc(7, sy + 16 - su, 9, 3.6, 5.2); c.stroke();
    c.fillStyle = OTTONE; c.beginPath(); c.moveTo(14, sy + 20 - su); c.lineTo(24, sy + 14 - su); c.lineTo(26, sy + 30 - su); c.closePath(); c.fill();
    c.strokeStyle = OTTONE; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, sy - 9); c.lineTo(4, sy + 8 - su); c.stroke();
    braccio(c, 11, sy + 2, 22, sy + 21 - su, 12, 12, 1);
    braccio(c, -11, sy + 2, 2, sy + 13 - su, 12, 12, -1);
  }
  function tromba(c, S, s, tipo) {   // tipo: 'tromba', 'trombone', 'tuba', 'flauto', 'clarinetto'
    var sy = seduto(c, S.respiro, 0, S.P), a = s.a, mx = 2, my = sy - 9;
    if (tipo === 'tromba') {
      var ang = -0.08 - 0.32 * a, L = 30, bx = mx + Math.cos(ang) * L, by = my + Math.sin(ang) * L;
      c.strokeStyle = OTTONE; c.lineWidth = 2; c.beginPath(); c.moveTo(mx, my); c.lineTo(bx - Math.cos(ang) * 8, by - Math.sin(ang) * 8); c.stroke();
      c.strokeStyle = OTTONE; c.lineWidth = 1.2; c.strokeRect(mx + 8, my - 3, 9, 6);   // il giro dei tubi
      c.fillStyle = OTTONE; c.save(); c.translate(bx, by); c.rotate(ang);
      c.beginPath(); c.moveTo(-9, -1.3); c.quadraticCurveTo(0, -1.6, 4, -6.5); c.lineTo(4, 6.5); c.quadraticCurveTo(0, 1.6, -9, 1.3); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,230,160,' + (0.35 + 0.65 * a * s.lampo).toFixed(2) + ')'; c.beginPath(); c.ellipse(4, 0, 1.4, 6.5, 0, 0, 7); c.fill(); c.restore();
      luccica(c, mx + 4, my - 1, bx - 4, by - 1, OTTONE2, 0.7);
      braccio(c, 11, sy + 3, mx + Math.cos(ang) * 14, my + Math.sin(ang) * 14 + 3, 12, 12, 1);
      braccio(c, -11, sy + 3, mx + Math.cos(ang) * 9, my + Math.sin(ang) * 9 + 4, 12, 12, 1);
    } else if (tipo === 'trombone') {
      var ang2 = 0.25 - 0.2 * a, ext = 6 + 22 * s.slide;
      var bx2 = mx + Math.cos(ang2 - 0.5) * 30, by2 = my + Math.sin(ang2 - 0.5) * 30;
      c.strokeStyle = OTTONE; c.lineWidth = 1.8; c.beginPath(); c.moveTo(mx, my); c.lineTo(bx2, by2); c.stroke();
      c.fillStyle = OTTONE; c.save(); c.translate(bx2, by2); c.rotate(ang2 - 0.5);   // la campana svasata
      c.beginPath(); c.moveTo(-8, -1.2); c.quadraticCurveTo(0, -1.5, 4, -6); c.lineTo(4, 6); c.quadraticCurveTo(0, 1.5, -8, 1.2); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,230,160,.5)'; c.beginPath(); c.ellipse(4, 0, 1.3, 6, 0, 0, 7); c.fill(); c.restore();
      var sx2 = mx + Math.cos(ang2) * (16 + ext), sy2 = my + Math.sin(ang2) * (16 + ext);
      c.lineWidth = 1.6; c.beginPath(); c.moveTo(mx, my + 2); c.lineTo(sx2, sy2); c.moveTo(mx, my + 5); c.lineTo(sx2, sy2 + 3); c.stroke();
      luccica(c, mx, my + 2, sx2, sy2, OTTONE2, 0.6);
      braccio(c, 11, sy + 2, sx2, sy2 + 1, 13, 13, 1);
      braccio(c, -11, sy + 2, mx + 6, my + 3, 12, 12, -1);
    } else if (tipo === 'tuba') {
      c.fillStyle = OTTONE; c.beginPath(); c.ellipse(4, sy + 18, 10, 15, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(4, sy + 6); c.lineTo(-2, sy - 22); c.lineTo(18, sy - 26); c.lineTo(12, sy + 4); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,.6)'; c.beginPath(); c.ellipse(8, sy - 24, 10, 3, -0.2, 0, 7); c.fill();
      luccica(c, 0, sy + 8, 2, sy + 28, OTTONE2, 0.8);
      braccio(c, 11, sy + 2, 12, sy + 14, 12, 12, 1); braccio(c, -11, sy + 2, -3, sy + 16, 12, 12, -1);
    } else if (tipo === 'flauto') {
      var ang3 = -0.02 - 0.05 * a;
      c.strokeStyle = ARGENTO; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-6, my + 1); c.lineTo(-6 + Math.cos(ang3) * 30, my + 1 + Math.sin(ang3) * 30); c.stroke();
      braccio(c, 11, sy + 2, 18, my + 1, 12, 12, 1); braccio(c, -11, sy + 2, 4, my + 2, 10, 12, -1);
    } else {
      c.strokeStyle = '#111'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + 3, my + 26); c.stroke();
      c.fillStyle = '#111'; c.beginPath(); c.moveTo(mx, my + 24); c.lineTo(mx + 7, my + 30); c.lineTo(mx - 2, my + 30); c.closePath(); c.fill();
      c.strokeStyle = ARGENTO; c.lineWidth = 0.6; c.beginPath(); c.moveTo(mx + 1, my + 8); c.lineTo(mx + 2, my + 20); c.stroke();
      braccio(c, 11, sy + 2, mx + 3, my + 20, 12, 12, 1); braccio(c, -11, sy + 2, mx + 1, my + 9, 12, 12, -1);
    }
  }
  function arpa(c, S, s, t, i) {
    var sy = seduto(c, S.respiro, 2, S.P);
    c.save(); c.translate(16, 0);
    c.strokeStyle = OTTONE; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -4); c.lineTo(-12, -92); c.stroke();                          // la cassa
    c.lineWidth = 3.5; c.beginPath(); c.moveTo(16, 0); c.lineTo(22, -112); c.stroke();          // la colonna
    c.lineWidth = 3; c.beginPath(); c.moveTo(22, -112); c.bezierCurveTo(10, -122, 2, -96, -12, -92); c.stroke();   // il collo
    c.fillStyle = OTTONE; c.fillRect(-4, -4, 24, 5);
    for (var k = 0; k < 10; k++) {
      var q = k / 9, x0 = lerp(-1, -11, q), y0 = lerp(-8, -88, q), x1 = lerp(16, 20, q), y1 = lerp(-104 + 4 * q, -95, q * q);
      var vib = s.a * Math.sin(t * 40 + k * 1.7) * 0.8;
      c.strokeStyle = 'rgba(230,215,170,' + (0.25 + 0.6 * s.a * caso(k + Math.floor(t * 12) + i)).toFixed(2) + ')'; c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + vib, (y0 + y1) / 2, x1, y1 + 8); c.stroke();
    }
    c.restore();
    var m1 = Math.sin(t * 5.2 + i) * 6 * s.a, m2 = Math.cos(t * 4.4 + i * 2) * 6 * s.a;
    braccio(c, 11, sy + 2, 20 + m1, sy + 8 + m2, 12, 12, 1);
    braccio(c, -11, sy + 2, 14 - m2, sy + 20 + m1, 13, 13, -1);
  }
  function pianista(c, S, s, t) {   // di profilo, guarda la tastiera a destra
    c.fillStyle = NERO; c.strokeStyle = NERO;
    c.fillRect(-16, -26, 32, 4); c.fillRect(-14, -22, 4, 22); c.fillRect(10, -22, 4, 22);   // la panca
    c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-4, -28); c.lineTo(14, -28); c.lineTo(16, 0); c.stroke();
    var ch = s.a * 2;
    c.beginPath(); c.moveTo(-10, -28); c.lineTo(-8 + ch, -60 - S.respiro); c.lineTo(6 + ch, -60 - S.respiro); c.lineTo(6, -28); c.closePath(); c.fill();
    c.beginPath(); c.arc(2 + ch * 1.5, -72 - S.respiro, 8.2, 0, 7); c.fill();
    var u = Math.sin(t * 13) * 3 * s.a, v = Math.cos(t * 11) * 3 * s.a;
    braccio(c, 2 + ch, -58, 30 + u, -40 - Math.abs(v), 13, 13, 1);
    braccio(c, 0 + ch, -58, 24 - v, -40 - Math.abs(u), 13, 13, 1);
  }
  function timpanista(c, S, s, t) {
    c.save(); c.translate(0, -6); var sy = inPiedi(c, S.respiro, 1, S.P) - 6; c.restore();
    var colpo = s.colpo, alza = (1 - colpo) * 12 + 4;
    // i due timpani davanti
    [[-22, 1], [22, 0.9]].forEach(function (d) {
      c.save(); c.translate(d[0], 0); c.scale(d[1], d[1]);
      c.fillStyle = BRONZO; c.beginPath(); c.moveTo(-20, -44); c.quadraticCurveTo(-20, -14, 0, -10); c.quadraticCurveTo(20, -14, 20, -44); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(230,190,120,.55)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-17, -40); c.quadraticCurveTo(-16, -20, -4, -14); c.stroke();
      c.fillStyle = PELLE; c.globalAlpha = 0.85 + 0.15 * colpo; c.beginPath(); c.ellipse(0, -44, 20, 4.5, 0, 0, 7); c.fill(); c.globalAlpha = 1;
      if (colpo > 0.3) { c.strokeStyle = 'rgba(255,255,255,' + (0.6 * colpo).toFixed(2) + ')'; c.beginPath(); c.ellipse(0, -44, 20 + 6 * (1 - colpo), 4.5 + 2 * (1 - colpo), 0, 0, 7); c.stroke(); }
      c.strokeStyle = NERO; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-12, -10); c.lineTo(-14, 0); c.moveTo(12, -10); c.lineTo(14, 0); c.stroke();
      c.restore();
    });
    var alt = Math.floor(t / 0.25) % 2;
    var hL = [-18, -50 - (alt ? alza : 4)], hR = [18, -50 - (alt ? 4 : alza)];
    braccio(c, -12, sy + 2, hL[0], hL[1], 15, 15, -1); braccio(c, 12, sy + 2, hR[0], hR[1], 15, 15, 1);
    c.strokeStyle = '#5a4a36'; c.lineWidth = 1.4;
    [hL, hR].forEach(function (h, k) { c.beginPath(); c.moveTo(h[0], h[1]); c.lineTo(h[0] + (k ? 6 : -6), h[1] + 10); c.stroke(); c.fillStyle = PELLE; c.beginPath(); c.arc(h[0] + (k ? 6 : -6), h[1] + 11, 2.2, 0, 7); c.fill(); });
  }
  function gong(c, S, s, t) {
    var colpo = s.colpo, sw = Math.sin(t * 7) * 0.05 * s.eco;
    c.strokeStyle = '#0a0b0b'; c.lineWidth = 4; c.beginPath(); c.moveTo(-40, 0); c.lineTo(-40, -118); c.lineTo(40, -118); c.lineTo(40, 0); c.stroke();
    c.save(); c.translate(0, -114); c.rotate(sw); c.translate(0, 52);
    c.strokeStyle = '#0a0b0b'; c.lineWidth = 1; c.beginPath(); c.moveTo(-10, -52); c.lineTo(-10, -30); c.moveTo(10, -52); c.lineTo(10, -30); c.stroke();
    var g = c.createRadialGradient(-6, -6, 2, 0, 0, 32); g.addColorStop(0, '#d8b46a'); g.addColorStop(0.5, BRONZO); g.addColorStop(0.85, '#2c1f10'); g.addColorStop(1, '#6d5230');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 31, 0, 7); c.fill();
    c.fillStyle = '#1a1209'; c.beginPath(); c.arc(0, 0, 12, 0, 7); c.fill();
    if (s.eco > 0.05) { c.strokeStyle = 'rgba(255,220,150,' + (0.7 * s.eco).toFixed(2) + ')'; c.lineWidth = 1.5; for (var k = 0; k < 3; k++) { c.beginPath(); c.arc(0, 0, 14 + k * 6 + (1 - s.eco) * 8, 0, 7); c.stroke(); } }
    c.restore();
    c.save(); c.translate(58, 0); var sy = inPiedi(c, S.respiro, 1, S.P);
    var hx = -16 - 16 * (1 - colpo), hy = -66 + 6 * colpo;
    braccio(c, -12, sy + 2, hx, hy, 15, 15, -1); braccio(c, 12, sy + 2, 12, sy + 30, 15, 15, 1);
    c.strokeStyle = '#5a4a36'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - 14, hy - 2); c.stroke();
    c.fillStyle = '#6a2a20'; c.beginPath(); c.arc(hx - 16, hy - 2, 4, 0, 7); c.fill();
    c.restore();
  }
  function grancassa(c, S, s) {
    var colpo = s.colpo;
    c.strokeStyle = NERO; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-10, -30); c.moveTo(26, 0); c.lineTo(10, -30); c.stroke();
    c.fillStyle = '#2a1a0e'; c.beginPath(); c.ellipse(0, -40, 13, 32, 0, 0, 7); c.fill();
    c.fillStyle = PELLE; c.globalAlpha = 0.9; c.beginPath(); c.ellipse(-6, -40, 26 * 0.36 + 18, 31, 0, 0, 7); c.fill(); c.globalAlpha = 1;
    c.strokeStyle = '#3a2412'; c.lineWidth = 3; c.beginPath(); c.ellipse(-6, -40, 27, 31, 0, 0, 7); c.stroke();
    if (colpo > 0.3) { c.strokeStyle = 'rgba(255,255,255,' + (0.5 * colpo).toFixed(2) + ')'; c.lineWidth = 1; c.beginPath(); c.ellipse(-6, -40, 18 * (1 - colpo) + 6, 22 * (1 - colpo) + 6, 0, 0, 7); c.stroke(); }
    c.save(); c.translate(40, 0); var sy = inPiedi(c, S.respiro, 1, S.P);
    var hx = -26 - 10 * colpo, hy = -60 + 4 * colpo;
    braccio(c, -12, sy + 2, hx, hy, 15, 15, -1); braccio(c, 12, sy + 2, 14, sy + 32, 15, 15, 1);
    c.strokeStyle = '#5a4a36'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - 10, hy + 2); c.stroke(); c.fillStyle = PELLE; c.beginPath(); c.arc(hx - 12, hy + 2, 4, 0, 7); c.fill();
    c.restore();
  }
  function marimba(c, S, s, t, lungo, colore) {
    var L = lungo || 110;
    c.save(); c.translate(0, -8); var sy = inPiedi(c, S.respiro, 0.95, S.P) - 8; c.restore();
    c.fillStyle = '#0b0b0b'; c.fillRect(-L / 2, -36, L, 4); c.fillRect(-L / 2 + 4, -32, 3, 32); c.fillRect(L / 2 - 7, -32, 3, 32);
    for (var k = 0; k < 18; k++) {
      var x = -L / 2 + 3 + k * (L - 6) / 18, h = 12 - k * 0.4;
      var acceso = s.a > 0.2 && caso(k * 3.1 + Math.floor(t * 9)) < s.a * 0.35;
      c.fillStyle = acceso ? '#f2d79a' : (colore || '#7a4a24'); c.fillRect(x, -44, (L - 6) / 18 - 1, h);
    }
    var dx = Math.sin(t * 6.3) * L * 0.25 * s.a, dy = Math.abs(Math.sin(t * 12)) * 4 * s.a;
    braccio(c, -12, sy + 3, -12 + dx, -46 - dy, 15, 15, -1); braccio(c, 12, sy + 3, 12 + dx * 0.7, -46 - (4 * s.a - dy), 15, 15, 1);
  }
  function campane(c, S, s, t) {   // le campane tubolari
    c.strokeStyle = '#0b0b0b'; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-26, -120); c.lineTo(26, -120); c.lineTo(26, 0); c.stroke();
    for (var k = 0; k < 7; k++) {
      var x = -21 + k * 7, l = 90 - k * 6, sw = Math.sin(t * 6 + k) * s.eco * 2;
      c.fillStyle = OTTONE; c.fillRect(x + sw, -116, 4, l);
      c.fillStyle = 'rgba(255,230,170,' + (0.25 + 0.5 * s.eco * caso(k + Math.floor(t * 4))).toFixed(2) + ')'; c.fillRect(x + sw + 1, -114, 1, l - 4);
    }
  }
  function piatti(c, S, s) {
    c.strokeStyle = '#0b0b0b'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -86); c.moveTo(-10, 0); c.lineTo(0, -20); c.lineTo(10, 0); c.stroke();
    var tr = s.colpo * 3;
    c.fillStyle = OTTONE; c.save(); c.translate(0, -88); c.rotate(-0.15 + Math.sin(s.t * 30) * 0.05 * s.colpo); c.beginPath(); c.ellipse(0, 0, 22, 4, 0, 0, 7); c.fill(); c.restore();
    c.save(); c.translate(30, -96); c.rotate(0.12 + Math.sin(s.t * 27) * 0.05 * s.colpo); c.beginPath(); c.ellipse(0, 0, 18, 3.4, 0, 0, 7); c.fill(); c.restore();
    c.strokeStyle = '#0b0b0b'; c.beginPath(); c.moveTo(30, -94); c.lineTo(26, 0); c.stroke();
    if (s.colpo > 0.2) { c.fillStyle = 'rgba(255,240,200,' + (0.5 * s.colpo).toFixed(2) + ')'; c.beginPath(); c.ellipse(0, -88, 26 + tr * 4, 6, 0, 0, 7); c.fill(); }
  }
  function direttore(c, S, D) {   // di spalle, sul podio: dirige il quattro quarti
    c.fillStyle = NERO; c.strokeStyle = NERO; c.lineCap = 'round';
    c.lineWidth = 8; c.beginPath(); c.moveTo(-6, -52); c.lineTo(-7, 0); c.moveTo(6, -52); c.lineTo(7, 0); c.stroke();
    var sy = -96 - S.respiro - D.su * 2;
    c.beginPath(); c.moveTo(-15, sy + 2); c.quadraticCurveTo(-16, sy - 2, -10, sy - 2); c.lineTo(10, sy - 2); c.quadraticCurveTo(16, sy - 2, 15, sy + 2);
    c.lineTo(13, -40); c.lineTo(9, -30); c.lineTo(2, -44); c.lineTo(-2, -44); c.lineTo(-9, -30); c.lineTo(-13, -40); c.closePath(); c.fill();   // il frac con le code
    c.fillRect(-3.5, sy - 7, 7, 7);
    c.beginPath(); c.arc(0, sy - 13, 9, 0, 7); c.fill();
    var rx = 14 + D.x, ry = sy - 6 + D.y, lx = -14 - D.x * 0.55, ly = sy - 2 + D.y * 0.6 - D.su * 10;
    braccio(c, 13, sy + 3, rx + 6, ry, 16, 16, -1);
    braccio(c, -13, sy + 3, lx - 6, ly, 16, 16, 1);
    // la bacchetta
    var ba = -0.9 + D.x * 0.012;
    c.strokeStyle = '#e8e2d4'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(rx + 6, ry); c.lineTo(rx + 6 + Math.cos(ba) * 26, ry + Math.sin(ba) * 26); c.stroke();
  }

  /* ======================= L'ORCHESTRA: chi siede dove ======================= */
  // [x, y del pavimento, scala, tipo, sezione]
  var POSTI = [];
  (function () {
    var i;
    // le percussioni, in fondo
    POSTI.push([640, 786, 0.78, 'timpani'], [790, 786, 0.78, 'campane'], [905, 786, 0.8, 'gong'], [1060, 786, 0.78, 'grancassa'],
      [1180, 786, 0.78, 'marimba'], [1330, 786, 0.76, 'glock'], [1430, 786, 0.78, 'piatti']);
    // le arpe e il pianoforte, a sinistra
    POSTI.push([420, 816, 0.95, 'arpa'], [500, 812, 0.93, 'arpa'], [150, 930, 1.02, 'piano']);
    // i fiati, sul gradone di mezzo
    [640, 710, 780, 850].forEach(function (x) { POSTI.push([x, 830, 0.88, 'corno']); });
    POSTI.push([920, 830, 0.88, 'flauto'], [985, 830, 0.88, 'clarinetto'], [1050, 830, 0.88, 'flauto']);
    POSTI.push([1120, 830, 0.88, 'tromba'], [1185, 830, 0.88, 'tromba'], [1260, 830, 0.88, 'trombone'], [1335, 830, 0.88, 'trombone'], [1420, 830, 0.9, 'tuba']);
    // gli archi: due file, violini e viole a sinistra, violoncelli e contrabbassi a destra
    for (i = 0; i < 5; i++) POSTI.push([470 + i * 78, 908, 0.98, i < 4 ? 'violino' : 'viola']);
    for (i = 0; i < 4; i++) POSTI.push([1060 + i * 82, 908, 0.98, 'violoncello']);
    POSTI.push([1430, 900, 1.0, 'contrabbasso'], [1530, 900, 1.0, 'contrabbasso']);
    for (i = 0; i < 5; i++) POSTI.push([430 + i * 86, 958, 1.06, i < 3 ? 'violino' : 'viola']);
    for (i = 0; i < 4; i++) POSTI.push([1100 + i * 88, 958, 1.06, 'violoncello']);
    POSTI.push([1520, 958, 1.08, 'contrabbasso'], [1620, 950, 1.08, 'contrabbasso'], [1710, 945, 1.06, 'contrabbasso']);
    POSTI.sort(function (a, b) { return a[1] - b[1]; });   // da dietro in avanti
  })();

  /* ======================= LE INQUADRATURE ======================= */
  var INQ = {
    campo: { x: 960, y: 560, z: 1.0, nome: 'campo lungo' },
    mezzo: { x: 960, y: 640, z: 1.32, nome: 'la sala' },
    schermo: { x: 960, y: 471, z: 1.66, nome: 'lo schermo' },
    bocca: { x: 960, y: 460, z: 2.5, nome: 'la bocca' },
    violini: { x: 600, y: 905, z: 3.3, nome: 'i violini' },
    celli: { x: 1240, y: 905, z: 3.2, nome: 'i violoncelli' },
    bassi: { x: 1600, y: 895, z: 3.2, nome: 'i contrabbassi' },
    ottoni: { x: 1250, y: 795, z: 3.6, nome: 'gli ottoni' },
    corni: { x: 760, y: 795, z: 3.6, nome: 'i corni' },
    legni: { x: 990, y: 792, z: 4.2, nome: 'i legni' },
    percussioni: { x: 760, y: 735, z: 3.0, nome: 'i timpani' },
    gong: { x: 960, y: 720, z: 3.6, nome: 'il gong' },
    arpe: { x: 440, y: 800, z: 3.2, nome: 'le arpe' },
    piano: { x: 240, y: 880, z: 3.0, nome: 'il pianoforte' },
    direttore: { x: 960, y: 880, z: 3.0, nome: 'il direttore' },
    spalle: { x: 960, y: 760, z: 2.05, nome: 'dietro il direttore' },
    panArchi: { x: 560, y: 905, z: 2.9, nome: 'carrello sugli archi', pan: [560, 1480] },
    panFiati: { x: 660, y: 800, z: 3.2, nome: 'carrello sui fiati', pan: [660, 1420] },
    gru: { x: 960, y: 560, z: 1.0, nome: 'la gru (dalla sala allo schermo)', gru: 'schermo' }
  };
  var PESI = {   // per sezione: quanto spesso esce ogni inquadratura, e per quanti battiti
    intro: { b: [4, 8], w: { gru: 3, campo: 2, mezzo: 2, panArchi: 1.5, arpe: 1, spalle: 1.5 } },
    strofa: { b: [4, 6], w: { schermo: 3, spalle: 2, panArchi: 1.5, violini: 1.5, celli: 1.2, arpe: 1, direttore: 1, mezzo: 1.5, corni: 1, legni: 0.8, piano: 0.8 } },
    build: { b: [2, 2], w: { schermo: 2, percussioni: 2, direttore: 2, spalle: 2, ottoni: 1, violini: 1 } },
    drop: { b: [2, 2], w: { schermo: 3.5, ottoni: 2, percussioni: 2, bassi: 2, celli: 1.2, gong: 1, campo: 1.5, spalle: 1.5, direttore: 1, violini: 1, panFiati: 0.8 } },
    'break': { b: [6, 8], w: { schermo: 2, mezzo: 2, arpe: 2, panArchi: 2, gru: 1.5, piano: 1, spalle: 1 } },
    rit: { b: [2, 4], w: { schermo: 3.5, ottoni: 1.5, violini: 1.5, campo: 1.5, corni: 1, direttore: 1, spalle: 1.5, panFiati: 1 } },
    fine: { b: [16, 16], w: { gru: 1 } }
  };
  var LEGAME = { bassi: 'basso', celli: 'basso', percussioni: 'colpi', gong: 'colpi', violini: 'acuti', arpe: 'acuti', legni: 'acuti', piano: 'acuti', ottoni: 'medi', corni: 'medi', schermo: 'voce', panArchi: 'acuti', panFiati: 'medi' };
  var CALMI = { intro: 1, strofa: 1, 'break': 1, fine: 1 };   // qui fra un'inquadratura e l'altra spesso la camera si muove, invece di tagliare

  /* ======================= IL MOTORE ======================= */
  function crea() {
    var S0 = sfondo(), BG = S0.bg, FG = S0.fg, LUCE = mascheraLuce();
    // lo sfondo sfocato: nei primi piani la sala dietro va fuori fuoco, come con un obiettivo vero
    var BGb = tela(WW * 0.75, WH * 0.75), bgx = BGb.getContext('2d'); bgx.filter = 'blur(5px)'; bgx.drawImage(BG, 0, 0, BGb.width, BGb.height); bgx.filter = 'none';
    // il pubblico in primo piano: due file di teste, sfocate, davanti al palco
    var PUB = tela(2400, 260), pbx = PUB.getContext('2d');
    (function () {
      pbx.filter = 'blur(4px)'; pbx.fillStyle = '#010101';
      for (var fila = 0; fila < 2; fila++) {
        var y0 = fila ? 150 : 70, s = fila ? 1.5 : 1.05;
        for (var x = 20; x < 2400; x += (52 + caso(x * 0.7 + fila) * 30) * s) {
          var hx = x + (caso(x + fila * 3) - 0.5) * 20, hy = y0 + (caso(x * 1.3 + fila) - 0.5) * 16;
          pbx.beginPath(); pbx.ellipse(hx, hy, 15 * s, 19 * s, 0, 0, 7); pbx.fill();                                  // la testa
          pbx.beginPath(); pbx.ellipse(hx, hy + 55 * s, 42 * s, 38 * s, 0, Math.PI, 0); pbx.fill(); pbx.fillRect(hx - 42 * s, hy + 55 * s, 84 * s, 120);   // le spalle
        }
      }
      pbx.filter = 'none';
    })();
    var FARI = [[420, -60, 0.0], [960, -90, 2.1], [1500, -60, 4.2]];   // i fari dall'alto: da dove vengono, e la fase della loro danza
    var tint = tela(480, 270), tx = tint.getContext('2d');
    var piccolo = tela(8, 8), px = piccolo.getContext('2d', { willReadFrequently: true });
    var sag = null, sx = null, bordo = null, bx = null, Wc = 0, Hc = 0;
    var col = [80, 200, 120], lum = 0.5, fot = 0;
    var cam = { x: 960, y: 560, z: 1 }, shot = { k: 'campo', t0: -99, len: 8, d: { x: 0, y: 0, z: 0 }, mov: 0 }, prima = '', forzata = null, auto = true;
    var fasi = { violini: 0, viole: 0, celli: 0, bassi: 0, slide: 0 }, inv = { basso: 0, medi: 0, acuti: 0, colpi: 0, voce: 0 }, eco = { gong: 0, campane: 0 }, tPrima = 0, voceCam = 0, silenzio = 99;
    var tipoPrima = '', tipoInizio = 0;
    var polvere = []; for (var i = 0; i < 70; i++) polvere.push([caso(i * 1.3) * WW, 200 + caso(i * 2.7) * 760, 0.5 + caso(i * 4.1) * 1.6, caso(i * 5.3) * 6.28]);
    function tele(W, H) { if (W === Wc && H === Hc) return; Wc = W; Hc = H; sag = tela(W, H); sx = sag.getContext('2d'); bordo = tela(W, H); bx = bordo.getContext('2d'); }
    function base(W, H) { return Math.max(W / WW, H / WH); }
    function vista(W, H, cx, cy, z) {   // la camera non esce mai dalla sala
      var k = base(W, H) * z, hw = W / (2 * k), hh = H / (2 * k);
      cx = Math.max(hw, Math.min(WW - hw, cx)); cy = Math.max(hh, Math.min(WH - hh, cy));
      return { k: k, cx: cx, cy: cy };
    }
    function scegli(tipo, A, t) {
      var P = PESI[tipo] || PESI.strofa, tot = 0, cand = [];
      for (var k in P.w) {
        if (k === prima) continue;
        var w = P.w[k], leg = LEGAME[k]; if (leg) w *= 0.6 + 1.6 * (inv[leg] || 0);
        cand.push([k, w]); tot += w;
      }
      var r = Math.random() * tot; for (var j = 0; j < cand.length; j++) { r -= cand[j][1]; if (r <= 0) return { k: cand[j][0], len: P.b[0] + Math.floor(Math.random() * (P.b[1] - P.b[0] + 1)) }; }
      return { k: 'schermo', len: 4 };
    }
    function taglia(k, t, len, mov, morbido) {
      prima = shot.k; shot = { k: k, t0: t, len: len, mov: mov == null ? Math.floor(Math.random() * 4) : mov, d: { x: (Math.random() - 0.5) * 40, y: (Math.random() - 0.5) * 20, z: 0 }, vel: morbido ? 0.9 : 3, verso: Math.random() < 0.5 ? 1 : -1 };
      var I = INQ[k];
      if (!morbido) { var p0 = partenza(I, shot); cam.x = p0.x; cam.y = p0.y; cam.z = p0.z; }
    }
    // dove sta la camera, per un'inquadratura, a q (0..1) della sua durata: le panoramiche scorrono, la gru scende verso lo schermo
    function partenza(I, sh) { return punto(I, sh, 0); }
    function punto(I, sh, q) {
      if (I.pan) { var a = sh.verso > 0 ? I.pan[0] : I.pan[1], b = sh.verso > 0 ? I.pan[1] : I.pan[0]; return { x: lerp(a, b, liscio(q)), y: I.y + sh.d.y * 0.3, z: I.z }; }
      if (I.gru) { var J = INQ[I.gru], e = liscio(q); return { x: lerp(I.x, J.x, e), y: lerp(I.y, J.y, e), z: lerp(I.z, J.z * 0.98, e) }; }
      return { x: I.x + sh.d.x, y: I.y + sh.d.y, z: I.z };
    }
    var E = {};
    E.INQ = INQ;
    E.inquadra = function (k) { if (k === 'auto' || !k) { forzata = null; auto = true; return; } if (INQ[k]) { forzata = k; auto = false; taglia(k, tPrima, 999, 0); } };
    E.automatica = function () { return auto; };
    E.inquadraturaOra = function () { return shot.k; };
    // dove sta lo schermo nel fotogramma (in pixel della tela): ci si appoggia sopra un video di YouTube
    E.rettSchermo = function () { var v = E.vista; if (!v) return null; function X(x) { return (x - v.cx) * v.k + v.W / 2; } function Y(y) { return (y - v.cy) * v.k + v.H / 2; } return [X(SCR.x0), Y(SCR.y0), X(SCR.x1), Y(SCR.y1)]; };
    /* S: { t, beat, fase (battiti dall'inizio), Fx, tipo (sezione), modo ('musica'|'voce'), suona (bool), parla (0..1), taglio (bool) } */
    E.disegna = function (o, scr, S) {
      var W = o.canvas.width, H = o.canvas.height; tele(W, H);
      var t = S.t, dt = Math.max(0, Math.min(0.1, t - tPrima)); if (t < tPrima - 0.5) dt = 0; tPrima = t;
      var Fx = S.Fx || {}, suona = S.suona && S.modo !== 'voce';
      // quanto suona ogni famiglia (si alza svelto, scende piano)
      var mira = { basso: suona ? Math.max(Fx.basso || 0, (Fx.bassi || 0) * 0.8) : 0, medi: suona ? Math.max(Fx.voce || 0, Fx.nota || 0) * 0.9 + (Fx.energia || 0) * 0.3 : 0, acuti: suona ? Math.max(Fx.synth || 0, Fx.alti || 0) * 0.8 + (Fx.voce || 0) * 0.3 : 0, colpi: suona ? Math.max(Fx.cassa || 0, Fx.rullante || 0, Fx.batteria || 0) : 0, voce: Math.max(Fx.voce || 0, Fx.nota || 0) };
      for (var q in mira) { var v = Math.min(1, mira[q]); inv[q] += (v - inv[q]) * Math.min(1, dt * (v > inv[q] ? 12 : 2.5)); }
      if (suona && (Fx.cassa || 0) > 0.85 && Math.random() < 0.08) eco.gong = 1;
      if (suona && (Fx.rullante || 0) > 0.7) eco.campane = Math.max(eco.campane, 0.7);
      eco.gong *= Math.pow(0.4, dt); eco.campane *= Math.pow(0.3, dt);
      fasi.violini += dt * Math.PI * 2 * (0.25 + 1.3 * inv.acuti); fasi.viole += dt * Math.PI * 2 * (0.25 + 1.1 * inv.medi);
      fasi.celli += dt * Math.PI * 2 * (0.2 + 1.0 * Math.max(inv.basso, inv.medi * 0.6)); fasi.bassi += dt * Math.PI * 2 * (0.15 + 0.8 * inv.basso);
      fasi.slide += dt * (0.4 + 2 * inv.medi);
      // il colore dello schermo, per la luce sulla sala
      if (scr && fot++ % 3 === 0) {
        px.drawImage(scr, 0, 0, 8, 8); var d = px.getImageData(0, 0, 8, 8).data, r = 0, g = 0, b = 0;
        for (var j = 0; j < d.length; j += 4) { r += d[j]; g += d[j + 1]; b += d[j + 2]; }
        r /= 64; g /= 64; b /= 64; var m = Math.max(r, g, b, 1); lum += ((r + g + b) / 765 - lum) * 0.3;
        col = [lerp(col[0], r / m * 255, 0.3), lerp(col[1], g / m * 255, 0.3), lerp(col[2], b / m * 255, 0.3)];
      }
      /* ---- la regia ---- */
      var fase = S.fase || 0, beat = S.beat || 0.5;
      if (S.modo === 'voce') {
        // la voce: quando parli la camera entra nello schermo fino alla bocca, quando taci torna indietro piano
        var parla = S.parla || 0; if (parla > 0.15) silenzio = 0; else silenzio += dt;
        var dove = forzata ? INQ[forzata] : parla > 0.15 || silenzio < 1.2 ? INQ.bocca : silenzio < 7 ? INQ.schermo : INQ.mezzo;
        var vel = dove === INQ.bocca ? 1.8 : 0.45;
        voceCam = Math.min(1, dt * vel);
        cam.x += (dove.x - cam.x) * voceCam; cam.y += (dove.y - cam.y) * voceCam; cam.z += (dove.z * (1 + 0.04 * parla) - cam.z) * voceCam;
        shot.k = forzata || (dove === INQ.bocca ? 'bocca' : dove === INQ.schermo ? 'schermo' : 'mezzo');
      } else {
        var dur = (t - shot.t0) / (S.suona ? beat : 0.5);
        if (S.tipo !== tipoPrima) { tipoInizio = t; tipoPrima = S.tipo; }
        if (forzata) { if (shot.k !== forzata) taglia(forzata, t, 999, 0); }
        else if (S.tipo === 'build' && !S.ferma && t - tipoInizio < 0.1 && shot.k !== 'gru') {
          taglia('gru', t, 16, 0, true);   // il build: la camera sale lenta dalla sala allo schermo, fino al drop
        } else if (S.tipo === 'drop' && S.dropInizia) {
          taglia('campo', t, 4, 1);         // il drop: tutta la sala, di colpo
        } else if (shot.k === 'gru' && shot.len === 16 && S.tipo !== 'build' && S.tipo !== 'intro' && dur > 1) {
          var sc0 = scegli(S.tipo, null, t); taglia(sc0.k, t, sc0.len);   // finito il build la gru non resta appesa
        } else if (t < shot.t0 || dur >= shot.len + 2 || dur > 16 || (dur >= shot.len && ((Fx.cassa || 0) > 0.6 || CALMI[S.tipo])) || (S.taglio && dur >= 1.5 && Math.random() < 0.3)) {
          if (!(S.tipo === 'build' && shot.k === 'gru' && dur < 32)) {
            var sc = scegli(S.tipo, null, t);
            taglia(sc.k, t, sc.len, null, CALMI[S.tipo] && Math.random() < 0.45);
          }
        }
        // dentro l'inquadratura: la camera non sta mai ferma (carrello avanti, indietro, panoramica, gru)
        var I = INQ[shot.k], qd = (t - shot.t0), mv = shot.mov;
        var lung = shot.k === 'gru' && S.tipo === 'build' ? Math.max(4, beat * 16) : Math.max(1, shot.len * beat);
        var pt = punto(I, shot, cl(qd / lung));
        var tz = pt.z * (I.pan || I.gru ? 1 : mv === 1 ? 1 + qd * 0.012 : mv === 2 ? 1.05 - Math.min(0.05, qd * 0.008) : 1 + 0.004 * qd);
        var tx2 = pt.x + (mv === 3 && !I.pan ? Math.sin(qd * 0.25) * 60 / I.z : 0), ty2 = pt.y;
        var vv = Math.min(1, dt * (shot.vel || 3));
        cam.x += (tx2 - cam.x) * vv; cam.y += (ty2 - cam.y) * vv; cam.z += (tz - cam.z) * vv;
      }
      var scossa = suona ? (Fx.cassa || 0) * (S.tipo === 'drop' ? 3 : 1) : 0;
      var V = vista(W, H, cam.x + (caso(t * 31) - 0.5) * scossa, cam.y + (caso(t * 17) - 0.5) * scossa, cam.z), k = V.k;
      function mondo(c) { c.setTransform(k, 0, 0, k, W / 2 - V.cx * k, H / 2 - V.cy * k); }
      E.vista = { k: k, cx: V.cx, cy: V.cy, W: W, H: H };

      /* ---- 1 · la sala ---- */
      o.save(); o.globalAlpha = 1; o.globalCompositeOperation = 'source-over'; o.filter = 'none';
      o.fillStyle = '#000'; o.fillRect(0, 0, W, H);
      mondo(o);
      var sfoca = cam.z > 2.35 && S.modo !== 'voce';
      if (sfoca) { o.drawImage(BGb, 0, 0, WW, WH); o.fillStyle = 'rgba(0,0,0,.25)'; o.fillRect(0, 0, WW, WH); }
      else o.drawImage(BG, 0, 0, WW, WH);
      /* ---- 2 · lo schermo: un poco curvo, a strisce ---- */
      var sw = SCR.x1 - SCR.x0, shh = SCR.y1 - SCR.y0;
      o.fillStyle = '#000'; o.fillRect(SCR.x0 - 8, SCR.y0 - 10, sw + 16, shh + 20);
      if (scr) {
        var aw = scr.width, ah = scr.height, rs = Math.min(sw / aw, shh / ah), cw = aw * rs, ch = ah * rs, ox = SCR.x0 + (sw - cw) / 2, oy = SCR.y0 + (shh - ch) / 2;
        var N = 24;
        for (var s2 = 0; s2 < N; s2++) {
          var q0 = s2 / N, u = (q0 + 0.5 / N) * 2 - 1, curva = 10 * u * u;
          o.drawImage(scr, aw * q0, 0, aw / N + 0.5, ah, ox + cw * q0, oy - curva, cw / N + 0.6, ch + curva * 1.4);
        }
        o.fillStyle = 'rgba(255,255,255,0.025)'; o.fillRect(SCR.x0, SCR.y0, sw, shh * 0.5);
      }
      o.strokeStyle = '#020303'; o.lineWidth = 7; o.beginPath(); o.moveTo(SCR.x0 - 2, SCR.y0 - 14); o.quadraticCurveTo(960, SCR.y0 + 6, SCR.x1 + 2, SCR.y0 - 14); o.stroke();
      o.strokeStyle = 'rgba(160,200,175,.25)'; o.lineWidth = 1.2; o.beginPath(); o.moveTo(SCR.x0, SCR.y0 - 10); o.quadraticCurveTo(960, SCR.y0 + 9, SCR.x1, SCR.y0 - 10); o.stroke();
      /* ---- 3 · la luce dello schermo sulla sala ---- */
      tx.globalCompositeOperation = 'copy'; tx.drawImage(LUCE, 0, 0); tx.globalCompositeOperation = 'source-in';
      tx.fillStyle = 'rgb(' + col.map(Math.round).join(',') + ')'; tx.fillRect(0, 0, 480, 270); tx.globalCompositeOperation = 'source-over';
      o.globalCompositeOperation = 'screen'; o.globalAlpha = Math.min(0.85, 0.2 + 0.9 * lum); o.drawImage(tint, 0, 0, WW, WH);
      o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
      // I FARI: tre coni di luce dall'alto che scendono sull'orchestra e danzano piano; battono coi bassi.
      // Nei primi piani una pozza di luce sta sulla sezione inquadrata (cosi' le sagome staccano)
      if (S.modo !== 'voce') {
        o.globalCompositeOperation = 'lighter';
        var forza = (0.035 + 0.075 * Math.max(inv.basso, inv.colpi * 0.8) + (S.tipo === 'drop' ? 0.03 : 0)) * (sfoca ? 0.6 : 1);
        var cc = col.map(function (v) { return Math.round(150 + v * 0.4); }).join(',');
        FARI.forEach(function (F, n) {
          var mx = F[0] + Math.sin(t * 0.21 + F[2]) * 260, my = 880, lw = 150 + 40 * Math.sin(t * 0.33 + F[2]);
          var gfa = o.createLinearGradient(F[0], F[1], mx, my); gfa.addColorStop(0, 'rgba(' + cc + ',' + (forza * 1.4).toFixed(3) + ')'); gfa.addColorStop(1, 'rgba(' + cc + ',' + (forza * 0.35).toFixed(3) + ')');
          o.fillStyle = gfa; o.beginPath(); o.moveTo(F[0] - 14, F[1]); o.lineTo(F[0] + 14, F[1]); o.lineTo(mx + lw, my); o.lineTo(mx - lw, my); o.closePath(); o.fill();
          var gp2 = o.createRadialGradient(mx, my, 10, mx, my, lw * 1.3); gp2.addColorStop(0, 'rgba(' + cc + ',' + (forza * 1.3).toFixed(3) + ')'); gp2.addColorStop(1, 'rgba(' + cc + ',0)');
          o.fillStyle = gp2; o.beginPath(); o.ellipse(mx, my, lw * 1.3, lw * 0.28, 0, 0, 7); o.fill();
        });
        var IQ = INQ[shot.k];
        if (IQ && IQ.z > 2.3 && !IQ.gru) {
          var px2 = cam.x, py2 = IQ.y + 10, gq2 = o.createRadialGradient(px2, py2, 10, px2, py2, 200);
          gq2.addColorStop(0, 'rgba(' + cc + ',.13)'); gq2.addColorStop(1, 'rgba(' + cc + ',0)'); o.fillStyle = gq2; o.beginPath(); o.ellipse(px2, py2, 210, 70, 0, 0, 7); o.fill();
        }
        o.globalCompositeOperation = 'source-over';
      }
      // le fiamme delle candele
      FIAMME.forEach(function (f, n) {
        var fl = 0.75 + 0.25 * Math.sin(t * 9 + n * 2.3) * caso(n + Math.floor(t * 7)), r2 = 2.4 * f[2];
        var gl = o.createRadialGradient(f[0], f[1], 0, f[0], f[1], 16 * f[2]); gl.addColorStop(0, 'rgba(255,190,110,' + (0.35 * fl).toFixed(2) + ')'); gl.addColorStop(1, 'rgba(255,150,60,0)');
        o.fillStyle = gl; o.fillRect(f[0] - 16 * f[2], f[1] - 16 * f[2], 32 * f[2], 32 * f[2]);
        o.fillStyle = 'rgba(255,225,170,' + fl.toFixed(2) + ')'; o.beginPath(); o.ellipse(f[0], f[1], r2 * 0.6, r2 * 1.4 * fl, 0, 0, 7); o.fill();
      });
      o.restore();

      /* ---- 4 · l'orchestra: le sagome su una tela a parte (poi il bordo di luce) ---- */
      sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, W, H); mondo(sx);
      var bar = (fase % 4 + 4) % 4, nb = Math.floor(bar), qb = bar - nb;
      var PAT = [[0, 20], [-24, 10], [26, 10], [2, -16]];
      var p0 = PAT[(nb + 3) % 4], p1 = PAT[nb], e = liscio(Math.min(1, qb * 2.2)), rimb = Math.sin(Math.min(1, qb * 2.2) * Math.PI) * -4;
      var amp = suona ? 0.4 + 0.8 * Math.max(inv.colpi, inv.medi, inv.basso) : 0.08;
      var D = { x: lerp(p0[0], p1[0], e) * amp, y: (lerp(p0[1], p1[1], e) + rimb) * amp, su: suona ? Math.max(0, (Fx.tens || 0)) : 0 };
      var resp = Math.sin(t * 1.6) * 0.6;
      for (i = 0; i < POSTI.length; i++) {
        var P = POSTI[i], ty = P[3], z = P[2], semeP = i * 0.37, St = { respiro: resp * (0.6 + caso(i) * 0.6), z: 1, P: chi(i) };
        // il busto ondeggia: gli archi con la frase, i fiati si tirano indietro quando suonano forte, tutti un poco verso il direttore
        var verso = (960 - P[0]) / 960 * 0.035, fa = /violin|viola/.test(ty) ? inv.acuti : /cello|contrab/.test(ty) ? inv.basso : /tromb|corno|tuba/.test(ty) ? inv.medi : inv.colpi;
        ONDA = suona ? verso * (0.4 + fa) + Math.sin(t * 1.7 + i * 1.3 + (fasi.violini + fasi.celli) * 0.15) * 0.06 * fa - (/tromb|tuba/.test(ty) ? 0.05 * fa : 0) : verso * 0.3 + Math.sin(t * 0.6 + i) * 0.008;
        if (/violino|viola|violoncello/.test(ty)) { sx.save(); sx.translate(P[0], P[1]); sx.scale(z, z); leggio(sx, ty === 'violoncello' ? 26 : 24, 5); sx.restore(); }
        sx.save(); sx.translate(P[0], P[1]); sx.scale(z, z);
        if (ty === 'violino' || ty === 'viola') { var fv = ty === 'viola' ? fasi.viole : fasi.violini, av = ty === 'viola' ? inv.medi : inv.acuti; violino(sx, St, Math.sin(fv + semeP * 0.15), { a: av, z: ty === 'viola' ? 1.15 : 1 }); }
        else if (ty === 'violoncello') violoncello(sx, St, Math.sin(fasi.celli + semeP * 0.1), { a: Math.max(inv.basso, inv.medi * 0.6) });
        else if (ty === 'contrabbasso') violoncello(sx, St, Math.sin(fasi.bassi + semeP * 0.1), { a: inv.basso }, true);
        else if (ty === 'corno') corno(sx, St, { a: inv.medi });
        else if (ty === 'tromba' || ty === 'trombone' || ty === 'tuba' || ty === 'flauto' || ty === 'clarinetto') tromba(sx, St, { a: ty === 'tuba' ? inv.basso : ty === 'flauto' ? inv.acuti : inv.medi, slide: 0.5 + 0.5 * Math.sin(fasi.slide * 3 + i), lampo: 0.5 + 0.5 * Math.sin(t * 20 + i) }, ty);
        else if (ty === 'arpa') arpa(sx, St, { a: inv.acuti }, t, i);
        else if (ty === 'piano') pianista(sx, St, { a: Math.max(inv.acuti, inv.medi) }, t + i);
        else if (ty === 'timpani') timpanista(sx, St, { colpo: suona ? Math.max(Fx.cassa || 0, inv.basso * 0.4) : 0 }, t);
        else if (ty === 'gong') gong(sx, St, { colpo: Math.max(0, eco.gong - 0.6) * 2.5, eco: eco.gong }, t);
        else if (ty === 'grancassa') grancassa(sx, St, { colpo: suona ? Fx.cassa || 0 : 0 });
        else if (ty === 'marimba') marimba(sx, St, { a: inv.acuti }, t + 1);
        else if (ty === 'glock') marimba(sx, St, { a: inv.acuti * 0.8 }, t * 1.3 + 4, 86, '#a9a28a');
        else if (ty === 'campane') campane(sx, St, { eco: eco.campane }, t);
        else if (ty === 'piatti') piatti(sx, St, { colpo: suona ? Fx.rullante || 0 : 0, t: t });
        sx.restore();
      }
      ONDA = 0;
      sx.save(); sx.translate(960, 944); sx.scale(1.14, 1.14); direttore(sx, { respiro: resp }, D); sx.restore();
      // il bordo di luce: la sagoma colorata dallo schermo, spostata verso l'alto, dietro la sagoma nera
      bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = 'copy'; bx.drawImage(sag, 0, 0);
      bx.globalCompositeOperation = 'source-in'; bx.fillStyle = 'rgb(' + col.map(function (v) { return Math.round(110 + v * 0.55); }).join(',') + ')'; bx.fillRect(0, 0, W, H);
      bx.globalCompositeOperation = 'source-over';
      o.save(); o.globalAlpha = 0.35 + 0.5 * lum; var off = Math.max(1, k * 1.1);
      o.drawImage(bordo, 0, -off); o.globalAlpha = 0.25 + 0.3 * lum; o.drawImage(bordo, -off * 0.7, -off * 0.4); o.drawImage(bordo, off * 0.7, -off * 0.4);
      o.globalAlpha = 1; o.drawImage(sag, 0, 0); o.restore();

      /* ---- 5 · davanti: le balaustre, la polvere nella luce, il velo ---- */
      o.save(); mondo(o); o.drawImage(FG, 0, 0, WW, WH);
      if (cam.z < 1.75 && S.modo !== 'voce') {   // il pubblico: piu' vicino della sala, si muove di piu' (parallasse) e balla un poco col battito
        var px3 = -240 + (cam.x - 960) * -0.35, bob = (suona ? inv.colpi * 6 : 0) + Math.sin(t * 2.2) * 1.5;
        o.globalAlpha = 0.97; o.drawImage(PUB, px3, 1000 - bob + (cam.y - 560) * 0.15, 2400, 260); o.globalAlpha = 1;
      }
      o.fillStyle = 'rgba(' + col.map(function (v) { return Math.round(160 + v * 0.35); }).join(',') + ',1)';
      polvere.forEach(function (p, n) {
        var x = (p[0] + t * 6 * p[2] + Math.sin(t * 0.3 + p[3]) * 20) % WW, y = p[1] + Math.sin(t * 0.4 + p[3]) * 14;
        var vicino = x > SCR.x0 - 200 && x < SCR.x1 + 200 ? 1 : 0.3;
        o.globalAlpha = (0.08 + 0.25 * lum) * vicino * (0.5 + 0.5 * Math.sin(t + n)); o.beginPath(); o.arc(x, y, p[2], 0, 7); o.fill();
      });
      o.restore();
      o.save(); o.globalAlpha = 1;
      var vg = o.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.72);
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)'); o.fillStyle = vg; o.fillRect(0, 0, W, H);
      o.restore();
    };
    return E;
  }
  window.Sala = { crea: crea, INQ: INQ };
})();
