/* ============================================================
   IL CORRIDOIO CHE NON VA BENE
   Il vestito del corridoio (stanza "hub"): sembra la hall di un
   albergo tenuta bene, e ogni cosa e' appena sbagliata.
     · la carta da parati e' un damasco di occhi chiusi. Qualcuno si
       apre quando ti fermi, e ti segue;
     · la cornice del soffitto ha i dentelli: sono denti;
     · i nodi del legno sono facce;
     · il muro respira. Ogni tanto qualcuno preme da dietro la carta,
       all'altezza tua, e ti viene dietro;
     · nei ritratti non c'e' la faccia, e la testa si gira lo stesso;
     · il pavimento riflette della gente che nel corridoio non c'e';
     · le porte sono socchiuse, e qualcuno le tiene;
     · IL BUIO PASSA: una fascia spenta cammina per tutto il giro, le
       lampade si spengono una alla volta, e dentro c'e' uno alto.
   Il fermo si dipinge a pezzi, una volta sola; quello che si muove e'
   una funzione di (x, t). Il giro (room.loop) torna sempre: i pezzi
   sono in numero intero. world.js, interior(), chiama M.PERTURBA.muro.
   ============================================================ */
(function (root) {
  "use strict";
  var M = root.MUSEO || (root.MUSEO = {}), P = M.PERTURBA = {};
  var CEIL = 62, ORLO = 118, TAU = Math.PI * 2;   /* il soffitto, dove finisce la cornice */
  function h(n) { var v = Math.sin(n * 127.1 + 11.7) * 43758.5453; return v - Math.floor(v); }
  function fra(v, a, b) { return v < a ? a : v > b ? b : v; }
  function liscio(a, b, v) { v = fra((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function dist(a, b, L) { var d = a - b; if (L) { d = d % L; if (d > L / 2) d -= L; if (d < -L / 2) d += L; } return d; }
  function coniglio() { return M.RABBIT && M.RABBIT.get ? M.RABBIT.get() : null; }
  P.si = function (room) { return !!(room && room.id === "hub"); };

  /* ---- i pezzi fermi ------------------------------------------- */
  var tele = {}, fila = [];
  function pezzo(ctx, nome, i, w, a, pitt) {
    var k = 1; try { k = Math.abs(ctx.getTransform().a) || 1; } catch (e) { }
    var s = Math.max(.4, Math.min(1.5, Math.ceil(k * 8) / 8)), kk = nome + i + ":" + s, c = tele[kk];
    if (!c) {
      c = document.createElement("canvas"); c.width = Math.ceil((w + 2) * s); c.height = Math.ceil(a * s);
      var g = c.getContext("2d"); g.scale(s, s); pitt(g, i, w, a); tele[kk] = c; fila.push(kk);
      if (fila.length > 14) { var v = fila.shift(); tele[v].width = 0; delete tele[v]; }
    } else if (fila[fila.length - 1] !== kk) { fila.splice(fila.indexOf(kk), 1); fila.push(kk); }
    c._s = s; return c;
  }

  /* un occhio chiuso, dentro la foglia: due archi e le ciglia */
  function chiuso(g, x, y, r, col, lw) {
    g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); g.moveTo(x - r, y); g.quadraticCurveTo(x, y + r * .72, x + r, y); g.stroke();
    g.beginPath(); for (var i = -3; i <= 3; i++) { var u = i / 3.4, yy = y + r * .36 * (1 - u * u); g.moveTo(x + u * r, yy); g.lineTo(x + u * r * 1.16, yy + r * .26 * (1.2 - Math.abs(u))); } g.stroke();
  }
  var DX = 112.4, DY = 118;   /* il passo del damasco: 200 colonne in un giro di 22480 */
  P.occhioA = function (c, r, f) { return { x: (c + (r % 2 ? .5 : 0)) * DX + DX / 2, y: ORLO + 74 + r * DY }; };
  function foglia(g, x, y, w, a) { g.beginPath(); g.moveTo(x, y - a); g.bezierCurveTo(x + w * .2, y - a * .6, x + w, y - a * .5, x + w * .86, y); g.bezierCurveTo(x + w * .8, y + a * .5, x + w * .16, y + a * .62, x, y + a); g.bezierCurveTo(x - w * .16, y + a * .62, x - w * .8, y + a * .5, x - w * .86, y); g.bezierCurveTo(x - w, y - a * .5, x - w * .2, y - a * .6, x, y - a); g.closePath(); }

  function carta(g, i, w, a) {   /* i: il pezzo, w: 5 passi di damasco. L'origine e' il soffitto */
    var f = P.f - CEIL, dado = f - 236, n, r, x, y, gr = g.createLinearGradient(0, 0, 0, f);
    gr.addColorStop(0, "#1c0809"); gr.addColorStop(.35, "#4a1416"); gr.addColorStop(.72, "#571a1a"); gr.addColorStop(1, "#2a0c0d"); g.fillStyle = gr; g.fillRect(0, 0, w + 2, f);
    /* le strisce del telo, e il damasco */
    for (n = -1; n < 11; n++) { g.fillStyle = n % 2 ? "rgba(255,150,120,.026)" : "rgba(0,0,0,.09)"; g.fillRect(n * DX / 2, 0, DX / 2, dado); }
    for (r = -1; r < 6; r++) for (n = -1; n < 7; n++) {
      x = (n + (r % 2 ? .5 : 0)) * DX + DX / 2; y = ORLO - CEIL + 74 + r * DY; var sm = h(i * 5 + n + r * 31);
      foglia(g, x, y, DX * .50, DY * .62); g.fillStyle = "rgba(24,4,6,.34)"; g.fill(); g.strokeStyle = "rgba(214,120,92,.20)"; g.lineWidth = 1.6; g.stroke();
      foglia(g, x, y, DX * .37, DY * .45); g.strokeStyle = "rgba(214,120,92,.13)"; g.lineWidth = 1.1; g.stroke();
      g.fillStyle = "rgba(206,112,86,.15)"; for (var q = 0; q < 6; q++) { var an = q / 6 * TAU + .52; g.beginPath(); g.ellipse(x + Math.cos(an) * DX * .29, y + Math.sin(an) * DY * .33, 8, 3.4, an, 0, TAU); g.fill(); }
      if (sm > .06) chiuso(g, x, y - 2, 17, "rgba(226,146,112,.40)", 1.7);
    }
    /* le giunture, l'umido che scende, le mani di chi si e' appoggiato */
    g.fillStyle = "rgba(0,0,0,.30)"; g.fillRect(w * .5, 0, 1.6, dado); g.fillStyle = "rgba(255,190,160,.07)"; g.fillRect(w * .5 + 1.6, 0, 1, dado);
    for (n = 0; n < 5; n++) { var ux = h(i * 7 + n) * w, uw = 40 + h(i * 3 + n) * 120, ua = 120 + h(i * 9 + n) * 330; gr = g.createRadialGradient(ux, 20, 4, ux, 20, ua); gr.addColorStop(0, "rgba(8,2,3,.55)"); gr.addColorStop(.7, "rgba(12,3,4,.20)"); gr.addColorStop(1, "rgba(0,0,0,0)"); g.save(); g.translate(ux, 0); g.scale(uw / ua, 1); g.translate(-ux, 0); g.fillStyle = gr; g.fillRect(ux - ua, 0, ua * 2, ua); g.restore(); }
    for (n = 0; n < 26; n++) { x = h(i * 13 + n) * w; y = h(i * 17 + n) * 150; var l = 40 + h(i + n * 7) * 260; gr = g.createLinearGradient(0, y, 0, y + l); gr.addColorStop(0, "rgba(6,1,2,.42)"); gr.addColorStop(1, "rgba(6,1,2,0)"); g.fillStyle = gr; g.fillRect(x, y, 1 + h(n) * 4, l); }
    /* uno strappo: sotto c'e' un'altra carta, e li' gli occhi sono gia' aperti */
    if (h(i * 1.37 + 3) > .56) {
      x = 110 + h(i) * (w - 260); y = 190 + h(i + 5) * 190; var pt = [], R = 46 + h(i + 2) * 34; for (n = 0; n < 15; n++) { var aa = n / 15 * TAU, rr = R * (.72 + h(i * 3 + n * 5) * .55); pt.push([x + Math.cos(aa) * rr * 1.12, y + Math.sin(aa) * rr * 1.4]); }
      g.save(); g.shadowColor = "rgba(0,0,0,.8)"; g.shadowBlur = 14; g.shadowOffsetY = 5; g.beginPath(); pt.forEach(function (p, j) { g[j ? "lineTo" : "moveTo"](p[0], p[1]); }); g.closePath(); g.fillStyle = "#8d8067"; g.fill(); g.restore();
      g.save(); g.beginPath(); pt.forEach(function (p, j) { g[j ? "lineTo" : "moveTo"](p[0], p[1]); }); g.closePath(); g.clip(); g.fillStyle = "#a59878"; g.fillRect(x - 160, y - 160, 320, 320);
      for (r = -4; r < 5; r++) for (n = -4; n < 5; n++) { var ox = x + n * 31 + (r % 2) * 15, oy = y + r * 27; g.fillStyle = "#e9dfc6"; g.beginPath(); g.ellipse(ox, oy, 11, 6.5, 0, 0, TAU); g.fill(); g.strokeStyle = "#3a2c1c"; g.lineWidth = 1.2; g.stroke(); g.fillStyle = "#16100c"; g.beginPath(); g.arc(ox + (h(n * 3 + r) - .5) * 5, oy, 3.4, 0, TAU); g.fill(); }
      gr = g.createRadialGradient(x, y, R * .3, x, y, R * 1.5); gr.addColorStop(0, "rgba(30,14,8,.10)"); gr.addColorStop(1, "rgba(20,6,4,.85)"); g.fillStyle = gr; g.fillRect(x - 160, y - 160, 320, 320); g.restore();
      g.strokeStyle = "rgba(236,214,180,.55)"; g.lineWidth = 2.2; g.beginPath(); pt.forEach(function (p, j) { g[j ? "lineTo" : "moveTo"](p[0], p[1]); }); g.closePath(); g.stroke();
      g.fillStyle = "#5d2220"; g.beginPath(); g.moveTo(pt[2][0], pt[2][1]); g.quadraticCurveTo(x + R * .4, y + R * 2.1, x - R * .3, y + R * 1.9); g.lineTo(pt[6][0], pt[6][1]); g.closePath(); g.fill(); g.fillStyle = "rgba(230,206,170,.30)"; g.fill();
    }
    cornice(g, i, w); legno(g, i, w, dado, f);
  }

  /* la cornice: gesso ingiallito, e i dentelli */
  function cornice(g, i, w) {
    var a = ORLO - CEIL, gr = g.createLinearGradient(0, 0, 0, a), n; gr.addColorStop(0, "#17100d"); gr.addColorStop(.34, "#5b4c3b"); gr.addColorStop(.42, "#2a2019"); gr.addColorStop(1, "#1a1210"); g.fillStyle = gr; g.fillRect(0, 0, w + 2, a);
    g.fillStyle = "#4a0f14"; g.fillRect(0, a * .42, w + 2, 15); g.fillStyle = "rgba(255,150,140,.16)"; g.fillRect(0, a * .42 + 2, w + 2, 3);
    var N = 25, p = w / N; for (n = 0; n <= N; n++) {
      var x = n * p, s = h((i * N + n) * 1.91), la = p * (.40 + s * .06), al = 21 + s * 9, y = a * .42 + 10; if (s < .035) { g.fillStyle = "#160305"; g.beginPath(); g.ellipse(x, y + 4, la * .7, 5, 0, 0, TAU); g.fill(); continue; }
      gr = g.createLinearGradient(0, y, 0, y + al); gr.addColorStop(0, "#8c6b45"); gr.addColorStop(.3, "#d8c8a0"); gr.addColorStop(1, s > .9 ? "#6d5638" : "#e9dfc2"); g.fillStyle = gr;
      g.save(); g.translate(x, y); g.rotate((s - .5) * .13); g.beginPath(); g.moveTo(-la * .7, -3); g.bezierCurveTo(-la * 1.12, al * .5, -la, al, -la * .55, al); g.quadraticCurveTo(-la * .2, al * .86, 0, al * .96); g.quadraticCurveTo(la * .3, al * .84, la * .6, al); g.bezierCurveTo(la, al, la * 1.1, al * .5, la * .7, -3); g.closePath(); g.fill(); g.strokeStyle = "rgba(30,12,6,.7)"; g.lineWidth = 1.3; g.stroke(); g.fillStyle = "rgba(255,255,244,.32)"; g.fillRect(-la * .5, al * .25, 2.4, al * .42); g.restore();
    }
    g.fillStyle = "rgba(0,0,0,.42)"; g.fillRect(0, a, w + 2, 9); g.fillStyle = "rgba(0,0,0,.2)"; g.fillRect(0, a + 9, w + 2, 12);
  }

  /* la boiserie: pannelli di mogano. Le venature girano intorno a due nodi, e i due nodi guardano */
  function legno(g, i, w, y0, f) {
    var a = f - y0, gr = g.createLinearGradient(0, y0, 0, f), n, k; gr.addColorStop(0, "#3a1c12"); gr.addColorStop(.12, "#2a130d"); gr.addColorStop(1, "#120706"); g.fillStyle = gr; g.fillRect(0, y0, w + 2, a);
    gr = g.createLinearGradient(0, y0 - 12, 0, y0 + 14); gr.addColorStop(0, "#7a4a2c"); gr.addColorStop(.4, "#3e2013"); gr.addColorStop(1, "#160806"); g.fillStyle = gr; g.fillRect(0, y0 - 12, w + 2, 26); g.fillStyle = "rgba(255,206,160,.28)"; g.fillRect(0, y0 - 12, w + 2, 2);
    var N = 4, p = w / N; for (n = 0; n < N; n++) {
      var x = n * p + 14, y = y0 + 32, W = p - 28, A = a - 78, sm = h((i * N + n) * 2.7), cx = x + W / 2, cy = y + A * .44;
      g.fillStyle = "#0b0403"; g.fillRect(x - 4, y - 4, W + 8, A + 8); g.fillStyle = "rgba(255,190,140,.16)"; g.fillRect(x - 4, y + A + 2, W + 8, 2); g.fillRect(x + W + 2, y - 4, 2, A + 8);
      g.save(); g.beginPath(); g.rect(x, y, W, A); g.clip(); gr = g.createLinearGradient(x, y, x + W, y + A); gr.addColorStop(0, "#4b2415"); gr.addColorStop(.5, "#381a10"); gr.addColorStop(1, "#200d08"); g.fillStyle = gr; g.fillRect(x, y, W, A);
      var faccia = sm > .42, e = 17; g.lineWidth = 1.15;
      for (k = -14; k < 15; k++) { g.strokeStyle = k % 3 ? "rgba(16,5,3,.42)" : "rgba(190,104,62,.13)"; g.beginPath(); for (var yy = 0; yy <= A; yy += 5) { var vx = k * W / 25, dy = y + yy - cy, z = 0; if (faccia) { var sg = vx < 0 ? -1 : 1, dd = vx - sg * e, q1 = Math.exp(-(dd * dd) / 130 - dy * dy / 95), bo = Math.exp(-(vx * vx) / 420 - (dy - 40) * (dy - 40) / 130); z = (dd < 0 ? -1 : 1) * q1 * 9 + (vx < 0 ? -1 : 1) * bo * 8; } g.lineTo(cx + vx + z + Math.sin(yy * .024 + sm * 9 + k * .1) * 5, y + yy); } g.stroke(); }
      if (faccia) { [-1, 1].forEach(function (s) { g.fillStyle = "rgba(9,2,2,.86)"; g.beginPath(); g.ellipse(cx + s * e, cy, 6.6, 8.6, s * .2, 0, TAU); g.fill(); g.strokeStyle = "rgba(160,84,48,.30)"; g.stroke(); }); g.fillStyle = "rgba(9,2,2,.74)"; g.beginPath(); g.ellipse(cx + (sm - .7) * 5, cy + 40, 8 + sm * 5, 13 + (sm - .4) * 18, 0, 0, TAU); g.fill(); }
      g.restore(); g.strokeStyle = "rgba(255,196,150,.12)"; g.lineWidth = 1.4; g.strokeRect(x + 11, y + 11, W - 22, A - 22); g.strokeStyle = "rgba(0,0,0,.5)"; g.strokeRect(x + 13, y + 13, W - 26, A - 26);
    }
    g.fillStyle = "#0a0403"; g.fillRect(0, f - 34, w + 2, 34); g.fillStyle = "rgba(255,190,140,.12)"; g.fillRect(0, f - 34, w + 2, 2);
  }

  /* ---- il soffitto: cassettoni che scappano verso chi guarda ---- */
  function soffitto(ctx, cam, L) {
    var x0 = cam.x - 40, x1 = cam.x + cam.w + 40, mx = cam.x + cam.w / 2, p = L / Math.round(L / 187), x, g = ctx.createLinearGradient(0, -20, 0, CEIL); g.addColorStop(0, "#020101"); g.addColorStop(1, "#1d1110"); ctx.fillStyle = g; ctx.fillRect(x0, -90, x1 - x0, CEIL + 92);
    ctx.lineWidth = 9; ctx.strokeStyle = "#0b0605"; ctx.beginPath(); for (x = Math.floor(x0 / p) * p - p; x < x1 + p; x += p) { ctx.moveTo(x, CEIL); ctx.lineTo(mx + (x - mx) * 1.5, -80); } ctx.stroke(); ctx.lineWidth = 1.5; ctx.strokeStyle = "rgba(255,180,150,.10)"; ctx.stroke(); ctx.fillStyle = "#0b0605"; ctx.fillRect(x0, 22, x1 - x0, 7); ctx.fillStyle = "rgba(255,180,150,.07)"; ctx.fillRect(x0, 29, x1 - x0, 1.5);
  }

  /* ---- il pavimento a scacchi, in prospettiva, con la guida rossa */
  var RIGHE = [0, 9, 22, 41, 68, 108];
  function pavimento(ctx, cam, L, f) {
    var x0 = cam.x - 60, x1 = cam.x + cam.w + 60, mx = cam.x + cam.w / 2, p = L / (2 * Math.round(L / 176)), g = ctx.createLinearGradient(0, f, 0, f + 116), r, x; g.addColorStop(0, "#0d0707"); g.addColorStop(1, "#040202"); ctx.fillStyle = g; ctx.fillRect(x0, f, x1 - x0, 260);
    function px(v, d) { return mx + (v - mx) * (1 + d / 118); }
    ctx.fillStyle = "rgba(170,146,122,.30)"; ctx.beginPath(); for (r = 0; r < 5; r++) { var a = RIGHE[r], b = RIGHE[r + 1], i0 = Math.floor((mx - (mx - x0) / (1 + a / 118)) / p) - 1, i1 = Math.ceil((mx + (x1 - mx) / (1 + a / 118)) / p) + 1; for (var i = i0; i <= i1; i++) { if ((((i + r) % 2) + 2) % 2) continue; x = i * p; ctx.moveTo(px(x, a), f + a); ctx.lineTo(px(x + p, a), f + a); ctx.lineTo(px(x + p, b), f + b); ctx.lineTo(px(x, b), f + b); ctx.closePath(); } } ctx.fill();
    g = ctx.createLinearGradient(0, f + 14, 0, f + 84); g.addColorStop(0, "rgba(70,8,12,.93)"); g.addColorStop(1, "rgba(112,14,20,.93)"); ctx.fillStyle = g; ctx.fillRect(x0, f + 16, x1 - x0, 66); ctx.fillStyle = "rgba(214,150,84,.42)"; ctx.fillRect(x0, f + 20, x1 - x0, 1.6); ctx.fillRect(x0, f + 74, x1 - x0, 2.6);
    g = ctx.createLinearGradient(0, f, 0, f + 30); g.addColorStop(0, "rgba(0,0,0,.8)"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(x0, f, x1 - x0, 30);
  }

  /* ---- la gente che si vede solo per terra ----------------------- */
  function riflessi(ctx, cam, L, f, t, rb, fermo) {
    var p = L / Math.round(L / 410), i0 = Math.floor((cam.x - 200) / p), i1 = Math.ceil((cam.x + cam.w + 200) / p), i, n = Math.round(L / p); ctx.save(); ctx.beginPath(); ctx.rect(cam.x - 60, f + 1, cam.w + 120, 130); ctx.clip();
    for (i = i0; i <= i1; i++) { var c = ((i % n) + n) % n, s = h(c * 3.3); if (s < .34) continue; var x = i * p + s * 160, d = rb ? dist(rb.x, x, L) : 900, a = .50 * liscio(60, 260, Math.abs(d)) * (.75 + .25 * Math.sin(t * .8 + c)); if (a < .02) continue;
      var chi = fra(d / 260, -1, 1) * .20 * fermo + Math.sin(t * .6 + c * 2) * .02, al = 1 + (s - .5) * .3; ctx.save(); ctx.translate(x, f + 1); ctx.scale(1, -1); ctx.transform(1, 0, -chi, 1, 0, 0); ctx.scale(al, -al * .62); ctx.scale(1, -1); ctx.globalAlpha = a; ctx.fillStyle = "#020101"; ctx.beginPath(); ctx.moveTo(-17, 0); ctx.lineTo(-20, -96); ctx.bezierCurveTo(-30, -140, -26, -160, -8, -166); ctx.lineTo(8, -166); ctx.bezierCurveTo(26, -160, 30, -140, 20, -96); ctx.lineTo(17, 0); ctx.closePath(); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, -188, 13, 18, 0, 0, TAU); ctx.fill();
      ctx.globalAlpha = a * (.5 + fermo); ctx.fillStyle = "#e9dccb"; var ox = fra(d / 200, -1, 1) * 4; ctx.beginPath(); ctx.arc(ox - 4.4, -189, 1.9, 0, TAU); ctx.arc(ox + 4.4, -189, 1.9, 0, TAU); ctx.fill(); ctx.restore(); }
    ctx.restore();
  }

  /* ---- gli occhi della carta: si aprono quando ti fermi ---------- */
  var fermoDa = 0, primaX = null, primaT = 0, fermo = 0, schiocco = 0;
  function aperti(ctx, cam, L, t, rb) {
    if (!rb) return; var n = Math.round(L / DX), c0 = Math.floor(cam.x / DX) - 1, c1 = Math.ceil((cam.x + cam.w) / DX) + 1, c, r, righe = Math.floor((P.f - 236 - ORLO - 90) / DY) + 1;
    for (c = c0; c <= c1; c++) for (r = 0; r < righe; r++) {
      var k = ((c % n) + n) % n, s = h(k * 5.1 + r * 17.3); if (s > .30) continue; var o = P.occhioA(c, r), dx = dist(rb.x, o.x, L), dy = P.f - 60 - o.y, d = Math.sqrt(dx * dx + dy * dy), a = Math.max(liscio(.25 + s * 2.2, .5 + s * 2.4, fermoDa / 2.2 - d / 1500), s < .035 ? 1 : 0) * (d < 1000 ? 1 : 0); if (a <= .02) continue;
      if (((t * .21 + s * 31) % 1) < .022) a *= .1; var X = o.x, Y = o.y - 2, R = 19, ap = R * .62 * a;
      ctx.fillStyle = "#1a0506"; ctx.beginPath(); ctx.ellipse(X, Y, R + 3, ap + 3.4, 0, 0, TAU); ctx.fill(); ctx.save(); ctx.beginPath(); ctx.moveTo(X - R, Y); ctx.quadraticCurveTo(X, Y - ap * 2, X + R, Y); ctx.quadraticCurveTo(X, Y + ap * 2, X - R, Y); ctx.closePath(); ctx.clip(); ctx.fillStyle = "#d9cbb4"; ctx.fillRect(X - R, Y - R, R * 2, R * 2);
      var ix = X + dx / d * 8, iy = Y + dy / d * 5; ctx.fillStyle = "#7d1512"; ctx.beginPath(); ctx.arc(ix, iy, 8.4, 0, TAU); ctx.fill(); ctx.fillStyle = "#070203"; ctx.beginPath(); ctx.arc(ix, iy, 4.2, 0, TAU); ctx.fill(); ctx.fillStyle = "rgba(255,250,240,.9)"; ctx.fillRect(ix - 3.6, iy - 4, 2.4, 2.4); ctx.fillStyle = "rgba(20,4,4,.45)"; ctx.fillRect(X - R, Y - R, R * 2, R - ap * .55); ctx.restore();
    }
  }

  /* ---- chi preme da dietro la carta ------------------------------- */
  function bozza(ctx, x, y, rx, ry, forza, luce) { var g = ctx.createRadialGradient(x - rx * .3, y - ry * .35, 0, x, y, 1); g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1); ctx.save(); ctx.translate(x, y); ctx.scale(rx, ry); g.addColorStop(0, luce ? "rgba(255,176,140," + forza + ")" : "rgba(6,0,1," + forza + ")"); g.addColorStop(.55, luce ? "rgba(220,110,86," + forza * .45 + ")" : "rgba(6,0,1," + forza * .6 + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore(); }
  var dietro = { x: null };
  function preme(ctx, cam, L, t, rb, dt) {
    if (!rb) return; var ciclo = 31, u = (t + 9) % ciclo, a = liscio(0, 1.6, u) * (1 - liscio(8.5, 10, u)); if (a <= .01) { dietro.x = null; return; }
    if (dietro.x == null) dietro.x = rb.x - (rb.dir >= 0 ? 1 : -1) * 260; var m = dist(rb.x - (rb.dir >= 0 ? 1 : -1) * 95, dietro.x, L); dietro.x += m * Math.min(1, dt * 1.1); var x = dietro.x + Math.round((cam.x + cam.w / 2 - dietro.x) / L) * L, y = P.f - 330 + Math.sin(t * .9) * 8, v = Math.sin(t * 1.7) * 3, b = .55 + .45 * Math.sin(t * 1.25);
    bozza(ctx, x, y + 6, 92, 120, .50 * a, false); bozza(ctx, x - 10, y - 26, 56, 62, .34 * a, true); bozza(ctx, x - 4, y + 4, 17, 34, .30 * a, true);
    [-1, 1].forEach(function (s) { bozza(ctx, x + s * 24 + v, y - 14, 19, 16, .84 * a, false); bozza(ctx, x + s * 32, y + 14, 20, 15, .22 * a, true); }); bozza(ctx, x + v * .6, y + 56, 19 + b * 4, 14 + b * 17, .92 * a, false); bozza(ctx, x, y + 90, 34, 15, .26 * a, true);
    [-1, 1].forEach(function (s, j) { var mx = x + s * 128, my = y + 26 + (j ? 34 : 0) + Math.sin(t * 1.3 + j * 2) * 9; bozza(ctx, mx, my + 8, 34, 38, .46 * a, false); bozza(ctx, mx - 3, my, 23, 25, .32 * a, true); for (var q = -2; q <= 2; q++) { var an = q * .30 + s * .1; bozza(ctx, mx + Math.sin(an) * 44, my - Math.cos(an) * (Math.abs(q) === 2 ? 34 : 47), 8, 19, .34 * a, true); bozza(ctx, mx + Math.sin(an) * 44 + 7, my - Math.cos(an) * 44 + 4, 5, 17, .42 * a, false); } });
  }

  /* ---- i ritratti: un signore senza faccia, che si gira ----------- */
  function ritratti(ctx, room, cam, L, t, rb) {
    var d0 = M.WORLD.hubDoorX, mir = M.WORLD.hubMirror, giri = M.WORLD.loopShifts(room, cam) || [0], i, m, j; for (i = 0; i < 7; i++) for (m = 0; m < 2; m++) for (j = 0; j < giri.length; j++) {
      var W = 74, x = d0(i) + 566; if (m) x = mir(x, W); x += giri[j]; if (x + W < cam.x - 30 || x > cam.x + cam.w + 30) continue; var y = 430 + (i * 37 % 60), A = 98, cx = x + W / 2, cy = y + A / 2, s = h(i * 3 + m * 11), d = rb ? dist(rb.x, cx, L) : 0, g = fra(d / 420, -1, 1), sto = Math.sin(t * .5 + i) * .02;
      ctx.save(); ctx.translate(cx, cy); ctx.rotate(sto + (s - .5) * .09); ctx.fillStyle = "rgba(0,0,0,.55)"; ctx.beginPath(); ctx.ellipse(7, 11, W / 2 + 9, A / 2 + 9, 0, 0, TAU); ctx.fill(); var gr = ctx.createLinearGradient(-W / 2, -A / 2, W / 2, A / 2); gr.addColorStop(0, "#c89a52"); gr.addColorStop(.4, "#5a3a18"); gr.addColorStop(.7, "#a87a3a"); gr.addColorStop(1, "#2a1808"); ctx.fillStyle = gr; ctx.beginPath(); ctx.ellipse(0, 0, W / 2 + 8, A / 2 + 8, 0, 0, TAU); ctx.fill(); ctx.beginPath(); ctx.ellipse(0, 0, W / 2, A / 2, 0, 0, TAU); ctx.fillStyle = "#1b1512"; ctx.fill(); ctx.clip();
      gr = ctx.createRadialGradient(0, -8, 4, 0, 0, 60); gr.addColorStop(0, "#5c4c3a"); gr.addColorStop(1, "#0d0908"); ctx.fillStyle = gr; ctx.fillRect(-60, -70, 120, 140); ctx.fillStyle = s > .5 ? "#0b0a0c" : "#30100f"; ctx.beginPath(); ctx.moveTo(-40, 60); ctx.bezierCurveTo(-34, 20, -20, 20, -8, 16); ctx.lineTo(8, 16); ctx.bezierCurveTo(20, 20, 34, 20, 40, 60); ctx.fill(); ctx.fillStyle = "#cfc3ae"; ctx.beginPath(); ctx.moveTo(-8, 16); ctx.lineTo(0, 34); ctx.lineTo(8, 16); ctx.fill();
      ctx.fillStyle = "#a89478"; ctx.fillRect(-6, 4, 12, 15); ctx.fillStyle = "#c0ab8c"; ctx.beginPath(); ctx.ellipse(g * 3, -8, 16, 21, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#1a100b"; ctx.beginPath(); ctx.ellipse(g * -2, -21, 17.5, 12, 0, 0, TAU); ctx.fill();
      /* al posto della faccia: pelle strofinata via, e un buco che si apre se ti avvicini */
      var vic = 1 - liscio(110, 330, Math.abs(d)); for (var q = 0; q < 7; q++) { ctx.fillStyle = q % 2 ? "rgba(96,70,50,.35)" : "rgba(226,206,176,.30)"; ctx.beginPath(); ctx.ellipse(g * 9 + Math.sin(q * 2.1 + t * .3) * 5, -9 + (q - 3) * 4, 13 - Math.abs(q - 3) * 2, 2.6, .3 + s, 0, TAU); ctx.fill(); } if (vic > .02) { ctx.fillStyle = "#050202"; ctx.beginPath(); ctx.ellipse(g * 9, -4, 7 * vic + 2, 13 * vic, 0, 0, TAU); ctx.fill(); }
      ctx.fillStyle = "rgba(255,240,210,.07)"; ctx.beginPath(); ctx.ellipse(-14, -24, 30, 16, -.6, 0, TAU); ctx.fill(); ctx.restore();
    }
  }

  /* ---- il buio che passa ------------------------------------------- */
  var VB = 520, LB = 620;   /* svelto, e largo cosi' da una parte e dall'altra */
  P.buioX = function (t, L) { return ((t * VB + L * .42) % L + L) % L; };
  function luceA(x, t, L) { return liscio(LB * .55, LB, Math.abs(dist(x, P.buioX(t, L), L))); }
  function lampade(ctx, cam, L, t, f) {
    var p = L / Math.round(L / 340), n = Math.round(L / p), i, i0 = Math.floor(cam.x / p) - 1, i1 = Math.ceil((cam.x + cam.w) / p) + 1; for (i = i0; i <= i1; i++) {
      var c = ((i % n) + n) % n, x = i * p + 130, s = h(c * 1.7), on = luceA(x, t, L) * (s > .10 ? 1 : .08); if (on > .1 && on < .9) on *= Math.sin(t * 47 + c) > -.2 ? 1 : .15; if (h(Math.floor(t * 9) + c * 3.1) > .985) on *= .25;
      /* la lampada: un vetro a tulipano su un braccio d'ottone, testa in giu' */
      ctx.strokeStyle = "#5a3c1c"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, CEIL + 24); ctx.stroke(); ctx.fillStyle = "#8a6230"; ctx.fillRect(x - 8, CEIL + 20, 16, 8);
      if (on > .05) { ctx.save(); ctx.globalCompositeOperation = "lighter"; var g = ctx.createRadialGradient(x, CEIL + 56, 4, x, CEIL + 120, 430); g.addColorStop(0, "rgba(255,206,138," + (.42 * on).toFixed(3) + ")"); g.addColorStop(.25, "rgba(226,150,84," + (.16 * on).toFixed(3) + ")"); g.addColorStop(1, "rgba(80,20,10,0)"); ctx.fillStyle = g; ctx.fillRect(x - 430, CEIL, 860, 560); g = ctx.createRadialGradient(0, 0, 2, 0, 0, 210); g.addColorStop(0, "rgba(255,196,130," + (.16 * on).toFixed(3) + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.translate(x, f + 46); ctx.scale(1, .26); ctx.fillStyle = g; ctx.fillRect(-210, -210, 420, 420); ctx.restore(); }
      ctx.fillStyle = on > .3 ? "#ffe9c2" : on > .05 ? "#7d5a3c" : "#2c1c16"; ctx.beginPath(); ctx.moveTo(x - 11, CEIL + 28); ctx.bezierCurveTo(x - 30, CEIL + 44, x - 26, CEIL + 62, x - 34, CEIL + 76); ctx.quadraticCurveTo(x, CEIL + 68, x + 34, CEIL + 76); ctx.bezierCurveTo(x + 26, CEIL + 62, x + 30, CEIL + 44, x + 11, CEIL + 28); ctx.closePath(); ctx.fill(); ctx.strokeStyle = "rgba(70,26,14,.7)"; ctx.lineWidth = 1.4; ctx.stroke();
    }
  }
  function buio(ctx, cam, L, t, f, rb) {
    var bx = P.buioX(t, L); bx += Math.round((cam.x + cam.w / 2 - bx) / L) * L; if (bx + LB < cam.x - 50 || bx - LB > cam.x + cam.w + 50) return;
    var g = ctx.createLinearGradient(bx - LB, 0, bx + LB, 0); g.addColorStop(0, "rgba(2,0,1,0)"); g.addColorStop(.28, "rgba(2,0,1,.74)"); g.addColorStop(.72, "rgba(2,0,1,.74)"); g.addColorStop(1, "rgba(2,0,1,0)"); ctx.fillStyle = g; ctx.fillRect(bx - LB, -90, LB * 2, f + 300);
    /* quello alto: tocca il soffitto con la nuca, cammina col suo buio. Quando ti passa davanti si volta */
    var ps = t * 2.6, s = Math.sin(ps), y = f + 34, vol = rb ? 1 - liscio(80, 420, Math.abs(dist(rb.x, bx, L))) : 0, al = f - CEIL + 6; ctx.save(); ctx.translate(bx, y); ctx.fillStyle = "#000"; ctx.strokeStyle = "#000"; ctx.lineCap = "round";
    ctx.lineWidth = 17; ctx.beginPath(); ctx.moveTo(0, -al * .47); ctx.quadraticCurveTo(s * 50 + 16, -al * .24, s * 78, 0); ctx.moveTo(0, -al * .47); ctx.quadraticCurveTo(-s * 50 + 16, -al * .24, -s * 78, 0); ctx.stroke(); ctx.lineWidth = 11; ctx.beginPath(); ctx.moveTo(4, -al * .80); ctx.quadraticCurveTo(-s * 40 + 26, -al * .56, -s * 62 + 12, -al * .27); ctx.moveTo(4, -al * .80); ctx.quadraticCurveTo(s * 40 + 26, -al * .56, s * 62 + 12, -al * .27); ctx.stroke();
    ctx.lineWidth = 3.4; [-1, 1].forEach(function (q) { var hx = q * s * 62 + 12, hy = -al * .27; ctx.beginPath(); for (var j = -2; j <= 2; j++) { ctx.moveTo(hx, hy); ctx.lineTo(hx + j * 6, hy + 44 - Math.abs(j) * 5); } ctx.stroke(); });
    ctx.beginPath(); ctx.moveTo(-15, -al * .45); ctx.bezierCurveTo(-34, -al * .7, -28, -al * .82, 2, -al * .85); ctx.bezierCurveTo(34, -al * .82, 30, -al * .7, 15, -al * .45); ctx.closePath(); ctx.fill(); var hx = 34, hy = -al * .88; ctx.lineWidth = 13; ctx.beginPath(); ctx.moveTo(2, -al * .83); ctx.lineTo(hx - 6, hy + 8); ctx.stroke(); ctx.beginPath(); ctx.ellipse(hx, hy, 23, 33, .5 - vol * .3, 0, TAU); ctx.fill();
    ctx.fillStyle = "rgba(255,236,206," + (.75 + .25 * Math.sin(t * 3)).toFixed(2) + ")"; if (vol < .5) { ctx.beginPath(); ctx.arc(hx + 14, hy - 2, 2.6, 0, TAU); ctx.fill(); } else { ctx.beginPath(); ctx.arc(hx - 8, hy, 3.4, 0, TAU); ctx.arc(hx + 9, hy, 3.4, 0, TAU); ctx.fill(); ctx.beginPath(); for (var d = -4; d <= 4; d++) ctx.rect(hx + d * 3.4 - 1.3, hy + 15 - Math.abs(d) * 1.1, 2.4, 5 * vol); ctx.fill(); } ctx.restore();
    if (rb && Math.abs(dist(rb.x, bx, L)) < 60 && t - schiocco > 4) { schiocco = t; if (M.SOUND && M.SOUND.ready && M.SOUND.on && M.SOUND.flicker) M.SOUND.flicker(1); }
  }

  /* ============================================================
     IL MURO — lo chiama world.js al posto di quello di prima
     ============================================================ */
  P.muro = function (ctx, room, t, cam) {
    var L = room.loop, f = P.f = room.floorY, rb = coniglio(), w = DX * 5, i, i0 = Math.floor((cam.x - 4) / w), i1 = Math.floor((cam.x + cam.w + 4) / w), n = Math.round(L / w), dt = fra(t - primaT, 0, .1); primaT = t;
    if (rb) { if (primaX != null && Math.abs(dist(rb.x, primaX, L)) < .5) fermoDa += dt; else fermoDa = Math.max(0, fermoDa - dt * 6); fermoDa = Math.min(fermoDa, 8); primaX = rb.x; } fermo = liscio(.8, 3, fermoDa);
    soffitto(ctx, cam, L);
    for (i = i0; i <= i1; i++) { var c = pezzo(ctx, "carta" + f + ":", ((i % n) + n) % n, w, f - CEIL, carta), s = c._s, q, Q = 10, lw = w / Q; for (q = 0; q < Q; q++) { var x = i * w + q * lw, r = 1 + .0075 * Math.sin(t * .85 + (x % L) / L * TAU * 26); ctx.drawImage(c, q * lw * s, 0, (lw + 1) * s, c.height, x, CEIL, lw + 1, (f - CEIL) * r); } }   /* il respiro: a strisce, mezzo punto percentuale */
    aperti(ctx, cam, L, t, rb); preme(ctx, cam, L, t, rb, dt); ritratti(ctx, room, cam, L, t, rb); pavimento(ctx, cam, L, f); riflessi(ctx, cam, L, f, t, rb, fermo); lampade(ctx, cam, L, t, f);
  };
  P.davanti = function (ctx, room, t, cam) { buio(ctx, cam, room.loop, t, room.floorY, coniglio()); };

  /* ---- l'anta: socchiusa. Si apre da sola quando arrivi ----------- */
  P.anta = function (ctx, room, p, t) {
    var rb = coniglio(), d = rb ? Math.abs(dist(rb.x, p.x + p.w / 2, room.loop)) : 900, s = h(p.x * .013), ap = .16 + .05 * Math.sin(t * .6 + s * 9) + .60 * (1 - liscio(70, 260, d)), x = p.x, y = p.y, w = p.w, a = p.h, l = w * (1 - ap), sk = ap * 20, g = ctx.createLinearGradient(x, 0, x + l, 0);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, a); ctx.clip();
    /* chi sta dietro: due occhi alti nella fessura, che si tirano indietro quando arrivi */
    var chi = liscio(170, 330, d) * (s > .3 ? 1 : 0), ox = x + l + (w - l) * .5, oy = y + a * (.26 + s * .18); if (chi > .05) { ctx.fillStyle = "rgba(0,0,0," + .8 * chi + ")"; ctx.fillRect(x + l, y, w - l, a); if ((t * .19 + s * 7) % 1 > .03) { ctx.fillStyle = "rgba(238,226,204," + .9 * chi + ")"; ctx.beginPath(); ctx.ellipse(ox, oy, 5.6, 4, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#0a0202"; ctx.beginPath(); ctx.arc(ox + (rb ? fra(dist(rb.x, ox, room.loop) / 300, -1, 1) * 2.4 : 0), oy, 2.3, 0, TAU); ctx.fill(); } }
    g.addColorStop(0, "#1e0a08"); g.addColorStop(.7, "#431811"); g.addColorStop(1, "#6b2c1c"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + l, y + sk * .4); ctx.lineTo(x + l, y + a); ctx.lineTo(x, y + a); ctx.closePath(); ctx.fill();
    for (var r = 0; r < 3; r++) { var py = y + 20 + r * (a - 30) / 3, ph = (a - 30) / 3 - 16, px = x + l * .14, pw = l * .70; ctx.fillStyle = "rgba(6,1,1,.6)"; ctx.fillRect(px, py, pw, ph); ctx.fillStyle = "rgba(94,38,24,.9)"; ctx.fillRect(px + 4, py + 4, pw - 7, ph - 7); ctx.fillStyle = "rgba(255,190,150,.10)"; ctx.fillRect(px + 4, py + 4, pw - 7, 2); }
    ctx.fillStyle = "rgba(255,190,140,.28)"; ctx.fillRect(x + l - 2.4, y + sk * .4, 2.4, a); ctx.fillStyle = "#c79a4c"; ctx.beginPath(); ctx.arc(x + l - 13, y + a * .53, 6, 0, TAU); ctx.fill(); ctx.fillStyle = "rgba(255,244,214,.8)"; ctx.fillRect(x + l - 16, y + a * .53 - 4, 2.6, 2.6);
    /* le dita sul bordo */
    if (chi > .05 && s > .5) { ctx.fillStyle = "#b9a48c"; for (r = 0; r < 4; r++) { var fy = y + a * .62 + r * 10; ctx.beginPath(); ctx.ellipse(x + l - 4 * chi + (1 - chi) * 12, fy, 11, 4.2, .1, 0, TAU); ctx.fill(); ctx.strokeStyle = "rgba(40,16,10,.7)"; ctx.lineWidth = 1; ctx.stroke(); } }
    ctx.restore();
  };
})(typeof window !== "undefined" ? window : globalThis);
