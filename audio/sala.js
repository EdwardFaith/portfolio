/* ============================================================
   LA SALA — l'orchestra nella cattedrale (ridisegnata).
   La cattedrale gotica e' disegnata a codice: le volte, le colonne a
   fascio, i rosoni, le vetrate, i gargoyle, i lampadari. Al centro lo
   schermo grande: dentro ci va il montaggio, uno spot, o la bocca di
   Radio KaOsS.
   Sotto lo schermo il PALCO, tutto di legno scuro e lucido (ci si
   specchia lo schermo), a tre livelli:
     in alto      le percussioni (timpani, campane, gong, grancassa,
                  marimba, glockenspiel, piatti)
     in mezzo     le arpe, i corni, i legni, le trombe, i tromboni, la tuba
     il piano     gli archi a semicerchio attorno al direttore: i primi
                  e i secondi violini a sinistra, i violoncelli e le viole
                  a destra, i contrabbassi in fondo a destra; il
                  pianoforte a coda in fondo a sinistra
   Nessuno sta nel vuoto: ognuno ha la sua pedana, la sua sedia, il suo
   leggio con la lampadina (che gli accende il viso e le mani).
   I musicisti sono persone: il frac e la camicia, i vestiti lunghi, i
   capelli, le mani, il viso; e suonano davvero, ognuno con la sua parte
   del suono:
     bassi        contrabbassi, violoncelli, timpani, tuba
     medi (voce)  viole, corni, tromboni, legni
     acuti        violini, arpe, flauti, marimba
     colpi        timpani, gong, grancassa, piatti
   Sopra c'e' la regia: le inquadrature come una ripresa televisiva,
   tagliate SUL BATTERE (nelle parti calme sull'inizio della battuta),
   scelte secondo chi suona di piu', alternando campi larghi e primi
   piani; nel drop i tagli stretti e le frustate, nelle parti calme le
   dissolvenze e i movimenti lenti; il "solista" va a cercare il
   musicista che si sente di piu'.
   Il mondo e' largo 1920 x 1080; la camera ci si muove dentro.
   ============================================================ */
