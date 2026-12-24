/* ============================================================
   RADIO KaOsS — LO STUDIO IN FONDO AL POZZO
   Una radio pirata scavata nella pietra di un pozzo. All'ingresso
   l'insegna al neon e il vetro della sala, con Edward e Charles in
   onda; poi cinque nicchie, una per schermo, e sopra ogni schermo il
   mondo del suo episodio; in fondo i dischi, il trasmettitore e la
   bocca del pozzo.

   Come le altre stanze di belle.js: la pietra e tutto quello che sta
   fermo si dipinge una volta sola, a pezzi. Qui sotto, in B.radio, c'è
   solo quello che si muove.
   ============================================================ */
(function (root) {
  "use strict";
  var M = root.MUSEO || (root.MUSEO = {}), B = M.BELLE;
  if (!B || !B.fondo) return;
  var A = B.attrezzi, hash = A.hash, rr = A.rr, tocca = A.tocca, chiazze = A.chiazze;
  var H = 1000, TAU = 6.2832, MONO = "Consolas, Inconsolata, monospace";

  /* le nicchie: PASSO è il passo degli schermi in world.js */
  var PASSO = 828, PRIMO = 1212;
  var NICCHIE = [
    { luce: "#a8c4ff", bordo: "#7f97c8" },   /* il pozzo: la luna */
    { luce: "#5fe0b0", bordo: "#4f9a80" },   /* il sottosuolo: i funghi */
    { luce: "#ff7a34", bordo: "#c4552a" },   /* il diavolo: il fuoco */
    { luce: "#8fd0e8", bordo: "#6f93a0" },   /* la guerra: i riflettori */
    { luce: "#ff6ab8", bordo: "#c2558c" }    /* gli sponsor: i neon */
  ];
  function nicchia(i) { var x = PRIMO + i * PASSO; return { x: x, L: x + 62, R: x + PASSO - 62, T: 92, Bo: 380, cx: x + PASSO / 2 }; }

  /* la musica: non c'è un misuratore vero, c'è un ritmo che sale
     quando la radio del sito sta suonando davvero */
  function suona() { var R = M.RADIO; return !!(R && R.on); }
  function liv(t, i) {
    var v = Math.abs(Math.sin(t * 5.2 + i * 1.7) * Math.sin(t * 2.3 + i * 0.9)) * 0.6 + Math.pow(Math.abs(Math.sin(t * 3.9 + i * 0.35)), 6) * 0.4;
    return v * (suona() ? 1 : 0.62) + 0.06;
  }
  function cerchio(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
  function tondo(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function alone(g, x, y, r, col, a) {
    var gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, M.SCENE.rgba(col, a)); gr.addColorStop(0.45, M.SCENE.rgba(col, a * 0.32)); gr.addColorStop(1, M.SCENE.rgba(col, 0));
    g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  var luce = B.luce;
  function neon(g, txt, x, y, px, col, al) {
    g.save(); g.font = "700 " + px + "px " + MONO; g.textAlign = al || "center"; g.lineJoin = "round";
    g.shadowColor = col; g.shadowBlur = px * 0.7; g.strokeStyle = col; g.lineWidth = Math.max(2, px * 0.07); g.strokeText(txt, x, y); g.strokeText(txt, x, y);
    g.shadowBlur = px * 0.16; g.fillStyle = "#fff3ea"; g.fillText(txt, x, y); g.restore();
  }

  /* ---- la sagoma del coniglio: torna in tre nicchie ------------- */
  function coniglio(g, x, y, s, col, dir, elmo) {
    g.save(); g.translate(x, y); g.scale(s * (dir || 1), s); g.fillStyle = col;
    g.beginPath(); g.ellipse(0, -16, 12, 17, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(5, -38, 9, 9, 0, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(0, -57, 3.4, 15, -0.18, 0, TAU); g.fill(); g.beginPath(); g.ellipse(8, -57, 3.4, 15, 0.16, 0, TAU); g.fill();
    g.beginPath(); g.ellipse(4, -2, 14, 4, 0, 0, TAU); g.fill();
    if (elmo) { g.beginPath(); g.arc(5, -41, 11, Math.PI, 0); g.fill(); g.fillRect(-8, -42, 27, 3); g.save(); g.translate(8, -22); g.rotate(-0.16); g.fillRect(-10, -2, 44, 3.4); g.fillRect(-14, -1, 10, 7); g.fillRect(30, -6, 1.6, 5); g.restore(); }
    g.restore();
  }

  /* ============================================================
     LA PIETRA
     ============================================================ */
  var SASSI = ["#594741", "#4d3e3a", "#655049", "#453a39", "#5b504a", "#6d564b"];
  function pietra(g, a, b, y0, y1, seme) {
    g.fillStyle = "#171110"; g.fillRect(a, y0, b - a, y1 - y0);
    var hh = 47, r, c;
    for (r = 0; y0 + r * hh < y1; r++) {
      var w = 104, off = (r % 2) * 52;
      for (c = Math.floor((a - off) / w) - 1; c * w + off < b; c++) {
        var q = seme + r * 57.3 + c * 3.77, x = c * w + off + rr(q, -9, 9), ww = w - 5 + rr(q + 1, -9, 9), y = y0 + r * hh + 2.5, h = hh - 5;
        g.fillStyle = SASSI[Math.floor(hash(q + 2) * 6)]; tondo(g, x, y, ww, h, 7); g.fill();
        g.fillStyle = "rgba(255,226,200,0.13)"; g.fillRect(x + 6, y + 1, ww - 12, 2.4);
        g.fillStyle = "rgba(0,0,0,0.26)"; g.fillRect(x + 4, y + h - 8, ww - 8, 8);
        if (hash(q + 3) > 0.6) { g.strokeStyle = "rgba(12,6,5,0.5)"; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x + ww * hash(q + 4), y + 2); g.lineTo(x + ww * hash(q + 5), y + h * 0.5); g.lineTo(x + ww * hash(q + 6), y + h); g.stroke(); }
        if (hash(q + 7) > 0.86) { g.fillStyle = "rgba(76,120,88,0.34)"; g.beginPath(); g.ellipse(x + ww * hash(q + 8), y + h, rr(q + 9, 14, 40), rr(q + 10, 5, 13), 0, 0, TAU); g.fill(); }
      }
    }
    chiazze(g, a, b, y0, y1, 150, seme + 5, "10,5,6", 0.5);
    chiazze(g, a, b, y0, y1, 120, seme + 9, "255,170,110", 0.07);
  }

  function soffitto(g, a, b) {
    var x, i, gr = g.createLinearGradient(0, 0, 0, 74); gr.addColorStop(0, "#080506"); gr.addColorStop(1, "#1d1513"); g.fillStyle = gr; g.fillRect(a, 0, b - a, 74);
    /* la trave di ferro e i mazzi di cavi che ci corrono sopra */
    g.fillStyle = "#33292a"; g.fillRect(a, 48, b - a, 20); g.fillStyle = "rgba(255,214,190,0.22)"; g.fillRect(a, 48, b - a, 2); g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(a, 66, b - a, 8);
    for (x = Math.floor(a / 46) * 46; x < b; x += 46) { g.fillStyle = "rgba(255,220,200,0.24)"; cerchio(g, x, 58, 2.4); g.fill(); }
    var COL = ["#171214", "#7a2320", "#20262b", "#2f5a4c", "#94702c", "#1a1517"];
    for (i = 0; i < 6; i++) {
      g.strokeStyle = COL[i]; g.lineWidth = 4 + (i % 3); g.beginPath();
      for (x = Math.floor(a / 40) * 40 - 40; x < b + 40; x += 20) { var fase = ((x % 414) + 414) % 414 / 414, y = 16 + i * 6 + Math.sin(fase * Math.PI) * (20 + i * 7) - 6; g.lineTo(x, y); }
      g.stroke();
    }
    for (x = Math.floor(a / 414) * 414; x < b + 30; x += 414) { g.fillStyle = "#4a3c3b"; g.fillRect(x - 7, 4, 14, 50); g.fillStyle = "rgba(255,224,206,0.3)"; g.fillRect(x - 7, 4, 2, 50); }
    gr = g.createLinearGradient(0, 74, 0, 170); gr.addColorStop(0, "rgba(6,3,4,0.6)"); gr.addColorStop(1, "rgba(6,3,4,0)"); g.fillStyle = gr; g.fillRect(a, 74, b - a, 96);
  }

  /* ============================================================
     L'INGRESSO: l'insegna, le radio vecchie, il vetro della sala
     ============================================================ */
  var VETRO = { x: 648, y: 136, w: 530, h: 400 };
  function insegna(g) {                       /* 400×400: si incolla a x 236, y 96 */
    g.save(); g.strokeStyle = "#ffb27a"; g.lineWidth = 4; g.lineCap = "round"; g.shadowColor = "#ff7a30"; g.shadowBlur = 20;
    /* il traliccio */
    g.beginPath(); g.moveTo(154, 196); g.lineTo(196, 60); g.lineTo(204, 60); g.lineTo(246, 196);
    for (var i = 0; i < 4; i++) { var y = 196 - i * 34, w = 46 - i * 10.4; g.moveTo(200 - w, y); g.lineTo(200 + w - 10, y - 34); g.moveTo(200 + w, y); g.lineTo(200 - w + 10, y - 34); }
    g.moveTo(200, 60); g.lineTo(200, 34); g.stroke(); g.restore();
    neon(g, "RADIO", 200, 258, 62, "#ff8a3c"); neon(g, "KaOsS", 200, 346, 104, "#ff2c22"); neon(g, "DAL FONDO DEL POZZO", 200, 384, 17, "#ffa45c");
  }
  function radioVecchia(g, x, y, w, h, col, seme) {
    var gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, M.SCENE.mix(col, "#ffffff", 0.22)); gr.addColorStop(0.3, col); gr.addColorStop(1, M.SCENE.mix(col, "#000000", 0.55));
    g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x + 8, y + 8, w, h - 8); g.fillStyle = gr; tondo(g, x, y, w, h, 12); g.fill(); g.strokeStyle = "rgba(0,0,0,0.6)"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#17100c"; tondo(g, x + 12, y + 14, w * 0.5, h - 30, 6); g.fill(); g.strokeStyle = "rgba(230,180,120,0.42)"; g.lineWidth = 2;
    for (var i = 0; i < 9; i++) { g.beginPath(); g.moveTo(x + 18, y + 20 + i * (h - 42) / 8); g.lineTo(x + w * 0.5 + 6, y + 20 + i * (h - 42) / 8); g.stroke(); }
    var dx = x + w * 0.5 + 24, dw = w * 0.5 - 36; g.fillStyle = "#ffcf83"; tondo(g, dx, y + 16, dw, h * 0.3, 4); g.fill(); alone(g, dx + dw / 2, y + 16 + h * 0.15, 70, "#ffb050", 0.35);
    g.fillStyle = "#4a2a14"; for (i = 0; i < 9; i++) g.fillRect(dx + 5 + i * (dw - 10) / 8, y + 20, 1.6, i % 2 ? 6 : 11); g.fillStyle = "#c4211c"; g.fillRect(dx + dw * hash(seme), y + 18, 2.4, h * 0.3 - 4);
    for (i = 0; i < 2; i++) { cerchio(g, dx + dw * (0.22 + i * 0.56), y + h - 28, 12); g.fillStyle = "#1d1410"; g.fill(); g.strokeStyle = "#d8b684"; g.lineWidth = 2; g.stroke(); g.beginPath(); g.moveTo(dx + dw * (0.22 + i * 0.56), y + h - 28); g.lineTo(dx + dw * (0.22 + i * 0.56) + 7, y + h - 35); g.stroke(); }
  }
  function salaRadio(g) {
    var V = VETRO, x = V.x, y = V.y, w = V.w, h = V.h, i, j;
    g.save(); g.shadowColor = "rgba(0,0,0,0.8)"; g.shadowBlur = 30; g.fillStyle = "#1a1416"; g.fillRect(x - 22, y - 22, w + 44, h + 44); g.restore();
    /* il fondo: la gommapiuma a piramidi, vino e petrolio */
    var p = 44; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (i = 0; i * p < w; i++) for (j = 0; j * p < h; j++) {
      var X = x + i * p, Y = y + j * p, pet = (i + j) % 2, c = pet ? ["#8c2c34", "#6b1f29", "#4a141c", "#2e0c12"] : ["#2c5a60", "#214549", "#163236", "#0d2023"], m = p / 2;
      [[0, 0, p, 0], [0, 0, 0, p], [p, 0, p, p], [0, p, p, p]].forEach(function (q, k) { g.fillStyle = c[k]; g.beginPath(); g.moveTo(X + q[0], Y + q[1]); g.lineTo(X + q[2], Y + q[3]); g.lineTo(X + m, Y + m); g.fill(); });
    }
    g.restore();
    alone(g, x + w * 0.5, y + 70, 380, "#ffb468", 0.55);
    /* i dischi d'oro e la mensola dei nastri */
    [[70, 74], [150, 62]].forEach(function (d) { g.fillStyle = "#15100e"; g.fillRect(x + d[0] - 32, y + d[1] - 32, 64, 64); g.fillStyle = "#d9a441"; cerchio(g, x + d[0], y + d[1], 25); g.fill(); g.strokeStyle = "rgba(90,56,10,0.6)"; g.lineWidth = 1; for (var k = 0; k < 4; k++) { cerchio(g, x + d[0], y + d[1], 11 + k * 4); g.stroke(); } g.fillStyle = "#b8231c"; cerchio(g, x + d[0], y + d[1], 8); g.fill(); });
    g.fillStyle = "#3a2a20"; g.fillRect(x + w - 200, y + 104, 184, 9);
    for (i = 0; i < 17; i++) { var hh = rr(i, 40, 62); g.fillStyle = ["#b8231c", "#e0c79a", "#2c6a62", "#d98a2c", "#4a3a52"][i % 5]; g.fillRect(x + w - 196 + i * 10.6, y + 104 - hh, 9, hh); g.fillStyle = "rgba(255,255,255,0.5)"; g.fillRect(x + w - 194 + i * 10.6, y + 104 - hh + 8, 5, 12); }
    /* il registratore a bobine, contro il muro (le bobine girano dopo) */
    g.fillStyle = "#2a2628"; g.fillRect(x + w / 2 - 78, y + 34, 156, 116); g.strokeStyle = "rgba(255,230,204,0.35)"; g.lineWidth = 2; g.strokeRect(x + w / 2 - 78, y + 34, 156, 116); g.fillStyle = "#0e0c0d"; g.fillRect(x + w / 2 - 30, y + 112, 60, 26);
    g.fillStyle = "#ffcf83"; g.fillRect(x + w / 2 - 68, y + 124, 26, 14); g.fillRect(x + w / 2 + 42, y + 124, 26, 14);
  }
  /* il bancone davanti ai due, e il telaio del vetro: vanno SOPRA di loro */
  function bancoRadio(g) {                    /* 580×440, incollato a VETRO -24 */
    g.translate(24 - VETRO.x, 24 - VETRO.y);
    var V = VETRO, x = V.x, y = V.y, w = V.w, h = V.h, by = y + h - 104, i, j, gr;
    gr = g.createLinearGradient(0, by, 0, y + h); gr.addColorStop(0, "#7a4a2c"); gr.addColorStop(0.16, "#4b2a1a"); gr.addColorStop(1, "#1c0f0b"); g.fillStyle = gr; g.fillRect(x, by, w, 104); g.fillStyle = "rgba(255,220,176,0.5)"; g.fillRect(x, by, w, 2.4);
    /* il mixer, inclinato verso di noi */
    g.fillStyle = "#1b191c"; g.beginPath(); g.moveTo(x + 130, by + 16); g.lineTo(x + w - 130, by + 16); g.lineTo(x + w - 104, y + h); g.lineTo(x + 104, y + h); g.fill();
    for (i = 0; i < 16; i++) { var X = x + 146 + i * 16; g.fillStyle = "#050506"; g.fillRect(X, by + 48, 3, 44); g.fillStyle = ["#e8ded0", "#d8302a", "#e8ded0", "#4bc0a0"][i % 4]; g.fillRect(X - 4, by + 52 + rr(i + 3, 0, 32), 11, 7); for (j = 0; j < 2; j++) { g.fillStyle = "#6d6668"; cerchio(g, X + 1.5, by + 25 + j * 12, 3.6); g.fill(); } }
    /* le aste a braccio dei due microfoni */
    [[x + 74, x + 128], [x + w - 74, x + w - 128]].forEach(function (q) { g.strokeStyle = "#0d0c0e"; g.lineWidth = 7; g.lineCap = "round"; g.beginPath(); g.moveTo(q[0] - (q[1] - q[0]), by + 6); g.lineTo(q[0] - (q[1] - q[0]) * 0.6, by - 96); g.lineTo(q[1], by - 44); g.stroke(); g.strokeStyle = "rgba(255,220,190,0.4)"; g.lineWidth = 1.6; g.stroke(); g.fillStyle = "#1c1b1e"; tondo(g, q[1] - 13, by - 66, 26, 44, 12); g.fill(); g.strokeStyle = "rgba(255,226,200,0.55)"; g.lineWidth = 1.4; for (var k = 0; k < 5; k++) { g.beginPath(); g.moveTo(q[1] - 11, by - 58 + k * 6); g.lineTo(q[1] + 11, by - 58 + k * 6); g.stroke(); } g.fillStyle = "#d8302a"; g.fillRect(q[1] - 13, by - 28, 26, 5); });
    /* il riflesso del vetro */
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = "rgba(255,240,226,0.055)"; g.beginPath(); g.moveTo(x + 40, y); g.lineTo(x + 170, y); g.lineTo(x + 20, y + h); g.lineTo(x - 110, y + h); g.fill(); g.beginPath(); g.moveTo(x + 210, y); g.lineTo(x + 250, y); g.lineTo(x + 100, y + h); g.lineTo(x + 60, y + h); g.fill(); g.restore();
    /* il telaio di ferro, coi bulloni */
    g.strokeStyle = "#3b3032"; g.lineWidth = 20; g.strokeRect(x - 10, y - 10, w + 20, h + 20); g.strokeStyle = "rgba(255,220,196,0.36)"; g.lineWidth = 2; g.strokeRect(x - 19, y - 19, w + 38, h + 38); g.strokeStyle = "rgba(0,0,0,0.7)"; g.strokeRect(x, y, w, h);
    for (i = 0; i <= 8; i++) { g.fillStyle = "rgba(255,222,200,0.42)"; cerchio(g, x + i * w / 8, y - 11, 3.4); g.fill(); cerchio(g, x + i * w / 8, y + h + 11, 3.4); g.fill(); }
  }
  /* Edward: capelli in disordine, cuffie, la giacca rossa. La faccia non
     si vede, è controluce */
  function edward(g, x, y, t) {
    var v = liv(t, 3), n = Math.sin(t * 1.3) * 3 + v * 3;
    g.fillStyle = "#5e1816"; g.beginPath(); g.moveTo(x - 74, y + 120); g.quadraticCurveTo(x - 72, y + 44, x - 26, y + 34); g.lineTo(x + 26, y + 34); g.quadraticCurveTo(x + 72, y + 44, x + 74, y + 120); g.fill();
    g.fillStyle = "#160e10"; g.beginPath(); g.moveTo(x - 16, y + 34); g.lineTo(x + 16, y + 34); g.lineTo(x + 4, y + 120); g.lineTo(x - 4, y + 120); g.fill(); g.strokeStyle = "rgba(255,190,140,0.5)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 72, y + 92); g.quadraticCurveTo(x - 68, y + 46, x - 28, y + 35); g.stroke();
    g.save(); g.translate(x, y + n); g.fillStyle = "#c79a7c"; g.fillRect(-9, 18, 18, 22); g.beginPath(); g.ellipse(0, 0, 24, 30, 0, 0, TAU); g.fill();
    g.fillStyle = "rgba(60,22,20,0.55)"; g.beginPath(); g.ellipse(-5, 4, 22, 28, 0, 0, TAU); g.fill();
    g.fillStyle = "#17100f"; g.fillRect(4, -5, 8, 3); g.fillRect(-12, -5, 8, 3); g.fillStyle = "#3a0d0c"; g.beginPath(); g.ellipse(4, 15, 7, 1.6 + v * 6, 0, 0, TAU); g.fill();
    g.fillStyle = "#1c1112"; g.beginPath(); g.moveTo(-27, 2); for (var i = 0; i <= 10; i++) { var a = Math.PI + i / 10 * Math.PI; g.lineTo(Math.cos(a) * (26 + (i % 2) * 9), -4 + Math.sin(a) * (30 + (i % 2) * 9)); } g.lineTo(27, 2); g.lineTo(20, -12); g.lineTo(6, -9); g.lineTo(-4, -15); g.lineTo(-20, -8); g.fill();
    cuffie(g); g.restore();
  }
  /* Charles: il cappuccio nero e la faccia dipinta da pagliaccio */
  function charles(g, x, y, t) {
    var v = liv(t, 11), n = Math.sin(t * 1.1 + 2) * 4 - v * 4;
    g.fillStyle = "#1a191f"; g.beginPath(); g.moveTo(x - 70, y + 120); g.quadraticCurveTo(x - 66, y + 48, x - 24, y + 36); g.lineTo(x + 24, y + 36); g.quadraticCurveTo(x + 66, y + 48, x + 70, y + 120); g.fill(); g.strokeStyle = "rgba(140,190,220,0.45)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x + 68, y + 92); g.quadraticCurveTo(x + 64, y + 50, x + 26, y + 38); g.stroke();
    g.save(); g.translate(x, y + n); g.rotate(Math.sin(t * 0.8) * 0.07);
    g.fillStyle = "#24232b"; g.beginPath(); g.moveTo(-34, 38); g.quadraticCurveTo(-46, -34, 0, -46); g.quadraticCurveTo(46, -34, 34, 38); g.fill(); g.strokeStyle = "rgba(150,190,216,0.4)"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#f0dccd"; g.beginPath(); g.ellipse(0, 0, 23, 29, 0, 0, TAU); g.fill(); g.fillStyle = "#6b4528"; g.beginPath(); g.moveTo(-22, -10); g.quadraticCurveTo(0, -40, 22, -10); g.quadraticCurveTo(6, -20, -22, -10); g.fill();
    for (var i = -1; i < 2; i += 2) { g.fillStyle = "#fff"; g.beginPath(); g.ellipse(i * 9, -4, 7, 9, 0, 0, TAU); g.fill(); g.fillStyle = "#2a5aa8"; g.beginPath(); g.moveTo(i * 9, -16); g.lineTo(i * 9 + 3, -9); g.lineTo(i * 9 - 3, -9); g.fill(); g.beginPath(); g.moveTo(i * 9 - 2.4, 3); g.lineTo(i * 9 + 2.4, 3); g.lineTo(i * 9, 12); g.fill(); g.fillStyle = "#10131a"; if (Math.sin(t * 0.7 + 1) < 0.985) cerchio(g, i * 9 + 1, -3, 2.8); g.fill(); }
    g.fillStyle = "#d8261f"; cerchio(g, 0, 5, 5); g.fill(); g.beginPath(); g.moveTo(-17, 9); g.quadraticCurveTo(0, 36 + v * 6, 17, 9); g.quadraticCurveTo(0, 20, -17, 9); g.fill(); g.fillStyle = "#fff6ea"; g.beginPath(); g.moveTo(-11, 14.5); g.quadraticCurveTo(0, 25 + v * 5, 11, 14.5); g.quadraticCurveTo(0, 19, -11, 14.5); g.fill();
    g.restore();
  }
  function cuffie(g) { g.strokeStyle = "#0b0a0c"; g.lineWidth = 6; g.beginPath(); g.arc(0, -4, 34, Math.PI * 1.02, -0.06); g.stroke(); g.strokeStyle = "rgba(255,210,180,0.5)"; g.lineWidth = 1.4; g.stroke(); g.fillStyle = "#c4261f"; tondo(g, -40, -12, 13, 28, 6); g.fill(); tondo(g, 27, -12, 13, 28, 6); g.fill(); }

  /* ============================================================
     LE CINQUE NICCHIE
     ============================================================ */
  function arco(g, L, T, R, Bo) { var cx = (L + R) / 2; g.beginPath(); g.moveTo(L, Bo); g.lineTo(L, T + 128); g.bezierCurveTo(L + 6, T + 34, cx - 190, T, cx, T); g.bezierCurveTo(cx + 190, T, R - 6, T + 34, R, T + 128); g.lineTo(R, Bo); g.closePath(); }
  function rampa(g, x0, y0, x1, y1, st) { var gr = g.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); return gr; }

  var MONDI = [
    /* EP. 01: in fondo al pozzo, guardando su. Lassù la luna, che è un occhio */
    function (g, n) {
      var i, j, cx = n.cx, cy = 186; g.fillStyle = "#0b1020"; g.fillRect(n.L, n.T, 710, 290);
      for (i = 0; i < 9; i++) { var k = 1 - i / 9, rx = 60 + k * k * 400, ry = 46 + k * k * 230; g.fillStyle = M.SCENE.mix("#8ea4d4", "#131a30", 0.24 + k * 0.72); g.beginPath(); g.ellipse(cx, cy + k * 34, rx, ry, 0, 0, TAU); g.fill(); g.strokeStyle = "rgba(6,9,20,0.8)"; g.lineWidth = 2 + k * 4; g.stroke(); for (j = 0; j < 22; j++) { var a = (j + (i % 2) * 0.5) / 22 * TAU, k2 = 1 - (i + 1) / 9; g.beginPath(); g.moveTo(cx + Math.cos(a) * rx, cy + k * 34 + Math.sin(a) * ry); g.lineTo(cx + Math.cos(a) * (60 + k2 * k2 * 400), cy + k2 * 34 + Math.sin(a) * (46 + k2 * k2 * 230)); g.stroke(); } }
      g.fillStyle = "#cfdcf6"; g.beginPath(); g.ellipse(cx, cy, 62, 47, 0, 0, TAU); g.fill(); alone(g, cx, cy, 230, "#b9d0ff", 0.34);
      g.fillStyle = "#b4231d"; cerchio(g, cx, cy, 23); g.fill(); g.fillStyle = "#080608"; cerchio(g, cx, cy, 10); g.fill(); g.fillStyle = "#fff"; cerchio(g, cx - 7, cy - 8, 4); g.fill();
      g.fillStyle = "rgba(190,212,255,0.13)"; g.beginPath(); g.moveTo(cx - 60, cy); g.lineTo(cx + 60, cy); g.lineTo(cx + 230, 384); g.lineTo(cx - 230, 384); g.fill();
      /* i due laggiù, col microfono */
      g.fillStyle = "#04060c"; g.fillRect(n.L, 362, 710, 20);
      [[-120, 1], [120, -1]].forEach(function (q, z) { var X = cx + q[0]; g.fillStyle = "#04060c"; g.beginPath(); g.moveTo(X - 24, 384); g.quadraticCurveTo(X - 22, 322, X, 318); g.quadraticCurveTo(X + 22, 322, X + 24, 384); g.fill(); cerchio(g, X, 304, 15); g.fill(); if (z) { g.beginPath(); g.moveTo(X - 18, 320); g.quadraticCurveTo(X - 22, 284, X, 278); g.quadraticCurveTo(X + 22, 284, X + 18, 320); g.fill(); } else { g.strokeStyle = "#04060c"; g.lineWidth = 6; g.beginPath(); g.arc(X, 303, 18, Math.PI, 0); g.stroke(); } g.strokeStyle = "rgba(190,214,255,0.7)"; g.lineWidth = 1.6; g.beginPath(); g.arc(X, 304, 17, -2.6, -0.6); g.stroke(); g.strokeStyle = "#04060c"; g.lineWidth = 4; g.beginPath(); g.moveTo(X + q[1] * 46, 384); g.lineTo(X + q[1] * 44, 318); g.stroke(); g.fillStyle = "#04060c"; g.beginPath(); g.ellipse(X + q[1] * 40, 312, 7, 11, q[1] * -0.5, 0, TAU); g.fill(); });
    },
    /* EP. 02: la terra tagliata a metà, con le tane accese dentro */
    function (g, n) {
      var i, j; g.fillStyle = rampa(g, 0, n.T, 0, n.Bo, [[0, "#4b3626"], [0.3, "#33241c"], [0.7, "#1f1a1a"], [1, "#101617"]]); g.fillRect(n.L, n.T, 710, 290);
      for (i = 0; i < 90; i++) { g.fillStyle = hash(i) > 0.5 ? "rgba(150,116,84,0.5)" : "rgba(14,9,8,0.55)"; g.beginPath(); g.ellipse(n.L + rr(i + 9, 0, 710), rr(i + 31, n.T, n.Bo), rr(i + 5, 2, 11), rr(i + 6, 2, 6), hash(i) * 3, 0, TAU); g.fill(); }
      /* le radici */
      g.lineCap = "round"; for (i = 0; i < 13; i++) { var x = n.L + 40 + i * 52, y = n.T; g.strokeStyle = i % 2 ? "#806044" : "#5d4532"; for (j = 0; j < 7; j++) { g.lineWidth = 8 - j; g.beginPath(); g.moveTo(x, y); x += rr(i * 9 + j, -20, 20); y += rr(i * 7 + j, 8, 22); g.lineTo(x, y); g.stroke(); } }
      /* le gallerie: prima il bordo, poi il buio, poi la luce */
      function tana(d, w, col) { g.strokeStyle = col; g.lineWidth = w; g.lineJoin = "round"; g.stroke(d); }
      var d = new Path2D("M" + (n.L - 20) + " 268 C" + (n.L + 110) + " 240 " + (n.L + 130) + " 300 " + (n.L + 230) + " 292 S" + (n.L + 340) + " 210 " + (n.L + 450) + " 218 S" + (n.L + 590) + " 320 " + (n.L + 740) + " 296 M" + (n.L + 232) + " 292 C" + (n.L + 260) + " 350 " + (n.L + 330) + " 360 " + (n.L + 420) + " 352 S" + (n.L + 540) + " 340 " + (n.L + 584) + " 300");
      tana(d, 78, "#0a0c0c"); tana(d, 68, "#17483f"); tana(d, 52, "#236a5a");
      [[150, 264], [430, 214], [610, 284], [360, 350]].forEach(function (q) { alone(g, n.L + q[0], q[1], 110, "#7dffd0", 0.2); });
      /* i funghi che fanno luce */
      for (i = 0; i < 15; i++) { var fx = n.L + [40, 62, 132, 156, 210, 318, 340, 412, 466, 488, 556, 604, 640, 668, 380][i], fy = [290, 288, 306, 304, 322, 262, 252, 246, 250, 256, 318, 322, 326, 326, 380][i], fs = rr(i, 0.7, 1.5); g.fillStyle = "#d9fff0"; g.fillRect(fx - 2 * fs, fy - 13 * fs, 4 * fs, 13 * fs); g.fillStyle = i % 3 ? "#7dffd0" : "#ffd27d"; g.beginPath(); g.ellipse(fx, fy - 13 * fs, 10 * fs, 7 * fs, 0, Math.PI, TAU); g.fill(); alone(g, fx, fy - 13 * fs, 28, "#7dffd0", 0.3); }
      coniglio(g, n.L + 96, 294, 0.8, "#041210"); coniglio(g, n.L + 268, 318, 0.86, "#041210", -1); coniglio(g, n.L + 438, 244, 0.78, "#041210"); coniglio(g, n.L + 530, 290, 0.74, "#041210", -1);
    },
    /* EP. 03: il diavolo sta dietro al microfono anche lui */
    function (g, n) {
      var i, cx = n.cx; g.fillStyle = rampa(g, 0, n.T, 0, n.Bo, [[0, "#2a0608"], [0.45, "#8a1c10"], [0.8, "#e0561a"], [1, "#ffb648"]]); g.fillRect(n.L, n.T, 710, 290); alone(g, cx, 300, 380, "#ffb040", 0.7);
      for (i = 0; i < 24; i++) { var x = n.L + i * 32 - 10, hh = rr(i + 70, 26, 120) * (Math.abs(x - cx) > 170 ? 1.25 : 0.4); g.fillStyle = "#3a0a08"; g.beginPath(); g.moveTo(x - 12, 384); g.lineTo(x + 14, 384 - hh); g.lineTo(x + 46, 384); g.fill(); g.beginPath(); g.moveTo(x - 14, 88); g.lineTo(x + 16, 88 + rr(i + 90, 20, 96) * (Math.abs(x - cx) > 230 ? 1.5 : 0.5)); g.lineTo(x + 42, 88); g.fill(); }
      g.save(); g.translate(cx, 262); g.shadowColor = "rgba(255,210,110,0.9)"; g.shadowBlur = 20; g.fillStyle = "#150304";
      g.beginPath(); g.moveTo(-150, 126); g.quadraticCurveTo(-140, 40, -48, 30); g.lineTo(48, 30); g.quadraticCurveTo(140, 40, 150, 126); g.fill();
      g.beginPath(); g.ellipse(0, -10, 44, 54, 0, 0, TAU); g.fill();
      for (i = -1; i < 2; i += 2) { g.beginPath(); g.moveTo(i * 18, -50); g.bezierCurveTo(i * 44, -70, i * 100, -80, i * 92, -148); g.bezierCurveTo(i * 124, -86, i * 98, -30, i * 40, -28); g.fill(); g.beginPath(); g.moveTo(i * 40, -14); g.lineTo(i * 68, -28); g.lineTo(i * 42, 8); g.fill(); }
      g.beginPath(); g.moveTo(-16, 36); g.lineTo(0, 72); g.lineTo(16, 36); g.fill(); g.restore();
      g.fillStyle = "#0b0203"; g.fillRect(n.L, 366, 710, 18); g.strokeStyle = "#0b0203"; g.lineWidth = 7; g.beginPath(); g.moveTo(cx + 170, 370); g.lineTo(cx + 130, 296); g.lineTo(cx + 66, 306); g.stroke(); g.fillStyle = "#1c0b0b"; tondo(g, cx + 42, 292, 30, 34, 13); g.fill(); g.strokeStyle = "rgba(255,190,90,0.7)"; g.lineWidth = 1.4; g.stroke();
    },
    /* EP. 04: due trincee, filo spinato, e in mezzo la terra di nessuno */
    function (g, n) {
      var i, cx = n.cx; g.fillStyle = rampa(g, 0, n.T, 0, n.Bo, [[0, "#0d1a26"], [0.5, "#274656"], [0.82, "#7d8a78"], [1, "#c09a5c"]]); g.fillRect(n.L, n.T, 710, 290);
      for (i = 0; i < 9; i++) { g.fillStyle = "rgba(16,30,40,0.5)"; g.beginPath(); g.ellipse(n.L + rr(i, 0, 710), rr(i + 4, 110, 210), rr(i + 8, 70, 150), rr(i + 12, 14, 30), 0, 0, TAU); g.fill(); }
      /* la città bombardata e l'antenna piegata, lontane */
      g.fillStyle = "#1f333c"; for (i = 0; i < 20; i++) { var bw = rr(i, 18, 44), bh = rr(i + 3, 18, 92); g.beginPath(); g.moveTo(n.L + i * 37, 330); g.lineTo(n.L + i * 37, 330 - bh); g.lineTo(n.L + i * 37 + bw * 0.5, 330 - bh + rr(i + 6, -12, 16)); g.lineTo(n.L + i * 37 + bw, 330 - bh * 0.8); g.lineTo(n.L + i * 37 + bw, 330); g.fill(); }
      g.strokeStyle = "#14242c"; g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 20, 334); g.lineTo(cx + 6, 190); g.lineTo(cx + 46, 168); g.moveTo(cx + 26, 334); g.lineTo(cx + 8, 190); for (i = 0; i < 5; i++) { g.moveTo(cx - 18 + i * 5, 320 - i * 26); g.lineTo(cx + 22 - i * 3, 306 - i * 26); } g.stroke();
      g.fillStyle = "#0b1418"; g.beginPath(); g.moveTo(n.L, 384); g.lineTo(n.L, 296); g.quadraticCurveTo(n.L + 150, 284, n.L + 236, 330); g.quadraticCurveTo(cx, 372, n.R - 236, 330); g.quadraticCurveTo(n.R - 150, 284, n.R + 6, 296); g.lineTo(n.R + 6, 384); g.fill();
      for (i = 0; i < 4; i++) { coniglio(g, n.L + 42 + i * 56, 304 + i * i * 2.4, 0.98, "#0b1418", 1, true); coniglio(g, n.R - 42 - i * 56, 304 + i * i * 2.4, 0.98, "#0b1418", -1, true); }
      [[n.L + 22, "#d8d2c4"], [n.R - 22, "#c4261f"]].forEach(function (b, z) { g.strokeStyle = "#0b1418"; g.lineWidth = 4; g.beginPath(); g.moveTo(b[0], 306); g.lineTo(b[0], 190); g.stroke(); g.fillStyle = b[1]; g.beginPath(); var d = z ? -1 : 1; g.moveTo(b[0], 192); g.quadraticCurveTo(b[0] + d * 26, 182, b[0] + d * 60, 198); g.lineTo(b[0] + d * 52, 214); g.lineTo(b[0] + d * 60, 232); g.quadraticCurveTo(b[0] + d * 26, 218, b[0], 230); g.fill(); g.fillStyle = z ? "#fff0e0" : "#1a1416"; cerchio(g, b[0] + d * 26, 208, 8); g.fill(); g.fillStyle = z ? "#1a1416" : "#fff0e0"; cerchio(g, b[0] + d * 26, 208, 3); g.fill(); });
      g.strokeStyle = "#060b0e"; g.lineWidth = 2; g.beginPath(); for (i = 0; i < 90; i++) { var a = i * 0.7; g.lineTo(cx - 118 + i * 2.6 + Math.cos(a) * 8, 354 + Math.sin(a) * 9); } g.stroke(); for (i = 0; i < 4; i++) { g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 100 + i * 66, 372); g.lineTo(cx - 92 + i * 66, 336); g.stroke(); }
    },
    /* SPOT & SPONSOR: sei insegne, tutte accese, tutte insieme */
    function (g, n) {
      var i, j; g.fillStyle = rampa(g, 0, n.T, 0, n.Bo, [[0, "#1b0d26"], [1, "#3b1238"]]); g.fillRect(n.L, n.T, 710, 290);
      for (i = 0; i < 24; i++) for (j = 0; j < 10; j++) { g.fillStyle = "rgba(255,170,220," + (0.03 + hash(i * 3 + j) * 0.05).toFixed(3) + ")"; g.fillRect(n.L + i * 30, n.T + j * 30, 28, 28); }
      INSEGNE.forEach(function (s, z) {
        var x = n.L + 52 + (z % 3) * 206, y = n.T + (z < 3 ? 46 : 172), w = 194, h = 112; if (z < 3 && z !== 1) y += 6;
        g.fillStyle = "#0c070d"; tondo(g, x, y, w, h, 10); g.fill(); g.fillStyle = rampa(g, x, y, x + w, y + h, [[0, s.a], [1, s.b]]); tondo(g, x + 7, y + 7, w - 14, h - 14, 6); g.fill(); alone(g, x + w / 2, y + h / 2, 110, s.c, 0.3);
        g.save(); g.translate(x + 52, y + h / 2 - 2); s.d(g); g.restore();
        g.save(); g.fillStyle = "#fff6ea"; g.shadowColor = s.c; g.shadowBlur = 12; g.textAlign = "left"; s.t.forEach(function (r, q) { g.font = "800 " + (r.length > 8 ? 14 : 19) + "px " + MONO; g.fillText(r, x + 92, y + h / 2 + 7 + (q - (s.t.length - 1) / 2) * 23); }); g.restore();
      });
    }
  ];
  var INSEGNE = [
    { t: ["LATTE", "MATERNO"], a: "#b8406e", b: "#5c1838", c: "#ff9ac8", d: function (g) { g.fillStyle = "#fff8f0"; g.beginPath(); g.moveTo(-9, -40); g.lineTo(9, -40); g.lineTo(9, -22); g.quadraticCurveTo(24, -12, 24, 4); g.lineTo(24, 38); g.lineTo(-24, 38); g.lineTo(-24, 4); g.quadraticCurveTo(-24, -12, -9, -22); g.fill(); g.fillStyle = "#e0487c"; g.fillRect(-11, -46, 22, 9); g.beginPath(); g.moveTo(0, 28); g.bezierCurveTo(-24, 10, -12, -4, 0, 7); g.bezierCurveTo(12, -4, 24, 10, 0, 28); g.fill(); } },
    { t: ["PURIFY"], a: "#1f7fae", b: "#0c2f56", c: "#7fd8ff", d: function (g) { g.fillStyle = "#c6f2ff"; g.beginPath(); g.moveTo(0, -42); g.bezierCurveTo(12, -14, 28, 0, 26, 16); g.arc(0, 14, 26, 0, Math.PI); g.bezierCurveTo(-28, 0, -12, -14, 0, -42); g.fill(); g.fillStyle = "#12507e"; g.beginPath(); g.ellipse(0, 14, 14, 9, 0, 0, TAU); g.fill(); g.fillStyle = "#fff"; cerchio(g, 0, 14, 5); g.fill(); } },
    { t: ["CLINICA"], a: "#2a8a5e", b: "#0c3a2a", c: "#8affc0", d: function (g) { g.fillStyle = "#f4fff8"; g.fillRect(-12, -36, 24, 72); g.fillRect(-36, -12, 72, 24); g.fillStyle = "#d8302a"; g.beginPath(); g.moveTo(-28, 0); g.lineTo(-10, 0); g.lineTo(-4, -14); g.lineTo(4, 14); g.lineTo(10, 0); g.lineTo(28, 0); g.lineTo(28, 3); g.lineTo(12, 3); g.lineTo(4, 22); g.lineTo(-4, -4); g.lineTo(-8, 3); g.lineTo(-28, 3); g.fill(); } },
    { t: ["VENERE", "sola andata"], a: "#d88a2c", b: "#6b2a14", c: "#ffd07a", d: function (g) { g.fillStyle = "#ffe0a0"; cerchio(g, 0, 6, 28); g.fill(); g.fillStyle = "#e0903c"; g.fillRect(-26, 0, 52, 6); g.fillRect(-22, 14, 44, 5); g.save(); g.translate(18, -22); g.rotate(0.7); g.fillStyle = "#fff"; g.beginPath(); g.moveTo(0, -20); g.quadraticCurveTo(9, -4, 7, 12); g.lineTo(-7, 12); g.quadraticCurveTo(-9, -4, 0, -20); g.fill(); g.fillStyle = "#d8302a"; g.fillRect(-7, 12, 14, 5); g.restore(); } },
    { t: ["BICI", "INTERATTIVE"], a: "#6a4ac8", b: "#24165c", c: "#b8a0ff", d: function (g) { g.strokeStyle = "#f4eeff"; g.lineWidth = 4; cerchio(g, -20, 14, 17); g.stroke(); cerchio(g, 20, 14, 17); g.stroke(); g.beginPath(); g.moveTo(-20, 14); g.lineTo(-8, -16); g.lineTo(14, -16); g.lineTo(0, 14); g.closePath(); g.moveTo(0, 14); g.lineTo(-11, -22); g.moveTo(-18, -22); g.lineTo(-4, -22); g.moveTo(20, 14); g.lineTo(12, -28); g.lineTo(22, -30); g.stroke(); } },
    { t: ["LUCIDUS"], a: "#a81c18", b: "#38080a", c: "#ff6a5a", d: function (g) { g.fillStyle = "#fff0e4"; g.beginPath(); g.moveTo(-38, 0); g.quadraticCurveTo(0, -36, 38, 0); g.quadraticCurveTo(0, 36, -38, 0); g.fill(); g.fillStyle = "#c4211c"; cerchio(g, 0, 0, 15); g.fill(); g.fillStyle = "#0a0405"; cerchio(g, 0, 0, 7); g.fill(); } }
  ];

  function pittaNicchia(g, i) {
    var n = nicchia(i), N = NICCHIE[i], k, L = n.L, R = n.R;
    /* il rincasso che scende fino alla mensola: lo schermo sta dentro */
    g.save(); g.shadowColor = "rgba(0,0,0,0.75)"; g.shadowBlur = 24; g.fillStyle = "#120c0d"; arco(g, L - 6, n.T - 6, R + 6, 826); g.fill(); g.restore();
    g.fillStyle = rampa(g, 0, 380, 0, 826, [[0, M.SCENE.mix(N.luce, "#160e10", 0.62)], [1, M.SCENE.mix(N.luce, "#0c0809", 0.84)]]); g.fillRect(L, 380, R - L, 446);
    g.save(); arco(g, L, n.T, R, n.Bo); g.clip(); MONDI[i](g, n);
    g.fillStyle = rampa(g, 0, n.Bo - 26, 0, n.Bo, [[0, "rgba(0,0,0,0)"], [1, "rgba(0,0,0,0.45)"]]); g.fillRect(L, n.Bo - 26, R - L, 26); g.restore();
    /* i conci dell'arco, uno per uno, sfiorati dalla luce di dentro */
    var pts = []; for (k = 0; k <= 26; k++) { var u = k / 26, a = Math.PI * (1 - u), px = n.cx + Math.cos(a) * 366, py = n.T + 136 - Math.pow(Math.sin(a), 0.62) * 142; pts.push([px, py]); }
    for (k = 0; k < 26; k++) { var p = pts[k], q = pts[k + 1], an = Math.atan2(q[1] - p[1], q[0] - p[0]), l = Math.hypot(q[0] - p[0], q[1] - p[1]); g.save(); g.translate(p[0], p[1]); g.rotate(an); g.fillStyle = "#120b0b"; g.fillRect(-1, -14, l + 2, 30); g.fillStyle = M.SCENE.mix(SASSI[(k * 5) % 6], "#b08a76", 0.25); g.fillRect(1.5, -12, l - 2, 24); g.fillStyle = "rgba(255,232,210,0.2)"; g.fillRect(1.5, -12, l - 2, 3); g.fillStyle = M.SCENE.rgba(N.luce, 0.6); g.fillRect(1.5, 9, l - 2, 3); g.restore(); }
    for (k = 0; k < 14; k++) for (var z = 0; z < 2; z++) { var X = z ? R - 6 : L - 20; g.fillStyle = M.SCENE.mix(SASSI[(k * 3 + z) % 6], "#b08a76", 0.2); g.fillRect(X, 236 + k * 42, 26, 39); g.fillStyle = M.SCENE.rgba(N.luce, 0.45 * (1 - k / 16)); g.fillRect(z ? X : X + 23, 236 + k * 42, 3, 39); }
    /* la consolle sotto lo schermo */
    var x0 = L + 8, x1 = R - 8, y = 828, gr = rampa(g, 0, y, 0, 890, [[0, "#6a5a58"], [0.1, "#3a3034"], [1, "#171316"]]);
    g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x0 - 8, y + 6, x1 - x0 + 16, 62); g.fillStyle = gr; g.fillRect(x0, y, x1 - x0, 62); g.fillStyle = "rgba(255,228,206,0.55)"; g.fillRect(x0, y, x1 - x0, 2.4); g.fillStyle = "#5a3322"; g.fillRect(x0 - 10, y - 2, 14, 64); g.fillRect(x1 - 4, y - 2, 14, 64);
    for (k = 0; k < 26; k++) { var fx = x0 + 232 + k * 10.4; g.fillStyle = "#060506"; g.fillRect(fx, y + 12, 2.4, 38); g.fillStyle = k % 5 ? "#e6dccd" : N.luce; g.fillRect(fx - 3, y + 14 + rr(i * 40 + k, 0, 28), 8.4, 6); }
    for (k = 0; k < 12; k++) { g.fillStyle = ["#d8b684", "#8a7a74", N.luce][k % 3]; cerchio(g, x1 - 162 + (k % 6) * 15, y + 18 + Math.floor(k / 6) * 24, 5); g.fill(); g.strokeStyle = "#120d0f"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x1 - 162 + (k % 6) * 15, y + 18 + Math.floor(k / 6) * 24); g.lineTo(x1 - 162 + (k % 6) * 15 + 3, y + 14 + Math.floor(k / 6) * 24); g.stroke(); }
    for (k = 0; k < 3; k++) { var vx = x0 + 22 + k * 68; g.fillStyle = "#0d0a0b"; tondo(g, vx - 3, y + 9, 62, 44, 5); g.fill(); g.fillStyle = "#ffe2a8"; tondo(g, vx, y + 12, 56, 38, 3); g.fill(); g.strokeStyle = "#5a2a14"; g.lineWidth = 1.4; g.beginPath(); g.arc(vx + 28, y + 52, 30, -2.3, -0.84); g.stroke(); g.strokeStyle = "#c4211c"; g.lineWidth = 3; g.beginPath(); g.arc(vx + 28, y + 52, 30, -1.2, -0.84); g.stroke(); }
  }
  /* i pilastri: pietra in alto, sotto una pila di casse */
  function pilastro(g, i) {
    var x = PRIMO + i * PASSO, y, k, gr = rampa(g, x - 42, 0, x + 42, 0, [[0, "#3a2d2a"], [0.4, "#75605a"], [1, "#2c2220"]]);
    g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(x - 50, 70, 100, 820); for (y = 74; y < 404; y += 55) { g.fillStyle = gr; tondo(g, x - 41, y + 1, 82, 52, 5); g.fill(); g.fillStyle = "rgba(255,228,206,0.2)"; g.fillRect(x - 37, y + 2, 74, 2.4); }
    [[404, 166], [574, 150], [728, 162]].forEach(function (c, z) {
      g.fillStyle = rampa(g, x - 40, 0, x + 40, 0, [[0, "#2c2529"], [0.5, "#3d343a"], [1, "#1a1518"]]); tondo(g, x - 41, c[0], 82, c[1] - 4, 5); g.fill(); g.strokeStyle = "rgba(255,220,200,0.24)"; g.lineWidth = 1.6; g.stroke();
      var n = z === 1 ? 3 : 2; for (k = 0; k < n; k++) { var r = z === 1 ? 17 : 30, cy = c[0] + (c[1] - 4) * (k + 0.5) / n; g.fillStyle = "#0a0809"; cerchio(g, x - (z === 1 ? 14 : 0), cy, r + 4); g.fill(); g.strokeStyle = "rgba(255,214,190,0.4)"; g.lineWidth = 1.6; g.stroke(); }
    });
    /* la lampada in gabbia */
    g.fillStyle = "#1c1516"; g.fillRect(x - 12, 292, 24, 12); g.fillStyle = "#ffd9a0"; tondo(g, x - 10, 304, 20, 34, 9); g.fill(); g.strokeStyle = "#1c1516"; g.lineWidth = 2.4; tondo(g, x - 14, 302, 28, 42, 11); g.stroke(); g.beginPath(); g.moveTo(x, 302); g.lineTo(x, 344); g.moveTo(x - 14, 322); g.lineTo(x + 14, 322); g.stroke(); alone(g, x, 322, 150, "#ffb765", 0.5);
  }

  /* ============================================================
     IL FONDO: i dischi, il trasmettitore, la bocca del pozzo
     ============================================================ */
  var ETI = ["#c4261f", "#e0a03c", "#2c7a6e", "#e8dcc4", "#7a4aa8", "#d8608c", "#3a6ab8"];
  function disco(g, x, y, r, c) { g.fillStyle = "rgba(0,0,0,0.45)"; cerchio(g, x + 4, y + 6, r); g.fill(); g.fillStyle = "#131013"; cerchio(g, x, y, r); g.fill(); g.strokeStyle = "rgba(255,240,226,0.13)"; g.lineWidth = 1; for (var k = 0; k < 5; k++) { cerchio(g, x, y, r * (0.46 + k * 0.11)); g.stroke(); } g.fillStyle = "rgba(255,240,226,0.2)"; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * 0.96, -1.0, -0.6); g.fill(); g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * 0.96, 2.1, 2.5); g.fill(); g.fillStyle = c; cerchio(g, x, y, r * 0.36); g.fill(); g.fillStyle = "#131013"; cerchio(g, x, y, 3); g.fill(); }
  var TRA = { x: 5894, y: 330, w: 236 };
  function fine(g, a, b) {
    var i, x, y, gr;
    if (tocca(5380, 480, a, b)) { g.fillStyle = "rgba(0,0,0,0.34)"; g.fillRect(5394, 88, 466, 300); for (i = 0; i < 15; i++) disco(g, 5440 + (i % 5) * 93, 136 + Math.floor(i / 5) * 94, 41, ETI[(i * 3) % 7]); alone(g, 5626, 230, 330, "#ffb45a", 0.22); }
    if (tocca(TRA.x - 20, TRA.w + 40, a, b)) {
      x = TRA.x; y = TRA.y; g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x + 10, y + 10, TRA.w + 6, 560); g.fillStyle = rampa(g, x, 0, x + TRA.w, 0, [[0, "#5d706a"], [0.2, "#46564f"], [1, "#222b28"]]); g.fillRect(x, y, TRA.w, 560); g.fillStyle = "rgba(236,255,244,0.4)"; g.fillRect(x, y, TRA.w, 3); g.strokeStyle = "rgba(0,0,0,0.6)"; g.lineWidth = 3; g.strokeRect(x, y, TRA.w, 560); g.strokeRect(x + 10, y + 196, TRA.w - 20, 170); g.strokeRect(x + 10, y + 376, TRA.w - 20, 174);
      g.fillStyle = "#0a0f0d"; tondo(g, x + 14, y + 44, TRA.w - 28, 140, 8); g.fill(); g.fillStyle = "#d8c89a"; g.fillRect(x + 30, y + 12, TRA.w - 60, 22); g.fillStyle = "#1c1a12"; g.font = "800 15px " + MONO; g.textAlign = "center"; g.fillText("TRASMETTITORE", x + TRA.w / 2, y + 28);
      for (i = 0; i < 3; i++) { g.fillStyle = "#0d0a0b"; cerchio(g, x + 48 + i * 70, y + 246, 30); g.fill(); g.fillStyle = "#ffe2a8"; cerchio(g, x + 48 + i * 70, y + 246, 25); g.fill(); g.strokeStyle = "#5a2a14"; g.lineWidth = 2; g.beginPath(); g.arc(x + 48 + i * 70, y + 252, 18, -2.7, -0.44); g.stroke(); }
      for (i = 0; i < 14; i++) { g.fillStyle = "#0e1412"; g.fillRect(x + 26, y + 392 + i * 10.6, TRA.w - 52, 5); g.fillStyle = "rgba(226,255,240,0.12)"; g.fillRect(x + 26, y + 397 + i * 10.6, TRA.w - 52, 1.4); }
      g.strokeStyle = "#1a1315"; g.lineWidth = 14; g.beginPath(); g.moveTo(x + 170, y); g.bezierCurveTo(x + 170, y - 130, x + 260, y - 100, x + 330, 60); g.stroke(); g.strokeStyle = "rgba(255,190,150,0.35)"; g.lineWidth = 2; g.stroke();
      g.save(); g.translate(x + 40, y + 316); g.rotate(-0.05); g.fillStyle = "#e6d9bc"; g.fillRect(0, 0, 150, 38); g.fillStyle = "#7c1713"; g.font = "800 14px " + MONO; g.textAlign = "left"; g.fillText("NON SPEGNERE", 14, 17); g.fillText("MAI.", 14, 32); g.restore();
    }
    if (tocca(6150, 560, a, b)) {
      /* la bocca: da qui è sceso tutto. In alto la notte vera */
      var cx = 6449, cy = 210; for (i = 0; i < 6; i++) { var k = 1 - i / 6; g.fillStyle = M.SCENE.mix("#8c98b4", "#1c1512", 0.1 + k * 0.7); g.beginPath(); g.ellipse(cx, cy + k * 22, 96 + k * 146, 58 + k * 82, 0, 0, TAU); g.fill(); g.strokeStyle = "rgba(10,8,10,0.75)"; g.lineWidth = 4; g.stroke(); for (var j = 0; j < 18; j++) { var an = (j + (i % 2) * 0.5) / 18 * TAU, k2 = 1 - (i + 1) / 6; g.lineWidth = 2; g.beginPath(); g.moveTo(cx + Math.cos(an) * (96 + k * 146), cy + k * 22 + Math.sin(an) * (58 + k * 82)); g.lineTo(cx + Math.cos(an) * (96 + k2 * 146), cy + k2 * 22 + Math.sin(an) * (58 + k2 * 82)); g.stroke(); } }
      g.fillStyle = "#101a3c"; g.beginPath(); g.ellipse(cx, cy, 98, 59, 0, 0, TAU); g.fill(); for (i = 0; i < 46; i++) { an = hash(i) * TAU; var rd = Math.sqrt(hash(i + 50)); g.fillStyle = "rgba(230,240,255," + rr(i, 0.4, 1).toFixed(2) + ")"; g.fillRect(cx + Math.cos(an) * rd * 90, cy + Math.sin(an) * rd * 53, 2, 2); }
      g.fillStyle = "#eaf0ff"; cerchio(g, cx + 34, cy - 14, 17); g.fill(); alone(g, cx + 34, cy - 10, 190, "#b9ccff", 0.3);
      g.fillStyle = rampa(g, 0, cy, 0, 890, [[0, "rgba(180,204,255,0.12)"], [1, "rgba(180,204,255,0.02)"]]); g.beginPath(); g.moveTo(cx - 84, cy + 24); g.lineTo(cx + 84, cy + 24); g.lineTo(cx + 210, 890); g.lineTo(cx - 210, 890); g.fill();
    }
    if (tocca(6590, 130, a, b)) { /* lo scaffale dei nastri */ g.fillStyle = "#170f0c"; g.fillRect(6592, 560, 116, 330); for (i = 0; i < 6; i++) { g.fillStyle = "#6a4630"; g.fillRect(6592, 606 + i * 54, 116, 7); for (var q = 0; q < 9; q++) { var hh = rr(i * 9 + q, 28, 42); g.fillStyle = ETI[(i * 4 + q * 3) % 7]; g.fillRect(6598 + q * 12, 606 + i * 54 - hh, 10, hh); g.fillStyle = "rgba(255,250,236,0.75)"; g.fillRect(6600 + q * 12, 612 + i * 54 - hh, 6, 12); } } g.strokeStyle = "#6a4630"; g.lineWidth = 7; g.strokeRect(6592, 560, 116, 330); }
  }

  function terra(g, a, b) {
    var F = 890, righe = [[0, 15], [15, 22], [37, 30], [67, 48]], i, x; g.fillStyle = "#0e0a0a"; g.fillRect(a, F, b - a, 114);
    righe.forEach(function (r, ri) { var tw = 96 + ri * 26; for (var n = Math.floor(a / tw) - 1; n * tw < b; n++) { var q = n * 3.3 + ri * 19, off = (ri % 2) * tw / 2; g.fillStyle = ["#54453f", "#493c38", "#5f4e46", "#3e3433"][Math.floor(hash(q) * 4)]; tondo(g, n * tw + off + 1, F + r[0] + 1, tw - 3, r[1] - 2.4, 4); g.fill(); g.fillStyle = "rgba(255,226,204,0.14)"; g.fillRect(n * tw + off + 5, F + r[0] + 1, tw - 11, 1.8); } });
    /* un tappeto davanti a ogni schermo */
    for (i = 0; i < 5; i++) { var n = nicchia(i); if (!tocca(n.L + 60, 600, a, b)) continue; g.save(); g.beginPath(); g.moveTo(n.L + 130, F + 20); g.lineTo(n.R - 130, F + 20); g.lineTo(n.R - 70, F + 70); g.lineTo(n.L + 70, F + 70); g.closePath(); g.fillStyle = M.SCENE.mix(NICCHIE[i].bordo, "#3a0d10", 0.62); g.fill(); g.clip(); g.fillStyle = M.SCENE.rgba(NICCHIE[i].luce, 0.42); g.fillRect(n.L, F + 25, 760, 2.4); g.fillRect(n.L, F + 61, 760, 3.4); for (x = 0; x < 15; x++) { var X = n.L + 96 + x * 38; g.beginPath(); g.moveTo(X, F + 44); g.lineTo(X + 16, F + 33); g.lineTo(X + 32, F + 44); g.lineTo(X + 16, F + 56); g.fill(); } g.restore(); }
    /* i cavi che attraversano la stanza per terra */
    for (i = 0; i < 3; i++) { g.strokeStyle = ["#120d0f", "#5c1a18", "#120d0f"][i]; g.lineWidth = 5; g.beginPath(); for (x = Math.floor(a / 20) * 20 - 20; x < b + 20; x += 20) g.lineTo(x, F + 14 + i * 27 + Math.sin(x * 0.008 + i * 2) * 9 + Math.sin(x * 0.021 + i) * 4); g.stroke(); g.strokeStyle = "rgba(255,216,196,0.16)"; g.lineWidth = 1.2; g.stroke(); }
    g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(a, F, b - a, 5);
  }

  function pozzo(g, room, a, b) {
    var i, n; pietra(g, a, b, 62, 890, 3);
    if (tocca(90, 700, a, b)) alone(g, 436, 330, 340, "#ff5a34", 0.3);
    for (i = 0; i < 5; i++) { n = nicchia(i); if (tocca(n.x - 60, PASSO + 120, a, b)) pittaNicchia(g, i); }
    for (i = 0; i < 6; i++) if (tocca(PRIMO + i * PASSO - 160, 320, a, b)) pilastro(g, i);
    fine(g, a, b);
    if (tocca(VETRO.x - 60, VETRO.w + 120, a, b)) salaRadio(g);
    if (tocca(230, 330, a, b)) { radioVecchia(g, 262, 790, 236, 100, "#6a3c22", 1); radioVecchia(g, 286, 700, 180, 90, "#2f6a62", 5); radioVecchia(g, 306, 628, 130, 72, "#a83228", 8); }
    soffitto(g, a, b); terra(g, a, b);
    g.fillStyle = "#1a1312"; g.fillRect(a, 876, b - a, 14); g.fillStyle = "rgba(255,220,196,0.15)"; g.fillRect(a, 876, b - a, 2);
  }

  /* ============================================================
     QUELLO CHE SI MUOVE
     ============================================================ */
  function bobina(ctx, x, y, r, a) { ctx.save(); ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = "#3a2018"; cerchio(ctx, 0, 0, r * 0.8); ctx.fill(); ctx.strokeStyle = "#e6dccd"; ctx.lineWidth = 3; cerchio(ctx, 0, 0, r); ctx.stroke(); ctx.lineWidth = r * 0.24; ctx.beginPath(); for (var i = 0; i < 3; i++) { ctx.moveTo(0, 0); ctx.lineTo(Math.cos(i * 2.094) * r, Math.sin(i * 2.094) * r); } ctx.stroke(); ctx.fillStyle = "#c4261f"; cerchio(ctx, 0, 0, r * 0.24); ctx.fill(); ctx.restore(); }
  function onde(ctx, x, y, t, col, n, max) { ctx.save(); ctx.globalCompositeOperation = "lighter"; for (var i = 0; i < n; i++) { var u = (t * 0.5 + i / n) % 1; ctx.strokeStyle = M.SCENE.rgba(col, 0.7 * (1 - u)); ctx.lineWidth = 4 * (1 - u) + 1; ctx.beginPath(); ctx.arc(x, y, 14 + u * max, -0.62, 0.62); ctx.stroke(); ctx.beginPath(); ctx.arc(x, y, 14 + u * max, Math.PI - 0.62, Math.PI + 0.62); ctx.stroke(); } ctx.restore(); }

  function ingresso(ctx, t) {
    var S = M.SCENE, V = VETRO, on = hash(Math.floor(t * 11)) > 0.05 ? 1 : 0.35, c = B.tela(ctx, "kaoss-insegna", 400, 400, insegna);
    ctx.globalAlpha = on; ctx.drawImage(c, 236, 96, 400, 400); ctx.globalAlpha = 1;
    onde(ctx, 436, 132, t, "#ff9a5a", 4, 120);
    /* dentro al vetro */
    ctx.save(); ctx.beginPath(); ctx.rect(V.x, V.y, V.w, V.h); ctx.clip();
    var cx = V.x + V.w / 2; bobina(ctx, cx - 38, V.y + 74, 29, t * 1.6); bobina(ctx, cx + 38, V.y + 74, 29, t * 1.6 + 1);
    /* l'analizzatore di spettro dietro di loro */
    for (var i = 0; i < 22; i++) { var h = 8 + liv(t, i * 0.7) * 74; ctx.fillStyle = S.rgba(i < 8 ? "#ff5a34" : i < 15 ? "#ffb04a" : "#5fe0b0", 0.85); ctx.fillRect(cx - 98 + i * 9, V.y + 262 - h, 6, h); }
    edward(ctx, V.x + 128, V.y + 184, t); charles(ctx, V.x + V.w - 128, V.y + 184, t); ctx.restore();
    ctx.drawImage(B.tela(ctx, "kaoss-banco", 578, 448, bancoRadio), V.x - 24, V.y - 24, 578, 448);
    /* le lucine del mixer, a tempo */
    for (i = 0; i < 16; i++) { ctx.fillStyle = liv(t, i) > 0.4 ? "#ff5a3c" : "#5fe0b0"; ctx.fillRect(V.x + 145 + i * 16, V.y + V.h - 82, 5, 3); }
    /* IN ONDA */
    var p = 0.75 + 0.25 * Math.sin(t * 3); ctx.fillStyle = "#1a0b0b"; tondo(ctx, cx - 96, 74, 192, 46, 8); ctx.fill(); ctx.strokeStyle = "#5a2a26"; ctx.lineWidth = 3; ctx.stroke(); ctx.fillStyle = S.rgba("#ff2e24", 0.55 + 0.45 * p); tondo(ctx, cx - 88, 81, 176, 32, 5); ctx.fill(); ctx.fillStyle = "#fff4ea"; ctx.font = "800 23px " + MONO; ctx.textAlign = "center"; ctx.fillText(ingl() ? "ON AIR" : "IN ONDA", cx, 105); ctx.textAlign = "left"; luce(ctx, cx, 97, 190, "#ff3a2a", 0.4 * p);
  }
  function ingl() { return !!(M.lang && M.lang.l === "en"); }

  var VIVE = [
    function (ctx, n, t) { /* la corda col secchio, e le voci che salgono */
      var a = Math.sin(t * 0.7) * 0.05; ctx.save(); ctx.translate(n.cx - 24, 150); ctx.rotate(a); ctx.strokeStyle = "#c9a878"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 118); ctx.stroke(); ctx.fillStyle = "#3a2a20"; ctx.beginPath(); ctx.moveTo(-16, 122); ctx.lineTo(16, 122); ctx.lineTo(12, 152); ctx.lineTo(-12, 152); ctx.fill(); ctx.strokeStyle = "#d8c0a0"; ctx.lineWidth = 2; ctx.stroke(); ctx.beginPath(); ctx.arc(0, 122, 15, Math.PI, 0); ctx.stroke(); ctx.restore();
      for (var i = 0; i < 4; i++) { var u = (t * 0.3 + i / 4) % 1; ctx.strokeStyle = "rgba(200,220,255," + (0.55 * (1 - u)).toFixed(3) + ")"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.ellipse(n.cx, 330 - u * 130, 90 * (1 - u) + 40, 20 * (1 - u) + 12, 0, 0, TAU); ctx.stroke(); }
      luce(ctx, n.cx, 186, 150, "#c4d6ff", 0.07 + 0.05 * Math.sin(t * 1.4));
    },
    function (ctx, n, t) { /* le spore, e una lanterna che passa nella galleria */
      for (var i = 0; i < 30; i++) { var u = (t * rr(i, 0.03, 0.09) + hash(i)) % 1; ctx.fillStyle = "rgba(150,255,214," + (Math.sin(u * 3.14) * 0.9).toFixed(3) + ")"; cerchio(ctx, n.L + rr(i + 8, 20, 690) + Math.sin(t + i) * 9, 366 - u * 230, rr(i + 3, 1.2, 2.8)); ctx.fill(); }
      var x = n.L + ((t * 34) % 400) + 30, y = 262 + Math.sin((x - n.L) * 0.016) * 24; luce(ctx, x, y, 70, "#ffd58a", 0.42); ctx.fillStyle = "#fff0c8"; cerchio(ctx, x, y, 4); ctx.fill();
    },
    function (ctx, n, t) { /* le fiamme, le braci, gli occhi */
      var i, k; for (k = 0; k < 3; k++) { ctx.fillStyle = ["rgba(196,44,16,0.72)", "rgba(255,122,28,0.72)", "rgba(255,214,110,0.8)"][k]; ctx.beginPath(); ctx.moveTo(n.L, 384); for (i = 0; i <= 36; i++) { var x = n.L + i * 19.6, d = Math.min(1, Math.abs(x - n.cx) / 240); ctx.lineTo(x, 380 - (0.35 + d) * (62 - k * 21) * (0.55 + 0.45 * Math.sin(t * (4 + k) + i * 1.9 + Math.sin(i * 7.7) * 3)) - (i % 2 ? 0 : 12 - k * 3)); } ctx.lineTo(n.R, 384); ctx.fill(); }
      for (i = 0; i < 34; i++) { var u = (t * rr(i, 0.12, 0.34) + hash(i)) % 1; ctx.fillStyle = "rgba(255," + (220 - u * 150 | 0) + ",90," + (1 - u).toFixed(2) + ")"; ctx.fillRect(n.L + rr(i + 5, 10, 700) + Math.sin(t * 2 + i) * 14, 372 - u * 270, 3, 3); }
      var b = Math.sin(t * 0.9) > 0.97 ? 0.1 : 1; for (i = -1; i < 2; i += 2) { luce(ctx, n.cx + i * 17, 250, 30, "#ffe06a", 0.6); ctx.fillStyle = "#fff2b0"; ctx.beginPath(); ctx.ellipse(n.cx + i * 17, 250, 9, 5 * b, i * 0.35, 0, TAU); ctx.fill(); }
      ctx.strokeStyle = "#ffd06a"; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(n.cx, 262, 18 + liv(t, 5) * 3, 0.5, 2.64); ctx.stroke();
    },
    function (ctx, n, t) { /* i riflettori e i colpi */
      var i; ctx.save(); ctx.globalCompositeOperation = "lighter"; for (i = 0; i < 3; i++) { var x = n.L + 130 + i * 226, a = -1.57 + Math.sin(t * 0.45 + i * 2.1) * 0.62, gr = ctx.createLinearGradient(x, 330, x + Math.cos(a) * 280, 330 + Math.sin(a) * 280); gr.addColorStop(0, "rgba(214,240,255,0.42)"); gr.addColorStop(1, "rgba(214,240,255,0)"); ctx.fillStyle = gr; ctx.beginPath(); ctx.moveTo(x, 334); ctx.lineTo(x + Math.cos(a - 0.09) * 300, 330 + Math.sin(a - 0.09) * 300); ctx.lineTo(x + Math.cos(a + 0.09) * 300, 330 + Math.sin(a + 0.09) * 300); ctx.fill(); } ctx.restore();
      var giro = Math.floor(t / 1.7), u = (t / 1.7) % 1, ex = n.cx + rr(giro, -170, 170), ey = 330 - rr(giro + 5, 0, 46); if (u < 0.5) { luce(ctx, ex, ey, 40 + u * 190, "#ffb45a", 1 - u * 2); ctx.fillStyle = "rgba(255,240,196," + (1 - u * 2).toFixed(2) + ")"; cerchio(ctx, ex, ey, 6 + u * 24); ctx.fill(); } ctx.fillStyle = "rgba(30,34,36," + (0.6 * (1 - u)).toFixed(2) + ")"; cerchio(ctx, ex + 6, ey - u * 50, 10 + u * 34); ctx.fill();
      for (i = 0; i < 5; i++) { var v = (t * 1.3 + i * 0.37) % 1, d = i % 2 ? -1 : 1, sx = d > 0 ? n.L + 226 : n.R - 226; ctx.strokeStyle = "rgba(255,226,150," + (0.9 * (1 - v)).toFixed(2) + ")"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sx + d * v * 250, 296 - i * 5 - Math.sin(v * 3.14) * 26); ctx.lineTo(sx + d * (v * 250 + 20), 296 - i * 5 - Math.sin(Math.min(1, v + 0.08) * 3.14) * 26); ctx.stroke(); }
    },
    function (ctx, n, t) { /* le lampadine che corrono intorno, e l'insegna che muore */
      INSEGNE.forEach(function (s, z) { var x = n.L + 52 + (z % 3) * 206, y = n.T + (z < 3 ? 46 : 172), w = 194, h = 112, i; if (z < 3 && z !== 1) y += 6; for (i = 0; i < 30; i++) { var u = i / 30 * (w + h) * 2, px, py; if (u < w) { px = u; py = 0; } else if (u < w + h) { px = w; py = u - w; } else if (u < w * 2 + h) { px = w * 2 + h - u; py = h; } else { px = 0; py = (w + h) * 2 - u; } ctx.fillStyle = (i + Math.floor(t * 7) + z) % 3 ? S2(s.c, 0.35) : "#fffbe8"; cerchio(ctx, x + px, y + py, 3); ctx.fill(); } if (Math.floor(t * 0.8) % 6 === z) luce(ctx, x + w / 2, y + h / 2, 140, s.c, 0.2); else if (z === 2 && hash(Math.floor(t * 13)) > 0.7) { ctx.fillStyle = "rgba(8,4,10,0.6)"; ctx.fillRect(x + 6, y + 6, w - 12, h - 12); } });
    }
  ];
  function S2(c, a) { return M.SCENE.rgba(c, a); }

  var LUCI = [
    { x: 436, y: 300, r: 420, c: "#ff6a3a", i: 0.34 }, { x: 912, y: 200, r: 460, c: "#ffc48a", i: 0.36 },
    { x: 5600, y: 300, r: 460, c: "#ffc066", i: 0.34 }, { x: 6012, y: 420, r: 340, c: "#ffb060", i: 0.24 }, { x: 6449, y: 190, r: 560, c: "#b9ccff", i: 0.36 }
  ];
  for (var li = 0; li < 5; li++) LUCI.push({ x: nicchia(li).cx, y: 240, r: 500, c: NICCHIE[li].luce, i: 0.32 });

  B.radio = function (ctx, room, t, cam) {
    var x0 = cam.x, x1 = cam.x + cam.w, i, k, n;
    B.fondo(ctx, room, cam, "kaoss", pozzo);
    room.lights = LUCI; room.fog = "#1c1418"; room.fogAmt = 0.16;
    if (tocca(200, 1040, x0, x1)) ingresso(ctx, t);
    for (i = 0; i < 5; i++) {
      n = nicchia(i); if (!tocca(n.x, PASSO, x0, x1)) continue;
      ctx.save(); arco(ctx, n.L, n.T, n.R, n.Bo); ctx.clip(); VIVE[i](ctx, n, t); ctx.restore();
      for (k = 0; k < 3; k++) { var vx = n.L + 58 + k * 68, a = -2.2 + liv(t, i * 7 + k) * 1.35; ctx.strokeStyle = "#1a0c08"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(vx, 876); ctx.lineTo(vx + Math.cos(a) * 32, 878 + Math.sin(a) * 32); ctx.stroke(); }
      for (k = 0; k < 12; k++) { ctx.fillStyle = hash(k + i * 20 + Math.floor(t * 3)) > 0.5 ? NICCHIE[i].luce : "#2a1c1c"; ctx.fillRect(n.R - 62 + (k % 3) * 13, 842 + Math.floor(k / 3) * 10, 8, 5); }
    }
    /* le casse: i coni battono, la colonna di led sale e scende */
    for (i = 0; i < 6; i++) {
      var x = PRIMO + i * PASSO; if (!tocca(x - 60, 120, x0, x1)) continue;
      [[404, 162, 2, 30], [574, 146, 3, 17], [728, 158, 2, 30]].forEach(function (c, z) { for (k = 0; k < c[2]; k++) { var v = liv(t, i * 5 + z * 2), r = c[3] * (0.88 + v * 0.14), cy = c[0] + c[1] * (k + 0.5) / c[2], cx = x - (z === 1 ? 14 : 0); ctx.fillStyle = "#463a40"; cerchio(ctx, cx, cy, r); ctx.fill(); ctx.fillStyle = "#231c20"; cerchio(ctx, cx, cy, r * 0.78); ctx.fill(); ctx.fillStyle = "#8a7a7c"; cerchio(ctx, cx, cy, r * 0.32); ctx.fill(); ctx.fillStyle = "rgba(255,240,228,0.5)"; cerchio(ctx, cx - r * 0.1, cy - r * 0.12, r * 0.1); ctx.fill(); } });
      var su = Math.round(liv(t, i * 3.1) * 13); for (k = 0; k < 12; k++) { ctx.fillStyle = k < su ? (k > 9 ? "#ff4a34" : k > 7 ? "#ffc04a" : "#5fe0a8") : "#241c1e"; ctx.fillRect(x + 14, 706 - k * 10.6, 20, 7); }
    }
    /* il trasmettitore: le valvole respirano, le lancette tremano */
    if (tocca(TRA.x - 60, TRA.w + 120, x0, x1)) for (i = 0; i < 4; i++) {
      var vx2 = TRA.x + 44 + i * 50, c = 0.55 + 0.45 * liv(t, i + 30); ctx.fillStyle = "rgba(200,220,214,0.20)"; tondo(ctx, vx2 - 18, TRA.y + 62, 36, 96, 17); ctx.fill(); ctx.strokeStyle = "rgba(230,250,240,0.5)"; ctx.lineWidth = 1.6; ctx.stroke(); ctx.fillStyle = S2("#ffa23c", c); ctx.fillRect(vx2 - 7, TRA.y + 84, 14, 52); ctx.fillStyle = "#fff0c0"; ctx.fillRect(vx2 - 2, TRA.y + 88, 4, 44); luce(ctx, vx2, TRA.y + 110, 74, "#ff9a3a", 0.5 * c);
      if (i < 3) { var an = -2.5 + liv(t, i + 40) * 1.8; ctx.strokeStyle = "#7c1713"; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(TRA.x + 48 + i * 70, TRA.y + 254); ctx.lineTo(TRA.x + 48 + i * 70 + Math.cos(an) * 20, TRA.y + 254 + Math.sin(an) * 20); ctx.stroke(); }
    }
    /* la corda che scende dalla bocca, e l'acqua che gocciola */
    if (tocca(6200, 500, x0, x1)) { var s = Math.sin(t * 0.6) * 10; ctx.strokeStyle = "#c9a878"; ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(6400, 236); ctx.quadraticCurveTo(6392, 340, 6396 + s, 440); ctx.stroke(); ctx.fillStyle = "#4a3426"; ctx.beginPath(); ctx.moveTo(6374 + s, 446); ctx.lineTo(6418 + s, 446); ctx.lineTo(6412 + s, 490); ctx.lineTo(6380 + s, 490); ctx.fill(); ctx.strokeStyle = "#d8c0a0"; ctx.lineWidth = 2.4; ctx.stroke(); for (i = 0; i < 5; i++) { var u = (t * 0.7 + i * 0.31) % 1; ctx.fillStyle = "rgba(200,220,255,0.8)"; ctx.fillRect(6300 + i * 74, 260 + u * u * 620, 2, 9); } }
  };

  /* ============================================================
     IL JUKEBOX: legno, cromo, i tubi con le bolle, il disco che gira
     ============================================================ */
  function juke(g, w, h) {                    /* tela con 60 di margine */
    g.translate(60, 60); var i, cx = w / 2 - 60; w -= 120; h -= 120;
    function sag(m) { g.beginPath(); g.moveTo(m, h); g.lineTo(m, w * 0.44); g.bezierCurveTo(m, w * 0.06, cx - w * 0.3, m, cx, m); g.bezierCurveTo(cx + w * 0.3, m, w - m, w * 0.06, w - m, w * 0.44); g.lineTo(w - m, h); g.closePath(); }
    g.save(); g.shadowColor = "rgba(0,0,0,0.8)"; g.shadowBlur = 26; g.fillStyle = "#4a2414"; sag(0); g.fill(); g.restore();
    g.fillStyle = rampa(g, 0, 0, w, 0, [[0, "#8a4a26"], [0.16, "#c47a40"], [0.5, "#6a3218"], [0.86, "#b06a36"], [1, "#4a2212"]]); sag(4); g.fill();
    g.strokeStyle = "#f0dcae"; g.lineWidth = 4; sag(10); g.stroke(); g.fillStyle = "#1c0f0c"; sag(48); g.fill(); g.strokeStyle = "#d8b45c"; g.lineWidth = 3; g.stroke();
    g.save(); sag(50); g.clip(); g.fillStyle = rampa(g, 0, 50, 0, h * 0.44, [[0, "#ffdf9a"], [1, "#b8541e"]]); g.fillRect(0, 0, w, h * 0.44);
    for (i = 0; i < 9; i++) { g.fillStyle = "rgba(120,30,16,0.16)"; g.beginPath(); g.moveTo(cx, h * 0.44); g.arc(cx, h * 0.44, 260, Math.PI + i * 0.35, Math.PI + i * 0.35 + 0.17); g.fill(); }
    g.fillStyle = "#c9b694"; g.fillRect(0, h * 0.44, w, 10); g.fillStyle = "#f4ead4"; g.fillRect(0, h * 0.44 + 10, w, 66); g.fillStyle = "#7c1713"; g.font = "800 11px " + MONO; g.textAlign = "left";
    for (i = 0; i < 12; i++) { var X = 58 + (i % 3) * ((w - 116) / 3), Y = h * 0.44 + 17 + Math.floor(i / 3) * 15; g.fillStyle = "#c4261f"; g.fillRect(X, Y, 14, 10); g.fillStyle = "rgba(60,30,20,0.6)"; g.fillRect(X + 19, Y + 1, rr(i, 34, 66), 3); g.fillRect(X + 19, Y + 6, rr(i + 4, 24, 54), 2); }
    g.fillStyle = rampa(g, 0, h * 0.6, 0, h, [[0, "#3a1a12"], [1, "#170a08"]]); g.fillRect(0, h * 0.44 + 76, w, h); g.strokeStyle = "#d8b45c"; g.lineWidth = 3; for (i = 0; i < 11; i++) { g.beginPath(); g.moveTo(cx, h * 0.985); g.lineTo(cx + (i - 5) * 34, h * 0.61); g.stroke(); }
    g.restore();
    g.fillStyle = "#e8d6ac"; tondo(g, cx - 78, h * 0.585, 156, 18, 6); g.fill(); for (i = 0; i < 9; i++) { g.fillStyle = i % 2 ? "#c4261f" : "#2c6a62"; g.fillRect(cx - 68 + i * 16, h * 0.585 + 4, 10, 10); }
    neon(g, "KaOsS", cx, h * 0.8, 46, "#ff4a30"); g.fillStyle = "#1c0f0c"; g.fillRect(0, h - 14, w, 14); g.fillStyle = "#d8b45c"; g.fillRect(0, h - 16, w, 3);
  }
  B.jukebox = function (ctx, it, t) {
    var x = it.x, y = it.y, w = it.w, h = it.h, cx = x + w / 2, i, k;
    ctx.drawImage(B.tela(ctx, "kaoss-juke", Math.round(w) + 120, Math.round(h) + 120, juke), x - 60, y - 60, w + 120, h + 120);
    /* i due tubi: il colore scorre, le bolle salgono */
    for (k = 0; k < 2; k++) { var tx = k ? x + w - 29 : x + 29, gr = ctx.createLinearGradient(0, y + w * 0.4, 0, y + h - 20); for (i = 0; i < 4; i++) gr.addColorStop(i / 3, ["#ff5a30", "#ffc040", "#48d8a0", "#ff4a90"][(i + Math.floor(t * 0.7)) % 4]); ctx.fillStyle = gr; tondo(ctx, tx - 9, y + w * 0.4, 18, h - w * 0.4 - 24, 9); ctx.fill(); ctx.fillStyle = "rgba(255,255,255,0.4)"; ctx.fillRect(tx - 5, y + w * 0.42, 3, h - w * 0.46 - 24); for (i = 0; i < 9; i++) { var u = (t * 0.22 + hash(i + k * 9)) % 1; ctx.fillStyle = "rgba(255,255,240,0.85)"; cerchio(ctx, tx + Math.sin(t * 3 + i) * 4, y + h - 34 - u * (h - w * 0.4 - 50), rr(i, 1.6, 3.6)); ctx.fill(); } luce(ctx, tx, y + h * 0.6, 110, "#ffb050", 0.22); }
    var dy = y + h * 0.27; ctx.save(); ctx.translate(cx, dy); ctx.rotate(t * (suona() ? 3.4 : 0.9)); disco(ctx, 0, 0, 74, "#c4261f"); ctx.fillStyle = "#fff0d8"; ctx.fillRect(-16, -8, 32, 3); ctx.fillRect(-12, 5, 24, 2.4); ctx.restore();
    ctx.strokeStyle = "#e8e0d4"; ctx.lineWidth = 5; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(cx + 104, dy - 56); ctx.lineTo(cx + 92, dy + 10); ctx.lineTo(cx + 50, dy + 26 + Math.sin(t * 3) * 1.5); ctx.stroke(); luce(ctx, cx, dy, 230, "#ffc070", 0.22);
  };

  /* la bancarella dei CD: le lampadine fanno luce davvero */
  B.radioLampadine = function (ctx, p, t) { for (var i = 0; i < 8; i++) luce(ctx, p.x + 26 + i * (p.w - 52) / 7, p.y - 146, 60, "#ffcf8a", 0.34 + 0.12 * Math.sin(t * 2.2 + i)); luce(ctx, p.x + p.w * 0.45, p.y - 60, 300, "#ffb868", 0.20); };
})(typeof window !== "undefined" ? window : globalThis);
