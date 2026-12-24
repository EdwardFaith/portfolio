/* ============================================================
   MEMORIE DEL COSMO — I CIELI, LA CITTÀ E LO SCAFO
   La scenografia della stanza IV. Quello che si tocca (scrivania,
   computer, telo, armi, portelli) resta in cosmo.js, che chiama qui
   per tutto quello che ci sta dietro:

     CI.citta   il cosmo sopra la città: nebulosa, luna rotta, l'Occhio
                nel Cielo, i due colossi caduti, la strada
     CI.robot   B-E-P-E: il televisore con le braccia, dietro al banco
     CI.nave    lo scafo, con le vetrate sullo spazio
     CI.portello / CI.capsule   un colore e un segno per ogni memoria

   Le cose ferme si dipingono una volta sola (vedi belle.js); i cieli
   sono quadri larghi che scorrono più piano della strada.
   ============================================================ */
(function (root) {
  "use strict";
  var M = root.MUSEO || (root.MUSEO = {}), B = M.BELLE;
  if (!B || !B.fondo) return;
  var A = B.attrezzi, hash = A.hash, rr = A.rr, tocca = A.tocca, chiazze = A.chiazze, CI = M.CIELI = {};
  var TAU = 6.2832, F = 900, MONO = "Consolas, Inconsolata, monospace", DENTRO = 3414;

  function cerchio(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, TAU); }
  function tondo(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }
  function rampa(g, x0, y0, x1, y1, st) { var gr = g.createLinearGradient(x0, y0, x1, y1); st.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); return gr; }
  function col(c, a) { return M.SCENE.rgba(c, a); }
  /* come S.mix, ma resta in esadecimale: si può rimescolare e dare agli shader */
  function mix(a, b, u) { var x = M.SCENE.hex(a), y = M.SCENE.hex(b), i, o = "#"; for (i = 0; i < 3; i++) o += ("0" + Math.round(x[i] + (y[i] - x[i]) * u).toString(16)).slice(-2); return o; }
  CI.mix = mix;
  function alone(g, x, y, r, c, a) { var gr = g.createRadialGradient(x, y, 1, x, y, r); gr.addColorStop(0, col(c, a)); gr.addColorStop(0.45, col(c, a * 0.32)); gr.addColorStop(1, col(c, 0)); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  var luce = B.luce;

  /* ============================================================
     I PEZZI DI COSMO
     ============================================================ */
  function stelle(g, w, h, n, seme) {
    var i, x, y, r; for (i = 0; i < n; i++) { var q = hash(seme + i * 1.7); g.fillStyle = col(["#ffffff", "#cfe0ff", "#ffe6c4", "#ffd0dc"][Math.floor(hash(seme + i) * 4)], 0.25 + q * 0.75); r = q > 0.97 ? 2.6 : q > 0.8 ? 1.8 : 1.1; g.fillRect(hash(seme + i * 2.3) * w, hash(seme + i * 3.9) * h, r, r); }
    for (i = 0; i < n / 60; i++) { x = hash(seme + i * 7.1) * w; y = hash(seme + i * 9.7) * h * 0.7; r = rr(i + seme, 7, 17); alone(g, x, y, r * 1.6, "#cfe0ff", 0.6); g.strokeStyle = "rgba(255,255,255,0.75)"; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x - r, y); g.lineTo(x + r, y); g.moveTo(x, y - r); g.lineTo(x, y + r); g.stroke(); }
  }
  /* la nebulosa: un fiume di fumo acceso che attraversa il quadro */
  function nebulosa(g, w, y0, y1, amp, colori, seme) {
    var i, u, x, y, r; g.save(); g.globalCompositeOperation = "lighter";
    for (i = 0; i < 190; i++) { u = hash(seme + i * 1.31); x = u * w; y = y0 + (y1 - y0) * u + Math.sin(u * 7 + seme) * amp * 0.5 + (hash(seme + i * 2.9) - 0.5) * amp; r = rr(seme + i * 4.7, 50, 210); alone(g, x, y, r, colori[Math.floor(hash(seme + i * 6.1) * colori.length)], rr(seme + i, 0.02, 0.075)); }
    g.restore();
    for (i = 0; i < 46; i++) { u = hash(seme + 400 + i); x = u * w; y = y0 + (y1 - y0) * u + Math.sin(u * 7 + seme) * amp * 0.5 + (hash(seme + i * 5.9) - 0.5) * amp * 0.35; r = rr(seme + i * 8.3, 40, 120); alone(g, x, y, r, "#080618", 0.34); }
  }
  function pianeta(g, x, y, r, c1, c2, seme, anello) {
    var i; function an(dietro) { if (!anello) return; g.save(); g.translate(x, y); g.rotate(-0.32); for (i = 0; i < 7; i++) { g.strokeStyle = col(anello, [0.5, 0.75, 0.3, 0.65, 0.85, 0.4, 0.22][i]); g.lineWidth = r * 0.07; g.beginPath(); g.ellipse(0, 0, r * (1.36 + i * 0.1), r * (0.30 + i * 0.024), 0, dietro ? Math.PI : 0, dietro ? TAU : Math.PI); g.stroke(); } g.restore(); }
    an(true); alone(g, x, y, r * 1.7, c1, 0.34); g.save(); cerchio(g, x, y, r); g.clip(); g.fillStyle = c1; g.fillRect(x - r, y - r, r * 2, r * 2); g.translate(x, y); g.rotate(-0.32);
    for (i = 0; i < 15; i++) { g.fillStyle = col(hash(seme + i) > 0.5 ? c2 : "#ffffff", rr(seme + i + 3, 0.08, 0.4)); g.beginPath(); g.ellipse(rr(seme + i, -20, 20), -r + i * r * 2 / 14, r * 1.2, r * rr(seme + i + 9, 0.02, 0.09), 0, 0, TAU); g.fill(); }
    g.restore(); g.save(); cerchio(g, x, y, r + 0.6); g.clip(); var gr = g.createRadialGradient(x - r * 0.5, y - r * 0.55, r * 0.2, x - r * 0.15, y - r * 0.15, r * 1.35); gr.addColorStop(0, "rgba(255,246,230,0.30)"); gr.addColorStop(0.45, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(3,2,14,0.94)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); an(false);
  }
  /* la luna rotta: il pezzo che manca è ancora lì, in briciole */
  function luna(g, x, y, r) {
    var i, a; alone(g, x, y, r * 2.4, "#c4d2f4", 0.16);
    g.save(); g.beginPath(); for (i = 0; i <= 44; i++) { a = -0.25 + i / 44 * (TAU - 1.25) + 0.5; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } [[0.30, -0.62], [0.42, -0.36], [0.12, -0.22], [0.34, 0.02], [0.56, 0.12]].forEach(function (p) { g.lineTo(x + p[0] * r, y + p[1] * r); }); g.closePath();
    g.fillStyle = "#a4a6b2"; g.fill(); g.clip(); for (i = 0; i < 30; i++) { var cx = x + rr(i, -r, r * 0.8), cy = y + rr(i + 40, -r, r), cr = rr(i + 80, r * 0.03, r * 0.19); g.fillStyle = "rgba(108,112,132,0.4)"; cerchio(g, cx, cy, cr); g.fill(); g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 1.6; g.beginPath(); g.arc(cx, cy, cr, 0.4, 2.6); g.stroke(); }
    var gr = g.createRadialGradient(x - r * 0.5, y - r * 0.4, r * 0.3, x, y, r * 1.15); gr.addColorStop(0, "rgba(255,250,236,0.25)"); gr.addColorStop(0.6, "rgba(0,0,0,0)"); gr.addColorStop(1, "rgba(24,18,52,0.72)"); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore();
    /* la crepa viva, e i frammenti che si allontanano */
    g.strokeStyle = "rgba(255,150,96,0.85)"; g.lineWidth = 2.4; g.beginPath(); [[0.30, -0.62], [0.42, -0.36], [0.12, -0.22], [0.34, 0.02], [0.56, 0.12]].forEach(function (p) { g.lineTo(x + p[0] * r, y + p[1] * r); }); g.stroke();
    for (i = 0; i < 34; i++) { a = rr(i + 7, -0.95, 0.1); var d = r * rr(i + 13, 0.62, 2.1), s = r * rr(i + 21, 0.03, 0.17) * (1.5 - d / r / 2.2); g.save(); g.translate(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.9); g.rotate(hash(i) * 6); g.fillStyle = mix("#e2e2e6", "#4c4668", hash(i + 3) * 0.7); g.beginPath(); g.moveTo(-s, 0); g.lineTo(-s * 0.3, -s * 0.8); g.lineTo(s, -s * 0.2); g.lineTo(s * 0.5, s * 0.7); g.closePath(); g.fill(); g.restore(); }
  }
  /* l'Occhio nel Cielo: grande come una stella. L'iride si muove dopo */
  function occhio(g, x, y, r) {
    var i, a; alone(g, x, y, r * 3.2, "#ff9a4a", 0.20); g.save(); g.translate(x, y);
    for (i = 0; i < 72; i++) { a = i / 72 * TAU; var l = r * (i % 6 === 0 ? 2.1 : i % 2 ? 1.42 : 1.62) * rr(i, 0.92, 1.08); g.strokeStyle = col(i % 6 ? "#ffb870" : "#ffe2b0", i % 6 ? 0.32 : 0.6); g.lineWidth = i % 6 ? 2 : 3; g.beginPath(); g.moveTo(Math.cos(a) * r * 1.22, Math.sin(a) * r * 0.86); g.lineTo(Math.cos(a) * l, Math.sin(a) * l * 0.76); g.stroke(); }
    g.fillStyle = "#2a0a12"; g.beginPath(); g.moveTo(-r * 1.36, 0); g.quadraticCurveTo(0, -r * 1.22, r * 1.36, 0); g.quadraticCurveTo(0, r * 1.22, -r * 1.36, 0); g.fill();
    var gr = g.createRadialGradient(0, 0, r * 0.2, 0, 0, r * 1.2); gr.addColorStop(0, "#e8dcc8"); gr.addColorStop(0.7, "#ccb09a"); gr.addColorStop(1, "#8a5448"); g.fillStyle = gr; g.beginPath(); g.moveTo(-r * 1.24, 0); g.quadraticCurveTo(0, -r * 1.06, r * 1.24, 0); g.quadraticCurveTo(0, r * 1.06, -r * 1.24, 0); g.fill();
    g.strokeStyle = "rgba(190,40,34,0.5)"; g.lineWidth = 1.4; for (i = 0; i < 16; i++) { var d = i % 2 ? 1 : -1; g.beginPath(); g.moveTo(d * r * 1.12, rr(i, -3, 3)); g.quadraticCurveTo(d * r * 0.85, rr(i + 5, -22, 22) * r / 100, d * r * rr(i + 9, 0.56, 0.7), rr(i + 12, -44, 44) * r / 100); g.stroke(); }
    g.restore();
  }
  function iride(ctx, x, y, r, t) {
    var dx = Math.sin(t * 0.31) * r * 0.30 + Math.sin(t * 0.83) * r * 0.06, dy = Math.sin(t * 0.47) * r * 0.05, k = 0.9 + 0.1 * Math.sin(t * 1.3), i; ctx.save(); ctx.translate(x + dx, y + dy);
    var gr = ctx.createRadialGradient(0, 0, 2, 0, 0, r * 0.46); gr.addColorStop(0, "#ff7a3a"); gr.addColorStop(0.55, "#c4211c"); gr.addColorStop(1, "#4a0a10"); ctx.fillStyle = gr; cerchio(ctx, 0, 0, r * 0.46); ctx.fill(); ctx.strokeStyle = "rgba(255,190,120,0.5)"; ctx.lineWidth = 1.4; ctx.beginPath(); for (i = 0; i < 26; i++) { var a = i / 26 * TAU; ctx.moveTo(Math.cos(a) * r * 0.22, Math.sin(a) * r * 0.22); ctx.lineTo(Math.cos(a) * r * 0.42, Math.sin(a) * r * 0.42); } ctx.stroke();
    ctx.fillStyle = "#0a0306"; cerchio(ctx, 0, 0, r * 0.20 * k); ctx.fill(); ctx.fillStyle = "#fff"; cerchio(ctx, -r * 0.14, -r * 0.16, r * 0.07); ctx.fill(); ctx.restore();
  }
  /* una nave della flotta, spaccata: sagoma, e un filo di luce */
  function relitto(g, x, y, s, rot, fuoco) { g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = "#171430"; g.beginPath(); g.moveTo(-70, 0); g.lineTo(-52, -14); g.lineTo(-10, -18); g.lineTo(-2, -34); g.lineTo(12, -34); g.lineTo(16, -17); g.lineTo(28, -8); g.lineTo(20, 2); g.lineTo(32, 12); g.lineTo(-48, 14); g.closePath(); g.fill(); g.beginPath(); g.moveTo(42, -12); g.lineTo(84, -7); g.lineTo(98, 4); g.lineTo(80, 14); g.lineTo(44, 13); g.lineTo(36, 3); g.closePath(); g.fill(); g.strokeStyle = "rgba(190,200,255,0.55)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(-70, 0); g.lineTo(-52, -14); g.lineTo(-10, -18); g.lineTo(-2, -34); g.lineTo(12, -34); g.moveTo(42, -12); g.lineTo(84, -7); g.stroke(); if (fuoco) { alone(g, 33, 2, 40, "#ff8a3c", 0.8); } g.restore(); }

  /* ============================================================
     IL CIELO SOPRA LA CITTÀ
     ============================================================ */
  var OC = { x: 1010, y: 226, r: 92 };
  function cielo(g, w, h) {
    g.fillStyle = rampa(g, 0, 0, 0, h, [[0, "#05061a"], [0.34, "#0c1030"], [0.44, "#1a1840"], [0.58, "#48305a"], [0.72, "#8a4a58"], [0.86, "#c0704a"], [1, "#d08a50"]]); g.fillRect(0, 0, w, h);
    nebulosa(g, w, 470, 130, 300, ["#5a4ae0", "#a03ac0", "#2a9ac0", "#e05a90", "#3ac0b0"], 3); stelle(g, w, h * 0.76, 900, 5);
    pianeta(g, 330, 236, 78, "#d89a5c", "#8a4a34", 4, "#f0d2a0"); pianeta(g, 1990, 300, 46, "#5aa8d0", "#e8f4ff", 9); pianeta(g, 640, 118, 20, "#c4584a", "#5a1c24", 14);
    luna(g, 1520, 232, 96); occhio(g, OC.x, OC.y, OC.r);
    [[720, 330, 0.5, 0.3, 0], [820, 390, 0.32, -0.2, 1], [1270, 100, 0.4, 0.5, 0], [1760, 130, 0.62, -0.3, 1], [1830, 400, 0.36, 0.2, 0], [180, 420, 0.4, 0.4, 0], [2180, 170, 0.5, -0.4, 0], [1300, 420, 0.3, 0.1, 1], [470, 380, 0.28, 0.6, 0]].forEach(function (q) { relitto(g, q[0], q[1], q[2], q[3], q[4]); });
  }

  /* i palazzi rotti: cime strappate, ferri fuori, qualche luce */
  function rovine(g, w, base, passo, hmax, tono, bordo, seme, luci) {
    for (var x = -40, n = 0; x < w; n++) {
      var q = seme + n * 3.7, bw = passo * rr(q, 0.6, 1.25), bh = hmax * (0.32 + Math.pow(hash(q + 1), 1.5) * 0.68), top = base - bh, i, k = 5 + Math.floor(hash(q + 2) * 4), P = [];
      for (i = 0; i <= k; i++) P.push([x + bw * i / k, top + (hash(q + i * 5.3) > 0.5 ? rr(q + i, 0, bh * 0.26) : 0)]);
      g.fillStyle = tono; g.beginPath(); g.moveTo(x, base + 20); P.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.lineTo(x + bw, base + 20); g.fill();
      g.strokeStyle = bordo; g.lineWidth = 2; g.beginPath(); P.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.stroke();
      g.strokeStyle = tono; g.lineWidth = 2; g.beginPath(); for (i = 1; i < k; i++) if (hash(q + i * 9) > 0.45) { g.moveTo(P[i][0], P[i][1]); g.lineTo(P[i][0] + rr(q + i, -12, 12), P[i][1] - rr(q + i + 2, 14, 46)); } g.stroke();
      for (var wy = top + bh * 0.3; wy < base - 12; wy += 21) for (var wx = x + 9; wx < x + bw - 12; wx += 17) { var z = hash(wx * 0.7 + wy * 1.9 + seme); if (z < 0.5) { g.fillStyle = "rgba(6,4,18,0.34)"; g.fillRect(wx, wy, 8, 11); } else if (z > 1 - luci) { g.fillStyle = z > 1 - luci * 0.3 ? "#8ff0e0" : "#ffc47a"; g.fillRect(wx, wy, 8, 11); alone(g, wx + 4, wy + 5, 20, z > 1 - luci * 0.3 ? "#8ff0e0" : "#ffb45a", 0.45); } }
      x += bw + rr(q + 8, -14, 26);
    }
  }
  /* uno dei due immensi robot: il televisore per testa, spento a metà */
  function colosso(g, x, y, s, c, bordo, rot) {
    g.save(); g.translate(x, y); g.rotate(rot); g.scale(s, s); g.fillStyle = c; g.strokeStyle = bordo; g.lineWidth = 2.4; g.lineJoin = "round";
    function f(P) { g.beginPath(); P.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.closePath(); g.fill(); g.stroke(); }
    f([[-58, 40], [-70, -70], [-46, -96], [50, -96], [74, -68], [60, 40]]); f([[-40, -96], [-46, -178], [-26, -196], [38, -192], [50, -172], [44, -96]]); f([[-70, -70], [-112, -84], [-126, -50], [-116, 20], [-134, 96], [-108, 104], [-88, 26], [-82, -20]]); f([[74, -68], [112, -92], [130, -60], [124, -2], [96, -10], [84, -30]]); f([[-50, 40], [-60, 130], [-74, 210], [-24, 210], [-20, 130], [-8, 40]]); f([[12, 40], [30, 120], [20, 210], [70, 210], [70, 116], [54, 40]]);
    g.fillStyle = "#1a0c12"; g.fillRect(-30, -176, 62, 50); g.fillStyle = "#2c1a28"; g.fillRect(-26, -172, 54, 42); g.fillStyle = "#ff9a4a"; g.fillRect(-18, -156, 14, 5); g.fillRect(9, -156, 14, 5); alone(g, -11, -154, 22, "#ff7a3a", 0.8); alone(g, 16, -154, 22, "#ff7a3a", 0.8);
    g.beginPath(); g.moveTo(44, -196); g.lineTo(70, -240); g.strokeStyle = c; g.lineWidth = 5; g.stroke(); g.restore();
  }
  function lontano(g, w) { g.translate(0, -200); g.fillStyle = rampa(g, 0, 640, 0, 900, [[0, "rgba(180,100,70,0)"], [1, "rgba(220,130,80,0.34)"]]); g.fillRect(0, 640, w, 260); colosso(g, 1225, 760, 2.0, "#3a2a4c", "rgba(255,180,140,0.55)", -0.07); colosso(g, 1660, 820, 1.75, "#3a2a4c", "rgba(255,180,140,0.55)", 0.16); rovine(g, w, 900, 96, 400, "#35274a", "rgba(255,164,130,0.4)", 3, 0.05); }
  function vicino(g, w) { g.translate(0, -300); rovine(g, w, 906, 142, 330, "#110e22", "rgba(190,150,190,0.34)", 21, 0.10); g.fillStyle = rampa(g, 0, 760, 0, 910, [[0, "rgba(150,80,110,0)"], [1, "rgba(150,84,76,0.26)"]]); g.fillRect(0, 760, w, 150); }

  /* ============================================================
     LA STRADA: tutto quello che sta fermo, in un pezzo solo
     ============================================================ */
  var MURO = { x: 470, y: 430, w: 880 }, TELO = { x: 1952, y: 184, w: 664 }, LAMPIONI = [398, 1412, 1908, 2700];
  function muraglia(g, x, y, w, seme, c) {
    var i, r, cc, P = [], n = Math.round(w / 48); for (i = 0; i <= n; i++) P.push([x + w * i / n, y + (hash(seme + i * 3.3) > 0.42 ? rr(seme + i, 0, 34) : 0)]);
    g.save(); g.shadowColor = "rgba(4,2,16,0.8)"; g.shadowBlur = 26; g.fillStyle = "#1c1524"; g.beginPath(); g.moveTo(x, F); P.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.lineTo(x + w, F); g.closePath(); g.fill(); g.restore();
    g.save(); g.clip(); for (r = 0; y + r * 25 < F; r++) for (cc = -1; cc * 54 < w; cc++) { var q = seme + r * 17.3 + cc * 2.9; g.fillStyle = mix(["#4e3c44", "#443442", "#58434a", "#3a2d3c"][Math.floor(hash(q) * 4)], "#2a2040", 0.18); g.fillRect(x + cc * 54 + (r % 2) * 27 + 1.5, y + r * 25 + 1.5, 51, 22); g.fillStyle = "rgba(255,214,214,0.12)"; g.fillRect(x + cc * 54 + (r % 2) * 27 + 1.5, y + r * 25 + 1.5, 51, 2); }
    /* l'intonaco che regge ancora */
    for (i = 0; i < 7; i++) { var px = x + w * (i + 0.5) / 7 + rr(seme + i, -30, 30), py = y + (F - y) * rr(seme + i + 5, 0.3, 0.72), R = rr(seme + i + 9, 90, 170); g.fillStyle = c; g.beginPath(); for (var j = 0; j < 16; j++) { var a = j / 16 * TAU, k = rr(seme + i * 20 + j, 0.72, 1.06); g.lineTo(px + Math.cos(a) * R * k, py + Math.sin(a) * R * k * 1.1); } g.closePath(); g.fill(); g.strokeStyle = "rgba(255,230,230,0.16)"; g.lineWidth = 2; g.stroke(); }
    chiazze(g, x, x + w, y, F, 110, seme, "14,8,30", 0.4); g.fillStyle = rampa(g, 0, F - 200, 0, F, [[0, "rgba(12,8,24,0)"], [1, "rgba(12,8,24,0.6)"]]); g.fillRect(x, F - 200, w, 200); g.restore();
    g.strokeStyle = "rgba(255,190,180,0.5)"; g.lineWidth = 2; g.beginPath(); P.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.stroke(); g.strokeStyle = "#2a1f30"; g.lineWidth = 3; g.beginPath(); for (i = 0; i <= n; i += 2) { g.moveTo(P[i][0], P[i][1]); g.lineTo(P[i][0] + rr(seme + i, -14, 14), P[i][1] - rr(seme + i + 1, 20, 56)); } g.stroke();
  }
  /* il murale dietro a B-E-P-E: le orbite, col gesso, e lui nel centro */
  function murale(g) {
    var cx = 860, cy = 622, i, a; g.save(); g.lineCap = "round";
    for (i = 0; i < 5; i++) { var R = 122 + i * 46; g.strokeStyle = "rgba(226,234,255," + (0.6 - i * 0.07) + ")"; g.lineWidth = 2.4; g.setLineDash(i % 2 ? [3, 10] : [26, 7]); g.beginPath(); g.ellipse(cx, cy, R * 1.18, R * 0.62, 0, 0, TAU); g.stroke(); g.setLineDash([]); a = [3.6, 5.6, 2.9, 0.2 + Math.PI * 1.9, 3.3][i]; var c = ["#ffb45a", "#7de2d0", "#ff7a6a", "#a08cff", "#ffe6a0"][i]; g.fillStyle = c; cerchio(g, cx + Math.cos(a) * R * 1.18, cy + Math.sin(a) * R * 0.62, 9 + i * 1.6); g.fill(); alone(g, cx + Math.cos(a) * R * 1.18, cy + Math.sin(a) * R * 0.62, 40, c, 0.4); }
    g.font = "800 34px " + MONO; g.textAlign = "center"; g.fillStyle = "rgba(240,240,255,0.88)"; g.fillText("MEMORIE DEL COSMO", 910, 506);
    /* le costellazioni, ai due lati: un coniglio e una margherita */
    [[[520, 560], [548, 540], [560, 580], [590, 596], [596, 640], [560, 660], [530, 632], [560, 580]], [[1230, 560], [1262, 540], [1290, 566], [1276, 602], [1240, 602], [1230, 560], [1262, 574], [1262, 640], [1230, 668]]].forEach(function (C) { g.strokeStyle = "rgba(200,214,255,0.5)"; g.lineWidth = 1.6; g.beginPath(); C.forEach(function (p) { g.lineTo(p[0], p[1]); }); g.stroke(); C.forEach(function (p) { g.fillStyle = "#fff"; cerchio(g, p[0], p[1], 3.4); g.fill(); alone(g, p[0], p[1], 16, "#cfe0ff", 0.6); }); });
    /* due manifesti */
    [[500, 690, "L'OCCHIO", "TI GUARDA", "#a8261f", 0.05], [1232, 700, "3013", "DOPO TIX", "#2c5a8a", -0.06]].forEach(function (m) { g.save(); g.translate(m[0], m[1]); g.rotate(m[5]); g.fillStyle = "rgba(0,0,0,0.4)"; g.fillRect(5, 6, 84, 118); g.fillStyle = "#e8d8b8"; g.fillRect(0, 0, 84, 118); g.fillStyle = m[4]; g.fillRect(6, 6, 72, 70); g.fillStyle = "#f4e8cc"; g.beginPath(); g.moveTo(14, 41); g.quadraticCurveTo(42, 14, 70, 41); g.quadraticCurveTo(42, 68, 14, 41); g.fill(); g.fillStyle = m[4]; cerchio(g, 42, 41, 11); g.fill(); g.fillStyle = "#120a0c"; cerchio(g, 42, 41, 5); g.fill(); g.fillStyle = "#241612"; g.font = "800 14px " + MONO; g.fillText(m[2], 42, 95); g.font = "700 11px " + MONO; g.fillText(m[3], 42, 110); g.restore(); });
    g.restore();
  }
  function lampione(g, x, acceso, d) { g.strokeStyle = "#1c1628"; g.lineWidth = 11; g.lineCap = "round"; g.beginPath(); g.moveTo(x, F); g.lineTo(x + d * 6, 470); g.quadraticCurveTo(x + d * 10, 396, x + d * 78, 404); g.stroke(); g.strokeStyle = "rgba(255,190,170,0.45)"; g.lineWidth = 2; g.beginPath(); g.moveTo(x - 4, F); g.lineTo(x + d * 6 - 4, 470); g.stroke(); g.fillStyle = "#2a2036"; tondo(g, x + d * 78 - 27, 398, 54, 17, 7); g.fill(); g.fillStyle = "#2a2036"; g.fillRect(x - 13, F - 40, 26, 40); if (acceso) { g.fillStyle = "#ffe6b0"; g.fillRect(x + d * 78 - 20, 413, 40, 5); alone(g, x + d * 78, 418, 170, "#ffbf70", 0.24); g.fillStyle = rampa(g, 0, 416, 0, F, [[0, "rgba(255,200,120,0.13)"], [1, "rgba(255,200,120,0.02)"]]); g.beginPath(); g.moveTo(x + d * 78 - 20, 416); g.lineTo(x + d * 78 + 20, 416); g.lineTo(x + d * 78 + 150, F); g.lineTo(x + d * 78 - 150, F); g.fill(); } }
  /* la torre di lancio, coi bracci che tengono il razzo */
  function torre(g) {
    var x = 2866, w = 124, y, i; g.strokeStyle = "#2c2440"; g.lineWidth = 11; g.beginPath(); g.moveTo(x, F); g.lineTo(x + 8, 96); g.moveTo(x + w, F); g.lineTo(x + w - 8, 96); g.stroke(); g.lineWidth = 5; g.beginPath(); for (i = 0, y = F; y > 130; y -= 74, i++) { g.moveTo(x + 2, y); g.lineTo(x + w - 2, y - 74); g.moveTo(x + w - 2, y); g.lineTo(x + 2, y - 74); g.moveTo(x, y - 74); g.lineTo(x + w, y - 74); } g.stroke(); g.strokeStyle = "rgba(255,176,160,0.5)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x - 5, F); g.lineTo(x + 3, 96); g.moveTo(x + w - 5, F); g.lineTo(x + w - 13, 96); g.stroke();
    [250, 470].forEach(function (yy, z) { g.fillStyle = "#3a3052"; g.fillRect(x + w - 10, yy, 122 - z * 34, 20); g.fillStyle = "rgba(255,190,170,0.5)"; g.fillRect(x + w - 10, yy, 122 - z * 34, 2); g.fillStyle = "#c4522c"; g.fillRect(x + w + 88 - z * 34, yy - 8, 18, 36); g.strokeStyle = "#171226"; g.lineWidth = 6; g.beginPath(); g.moveTo(x + w, yy + 24); g.quadraticCurveTo(x + w + 40, yy + 96, x + w + 90 - z * 34, yy + 30); g.stroke(); });
    /* le pinne: il razzo si appoggia qui */
    [[3078, -1], [3332, 1]].forEach(function (p) { var d = p[1]; g.fillStyle = rampa(g, p[0], 0, p[0] + d * 110, 0, [[0, "#8a2a24"], [1, "#4a1618"]]); g.beginPath(); g.moveTo(p[0], 600); g.quadraticCurveTo(p[0] + d * 92, 690, p[0] + d * 104, F); g.lineTo(p[0] + d * 48, F); g.quadraticCurveTo(p[0] + d * 40, 850, p[0], 836); g.fill(); g.strokeStyle = "rgba(255,214,190,0.6)"; g.lineWidth = 2; g.stroke(); });
  }
  function poltrona(g, x, y, rot) { g.save(); g.translate(x, y); g.rotate(rot); g.fillStyle = "#3a1020"; tondo(g, -28, -78, 56, 60, 10); g.fill(); g.fillStyle = "#8a2438"; tondo(g, -24, -74, 48, 48, 9); g.fill(); g.fillStyle = "#a83248"; tondo(g, -26, -28, 52, 14, 6); g.fill(); g.fillStyle = "#1c1424"; g.fillRect(-32, -40, 8, 40); g.fillRect(24, -40, 8, 40); g.fillStyle = "rgba(255,200,200,0.35)"; g.fillRect(-20, -73, 40, 2); g.restore(); }
  function asfalto(g, a, b) {
    var i, x; g.fillStyle = rampa(g, 0, F, 0, 1000, [[0, "#5a4458"], [0.12, "#3e304a"], [1, "#1a1428"]]); g.fillRect(a, F, b - a, 104);
    for (i = Math.floor(a / 130) - 1; i <= b / 130 + 1; i++) { if (hash(i * 3.7) > 0.25) { g.fillStyle = "rgba(255,214,140,0.42)"; g.beginPath(); g.moveTo(i * 130, F + 42); g.lineTo(i * 130 + 66, F + 42); g.lineTo(i * 130 + 60, F + 51); g.lineTo(i * 130 - 8, F + 51); g.fill(); } }
    for (i = Math.floor(a / 210) - 1; i <= b / 210 + 1; i++) { x = i * 210 + rr(i, 0, 120); g.strokeStyle = "rgba(10,6,20,0.75)"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, F); for (var j = 0; j < 5; j++) g.lineTo(x + rr(i * 5 + j, -46, 60), F + 18 + j * 18); g.stroke(); }
    /* le pozze: dentro c'è il cielo */
    for (i = Math.floor(a / 420) - 1; i <= b / 420 + 1; i++) { x = i * 420 + rr(i + 4, 60, 260); var w = rr(i + 6, 70, 150), y = F + rr(i + 8, 26, 66); g.save(); g.beginPath(); g.ellipse(x, y, w, w * 0.13, 0, 0, TAU); g.fillStyle = rampa(g, x - w, 0, x + w, 0, [[0, "#20244e"], [0.4, "#4a3468"], [0.7, "#8a5058"], [1, "#282448"]]); g.fill(); g.clip(); for (j = 0; j < 12; j++) { g.fillStyle = "rgba(255,255,255,0.8)"; g.fillRect(x + rr(i * 9 + j, -w, w), y + rr(i * 7 + j, -10, 10), 2, 1.6); } g.restore(); }
    /* i calcinacci, con lo spigolo illuminato */
    for (i = Math.floor(a / 34) - 1; i <= b / 34 + 1; i++) { if (hash(i * 5.1) < 0.45) continue; x = i * 34 + rr(i, 0, 30); var s = rr(i + 3, 4, 17) * (hash(i * 2.2) > 0.9 ? 1.8 : 1), yy = F + rr(i + 7, -2, 20); g.fillStyle = mix("#6e5464", "#2a2038", hash(i + 1)); g.beginPath(); g.moveTo(x, yy); g.lineTo(x + s * 0.4, yy - s * 0.8); g.lineTo(x + s * 1.2, yy - s * 0.6); g.lineTo(x + s * 1.6, yy); g.fill(); g.fillStyle = "rgba(255,200,180,0.5)"; g.beginPath(); g.moveTo(x + s * 0.4, yy - s * 0.8); g.lineTo(x + s * 1.2, yy - s * 0.6); g.lineTo(x + s * 0.7, yy - s * 0.45); g.fill(); }
  }
  function strada(g, room, a, b) {
    if (a > DENTRO + 40) return; var i;
    if (tocca(MURO.x - 40, MURO.w + 80, a, b)) { muraglia(g, MURO.x, MURO.y, MURO.w, 7, "rgba(44,60,84,0.9)"); murale(g); }
    if (tocca(TELO.x - 40, TELO.w + 80, a, b)) muraglia(g, TELO.x, TELO.y, TELO.w, 31, "rgba(66,44,58,0.85)");
    if (tocca(2700, 740, a, b)) torre(g);
    LAMPIONI.forEach(function (x, z) { if (tocca(x - 260, 520, a, b)) lampione(g, x, z !== 2, z === 3 ? 1 : z === 0 ? -1 : 1); });
    /* i fili fra un lampione e l'altro */
    g.strokeStyle = "#140f22"; g.lineWidth = 2.6; for (i = 0; i < 2; i++) { g.beginPath(); g.moveTo(1418, 440 + i * 16); g.quadraticCurveTo(1670, 560 + i * 20, 1914, 440 + i * 16); g.moveTo(2706, 440 + i * 16); g.quadraticCurveTo(2790, 520 + i * 14, 2870, 380 + i * 20); g.stroke(); }
    asfalto(g, a, b);
    if (tocca(1950, 700, a, b)) { poltrona(g, 1996, 912, -0.1); poltrona(g, 2064, 914, 0.04); poltrona(g, 2366, 914, 0.03); poltrona(g, 2434, 912, -0.04); poltrona(g, 2506, 916, 0.5); }
  }
  strada.vetro = true;

  function quadro(ctx, nome, cam, p, y, h, pitt) { var w = Math.ceil((DENTRO * p + cam.w + 60) / 200) * 200; ctx.drawImage(B.tela(ctx, "cosmo-" + nome, w, h, pitt), cam.x * (1 - p), y, w, h); }
  CI.citta = function (ctx, room, t, cam) {
    var i, sx = cam.x * 0.88; quadro(ctx, "cielo", cam, 0.12, 0, 1000, cielo); iride(ctx, OC.x + sx, OC.y, OC.r, t); luce(ctx, OC.x + sx, OC.y, 300, "#ff9a5a", 0.04 + 0.03 * Math.sin(t * 0.8));
    for (i = 0; i < 40; i++) { ctx.fillStyle = "rgba(255,255,255," + (0.5 + 0.5 * Math.sin(t * rr(i, 1, 4) + i * 2)).toFixed(2) + ")"; ctx.fillRect(sx + hash(i * 2.1) * (cam.w + 300), hash(i * 4.7) * 560, 2.4, 2.4); }
    /* una stella che cade, ogni tanto */
    var g0 = Math.floor(t / 4.3), u = (t / 4.3 % 1) * 5; if (u < 1) { var fx = cam.x + rr(g0, 0.2, 0.9) * cam.w - u * 340, fy = rr(g0 + 4, 40, 260) + u * 170, gr = ctx.createLinearGradient(fx, fy, fx + 150, fy - 75); gr.addColorStop(0, "rgba(255,250,236," + (1 - u).toFixed(2) + ")"); gr.addColorStop(1, "rgba(180,200,255,0)"); ctx.strokeStyle = gr; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(fx, fy); ctx.lineTo(fx + 150, fy - 75); ctx.stroke(); }
    quadro(ctx, "lontano", cam, 0.35, 200, 740, lontano); quadro(ctx, "vicino", cam, 0.6, 300, 640, vicino);
    B.fondo(ctx, room, cam, "citta", strada);
    /* la fila di lampadine sul muro, e le luci rosse della torre */
    if (tocca(440, 940, cam.x, cam.x + cam.w)) { ctx.strokeStyle = "#120d20"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(478, 440); ctx.quadraticCurveTo(700, 500, 910, 448); ctx.quadraticCurveTo(1120, 500, 1342, 440); ctx.stroke(); for (i = 0; i < 16; i++) { var v = (i + 0.5) / 16, m = v < 0.5 ? v * 2 : v * 2 - 1, q = v < 0.5 ? [478, 700, 910, 440, 500, 448] : [910, 1120, 1342, 448, 500, 440], x = (1 - m) * (1 - m) * q[0] + 2 * m * (1 - m) * q[1] + m * m * q[2], y = (1 - m) * (1 - m) * q[3] + 2 * m * (1 - m) * q[4] + m * m * q[5] + 8, on = hash(i) > 0.14 ? 0.8 + 0.2 * Math.sin(t * 2 + i) : (hash(Math.floor(t * 9) + i) > 0.6 ? 0.9 : 0.1); ctx.fillStyle = col("#ffe2a6", 0.3 + 0.7 * on); cerchio(ctx, x, y, 5); ctx.fill(); luce(ctx, x, y, 46, "#ffbc6a", 0.24 * on); } }
    if (tocca(2840, 200, cam.x, cam.x + cam.w)) for (i = 0; i < 3; i++) { var k = Math.pow(0.5 + 0.5 * Math.sin(t * 2.4 - i * 1.2), 4); ctx.fillStyle = col("#ff4a3a", 0.4 + 0.6 * k); cerchio(ctx, 2928, 92 + i * 230, 6); ctx.fill(); luce(ctx, 2928, 92 + i * 230, 90, "#ff4a3a", 0.7 * k); }
    room.lights = LUCI; room.fog = "#2a2044"; room.fogAmt = 0.16;
  };
  /* le memorie che si alzano dalle margherite, come lucciole */
  CI.lucciole = function (ctx, d, t) { for (var i = 0; i < 7; i++) { var q = d.seed + i * 3.1, u = (t * rr(q, 0.05, 0.11) + hash(q)) % 1, x = d.x + rr(q + 1, -110, 130) * d.s * 0.7 + Math.sin(t * 0.9 + i) * 12, y = d.y - 20 - u * 230, a = Math.sin(u * 3.14); ctx.fillStyle = col(i % 2 ? "#ffe6a0" : "#8ff0e0", a); cerchio(ctx, x, y, 2.4); ctx.fill(); luce(ctx, x, y, 20, i % 2 ? "#ffd070" : "#5fe0d0", 0.5 * a); } };
  /* il vapore ai piedi del razzo */
  CI.vapore = function (ctx, t) { for (var i = 0; i < 12; i++) { var u = (t * 0.10 + i / 12) % 1; luce(ctx, 3080 + rr(i, 0, 240) + (hash(i + 5) - 0.6) * u * 220, F - 6 - u * 60, 34 + u * 70, "#e8dcf0", 0.12 * (1 - u)); } };

  /* ============================================================
     B-E-P-E: il televisore con le braccia
     ============================================================ */
  function corpo(g) {                         /* 340×260, i piedi del busto a y 250 */
    var c = ["#a89c82", "#80765f", "#48423a", "#211e1d"], i, gr; g.translate(170, 0); g.lineJoin = "round";
    /* le braccia, coi giunti, posate sul banco */
    [-1, 1].forEach(function (d) { g.fillStyle = c[3]; cerchio(g, d * 88, 112, 23); g.fill(); g.strokeStyle = c[1]; g.lineWidth = 28; g.lineCap = "round"; g.beginPath(); g.moveTo(d * 92, 118); g.lineTo(d * 118, 184); g.stroke(); g.strokeStyle = "rgba(255,250,230,0.4)"; g.lineWidth = 4; g.beginPath(); g.moveTo(d * 92 - 7, 118); g.lineTo(d * 118 - 7, 180); g.stroke(); g.strokeStyle = c[2]; g.lineWidth = 23; g.beginPath(); g.moveTo(d * 118, 190); g.lineTo(d * 74, 238); g.stroke(); g.fillStyle = c[3]; cerchio(g, d * 118, 188, 14); g.fill(); g.fillStyle = "#c4522c"; cerchio(g, d * 118, 188, 6); g.fill(); g.fillStyle = c[0]; cerchio(g, d * 88, 112, 13); g.fill(); for (i = 0; i < 3; i++) { g.strokeStyle = c[1]; g.lineWidth = 7; g.beginPath(); g.moveTo(d * 74, 238); g.lineTo(d * (46 - i * 4), 236 + i * 7 - 4); g.stroke(); } });
    /* la scocca, più larga in basso */
    gr = rampa(g, -84, 0, 84, 0, [[0, "#8e8470"], [0.25, c[0]], [0.7, c[1]], [1, c[2]]]); g.fillStyle = gr; g.beginPath(); g.moveTo(-66, 40); g.lineTo(-52, 26); g.lineTo(60, 26); g.lineTo(70, 40); g.lineTo(84, 188); g.lineTo(70, 252); g.lineTo(-70, 252); g.lineTo(-82, 188); g.closePath(); g.fill(); g.strokeStyle = "rgba(20,16,20,0.7)"; g.lineWidth = 3; g.stroke(); g.strokeStyle = "rgba(255,252,236,0.6)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-52, 28); g.lineTo(60, 28); g.stroke();
    /* il vetro, la tastierina, la pancia aperta coi fili fuori */
    g.fillStyle = "#1c1819"; tondo(g, -54, 42, 108, 84, 14); g.fill(); g.strokeStyle = "rgba(255,244,220,0.4)"; g.lineWidth = 2; g.stroke();
    g.fillStyle = "#6a604e"; g.beginPath(); g.moveTo(-70, 134); g.lineTo(70, 134); g.lineTo(76, 176); g.lineTo(-76, 176); g.fill(); for (i = 0; i < 18; i++) { g.fillStyle = i % 7 === 3 ? "#c4522c" : i % 5 ? "#e6dabc" : "#2a2624"; g.fillRect(-60 + (i % 9) * 13.4, 142 + Math.floor(i / 9) * 15, 9, 8); }
    g.fillStyle = "#141012"; tondo(g, -44, 188, 88, 48, 5); g.fill(); ["#c4362a", "#e0a03c", "#2c7a6e", "#8a7a6a", "#c4362a", "#3a5a9a"].forEach(function (k, z) { g.strokeStyle = k; g.lineWidth = 3; g.beginPath(); g.moveTo(-30 + z * 12, 200); g.bezierCurveTo(-34 + z * 13, 226, -20 + z * 9, 232, -28 + z * 12 + rr(z, -8, 8), 256); g.stroke(); });
    /* la ruggine e i graffi: non è nuovo */
    for (i = 0; i < 34; i++) { g.fillStyle = "rgba(140,68,30," + rr(i, 0.16, 0.5).toFixed(2) + ")"; g.fillRect(rr(i + 4, -76, 72), rr(i + 9, 30, 246), rr(i + 2, 2, 13), rr(i + 6, 2, 9)); }
    /* l'antenna piegata, le orecchie per ascoltare il cosmo */
    g.strokeStyle = "#d8d0c0"; g.lineWidth = 3.4; g.beginPath(); g.moveTo(-26, 27); g.lineTo(-52, -2 + 6); g.moveTo(28, 27); g.lineTo(44, 14); g.lineTo(66, 16); g.stroke(); g.fillStyle = "#c4362a"; cerchio(g, -52, 5, 5); g.fill();
  }
  CI.robot = function (ctx, x, y, t, sveglio) {
    var by = y - 252, on; ctx.drawImage(B.tela(ctx, "cosmo-bepe", 340, 270, corpo), x - 170, by, 340, 270);
    ctx.save(); tondo(ctx, x - 47, by + 49, 94, 70, 10); ctx.clip();
    if (sveglio) { ctx.fillStyle = rampa(ctx, 0, by + 49, 0, by + 119, [[0, "#1c6a5c"], [1, "#0c3430"]]); ctx.fillRect(x - 47, by + 49, 94, 70); var b = Math.sin(t * 0.9) > 0.97 ? 0.12 : 1; ctx.fillStyle = "#c4fff0"; for (var i = -1; i < 2; i += 2) { ctx.beginPath(); ctx.ellipse(x + i * 20 + Math.sin(t * 0.5) * 4, by + 78, 8, 11 * b, 0, 0, TAU); ctx.fill(); } ctx.strokeStyle = "#c4fff0"; ctx.lineWidth = 3.4; ctx.lineCap = "round"; ctx.beginPath(); ctx.arc(x + Math.sin(t * 0.5) * 4, by + 93, 11, 0.4, 2.74); ctx.stroke(); }
    else { on = hash(Math.floor(t * 8)) > 0.1 ? 1 : 0.35; ctx.fillStyle = "#2a1408"; ctx.fillRect(x - 47, by + 49, 94, 70); alone(ctx, x, by + 84, 64, "#ff9a3c", 0.4 * on); ctx.fillStyle = col("#ffc070", on); ctx.font = "800 15px " + MONO; ctx.textAlign = "center"; ctx.fillText("ERROR", x, by + 80); ctx.font = "700 9px " + MONO; ctx.fillText("SYSTEM OFFLINE", x, by + 96); if (Math.sin(t * 5) > 0) ctx.fillRect(x - 5, by + 104, 10, 3); ctx.textAlign = "left"; }
    ctx.fillStyle = "rgba(0,0,0,0.22)"; for (var r = 0; r < 24; r++) ctx.fillRect(x - 47, by + 49 + r * 3, 94, 1.2); ctx.fillStyle = "rgba(255,255,255,0.14)"; ctx.beginPath(); ctx.moveTo(x - 47, by + 49); ctx.lineTo(x - 8, by + 49); ctx.lineTo(x - 40, by + 119); ctx.lineTo(x - 47, by + 119); ctx.fill(); ctx.restore(); luce(ctx, x, by + 84, 170, sveglio ? "#5fe0c4" : "#ff9a3c", 0.13);
  };

  /* ============================================================
     LA NAVE
     ============================================================ */
  /* un colore e un segno per memoria, nello stesso ordine di MEMS */
  var TEMI = ["#7de2c8", "#6fe07a", "#ff7a3c", "#8fc8f0", "#ffd05a", "#ff6a9a", "#a894ff", "#f4eadc"];
  CI.tema = function (n) { return TEMI[(n - 1) % 8]; };
  var VETRATE = [[3758, 312], [4120, 312], [4502, 206]]; (function () { for (var i = 0; i < 9; i++) VETRATE.push([4770 + i * 330 + (i === 8 ? 90 : 0), 260]); })();
  var VY = 104, VH = 384; function altezza(i) { return i < 2 ? 292 : VH; }

  function spazio(g, w, h) {
    g.fillStyle = rampa(g, 0, 0, w, h, [[0, "#070a28"], [0.5, "#120c36"], [1, "#06142c"]]); g.fillRect(0, 0, w, h);
    nebulosa(g, w * 0.55, 380, 90, 300, ["#2a7ac8", "#5a4ae0", "#2ab8b0"], 11); g.save(); g.translate(w * 0.45, 0); nebulosa(g, w * 0.55, 120, 340, 320, ["#c03a90", "#7a3ae0", "#e0704a"], 17); g.restore(); stelle(g, w, h, 1300, 40);
    luna(g, 760, 190, 104); pianeta(g, 1480, 260, 150, "#d8965a", "#7a3a34", 23, "#f4d8a4"); occhio(g, 2240, 206, 98); pianeta(g, 2860, 300, 118, "#3f8ac8", "#e8f6ff", 31); pianeta(g, 3330, 150, 62, "#b04a5a", "#4a1430", 37);
    for (var i = 0; i < 70; i++) { var x = 1700 + i * 11 + rr(i, -30, 30), y = 380 - i * 2.4 + rr(i + 3, -34, 34), s = rr(i + 6, 2, 11); g.fillStyle = mix("#8a86a8", "#241e3c", hash(i)); g.beginPath(); g.moveTo(x - s, y); g.lineTo(x - s * 0.2, y - s * 0.8); g.lineTo(x + s, y - s * 0.1); g.lineTo(x + s * 0.3, y + s * 0.8); g.fill(); }
    [[420, 300, 0.9, 0.2, 1], [1130, 100, 0.6, -0.4, 0], [1010, 360, 0.7, 0.3, 1], [1860, 110, 0.7, 0.2, 0], [2520, 370, 1, -0.2, 1], [2640, 110, 0.5, 0.5, 0], [3130, 380, 0.7, 0.1, 0], [230, 120, 0.5, -0.2, 0], [3520, 320, 0.9, -0.3, 1]].forEach(function (q) { relitto(g, q[0], q[1], q[2], q[3], q[4]); });
  }
  function scafo(g, room, a, b) {
    if (b < DENTRO) return; var i, x, y; g.save(); g.beginPath(); g.rect(DENTRO, 0, 9000, 1000); g.clip();
    g.fillStyle = rampa(g, 0, 0, 0, F, [[0, "#161c2a"], [0.3, "#35425a"], [0.6, "#43516a"], [1, "#1e2636"]]); g.fillRect(a, 0, b - a, F);
    /* i pannelli, ognuno un po' diverso, coi bulloni */
    for (i = Math.floor((a - 3414) / 110) - 1; i * 110 + 3414 < b; i++) for (var r = 0; r < 6; r++) { x = 3414 + i * 110; y = 80 + r * 138; g.fillStyle = hash(i * 3.1 + r * 7) > 0.5 ? "rgba(20,26,44,0.20)" : "rgba(220,234,255,0.06)"; tondo(g, x + 3, y + 3, 104, 132, 6); g.fill(); g.strokeStyle = "rgba(10,14,28,0.6)"; g.lineWidth = 2; g.stroke(); g.fillStyle = "rgba(230,242,255,0.22)"; g.fillRect(x + 8, y + 4, 94, 1.8); g.fillStyle = "rgba(226,238,255,0.34)"; [[12, 13], [98, 13], [12, 125], [98, 125]].forEach(function (p) { cerchio(g, x + p[0], y + p[1], 2.4); g.fill(); }); if (hash(i * 5 + r * 3) > 0.9) { g.fillStyle = "rgba(255,196,120,0.7)"; g.font = "700 11px " + MONO; g.fillText("D-" + (Math.abs(i * 7 + r * 13) % 90 + 10), x + 20, y + 30); } }
    chiazze(g, a, b, 80, F, 160, 9, "8,10,28", 0.34);
    /* la fascia in basso: più scura, coi tubi che corrono */
    g.fillStyle = rampa(g, 0, 640, 0, F, [[0, "rgba(14,18,32,0)"], [1, "rgba(14,18,32,0.7)"]]); g.fillRect(a, 640, b - a, 260);
    [["#c4622c", 832], ["#3a8a8a", 850], ["#7a869c", 866]].forEach(function (q) { g.fillStyle = mix(q[0], "#141a2a", 0.35); g.fillRect(a, q[1], b - a, 11); g.fillStyle = col("#ffffff", 0.3); g.fillRect(a, q[1] + 2, b - a, 2); for (x = Math.floor(a / 165) * 165; x < b; x += 165) { g.fillStyle = "#1c2434"; g.fillRect(x, q[1] - 3, 13, 17); } });
    /* le costole: grosse, curve in alto, con la luce sul filo */
    var K = [3414, 3726, 4094, 4456, 4735]; for (i = 0; i < 9; i++) K.push(5065 + i * 330 + (i === 8 ? 110 : 0));
    K.forEach(function (k, z) { if (!tocca(k - 60, 120, a, b)) return; var w = z === 2 ? 17 : 29; g.fillStyle = "rgba(0,0,0,0.4)"; g.fillRect(k + w, 60, 12, F - 60); g.fillStyle = rampa(g, k - w, 0, k + w, 0, [[0, "#283246"], [0.4, "#6a7a94"], [0.6, "#4c5a72"], [1, "#192030"]]); g.beginPath(); g.moveTo(k - w - 44, 60); g.quadraticCurveTo(k - w, 76, k - w, 150); g.lineTo(k - w, z === 2 ? 400 : F); g.lineTo(k + w, z === 2 ? 400 : F); g.lineTo(k + w, 150); g.quadraticCurveTo(k + w, 76, k + w + 44, 60); g.fill(); g.fillStyle = "rgba(24,30,46,0.7)"; for (y = 170; y < (z === 2 ? 390 : F - 20); y += 72) { tondo(g, k - w * 0.45, y, w * 0.9, 40, w * 0.4); g.fill(); } });
    /* il soffitto: condotti, cavi, e la canalina della luce */
    g.fillStyle = rampa(g, 0, 0, 0, 66, [[0, "#0c101c"], [1, "#2c3648"]]); g.fillRect(a, 0, b - a, 66); g.fillStyle = "#4a586e"; g.fillRect(a, 18, b - a, 17); g.fillStyle = "rgba(230,240,255,0.35)"; g.fillRect(a, 20, b - a, 3); ["#c4622c", "#1a2030", "#3a8a8a"].forEach(function (c, z) { g.strokeStyle = c; g.lineWidth = 5; g.beginPath(); for (x = Math.floor(a / 20) * 20 - 20; x < b + 20; x += 20) g.lineTo(x, 44 + z * 6 + Math.sin(x * 0.019 + z) * 7); g.stroke(); }); g.fillStyle = "#1a2234"; g.fillRect(a, 60, b - a, 10);
    /* il pavimento: griglia, e sotto la luce */
    g.fillStyle = "#101626"; g.fillRect(a, F, b - a, 104); g.fillStyle = rampa(g, 0, F, 0, 1000, [[0, "rgba(94,190,200,0.55)"], [0.4, "rgba(50,100,130,0.35)"], [1, "rgba(20,30,60,0.2)"]]); g.fillRect(a, F, b - a, 104); [[3, 16], [21, 21], [44, 26], [72, 32]].forEach(function (q, z) { var tw = 46 + z * 11; for (x = Math.floor(a / tw) * tw; x < b; x += tw) { g.fillStyle = hash(x * 0.7 + z) > 0.94 ? "#5a4a34" : "#36435a"; tondo(g, x + 2, F + q[0], tw - 5, q[1], 3); g.fill(); g.fillStyle = "rgba(220,236,255,0.22)"; g.fillRect(x + 5, F + q[0], tw - 11, 1.8); } });
    g.fillStyle = "#1c2436"; g.fillRect(a, F - 12, b - a, 14); g.fillStyle = "#8ff0e4"; g.fillRect(a, F - 4, b - a, 2.4);
    /* la tuta piccola, appesa: era sua */
    if (tocca(3430, 150, a, b)) { x = 3498; g.fillStyle = "#1a2232"; tondo(g, x - 54, 540, 108, 348, 14); g.fill(); g.strokeStyle = "rgba(210,226,250,0.4)"; g.lineWidth = 3; g.stroke(); alone(g, x, 640, 120, "#8fc8f0", 0.32); g.strokeStyle = "#aaa89e"; g.lineCap = "round"; g.lineWidth = 25; g.beginPath(); g.moveTo(x - 28, 672); g.lineTo(x - 36, 752); g.moveTo(x + 28, 672); g.lineTo(x + 36, 752); g.stroke(); g.lineWidth = 29; g.beginPath(); g.moveTo(x - 16, 770); g.lineTo(x - 17, 844); g.moveTo(x + 16, 770); g.lineTo(x + 17, 844); g.stroke(); g.fillStyle = "#aaa89e"; tondo(g, x - 36, 652, 72, 124, 18); g.fill(); g.fillStyle = "#c4522c"; g.fillRect(x - 36, 752, 72, 8); g.fillRect(x - 31, 846, 28, 12); g.fillRect(x + 3, 846, 28, 12); g.fillStyle = "#b6b4aa"; cerchio(g, x, 618, 37); g.fill(); g.fillStyle = rampa(g, x - 24, 600, x + 24, 640, [[0, "#ffb45a"], [0.5, "#8a3a5a"], [1, "#1c1438"]]); g.beginPath(); g.ellipse(x, 620, 27, 22, 0, 0, TAU); g.fill(); g.fillStyle = "rgba(255,255,255,0.7)"; g.beginPath(); g.ellipse(x - 11, 611, 7, 4, -0.5, 0, TAU); g.fill(); g.fillStyle = "#2a3448"; g.fillRect(x - 17, 690, 34, 24); g.fillStyle = "#7de2c8"; g.fillRect(x - 12, 696, 8, 5); g.fillStyle = "#ff6a4a"; g.fillRect(x + 2, 696, 8, 5); }
    /* le vetrate: la cornice, poi il buco */
    VETRATE.forEach(function (v, z) { if (!tocca(v[0] - 30, v[1] + 60, a, b)) return; var h = altezza(z), n; g.save(); g.shadowColor = "rgba(0,0,0,0.7)"; g.shadowBlur = 18; g.fillStyle = "#2a3548"; tondo(g, v[0] - 14, VY - 14, v[1] + 28, h + 28, 44); g.fill(); g.restore(); g.strokeStyle = "#a4b6d0"; g.lineWidth = 3; tondo(g, v[0] - 13, VY - 13, v[1] + 26, h + 26, 44); g.stroke(); g.strokeStyle = "#0c101e"; g.lineWidth = 7; tondo(g, v[0] - 2, VY - 2, v[1] + 4, h + 4, 34); g.stroke(); for (n = 0; n < 6; n++) { g.fillStyle = "rgba(230,240,255,0.6)"; cerchio(g, v[0] + 40 + n * (v[1] - 80) / 5, VY - 7, 2.6); g.fill(); cerchio(g, v[0] + 40 + n * (v[1] - 80) / 5, VY + h + 7, 2.6); g.fill(); }
      g.save(); g.globalCompositeOperation = "destination-out"; g.fillStyle = "#000"; tondo(g, v[0], VY, v[1], h, 32); g.fill(); g.restore(); g.save(); tondo(g, v[0], VY, v[1], h, 32); g.clip(); g.fillStyle = "rgba(200,226,255,0.07)"; g.beginPath(); g.moveTo(v[0] + v[1] * 0.18, VY); g.lineTo(v[0] + v[1] * 0.46, VY); g.lineTo(v[0] + v[1] * 0.02, VY + h); g.lineTo(v[0] - v[1] * 0.26, VY + h); g.fill(); g.strokeStyle = "rgba(210,232,255,0.4)"; g.lineWidth = 3; tondo(g, v[0] + 2, VY + 2, v[1] - 4, h - 4, 30); g.stroke(); g.restore(); });
    g.restore();
  }
  scafo.vetro = true;

  CI.nave = function (ctx, room, t, cam, g, aperte) {
    var p = 0.3, i, w = Math.ceil((g.endX * p - 480 + cam.w + 60) / 200) * 200, sx = cam.x * (1 - p) + 480, x0 = Math.max(cam.x, DENTRO), x1 = cam.x + cam.w;
    ctx.save(); ctx.beginPath(); ctx.rect(DENTRO, 80, x1 - DENTRO + 20, 430); ctx.clip(); ctx.drawImage(B.tela(ctx, "cosmo-spazio", w, 440, spazio), sx, 76, w, 440); iride(ctx, sx + 2240, 76 + 206, 98, t);
    for (i = 0; i < 26; i++) { ctx.fillStyle = "rgba(255,255,255," + (0.5 + 0.5 * Math.sin(t * rr(i, 1, 4) + i * 2)).toFixed(2) + ")"; ctx.fillRect(sx + hash(i * 2.1) * w, 90 + hash(i * 4.7) * 400, 2.6, 2.6); } ctx.restore();
    B.fondo(ctx, room, cam, "nave", scafo);
    /* le barre di luce sul soffitto: ogni memoria riportata le scalda */
    for (i = Math.floor((x0 - 3500) / 330); 3500 + i * 330 < x1 + 200; i++) { var x = 3500 + i * 330 + (i < 4 ? 0 : -20), on = hash(i + 3) > 0.84 ? (hash(Math.floor(t * 9) + i) > 0.3 ? 1 : 0.3) : 1; if (x < DENTRO) continue; ctx.fillStyle = col(aperte > 4 ? "#ffe9c4" : "#dff4ff", 0.35 + 0.65 * on); ctx.fillRect(x, 66, 190, 6); luce(ctx, x + 95, 72, 210, aperte > 4 ? "#ffd8a0" : "#a8dcff", 0.15 * on); }
    /* la mappa delle memorie, sospesa sopra la consolle */
    if (tocca(4500, 240, x0, x1)) { var cx = 4619, cy = 620; ctx.save(); ctx.globalCompositeOperation = "lighter"; var lg = ctx.createLinearGradient(0, cy, 0, 760); lg.addColorStop(0, "rgba(90,220,230,0)"); lg.addColorStop(1, "rgba(90,220,230,0.34)"); ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(cx - 100, cy - 40); ctx.lineTo(cx + 100, cy - 40); ctx.lineTo(cx + 34, 752); ctx.lineTo(cx - 34, 752); ctx.fill(); for (i = 0; i < 4; i++) { ctx.strokeStyle = "rgba(120,236,240," + (0.75 - i * 0.12) + ")"; ctx.lineWidth = 1.8; ctx.beginPath(); ctx.ellipse(cx, cy, 30 + i * 24, 11 + i * 9.4, 0.12, 0, TAU); ctx.stroke(); } for (i = 0; i < 8; i++) { var R = 1 + (i % 3), a = t * (0.5 - R * 0.09) + i * 0.785, px = cx + Math.cos(a) * (30 + R * 24), py = cy + Math.sin(a) * (11 + R * 9.4); ctx.fillStyle = i < aperte ? TEMI[i] : "rgba(150,190,210,0.7)"; cerchio(ctx, px, py, i < aperte ? 6 : 3.4); ctx.fill(); if (i < aperte) alone(ctx, px, py, 26, TEMI[i], 0.8); } ctx.restore(); luce(ctx, cx, cy, 34, "#ffb45a", 0.9); }
    room.lights = LUCI; room.fog = "#141c34"; room.fogAmt = 0.12;
  };

  /* i segni, uno per memoria: grandi 40, centrati */
  function segno(g, n) {
    var i; g.lineWidth = 3; g.lineCap = "round"; g.beginPath();
    if (n === 1) { g.moveTo(-17, 0); g.quadraticCurveTo(0, -17, 17, 0); g.quadraticCurveTo(0, 17, -17, 0); g.stroke(); cerchio(g, 0, 0, 5); g.fill(); }
    else if (n === 2) { g.arc(0, -1, 15, Math.PI, 0); g.closePath(); g.fill(); g.fillRect(-4, -1, 8, 16); }
    else if (n === 3) { g.moveTo(-9, -2); g.quadraticCurveTo(-20, -8, -14, -18); g.moveTo(9, -2); g.quadraticCurveTo(20, -8, 14, -18); g.stroke(); cerchio(g, 0, 5, 10); g.fill(); }
    else if (n === 4) { g.ellipse(-6, -9, 3.6, 11, -0.16, 0, TAU); g.fill(); g.beginPath(); g.ellipse(6, -9, 3.6, 11, 0.16, 0, TAU); g.fill(); cerchio(g, 0, 7, 10); g.fill(); }
    else if (n === 5) { for (i = 0; i < 13; i++) g.lineTo(-18 + i * 3, i % 2 ? -14 + Math.abs(i - 6) * 2.2 : 14 - Math.abs(i - 6) * 2.2); g.stroke(); }
    else if (n === 6) { g.moveTo(-10, 17); g.lineTo(0, -8); g.lineTo(10, 17); g.moveTo(-6, 7); g.lineTo(6, 7); g.stroke(); for (i = 1; i < 3; i++) { g.beginPath(); g.arc(0, -8, i * 7, -0.8, 0.8); g.stroke(); g.beginPath(); g.arc(0, -8, i * 7, 2.34, 3.94); g.stroke(); } }
    else if (n === 7) { cerchio(g, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(0, 0, 19, 7, -0.4, 0, TAU); g.stroke(); }
    else { for (i = 0; i < 9; i++) { g.save(); g.rotate(i / 9 * TAU); g.beginPath(); g.ellipse(0, -11, 3.4, 7, 0, 0, TAU); g.fill(); g.restore(); } }
  }
  /* sopra ogni portello: il nome, il segno, e il filo di luce attorno */
  CI.portello = function (ctx, g, t, dx, n, nome, aperta, pronta) {
    var c = TEMI[n - 1], w = g.doorW, y = g.f - g.doorH, k = aperta ? 1 : pronta ? 0.7 + 0.3 * Math.sin(t * 3) : 0.62, px = 17, cx = dx + w / 2;
    ctx.strokeStyle = col(c, 0.75 * k); ctx.lineWidth = 4; ctx.beginPath(); ctx.moveTo(dx - 15, g.f - 4); ctx.lineTo(dx - 15, y - 15); ctx.lineTo(dx + w + 15, y - 15); ctx.lineTo(dx + w + 15, g.f - 4); ctx.stroke(); luce(ctx, cx, y - 16, 190, c, 0.24 * k); luce(ctx, cx, g.f + 10, 170, c, 0.22 * k);
    ctx.fillStyle = "#0e1424"; tondo(ctx, dx - 26, 497, w + 52, 46, 9); ctx.fill(); ctx.strokeStyle = col(c, 0.8 * k); ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); ctx.translate(dx, 520); ctx.scale(0.85, 0.85); ctx.fillStyle = ctx.strokeStyle = c; ctx.globalAlpha = 0.4 + 0.6 * k; segno(ctx, n); ctx.restore();
    while (px > 11 && nome.length * px * 0.56 > w - 16) px--; ctx.font = "800 " + px + "px " + MONO; ctx.textAlign = "center"; ctx.fillStyle = mix(c, "#ffffff", 0.45); ctx.fillText(nome, cx + 18, 520 + px * 0.36); ctx.textAlign = "left";
  };
  /* fra un portello e l'altro: una margherita viva, sotto vetro. Fuori
     sono tutte cadute; le ultime le ha portate via lui */
  CI.capsule = function (ctx, g, t, x0, x1) {
    for (var i = 0; i < g.doorX.length - 1; i++) {
      var x = g.doorX[i] + 265, c = TEMI[i], k, a, y = 742 + Math.sin(t * 0.9 + i * 1.3) * 9; if (!tocca(x - 60, 120, x0, x1)) continue;
      ctx.fillStyle = "#1a2234"; tondo(ctx, x - 41, 572, 82, 322, 14); ctx.fill(); ctx.strokeStyle = "rgba(190,210,240,0.5)"; ctx.lineWidth = 2; ctx.stroke(); ctx.fillStyle = rampa(ctx, x - 33, 0, x + 33, 0, [[0, col(c, 0.55)], [0.5, col(c, 0.20)], [1, col(c, 0.5)]]); tondo(ctx, x - 33, 602, 66, 250, 28); ctx.fill(); luce(ctx, x, 730, 110, c, 0.34);
      ctx.strokeStyle = "#5a9a5a"; ctx.lineWidth = 4; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x + Math.sin(t * 0.7 + i) * 4, 846); ctx.quadraticCurveTo(x - 9, 800, x, y + 6); ctx.stroke(); ctx.fillStyle = "#5a9a5a"; ctx.beginPath(); ctx.ellipse(x + 9, 812, 11, 4.4, -0.6, 0, TAU); ctx.fill();
      ctx.save(); ctx.translate(x, y); ctx.rotate(Math.sin(t * 0.5 + i) * 0.16); for (k = 0; k < 12; k++) { a = k / 12 * TAU; ctx.save(); ctx.rotate(a); ctx.fillStyle = k % 2 ? "#fffdf4" : "#e4e6f0"; ctx.beginPath(); ctx.ellipse(0, -17, 4.8, 10, 0, 0, TAU); ctx.fill(); ctx.restore(); } ctx.fillStyle = "#f0b02c"; cerchio(ctx, 0, 0, 9); ctx.fill(); ctx.restore();
      for (k = 0; k < 6; k++) { var u = (t * 0.16 + hash(k + i * 7)) % 1; ctx.fillStyle = "rgba(255,255,255," + (0.7 * (1 - u)).toFixed(2) + ")"; cerchio(ctx, x + rr(k + i, -22, 22), 842 - u * 226, rr(k, 1.2, 3)); ctx.fill(); }
      ctx.fillStyle = "rgba(255,255,255,0.35)"; tondo(ctx, x - 26, 618, 5, 200, 3); ctx.fill(); ctx.fillStyle = "#4c5a72"; tondo(ctx, x - 38, 584, 76, 20, 6); ctx.fill(); tondo(ctx, x - 38, 850, 76, 30, 6); ctx.fill(); ctx.fillStyle = Math.sin(t * 2 + i) > 0 ? c : "#1a2234"; cerchio(ctx, x, 865, 4.6); ctx.fill();
    }
  };

  var LUCI = [{ x: 430, y: 420, r: 380, c: "#ffc07a", i: 0.15 }, { x: 900, y: 430, r: 520, c: "#ffd09a", i: 0.24 }, { x: 1490, y: 420, r: 420, c: "#ffc07a", i: 0.20 }, { x: 2270, y: 360, r: 460, c: "#c0b0ff", i: 0.18 }, { x: 2778, y: 420, r: 420, c: "#ffc07a", i: 0.20 }, { x: 3205, y: 330, r: 440, c: "#ffb0a0", i: 0.18 }, { x: 3600, y: 120, r: 460, c: "#cfe8ff", i: 0.21 }, { x: 4094, y: 360, r: 520, c: "#ffe2b0", i: 0.25 }, { x: 4620, y: 560, r: 380, c: "#7de8f0", i: 0.18 }];
  for (var li = 0; li < 9; li++) LUCI.push({ x: 4900 + li * 330, y: 150, r: 460, c: li < 8 ? mix(TEMI[li], "#dfeeff", 0.55) : "#ffb0a0", i: 0.18 });
})(typeof window !== "undefined" ? window : globalThis);