(function () {
  'use strict';
  var WW = 1920, WH = 1080, SC = 2.2;
  var SCR = { x0: 400, x1: 1520, y0: 96, y1: 726 };     // lo schermo, nel mondo (16:9)
  // il palco: le tre pedane [y dietro, y davanti, x dietro sinistra, x dietro destra, x davanti sinistra, x davanti destra, altezza della faccia]
  var PED3 = [714, 744, 470, 1450, 455, 1465, 24];
  var PED2 = [768, 804, 425, 1495, 405, 1515, 24];
  var PED1 = [828, 980, 300, 1620, 255, 1665, 18];
  // la palette dell'orchestra: nero e rosso; il giallo (gli ottoni) e il verde (la pietra) poco; il bianco pochissimo
  var NERO = '#070606', FRAC = '#0b0a0a', FRAC2 = '#241010', CAMICIA = '#7d7672', LEGNO = '#5a0b08', LEGNO2 = '#c4211c', LEGNO3 = '#160303', OTTONE = '#9a7a22', OTTONE2 = '#e8cc5a', OTTONE3 = '#3a2a08', BRONZO = '#6a5418', ARGENTO = '#8f8f8a', PELLE_T = '#9e9890';
  var PELLI = ['#3a1512', '#2c0f0d', '#4a1a17', '#22100e', '#521d19', '#331311', '#1f0b0a'];
  var CHIOME = ['#050404', '#0b0606', '#160707', '#3a3836', '#080505', '#120808', '#2a0907'];
  function caso(n) { var v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }
  function tela(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function lerp(a, b, q) { return a + (b - a) * q; }
  function liscio(x) { x = cl(x); return x * x * (3 - 2 * x); }
  function pedX(P, y, lato) { var q = (y - P[0]) / (P[1] - P[0]); return lato < 0 ? lerp(P[2], P[4], q) : lerp(P[3], P[5], q); }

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
  function quadrilobo(c, x, y, r, luce, vetro) {
    c.save(); c.translate(x, y);
    if (vetro) {   // la vetrata: i lobi di vetro colorato, appena accesi
      var cols = ['rgba(160,20,22,.6)', 'rgba(30,90,50,.4)', 'rgba(160,20,22,.6)', 'rgba(30,90,50,.4)'];
      for (var v = 0; v < 4; v++) { var av = v * Math.PI / 2 + Math.PI / 4; c.fillStyle = cols[v]; c.beginPath(); c.arc(Math.cos(av) * r * 0.42, Math.sin(av) * r * 0.42, r * 0.36, 0, 7); c.fill(); }
      c.fillStyle = 'rgba(200,40,30,.6)'; c.beginPath(); c.arc(0, 0, r * 0.2, 0, 7); c.fill();
    }
    c.lineWidth = r * 0.16; c.strokeStyle = luce; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke();
    if (!vetro) { c.fillStyle = '#040605'; for (var k = 0; k < 4; k++) { var a = k * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.arc(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42, r * 0.36, 0, 7); c.fill(); } c.beginPath(); c.arc(0, 0, r * 0.2, 0, 7); c.fill(); }
    c.lineWidth = r * 0.05; c.strokeStyle = luce;
    for (var k2 = 0; k2 < 4; k2++) { var a2 = k2 * Math.PI / 2 + Math.PI / 4; c.beginPath(); c.arc(Math.cos(a2) * r * 0.42, Math.sin(a2) * r * 0.42, r * 0.36, 0, 7); c.stroke(); }
    c.restore();
  }
  function fusto(c, x, w, y0, y1, verso) {   // un fusto di colonna: la luce dello schermo lo prende dal lato interno
    var g = c.createLinearGradient(x, 0, x + w, 0);
    var chiaro = 'rgba(62,78,69,1)', medio = 'rgba(22,29,26,1)', scuro = 'rgba(6,8,7,1)';
    if (verso > 0) { g.addColorStop(0, scuro); g.addColorStop(0.55, medio); g.addColorStop(0.9, chiaro); g.addColorStop(1, medio); }
    else { g.addColorStop(0, medio); g.addColorStop(0.1, chiaro); g.addColorStop(0.45, medio); g.addColorStop(1, scuro); }
    c.fillStyle = g; c.fillRect(x, y0, w, y1 - y0);
  }
  function capitello(c, x, w, y) {
    c.fillStyle = '#1e2723'; c.fillRect(x - 10, y - 12, w + 20, 12);
    c.fillStyle = '#2b3631'; c.beginPath(); c.moveTo(x - 8, y); c.lineTo(x + w + 8, y); c.lineTo(x + w, y + 30); c.lineTo(x, y + 30); c.closePath(); c.fill();
    c.fillStyle = '#121816';
    for (var k = 0; k < 5; k++) { var xx = x + w * (k + 0.5) / 5; c.beginPath(); c.ellipse(xx, y + 14, w / 12, 11, 0, 0, 7); c.fill(); }
    c.fillStyle = '#1e2723'; c.fillRect(x - 2, y + 30, w + 4, 5);
  }
  function gargoyle(c, x, y, s, verso) {
    c.save(); c.translate(x, y); c.scale(s * verso, s);
    c.fillStyle = '#1b2420'; c.fillRect(-26, 40, 52, 18);
    c.fillStyle = '#0b0f0d';
    c.beginPath(); c.moveTo(-18, 40); c.quadraticCurveTo(-24, 10, -10, -6); c.quadraticCurveTo(0, -14, 12, -4); c.quadraticCurveTo(24, 8, 20, 40); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-6, -4); c.quadraticCurveTo(-30, -40, -44, -10); c.quadraticCurveTo(-36, -2, -24, 6); c.closePath(); c.fill();
    c.beginPath(); c.arc(14, -12, 11, 0, 7); c.fill();
    c.beginPath(); c.moveTo(8, -20); c.lineTo(4, -34); c.lineTo(13, -22); c.fill(); c.beginPath(); c.moveTo(18, -21); c.lineTo(24, -33); c.lineTo(22, -18); c.fill();
    c.beginPath(); c.moveTo(20, -8); c.lineTo(32, -4); c.lineTo(22, -2); c.fill();
    c.strokeStyle = 'rgba(120,150,130,.35)'; c.lineWidth = 1.5;
    c.beginPath(); c.moveTo(-18, 40); c.quadraticCurveTo(-24, 10, -10, -6); c.quadraticCurveTo(0, -14, 12, -4); c.stroke();
    c.fillStyle = 'rgba(196,33,28,.8)'; c.beginPath(); c.arc(17, -13, 1.8, 0, 7); c.fill();
    c.restore();
  }
  var FIAMME = [];
  function lampadario(c, x, y) {
    c.strokeStyle = '#0a0d0c'; c.lineWidth = 2;
    c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y - 30); c.stroke();
    for (var k = -1; k <= 1; k += 2) { c.beginPath(); c.moveTo(x, y - 30); c.lineTo(x + k * 52, y); c.stroke(); }
    c.lineWidth = 4; c.beginPath(); c.ellipse(x, y, 58, 9, 0, 0, 7); c.stroke();
    c.strokeStyle = 'rgba(160,130,70,.35)'; c.lineWidth = 1; c.beginPath(); c.ellipse(x, y - 1, 58, 9, 0, Math.PI, 0); c.stroke();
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
    c.fillStyle = '#2a352f'; c.fillRect(x0, ytop - 14, x1 - x0, 3);
    c.fillStyle = '#0e1311'; c.fillRect(x0, ybase - 12, x1 - x0, 12);
    for (var x = x0 + 14; x < x1 - 8; x += 26) {
      c.fillStyle = '#151c19';
      c.beginPath(); c.moveTo(x - 5, ytop); c.quadraticCurveTo(x - 11, (ytop + ybase) / 2, x - 4, ybase - 12); c.lineTo(x + 4, ybase - 12); c.quadraticCurveTo(x + 11, (ytop + ybase) / 2, x + 5, ytop); c.closePath(); c.fill();
      c.fillStyle = 'rgba(110,140,120,.18)'; c.fillRect(x + 2, ytop + 4, 2, ybase - ytop - 18);
    }
  }
  // una pedana: il piano di legno (assi in prospettiva), lo spigolo che prende la luce, la faccia davanti con i pannelli
  function pedana(c, P, legno, faccia) {
    var y0 = P[0], y1 = P[1], h = P[6], sag = 10;
    c.save();
    c.beginPath(); c.moveTo(P[2], y0); c.quadraticCurveTo(960, y0 + sag * 0.6, P[3], y0); c.lineTo(P[5], y1); c.quadraticCurveTo(960, y1 + sag, P[4], y1); c.closePath();
    var g = c.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, legno[0]); g.addColorStop(1, legno[1]);
    c.fillStyle = g; c.fill(); c.clip();
    // le assi: righe che vanno verso il fondo
    c.lineWidth = 1;
    for (var i = 0; i <= 44; i++) {
      var q = i / 44, xb = lerp(P[2], P[3], q), xf = lerp(P[4], P[5], q);
      c.strokeStyle = 'rgba(0,0,0,' + (0.25 + 0.15 * caso(i * 3.3)).toFixed(2) + ')'; c.beginPath(); c.moveTo(xb, y0); c.lineTo(xf, y1 + sag); c.stroke();
      c.fillStyle = 'rgba(255,60,40,' + (0.012 + 0.018 * caso(i * 7.1)).toFixed(3) + ')';
      c.beginPath(); c.moveTo(xb, y0); c.lineTo(lerp(P[2], P[3], q + 1 / 44), y0); c.lineTo(lerp(P[4], P[5], q + 1 / 44), y1 + sag); c.lineTo(xf, y1 + sag); c.closePath(); c.fill();
    }
    for (var j = 1; j < 6; j++) { var yj = lerp(y0, y1, Math.pow(j / 6, 1.4)); c.strokeStyle = 'rgba(0,0,0,.18)'; c.beginPath(); c.moveTo(0, yj); c.quadraticCurveTo(960, yj + sag * 0.8, WW, yj); c.stroke(); }
    c.restore();
    // lo spigolo e la faccia
    c.beginPath(); c.moveTo(P[4], y1); c.quadraticCurveTo(960, y1 + sag, P[5], y1); c.lineTo(P[5], y1 + h); c.quadraticCurveTo(960, y1 + h + sag, P[4], y1 + h); c.closePath();
    var gf = c.createLinearGradient(0, y1, 0, y1 + h); gf.addColorStop(0, faccia[0]); gf.addColorStop(1, faccia[1]); c.fillStyle = gf; c.fill();
    c.strokeStyle = 'rgba(210,40,30,.45)'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(P[4], y1); c.quadraticCurveTo(960, y1 + sag, P[5], y1); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = 1;
    for (var x = P[4] + 40; x < P[5]; x += 80) { var d = (x - 960) / (P[5] - 960), yy = y1 + sag * (1 - d * d); c.beginPath(); c.moveTo(x, yy + 3); c.lineTo(x, yy + h - 2); c.stroke(); }
  }
  function sfondo() {
    var bg = tela(WW * SC, WH * SC), c = bg.getContext('2d');
    c.scale(SC, SC);
    FIAMME = [];
    var g = c.createLinearGradient(0, 0, 0, WH);
    g.addColorStop(0, '#060807'); g.addColorStop(0.45, '#0c110f'); g.addColorStop(0.75, '#0b0f0d'); g.addColorStop(1, '#050606');
    c.fillStyle = g; c.fillRect(0, 0, WW, WH);
    pietre(c, 0, 0, WW, 840, 3.1, 1);
    c.lineCap = 'round';
    for (var i = 0; i < 5; i++) {
      var a0 = 300 + i * 264, a1 = a0 + 264;
      c.strokeStyle = 'rgba(120,150,132,.10)'; c.lineWidth = 9; c.beginPath(); arcoAcuto(c, a0 + 8, a1 - 8, 600, 470); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 3; c.beginPath(); arcoAcuto(c, a0 + 20, a1 - 20, 600, 440); c.stroke();
    }
    c.strokeStyle = 'rgba(130,160,142,.12)'; c.lineWidth = 7;
    [[330, 420, 760, -40], [520, 230, 960, -80], [1590, 420, 1160, -40], [1400, 230, 960, -80], [420, 330, 600, -60], [1500, 330, 1320, -60]].forEach(function (r) {
      c.beginPath(); c.moveTo(r[0], r[1]); c.quadraticCurveTo((r[0] + r[2]) / 2, r[1] * 0.1, r[2], r[3]); c.stroke();
    });
    for (var lato = 0; lato < 2; lato++) {
      c.save();
      if (lato) { c.translate(WW, 0); c.scale(-1, 1); }
      c.fillStyle = '#0b0f0d'; c.fillRect(0, 0, 150, 1000);
      pietre(c, 0, 0, 150, 990, 2.2 + lato, 0.8);
      // la vetrata alta della navata laterale: vetro colorato dietro la pietra
      c.save(); c.beginPath(); arcoAcuto(c, 26, 124, 720, 230); c.lineTo(124, 900); c.lineTo(26, 900); c.closePath(); c.clip();
      var gv = c.createLinearGradient(0, 490, 0, 900); gv.addColorStop(0, 'rgba(140,18,22,.4)'); gv.addColorStop(0.5, 'rgba(90,10,14,.3)'); gv.addColorStop(1, 'rgba(20,50,30,.2)');
      c.fillStyle = gv; c.fillRect(20, 480, 110, 430);
      c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineWidth = 2;
      for (var vy = 520; vy < 900; vy += 34) { c.beginPath(); c.moveTo(20, vy); c.lineTo(130, vy + 8); c.stroke(); }
      for (var vx = 40; vx < 130; vx += 24) { c.beginPath(); c.moveTo(vx, 480); c.lineTo(vx - 4, 900); c.stroke(); }
      c.restore();
      c.strokeStyle = 'rgba(120,150,132,.16)'; c.lineWidth = 6; c.beginPath(); arcoAcuto(c, 20, 130, 720, 240); c.stroke();
      fusto(c, 150, 66, 400, 1000, 1); fusto(c, 214, 82, 400, 1000, 1); fusto(c, 294, 58, 400, 1000, 1);
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(214, 400, 3, 600); c.fillRect(294, 400, 3, 600);
      c.restore();
    }
    // il grande arco acuto davanti (il boccascena): sopra i capitelli e' muro di pietra, con i rosoni di vetro
    c.save();
    c.beginPath(); c.rect(0, 0, WW, 456); arcoAcuto(c, 352, 1568, 456, 660); c.closePath();
    var gp = c.createLinearGradient(0, 0, 0, 450); gp.addColorStop(0, '#050706'); gp.addColorStop(1, '#0e1311');
    c.fillStyle = gp; c.fill('evenodd');
    c.clip('evenodd'); pietre(c, 0, 0, WW, 460, 7.7, 1.2);
    for (var lt = 0; lt < 2; lt++) {
      c.save(); if (lt) { c.translate(WW, 0); c.scale(-1, 1); }
      c.strokeStyle = 'rgba(120,150,132,.22)'; c.lineWidth = 6; c.beginPath(); arcoAcuto(c, 60, 340, 440, 300); c.stroke();
      c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 3; c.beginPath(); arcoAcuto(c, 76, 324, 440, 280); c.stroke();
      c.strokeStyle = 'rgba(120,150,132,.16)'; c.lineWidth = 3; c.beginPath(); arcoAcuto(c, 80, 200, 440, 130); arcoAcuto(c, 200, 320, 440, 130); c.stroke();
      quadrilobo(c, 200, 230, 62, 'rgba(120,150,132,.36)', true);
      quadrilobo(c, 410, 70, 40, 'rgba(120,150,132,.22)', false);
      c.restore();
    }
    c.restore();
    for (var m = 0; m < 4; m++) {
      c.strokeStyle = m % 2 ? 'rgba(4,5,5,.9)' : 'rgba(120,150,132,' + (0.26 - m * 0.06) + ')'; c.lineWidth = m % 2 ? 9 : 3;
      c.beginPath(); arcoAcuto(c, 352 + m * 14, 1568 - m * 14, 456, 660 - m * 10); c.stroke();
    }
    for (lato = 0; lato < 2; lato++) {
      c.save();
      if (lato) { c.translate(WW, 0); c.scale(-1, 1); }
      capitello(c, 150, 202, 440);
      gargoyle(c, 376, 590, 1.15, 1);
      lampadario(c, 70, 470);
      c.restore();
    }
    var n = FIAMME.length / 2; for (i = n; i < FIAMME.length; i++) FIAMME[i][0] = WW - FIAMME[i][0];
    // il buio dietro lo schermo e la cornice
    c.fillStyle = '#040505'; c.fillRect(SCR.x0 - 16, SCR.y0 - 22, SCR.x1 - SCR.x0 + 32, SCR.y1 - SCR.y0 + 40);
    // la conchiglia acustica dietro l'orchestra: pannelli di legno scuro, dalla base dello schermo alle pedane
    c.save();
    c.beginPath(); c.moveTo(SCR.x0 - 30, SCR.y1 - 8); c.lineTo(SCR.x1 + 30, SCR.y1 - 8); c.lineTo(PED3[3] + 40, PED3[0] + 2); c.lineTo(PED2[3] + 30, PED2[0]); c.lineTo(PED1[3], PED1[0]); c.lineTo(PED1[2], PED1[0]); c.lineTo(PED2[2] - 30, PED2[0]); c.lineTo(PED3[2] - 40, PED3[0] + 2); c.closePath();
    var gc = c.createLinearGradient(0, SCR.y1 - 8, 0, PED1[0]); gc.addColorStop(0, '#0e0303'); gc.addColorStop(1, '#050101'); c.fillStyle = gc; c.fill();
    c.restore();
    c.fillStyle = 'rgba(210,40,30,.3)'; c.fillRect(SCR.x0 - 30, SCR.y1 - 9, SCR.x1 - SCR.x0 + 60, 1.5);
    // le pedane e il palco
    pedana(c, PED1, ['#0e0505', '#1c0807'], ['#0e0303', '#050101']);
    pedana(c, PED2, ['#100505', '#1c0807'], ['#100303', '#050101']);
    pedana(c, PED3, ['#100505', '#1c0807'], ['#100303', '#050101']);
    // davanti al palco: la buca nera e le scale
    c.fillStyle = '#050303'; c.beginPath(); c.moveTo(PED1[4], PED1[1] + PED1[6]); c.quadraticCurveTo(960, PED1[1] + PED1[6] + 10, PED1[5], PED1[1] + PED1[6]); c.lineTo(WW, WH); c.lineTo(0, WH); c.closePath(); c.fill();
    for (i = 0; i < 4; i++) {
      var ys = 1006 + i * 20; c.fillStyle = i % 2 ? '#0b0404' : '#100505'; c.fillRect(760 - i * 18, ys, 400 + i * 36, 20);
      c.fillStyle = 'rgba(210,40,30,.14)'; c.fillRect(760 - i * 18, ys, 400 + i * 36, 1.5);
    }
    // il podio del direttore, con la ringhiera
    c.fillStyle = '#1e0606'; c.beginPath(); c.ellipse(960, 958, 66, 14, 0, 0, 7); c.fill();
    c.fillStyle = '#100303'; c.fillRect(894, 958, 132, 16); c.beginPath(); c.ellipse(960, 974, 66, 12, 0, 0, Math.PI); c.fill();
    c.strokeStyle = 'rgba(210,40,30,.55)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(960, 958, 66, 14, 0, Math.PI, 0); c.stroke();
    // davanti: le balaustre ai lati (lontane dal palco) e il buio in basso
    var fg = tela(WW * SC, WH * SC), f = fg.getContext('2d'); f.scale(SC, SC);
    balaustra(f, 0, 236, 960, 1080); balaustra(f, 1684, 1920, 960, 1080);
    f.fillStyle = '#121815'; f.fillRect(206, 936, 40, 144); f.fillRect(1674, 936, 40, 144);
    f.fillStyle = '#2a352f'; f.fillRect(202, 932, 48, 6); f.fillRect(1670, 932, 48, 6);
    var gb = f.createLinearGradient(0, 990, 0, 1080); gb.addColorStop(0, 'rgba(0,0,0,0)'); gb.addColorStop(1, 'rgba(0,0,0,.6)');
    f.fillStyle = gb; f.fillRect(0, 990, WW, 90);
    return { bg: bg, fg: fg };
  }
  function mascheraLuce() {
    var L = tela(480, 270), c = L.getContext('2d'); c.scale(0.25, 0.25);
    c.filter = 'blur(60px)';
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(SCR.x0 - 60, SCR.y0 - 50, SCR.x1 - SCR.x0 + 120, SCR.y1 - SCR.y0 + 90);
    c.filter = 'blur(80px)';
    c.fillStyle = 'rgba(255,255,255,.5)'; c.beginPath(); c.ellipse(960, 850, 760, 150, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(300, 200, 90, 780); c.fillRect(1530, 200, 90, 780);
    c.filter = 'none';
    return L;
  }

  /* ======================= LE PERSONE ======================= */
  // chi e': uomo o donna, la pelle, i capelli, la corporatura (sempre uguale per lo stesso posto)
  function chi(i) {
    var donna = caso(i * 7.31 + 0.5) < 0.46;
    return { donna: donna, capelli: donna ? 1 + Math.floor(caso(i * 3.7) * 3) : [0, 4, 5, 3][Math.floor(caso(i * 3.7) * 4)], largo: 0.93 + caso(i * 5.1) * 0.14, testa: 0.95 + caso(i * 9.3) * 0.1,
      pelle: PELLI[Math.floor(caso(i * 2.9) * PELLI.length)], chioma: CHIOME[Math.floor(caso(i * 4.3) * CHIOME.length)], occhiali: caso(i * 6.1) < 0.18, alto: 0.96 + caso(i * 8.7) * 0.08 };
  }
  function mano(c, x, y, P, ang, polsino) {
    if (polsino && !P.donna) { c.fillStyle = CAMICIA; c.save(); c.translate(x, y); c.rotate(ang); c.fillRect(-4.2, -2.1, 2.6, 4.2); c.restore(); }
    c.fillStyle = P.pelle; c.beginPath(); c.ellipse(x, y, 2.7, 2.2, ang, 0, 7); c.fill();
  }
  // il braccio: spalla -> mano, il gomito si piega da solo; la manica larga sopra, piu' stretta sotto
  function braccio(c, sx, sy, hx, hy, l1, l2, gomito, P) {
    var dx = hx - sx, dy = hy - sy, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.01), a = Math.atan2(dy, dx);
    var cosB = (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), b = Math.acos(Math.max(-1, Math.min(1, cosB))) * (gomito || 1);
    var ex = sx + Math.cos(a + b) * l1, ey = sy + Math.sin(a + b) * l1;
    var nudo = P && P.donna && P.capelli === 1;   // il vestito senza maniche: le braccia nude
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.strokeStyle = nudo ? '#2a1a14' : FRAC; c.lineWidth = nudo ? 4.4 : 5.4; c.beginPath(); c.moveTo(sx, sy); c.lineTo(ex, ey); c.stroke();
    c.lineWidth = nudo ? 3.6 : 4.4; c.beginPath(); c.moveTo(ex, ey); c.lineTo(hx, hy); c.stroke();
    if (nudo) { c.strokeStyle = P.pelle; c.globalAlpha = 0.55; c.lineWidth = 1.6; c.beginPath(); c.moveTo(sx - 0.8, sy - 0.8); c.lineTo(ex - 0.8, ey - 0.8); c.lineTo(hx - 0.6, hy - 0.6); c.stroke(); c.globalAlpha = 1; }
    if (!nudo) { c.strokeStyle = FRAC2; c.lineWidth = 0.8; c.beginPath(); c.moveTo(sx, sy - 2); c.lineTo(ex, ey - 2); c.stroke(); }
    mano(c, hx, hy, P || { pelle: PELLI[0] }, Math.atan2(hy - ey, hx - ex), !nudo);
    return [ex, ey];
  }
  function testa(c, x, y, P, giro) {   // la testa: il viso (luce calda da sotto, il leggio) e i capelli
    var r = 6.3 * P.testa;
    c.fillStyle = P.pelle; c.fillRect(x - 2.4, y + r * 0.6, 4.8, 5);                         // il collo
    if (P.capelli === 1) { c.fillStyle = P.chioma; c.beginPath(); c.moveTo(x - r * 1.05, y - r * 0.2); c.quadraticCurveTo(x - r * 1.45, y + r * 1.7, x - r * 0.7, y + r * 2.4); c.lineTo(x + r * 0.7, y + r * 2.4); c.quadraticCurveTo(x + r * 1.45, y + r * 1.7, x + r * 1.05, y - r * 0.2); c.closePath(); c.fill(); }
    var gv = c.createLinearGradient(x, y - r, x, y + r); gv.addColorStop(0, P.pelle); gv.addColorStop(1, '#1a0f0a');
    c.fillStyle = gv; c.beginPath(); c.ellipse(x + (giro || 0) * 0.6, y, r * 0.86, r * 1.1, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + (giro || 0) * 0.6 + r * 0.35, y + r * 0.1, r * 0.4, r * 0.9, 0, 0, 7); c.fill();   // l'ombra sul lato
    c.fillStyle = P.chioma;
    if (P.capelli === 0) { c.beginPath(); c.ellipse(x, y - r * 0.45, r * 0.92, r * 0.72, 0, Math.PI * 1.02, -0.02); c.fill(); }      // corti
    else if (P.capelli === 1) { c.beginPath(); c.ellipse(x, y - r * 0.35, r * 1.02, r * 0.88, 0, Math.PI, 0); c.fill(); c.fillRect(x - r * 1.02, y - r * 0.4, r * 0.3, r * 1.4); c.fillRect(x + r * 0.72, y - r * 0.4, r * 0.3, r * 1.4); }   // lunghi
    else if (P.capelli === 2) { c.beginPath(); c.ellipse(x, y - r * 0.4, r * 0.95, r * 0.8, 0, Math.PI, 0); c.fill(); c.beginPath(); c.arc(x, y - r * 1.2, r * 0.48, 0, 7); c.fill(); }   // lo chignon
    else if (P.capelli === 3) { c.beginPath(); c.ellipse(x, y - r * 0.4, r * 1.12, r * 0.95, 0, Math.PI * 0.95, Math.PI * 2.05); c.fill(); }   // folti, ricci
    else if (P.capelli === 4) { c.beginPath(); c.ellipse(x, y - r * 0.6, r * 0.88, r * 0.5, 0, Math.PI, 0); c.fill(); c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.ellipse(x, y + r * 0.75, r * 0.7, r * 0.45, 0, 0, Math.PI); c.fill(); }   // con la barba
    else { c.fillStyle = 'rgba(255,230,200,.12)'; c.beginPath(); c.ellipse(x - r * 0.2, y - r * 0.6, r * 0.4, r * 0.25, 0, 0, 7); c.fill(); c.fillStyle = P.chioma; c.fillRect(x - r * 0.92, y - r * 0.2, r * 0.25, r * 0.6); c.fillRect(x + r * 0.67, y - r * 0.2, r * 0.25, r * 0.6); }   // calvo
    if (P.occhiali) { c.strokeStyle = 'rgba(200,60,50,.5)'; c.lineWidth = 0.6; c.beginPath(); c.arc(x - r * 0.33, y + r * 0.05, r * 0.24, 0, 7); c.arc(x + r * 0.37, y + r * 0.05, r * 0.24, 0, 7); c.stroke(); }
  }
  function busto(c, sy, P, alto) {   // dalle anche (alto) alle spalle (sy): la giacca col risvolto, la camicia, il papillon; o il vestito
    var L = P.largo * (P.donna ? 0.9 : 1), sh = 12.5 * L, vi = (P.donna ? 8 : 9.5) * L, an = 10.5 * L, mid = (alto + sy) / 2;
    c.fillStyle = FRAC;
    c.beginPath();
    c.moveTo(-an, alto); c.quadraticCurveTo(-vi - 1, mid + 4, -vi, mid);
    c.quadraticCurveTo(-sh, sy + 6, -sh, sy + 3); c.quadraticCurveTo(-sh + 1, sy - 1, -sh + 5, sy - 1.5);
    c.lineTo(-3.6, sy - 3); c.lineTo(3.6, sy - 3);
    c.lineTo(sh - 5, sy - 1.5); c.quadraticCurveTo(sh - 1, sy - 1, sh, sy + 3); c.quadraticCurveTo(sh, sy + 6, vi, mid);
    c.quadraticCurveTo(vi + 1, mid + 4, an, alto); c.closePath(); c.fill();
    c.strokeStyle = FRAC2; c.lineWidth = 0.9; c.beginPath(); c.moveTo(-sh + 2, sy); c.quadraticCurveTo(-sh, sy + 8, -vi, mid); c.stroke();
    if (!P.donna) {   // la camicia bianca a V, il papillon, i bottoni
      c.fillStyle = CAMICIA; c.beginPath(); c.moveTo(-3.8, sy - 3); c.lineTo(3.8, sy - 3); c.lineTo(0.4, sy + 13); c.lineTo(-0.4, sy + 13); c.closePath(); c.fill();
      c.fillStyle = '#050506'; c.beginPath(); c.moveTo(-3.2, sy - 2.4); c.lineTo(0, sy - 0.8); c.lineTo(3.2, sy - 2.4); c.lineTo(3.2, sy + 0.8); c.lineTo(0, sy - 0.6); c.lineTo(-3.2, sy + 0.8); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 0.6; c.beginPath(); c.moveTo(-3.8, sy - 3); c.lineTo(-0.6, sy + 14); c.moveTo(3.8, sy - 3); c.lineTo(0.6, sy + 14); c.stroke();
    } else if (P.capelli === 1) {   // le spalle scoperte
      c.fillStyle = P.pelle; c.beginPath(); c.moveTo(-sh + 2, sy - 1); c.quadraticCurveTo(0, sy - 5, sh - 2, sy - 1); c.quadraticCurveTo(0, sy + 4, -sh + 2, sy - 1); c.fill();
    } else {   // lo scollo
      c.fillStyle = P.pelle; c.beginPath(); c.moveTo(-3.5, sy - 3); c.quadraticCurveTo(0, sy + 4, 3.5, sy - 3); c.closePath(); c.fill();
      c.fillStyle = 'rgba(220,40,30,.8)'; c.beginPath(); c.arc(0, sy + 1.5, 0.9, 0, 7); c.fill();   // il ciondolo
    }
  }
  var ONDA = 0;   // quanto il busto di chi si sta disegnando ondeggia (radianti): lo decide la musica, figura per figura
  function sedia(c) {   // la sedia nera dell'orchestra: lo schienale dietro, le gambe di metallo
    c.fillStyle = '#060607'; c.fillRect(-11, -66, 22, 14); c.fillRect(-10, -54, 2, 26); c.fillRect(8, -54, 2, 26);
    c.strokeStyle = 'rgba(160,150,140,.18)'; c.lineWidth = 0.7; c.beginPath(); c.moveTo(-11, -66); c.lineTo(11, -66); c.stroke();
    c.strokeStyle = '#050506'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-12, 0); c.lineTo(-11, -27); c.moveTo(12, 0); c.lineTo(11, -27); c.stroke();
  }
  function seduto(c, S, chinato) {   // sedia, gambe, busto, testa: guarda verso di noi
    var P = S.P;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(0, 1, 21, 3.8, 0, 0, 7); c.fill();   // l'ombra sul palco
    sedia(c);
    c.fillStyle = FRAC; c.fillRect(-13, -30, 26, 4);   // il sedile
    if (P.donna && P.capelli !== 3) {   // il vestito lungo, con la piega
      var gg = c.createLinearGradient(-17, 0, 17, 0); gg.addColorStop(0, '#060607'); gg.addColorStop(0.5, '#15151b'); gg.addColorStop(1, '#060607');
      c.fillStyle = gg; c.beginPath(); c.moveTo(-10, -30); c.quadraticCurveTo(-17, -12, -18, 0); c.lineTo(18, 0); c.quadraticCurveTo(17, -12, 10, -30); c.closePath(); c.fill();
      c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-3, -28); c.quadraticCurveTo(-5, -12, -6, 0); c.moveTo(4, -28); c.quadraticCurveTo(6, -12, 8, 0); c.stroke();
      c.fillStyle = '#020203'; c.beginPath(); c.ellipse(-7, 0, 4, 1.6, 0, 0, 7); c.ellipse(7, 0, 4, 1.6, 0, 0, 7); c.fill();
    } else {
      c.fillStyle = FRAC;
      c.beginPath(); c.moveTo(-11.5, -30); c.lineTo(-1.5, -30); c.lineTo(-4, -22); c.lineTo(-6.8, -2); c.lineTo(-11.8, -2); c.lineTo(-13, -22); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(11.5, -30); c.lineTo(1.5, -30); c.lineTo(4, -22); c.lineTo(6.8, -2); c.lineTo(11.8, -2); c.lineTo(13, -22); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(-1.5, -30, 3, 10);
      c.fillStyle = '#030304'; c.beginPath(); c.ellipse(-10, -1.2, 5.8, 2.3, -0.1, 0, 7); c.ellipse(10, -1.2, 5.8, 2.3, 0.1, 0, 7); c.fill();
      c.fillStyle = 'rgba(255,255,255,.22)'; c.beginPath(); c.ellipse(-11, -2.2, 2, 0.6, 0, 0, 7); c.ellipse(9, -2.2, 2, 0.6, 0, 0, 7); c.fill();   // il lucido delle scarpe
    }
    var sy = -56 * P.alto - S.respiro;
    if (ONDA) { c.translate(0, -28); c.rotate(ONDA); c.translate(0, 28); }
    busto(c, sy, P, -28);
    testa(c, chinato || 0, sy - 13, P, chinato);
    return sy;
  }
  function inPiedi(c, S, alto) {   // in piedi (le percussioni, i contrabbassi)
    var h = alto || 1, P = S.P;
    c.lineCap = 'round'; c.lineJoin = 'round';
    c.fillStyle = 'rgba(0,0,0,.5)'; c.beginPath(); c.ellipse(0, 1, 19, 3.6, 0, 0, 7); c.fill();
    c.fillStyle = FRAC;
    if (P.donna && P.capelli !== 3) {
      var gg = c.createLinearGradient(-15, 0, 15, 0); gg.addColorStop(0, '#060607'); gg.addColorStop(0.5, '#15151b'); gg.addColorStop(1, '#060607');
      c.fillStyle = gg; c.beginPath(); c.moveTo(-9, -50 * h); c.quadraticCurveTo(-14, -20 * h, -15, 0); c.lineTo(15, 0); c.quadraticCurveTo(14, -20 * h, 9, -50 * h); c.closePath(); c.fill();
    } else {
      c.beginPath(); c.moveTo(-10, -50 * h); c.lineTo(-1, -50 * h); c.lineTo(-2.5, -26 * h); c.lineTo(-4, -1); c.lineTo(-9.5, -1); c.lineTo(-10.8, -26 * h); c.closePath(); c.fill();
      c.beginPath(); c.moveTo(10, -50 * h); c.lineTo(1, -50 * h); c.lineTo(2.5, -26 * h); c.lineTo(4, -1); c.lineTo(9.5, -1); c.lineTo(10.8, -26 * h); c.closePath(); c.fill();
      c.fillStyle = '#030304'; c.beginPath(); c.ellipse(-7.5, -1, 5.2, 2, 0, 0, 7); c.ellipse(7.5, -1, 5.2, 2, 0, 0, 7); c.fill();
    }
    var sy = -90 * h * P.alto - S.respiro;
    if (ONDA) { c.translate(0, -48 * h); c.rotate(ONDA); c.translate(0, 48 * h); }
    busto(c, sy, P, -48 * h);
    testa(c, 0, sy - 13, P, 0);
    return sy;
  }
  // il leggio visto da dietro, con la lampadina che accende lo spartito (e il viso di chi legge)
  var LAMPADE = [];
  function leggio(c, x, y, alto) {
    var h = alto || 34;
    c.strokeStyle = '#040405'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h + 6); c.moveTo(x - 6, y); c.lineTo(x, y - 5); c.lineTo(x + 6, y); c.stroke();
    c.fillStyle = 'rgba(255,80,60,.75)'; c.fillRect(x - 8, y - h - 1.5, 16, 1.6);   // il bordo dello spartito acceso, che spunta sopra
    c.fillStyle = '#060607'; c.beginPath(); c.moveTo(x - 9, y - h + 8); c.lineTo(x + 9, y - h + 8); c.lineTo(x + 8, y - h); c.lineTo(x - 8, y - h); c.closePath(); c.fill();
    c.fillStyle = '#0a0a0b'; c.fillRect(x - 1, y - h - 5, 2, 5); c.fillStyle = 'rgba(255,150,120,.9)'; c.fillRect(x - 5, y - h - 5.5, 10, 1.4);   // la lampadina
    var t = c.getTransform(); LAMPADE.push([t.a * x + t.c * (y - h - 3) + t.e, t.b * x + t.d * (y - h - 3) + t.f, Math.abs(t.a)]);
  }
  function luccica(c, x0, y0, x1, y1, col, w) { c.strokeStyle = col; c.lineWidth = w || 1; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
  function ottone(c, x0, y0, x1, y1) { var g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, OTTONE3); g.addColorStop(0.45, OTTONE); g.addColorStop(0.62, OTTONE2); g.addColorStop(1, OTTONE); return g; }
  // la cassa di un violino (o viola, violoncello): spalle, vita, fianchi; le effe; la vernice che luccica. Lungo l'asse x, da 0 a L
  function cassaArco(c, L, W) {
    var w = W / 2, g = c.createLinearGradient(0, -w, 0, w); g.addColorStop(0, LEGNO2); g.addColorStop(0.35, '#7a0f0c'); g.addColorStop(1, LEGNO3);
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(0, 0);
    c.bezierCurveTo(0, -w * 1.05, L * 0.3, -w * 1.08, L * 0.38, -w * 0.62);
    c.bezierCurveTo(L * 0.45, -w * 0.5, L * 0.55, -w * 0.5, L * 0.62, -w * 0.62);
    c.bezierCurveTo(L * 0.72, -w * 0.92, L, -w * 0.88, L, 0);
    c.bezierCurveTo(L, w * 0.88, L * 0.72, w * 0.92, L * 0.62, w * 0.62);
    c.bezierCurveTo(L * 0.55, w * 0.5, L * 0.45, w * 0.5, L * 0.38, w * 0.62);
    c.bezierCurveTo(L * 0.3, w * 1.08, 0, w * 1.05, 0, 0);
    c.fill();
    c.strokeStyle = 'rgba(255,110,90,.4)'; c.lineWidth = Math.max(0.4, W * 0.04); c.beginPath(); c.moveTo(L * 0.1, -w * 0.8); c.bezierCurveTo(L * 0.25, -w * 0.98, L * 0.34, -w * 0.8, L * 0.38, -w * 0.62); c.stroke();
    c.strokeStyle = '#120603'; c.lineWidth = Math.max(0.35, W * 0.05);   // le effe
    c.beginPath(); c.moveTo(L * 0.36, -w * 0.32); c.quadraticCurveTo(L * 0.5, -w * 0.18, L * 0.64, -w * 0.32); c.moveTo(L * 0.36, w * 0.32); c.quadraticCurveTo(L * 0.5, w * 0.18, L * 0.64, w * 0.32); c.stroke();
    c.fillStyle = '#8a8580'; c.fillRect(L * 0.47, -w * 0.3, L * 0.03, w * 0.6);   // il ponticello
  }
  function manico(c, x0, L, spess, riccio) {
    c.strokeStyle = '#0e0503'; c.lineWidth = spess; c.lineCap = 'butt'; c.beginPath(); c.moveTo(x0, 0); c.lineTo(x0 + L, 0); c.stroke(); c.lineCap = 'round';
    c.fillStyle = '#2a0505'; c.beginPath(); c.arc(x0 + L + riccio * 0.6, 0, riccio, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,110,90,.4)'; c.lineWidth = 0.5; c.beginPath(); c.arc(x0 + L + riccio * 0.6, 0, riccio * 0.55, 0, 5); c.stroke();
  }
  function corde(c, x0, x1, n, w, vib) {
    for (var k = 0; k < n; k++) { var yy = (k - (n - 1) / 2) * w; c.strokeStyle = 'rgba(200,190,180,.35)'; c.lineWidth = 0.3; c.beginPath(); c.moveTo(x0, yy); c.quadraticCurveTo((x0 + x1) / 2, yy + (vib ? Math.sin(vib + k * 2) * 0.5 : 0), x1, yy); c.stroke(); }
  }

  // ----- gli strumenti, ognuno con chi lo suona -----
  function violino(c, S, p, s) {   // p: dove e' l'archetto (-1..1), s: quanto suona (0..1)
    var P = S.P, sy = seduto(c, S, 1.6), z = s.z;
    var ang = 0.3, vx = 4, vy = sy + 4;
    c.save(); c.translate(vx, vy); c.rotate(ang);
    cassaArco(c, 17 * z, 9.5 * z);
    manico(c, 16 * z, 11 * z, 1.7, 1.7);
    corde(c, 4 * z, 26 * z, 4, 0.7, s.a > 0.1 ? S.t * 80 : 0);
    c.fillStyle = '#050505'; c.beginPath(); c.ellipse(1.5 * z, -2.5 * z, 2.6 * z, 1.8 * z, 0, 0, 7); c.fill();   // la mentoniera
    c.restore();
    var scx = vx + Math.cos(ang) * 22 * z, scy = vy + Math.sin(ang) * 22 * z;
    // la mano sinistra sul manico: le dita si muovono quando suona
    braccio(c, 11, sy + 3, scx - 1 + Math.sin(S.t * 9 + S.i) * 1.2 * s.a, scy + 1.5, 12, 12, 1, P);
    // l'archetto: tocca le corde vicino al ponticello, va e viene
    var kx = vx + Math.cos(ang) * 8 * z, ky = vy + Math.sin(ang) * 8 * z + 0.5, dx = Math.cos(-0.42), dy = Math.sin(-0.42);
    var u = 6 + (p + 1) * 13 * (0.3 + 0.7 * s.a), hx = kx - dx * u, hy = ky - dy * u;
    c.strokeStyle = '#1a0505'; c.lineWidth = 0.9; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + dx * 40, hy + dy * 40); c.stroke();
    c.strokeStyle = 'rgba(200,190,180,.4)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(hx + 1, hy + 0.8); c.lineTo(hx + dx * 40, hy + dy * 40 + 0.6); c.stroke();
    braccio(c, -11, sy + 3, hx, hy, 12, 12, -1, P);
  }
  function violoncello(c, S, p, s) {
    var P = S.P, sy = seduto(c, S, -1);
    var ac = -Math.PI / 2 + 0.3;
    c.save(); c.translate(-3, -14); c.rotate(ac);
    cassaArco(c, 40, 23);
    manico(c, 39, 24, 2.4, 2.6);
    corde(c, 6, 64, 4, 1.1, s.a > 0.1 ? S.t * 50 : 0);
    c.strokeStyle = '#8a8a8a'; c.lineWidth = 1; c.beginPath(); c.moveTo(0, 0); c.lineTo(-15, 0); c.stroke();   // il puntale
    c.restore();
    var top = { x: -3 + Math.cos(ac) * 54, y: -14 + Math.sin(ac) * 54 };
    braccio(c, 11, sy + 3, top.x - 1, top.y + 6 + Math.sin(S.t * 6 + S.i) * 2 * s.a, 12, 13, 1, P);
    var ky = -14 - 18, dx = Math.cos(-0.08), dy = Math.sin(-0.08), u = 6 + (p + 1) * 12 * (0.3 + 0.7 * s.a);
    var hx = -u - 6, hy = ky + 1;
    c.strokeStyle = '#1a0505'; c.lineWidth = 1; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + dx * 46, hy + dy * 46); c.stroke();
    c.strokeStyle = 'rgba(200,190,180,.4)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(hx, hy + 1); c.lineTo(hx + dx * 46, hy + dy * 46 + 1); c.stroke();
    braccio(c, -11, sy + 3, hx, hy, 13, 13, -1, P);
  }
  function contrabbasso(c, S, p, s) {   // in piedi dietro lo strumento, appoggiato allo sgabello alto
    var P = S.P;
    c.fillStyle = '#060607'; c.fillRect(-16, -50, 14, 3); c.strokeStyle = '#060607'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-14, -48); c.lineTo(-17, 0); c.moveTo(-4, -48); c.lineTo(-1, 0); c.stroke();   // lo sgabello
    var sy = inPiedi(c, S, 1);
    c.save(); c.translate(4, -6); c.rotate(-Math.PI / 2 + 0.24);
    cassaArco(c, 60, 34);
    manico(c, 58, 40, 3, 3.4);
    corde(c, 8, 98, 4, 1.4, s.a > 0.1 ? S.t * 30 : 0);
    c.restore();
    var a2 = -Math.PI / 2 + 0.24, top = { x: 4 + Math.cos(a2) * 92, y: -6 + Math.sin(a2) * 92 };
    braccio(c, 12, sy + 3, top.x + 2, top.y + 10 + Math.sin(S.t * 4 + S.i) * 3 * s.a, 15, 15, 1, P);
    var u = 8 + (p + 1) * 12 * (0.3 + 0.7 * s.a), hx = -u + 2, hy = -6 - 26;
    c.strokeStyle = '#1a0505'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx + 50, hy - 2); c.stroke();
    braccio(c, -12, sy + 3, hx, hy, 15, 15, -1, P);
  }
  function corno(c, S, s) {
    var P = S.P, sy = seduto(c, S, 0), su = s.a * 3, cx = 8, cy = sy + 17 - su;
    c.strokeStyle = ottone(c, cx - 10, cy - 10, cx + 10, cy + 10); c.lineWidth = 3.4; c.beginPath(); c.arc(cx, cy, 9, 0, 7); c.stroke();
    c.lineWidth = 1.2; c.beginPath(); c.arc(cx, cy, 5.5, 0, 7); c.stroke();
    c.fillStyle = ottone(c, cx + 6, cy, cx + 20, cy + 14); c.beginPath(); c.moveTo(cx + 6, cy + 4); c.quadraticCurveTo(cx + 14, cy + 2, cx + 18, cy - 4); c.lineTo(cx + 21, cy + 13); c.quadraticCurveTo(cx + 14, cy + 9, cx + 6, cy + 7); c.closePath(); c.fill();
    c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.ellipse(cx + 19.5, cy + 4.5, 1.6, 8.5, -0.15, 0, 7); c.fill();
    c.strokeStyle = OTTONE; c.lineWidth = 1.3; c.beginPath(); c.moveTo(0.5, sy - 9); c.lineTo(cx - 4, cy - 6); c.stroke();
    braccio(c, 11, sy + 2, cx + 17, cy + 8, 12, 12, 1, P);
    braccio(c, -11, sy + 2, cx - 6, cy - 2, 12, 12, -1, P);
  }
  function fiato(c, S, s, tipo) {   // tipo: 'tromba', 'trombone', 'tuba', 'flauto', 'clarinetto'
    var P = S.P, sy = seduto(c, S, 0), a = s.a, mx = 1.5, my = sy - 9;
    if (tipo === 'tromba') {
      var ang = -0.08 - 0.34 * a, L = 30, bx = mx + Math.cos(ang) * L, by = my + Math.sin(ang) * L;
      c.strokeStyle = ottone(c, mx, my - 3, mx, my + 3); c.lineWidth = 2; c.beginPath(); c.moveTo(mx, my); c.lineTo(bx - Math.cos(ang) * 8, by - Math.sin(ang) * 8); c.stroke();
      c.lineWidth = 1.2; c.save(); c.translate(mx, my); c.rotate(ang); c.strokeRect(8, -1, 10, 6); c.fillStyle = OTTONE2; c.fillRect(11, -3, 1.2, 3); c.fillRect(13.5, -3, 1.2, 3); c.fillRect(16, -3, 1.2, 3); c.restore();
      c.save(); c.translate(bx, by); c.rotate(ang);
      c.fillStyle = ottone(c, -9, -7, 4, 7); c.beginPath(); c.moveTo(-9, -1.3); c.quadraticCurveTo(0, -1.6, 4, -6.5); c.lineTo(4, 6.5); c.quadraticCurveTo(0, 1.6, -9, 1.3); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,220,90,' + (0.35 + 0.65 * a * s.lampo).toFixed(2) + ')'; c.beginPath(); c.ellipse(4, 0, 1.4, 6.5, 0, 0, 7); c.fill(); c.restore();
      luccica(c, mx + 4, my - 1, bx - 4, by - 1, OTTONE2, 0.6);
      braccio(c, 11, sy + 3, mx + Math.cos(ang) * 14, my + Math.sin(ang) * 14 + 3, 12, 12, 1, P);
      braccio(c, -11, sy + 3, mx + Math.cos(ang) * 9, my + Math.sin(ang) * 9 + 4, 12, 12, 1, P);
    } else if (tipo === 'trombone') {
      var ang2 = 0.25 - 0.2 * a, ext = 6 + 22 * s.slide;
      var bx2 = mx + Math.cos(ang2 - 0.5) * 30, by2 = my + Math.sin(ang2 - 0.5) * 30;
      c.strokeStyle = OTTONE; c.lineWidth = 1.8; c.beginPath(); c.moveTo(mx, my); c.lineTo(bx2, by2); c.stroke();
      c.save(); c.translate(bx2, by2); c.rotate(ang2 - 0.5);
      c.fillStyle = ottone(c, -8, -6, 4, 6); c.beginPath(); c.moveTo(-8, -1.2); c.quadraticCurveTo(0, -1.5, 4.5, -6.5); c.lineTo(4.5, 6.5); c.quadraticCurveTo(0, 1.5, -8, 1.2); c.closePath(); c.fill();
      c.fillStyle = 'rgba(255,230,160,.5)'; c.beginPath(); c.ellipse(4.5, 0, 1.3, 6.5, 0, 0, 7); c.fill(); c.restore();
      var sx2 = mx + Math.cos(ang2) * (16 + ext), sy2 = my + Math.sin(ang2) * (16 + ext);
      c.strokeStyle = OTTONE; c.lineWidth = 1.5; c.beginPath(); c.moveTo(mx, my + 2); c.lineTo(sx2, sy2); c.moveTo(mx, my + 5); c.lineTo(sx2, sy2 + 3); c.stroke();
      c.lineWidth = 1.4; c.beginPath(); c.moveTo(sx2, sy2); c.lineTo(sx2, sy2 + 3); c.stroke();
      luccica(c, mx, my + 2, sx2, sy2, OTTONE2, 0.6);
      braccio(c, 11, sy + 2, sx2, sy2 + 1.5, 13, 13, 1, P);
      braccio(c, -11, sy + 2, mx + 6, my + 3, 12, 12, -1, P);
    } else if (tipo === 'tuba') {
      c.fillStyle = ottone(c, -6, sy, 22, sy); c.beginPath(); c.ellipse(6, sy + 20, 10.5, 15, 0, 0, 7); c.fill();
      c.beginPath(); c.moveTo(8, sy + 8); c.lineTo(12, sy - 22); c.quadraticCurveTo(20, sy - 28, 30, sy - 25); c.lineTo(17, sy + 6); c.closePath(); c.fill();
      c.fillStyle = 'rgba(0,0,0,.65)'; c.beginPath(); c.ellipse(21, sy - 24.5, 9.5, 3, -0.15, 0, 7); c.fill();
      c.strokeStyle = OTTONE3; c.lineWidth = 1; c.beginPath(); c.arc(6, sy + 20, 6, 0, 7); c.stroke();
      c.strokeStyle = OTTONE; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0.5, sy - 9); c.quadraticCurveTo(3, sy + 2, 2, sy + 10); c.stroke();
      luccica(c, 1, sy + 10, 2, sy + 30, OTTONE2, 0.8);
      braccio(c, 11, sy + 2, 16, sy + 12, 12, 12, 1, P); braccio(c, -11, sy + 2, -1, sy + 18, 12, 12, -1, P);
    } else if (tipo === 'flauto') {
      var ang3 = -0.03 - 0.05 * a;
      c.strokeStyle = ARGENTO; c.lineWidth = 1.7; c.beginPath(); c.moveTo(-6, my + 1); c.lineTo(-6 + Math.cos(ang3) * 32, my + 1 + Math.sin(ang3) * 32); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.7)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-6, my + 0.4); c.lineTo(-6 + Math.cos(ang3) * 32, my + 0.4 + Math.sin(ang3) * 32); c.stroke();
      braccio(c, 11, sy + 2, 18, my + 1.5, 12, 12, 1, P); braccio(c, -11, sy + 2, 4, my + 2.5, 10, 12, -1, P);
    } else {
      c.strokeStyle = '#101012'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(mx, my); c.lineTo(mx + 3, my + 27); c.stroke();
      c.fillStyle = '#101012'; c.beginPath(); c.moveTo(mx + 0.5, my + 24); c.lineTo(mx + 8, my + 31); c.lineTo(mx - 2.5, my + 31); c.closePath(); c.fill();
      c.fillStyle = ARGENTO; for (var ch = 0; ch < 4; ch++) c.fillRect(mx + 0.5 + ch * 0.4, my + 6 + ch * 5, 2, 0.8);
      braccio(c, 11, sy + 2, mx + 3, my + 20, 12, 12, 1, P); braccio(c, -11, sy + 2, mx + 1, my + 9, 12, 12, -1, P);
    }
  }
  function arpa(c, S, s, t, i) {
    var P = S.P, sy = seduto(c, S, 2);
    c.save(); c.translate(17, 0);
    c.lineCap = 'round';
    c.strokeStyle = ottone(c, -12, 0, 22, 0); c.lineWidth = 5; c.beginPath(); c.moveTo(0, -4); c.lineTo(-12, -92); c.stroke();          // la cassa
    c.lineWidth = 3.6; c.beginPath(); c.moveTo(16, 0); c.lineTo(22, -112); c.stroke();          // la colonna
    c.fillStyle = OTTONE2; c.beginPath(); c.ellipse(22, -114, 3.5, 4.5, 0, 0, 7); c.fill();     // il capitello della colonna
    c.lineWidth = 3; c.beginPath(); c.moveTo(22, -112); c.bezierCurveTo(10, -124, 2, -96, -12, -92); c.stroke();   // il collo
    c.fillStyle = OTTONE; c.fillRect(-5, -5, 26, 5); c.fillStyle = OTTONE3; c.fillRect(-5, -1, 26, 1.5);
    for (var k = 0; k < 12; k++) {
      var q = k / 11, x0 = lerp(-1, -11, q), y0 = lerp(-8, -88, q), x1 = lerp(16, 20.5, q), y1 = lerp(-104 + 4 * q, -97, q * q);
      var vib = s.a * Math.sin(t * 40 + k * 1.7) * 0.8, rossa = k % 3 === 0;
      c.strokeStyle = rossa ? 'rgba(220,40,30,.75)' : 'rgba(200,190,170,' + (0.25 + 0.6 * s.a * caso(k + Math.floor(t * 12) + i)).toFixed(2) + ')'; c.lineWidth = 0.5;
      c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo((x0 + x1) / 2 + vib, (y0 + y1) / 2, x1, y1 + 8); c.stroke();
    }
    c.restore();
    var m1 = Math.sin(t * 5.2 + i) * 6 * s.a, m2 = Math.cos(t * 4.4 + i * 2) * 6 * s.a;
    braccio(c, 11, sy + 2, 21 + m1, sy + 8 + m2, 12, 12, 1, P);
    braccio(c, -11, sy + 2, 15 - m2, sy + 20 + m1, 13, 13, -1, P);
  }
  function pianoforte(c, S, s, t) {   // il pianoforte a coda, la tastiera a destra; il pianista di profilo che guarda a sinistra
    var P = S.P;
    c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.ellipse(-60, 2, 110, 8, 0, 0, 7); c.fill();
    var g = c.createLinearGradient(0, -70, 0, -30); g.addColorStop(0, '#1a0a0a'); g.addColorStop(1, '#040303');
    c.fillStyle = g;   // la cassa: curva dalla coda (sinistra) alla tastiera (destra)
    c.beginPath(); c.moveTo(-170, -40); c.quadraticCurveTo(-176, -58, -150, -62); c.quadraticCurveTo(-110, -66, -80, -56); c.quadraticCurveTo(-50, -48, -20, -54); c.lineTo(0, -54); c.lineTo(0, -34); c.lineTo(-170, -30); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(200,40,30,.35)'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-170, -40); c.quadraticCurveTo(-176, -58, -150, -62); c.quadraticCurveTo(-110, -66, -80, -56); c.quadraticCurveTo(-50, -48, -20, -54); c.lineTo(0, -54); c.stroke();
    c.fillStyle = '#060607'; c.beginPath(); c.moveTo(-160, -61); c.lineTo(-40, -112); c.lineTo(-14, -56); c.closePath(); c.fill();   // il coperchio aperto
    c.strokeStyle = 'rgba(200,40,30,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(-160, -61); c.lineTo(-40, -112); c.stroke();
    c.strokeStyle = '#060607'; c.lineWidth = 1; c.beginPath(); c.moveTo(-70, -58); c.lineTo(-48, -100); c.stroke();                        // l'asta
    c.fillStyle = '#060607'; c.fillRect(-160, -32, 6, 32); c.fillRect(-14, -34, 6, 34); c.fillRect(-92, -32, 5, 30);                        // le gambe
    c.fillStyle = 'rgba(255,70,50,.6)'; c.fillRect(-30, -64, 18, 6);                                                                      // lo spartito acceso
    c.fillStyle = PELLE_T; c.fillRect(-4, -46, 12, 4); c.fillStyle = '#050505'; for (var k = 0; k < 4; k++) c.fillRect(-3 + k * 3, -46, 1, 2);   // la tastiera
    // il pianista, sulla panca, guarda la tastiera (a sinistra)
    c.save(); c.translate(30, 0);
    c.fillStyle = '#060607'; c.fillRect(-12, -27, 24, 4); c.fillRect(-11, -23, 3, 23); c.fillRect(8, -23, 3, 23);
    c.fillStyle = FRAC; c.lineCap = 'round';
    c.strokeStyle = FRAC; c.lineWidth = 7.5; c.beginPath(); c.moveTo(2, -29); c.lineTo(-14, -29); c.lineTo(-16, -2); c.stroke();
    c.fillStyle = '#030304'; c.beginPath(); c.ellipse(-19, -1.5, 5.5, 2.2, 0, 0, 7); c.fill();
    var ch = s.a * 2.5, sy = -61 - S.respiro;
    c.beginPath(); c.moveTo(8, -28); c.lineTo(7 - ch, sy); c.lineTo(-6 - ch, sy); c.lineTo(-7, -28); c.closePath(); c.fill();
    if (!P.donna) { c.fillStyle = CAMICIA; c.beginPath(); c.moveTo(-6 - ch, sy + 1); c.lineTo(-3 - ch, sy + 1); c.lineTo(-6 - ch * 0.5, sy + 12); c.closePath(); c.fill(); }
    testa(c, -2 - ch * 1.5, sy - 12, P, -2);
    var u = Math.sin(t * 13) * 3 * s.a, v = Math.cos(t * 11) * 3 * s.a;
    braccio(c, -2 - ch, sy + 3, -32 + u, -44 - Math.abs(v), 13, 13, -1, P);
    braccio(c, 0 - ch, sy + 3, -26 - v, -44 - Math.abs(u), 13, 13, -1, P);
    c.restore();
  }
  function timpanista(c, S, s, t) {
    var P = S.P; c.save(); c.translate(0, -6); var sy = inPiedi(c, S, 1) - 6; c.restore();
    var colpo = s.colpo, alza = (1 - colpo) * 12 + 4;
    [[-24, 1], [24, 0.9]].forEach(function (d) {
      c.save(); c.translate(d[0], 0); c.scale(d[1], d[1]);
      var g = c.createLinearGradient(-20, 0, 20, 0); g.addColorStop(0, '#2a0404'); g.addColorStop(0.35, '#9a1814'); g.addColorStop(0.55, '#d8372a'); g.addColorStop(1, '#2a0404');
      c.fillStyle = g; c.beginPath(); c.moveTo(-20, -44); c.quadraticCurveTo(-20, -14, 0, -10); c.quadraticCurveTo(20, -14, 20, -44); c.closePath(); c.fill();
      c.fillStyle = '#0a0a0a'; c.fillRect(-21, -46, 42, 3);
      for (var vv = -1; vv <= 1; vv += 2) { c.fillStyle = '#c9c2b0'; c.fillRect(vv * 15 - 0.6, -46, 1.2, 6); }
      c.fillStyle = PELLE_T; c.globalAlpha = 0.85 + 0.15 * colpo; c.beginPath(); c.ellipse(0, -46, 20, 4.5, 0, 0, 7); c.fill(); c.globalAlpha = 1;
      if (colpo > 0.3) { c.strokeStyle = 'rgba(255,255,255,' + (0.6 * colpo).toFixed(2) + ')'; c.lineWidth = 0.8; c.beginPath(); c.ellipse(0, -46, 20 * (1 - colpo) + 4, 4.5 * (1 - colpo) + 1, 0, 0, 7); c.stroke(); }
      c.strokeStyle = '#0a0a0a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-12, -11); c.lineTo(-15, 0); c.moveTo(12, -11); c.lineTo(15, 0); c.moveTo(0, -10); c.lineTo(0, 0); c.stroke();
      c.restore();
    });
    var alt = Math.floor(t / 0.25) % 2;
    var hL = [-18, -52 - (alt ? alza : 4)], hR = [18, -52 - (alt ? 4 : alza)];
    braccio(c, -12, sy + 2, hL[0], hL[1], 15, 15, -1, P); braccio(c, 12, sy + 2, hR[0], hR[1], 15, 15, 1, P);
    [hL, hR].forEach(function (h, k) { c.strokeStyle = '#3a1210'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(h[0], h[1]); c.lineTo(h[0] + (k ? 6 : -6), h[1] + 10); c.stroke(); c.fillStyle = PELLE_T; c.beginPath(); c.arc(h[0] + (k ? 6 : -6), h[1] + 11, 2.4, 0, 7); c.fill(); });
  }
  function gong(c, S, s, t) {
    var P = S.P, colpo = s.colpo, sw = Math.sin(t * 7) * 0.05 * s.eco;
    c.strokeStyle = '#141008'; c.lineWidth = 4; c.beginPath(); c.moveTo(-40, 0); c.lineTo(-40, -118); c.lineTo(40, -118); c.lineTo(40, 0); c.stroke();
    c.fillStyle = OTTONE; c.beginPath(); c.arc(-40, -118, 3, 0, 7); c.arc(40, -118, 3, 0, 7); c.fill();
    c.strokeStyle = '#141008'; c.lineWidth = 3; c.beginPath(); c.moveTo(-50, 0); c.lineTo(-30, 0); c.moveTo(30, 0); c.lineTo(50, 0); c.stroke();
    c.save(); c.translate(0, -114); c.rotate(sw); c.translate(0, 52);
    c.strokeStyle = '#141008'; c.lineWidth = 1; c.beginPath(); c.moveTo(-10, -52); c.lineTo(-10, -30); c.moveTo(10, -52); c.lineTo(10, -30); c.stroke();
    var g = c.createRadialGradient(-8, -8, 2, 0, 0, 33); g.addColorStop(0, '#f0cf80'); g.addColorStop(0.45, BRONZO); g.addColorStop(0.85, '#2c1f10'); g.addColorStop(1, '#8a6a3a');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 31, 0, 7); c.fill();
    c.strokeStyle = 'rgba(0,0,0,.3)'; c.lineWidth = 0.6; for (var r = 16; r < 30; r += 3) { c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); }
    c.fillStyle = '#1a1209'; c.beginPath(); c.arc(0, 0, 12, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,220,150,.25)'; c.beginPath(); c.arc(-3, -3, 5, 0, 7); c.fill();
    if (s.eco > 0.05) { c.strokeStyle = 'rgba(255,220,150,' + (0.7 * s.eco).toFixed(2) + ')'; c.lineWidth = 1.5; for (var k = 0; k < 3; k++) { c.beginPath(); c.arc(0, 0, 14 + k * 6 + (1 - s.eco) * 8, 0, 7); c.stroke(); } }
    c.restore();
    c.save(); c.translate(58, 0); var sy = inPiedi(c, S, 1);
    var hx = -16 - 16 * (1 - colpo), hy = -66 + 6 * colpo;
    braccio(c, -12, sy + 2, hx, hy, 15, 15, -1, P); braccio(c, 12, sy + 2, 12, sy + 30, 15, 15, 1, P);
    c.strokeStyle = '#3a1210'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - 14, hy - 2); c.stroke();
    c.fillStyle = '#a01812'; c.beginPath(); c.arc(hx - 16, hy - 2, 4.2, 0, 7); c.fill();
    c.restore();
  }
  function grancassa(c, S, s) {
    var P = S.P, colpo = s.colpo;
    c.strokeStyle = '#0a0a0a'; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-10, -30); c.moveTo(26, 0); c.lineTo(10, -30); c.stroke();
    c.fillStyle = '#5a0c0a'; c.beginPath(); c.ellipse(4, -40, 13, 32, 0, 0, 7); c.fill();
    var gk = c.createRadialGradient(-10, -46, 2, -6, -40, 30); gk.addColorStop(0, '#4a1210'); gk.addColorStop(1, '#1a0505'); c.fillStyle = gk; c.beginPath(); c.ellipse(-6, -40, 27, 31, 0, 0, 7); c.fill();
    c.strokeStyle = '#2a0505'; c.lineWidth = 3; c.beginPath(); c.ellipse(-6, -40, 27, 31, 0, 0, 7); c.stroke();
    c.fillStyle = 'rgba(230,40,30,.9)'; c.font = '700 9px Georgia, serif'; c.textAlign = 'center'; c.fillText('RK', -6, -37); c.textAlign = 'left';
    if (colpo > 0.3) { c.strokeStyle = 'rgba(255,255,255,' + (0.5 * colpo).toFixed(2) + ')'; c.lineWidth = 1; c.beginPath(); c.ellipse(-6, -40, 18 * (1 - colpo) + 6, 22 * (1 - colpo) + 6, 0, 0, 7); c.stroke(); }
    c.save(); c.translate(42, 0); var sy = inPiedi(c, S, 1);
    var hx = -26 - 10 * colpo, hy = -60 + 4 * colpo;
    braccio(c, -12, sy + 2, hx, hy, 15, 15, -1, P); braccio(c, 12, sy + 2, 14, sy + 32, 15, 15, 1, P);
    c.strokeStyle = '#3a1210'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(hx, hy); c.lineTo(hx - 10, hy + 2); c.stroke(); c.fillStyle = PELLE_T; c.beginPath(); c.arc(hx - 12, hy + 2, 4.2, 0, 7); c.fill();
    c.restore();
  }
  function marimba(c, S, s, t, lungo, colore) {
    var P = S.P, L = lungo || 110;
    c.save(); c.translate(0, -8); var sy = inPiedi(c, S, 0.95) - 8; c.restore();
    c.fillStyle = '#0b0b0b'; c.fillRect(-L / 2, -36, L, 4); c.fillRect(-L / 2 + 4, -32, 3, 32); c.fillRect(L / 2 - 7, -32, 3, 32);
    for (var k = 0; k < 18; k++) {   // i tubi di risonanza sotto
      var xr = -L / 2 + 4 + k * (L - 8) / 18; c.fillStyle = 'rgba(120,30,25,.35)'; c.fillRect(xr, -32, (L - 8) / 18 - 2, 10 + (18 - k) * 0.8);
    }
    for (k = 0; k < 18; k++) {
      var x = -L / 2 + 3 + k * (L - 6) / 18, h = 12 - k * 0.4;
      var acceso = s.a > 0.2 && caso(k * 3.1 + Math.floor(t * 9)) < s.a * 0.35;
      c.fillStyle = acceso ? '#ff4a32' : (colore || '#6e120e'); c.fillRect(x, -44, (L - 6) / 18 - 1, h);
      c.fillStyle = 'rgba(255,120,100,.18)'; c.fillRect(x, -44, (L - 6) / 18 - 1, 1);
    }
    var dx = Math.sin(t * 6.3) * L * 0.25 * s.a, dy = Math.abs(Math.sin(t * 12)) * 4 * s.a;
    braccio(c, -12, sy + 3, -12 + dx, -46 - dy, 15, 15, -1, P); braccio(c, 12, sy + 3, 12 + dx * 0.7, -46 - (4 * s.a - dy), 15, 15, 1, P);
    c.fillStyle = '#b03020'; c.beginPath(); c.arc(-12 + dx - 3, -46 - dy - 2, 2, 0, 7); c.arc(12 + dx * 0.7 + 3, -46 - (4 * s.a - dy) - 2, 2, 0, 7); c.fill();
  }
  function campane(c, S, s, t) {   // le campane tubolari, e chi le suona col martelletto
    var P = S.P;
    c.strokeStyle = '#141008'; c.lineWidth = 3; c.beginPath(); c.moveTo(-26, 0); c.lineTo(-26, -122); c.lineTo(26, -122); c.lineTo(26, 0); c.stroke();
    for (var k = 0; k < 7; k++) {
      var x = -21 + k * 7, l = 92 - k * 6, sw = Math.sin(t * 6 + k) * s.eco * 2;
      c.fillStyle = ottone(c, x, 0, x + 4, 0); c.fillRect(x + sw, -118, 4, l);
      c.fillStyle = 'rgba(255,235,180,' + (0.25 + 0.5 * s.eco * caso(k + Math.floor(t * 4))).toFixed(2) + ')'; c.fillRect(x + sw + 1, -116, 1, l - 4);
    }
    c.save(); c.translate(-46, 0); var sy = inPiedi(c, S, 1);
    var bx = 30 + Math.sin(t * 5) * 6 * s.eco, by = -88 + Math.abs(Math.sin(t * 5)) * 6 * s.eco;
    braccio(c, 12, sy + 2, bx, by, 15, 15, 1, P); braccio(c, -12, sy + 2, -10, sy + 30, 15, 15, -1, P);
    c.strokeStyle = '#3a1210'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + 8, by - 8); c.stroke();
    c.restore();
  }
  function piatti(c, S, s) {
    var P = S.P, colpo = s.colpo;
    c.strokeStyle = '#141008'; c.lineWidth = 2; c.beginPath(); c.moveTo(-20, 0); c.lineTo(-20, -86); c.moveTo(-30, 0); c.lineTo(-20, -20); c.lineTo(-10, 0); c.stroke();
    c.save(); c.translate(-20, -88); c.rotate(-0.15 + Math.sin(s.t * 30) * 0.05 * colpo); c.fillStyle = ottone(c, -22, 0, 22, 0); c.beginPath(); c.ellipse(0, 0, 22, 4, 0, 0, 7); c.fill(); c.fillStyle = OTTONE3; c.beginPath(); c.arc(0, -0.5, 2, 0, 7); c.fill(); c.restore();
    if (colpo > 0.2) { c.fillStyle = 'rgba(255,240,200,' + (0.5 * colpo).toFixed(2) + ')'; c.beginPath(); c.ellipse(-20, -88, 26 + colpo * 10, 6, 0, 0, 7); c.fill(); }
    // chi suona i piatti a due: li apre e li sbatte
    c.save(); c.translate(18, 0); var sy = inPiedi(c, S, 1);
    var ap = 10 + 14 * (1 - colpo);
    [-1, 1].forEach(function (v) {
      var hx = v * ap * 0.5, hy = sy + 22;
      braccio(c, v * 12, sy + 2, hx, hy, 15, 15, v, P);
      c.save(); c.translate(hx + v * 3, hy); c.rotate(v * 1.35); c.fillStyle = ottone(c, -12, 0, 12, 0); c.beginPath(); c.ellipse(0, 0, 13, 2.6, 0, 0, 7); c.fill(); c.restore();
    });
    c.restore();
  }
  function direttore(c, S, D) {   // di spalle, sul podio: dirige il quattro quarti
    var P = S.P;
    c.fillStyle = 'rgba(0,0,0,.55)'; c.beginPath(); c.ellipse(0, 1, 22, 4, 0, 0, 7); c.fill();
    c.fillStyle = FRAC; c.strokeStyle = FRAC; c.lineCap = 'round';
    c.lineWidth = 8.5; c.beginPath(); c.moveTo(-6, -52); c.lineTo(-7, -1); c.moveTo(6, -52); c.lineTo(7, -1); c.stroke();
    c.fillStyle = '#030304'; c.beginPath(); c.ellipse(-7, -1, 6, 2.2, 0, 0, 7); c.ellipse(7, -1, 6, 2.2, 0, 0, 7); c.fill();
    var sy = -98 - S.respiro - D.su * 2;
    var g = c.createLinearGradient(-15, 0, 15, 0); g.addColorStop(0, '#060608'); g.addColorStop(0.5, '#17171e'); g.addColorStop(1, '#060608');
    c.fillStyle = g;
    c.beginPath(); c.moveTo(-15, sy + 2); c.quadraticCurveTo(-16, sy - 2, -10, sy - 2); c.lineTo(10, sy - 2); c.quadraticCurveTo(16, sy - 2, 15, sy + 2);
    c.lineTo(13, -40); c.quadraticCurveTo(12, -30, 9, -24); c.lineTo(2, -42); c.lineTo(-2, -42); c.lineTo(-9, -24); c.quadraticCurveTo(-12, -30, -13, -40); c.closePath(); c.fill();   // il frac con le code
    c.strokeStyle = 'rgba(255,255,255,.08)'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(0, sy); c.lineTo(0, -44); c.stroke();
    c.fillStyle = CAMICIA; c.fillRect(-3.5, sy - 6, 7, 3);   // il colletto
    c.fillStyle = P.pelle; c.fillRect(-3, sy - 9, 6, 4);
    c.fillStyle = P.chioma; c.beginPath(); c.arc(0, sy - 15, 9, 0, 7); c.fill();   // la nuca
    c.fillStyle = 'rgba(200,40,30,.25)'; c.beginPath(); c.arc(-2, sy - 19, 5, Math.PI, 0); c.fill();   // i capelli grigi che prendono la luce
    var rx = 14 + D.x, ry = sy - 6 + D.y, lx = -14 - D.x * 0.55, ly = sy - 2 + D.y * 0.6 - D.su * 10;
    braccio(c, 13, sy + 3, rx + 6, ry, 16, 16, -1, P);
    braccio(c, -13, sy + 3, lx - 6, ly, 16, 16, 1, P);
    var ba = -0.9 + D.x * 0.012;
    c.strokeStyle = '#f2ece0'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(rx + 6, ry); c.lineTo(rx + 6 + Math.cos(ba) * 28, ry + Math.sin(ba) * 28); c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.25)'; c.lineWidth = 3; c.beginPath(); c.moveTo(rx + 6 + Math.cos(ba) * 20, ry + Math.sin(ba) * 20); c.lineTo(rx + 6 + Math.cos(ba) * 28, ry + Math.sin(ba) * 28); c.stroke();
  }

  /* ======================= L'ORCHESTRA: chi siede dove ======================= */
  // [x, y dei piedi, scala, tipo, leggio (0/1)]  — tutti sopra la loro pedana
  var POSTI = [], PODIO = [960, 962];
  (function () {
    var i, a;
    var yp3 = 732;   // le percussioni, sulla pedana alta
    POSTI.push([545, yp3, 0.8, 'timpani'], [700, yp3, 0.8, 'campane'], [838, yp3, 0.8, 'gong'], [1010, yp3, 0.8, 'grancassa'],
      [1150, yp3, 0.8, 'marimba'], [1285, yp3, 0.78, 'glock'], [1395, yp3, 0.8, 'piatti']);
    var yp2 = 790;   // le arpe e i fiati, sulla pedana di mezzo
    POSTI.push([450, yp2, 0.86, 'arpa'], [508, yp2, 0.86, 'arpa']);
    [592, 652, 712, 772].forEach(function (x) { POSTI.push([x, yp2, 0.86, 'corno', 1]); });
    POSTI.push([848, yp2, 0.86, 'flauto', 1], [906, yp2, 0.86, 'clarinetto', 1], [964, yp2, 0.86, 'flauto', 1]);
    POSTI.push([1044, yp2, 0.86, 'tromba', 1], [1104, yp2, 0.86, 'tromba', 1], [1176, yp2, 0.86, 'trombone', 1], [1248, yp2, 0.86, 'trombone', 1], [1330, yp2, 0.88, 'tuba', 1]);
    // gli archi: due archi di cerchio attorno al podio (in prospettiva)
    function arco(R, gradi, tipo, scala) { var r = gradi * Math.PI / 180; POSTI.push([960 + R * 1.62 * Math.sin(r), 978 - R * 0.33 * Math.cos(r), scala, tipo, 1]); }
    for (i = 0; i < 6; i++) { a = -72 + i * 11; arco(372, a, 'violino', 0.98); }          // i secondi violini, dietro a sinistra
    for (i = 0; i < 4; i++) { a = 16 + i * 11; arco(372, a, 'viola', 0.98); }               // le viole, dietro a destra
    for (i = 0; i < 4; i++) { a = -72 + i * 14.5; arco(262, a, 'violino', 1.04); }          // i primi violini, davanti a sinistra
    for (i = 0; i < 4; i++) { a = 26 + i * 14.5; arco(262, a, 'violoncello', 1.04); }       // i violoncelli, davanti a destra
    POSTI.push([1520, 916, 0.98, 'contrabbasso'], [1580, 944, 1.02, 'contrabbasso']);       // i contrabbassi in fondo a destra
    POSTI.push([452, 846, 0.92, 'piano']);                                                     // il pianoforte, in fondo a sinistra
    POSTI.sort(function (p, q) { return p[1] - q[1]; });   // da dietro in avanti
  })();
  // dove sta ogni sezione (per il "solista" e le luci)
  var SEZ = { violini: 'acuti', viola: 'medi', violoncello: 'basso', contrabbasso: 'basso', corno: 'medi', tromba: 'medi', trombone: 'medi', tuba: 'basso', flauto: 'acuti', clarinetto: 'medi', arpa: 'acuti', piano: 'acuti', timpani: 'colpi', gong: 'colpi', grancassa: 'colpi', piatti: 'colpi', marimba: 'acuti', glock: 'acuti', campane: 'colpi' };

  /* ======================= LE INQUADRATURE ======================= */
  // larga: 0 (campo) .. 2 (primo piano). La regia alterna le distanze come in una ripresa vera.
  var INQ = {
    campo: { x: 960, y: 540, z: 1.0, nome: 'campo lungo', d: 0 },
    galleria: { x: 960, y: 600, z: 1.14, nome: 'dalla galleria', d: 0, drift: 1 },
    mezzo: { x: 960, y: 700, z: 1.34, nome: 'la sala', d: 0 },
    schermo: { x: 960, y: 420, z: 1.6, nome: 'lo schermo', d: 1 },
    bocca: { x: 960, y: 400, z: 2.5, nome: 'la bocca', d: 2 },
    riflesso: { x: 960, y: 868, z: 1.75, nome: 'il palco lucido', d: 1 },
    violini: { x: 680, y: 868, z: 3.1, nome: 'i violini', d: 2 },
    celli: { x: 1230, y: 872, z: 3.1, nome: 'i violoncelli', d: 2 },
    bassi: { x: 1500, y: 852, z: 3.0, nome: 'i contrabbassi', d: 2 },
    viole: { x: 1290, y: 850, z: 3.3, nome: 'le viole', d: 2 },
    ottoni: { x: 1180, y: 752, z: 3.4, nome: 'gli ottoni', d: 2 },
    corni: { x: 682, y: 752, z: 3.5, nome: 'i corni', d: 2 },
    legni: { x: 906, y: 748, z: 4.0, nome: 'i legni', d: 2 },
    percussioni: { x: 600, y: 680, z: 3.2, nome: 'i timpani', d: 2 },
    gong: { x: 880, y: 672, z: 3.4, nome: 'il gong', d: 2 },
    marimba: { x: 1220, y: 690, z: 3.3, nome: 'la marimba', d: 2 },
    arpe: { x: 485, y: 742, z: 3.4, nome: 'le arpe', d: 2 },
    piano: { x: 400, y: 800, z: 3.0, nome: 'il pianoforte', d: 2 },
    direttore: { x: 960, y: 880, z: 3.0, nome: 'il direttore', d: 2 },
    spalle: { x: 960, y: 800, z: 1.95, nome: 'dietro il direttore', d: 1 },
    solista: { x: 960, y: 880, z: 4.2, nome: 'il solista (chi suona di piu\')', d: 2, solista: 1 },
    panArchi: { x: 560, y: 878, z: 2.7, nome: 'carrello sugli archi', pan: [520, 1480], d: 1 },
    panFiati: { x: 660, y: 770, z: 3.0, nome: 'carrello sui fiati', pan: [600, 1320], d: 1 },
    panPerc: { x: 600, y: 690, z: 3.0, nome: 'carrello sulle percussioni', pan: [560, 1380], d: 1 },
    gru: { x: 960, y: 540, z: 1.0, nome: 'la gru (dalla sala allo schermo)', gru: 'schermo', d: 0 }
  };
  var PESI = {   // per sezione: quanto spesso esce ogni inquadratura, e per quanti battiti (multipli della battuta nelle parti calme)
    intro: { b: [8, 8], w: { gru: 3, campo: 2, galleria: 2, mezzo: 1.5, panArchi: 1.5, arpe: 1, riflesso: 1.2, spalle: 1.5, piano: 1 } },
    strofa: { b: [4, 8], w: { schermo: 3, spalle: 2, panArchi: 1.5, violini: 1.5, celli: 1.2, viole: 0.8, arpe: 1, direttore: 1, mezzo: 1.5, corni: 1, legni: 0.8, piano: 0.8, solista: 1.2, riflesso: 1, galleria: 0.8 } },
    build: { b: [2, 4], w: { schermo: 2, percussioni: 2, direttore: 2, spalle: 2, ottoni: 1, violini: 1, panPerc: 1, solista: 1 } },
    drop: { b: [1, 2], w: { schermo: 3.5, ottoni: 2, percussioni: 2, bassi: 1.5, celli: 1.2, gong: 1.2, marimba: 1, campo: 1.5, spalle: 1.5, direttore: 1, violini: 1, panFiati: 0.8, solista: 1.5, riflesso: 0.8 } },
    'break': { b: [8, 8], w: { schermo: 2, mezzo: 2, arpe: 2, panArchi: 2, gru: 1.5, piano: 1.5, spalle: 1, galleria: 1.5, riflesso: 1.5, legni: 0.8 } },
    rit: { b: [2, 4], w: { schermo: 3.5, ottoni: 1.5, violini: 1.5, campo: 1.5, corni: 1, direttore: 1, spalle: 1.5, panFiati: 1, solista: 1.2, celli: 1 } },
    fine: { b: [16, 16], w: { gru: 1, galleria: 1 } }
  };
  var LEGAME = { bassi: 'basso', celli: 'basso', viole: 'medi', percussioni: 'colpi', gong: 'colpi', marimba: 'acuti', violini: 'acuti', arpe: 'acuti', legni: 'acuti', piano: 'acuti', ottoni: 'medi', corni: 'medi', schermo: 'voce', panArchi: 'acuti', panFiati: 'medi', panPerc: 'colpi', solista: 'max' };
  var CALMI = { intro: 1, strofa: 1, 'break': 1, fine: 1 };

  /* ======================= IL MOTORE ======================= */
  function crea() {
    var S0 = sfondo(), BG = S0.bg, FG = S0.fg, LUCE = mascheraLuce();
    var BGb = tela(WW * 0.75, WH * 0.75), bgx = BGb.getContext('2d'); bgx.filter = 'blur(5px)'; bgx.drawImage(BG, 0, 0, BGb.width, BGb.height); bgx.filter = 'none';
    var PUB = tela(2400, 260), pbx = PUB.getContext('2d');
    (function () {
      pbx.filter = 'blur(4px)'; pbx.fillStyle = '#010101';
      for (var fila = 0; fila < 2; fila++) {
        var y0 = fila ? 150 : 70, s = fila ? 1.5 : 1.05;
        for (var x = 20; x < 2400; x += (52 + caso(x * 0.7 + fila) * 30) * s) {
          var hx = x + (caso(x + fila * 3) - 0.5) * 20, hy = y0 + (caso(x * 1.3 + fila) - 0.5) * 16;
          pbx.beginPath(); pbx.ellipse(hx, hy, 15 * s, 19 * s, 0, 0, 7); pbx.fill();
          pbx.beginPath(); pbx.ellipse(hx, hy + 55 * s, 42 * s, 38 * s, 0, Math.PI, 0); pbx.fill(); pbx.fillRect(hx - 42 * s, hy + 55 * s, 84 * s, 120);
        }
      }
      pbx.filter = 'none';
    })();
    var FARI = [[420, -60, 0.0], [960, -90, 2.1], [1500, -60, 4.2]];
    var tint = tela(480, 270), tx = tint.getContext('2d');
    var piccolo = tela(8, 8), px = piccolo.getContext('2d', { willReadFrequently: true });
    var sag = null, sx = null, bordo = null, bx = null, prec = null, pcx = null, Wc = 0, Hc = 0;
    var col = [80, 200, 120], lum = 0.5, fot = 0;
    var cam = { x: 960, y: 540, z: 1, vx: 0, vy: 0, vz: 0 }, shot = { k: 'campo', t0: -99, len: 8, d: { x: 0, y: 0 }, mov: 0 }, storia = [], forzata = null, auto = true;
    var fasi = { violini: 0, viole: 0, celli: 0, bassi: 0, slide: 0 }, inv = { basso: 0, medi: 0, acuti: 0, colpi: 0, voce: 0 }, eco = { gong: 0, campane: 0 }, tPrima = 0, silenzio = 99;
    var tipoPrima = '', tipoInizio = 0, battPrima = -1, diss = null, frusta = null, solo = null;
    var polvere = []; for (var i = 0; i < 80; i++) polvere.push([caso(i * 1.3) * WW, 120 + caso(i * 2.7) * 820, 0.5 + caso(i * 4.1) * 1.6, caso(i * 5.3) * 6.28]);
    var PERS = POSTI.map(function (p, n) { return chi(n + 3); }), PDIR = chi(99); PDIR.chioma = '#2a2826';
    function tele(W, H) { if (W === Wc && H === Hc) return; Wc = W; Hc = H; sag = tela(W, H); sx = sag.getContext('2d'); bordo = tela(W, H); bx = bordo.getContext('2d'); prec = tela(W, H); pcx = prec.getContext('2d'); }
    function base(W, H) { return Math.max(W / WW, H / WH); }
    function vista(W, H, cx, cy, z) {
      var k = base(W, H) * Math.max(1, z), hw = W / (2 * k), hh = H / (2 * k);
      cx = Math.max(hw, Math.min(WW - hw, cx)); cy = Math.max(hh, Math.min(WH - hh, cy));
      return { k: k, cx: cx, cy: cy };
    }
    // il solista: il musicista della famiglia che suona di piu' adesso
    function trovaSolista() {
      var meglio = 'medi', mv = -1; for (var f in inv) if (f !== 'voce' && inv[f] > mv) { mv = inv[f]; meglio = f; }
      var cand = POSTI.filter(function (p) { return SEZ[p[3]] === meglio && p[3] !== 'piano'; });
      if (!cand.length) cand = POSTI;
      var p = cand[Math.floor(Math.random() * cand.length)], alto = /timpani|gong|grancassa|marimba|glock|piatti|campane|contrab/.test(p[3]) ? 52 : 40;
      return { x: p[0] + 6 * p[2], y: p[1] - alto * p[2], z: p[3] === 'gong' ? 3.6 : 4.4 };
    }
    function scegli(tipo) {
      var P = PESI[tipo] || PESI.strofa, tot = 0, cand = [], ultima = storia[storia.length - 1], prima = INQ[ultima];
      for (var k in P.w) {
        if (k === ultima) continue;
        var w = P.w[k], leg = LEGAME[k], I = INQ[k];
        if (leg === 'max') w *= 0.6 + 1.6 * Math.max(inv.basso, inv.medi, inv.acuti, inv.colpi);
        else if (leg) w *= 0.6 + 1.6 * (inv[leg] || 0);
        if (storia.indexOf(k) >= 0) w *= 0.35;                         // uscita da poco: meno probabile
        if (prima && I.d === 2 && prima.d === 2) w *= 0.55;             // due primi piani di fila: meno
        if (prima && I.d === 0 && prima.d === 0) w *= 0.4;              // due campi larghi di fila: quasi mai
        cand.push([k, w]); tot += w;
      }
      var r = Math.random() * tot; for (var j = 0; j < cand.length; j++) { r -= cand[j][1]; if (r <= 0) return { k: cand[j][0], len: P.b[0] + Math.floor(Math.random() * (P.b[1] - P.b[0] + 1)) }; }
      return { k: 'schermo', len: 4 };
    }
    // il taglio. come: 'netto' (salta), 'morbido' (la camera ci va piano), 'dissolvi' (l'immagine di prima sfuma), 'frusta' (panoramica velocissima, mossa)
    function taglia(k, t, len, come, o) {
      storia.push(k); if (storia.length > 4) storia.shift();
      shot = { k: k, t0: t, len: len, mov: Math.floor(Math.random() * 4), d: { x: (Math.random() - 0.5) * 40, y: (Math.random() - 0.5) * 18 }, verso: Math.random() < 0.5 ? 1 : -1, come: come || 'netto' };
      if (INQ[k].solista) solo = trovaSolista();
      var I = INQ[k], p0 = punto(I, shot, 0);
      if (come === 'dissolvi' && o) { pcx.globalCompositeOperation = 'copy'; pcx.drawImage(o.canvas, 0, 0); pcx.globalCompositeOperation = 'source-over'; diss = { t0: performance.now(), d: 650 }; }
      if (come === 'frusta') frusta = { t0: performance.now(), d: 240, dx: Math.sign(p0.x - cam.x) || 1 };
      if (come === 'netto' || come === 'dissolvi') { cam.x = p0.x; cam.y = p0.y; cam.z = p0.z; cam.vx = cam.vy = cam.vz = 0; }
    }
    function punto(I, sh, q) {
      if (I.solista && solo) return { x: solo.x, y: solo.y, z: solo.z };
      if (I.pan) { var a = sh.verso > 0 ? I.pan[0] : I.pan[1], b = sh.verso > 0 ? I.pan[1] : I.pan[0]; return { x: lerp(a, b, liscio(q)), y: I.y + sh.d.y * 0.3, z: I.z }; }
      if (I.gru) { var J = INQ[I.gru], e = liscio(q); return { x: lerp(I.x, J.x, e), y: lerp(I.y, J.y, e), z: lerp(I.z, J.z * 0.98, e) }; }
      if (I.drift) return { x: I.x + Math.sin(q * 3) * 120 * sh.verso, y: I.y, z: I.z + q * 0.1 };
      return { x: I.x + sh.d.x, y: I.y + sh.d.y, z: I.z };
    }
    var E = {};
    E.INQ = INQ;
    E.inquadra = function (k) { if (k === 'auto' || !k) { forzata = null; auto = true; return; } if (INQ[k]) { forzata = k; auto = false; taglia(k, tPrima, 999, 'morbido'); } };
    E.automatica = function () { return auto; };
    E.inquadraturaOra = function () { return shot.k; };
    E.rettSchermo = function () { var v = E.vista; if (!v) return null; function X(x) { return (x - v.cx) * v.k + v.W / 2; } function Y(y) { return (y - v.cy) * v.k + v.H / 2; } return [X(SCR.x0), Y(SCR.y0), X(SCR.x1), Y(SCR.y1)]; };
    // la molla della camera: arriva senza scatti e senza rimbalzi
    function molla(dt, tx2, ty2, tz, rig) {
      var w = rig, z = Math.exp(-w * dt);
      ['x', 'y', 'z'].forEach(function (a, n) {
        var bersaglio = n === 0 ? tx2 : n === 1 ? ty2 : tz, v = 'v' + a, d = cam[a] - bersaglio;
        var nv = (cam[v] - w * w * d * dt) * z; cam[v] = nv; cam[a] += nv * dt;
        if (Math.abs(cam[a] - bersaglio) > (a === 'z' ? 3 : 1200)) cam[a] = bersaglio;
      });
    }
    /* S: { t, beat, fase (battiti dall'inizio), Fx, tipo (sezione), modo ('musica'|'voce'), ripresa ('video' se c'e' un video in onda), suona (bool), parla (0..1), taglio (bool) } */
    var bucoAperto = false;
    function fuoriSchermo(c) { c.beginPath(); c.rect(-20000, -20000, 40000, 40000); c.rect(SCR.x0, SCR.y0, SCR.x1 - SCR.x0, SCR.y1 - SCR.y0); c.clip('evenodd'); }
    E.disegna = function (o, scr, S) {
      bucoAperto = false;
      var W = o.canvas.width, H = o.canvas.height; tele(W, H);
      var t = S.t, dt = Math.max(0, Math.min(0.1, t - tPrima)); if (t < tPrima - 0.5) dt = 0; tPrima = t;
      var Fx = S.Fx || {}, suona = S.suona && S.modo !== 'voce';
      var mira = { basso: suona ? Math.max(Fx.basso || 0, (Fx.bassi || 0) * 0.8) : 0, medi: suona ? Math.max(Fx.voce || 0, Fx.nota || 0) * 0.9 + (Fx.energia || 0) * 0.3 : 0, acuti: suona ? Math.max(Fx.synth || 0, Fx.alti || 0) * 0.8 + (Fx.voce || 0) * 0.3 : 0, colpi: suona ? Math.max(Fx.cassa || 0, Fx.rullante || 0, Fx.batteria || 0) : 0, voce: Math.max(Fx.voce || 0, Fx.nota || 0) };
      for (var q in mira) { var v = Math.min(1, mira[q]); inv[q] += (v - inv[q]) * Math.min(1, dt * (v > inv[q] ? 12 : 2.5)); }
      if (suona && (Fx.cassa || 0) > 0.85 && Math.random() < 0.08) eco.gong = 1;
      if (suona && (Fx.rullante || 0) > 0.7) eco.campane = Math.max(eco.campane, 0.7);
      eco.gong *= Math.pow(0.4, dt); eco.campane *= Math.pow(0.3, dt);
      fasi.violini += dt * Math.PI * 2 * (0.25 + 1.3 * inv.acuti); fasi.viole += dt * Math.PI * 2 * (0.25 + 1.1 * inv.medi);
      fasi.celli += dt * Math.PI * 2 * (0.2 + 1.0 * Math.max(inv.basso, inv.medi * 0.6)); fasi.bassi += dt * Math.PI * 2 * (0.15 + 0.8 * inv.basso);
      fasi.slide += dt * (0.4 + 2 * inv.medi);
      if (scr && fot++ % 3 === 0) {
        px.drawImage(scr, 0, 0, 8, 8); var d = px.getImageData(0, 0, 8, 8).data, r = 0, g = 0, b = 0;
        for (var j = 0; j < d.length; j += 4) { r += d[j]; g += d[j + 1]; b += d[j + 2]; }
        r /= 64; g /= 64; b /= 64; var m = Math.max(r, g, b, 1); lum += ((r + g + b) / 765 - lum) * 0.3;
        col = [lerp(col[0], r / m * 255, 0.3), lerp(col[1], g / m * 255, 0.3), lerp(col[2], b / m * 255, 0.3)];
      }
      /* ---- la regia ---- */
      var fase = S.fase || 0, beat = S.beat || 0.5, batt = Math.floor(fase), nuovoBatt = batt !== battPrima; battPrima = batt;
      if (S.modo === 'voce' || S.ripresa === 'video') {
        /* la regia della VOCE: la bocca e' la ripresa principale; quando taci, ogni tanto si stacca
           (lo schermo, la sala) e torna sulla bocca. Con un VIDEO in onda la principale e' lo schermo. */
        var parla = S.modo === 'voce' ? S.parla || 0 : 0; if (parla > 0.15) silenzio = 0; else silenzio += dt;
        var kV;
        if (forzata) kV = forzata;
        else if (S.ripresa === 'video') {
          var GV = [['schermo', 9], ['campo', 3], ['schermo', 9], ['bocca', 3], ['schermo', 9], ['mezzo', 3]], tv = t % 36, qv = 0;
          kV = GV[0][0]; for (var gv = 0; gv < GV.length; gv++) { if (tv < qv + GV[gv][1]) { kV = GV[gv][0]; break; } qv += GV[gv][1]; }
        } else if (parla > 0.15 || silenzio < 4) kV = 'bocca';
        else {
          var GB = [['bocca', 6], ['schermo', 3.5], ['bocca', 6], ['campo', 3.5], ['bocca', 6], ['mezzo', 3]], tb = (silenzio - 4) % 28, qb = 0;
          kV = GB[0][0]; for (var gb = 0; gb < GB.length; gb++) { if (tb < qb + GB[gb][1]) { kV = GB[gb][0]; break; } qb += GB[gb][1]; }
        }
        if (!INQ[kV]) kV = 'bocca';
        if (kV !== shot.k && !forzata) taglia(kV, t, 999, parla > 0.15 ? 'netto' : 'dissolvi', o);   // parli: si taglia subito sulla bocca
        var dove = INQ[kV], pv = punto(dove, shot, 0);
        molla(dt, pv.x, pv.y, pv.z * (1 + 0.04 * parla), kV === 'bocca' ? 3.2 : 1.6);
        shot.k = kV;
      } else {
        var durB = (t - shot.t0) / (S.suona ? beat : 0.5);
        if (S.tipo !== tipoPrima) { tipoInizio = t; tipoPrima = S.tipo; }
        var calmo = CALMI[S.tipo], suBattuta = !S.suona || (((batt % 4) + 4) % 4 === 0);
        if (forzata) { if (shot.k !== forzata) taglia(forzata, t, 999, 'morbido'); }
        else if (S.tipo === 'build' && !S.ferma && t - tipoInizio < 0.1 && shot.k !== 'gru') {
          taglia('gru', t, 16, 'morbido');   // il build: la camera sale lenta dalla sala allo schermo, fino al drop
        } else if (S.tipo === 'drop' && S.dropInizia) {
          taglia('campo', t, 4, 'netto');     // il drop: tutta la sala, di colpo
        } else if (shot.k === 'gru' && shot.len === 16 && S.tipo !== 'build' && S.tipo !== 'intro' && durB > 1) {
          var s0 = scegli(S.tipo); taglia(s0.k, t, s0.len, 'netto', o);
        } else if (t < shot.t0 || durB > 32 || (!S.suona && durB >= shot.len) ||
          (S.suona && nuovoBatt && durB >= shot.len - 0.3 && (calmo ? suBattuta : true)) ||
          (S.suona && nuovoBatt && S.taglio && durB >= 1.5 && Math.random() < 0.3)) {
          if (!(S.tipo === 'build' && shot.k === 'gru' && durB < 32)) {
            var sc = scegli(S.tipo), come = 'netto', rr = Math.random();
            if (calmo) come = rr < 0.35 ? 'dissolvi' : rr < 0.7 ? 'morbido' : 'netto';
            else if (S.tipo === 'drop' || S.tipo === 'rit') come = rr < 0.22 ? 'frusta' : 'netto';
            taglia(sc.k, t, sc.len, come, o);
          }
        }
        // dentro l'inquadratura: la camera non sta mai ferma (carrello avanti, indietro, panoramica, a mano)
        var I = INQ[shot.k], qd = t - shot.t0, mv = shot.mov;
        var lung = shot.k === 'gru' && S.tipo === 'build' ? Math.max(4, beat * 16) : Math.max(1, shot.len * beat);
        var pt = punto(I, shot, cl(qd / lung));
        var tz = pt.z * (I.pan || I.gru || I.drift ? 1 : mv === 1 ? 1 + Math.min(0.12, qd * 0.012) : mv === 2 ? 1.06 - Math.min(0.06, qd * 0.008) : 1 + 0.004 * qd);
        var mano2 = I.d === 2 ? 1 : 0.35;   // la camera a mano nei primi piani: respira
        var tx2 = pt.x + (mv === 3 && !I.pan ? Math.sin(qd * 0.25) * 60 / I.z : 0) + Math.sin(t * 0.9 + 1.3) * 3 * mano2, ty2 = pt.y + Math.sin(t * 1.3) * 2 * mano2;
        var rig = shot.come === 'frusta' ? 22 : shot.come === 'morbido' ? 1.6 : 4.5;
        molla(dt, tx2, ty2, tz, rig);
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
      if (sfoca) { o.drawImage(BGb, 0, 0, WW, WH); o.fillStyle = 'rgba(0,0,0,.22)'; o.fillRect(0, 0, WW, WH); }
      else o.drawImage(BG, 0, 0, WW, WH);
      /* ---- 2 · lo schermo: un poco curvo ---- */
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
        // un video di YouTube in onda sullo schermo: qui si buca la tela, il video sta DIETRO (e l'orchestra, disegnata dopo, resta davanti)
        if (S.buco) { o.save(); o.globalCompositeOperation = 'destination-out'; o.fillStyle = '#000'; o.fillRect(SCR.x0, SCR.y0, sw, shh); o.restore(); }
        bucoAperto = !!S.buco;
        // il palco lucido: lo schermo ci si specchia, sfumato e rotto dalle assi
        o.save();
        o.beginPath(); o.moveTo(PED1[2], PED1[0]); o.lineTo(PED1[3], PED1[0]); o.lineTo(PED1[5], PED1[1]); o.lineTo(PED1[4], PED1[1]); o.closePath(); o.clip();
        o.globalAlpha = 0.1 + 0.1 * lum; o.translate(0, PED1[0]); o.scale(1, -0.42);
        o.drawImage(scr, ox, -ch, cw, ch);
        o.restore();
        var gr = o.createLinearGradient(0, PED1[0], 0, PED1[1]); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,.55)');
        o.save(); o.beginPath(); o.moveTo(PED1[2], PED1[0]); o.lineTo(PED1[3], PED1[0]); o.lineTo(PED1[5], PED1[1]); o.lineTo(PED1[4], PED1[1]); o.closePath(); o.fillStyle = gr; o.fill(); o.restore();
      }
      o.strokeStyle = '#020303'; o.lineWidth = 7; o.beginPath(); o.moveTo(SCR.x0 - 2, SCR.y0 - 14); o.quadraticCurveTo(960, SCR.y0 + 6, SCR.x1 + 2, SCR.y0 - 14); o.stroke();
      o.strokeStyle = 'rgba(160,200,175,.25)'; o.lineWidth = 1.2; o.beginPath(); o.moveTo(SCR.x0, SCR.y0 - 10); o.quadraticCurveTo(960, SCR.y0 + 9, SCR.x1, SCR.y0 - 10); o.stroke();
      /* ---- 3 · la luce dello schermo sulla sala ---- */
      // con il buco (il video di YouTube dietro), le luci non ci passano sopra: se no lo richiudono
      if (bucoAperto) { o.save(); fuoriSchermo(o); }
      tx.globalCompositeOperation = 'copy'; tx.drawImage(LUCE, 0, 0); tx.globalCompositeOperation = 'source-in';
      tx.fillStyle = 'rgb(' + col.map(Math.round).join(',') + ')'; tx.fillRect(0, 0, 480, 270); tx.globalCompositeOperation = 'source-over';
      o.globalCompositeOperation = 'screen'; o.globalAlpha = Math.min(0.85, 0.2 + 0.9 * lum); o.drawImage(tint, 0, 0, WW, WH);
      o.globalAlpha = 1; o.globalCompositeOperation = 'source-over';
      var cc = col.map(function (v) { return Math.round(150 + v * 0.4); }).join(',');
      if (S.modo !== 'voce') {
        o.globalCompositeOperation = 'lighter';
        var forza = (0.03 + 0.07 * Math.max(inv.basso, inv.colpi * 0.8) + (S.tipo === 'drop' ? 0.03 : 0)) * (sfoca ? 0.6 : 1);
        FARI.forEach(function (F) {
          var mx = F[0] + Math.sin(t * 0.21 + F[2]) * 260, my = 880, lw = 150 + 40 * Math.sin(t * 0.33 + F[2]);
          var gfa = o.createLinearGradient(F[0], F[1], mx, my); gfa.addColorStop(0, 'rgba(' + cc + ',' + (forza * 1.4).toFixed(3) + ')'); gfa.addColorStop(1, 'rgba(' + cc + ',' + (forza * 0.35).toFixed(3) + ')');
          o.fillStyle = gfa; o.beginPath(); o.moveTo(F[0] - 14, F[1]); o.lineTo(F[0] + 14, F[1]); o.lineTo(mx + lw, my); o.lineTo(mx - lw, my); o.closePath(); o.fill();
          var gp2 = o.createRadialGradient(mx, my, 10, mx, my, lw * 1.3); gp2.addColorStop(0, 'rgba(' + cc + ',' + (forza * 1.3).toFixed(3) + ')'); gp2.addColorStop(1, 'rgba(' + cc + ',0)');
          o.fillStyle = gp2; o.beginPath(); o.ellipse(mx, my, lw * 1.3, lw * 0.28, 0, 0, 7); o.fill();
        });
        var IQ = INQ[shot.k];
        if (IQ && IQ.d === 2 && !IQ.gru) {
          var px2 = cam.x, py2 = cam.y + 40, gq2 = o.createRadialGradient(px2, py2, 10, px2, py2, 200);
          gq2.addColorStop(0, 'rgba(' + cc + ',.12)'); gq2.addColorStop(1, 'rgba(' + cc + ',0)'); o.fillStyle = gq2; o.beginPath(); o.ellipse(px2, py2, 210, 70, 0, 0, 7); o.fill();
        }
        o.globalCompositeOperation = 'source-over';
      }
      FIAMME.forEach(function (f, n) {
        var fl = 0.75 + 0.25 * Math.sin(t * 9 + n * 2.3) * caso(n + Math.floor(t * 7)), r2 = 2.4 * f[2];
        var gl = o.createRadialGradient(f[0], f[1], 0, f[0], f[1], 16 * f[2]); gl.addColorStop(0, 'rgba(255,190,110,' + (0.35 * fl).toFixed(2) + ')'); gl.addColorStop(1, 'rgba(255,150,60,0)');
        o.fillStyle = gl; o.fillRect(f[0] - 16 * f[2], f[1] - 16 * f[2], 32 * f[2], 32 * f[2]);
        o.fillStyle = 'rgba(255,225,170,' + fl.toFixed(2) + ')'; o.beginPath(); o.ellipse(f[0], f[1], r2 * 0.6, r2 * 1.4 * fl, 0, 0, 7); o.fill();
      });
      if (bucoAperto) o.restore();
      o.restore();

      /* ---- 4 · l'orchestra: le persone su una tela a parte (poi la luce dei leggii e il bordo di luce) ---- */
      sx.setTransform(1, 0, 0, 1, 0, 0); sx.clearRect(0, 0, W, H); mondo(sx);
      LAMPADE = [];
      var bar = (fase % 4 + 4) % 4, nb = Math.floor(bar), qb = bar - nb;
      var PAT = [[0, 20], [-24, 10], [26, 10], [2, -16]];
      var p0 = PAT[(nb + 3) % 4], p1 = PAT[nb], e = liscio(Math.min(1, qb * 2.2)), rimb = Math.sin(Math.min(1, qb * 2.2) * Math.PI) * -4;
      var amp = suona ? 0.4 + 0.8 * Math.max(inv.colpi, inv.medi, inv.basso) : 0.08;
      var D = { x: lerp(p0[0], p1[0], e) * amp, y: (lerp(p0[1], p1[1], e) + rimb) * amp, su: suona ? Math.max(0, (Fx.tens || 0)) : 0 };
      var resp = Math.sin(t * 1.6) * 0.6, podioFatto = false;
      for (i = 0; i < POSTI.length; i++) {
        var Pp = POSTI[i], ty = Pp[3], z = Pp[2], semeP = i * 0.37, St = { respiro: resp * (0.6 + caso(i) * 0.6), z: 1, P: PERS[i], t: t, i: i };
        if (!podioFatto && Pp[1] > PODIO[1]) { podioFatto = true; disegnaDirettore(); }
        var verso = (960 - Pp[0]) / 960 * 0.035, fa = /violin|viola/.test(ty) ? inv.acuti : /cello|contrab/.test(ty) ? inv.basso : /tromb|corno|tuba/.test(ty) ? inv.medi : inv.colpi;
        ONDA = suona ? verso * (0.4 + fa) + Math.sin(t * 1.7 + i * 1.3 + (fasi.violini + fasi.celli) * 0.15) * 0.06 * fa - (/tromb|tuba/.test(ty) ? 0.05 * fa : 0) : verso * 0.3 + Math.sin(t * 0.6 + i) * 0.008;
        sx.save(); sx.translate(Pp[0], Pp[1]); sx.scale(z, z);
        if (ty === 'violino' || ty === 'viola') { var fv = ty === 'viola' ? fasi.viole : fasi.violini, av = ty === 'viola' ? inv.medi : inv.acuti; violino(sx, St, Math.sin(fv + semeP * 0.15), { a: av, z: ty === 'viola' ? 1.15 : 1 }); }
        else if (ty === 'violoncello') violoncello(sx, St, Math.sin(fasi.celli + semeP * 0.1), { a: Math.max(inv.basso, inv.medi * 0.6) });
        else if (ty === 'contrabbasso') contrabbasso(sx, St, Math.sin(fasi.bassi + semeP * 0.1), { a: inv.basso });
        else if (ty === 'corno') corno(sx, St, { a: inv.medi });
        else if (ty === 'tromba' || ty === 'trombone' || ty === 'tuba' || ty === 'flauto' || ty === 'clarinetto') fiato(sx, St, { a: ty === 'tuba' ? inv.basso : ty === 'flauto' ? inv.acuti : inv.medi, slide: 0.5 + 0.5 * Math.sin(fasi.slide * 3 + i), lampo: 0.5 + 0.5 * Math.sin(t * 20 + i) }, ty);
        else if (ty === 'arpa') arpa(sx, St, { a: inv.acuti }, t, i);
        else if (ty === 'piano') pianoforte(sx, St, { a: Math.max(inv.acuti, inv.medi) }, t + i);
        else if (ty === 'timpani') timpanista(sx, St, { colpo: suona ? Math.max(Fx.cassa || 0, inv.basso * 0.4) : 0 }, t);
        else if (ty === 'gong') gong(sx, St, { colpo: Math.max(0, eco.gong - 0.6) * 2.5, eco: eco.gong }, t);
        else if (ty === 'grancassa') grancassa(sx, St, { colpo: suona ? Fx.cassa || 0 : 0 });
        else if (ty === 'marimba') marimba(sx, St, { a: inv.acuti }, t + 1);
        else if (ty === 'glock') marimba(sx, St, { a: inv.acuti * 0.8 }, t * 1.3 + 4, 86, '#3a3634');
        else if (ty === 'campane') campane(sx, St, { eco: eco.campane }, t);
        else if (ty === 'piatti') piatti(sx, St, { colpo: suona ? Fx.rullante || 0 : 0, t: t });
        ONDA = 0;
        if (Pp[4]) leggio(sx, ty === 'violoncello' ? 30 : 26, 7, /tromb|tuba|corno|flauto|clarin/.test(ty) ? 30 : 34);
        sx.restore();
      }
      if (!podioFatto) disegnaDirettore();
      function disegnaDirettore() {
        sx.save(); sx.translate(PODIO[0], PODIO[1]); sx.scale(1.12, 1.12); direttore(sx, { respiro: resp, P: PDIR }, D); sx.restore();
        // il leggio grande del direttore, davanti a lui (lo vediamo da dietro: la partitura accesa)
        sx.save(); sx.translate(PODIO[0], PODIO[1] - 6); sx.fillStyle = 'rgba(255,70,50,.7)'; sx.fillRect(-14, -68, 28, 2); sx.restore();
      }
      // SAGOME NERE: persone e strumenti diventano un'ombra sola, piena. Li disegna solo la luce che li prende di taglio.
      sx.save(); sx.setTransform(1, 0, 0, 1, 0, 0); sx.globalCompositeOperation = 'source-in'; sx.fillStyle = '#030202'; sx.fillRect(0, 0, W, H); sx.restore();
      // il controluce: lo schermo dietro e le lampadine dei leggii accendono un filo sui contorni
      // il colore del filo: rosso caldo, un po' del colore dello schermo
      var rc = [Math.round(205 + col[0] * 0.2), Math.round(48 + col[1] * 0.35), Math.round(38 + col[2] * 0.3)], lu = 0.55 + 0.4 * lum, off = Math.max(1.2, k * 1.1);
      bx.setTransform(1, 0, 0, 1, 0, 0); bx.globalCompositeOperation = 'copy'; bx.drawImage(sag, 0, 0);
      bx.globalCompositeOperation = 'source-in'; bx.fillStyle = 'rgb(' + rc.join(',') + ')'; bx.fillRect(0, 0, W, H);
      // un filo piu' chiaro dove c'e' una lampadina vicina
      bx.globalCompositeOperation = 'source-atop';
      LAMPADE.forEach(function (L) {
        var R = 30 * L[2], gl = bx.createRadialGradient(L[0], L[1], 0, L[0], L[1], R);
        gl.addColorStop(0, 'rgba(255,170,140,.9)'); gl.addColorStop(1, 'rgba(255,90,60,0)');
        bx.fillStyle = gl; bx.fillRect(L[0] - R, L[1] - R, R * 2, R * 2);
      });
      bx.globalCompositeOperation = 'source-over';
      o.save(); o.setTransform(1, 0, 0, 1, 0, 0);
      // il controluce dietro l'orchestra: una foschia rossa bassa, cosi' le sagome si staccano dal fondo
      var cxp = W / 2 - V.cx * k + 960 * k, cyp = H / 2 - V.cy * k + 700 * k, gr = o.createRadialGradient(cxp, cyp, 0, cxp, cyp, 760 * k);
      gr.addColorStop(0, 'rgba(120,16,12,' + (0.34 + 0.22 * lum).toFixed(2) + ')'); gr.addColorStop(0.55, 'rgba(70,8,6,.16)'); gr.addColorStop(1, 'rgba(40,4,4,0)');
      o.globalCompositeOperation = 'screen'; o.save(); o.translate(cxp, cyp); o.scale(1, 0.42); o.translate(-cxp, -cyp); o.fillStyle = gr; o.fillRect(0, 0, W, H / 0.42 + H); o.restore();
      o.globalCompositeOperation = 'source-over';
      // il filo di luce: solo in alto (la luce arriva da sopra e da dietro), come un taglio sulle spalle e le teste
      o.globalAlpha = lu; o.drawImage(bordo, 0, -off);
      o.globalAlpha = lu * 0.35; o.drawImage(bordo, -off * 0.6, -off * 0.6); o.drawImage(bordo, off * 0.6, -off * 0.6);
      o.globalAlpha = 1; o.drawImage(sag, 0, 0); o.restore();
      // la carta degli spartiti, accesa dalle lampadine: l'unica cosa chiara davanti alle sagome
      o.save(); o.setTransform(1, 0, 0, 1, 0, 0);
      LAMPADE.forEach(function (L) { o.fillStyle = 'rgba(255,200,180,.6)'; o.fillRect(L[0] - 7 * L[2], L[1] + 1.6 * L[2], 14 * L[2], 0.8 * L[2]); });
      o.restore();
      // il bagliore delle lampadine (sopra le persone, nella foschia)
      o.save(); o.globalCompositeOperation = 'lighter';
      LAMPADE.forEach(function (L) { var R = 9 * L[2], gl = o.createRadialGradient(L[0], L[1], 0, L[0], L[1], R); gl.addColorStop(0, 'rgba(255,60,40,.22)'); gl.addColorStop(1, 'rgba(255,40,30,0)'); o.fillStyle = gl; o.fillRect(L[0] - R, L[1] - R, R * 2, R * 2); });
      o.restore();

      /* ---- 5 · davanti: le balaustre, il pubblico, la polvere nella luce, il velo ---- */
      o.save(); mondo(o); o.drawImage(FG, 0, 0, WW, WH);
      if (cam.z < 1.8 && S.modo !== 'voce') {
        var px3 = -240 + (cam.x - 960) * -0.35, bob = (suona ? inv.colpi * 6 : 0) + Math.sin(t * 2.2) * 1.5;
        o.globalAlpha = 0.97; o.drawImage(PUB, px3, 1010 - bob + (cam.y - 560) * 0.15, 2400, 260); o.globalAlpha = 1;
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
      vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(0,0,0,.6)'); o.fillStyle = vg;
      if (bucoAperto) { o.save(); var vv = E.vista; if (vv) { var R0 = E.rettSchermo(); o.beginPath(); o.rect(0, 0, W, H); o.rect(R0[0], R0[1], R0[2] - R0[0], R0[3] - R0[1]); o.clip('evenodd'); } o.fillRect(0, 0, W, H); o.restore(); }
      else o.fillRect(0, 0, W, H);
      // i passaggi: la dissolvenza (l'inquadratura di prima che sfuma) e la frustata (mossa orizzontale)
      if (diss) {
        var qd2 = (performance.now() - diss.t0) / diss.d;
        if (qd2 >= 1) diss = null; else { o.globalAlpha = Math.pow(1 - qd2, 1.4); o.drawImage(prec, 0, 0); o.globalAlpha = 1; }
      }
      if (frusta) {
        var qf = (performance.now() - frusta.t0) / frusta.d;
        if (qf >= 1) frusta = null;
        else { var fz = Math.sin(qf * Math.PI), sp = W * 0.05 * fz; pcx.globalCompositeOperation = 'copy'; pcx.drawImage(o.canvas, 0, 0); pcx.globalCompositeOperation = 'source-over'; for (var f2 = 1; f2 <= 4; f2++) { o.globalAlpha = 0.22 * fz; o.drawImage(prec, -frusta.dx * sp * f2 / 4, 0); } o.globalAlpha = 1; }
      }
      o.restore();
    };
    return E;
  }
  window.Sala = { crea: crea, INQ: INQ };
})();
