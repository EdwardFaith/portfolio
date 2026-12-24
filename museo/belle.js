/* ============================================================
   LE STANZE, PIÙ BELLE
   Due fondali rifatti da capo — l'ufficio di «chi sono» e la sala
   del codice — e la pasta di ogni sala (che colore hanno le ombre,
   quanto è bagnato il pavimento, quanto bruciano le luci), che main.js
   passa agli shader.

   Il fondale non si ridipinge a ogni fotogramma: si taglia in pezzi
   larghi PEZZO unità, ogni pezzo si dipinge una volta sola su una tela
   sua e poi si incolla. Così può essere fitto quanto si vuole e costa
   come una fotografia. Quello che si muove (neon, spie, impulsi) si
   disegna sopra, ed è poco.
   ============================================================ */
(function (root) {
  "use strict";
  var M = root.MUSEO || (root.MUSEO = {});
  var B = M.BELLE = {};
  var H = 1000;

  function hash(n) { var v = Math.sin(n * 91.7 + 4.1) * 43758.5453; return v - Math.floor(v); }
  function rr(n, a, b) { return a + hash(n) * (b - a); }

  /* ---- la pasta ------------------------------------------------
     luce: quanto rischiarano le lampade della sala (1 se manca)
     lucido: il pavimento bagnato · alone: quanto sbordano le luci
     ombra / chiaro: il colore che prendono i bui e le luci */
  var PASTA = {
    hub:           { luce: 1.35, lucido: 0.62, alone: 0.50, ombra: [1.02, 0.90, 0.96], chiaro: [1.06, 1.00, 0.93] },
    bio:           { luce: 1.5, lucido: 0.70, alone: 0.50, ombra: [0.86, 1.00, 1.06], chiaro: [1.08, 1.01, 0.90] },
    interattivo:   { luce: 1.3, lucido: 0.80, alone: 0.60, ombra: [1.06, 0.92, 1.00], chiaro: [1.05, 1.00, 0.95] },
    kaoss:         { luce: 1.35, lucido: 0.75, alone: 0.60, ombra: [1.04, 0.95, 1.00], chiaro: [1.06, 1.00, 0.93] },
    materiali:     { luce: 1.15, lucido: 0.50, alone: 0.50, ombra: [0.94, 0.98, 1.06], chiaro: [1.07, 1.01, 0.90] },
    visual:        { luce: 0.70, lucido: 0.45, alone: 0.50, ombra: [1.00, 0.92, 1.04], chiaro: [1.04, 1.00, 0.95] },
    illustrazioni: { luce: 0.45, lucido: 0.70, alone: 0.45, ombra: [0.98, 0.97, 1.02], chiaro: [1.04, 1.01, 0.95] },
    zona:          { lucido: 0.80, alone: 0.60, ombra: [0.92, 0.98, 1.08], chiaro: [1.02, 1.01, 0.98] },
    lucidus:       { lucido: 0.45, alone: 0.75, ombra: [0.92, 1.02, 0.98], chiaro: [1.03, 1.02, 0.97] },
    cosmo:         { luce: 1.0, lucido: 0.60, alone: 0.55, ombra: [0.98, 0.94, 1.08], chiaro: [1.05, 1.00, 0.95] },
    soffitta:      { lucido: 0.00, alone: 0.70, ombra: [1.02, 0.96, 0.96], chiaro: [1.06, 1.00, 0.92] },
    altro:         { lucido: 0.00, alone: 0.60, ombra: [1, 1, 1], chiaro: [1, 1, 1] }
  };
  B.pasta = function (room) {
    if (!room) return PASTA.altro;
    if (M.SOT && M.SOT.on && M.SOT.on()) return PASTA.altro;   /* sotto terra è un'altra faccenda */
    return PASTA[room.id === "codec" ? "interattivo" : room.id] || PASTA.altro;
  };

  /* ---- i pezzi di fondale -------------------------------------- */
  var PEZZO = 640, tele = {}, fila = [], TANTI = 9;
  /* pitt.vetro: i pezzi restano trasparenti dove non si dipinge */
  function fondo(ctx, room, cam, nome, pittore) {
    var k = 1; try { k = ctx.getTransform().a; } catch (e) { }
    var s = Math.max(0.4, Math.min(1.35, Math.ceil(k * 8) / 8));
    var i0 = Math.floor((cam.x - 4) / PEZZO), i1 = Math.floor((cam.x + cam.w + 4) / PEZZO), i;
    for (i = i0; i <= i1; i++) {
      var kk = nome + ":" + i + ":" + s, c = tele[kk];
      if (!c) {
        c = document.createElement("canvas");
        c.width = Math.round((PEZZO + 2) * s); c.height = Math.round(H * s);
        var g = c.getContext("2d", { alpha: !!pittore.vetro });
        g.scale(s, s); g.translate(-i * PEZZO, 0);
        pittore(g, room, i * PEZZO - 4, (i + 1) * PEZZO + 6);
        tele[kk] = c; fila.push(kk);
        if (fila.length > TANTI) { var v = fila.shift(); tele[v].width = 0; delete tele[v]; }
      } else if (fila[fila.length - 1] !== kk) { fila.splice(fila.indexOf(kk), 1); fila.push(kk); }
      ctx.drawImage(c, i * PEZZO, 0, c.width / s, c.height / s);
    }
  }
  /* un quadro solo, grande, dipinto una volta: cieli lontani e insegne */
  function tela(ctx, nome, w, h, pittore) {
    var k = 1; try { k = ctx.getTransform().a; } catch (e) { }
    var s = Math.max(0.4, Math.min(1.2, Math.ceil(k * 8) / 8)), kk = "tela:" + nome + ":" + s + ":" + w, c = tele[kk];
    if (!c) {
      c = tele[kk] = document.createElement("canvas"); c.width = Math.round(w * s); c.height = Math.round(h * s);
      var g = c.getContext("2d"); g.scale(s, s); pittore(g, w, h);
    }
    return c;
  }
  /* quando si cambia stanza, i quadri grandi dell'altra si buttano */
  B.butta = function (pre) { for (var k in tele) if (k.indexOf("tela:" + pre) === 0) { tele[k].width = 0; delete tele[k]; } };
  /* un alone di luce: il disegno sfumato si fa una volta per colore e poi
     si incolla grande quanto serve (sfumarlo ogni volta costa molto) */
  var aloni = {};
  function luce(ctx, x, y, r, c, a) {
    var s = aloni[c];
    if (!s) {
      s = aloni[c] = document.createElement("canvas"); s.width = s.height = 128;
      var g = s.getContext("2d"), gr = g.createRadialGradient(64, 64, 1, 64, 64, 64);
      gr.addColorStop(0, M.SCENE.rgba(c, 1)); gr.addColorStop(0.45, M.SCENE.rgba(c, 0.32)); gr.addColorStop(1, M.SCENE.rgba(c, 0));
      g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
    }
    ctx.save(); ctx.globalCompositeOperation = "lighter"; ctx.globalAlpha = Math.max(0, Math.min(1, a)); ctx.drawImage(s, x - r, y - r, r * 2, r * 2); ctx.restore();
  }
  B.luce = luce;
  B.fondo = fondo; B.tela = tela;
  B.attrezzi = { hash: hash, rr: rr, tocca: tocca, chiazze: chiazze };
  B.svuota = function () { for (var k in tele) tele[k].width = 0; tele = {}; fila = []; };

  /* una cosa che sta a x, larga w: si dipinge solo se tocca il pezzo */
  function tocca(x, w, a, b) { return x < b && x + w > a; }

  function chiazze(g, a, b, y0, y1, passo, seme, col, amax) {
    for (var i = Math.floor(a / passo) - 2; i <= Math.ceil(b / passo) + 2; i++) for (var j = 0; j < Math.ceil((y1 - y0) / passo); j++) {
      var q = i * 7.13 + j * 131.7 + seme; if (hash(q) < 0.35) continue;
      var x = (i + hash(q + 1)) * passo, y = y0 + (j + hash(q + 2)) * passo, r = passo * rr(q + 3, 0.4, 1.3);
      var gr = g.createRadialGradient(x, y, r * 0.1, x, y, r);
      gr.addColorStop(0, "rgba(" + col + "," + (hash(q + 4) * amax).toFixed(3) + ")"); gr.addColorStop(1, "rgba(" + col + ",0)");
      g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }
  function crepa(g, x, y, n, seme, col) {
    g.strokeStyle = col; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y);
    for (var i = 0; i < n; i++) { x += rr(seme + i, -16, 22); y += rr(seme + i + 40, 8, 26); g.lineTo(x, y); if (hash(seme + i * 3) > 0.7) { g.lineTo(x + rr(seme + i, -30, 30), y + 14); g.moveTo(x, y); } }
    g.stroke();
  }

  /* ============================================================
     L'UFFICIO («chi sono»)
     ============================================================ */
  /* le finestre: dietro alle lamelle c'è la città, di notte */
  var FINESTRE = [[268, 172, 270, 330], [1800, 150, 560, 340], [2640, 176, 270, 320]];

  function citta(g, x, y, w, h, seme) {
    var sk = g.createLinearGradient(0, y, 0, y + h);
    sk.addColorStop(0, "#07060d"); sk.addColorStop(0.55, "#250b16"); sk.addColorStop(1, "#6a1c18");
    g.fillStyle = sk; g.fillRect(x, y, w, h);
    /* l'occhio del cielo, lontano */
    var ox = x + w * 0.68, oy = y + h * 0.26, og = g.createRadialGradient(ox, oy, 2, ox, oy, 80);
    og.addColorStop(0, "rgba(255,120,90,0.6)"); og.addColorStop(1, "rgba(255,60,40,0)");
    g.fillStyle = og; g.fillRect(ox - 80, oy - 80, 160, 160);
    g.fillStyle = "#f4dccb"; g.beginPath(); g.ellipse(ox, oy, 24, 10, 0, 0, 6.3); g.fill();
    g.fillStyle = "#c4211c"; g.beginPath(); g.arc(ox, oy, 8, 0, 6.3); g.fill();
    g.fillStyle = "#0a0203"; g.beginPath(); g.arc(ox, oy, 3.4, 0, 6.3); g.fill();
    /* tre file di palazzi, le finestre accese di rosso e d'oro */
    for (var f = 0; f < 3; f++) for (var bx = x - 20, i = 0; bx < x + w; i++) {
      var q = seme + f * 100 + i, bw = rr(q, 26, 64), bh = h * rr(q + 7, 0.22, 0.62) * (1 - f * 0.16);
      g.fillStyle = ["#2a0f18", "#190a11", "#0b0509"][f]; g.fillRect(bx, y + h - bh, bw, bh);
      for (var wy = y + h - bh + 7; wy < y + h - 5; wy += 9) for (var wx = bx + 5; wx < bx + bw - 6; wx += 8) {
        var qq = hash(q * 3.3 + wx * 0.71 + wy * 1.9); if (qq < 0.62) continue;
        g.fillStyle = qq > 0.95 ? "rgba(255,70,50,0.95)" : (qq > 0.82 ? "rgba(255,196,120,0.75)" : "rgba(214,96,60,0.4)"); g.fillRect(wx, wy, 3.4, 4.6);
      }
      bx += bw + rr(q + 9, -4, 8);
    }
  }

  function finestra(g, F, seme) {
    var x = F[0], y = F[1], w = F[2], h = F[3], i;
    g.save(); g.shadowColor = "rgba(0,0,0,0.6)"; g.shadowBlur = 22; g.fillStyle = "#121512"; g.fillRect(x - 16, y - 16, w + 32, h + 34); g.restore();
    citta(g, x, y, w, h, seme);
    /* le lamelle: in alto chiuse, in basso aperte, due storte */
    var n = Math.round(h / 13), p = h / n;
    for (i = 0; i < n; i++) {
      var ap = Math.min(1, Math.max(0.12, (i / n) * 1.25 - 0.12)), ls = p * (1 - ap * 0.62), storta = hash(seme + i * 5.1) > 0.9 ? rr(seme + i, -9, 9) : 0;
      var lg = g.createLinearGradient(0, y + i * p, 0, y + i * p + ls);
      lg.addColorStop(0, "#4d5447"); lg.addColorStop(0.35, "#282d26"); lg.addColorStop(1, "#0d100d");
      g.fillStyle = lg; g.beginPath(); g.moveTo(x, y + i * p); g.lineTo(x + w, y + i * p + storta); g.lineTo(x + w, y + i * p + ls + storta); g.lineTo(x, y + i * p + ls); g.closePath(); g.fill();
    }
    g.strokeStyle = "rgba(20,22,18,0.9)"; g.lineWidth = 1.4;
    for (i = 1; i < 4; i++) { g.beginPath(); g.moveTo(x + w * i / 4, y); g.lineTo(x + w * i / 4, y + h); g.stroke(); }
    /* il telaio, col filo di luce; il davanzale con la polvere */
    g.strokeStyle = "#2b302a"; g.lineWidth = 12; g.strokeRect(x - 8, y - 8, w + 16, h + 16);
    g.strokeStyle = "rgba(210,220,196,0.22)"; g.lineWidth = 1.6; g.strokeRect(x - 13, y - 13, w + 26, h + 26);
    g.fillStyle = "#363c33"; g.fillRect(x - 26, y + h + 10, w + 52, 16); g.fillStyle = "rgba(226,232,210,0.26)"; g.fillRect(x - 26, y + h + 10, w + 52, 2.4);
    g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(x - 20, y + h + 26, w + 40, 10);
    /* il rosso di fuori che entra e si stende a strisce sul muro */
    g.save(); g.globalCompositeOperation = "lighter";
    for (i = 0; i < 9; i++) {
      var yy = y + h + 48 + i * 21, sp = i * 9;
      g.fillStyle = "rgba(196,60,40," + (0.085 - i * 0.008) + ")";
      g.beginPath(); g.moveTo(x + 24 + sp, yy); g.lineTo(x + w + 24 + sp, yy); g.lineTo(x + w + 32 + sp, yy + 9); g.lineTo(x + 32 + sp, yy + 9); g.closePath(); g.fill();
    }
    g.restore();
  }

  /* i quadri: una margherita, un occhio, l'albero genealogico della ditta */
  function quadro(g, x, y, w, h, che, st) {
    g.save(); g.translate(x + w / 2, y); g.rotate(st || 0); g.translate(-w / 2, 0);
    g.shadowColor = "rgba(0,0,0,0.7)"; g.shadowBlur = 14; g.shadowOffsetY = 6; g.fillStyle = "#1a130c"; g.fillRect(-9, -9, w + 18, h + 18); g.shadowColor = "transparent";
    g.strokeStyle = "rgba(226,190,130,0.34)"; g.lineWidth = 1.6; g.strokeRect(-7, -7, w + 14, h + 14);
    var i, a, cx = w / 2, cy = h / 2;
    if (che === "occhio") {
      g.fillStyle = "#7c1713"; g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(240,214,180,0.7)"; g.lineWidth = 2;
      for (i = 0; i < 28; i++) { a = i / 28 * 6.283; g.beginPath(); g.moveTo(cx + Math.cos(a) * w * 0.33, cy + Math.sin(a) * w * 0.33); g.lineTo(cx + Math.cos(a) * w * 0.46, cy + Math.sin(a) * w * 0.46); g.stroke(); }
      g.fillStyle = "#efe2cc"; g.beginPath(); g.moveTo(cx - w * 0.3, cy); g.quadraticCurveTo(cx, cy - h * 0.22, cx + w * 0.3, cy); g.quadraticCurveTo(cx, cy + h * 0.22, cx - w * 0.3, cy); g.fill();
      g.fillStyle = "#8e1a14"; g.beginPath(); g.arc(cx, cy, w * 0.1, 0, 6.3); g.fill(); g.fillStyle = "#0a0405"; g.beginPath(); g.arc(cx, cy, w * 0.045, 0, 6.3); g.fill();
    } else if (che === "margherita") {
      g.fillStyle = "#8d8468"; g.fillRect(0, 0, w, h);
      g.fillStyle = "#17120e"; g.beginPath(); g.moveTo(cx - w * 0.36, h); g.quadraticCurveTo(cx - w * 0.3, h * 0.66, cx - w * 0.08, h * 0.62); g.lineTo(cx + w * 0.08, h * 0.62); g.quadraticCurveTo(cx + w * 0.3, h * 0.66, cx + w * 0.36, h); g.fill();
      g.fillRect(cx - w * 0.045, h * 0.48, w * 0.09, h * 0.18);
      for (i = 0; i < 13; i++) { g.save(); g.translate(cx, h * 0.36); g.rotate(i / 13 * 6.283); g.fillStyle = i % 2 ? "#f3efe4" : "#ddd6c4"; g.beginPath(); g.ellipse(0, -w * 0.21, w * 0.055, w * 0.14, 0, 0, 6.3); g.fill(); g.restore(); }
      g.fillStyle = "#d9971c"; g.beginPath(); g.arc(cx, h * 0.36, w * 0.095, 0, 6.3); g.fill();
    } else {
      g.fillStyle = "#a59c80"; g.fillRect(0, 0, w, h); g.strokeStyle = "#4a3f30"; g.lineWidth = 1.6; g.fillStyle = "#3a3128";
      var riga = [[1, 0.16], [3, 0.46], [5, 0.78]];
      riga.forEach(function (r, ri) { for (i = 0; i < r[0]; i++) { var bx = w * (i + 0.5) / r[0], by = h * r[1]; g.fillRect(bx - 9, by - 11, 18, 22); g.fillStyle = "#cfc7ae"; g.beginPath(); g.arc(bx, by - 3, 4, 0, 6.3); g.fill(); g.fillStyle = "#3a3128"; if (ri) { g.beginPath(); g.moveTo(bx, by - 11); g.lineTo(bx, by - h * 0.12); g.stroke(); } if (hash(ri * 9 + i) > 0.55) { g.strokeStyle = "#c4211c"; g.beginPath(); g.moveTo(bx - 11, by - 13); g.lineTo(bx + 11, by + 13); g.moveTo(bx + 11, by - 13); g.lineTo(bx - 11, by + 13); g.stroke(); g.strokeStyle = "#4a3f30"; } }
        if (ri) { g.beginPath(); g.moveTo(w * 0.5 / r[0], h * (r[1] - 0.12)); g.lineTo(w * (r[0] - 0.5) / r[0], h * (r[1] - 0.12)); g.stroke(); } });
    }
    var vt = g.createLinearGradient(0, 0, w, h); vt.addColorStop(0, "rgba(255,255,255,0.16)"); vt.addColorStop(0.35, "rgba(255,255,255,0)"); vt.addColorStop(1, "rgba(0,0,0,0.42)");
    g.fillStyle = vt; g.fillRect(0, 0, w, h);
    g.restore();
  }

  /* gli schedari di ferro, un cassetto aperto con le carte fuori */
  function schedario(g, x, f, w, h, seme) {
    var gr = g.createLinearGradient(x, 0, x + w, 0); gr.addColorStop(0, "#5a6459"); gr.addColorStop(0.12, "#434c43"); gr.addColorStop(1, "#1f2520");
    g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x + 8, f - h + 8, w + 8, h - 8);
    g.fillStyle = gr; g.fillRect(x, f - h, w, h); g.fillStyle = "rgba(226,236,214,0.24)"; g.fillRect(x, f - h, w, 2.4);
    for (var i = 0; i < 4; i++) {
      var y = f - h + 8 + i * (h - 12) / 4, hh = (h - 12) / 4 - 7, ap = hash(seme + i) > 0.72 ? 12 : 0;
      if (ap) { g.fillStyle = "#080a08"; g.fillRect(x + 7, y, w - 14, hh); g.fillStyle = "#cfc8b2"; for (var c = 0; c < 6; c++) g.fillRect(x + 14 + c * (w - 32) / 6, y + 4 + hash(seme + c) * 6, 9, 16); }
      g.fillStyle = ap ? "#566055" : "#3c453c"; g.fillRect(x + 7 - ap * 0.4, y + ap, w - 14 + ap * 0.8, hh - ap * 0.3);
      g.strokeStyle = "rgba(0,0,0,0.55)"; g.lineWidth = 1.6; g.strokeRect(x + 7 - ap * 0.4, y + ap, w - 14 + ap * 0.8, hh - ap * 0.3);
      g.fillStyle = "rgba(230,236,216,0.2)"; g.fillRect(x + 8, y + ap + 1, w - 16, 1.6);
      g.fillStyle = "#c9c2a8"; g.fillRect(x + w / 2 - 14, y + ap + 8, 28, 10); g.fillStyle = "#12150f"; g.fillRect(x + w / 2 - 16, y + ap + 24, 32, 5); g.fillStyle = "rgba(255,255,255,0.3)"; g.fillRect(x + w / 2 - 16, y + ap + 24, 32, 1.4);
    }
  }
  function pianta(g, x, f, seme) {
    g.fillStyle = "#3a2116"; g.beginPath(); g.moveTo(x - 26, f - 56); g.lineTo(x + 26, f - 56); g.lineTo(x + 18, f); g.lineTo(x - 18, f); g.fill();
    g.fillStyle = "rgba(255,200,150,0.18)"; g.fillRect(x - 27, f - 60, 54, 5);
    g.lineCap = "round";
    for (var i = 0; i < 11; i++) { var a = -1.57 + rr(seme + i, -1.05, 1.05), l = rr(seme + i + 20, 60, 150); g.strokeStyle = i % 3 ? "#3a3a20" : "#5a4a24"; g.lineWidth = 2.4; g.beginPath(); g.moveTo(x, f - 58); var ex = x + Math.cos(a) * l, ey = f - 58 + Math.sin(a) * l * 0.9; g.quadraticCurveTo(x + Math.cos(a) * l * 0.5, f - 58 + Math.sin(a) * l, ex, ey); g.stroke(); g.fillStyle = i % 2 ? "#4c4a22" : "#6b5526"; g.beginPath(); g.ellipse(ex, ey + 5, 6, 15, a + 1.2, 0, 6.3); g.fill(); }
  }

  function ufficio(g, room, a, b) {
    var f = room.floorY, x, i, gr;
    /* il muro: intonaco verde che ha preso il fumo, più scuro in alto */
    gr = g.createLinearGradient(0, 60, 0, f); gr.addColorStop(0, "#1f2620"); gr.addColorStop(0.32, "#4a5546"); gr.addColorStop(0.7, "#566150"); gr.addColorStop(1, "#2d352c");
    g.fillStyle = gr; g.fillRect(a, 0, b - a, f);
    chiazze(g, a, b, 60, f - 200, 90, 3, "16,20,15", 0.34); chiazze(g, a, b, 60, f - 200, 60, 71, "190,196,160", 0.10); chiazze(g, a, b, 60, 420, 150, 29, "62,40,18", 0.26);
    /* colature dal soffitto */
    for (i = Math.floor(a / 74) - 1; i <= b / 74 + 1; i++) { if (hash(i * 5.7) < 0.55) continue; x = i * 74 + rr(i, 0, 50); var dl = rr(i + 9, 60, 330), dg = g.createLinearGradient(0, 70, 0, 70 + dl); dg.addColorStop(0, "rgba(24,18,8,0.5)"); dg.addColorStop(1, "rgba(24,18,8,0)"); g.fillStyle = dg; g.fillRect(x, 70, rr(i + 3, 3, 15), dl); }
    for (i = Math.floor(a / 520) - 1; i <= b / 520 + 1; i++) crepa(g, i * 520 + rr(i, 60, 400), rr(i + 4, 90, 260), 9, i * 13, "rgba(10,12,8,0.55)");
    /* l'intonaco caduto: sotto ci sono i mattoni */
    for (i = Math.floor(a / 900) - 1; i <= b / 900 + 1; i++) {
      var bx = i * 900 + 640 + rr(i, -60, 60), by = 560 + rr(i + 8, 0, 40); if (!tocca(bx - 90, 180, a, b)) continue;
      g.save(); g.beginPath(); for (var j = 0; j < 12; j++) { var an = j / 12 * 6.283, rx = rr(i * 20 + j, 52, 88), ry = rr(i * 31 + j, 34, 62); g[j ? "lineTo" : "moveTo"](bx + Math.cos(an) * rx, by + Math.sin(an) * ry); } g.closePath();
      g.fillStyle = "#2a1712"; g.fill(); g.save(); g.clip();
      for (var r = 0; r < 8; r++) for (var c = -4; c < 5; c++) { g.fillStyle = ["#5c2c20", "#4a231a", "#6a3626"][Math.floor(hash(r * 7 + c + i) * 3)]; g.fillRect(bx + c * 38 + (r % 2) * 19, by - 64 + r * 17, 35, 14); }
      g.restore(); g.strokeStyle = "rgba(196,200,170,0.4)"; g.lineWidth = 2; g.stroke(); g.restore();
    }
    /* il soffitto a pannelli, uno manca e scendono i fili */
    g.fillStyle = "#0f1310"; g.fillRect(a, 0, b - a, 62);
    for (x = Math.floor(a / 130) * 130; x < b; x += 130) { var man = hash(x * 0.013) > 0.86; g.fillStyle = man ? "#030403" : ["#2a302a", "#252b25", "#2f352d"][Math.abs(Math.round(x / 130)) % 3]; g.fillRect(x + 2, 0, 126, 54); if (!man) chiazze(g, x, x + 126, 0, 54, 60, x, "50,34,14", 0.3); else { g.strokeStyle = "#0a0b0a"; g.lineWidth = 3; for (i = 0; i < 4; i++) { g.beginPath(); g.moveTo(x + 24 + i * 24, 20); g.bezierCurveTo(x + 24 + i * 24, 90, x + 40 + i * 14, 110, x + 30 + i * 28, rr(x + i, 100, 190)); g.stroke(); } } }
    g.fillStyle = "rgba(190,200,180,0.2)"; g.fillRect(a, 54, b - a, 2); g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(a, 56, b - a, 14);
    gr = g.createLinearGradient(0, 62, 0, 190); gr.addColorStop(0, "rgba(4,6,4,0.75)"); gr.addColorStop(1, "rgba(4,6,4,0)"); g.fillStyle = gr; g.fillRect(a, 62, b - a, 130);

    for (i = 0; i < FINESTRE.length; i++) if (tocca(FINESTRE[i][0] - 60, FINESTRE[i][2] + 260, a, b)) finestra(g, FINESTRE[i], 11 + i * 37);

    /* la boiserie: doghe verde bottiglia, il corrimano, lo zoccolo */
    var bo = f - 196;
    gr = g.createLinearGradient(0, bo, 0, f); gr.addColorStop(0, "#28372e"); gr.addColorStop(0.6, "#1b271f"); gr.addColorStop(1, "#0b100c"); g.fillStyle = gr; g.fillRect(a, bo, b - a, f - bo);
    for (x = Math.floor(a / 46) * 46; x < b; x += 46) { g.fillStyle = "rgba(0,0,0,0.42)"; g.fillRect(x, bo + 10, 3, f - bo - 34); g.fillStyle = "rgba(196,220,190,0.09)"; g.fillRect(x + 3, bo + 10, 1.8, f - bo - 34); if (hash(x) > 0.8) { g.fillStyle = "rgba(0,0,0,0.22)"; g.fillRect(x + 4, bo + 10, 40, f - bo - 34); } }
    chiazze(g, a, b, bo, f, 70, 57, "4,6,4", 0.5);
    g.fillStyle = "#3c5044"; g.fillRect(a, bo - 6, b - a, 16); g.fillStyle = "rgba(222,240,214,0.30)"; g.fillRect(a, bo - 6, b - a, 2.4); g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(a, bo + 10, b - a, 5);
    g.fillStyle = "#0b0f0c"; g.fillRect(a, f - 24, b - a, 24); g.fillStyle = "rgba(200,220,196,0.18)"; g.fillRect(a, f - 24, b - a, 2);

    /* quello che è rimasto: quadri, schedari, la pianta, il cestino */
    [[1650, 200, 104, 136, "margherita", -0.03], [1660, 384, 84, 84, "occhio", 0.05], [2640, 566, 120, 88, "albero", 0.03], [470, 548, 78, 100, "occhio", -0.02]].forEach(function (q) { if (tocca(q[0] - 30, q[2] + 60, a, b)) quadro(g, q[0], q[1], q[2], q[3], q[4], q[5]); });
    if (tocca(420, 180, a, b)) { schedario(g, 452, f, 96, 230, 5); }
    if (tocca(2560, 260, a, b)) pianta(g, 2596, f, 31);
    if (tocca(200, 240, a, b)) pianta(g, 300, f, 77);

    /* il pavimento: linoleum a scacchi, lucido, in prospettiva finta */
    var righe = [[0, 14], [14, 20], [34, 28], [62, 42]];
    g.fillStyle = "#0c0e0c"; g.fillRect(a, f, b - a, H - f + 4);
    righe.forEach(function (r, ri) {
      var tw = 74 + ri * 16;
      for (var n = Math.floor(a / tw) - 1; n * tw < b; n++) {
        var ch = (n + ri) & 1, q = n * 3.1 + ri * 17; g.fillStyle = ch ? ["#3b4139", "#444a40", "#343a33"][Math.floor(hash(q) * 3)] : ["#141814", "#191d18", "#101310"][Math.floor(hash(q) * 3)];
        g.fillRect(n * tw, f + r[0], tw - 1.4, r[1] - 1.2);
        if (hash(q + 5) > 0.93) { g.fillStyle = "#070807"; g.beginPath(); g.moveTo(n * tw, f + r[0]); g.lineTo(n * tw + tw * 0.6, f + r[0]); g.lineTo(n * tw + tw * 0.2, f + r[0] + r[1]); g.fill(); }
      }
    });
    g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(a, f, b - a, 4);
    /* le carte per terra */
    for (i = Math.floor(a / 120) - 1; i <= b / 120 + 1; i++) { if (hash(i * 9.1) < 0.5) continue; g.save(); g.translate(i * 120 + rr(i, 0, 110), f + rr(i + 2, 16, 84)); g.rotate(rr(i + 6, -0.5, 0.5)); g.scale(1, 0.4); g.fillStyle = "rgba(206,200,180," + rr(i + 1, 0.35, 0.75).toFixed(2) + ")"; g.fillRect(-20, -14, 40, 28); g.fillStyle = "rgba(40,36,30,0.5)"; for (j = 0; j < 5; j++) g.fillRect(-15, -10 + j * 5, 30 - hash(i + j) * 12, 1.6); g.restore(); }
  }

  var LAMPADE = [470, 1240, 2080, 2780];
  B.ufficio = function (ctx, room, t, cam) {
    fondo(ctx, room, cam, "bio", ufficio);
    var S = M.SCENE, f = room.floorY, i;
    /* i neon: quattro plafoniere, la terza sta morendo */
    for (i = 0; i < LAMPADE.length; i++) {
      var x = LAMPADE[i]; if (x > cam.x + cam.w + 320 || x < cam.x - 320) continue;
      var on = i === 2 ? (hash(Math.floor(t * 14)) > 0.24 ? 1 : 0.12) * (hash(Math.floor(t * 0.7)) > 0.2 ? 1 : 0.3) : 0.95 + 0.05 * Math.sin(t * 30 + i);
      ctx.strokeStyle = "rgba(6,8,6,0.95)"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x - 60, 40); ctx.lineTo(x - 60, 84); ctx.moveTo(x + 60, 40); ctx.lineTo(x + 60, 84); ctx.stroke();
      ctx.fillStyle = "#1b211c"; ctx.beginPath(); ctx.moveTo(x - 92, 98); ctx.lineTo(x - 78, 82); ctx.lineTo(x + 78, 82); ctx.lineTo(x + 92, 98); ctx.closePath(); ctx.fill();
      ctx.fillStyle = on > 0.6 ? "#f4ffe8" : "#59624f"; ctx.fillRect(x - 82, 97, 164, 7);
      S.cone(ctx, x, 100, 620, f - 60, "#d9e8c4", 0.075 * on, on);
    }
    /* le luci vere, per lo shader: una per plafoniera */
    room.lights = LAMPADE.map(function (x, i) { return { x: x, y: 210, r: 500, c: i === 2 ? "#c9e0d0" : "#e6ecc8", i: 0.20, flicker: i === 2 }; });
  };

  /* le scrivanie vuote: ferro e formica, il cassetto fuori, la sedia
     girata, il telefono staccato */
  B.scrivania = function (ctx, p) {
    var x = p.x, y = p.y, w = p.w, h = p.h, f = y + h, g = ctx.createLinearGradient(0, y, 0, y + 14), i, s = p.seed || 1;
    ctx.fillStyle = "rgba(0,0,0,0.45)"; ctx.beginPath(); ctx.ellipse(x + w / 2, f + 6, w * 0.52, 12, 0, 0, 6.3); ctx.fill();
    ctx.fillStyle = "#0b0e0c"; ctx.fillRect(x + 128, y + 16, w - 256, h - 40);
    for (i = 0; i < 2; i++) {
      var cx = i ? x + w - 128 : x + 12, cg = ctx.createLinearGradient(cx, 0, cx + 116, 0); cg.addColorStop(0, "#4b554b"); cg.addColorStop(1, "#232a24"); ctx.fillStyle = cg; ctx.fillRect(cx, y + 14, 116, h - 14);
      for (var j = 0; j < 3; j++) { var cy = y + 20 + j * 32, fuori = hash(s * 3 + i * 5 + j) > 0.7 ? 10 : 0; ctx.fillStyle = fuori ? "#59645a" : "#39423a"; ctx.fillRect(cx + 6 - fuori / 2, cy + fuori / 2, 104 + fuori, 27); ctx.fillStyle = "rgba(226,238,216,0.22)"; ctx.fillRect(cx + 6 - fuori / 2, cy + fuori / 2, 104 + fuori, 1.6); ctx.fillStyle = "#0d100d"; ctx.fillRect(cx + 44, cy + 11 + fuori / 2, 28, 5); }
    }
    g.addColorStop(0, "#94866a"); g.addColorStop(0.3, "#6a5d44"); g.addColorStop(1, "#2c251a"); ctx.fillStyle = g; ctx.fillRect(x, y, w, 14); ctx.fillStyle = "rgba(255,240,206,0.34)"; ctx.fillRect(x, y, w, 1.8);
    /* le carte e il telefono con la cornetta giù */
    ctx.fillStyle = "#b9b196"; ctx.fillRect(x + w - 128, y - 7, 66, 7); ctx.fillStyle = "#958d74"; ctx.fillRect(x + w - 122, y - 12, 58, 5);
    var tx = x + 46 + hash(s) * 20; ctx.fillStyle = "#6e1814"; ctx.beginPath(); ctx.moveTo(tx, y); ctx.lineTo(tx + 8, y - 20); ctx.lineTo(tx + 42, y - 20); ctx.lineTo(tx + 50, y); ctx.fill(); ctx.fillStyle = "#e6d9bc"; ctx.beginPath(); ctx.arc(tx + 25, y - 9, 6.4, 0, 6.3); ctx.fill(); ctx.fillStyle = "#6e1814"; ctx.beginPath(); ctx.arc(tx + 25, y - 9, 2.6, 0, 6.3); ctx.fill();
    ctx.strokeStyle = "#3c0e0c"; ctx.lineWidth = 2.4; ctx.beginPath(); ctx.moveTo(tx, y - 3); for (i = 0; i < 9; i++) ctx.lineTo(tx - 14 + (i % 2 ? 5 : -5), y + 6 + i * 8); ctx.stroke(); ctx.fillStyle = "#6e1814"; ctx.save(); ctx.translate(tx - 14, y + 84); ctx.rotate(0.3); ctx.fillRect(-5, -6, 10, 34); ctx.fillRect(-9, -9, 18, 10); ctx.fillRect(-9, 22, 18, 10); ctx.restore();
    /* la sedia, di spalle */
    var sx = x + w * 0.5 + (hash(s + 2) - 0.5) * 60; ctx.strokeStyle = "#0d0f0d"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(sx, f - 44); ctx.lineTo(sx, f - 10); ctx.moveTo(sx - 28, f - 2); ctx.lineTo(sx, f - 12); ctx.lineTo(sx + 28, f - 2); ctx.stroke();
    ctx.fillStyle = "#2a322c"; ctx.fillRect(sx - 34, f - 56, 68, 13); ctx.fillStyle = "#36413a"; if (ctx.roundRect) { ctx.beginPath(); ctx.roundRect(sx - 32, f - 128, 64, 58, 9); ctx.fill(); } else ctx.fillRect(sx - 32, f - 128, 64, 58); ctx.fillStyle = "rgba(220,238,214,0.16)"; ctx.fillRect(sx - 28, f - 127, 56, 2);
  };

  /* lo scaffale dell'archivio: raccoglitori, scatole, barattoli */
  B.scaffale = function (ctx, p) {
    var k = "sc" + p.x, c = tele[k], P = 14;
    if (!c) {
      c = tele[k] = document.createElement("canvas"); c.width = (p.w + P * 2) * 1.6; c.height = (p.h + P * 2) * 1.6;
      var g = c.getContext("2d"), i, j; g.scale(1.6, 1.6); g.translate(P, P);
      g.fillStyle = "#0b0d0b"; g.fillRect(0, 0, p.w, p.h);
      var n = 4, ph = p.h / n;
      for (i = 0; i < n; i++) {
        var y = i * ph + 10, base = (i + 1) * ph - 6, x = 14;
        g.fillStyle = "rgba(60,74,62,0.25)"; g.fillRect(6, y, p.w - 12, base - y);
        if (p.vuoti && p.vuoti[i]) { x = p.vuoti[i][0] > 60 ? 14 : p.vuoti[i][1]; }
        while (x < p.w - 26) {
          if (p.vuoti && p.vuoti[i] && x + 24 > p.vuoti[i][0] && x < p.vuoti[i][1]) { x = p.vuoti[i][1] + 4; continue; }
          var q = p.x + i * 57 + x, w, h;
          if (hash(q) > 0.86) { w = rr(q + 1, 46, 70); h = rr(q + 2, 40, ph - 34); if (x + w > p.w - 12) break; g.fillStyle = "#6b5637"; g.fillRect(x, base - h, w, h); g.fillStyle = "rgba(255,226,170,0.2)"; g.fillRect(x, base - h, w, 3); g.fillStyle = "#c9bd9c"; g.fillRect(x + w / 2 - 12, base - h / 2 - 6, 24, 12); g.fillStyle = "rgba(0,0,0,0.3)"; g.fillRect(x + w - 6, base - h, 6, h); }
          else { w = rr(q + 1, 12, 22); h = rr(q + 2, ph * 0.52, ph * 0.76); g.fillStyle = ["#5c1a16", "#22382c", "#2b2f33", "#6a5a34", "#1d2a33", "#7a2a1e"][Math.floor(hash(q + 3) * 6)]; g.save(); if (hash(q + 4) > 0.86) { g.translate(x, base); g.rotate(-0.14); g.translate(-x, -base); } g.fillRect(x, base - h, w, h); g.fillStyle = "rgba(255,255,255,0.14)"; g.fillRect(x, base - h, 2, h); g.fillStyle = "rgba(0,0,0,0.34)"; g.fillRect(x + w - 3, base - h, 3, h); g.fillStyle = "rgba(220,212,188,0.75)"; g.fillRect(x + 3, base - h + 10, w - 6, 18); g.restore(); }
          x += w + 1.5; if (hash(q + 7) > 0.93) x += rr(q, 10, 46);
        }
        g.fillStyle = "#4a524a"; g.fillRect(0, base, p.w, 8); g.fillStyle = "rgba(226,236,214,0.26)"; g.fillRect(0, base, p.w, 1.8); g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(4, base + 8, p.w - 8, 8);
      }
      var gm = g.createLinearGradient(0, 0, 12, 0); gm.addColorStop(0, "#6a7468"); gm.addColorStop(1, "#2c332c");
      g.fillStyle = gm; g.fillRect(0, 0, 9, p.h); g.save(); g.translate(p.w - 9, 0); g.fillRect(0, 0, 9, p.h); g.restore(); g.fillStyle = "#4a524a"; g.fillRect(0, 0, p.w, 8);
      for (j = 0; j < p.h; j += 22) { g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(3, j + 6, 3, 8); g.fillRect(p.w - 6, j + 6, 3, 8); }
    }
    ctx.drawImage(c, p.x - P, p.y - P, p.w + P * 2, p.h + P * 2);
  };

  /* ============================================================
     LA SALA DEL CODICE
     Una sala macchine: rack fino in fondo, piste di rame che salgono
     al soffitto, il pavimento a griglia con la luce sotto.
     ============================================================ */
  var PISTE = null;
  function piste(room) {
    if (PISTE && PISTE.max === room.maxX) return PISTE;
    PISTE = []; PISTE.max = room.maxX;
    for (var i = 0; i < Math.ceil(room.maxX / 95); i++) {
      var x = i * 95 + rr(i, 0, 60), y = rr(i + 3, 330, 380), P = [[x, y]], n = 0;
      while (y > 84 && n++ < 7) { var d = rr(i * 9 + n, 26, 84); y -= d; P.push([x, y]); if (hash(i * 5 + n) > 0.4) { var o = rr(i * 7 + n, -70, 70), s = Math.abs(o); x += o; y -= s; P.push([x, y]); } }
      PISTE.push(P);
    }
    return PISTE;
  }
  function codiceMuro(g, room, a, b) {
    var f = room.floorY, x, i, j, gr = g.createLinearGradient(0, 0, 0, f);
    gr.addColorStop(0, "#050406"); gr.addColorStop(0.45, "#161016"); gr.addColorStop(1, "#0b080b"); g.fillStyle = gr; g.fillRect(a, 0, b - a, f);
    /* pannelli di lamiera sopra */
    for (x = Math.floor(a / 220) * 220; x < b; x += 220) {
      gr = g.createLinearGradient(x, 70, x + 220, 330); gr.addColorStop(0, "#241a20"); gr.addColorStop(0.5, "#17111a"); gr.addColorStop(1, "#0d0a0e");
      g.fillStyle = gr; g.fillRect(x + 3, 72, 214, 256); g.strokeStyle = "rgba(240,190,190,0.09)"; g.lineWidth = 1.6; g.strokeRect(x + 4.5, 73.5, 211, 253);
      g.fillStyle = "rgba(0,0,0,0.6)"; [[14, 84], [206, 84], [14, 316], [206, 316]].forEach(function (v) { g.beginPath(); g.arc(x + v[0], v[1], 3, 0, 6.3); g.fill(); });
      if (hash(x + 1) > 0.5) for (i = 0; i < 9; i++) { g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(x + 60, 250 + i * 7, 100, 3.4); }
    }
    chiazze(g, a, b, 70, 330, 110, 7, "0,0,0", 0.5); chiazze(g, a, b, 70, 330, 90, 19, "120,20,20", 0.12);
    /* le piste di rame */
    var P = piste(room); g.lineJoin = "round"; g.lineCap = "round";
    P.forEach(function (p, n) {
      if (!tocca(p[0][0] - 260, 520, a, b)) return;
      [["rgba(0,0,0,0.7)", 6, 2], [n % 4 ? "rgba(122,40,34,0.85)" : "rgba(170,122,54,0.85)", 3, 0]].forEach(function (s) { g.strokeStyle = s[0]; g.lineWidth = s[1]; g.beginPath(); p.forEach(function (q, k) { g[k ? "lineTo" : "moveTo"](q[0] + s[2], q[1] + s[2]); }); g.stroke(); });
      var u = p[p.length - 1]; g.fillStyle = "#b08048"; g.beginPath(); g.arc(u[0], u[1], 6, 0, 6.3); g.fill(); g.fillStyle = "#070507"; g.beginPath(); g.arc(u[0], u[1], 2.6, 0, 6.3); g.fill();
    });
    /* la canalina coi cavi in alto */
    g.fillStyle = "#0a090b"; g.fillRect(a, 0, b - a, 62);
    for (i = 0; i < 7; i++) { g.strokeStyle = ["#1b1418", "#3a1012", "#141a20", "#241c12", "#0e0c0e", "#4a1412", "#1a1a1e"][i]; g.lineWidth = 7; g.beginPath(); for (x = Math.floor(a / 60) * 60 - 60; x < b + 60; x += 60) g.lineTo(x, 16 + i * 6 + Math.sin(x * 0.011 + i * 2.1) * 5); g.stroke(); }
    for (x = Math.floor(a / 160) * 160; x < b; x += 160) { g.fillStyle = "#2a2429"; g.fillRect(x, 4, 12, 60); g.fillStyle = "rgba(255,220,220,0.14)"; g.fillRect(x, 4, 2, 60); }
    g.fillStyle = "#1d181c"; g.fillRect(a, 60, b - a, 8); g.fillStyle = "rgba(255,210,210,0.14)"; g.fillRect(a, 60, b - a, 1.8);
    /* i rack: colonne da 150, unità una sull'altra */
    var y0 = 338;
    for (x = Math.floor(a / 158) * 158; x < b; x += 158) {
      var c = Math.round(x / 158); g.fillStyle = "#040305"; g.fillRect(x, y0, 158, f - y0);
      gr = g.createLinearGradient(x, 0, x + 158, 0); gr.addColorStop(0, "#2c252c"); gr.addColorStop(0.5, "#1a151b"); gr.addColorStop(1, "#0d0a0e"); g.fillStyle = gr; g.fillRect(x + 4, y0, 150, f - y0 - 8);
      for (var y = y0 + 8; y < f - 22;) {
        var q = c * 41 + y, h = [18, 18, 30, 44][Math.floor(hash(q) * 4)]; if (y + h > f - 14) break;
        g.fillStyle = ["#100d12", "#16121a", "#1c161c", "#0c0a0d"][Math.floor(hash(q + 1) * 4)]; g.fillRect(x + 14, y, 130, h - 3);
        g.fillStyle = "rgba(255,226,226,0.11)"; g.fillRect(x + 14, y, 130, 1.4); g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(x + 14, y + h - 4, 130, 2);
        if (h > 28 && hash(q + 2) > 0.4) for (j = 0; j < 18; j++) { g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(x + 22 + j * 6, y + 6, 3, h - 15); }
        else for (j = 0; j < 5; j++) { g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x + 20 + j * 17, y + 5, 14, h - 12); }
        y += h;
      }
      g.fillStyle = "rgba(255,220,220,0.13)"; g.fillRect(x + 4, y0, 1.8, f - y0);
      /* le matasse di cavi davanti */
      if (hash(c * 3.3) > 0.45) for (j = 0; j < 5; j++) { var qx = x + rr(c * 11 + j, 10, 148), qy = rr(c * 13 + j, y0 + 30, f - 240); g.strokeStyle = ["#3f0f10", "#0b0a0d", "#1b2430", "#5a1712", "#151216"][j]; g.lineWidth = 4; g.beginPath(); g.moveTo(qx, qy); g.bezierCurveTo(qx + rr(c + j, -60, 60), qy + 160, qx + rr(c + j + 3, -90, 90), f - 90, x + rr(c * 5 + j, 0, 158), f - 6); g.stroke(); }
    }
    gr = g.createLinearGradient(0, y0 - 30, 0, y0 + 40); gr.addColorStop(0, "rgba(0,0,0,0)"); gr.addColorStop(0.5, "rgba(0,0,0,0.75)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = gr; g.fillRect(a, y0 - 30, b - a, 70);
    /* il pavimento flottante: griglie, e sotto è rosso */
    g.fillStyle = "#050405"; g.fillRect(a, f, b - a, H - f + 4);
    var righe = [[0, 16], [16, 24], [40, 60]];
    righe.forEach(function (r, ri) {
      var tw = 110 + ri * 30;
      for (var n = Math.floor(a / tw) - 1; n * tw < b; n++) {
        var tx = n * tw, gri = hash(n * 3 + ri * 7) > 0.62;
        gr = g.createLinearGradient(0, f + r[0], 0, f + r[0] + r[1]); gr.addColorStop(0, "#2c262b"); gr.addColorStop(1, "#181418"); g.fillStyle = gr; g.fillRect(tx + 1.5, f + r[0] + 1, tw - 3, r[1] - 2);
        if (gri) { g.fillStyle = "#6a1410"; g.fillRect(tx + 8, f + r[0] + 3, tw - 16, r[1] - 6); g.fillStyle = "#0d0a0c"; for (var s = tx + 8; s < tx + tw - 8; s += 9) g.fillRect(s, f + r[0] + 3, 6, r[1] - 6); }
        g.fillStyle = "rgba(255,226,226,0.12)"; g.fillRect(tx + 1.5, f + r[0] + 1, tw - 3, 1.4);
      }
    });
    g.fillStyle = "rgba(196,33,28,0.5)"; g.fillRect(a, f - 3, b - a, 2.4);
  }

  B.codice = function (ctx, room, t, cam) {
    fondo(ctx, room, cam, "cod", codiceMuro);
    var a = cam.x, b = cam.x + cam.w, f = room.floorY, x, i, y;
    /* le spie dei rack: battono, ognuna col suo ritmo */
    for (x = Math.floor(a / 158) * 158; x < b; x += 158) {
      var c = Math.round(x / 158);
      for (i = 0; i < 22; i++) {
        var q = c * 97 + i; y = 352 + i * 24; if (y > f - 26) break;
        var r = 1.4 + hash(q) * 5, on = hash(Math.floor(t * r) + q) > 0.42; if (!on) continue;
        var tipo = hash(q + 5); ctx.fillStyle = tipo > 0.55 ? "#ff3a26" : (tipo > 0.25 ? "#ffb13c" : "#9fe8c0");
        ctx.fillRect(x + 118 + hash(q + 2) * 18, y, 5, 3); if (tipo > 0.4) ctx.fillRect(x + 106, y, 5, 3); if (tipo > 0.8) ctx.fillRect(x + 94, y, 5, 3);
      }
    }
    /* gli impulsi: salgono lungo il rame */
    var P = piste(room);
    ctx.save(); ctx.globalCompositeOperation = "lighter";
    for (i = 0; i < P.length; i++) {
      var p = P[i]; if (p[0][0] < a - 260 || p[0][0] > b + 260) continue;
      var u = ((t * (0.18 + hash(i) * 0.22) + hash(i * 3)) % 1) * (p.length - 1) * 1.5; if (u >= p.length - 1) continue;
      var n = Math.floor(u), w = u - n, px = p[n][0] + (p[n + 1][0] - p[n][0]) * w, py = p[n][1] + (p[n + 1][1] - p[n][1]) * w;
      ctx.fillStyle = "rgba(255,90,50,0.24)"; ctx.beginPath(); ctx.arc(px, py, 11, 0, 6.3); ctx.fill(); ctx.fillStyle = "#ffd9b0"; ctx.beginPath(); ctx.arc(px, py, 3.2, 0, 6.3); ctx.fill();
    }
    ctx.restore();
  };
  /* ============================================================
     GLI ALTRI FONDALI — archivio, cinema, galleria, zona larga.
     Stessa ricetta: si dipinge una volta e si incolla.
     ============================================================ */
  function assi(g, a, b, y0, y1, passo, cols, seme) {
    for (var x = Math.floor(a / passo) * passo; x < b; x += passo) {
      g.fillStyle = cols[Math.floor(hash(x * 0.37 + seme) * cols.length)]; g.fillRect(x, y0, passo, y1 - y0);
      g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x, y0, 2.2, y1 - y0); g.fillStyle = "rgba(255,236,206,0.07)"; g.fillRect(x + 2.2, y0, 1.6, y1 - y0);
    }
  }
  function sfuma(g, a, b, y0, y1, c0, c1) { var gr = g.createLinearGradient(0, y0, 0, y1); gr.addColorStop(0, c0); gr.addColorStop(1, c1); g.fillStyle = gr; g.fillRect(a, y0, b - a, y1 - y0); }

  /* ---- l'archivio materiali: un magazzino vero ----------------- */
  function magazzino(g, room, a, b) {
    var f = room.floorY, x, i, j, q;
    /* lamiera grecata, macchiata di ruggine, più buia in alto */
    for (x = Math.floor(a / 28) * 28; x < b; x += 28) { var gr = g.createLinearGradient(x, 0, x + 28, 0); gr.addColorStop(0, "#2b2822"); gr.addColorStop(0.35, "#4e493e"); gr.addColorStop(0.55, "#3d392f"); gr.addColorStop(1, "#201e19"); g.fillStyle = gr; g.fillRect(x, 0, 28, f); }
    sfuma(g, a, b, 0, 420, "rgba(6,6,7,0.86)", "rgba(6,6,7,0)");
    chiazze(g, a, b, 80, f, 110, 5, "96,44,16", 0.30); chiazze(g, a, b, 80, f, 70, 41, "8,8,8", 0.34);
    /* i finestroni in alto: la luna dietro ai vetri sporchi */
    for (i = Math.floor(a / 760) - 1; i <= b / 760 + 1; i++) {
      var wx = i * 760 + 200, wy = 96, ww = 360, wh = 150; if (!tocca(wx - 20, ww + 240, a, b)) continue;
      g.fillStyle = "#0d0d0c"; g.fillRect(wx - 12, wy - 12, ww + 24, wh + 24);
      sfuma(g, wx, wx + ww, wy, wy + wh, "#1f2c3c", "#5a4a3c");
      if (i % 2 === 0) { g.fillStyle = "rgba(232,226,200,0.85)"; g.beginPath(); g.arc(wx + 240, wy + 56, 22, 0, 6.3); g.fill(); g.fillStyle = "rgba(232,226,200,0.14)"; g.beginPath(); g.arc(wx + 240, wy + 56, 48, 0, 6.3); g.fill(); }
      for (j = 0; j < 24; j++) { q = i * 31 + j; g.fillStyle = hash(q) > 0.86 ? "rgba(4,4,5,0.92)" : "rgba(" + (hash(q) > 0.5 ? "150,170,186," : "20,22,24,") + (hash(q + 3) * 0.24).toFixed(2) + ")"; g.fillRect(wx + (j % 8) * 45, wy + Math.floor(j / 8) * 50, 44, 49); }
      g.strokeStyle = "#1a1916"; g.lineWidth = 4; for (j = 0; j <= 8; j++) { g.beginPath(); g.moveTo(wx + j * 45, wy); g.lineTo(wx + j * 45, wy + wh); g.stroke(); } for (j = 0; j <= 3; j++) { g.beginPath(); g.moveTo(wx, wy + j * 50); g.lineTo(wx + ww, wy + j * 50); g.stroke(); }
      /* la luce fredda che scende di traverso */
      g.save(); g.globalCompositeOperation = "lighter"; var lg = g.createLinearGradient(wx, wy + wh, wx + 160, f); lg.addColorStop(0, "rgba(120,150,190,0.13)"); lg.addColorStop(1, "rgba(120,150,190,0)"); g.fillStyle = lg; g.beginPath(); g.moveTo(wx, wy + wh); g.lineTo(wx + ww, wy + wh); g.lineTo(wx + ww + 230, f); g.lineTo(wx + 150, f); g.fill(); g.restore();
    }
    /* le scaffalature porta-pallet: montanti arancio, casse a perdita d'occhio */
    for (i = Math.floor(a / 330) - 1; i <= b / 330 + 1; i++) {
      var sx = i * 330 + 20, top = 300;
      for (var r = 0; r < 4; r++) {
        var base = top + 118 + r * ((f - top - 118) / 3) - 6;
        g.fillStyle = "rgba(5,5,5,0.62)"; g.fillRect(sx, base - 122, 330, 124);
        for (x = sx + 12, j = 0; x < sx + 292; j++) {
          q = i * 71 + r * 13 + j; var cw = rr(q, 40, 96), ch = rr(q + 5, 36, 104); if (x + cw > sx + 312) break;
          if (hash(q + 9) < 0.16) { x += cw * 0.8; continue; }
          g.fillStyle = ["#5a4527", "#463722", "#6a5532", "#2f3a3a", "#3f2a22"][Math.floor(hash(q + 2) * 5)]; g.fillRect(x, base - ch, cw, ch);
          g.fillStyle = "rgba(255,230,180,0.16)"; g.fillRect(x, base - ch, cw, 2.4); g.fillStyle = "rgba(0,0,0,0.36)"; g.fillRect(x + cw - 9, base - ch, 9, ch);
          if (hash(q + 4) > 0.5) { g.fillStyle = "rgba(0,0,0,0.32)"; g.fillRect(x, base - ch * 0.55, cw, 4); g.fillStyle = "#b9ad8c"; g.fillRect(x + cw * 0.3, base - ch * 0.42, cw * 0.36, 11); } else { g.strokeStyle = "rgba(0,0,0,0.42)"; g.lineWidth = 3; g.beginPath(); g.moveTo(x, base - ch); g.lineTo(x + cw, base); g.moveTo(x + cw, base - ch); g.lineTo(x, base); g.stroke(); }
          x += cw + rr(q + 7, 2, 14);
        }
        sfuma(g, sx, sx + 330, base - 124, base, "rgba(0,0,0,0.62)", "rgba(0,0,0,0.10)");
        g.fillStyle = "#8a4a1c"; g.fillRect(sx - 4, base, 338, 12); g.fillStyle = "rgba(255,206,140,0.34)"; g.fillRect(sx - 4, base, 338, 2); g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(sx - 4, base + 12, 338, 6);
      }
      g.fillStyle = "#26364a"; g.fillRect(sx - 8, top - 26, 16, f - top + 26); g.fillStyle = "rgba(180,210,240,0.24)"; g.fillRect(sx - 8, top - 26, 2.4, f - top + 26);
      for (j = top; j < f; j += 26) { g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(sx - 3, j, 6, 9); }
    }
    sfuma(g, a, b, 270, f, "rgba(10,9,8,0.10)", "rgba(10,9,8,0.42)");
    /* la trave della gru, e il gancio */
    g.fillStyle = "#15130f"; g.fillRect(a, 0, b - a, 70); g.fillStyle = "#5e4c18"; g.fillRect(a, 40, b - a, 26); g.fillStyle = "rgba(255,220,130,0.3)"; g.fillRect(a, 40, b - a, 2);
    for (x = Math.floor(a / 48) * 48; x < b; x += 48) { g.fillStyle = "#100e0a"; g.beginPath(); g.moveTo(x, 62); g.lineTo(x + 18, 44); g.lineTo(x + 34, 44); g.lineTo(x + 16, 62); g.fill(); }
    /* il cemento per terra: lastre, olio, la striscia gialla */
    sfuma(g, a, b, f, H + 4, "#35302a", "#181612");
    for (x = Math.floor(a / 260) * 260; x < b; x += 260) { g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(x, f, 2.4, H - f); }
    chiazze(g, a, b, f, H, 60, 9, "5,4,4", 0.55);
    for (x = Math.floor(a / 70) * 70; x < b; x += 70) { g.fillStyle = hash(x) > 0.2 ? "rgba(206,158,40,0.62)" : "rgba(206,158,40,0.2)"; g.beginPath(); g.moveTo(x, f + 30); g.lineTo(x + 40, f + 30); g.lineTo(x + 32, f + 38); g.lineTo(x - 8, f + 38); g.fill(); }
    g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(a, f, b - a, 4);
  }
  B.magazzino = function (ctx, room, t, cam) { fondo(ctx, room, cam, "mag", magazzino); };

  /* ---- il cinema: velluto, ottone, il soffitto a conchiglia ----- */
  function cinema(g, room, a, b) {
    var f = room.floorY, x, i, j, gr;
    /* il velluto: pieghe fitte, ognuna con la sua luce */
    for (x = Math.floor(a / 34) * 34; x < b; x += 34) { var q = hash(x * 0.7); gr = g.createLinearGradient(x, 0, x + 34, 0); gr.addColorStop(0, "#160407"); gr.addColorStop(0.32 + q * 0.2, ["#571019", "#48101a", "#631420"][Math.floor(q * 3)]); gr.addColorStop(0.72, "#2a080d"); gr.addColorStop(1, "#120305"); g.fillStyle = gr; g.fillRect(x, 0, 34, f); }
    sfuma(g, a, b, 60, 420, "rgba(6,2,3,0.70)", "rgba(6,2,3,0)"); sfuma(g, a, b, 520, f, "rgba(6,2,3,0)", "rgba(6,2,3,0.55)"); chiazze(g, a, b, 200, f, 130, 3, "8,2,3", 0.4);
    /* le lesene d'ottone, con l'applique accesa a ventaglio */
    for (i = Math.floor(a / 600) - 1; i <= b / 600 + 1; i++) {
      var lx = i * 600 + 380; if (!tocca(lx - 260, 520, a, b)) continue;
      gr = g.createLinearGradient(lx - 34, 0, lx + 34, 0); gr.addColorStop(0, "#1b0d08"); gr.addColorStop(0.3, "#5b3a1c"); gr.addColorStop(0.5, "#7d5426"); gr.addColorStop(1, "#1e0f08"); g.fillStyle = gr; g.fillRect(lx - 34, 118, 68, f - 118);
      for (j = 0; j < 4; j++) { g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(lx - 24 + j * 15, 150, 4, f - 210); }
      g.fillStyle = "#8d6330"; g.fillRect(lx - 44, 108, 88, 22); g.fillRect(lx - 44, f - 54, 88, 54); g.fillStyle = "rgba(255,224,160,0.4)"; g.fillRect(lx - 44, 108, 88, 2.4); g.fillRect(lx - 44, f - 54, 88, 2.4);
      g.save(); g.globalCompositeOperation = "lighter"; [[-1, 1], [1, 0.55]].forEach(function (v) { var ry = g.createRadialGradient(lx, 330, 4, lx, 330 + v[0] * 90, 210); ry.addColorStop(0, "rgba(255,176,90," + 0.5 * v[1] + ")"); ry.addColorStop(0.4, "rgba(220,96,40," + 0.2 * v[1] + ")"); ry.addColorStop(1, "rgba(160,40,20,0)"); g.fillStyle = ry; g.beginPath(); g.moveTo(lx, 330); g.lineTo(lx - 190, 330 + v[0] * 230); g.lineTo(lx + 190, 330 + v[0] * 230); g.fill(); }); g.restore();
      for (j = -3; j <= 3; j++) { g.save(); g.translate(lx, 346); g.rotate(j * 0.24); g.fillStyle = j % 2 ? "#e8b86a" : "#ffdf9e"; g.beginPath(); g.moveTo(-3, 0); g.lineTo(-9, -58); g.lineTo(9, -58); g.lineTo(3, 0); g.fill(); g.restore(); }
      g.fillStyle = "#6a451d"; g.beginPath(); g.arc(lx, 348, 12, 0, 6.3); g.fill();
    }
    /* il fregio: archi che si ripetono, e il soffitto nero */
    g.fillStyle = "#0a0405"; g.fillRect(a, 0, b - a, 56); g.fillStyle = "#6f4a20"; g.fillRect(a, 54, b - a, 10); g.fillStyle = "rgba(255,226,160,0.42)"; g.fillRect(a, 54, b - a, 2);
    for (x = Math.floor(a / 60) * 60; x < b; x += 60) for (j = 0; j < 3; j++) { g.strokeStyle = ["rgba(190,130,54,0.75)", "rgba(150,96,40,0.6)", "rgba(110,66,28,0.6)"][j]; g.lineWidth = 3; g.beginPath(); g.arc(x + 30, 66, 28 - j * 9, 0, 3.1416); g.stroke(); }
    /* la moquette: ventagli decò, e le passatoie d'ottone */
    sfuma(g, a, b, f, H + 4, "#3a0d13", "#16050a");
    for (j = 0; j < 4; j++) { var y = f + 6 + j * 26, w = 40 + j * 10; for (x = Math.floor(a / w) * w - (j % 2) * w / 2; x < b + w; x += w) { g.strokeStyle = "rgba(198,140,58," + (0.24 + j * 0.05) + ")"; g.lineWidth = 1.6; for (i = 1; i < 4; i++) { g.beginPath(); g.ellipse(x, y + 24, w * 0.5 * i / 3, 22 * i / 3, 0, 3.1416, 6.283); g.stroke(); } } }
    g.fillStyle = "#1c0a08"; g.fillRect(a, f - 26, b - a, 26); g.fillStyle = "#7d5426"; g.fillRect(a, f - 28, b - a, 5); g.fillStyle = "rgba(255,226,160,0.4)"; g.fillRect(a, f - 28, b - a, 1.4); g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(a, f, b - a, 4);
  }
  B.cinema = function (ctx, room, t, cam) { fondo(ctx, room, cam, "cin", cinema); };

  /* ---- la galleria: gesso, cornici, parquet a spina -------------- */
  function galleria(g, room, a, b) {
    var f = room.floorY, x, i, j, gr;
    sfuma(g, a, b, 0, f, "#4a4136", "#6f6350"); sfuma(g, a, b, 0, 330, "rgba(10,8,6,0.7)", "rgba(10,8,6,0)");
    chiazze(g, a, b, 80, f - 160, 120, 13, "30,20,10", 0.26); chiazze(g, a, b, 80, f - 160, 60, 77, "226,204,160", 0.09);
    for (i = Math.floor(a / 560) - 1; i <= b / 560 + 1; i++) crepa(g, i * 560 + rr(i, 60, 420), rr(i + 4, 90, 220), 8, i * 17 + 3, "rgba(20,14,8,0.5)");
    /* i riquadri di gesso sul muro: doppio filetto, angoli rotti */
    for (i = Math.floor(a / 420) - 1; i <= b / 420 + 1; i++) {
      var px = i * 420 + 30, py = 150, pw = 360, ph = f - 360; if (!tocca(px - 10, pw + 20, a, b)) continue;
      [[0, "rgba(0,0,0,0.42)", 5], [-2, "rgba(255,238,204,0.26)", 2], [13, "rgba(0,0,0,0.28)", 3], [11, "rgba(255,238,204,0.16)", 1.6]].forEach(function (v) { g.strokeStyle = v[1]; g.lineWidth = v[2]; g.strokeRect(px + v[0], py + v[0], pw - v[0] * 2, ph - v[0] * 2); });
      gr = g.createRadialGradient(px + pw / 2, py + ph * 0.4, 20, px + pw / 2, py + ph * 0.4, 260); gr.addColorStop(0, "rgba(168,52,34,0.22)"); gr.addColorStop(1, "rgba(80,20,14,0.10)"); g.fillStyle = gr; g.fillRect(px + 14, py + 14, pw - 28, ph - 28);
      /* l'ombra di un quadro che non c'è più */
      if (hash(i * 3.3) > 0.55) { g.fillStyle = "rgba(226,206,164,0.13)"; g.fillRect(px + 90, py + 70, 180, 230); g.fillStyle = "#14100b"; g.beginPath(); g.arc(px + 180, py + 58, 3.4, 0, 6.3); g.fill(); }
    }
    /* la cornice in alto: dentelli, e il binario dei faretti */
    g.fillStyle = "#17130e"; g.fillRect(a, 0, b - a, 76); gr = g.createLinearGradient(0, 76, 0, 118); gr.addColorStop(0, "#8d7f66"); gr.addColorStop(1, "#4a4133"); g.fillStyle = gr; g.fillRect(a, 76, b - a, 34); g.fillStyle = "rgba(255,240,208,0.4)"; g.fillRect(a, 76, b - a, 2.4);
    for (x = Math.floor(a / 22) * 22; x < b; x += 22) { g.fillStyle = "#6d614c"; g.fillRect(x, 96, 13, 16); g.fillStyle = "rgba(0,0,0,0.42)"; g.fillRect(x + 13, 96, 9, 16); } g.fillStyle = "rgba(0,0,0,0.45)"; g.fillRect(a, 112, b - a, 10);
    /* la boiserie scura */
    var bo = f - 176; sfuma(g, a, b, bo, f, "#33241a", "#120c08");
    for (i = Math.floor(a / 140) - 1; i <= b / 140 + 1; i++) { x = i * 140; g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(x + 12, bo + 22, 116, 118); gr = g.createLinearGradient(x + 16, bo + 26, x + 124, bo + 136); gr.addColorStop(0, "#4a3525"); gr.addColorStop(1, "#22170f"); g.fillStyle = gr; g.fillRect(x + 16, bo + 26, 108, 110); g.strokeStyle = "rgba(255,216,160,0.16)"; g.lineWidth = 1.6; g.strokeRect(x + 16, bo + 26, 108, 110); }
    g.fillStyle = "#5b432e"; g.fillRect(a, bo - 4, b - a, 14); g.fillStyle = "rgba(255,226,176,0.4)"; g.fillRect(a, bo - 4, b - a, 2.2); g.fillStyle = "#0c0806"; g.fillRect(a, f - 22, b - a, 22);
    /* il parquet a spina di pesce, cerato */
    g.fillStyle = "#1a100a"; g.fillRect(a, f, b - a, H - f + 4);
    [[0, 18, 40], [18, 30, 54], [48, 58, 74]].forEach(function (r, ri) { for (var n = Math.floor(a / r[2]) - 1; n * r[2] < b + r[2]; n++) { var q = hash(n * 3 + ri * 11), s = n & 1 ? 1 : -1; g.fillStyle = ["#6a4526", "#57371d", "#7a5230", "#4a2f19"][Math.floor(q * 4)]; g.beginPath(); g.moveTo(n * r[2] + s * 8, f + r[0] + 1); g.lineTo(n * r[2] + r[2] - 1.6 + s * 8, f + r[0] + 1); g.lineTo(n * r[2] + r[2] - 1.6 - s * 8, f + r[0] + r[1]); g.lineTo(n * r[2] - s * 8, f + r[0] + r[1]); g.fill(); } });
    g.fillStyle = "rgba(0,0,0,0.55)"; g.fillRect(a, f, b - a, 5);
  }
  B.galleria = function (ctx, room, t, cam) { fondo(ctx, room, cam, "gal", galleria); };

  /* ---- la zona larga: cemento armato, tagli di luce --------------- */
  function cemento(g, room, a, b) {
    var f = room.floorY, x, y, i, j, gr;
    /* i pannelli del getto: ognuno di un grigio suo, coi fori dei tiranti */
    for (x = Math.floor(a / 300) * 300; x < b; x += 300) for (j = 0; j < 4; j++) {
      y = 70 + j * (f - 70) / 4; var h = (f - 70) / 4, q = x * 0.013 + j * 7;
      gr = g.createLinearGradient(x, y, x + 300, y + h); gr.addColorStop(0, ["#26282b", "#1f2124", "#2c2e31"][Math.floor(hash(q) * 3)]); gr.addColorStop(1, "#131416"); g.fillStyle = gr; g.fillRect(x, y, 300, h);
      g.fillStyle = "rgba(0,0,0,0.65)"; g.fillRect(x, y, 3, h); g.fillRect(x, y, 300, 3); g.fillStyle = "rgba(220,232,246,0.08)"; g.fillRect(x + 3, y + 3, 297, 1.6); g.fillRect(x + 3, y + 3, 1.6, h);
      [[44, 40], [256, 40], [44, h - 40], [256, h - 40]].forEach(function (v) { g.fillStyle = "#060607"; g.beginPath(); g.arc(x + v[0], y + v[1], 7, 0, 6.3); g.fill(); g.strokeStyle = "rgba(200,216,232,0.14)"; g.lineWidth = 1.4; g.beginPath(); g.arc(x + v[0], y + v[1], 7.6, 0.6, 2.6); g.stroke(); });
      for (i = 0; i < 26; i++) { g.fillStyle = hash(q + i) > 0.5 ? "rgba(0,0,0,0.34)" : "rgba(190,204,220,0.07)"; g.beginPath(); g.arc(x + hash(q * 3 + i) * 300, y + hash(q * 5 + i) * h, 1 + hash(i) * 2.6, 0, 6.3); g.fill(); }
    }
    chiazze(g, a, b, 70, f, 150, 23, "0,0,0", 0.5);
    for (i = Math.floor(a / 90) - 1; i <= b / 90 + 1; i++) { if (hash(i * 3.1) < 0.6) continue; x = i * 90; var dl = rr(i, 120, 520); sfuma(g, x, x + rr(i + 3, 4, 20), 70, 70 + dl, "rgba(4,5,6,0.6)", "rgba(4,5,6,0)"); }
    /* i tagli nel muro: luce fredda che esce da dietro */
    for (i = Math.floor(a / 880) - 1; i <= b / 880 + 1; i++) {
      var tx = i * 880 + 1120, ty = 180, th = f - 420; if (!tocca(tx - 220, 460, a, b) || tx < 330 || (room.doorR && tx > room.doorR.x - 140)) continue;
      g.save(); g.globalCompositeOperation = "lighter"; gr = g.createRadialGradient(tx + 8, ty + th / 2, 10, tx + 8, ty + th / 2, 220); gr.addColorStop(0, "rgba(150,186,224,0.30)"); gr.addColorStop(1, "rgba(60,90,130,0)"); g.fillStyle = gr; g.fillRect(tx - 220, ty - 60, 460, th + 200); g.restore();
      g.fillStyle = "#050607"; g.fillRect(tx - 8, ty - 8, 32, th + 16); gr = g.createLinearGradient(0, ty, 0, ty + th); gr.addColorStop(0, "#dfeaf6"); gr.addColorStop(1, "#6f8fb4"); g.fillStyle = gr; g.fillRect(tx, ty, 16, th);
    }
    /* la fila di occhi di bue rossi, spenti quasi tutti */
    for (i = Math.floor(a / 220) - 1; i <= b / 220 + 1; i++) { x = i * 220 + 60; g.fillStyle = "#070707"; g.beginPath(); g.arc(x, 118, 15, 0, 6.3); g.fill(); g.fillStyle = hash(i * 7) > 0.72 ? "#ff3a26" : "#2b0d0b"; g.beginPath(); g.arc(x, 118, 9, 0, 6.3); g.fill(); }
    g.fillStyle = "#08090a"; g.fillRect(a, 0, b - a, 70); for (x = Math.floor(a / 200) * 200; x < b; x += 200) { sfuma(g, x + 6, x + 60, 0, 70, "#1d1f22", "#0d0e10"); } g.fillStyle = "rgba(210,224,240,0.18)"; g.fillRect(a, 68, b - a, 2);
    /* per terra: lastre lucide, l'acqua ferma */
    sfuma(g, a, b, f, H + 4, "#1c1e21", "#0b0c0d");
    for (j = 0; j < 3; j++) { y = f + [0, 24, 60][j]; g.fillStyle = "rgba(0,0,0,0.7)"; g.fillRect(a, y, b - a, 2.2); g.fillStyle = "rgba(206,222,240,0.10)"; g.fillRect(a, y + 2.2, b - a, 1.2); var tw = 200 + j * 50; for (x = Math.floor(a / tw) * tw; x < b; x += tw) { g.fillStyle = "rgba(0,0,0,0.6)"; g.fillRect(x, y, 2, [24, 36, 50][j]); } }
    chiazze(g, a, b, f, H, 80, 19, "0,0,0", 0.5);
  }
  B.cemento = function (ctx, room, t, cam) { fondo(ctx, room, cam, "cem", cemento); };
})(typeof window !== "undefined" ? window : globalThis);
