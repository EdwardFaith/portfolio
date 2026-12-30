/* ============================================================
   PORTA 01 — LA SPIAGGIA ONIRICA
   LE FIGURE — chi sta sulla sabbia, disegnato controluce

   La luna è dietro al mare: di ogni figura si vede l'orlo acceso e
   il resto è inchiostro. L'ombra invece viene verso di te, lunga.
   Tutto quello che cammina cammina davvero: ginocchia, passi piantati
   in terra, stoffa che resta indietro.

     Figure.camminatore   tu
     Figure.fendente      la scia della spada
     Figure.creatura      i bagnanti, i ragni, le lumache, gli occhi
     Figure.donna         la donna dagli occhi rossi
     Figure.ospite        chi siede ai tavoli
     Figure.tavolo        i tavoli
     Figure.luogo         le cose piantate nella sabbia, in fondo
     Figure.lontani       la lumaca e il carrarmato, all'orizzonte
     Figure.relitti       il foglio delle conchiglie (una volta sola)
   ============================================================ */
(function (root) {
  "use strict";
  var SP = root.SPIAGGIA || (root.SPIAGGIA = {});
  var G = SP.Figure = { lunaX: 1236, orlo: "#7d93c4", orme: [] };
  var TAU = 6.28319, sin = Math.sin, cos = Math.cos, abs = Math.abs, min = Math.min, max = Math.max, PI = Math.PI;
  var INK = "#07080d";
  function cl(v, a, b) { return v < a ? a : v > b ? b : v; }
  function rnd(n) { var x = sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function mix(a, b, k) { return a + (b - a) * k; }
  function morb(k) { return k * k * (3 - 2 * k); }
  function foglio(w, h) { var c = root.document.createElement("canvas"); c.width = w; c.height = h; return c; }

  /* l'orlo: la stessa forma due volte, prima chiara e poi nera spostata di
     un pelo lontano dalla luna. Quello che avanza è la luce. */
  var LX = 1, K = 1;   /* da che parte sta la luna, nello spazio locale · quanto è spessa */
  function massa(c, p, ink, orlo) {
    c.fillStyle = orlo || G.orlo; c.fill(p); c.translate(-LX * .9 * K, 1.35 * K); c.fillStyle = ink || INK; c.fill(p); c.translate(LX * .9 * K, -1.35 * K);
  }
  function ramo(c, q, w, ink, orlo) {
    var i; c.lineCap = "round"; c.lineJoin = "round"; c.beginPath(); c.moveTo(q[0], q[1]); for (i = 2; i < q.length; i += 2) c.lineTo(q[i], q[i + 1]);
    c.strokeStyle = orlo || G.orlo; c.lineWidth = w; c.stroke(); c.translate(-LX * .6 * K, .8 * K); c.strokeStyle = ink || INK; c.lineWidth = max(.6, w - .5 * K); c.stroke(); c.translate(LX * .6 * K, -.8 * K);
  }
  /* il ginocchio: due ossa fra un punto e l'altro */
  function piega(ax, ay, bx, by, l1, l2, verso) {
    var dx = bx - ax, dy = by - ay, d = min(Math.sqrt(dx * dx + dy * dy) || .01, l1 + l2 - .05), a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(max(0, l1 * l1 - a * a));
    return [ax + dx / d * a + dy / d * h * verso, ay + dy / d * a - dx / d * h * verso];
  }

  /* l'ombra lunga: un foglio solo, stirato */
  var OMBRA = null;
  function ombraFoglio() {
    if (OMBRA) return OMBRA;
    var c = foglio(64, 128), x = c.getContext("2d"), i, k, g; OMBRA = c;
    for (i = 0; i < 128; i++) { k = i / 127; g = x.createLinearGradient(0, 0, 64, 0); var a = (1 - k) * (1 - k) * .72 * min(1, i / 5), w = .24 + .22 * k, s = .05 + k * .2; g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(cl(.5 - w, 0, .5), "rgba(0,0,0,0)"); g.addColorStop(cl(.5 - w + s, 0, .5), "rgba(0,0,0," + a.toFixed(3) + ")"); g.addColorStop(cl(.5 + w - s, .5, 1), "rgba(0,0,0," + a.toFixed(3) + ")"); g.addColorStop(cl(.5 + w, .5, 1), "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,0)"); x.fillStyle = g; x.fillRect(0, i, 64, 1); }
    return OMBRA;
  }
  function ombra(c, x, y, w, lung, a) {
    c.save(); c.translate(x, y); c.globalAlpha *= a == null ? 1 : a; c.transform(1, 0, cl((x - G.lunaX) / 1000, -.8, .8), 1, 0, 0); c.drawImage(ombraFoglio(), -w, -3, w * 2, lung);
    c.restore(); c.fillStyle = "rgba(0,0,0," + (.5 * (a == null ? 1 : a)).toFixed(3) + ")"; c.beginPath(); c.ellipse(x, y, w * .62, w * .2, 0, 0, TAU); c.fill();
  }
  G.ombra = ombra;
  function alone(c, x, y, r, col, a) {
    var g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, "rgba(" + col + "," + a.toFixed(3) + ")"); g.addColorStop(.4, "rgba(" + col + "," + (a * .28).toFixed(3) + ")"); g.addColorStop(1, "rgba(" + col + ",0)");
    c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  }

  /* ============================================================
     LE IMPRONTE — restano, e poi il vento le chiude
     ============================================================ */
  G.orma = function (x, y, f, t) { G.orme.push({ x: x, y: y, f: f, t: t }); if (G.orme.length > 80) G.orme.shift(); };
  G.disegnaOrme = function (c, t) {
    for (var i = G.orme.length - 1; i >= 0; i--) {
      var o = G.orme[i], k = 1 - (t - o.t) / 16; if (k <= 0 || k > 1.01) { G.orme.splice(i, 1); continue; }
      k = min(1, k * 2.2); c.fillStyle = "rgba(0,0,0," + (.40 * k).toFixed(3) + ")"; c.beginPath(); c.ellipse(o.x, o.y, 5.4, 2.5, o.f * .12, 0, TAU); c.fill();
      c.strokeStyle = "rgba(150,168,214," + (.20 * k).toFixed(3) + ")"; c.lineWidth = 1; c.beginPath(); c.ellipse(o.x, o.y + .7, 5.7, 2.7, o.f * .12, .2, PI - .2); c.stroke();
    }
  };

  /* ============================================================
     TU — il cappotto, la lanterna, la benda chiara al collo
     ============================================================ */
  var P = { x: null, y: 0, t: 0, vx: 0, vy: 0, b: [], passo: 0 };
  function sciarpa(x, y, t) {
    var dt = cl(t - P.t, 0, .05), i, q, n = 9, L = 5.6; P.t = t;
    if (P.x == null || abs(x - P.x) + abs(y - P.y) > 160 || !P.b.length) { P.b = []; for (i = 0; i < n; i++) P.b.push({ x: x - i * 2, y: y + i * 4, ox: x - i * 2, oy: y + i * 4 }); P.vx = P.vy = 0; }
    else if (dt > .001) { P.vx = mix(P.vx, (x - P.x) / dt, min(1, dt * 9)); P.vy = mix(P.vy, (y - P.y) / dt, min(1, dt * 9)); }
    P.x = x; P.y = y; P.b[0].x = x; P.b[0].y = y;
    if (dt > .001) for (i = 1; i < n; i++) { q = P.b[i]; var vx = (q.x - q.ox) * .86, vy = (q.y - q.oy) * .86; q.ox = q.x; q.oy = q.y; q.x += vx + (-46 + 30 * sin(t * 2.3 + i * .55)) * dt * 2.2; q.y += vy + (62 + 46 * sin(t * 3.1 - i * .7)) * dt * 1.6; }
    for (var k = 0; k < 3; k++) for (i = 1; i < n; i++) { var a = P.b[i - 1], b = P.b[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.sqrt(dx * dx + dy * dy) || .01; b.x = a.x + dx / d * L; b.y = a.y + dy / d * L; }
  }
  G.camminatore = function (c, x, y, t, o) {
    o = o || {}; var f = o.face || 1, w = o.walk || 0, m = !!o.moving, S = 1.14, i, k, fantasma = !!o.fantasma;
    LX = (x < G.lunaX ? 1 : -1); K = 1;
    var bob = m ? abs(cos(w)) * 2.6 : sin(t * 1.7) * .7, ink = o.hurt ? "#4a0f10" : INK, orlo = o.hurt ? "#ff8a76" : (o.orlo || G.orlo), da = o.scatto || 0;
    c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha;
    if (!fantasma) {
      ombra(c, x, y, 17, 112); sciarpa(x - f * 3, y - 51 * S - bob, t);
      if (m) { k = Math.floor(w / PI); if (k !== P.passo) { P.passo = k; G.orma(x + (k % 2 ? 5 : -5), y + (k % 2 ? 1 : -1), f, t); if (G.suPasso) G.suPasso(x, y); } }
    }
    var ten = cl(-P.vx * .032, -9, 9), pen = cl(P.vx * .0007, -.16, .16) + da * f * .34;
    c.translate(x, y); c.scale(S, S); c.rotate(0);
    /* la gamba dietro, il braccio con la lanterna, la benda */
    function gamba(ph, s) { var fx = m ? sin(ph) * 11 * f : s * 4.2, fy = m ? -max(0, cos(ph)) * 6.5 : 0, g = piega(s * 2.6, -27 - bob, fx, fy - 1.6, 14.6, 14.2, -f); ramo(c, [s * 2.6, -27 - bob, g[0], g[1], fx, fy - 2], 5.2, ink, orlo); ramo(c, [fx - f * 1.4, fy - 1.6, fx + f * 5, fy - 1.2], 3.8, ink, orlo); }
    gamba(w + PI, -f);
    c.save(); c.translate(0, -27 - bob); c.rotate(pen); c.translate(0, 27 + bob);
    var lx = -f * 15 + ten * .7, ly = -29 - bob + (m ? sin(w * 2) * 1.4 : 0), gl = sin(t * 2.4) * .10 + ten * .03;
    ramo(c, [-f * 6, -47 - bob, -f * 12 + ten * .3, -38 - bob, lx, ly], 4.2, ink, orlo);
    if (!fantasma) {
      c.save(); c.translate(lx, ly); c.rotate(gl); c.strokeStyle = "#3b3324"; c.lineWidth = 1; c.beginPath(); c.arc(0, 3, 3.2, PI, TAU); c.stroke();
      c.fillStyle = "#15110b"; c.fillRect(-4, 3, 8, 2); c.fillRect(-4, 13.5, 8, 2.2); k = .86 + .14 * sin(t * 11) * sin(t * 7.3);
      c.fillStyle = "rgba(255,196,112," + (.78 * k).toFixed(3) + ")"; c.fillRect(-3.1, 5, 6.2, 8.5); c.fillStyle = "#fff3d2"; c.beginPath(); c.ellipse(0, 9.6, 1.3, 2.7 * k, 0, 0, TAU); c.fill(); c.strokeStyle = "#15110b"; c.lineWidth = .9; c.strokeRect(-3.3, 5, 6.6, 8.5); c.restore();
      c.save(); c.globalCompositeOperation = "lighter"; alone(c, lx, ly + 9, 34, "255,184,104", .20 * k); c.restore();
    }
    /* il cappotto, con l'orlo sfrangiato */
    var p = new Path2D(), h0 = -11 - bob * .4, on = function (j) { return sin(t * 3.4 + j * 1.9) * 1.1 + (m ? sin(w * 2 + j) * 1.2 : 0); };
    p.moveTo(-9.5, -50 - bob); p.bezierCurveTo(-13, -40 - bob, -13.5 + ten * .4, -26, -16 + ten, h0 + on(0));
    for (i = 1; i <= 7; i++) p.lineTo(-16 + ten + i * 4.4, h0 + (i % 2 ? -4.2 : 1.4) + on(i));
    p.bezierCurveTo(13.5 + ten * .4, -26, 13, -40 - bob, 9.5, -50 - bob); p.closePath(); massa(c, p, ink, orlo);
    c.strokeStyle = "rgba(125,147,196,.20)"; c.lineWidth = .9; c.beginPath(); for (i = 0; i < 3; i++) { c.moveTo(-5 + i * 5, -44 - bob); c.quadraticCurveTo(-6 + i * 6, -28, -7.5 + i * 7.5 + ten * .8, h0 - 4); } c.stroke();
    /* il cappuccio: dentro non c'è niente, tranne un occhio */
    var tx = -f * 11 + ten * .9, q = new Path2D(); q.moveTo(-9.5, -48 - bob); q.bezierCurveTo(-13, -60 - bob, -f * 9 - 4, -73 - bob, tx, -78 - bob + abs(ten) * .3); q.bezierCurveTo(f * 2, -77 - bob, f * 11 + 1, -72 - bob, f * 10.5, -60 - bob); q.bezierCurveTo(f * 10, -53 - bob, 11, -50 - bob, 9.5, -47 - bob); q.closePath(); massa(c, q, ink, orlo);
    c.fillStyle = "#010103"; c.beginPath(); c.ellipse(f * 4.2, -60.5 - bob, 6, 7.8, f * .08, 0, TAU); c.fill();
    var ba = (t * .23) % 1 < .028 ? .12 : 1; c.fillStyle = "#fff1d4"; c.beginPath(); c.ellipse(f * 5.6, -61 - bob, 2, 2.3 * ba, 0, 0, TAU); c.fill(); c.fillStyle = "#08060a"; c.beginPath(); c.arc(f * 6.1, -61 - bob, .8 * ba, 0, TAU); c.fill();
    c.restore(); gamba(w, f); c.restore();
    /* la benda, nello spazio del mondo */
    if (!fantasma) {
      c.save(); if (o.alpha != null) c.globalAlpha *= o.alpha; c.lineCap = "round"; c.lineJoin = "round";
      for (k = 0; k < 2; k++) for (i = 1; i < P.b.length; i++) { c.strokeStyle = k ? (o.hurt ? "#e8a294" : "#b6b1ac") : "#1a1a22"; c.lineWidth = (k ? 4.6 : 6.4) * (1 - i / (P.b.length + 3)); c.beginPath(); c.moveTo(P.b[i - 1].x, P.b[i - 1].y); c.lineTo(P.b[i].x, P.b[i].y); c.stroke(); }
      c.strokeStyle = o.hurt ? "#e8a294" : "#b6b1ac"; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 8, y - 51 * S - bob); c.quadraticCurveTo(x, y - 48 * S - bob, x + 8, y - 51 * S - bob); c.stroke(); c.restore();
    }
    if (o.spada) spada(c, x, y, bob * S, f, o.spada, orlo, t);
  };

  /* la spada: a riposo pende, quando meni gira davvero da un capo all'altro dell'arco */
  function spada(c, x, y, bob, f, s, orlo, t) {
    var k = s.prog || 0, su = k > 0 ? sin(min(1, k) * PI) : 0, a = k > 0 ? s.ang + s.verso * (-s.meta + 2 * s.meta * (1 - Math.pow(1 - min(1, k * 1.12), 2.6))) : s.ang + sin(t * 1.7) * .03;
    var sx = x + f * 4, sy = y - 50 - bob, mx = sx + cos(a) * (15 + su * 6), my = sy + sin(a) * (14 + su * 6), L = 54 + su * 22, col = s.col || "214,230,255";
    ramo(c, [sx, sy, (sx + mx) / 2 - sin(a) * 2, (sy + my) / 2 + 3, mx, my], 5, INK, orlo);
    c.save(); c.translate(mx, my); c.rotate(a);
    c.globalCompositeOperation = "lighter"; c.strokeStyle = "rgba(" + col + "," + (.10 + su * .22).toFixed(3) + ")"; c.lineWidth = 8 + su * 7; c.lineCap = "round"; c.beginPath(); c.moveTo(6, 0); c.lineTo(L - 4, 0); c.stroke(); c.globalCompositeOperation = "source-over";
    var g = c.createLinearGradient(0, 0, L, 0); g.addColorStop(0, "#5a6684"); g.addColorStop(.5, "rgb(" + col + ")"); g.addColorStop(1, "#ffffff");
    c.fillStyle = g; c.beginPath(); c.moveTo(4, -2.3); c.lineTo(L - 9, -1.7); c.lineTo(L, .4); c.lineTo(L - 9, 1.5); c.lineTo(4, 2.1); c.closePath(); c.fill(); c.strokeStyle = "rgba(18,24,40,.55)"; c.lineWidth = .8; c.beginPath(); c.moveTo(5, .2); c.lineTo(L - 12, .1); c.stroke();
    c.fillStyle = "#2a2430"; c.fillRect(-6, -1.6, 9, 3.2); c.fillStyle = "#8c7a58"; c.fillRect(2, -6, 2.4, 12); c.beginPath(); c.arc(-7, 0, 2.1, 0, TAU); c.fill(); c.restore();
  }
  G.fendente = function (c, p, k, s) {
    var n = 18, i, giro = 1 - Math.pow(1 - min(1, k * 1.12), 2.6), a1 = s.ang + s.verso * (-s.meta + 2 * s.meta * giro), co = min(giro * 2 * s.meta, s.giro ? 3.6 : 1.9), R = s.lungo - 4, sv = 1 - max(0, k - .55) / .45, col = s.col || "196,220,255";
    c.save(); c.translate(p.x, p.y - 38); c.scale(1, .86); c.globalCompositeOperation = "lighter";
    for (i = 0; i < n; i++) { var u = i / n, v = (i + 1) / n, b0 = a1 - s.verso * co * (1 - u), b1 = a1 - s.verso * co * (1 - v), r0 = R * (.95 - .45 * u); c.fillStyle = "rgba(" + col + "," + (v * v * .62 * sv).toFixed(3) + ")"; c.beginPath(); c.arc(0, 0, R - (1 - u) * 9, b0, b1, s.verso < 0); c.arc(0, 0, r0, b1, b0, s.verso > 0); c.closePath(); c.fill(); }
    c.strokeStyle = "rgba(255,255,255," + (.85 * sv).toFixed(3) + ")"; c.lineWidth = 2.2; c.lineCap = "round"; c.beginPath(); c.arc(0, 0, R - 2, a1 - s.verso * co * .62, a1, s.verso < 0); c.stroke(); c.restore();
  };

  /* ============================================================
     LE CREATURE
     ============================================================ */
  function occhi(c, x, y, d, r, col, batte) { c.fillStyle = col; c.beginPath(); c.ellipse(x - d, y, r, r * 1.25 * batte, 0, 0, TAU); c.ellipse(x + d * .9, y, r * .92, r * 1.15 * batte, 0, 0, TAU); c.fill(); }
  function denti(c, x, y, n, w, h) { c.fillStyle = "#120406"; c.beginPath(); c.ellipse(x, y, n * w * .56 + 1, h * .9 + .8, 0, 0, TAU); c.fill(); c.fillStyle = "#d9d2c2"; for (var i = 0; i < n; i++) { var u = (i + .5) / n * 2 - 1, k = Math.sqrt(1 - u * u * .8); c.fillRect(x + u * n * w * .5 - w * .42, y - h * k * .85, w * .84, h * k * .8); c.fillRect(x + u * n * w * .5 - w * .42, y + h * k * .1, w * .84, h * k * .7); } }

  /* il bagnante lungo: costume a righe, braccia che arrivano in terra */
  function alta(c, e, t, L) {
    var ph = e.ph, b = abs(cos(ph)) * 1.8, br = L.vic, i, s, f = L.f, y0 = -58 - b;
    c.save(); c.rotate(sin(t * 1.7 + e.seed) * .05);
    for (s = -1; s < 2; s += 2) { var q = ph + (s > 0 ? 0 : PI), fx = s * 3.4 + sin(q) * 9.5 * f, fy = -max(0, cos(q)) * 6, g = piega(s * 2.6, -31 - b, fx, fy - 1, 17, 16.5, -f); ramo(c, [s * 2.6, -31 - b, g[0], g[1], fx, fy - 1.4, fx + f * 5.5, fy - .8], 3.4, L.ink); }
    function braccio(s) { var hx = mix(s * 11 + sin(ph + s) * 5, f * (25 + s * 2), br), hy = mix(-13 + cos(ph * .5 + s) * 2, -50 + s * 5 + sin(t * 7 + s) * 3, br), g = piega(s * 7, y0 + 3, hx, hy, 23, 24, s * (br > .5 ? -f * s : 1)); ramo(c, [s * 7, y0 + 3, g[0], g[1], hx, hy], 2.8, L.ink); c.strokeStyle = G.orlo; c.lineWidth = 1.15; c.beginPath(); for (i = -1; i < 3; i++) { var an = br > .5 ? (f > 0 ? 0 : PI) + i * .28 : PI / 2 + i * .22 - s * .1; c.moveTo(hx, hy); c.lineTo(hx + cos(an) * 6.5, hy + sin(an) * 6.5); } c.stroke(); }
    braccio(-1);
    var p = new Path2D(); p.moveTo(-8, y0); p.bezierCurveTo(-7.5, y0 + 10, -4, -40, -5.6, -27 - b); p.lineTo(5.6, -27 - b); p.bezierCurveTo(4, -40, 7.5, y0 + 10, 8, y0); p.quadraticCurveTo(0, y0 - 4.5, -8, y0); p.closePath(); massa(c, p, L.ink);
    c.save(); c.clip(p); c.fillStyle = L.lampo ? "#fff" : "rgba(186,190,206,.40)"; for (i = 1; i < 6; i++) c.fillRect(-10, y0 + 4.4 + i * 5, 20, 2.3); c.restore();
    if (L.boss) { /* il custode: il cilindro, le chiavi, un orologio senza lancette nel petto */
      c.fillStyle = "#d8cfb6"; c.beginPath(); c.arc(0, -46 - b, 6.6, 0, TAU); c.fill(); c.strokeStyle = "#1a1410"; c.lineWidth = .7; c.beginPath(); for (i = 0; i < 12; i++) { var a = i / 12 * TAU; c.moveTo(cos(a) * 5.7, -46 - b + sin(a) * 5.7); c.lineTo(cos(a) * (i % 3 ? 4.9 : 4), -46 - b + sin(a) * (i % 3 ? 4.9 : 4)); } c.stroke(); c.strokeStyle = "#6b5a34"; c.lineWidth = 1.2; c.beginPath(); c.arc(0, -46 - b, 6.8, 0, TAU); c.stroke();
    }
    braccio(1); c.save(); c.translate(f * 1.6, y0 - 9); c.rotate(sin(t * 1.3 + e.seed * 2) * .16 + f * br * .1);
    ramo(c, [0, 8, 0, 3], 3.2, L.ink); p = new Path2D(); p.ellipse(0, -1, 6.3, 8.4, 0, 0, TAU); massa(c, p, L.ink); occhi(c, f * 1.7, -2.6, 2.5, 1.15, L.occhio, L.batte); if (br > .08) denti(c, f * 1.8, 3, 5, 1.15, 2.1 * br);
    if (L.boss) { p = new Path2D(); p.rect(-8.6, -8.6, 17.2, 1.8); p.rect(-5.6, -20, 11.2, 12); massa(c, p, L.ink); c.fillStyle = "rgba(170,60,46,.8)"; c.fillRect(-5.6, -11, 11.2, 1.7); }
    c.restore(); c.restore();
  }
  /* il bagnante largo: il salvagente a strisce, la cuffia */
  function larga(c, e, t, L) {
    var ph = e.ph, i, s, f = L.f, p; c.save(); c.rotate(sin(ph) * .085);
    for (s = -1; s < 2; s += 2) { var fy = -max(0, sin(ph) * s) * 4.5; ramo(c, [s * 7, -14, s * 8.4, fy - 2, s * 8.4 + f * 4.5, fy - 1.2], 6.4, L.ink); }
    c.lineWidth = 9; c.strokeStyle = "#1b1a20"; c.beginPath(); c.ellipse(0, -23, 22, 7.5, 0, PI, TAU); c.stroke();
    p = new Path2D(); p.moveTo(-13, -40); p.bezierCurveTo(-24, -32, -23, -12, -12, -9); p.quadraticCurveTo(0, -5, 12, -9); p.bezierCurveTo(23, -12, 24, -32, 13, -40); p.quadraticCurveTo(0, -46, -13, -40); p.closePath(); massa(c, p, L.ink);
    for (s = -1; s < 2; s += 2) { var ax = s * 27 - f * L.vic * s * 4 + f * 9 * L.vic, ay = -40 + sin(t * 6 + s) * 3 - L.vic * 5; ramo(c, [s * 15, -35, s * 23, -31, ax, ay], 5, L.ink); c.strokeStyle = G.orlo; c.lineWidth = 1.3; c.beginPath(); for (i = -1; i < 2; i++) { c.moveTo(ax, ay); c.lineTo(ax + s * 2 + i * 2.6, ay - 5); } c.stroke(); }
    c.lineWidth = 10; c.strokeStyle = G.orlo; c.beginPath(); c.ellipse(0, -23.4, 22, 7.5, 0, 0, PI); c.stroke(); c.lineWidth = 9; c.strokeStyle = "#221a1e"; c.beginPath(); c.ellipse(0, -22.6, 22, 7.5, 0, 0, PI); c.stroke();
    c.strokeStyle = L.lampo ? "#fff" : "rgba(202,190,182,.62)"; c.setLineDash([7.5, 9]); c.lineDashOffset = 3; c.lineWidth = 8.2; c.stroke(); c.setLineDash([]);
    c.save(); c.translate(f * 2, -47); c.rotate(-sin(ph) * .12); p = new Path2D(); p.ellipse(0, 0, 9, 8.4, 0, 0, TAU); massa(c, p, L.ink); c.save(); c.clip(p); c.fillStyle = "rgba(190,186,200,.26)"; c.fillRect(-10, -10, 20, 6.6); c.restore(); occhi(c, f * 2, -.4, 3, 1.35, L.occhio, L.batte); if (L.vic > .05) denti(c, f * 2, 4.6, 6, 1.4, 2 * L.vic); c.restore(); c.restore();
  }
  /* il piccolo: un secchiello in testa, la paletta in mano */
  function piccola(c, e, t, L) {
    var ph = e.ph * 1.25, b = abs(cos(ph)) * 3, s, f = L.f, p; c.save(); c.translate(0, -b); c.rotate(f * .09 + sin(ph) * .05);
    for (s = -1; s < 2; s += 2) { var q = ph + (s > 0 ? 0 : PI), fx = s * 2 + sin(q) * 7 * f, fy = -max(0, cos(q)) * 4.5 + b; ramo(c, [s * 2.2, -9, fx, fy - 1.2], 2.9, L.ink); }
    p = new Path2D(); p.moveTo(-3.6, -23); p.lineTo(-8.5, -7.5); p.quadraticCurveTo(0, -4.6, 8.5, -7.5); p.lineTo(3.6, -23); p.closePath(); massa(c, p, L.ink);
    ramo(c, [f * 4, -20, f * 10, -16 + sin(ph) * 3, f * (13 + 3 * L.vic), -21 - L.vic * 6], 2.3, L.ink); c.save(); c.translate(f * (13 + 3 * L.vic), -21 - L.vic * 6); c.rotate(f * (.5 + sin(ph) * .2)); c.strokeStyle = "#7c7468"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 4); c.lineTo(0, -8); c.stroke(); c.fillStyle = "#8f8778"; c.beginPath(); c.moveTo(-3, -8); c.lineTo(3, -8); c.lineTo(2.4, -14); c.quadraticCurveTo(0, -16.5, -2.4, -14); c.closePath(); c.fill(); c.restore();
    ramo(c, [-f * 4, -20, -f * 8, -14 - sin(ph) * 3], 2.3, L.ink);
    c.save(); c.translate(f, -29); c.rotate(sin(ph) * .10); p = new Path2D(); p.moveTo(-9.6, 7); p.lineTo(-7, -9.4); p.quadraticCurveTo(0, -11.4, 7, -9.4); p.lineTo(9.6, 7); p.quadraticCurveTo(0, 10.4, -9.6, 7); p.closePath(); massa(c, p, L.lampo ? "#fff" : "#1d1114", "#9a7d86"); c.fillStyle = "rgba(190,176,170,.24)"; c.beginPath(); c.moveTo(-10, 4.2); c.quadraticCurveTo(0, 7.6, 10, 4.2); c.lineTo(9.6, 7); c.quadraticCurveTo(0, 10.4, -9.6, 7); c.closePath(); c.fill();
    c.strokeStyle = "rgba(160,150,150,.55)"; c.lineWidth = 1; c.beginPath(); c.arc(0, 8, 9.4, .25, PI - .25); c.stroke(); occhi(c, f * 1.6, -1.2, 3, 1.35, L.occhio, L.batte); c.restore(); c.restore();
  }
  /* il ragno: zampe piantate in terra, e una maschera addormentata sulla schiena */
  function ragno(c, e, t, L) {
    var f = L.f, S = L.s, i, z, dt = L.dt, b = sin(t * 9 + e.seed) * .8, p, bx = 0, by = -17 + b;
    if (!e.zp) { e.zp = []; for (i = 0; i < 8; i++) e.zp.push({ x: e.x, y: e.y, k: 1, ax: e.x, ay: e.y, bx: e.x, by: e.y }); e.zv = 0; }
    var vx = cl((e.x - (e.zx == null ? e.x : e.zx)) / max(dt, .004), -400, 400), vy = cl((e.y - (e.zy == null ? e.y : e.zy)) / max(dt, .004), -400, 400); if (dt > .001) { e.zx = e.x; e.zy = e.y; }
    var dietro = [], davanti = [];
    for (i = 0; i < 8; i++) {
      z = e.zp[i]; var lato = i < 4 ? 1 : -1, j = i % 4, an = -1.12 + j * .72, ix = e.x + lato * cos(an) * 29 * S + vx * .05, iy = e.y + sin(an) * 14 * S + vy * .05, dx = ix - z.x, dy = iy - z.y, d = Math.sqrt(dx * dx + dy * dy);
      if (z.k >= 1 && (d > 15 * S || d > 90)) { z.k = d > 120 ? 1 : 0; z.ax = z.x; z.ay = z.y; z.bx = ix + vx * .07; z.by = iy + vy * .07; if (z.k === 1) { z.x = ix; z.y = iy; } }
      if (z.k < 1 && dt > 0) { z.k = min(1, z.k + dt * (9 + (i % 3))); z.x = mix(z.ax, z.bx, z.k); z.y = mix(z.ay, z.by, z.k); }
      var fx = (z.x - e.x) / S, fy = (z.y - e.y) / S - sin(z.k * PI) * 7, hx = bx + lato * 4 + (j - 1.5) * 1.2 * f, hy = by + 1, kx = mix(hx, fx, .48) + lato * 3, ky = min(hy, fy) - 13 - (j === 1 || j === 2 ? 3 : 0);
      (an < 0 ? dietro : davanti).push([hx, hy, kx, ky, fx, fy]);
    }
    dietro.forEach(function (q) { ramo(c, q, 2.3, L.ink); });
    if (L.boss) { c.strokeStyle = "rgba(190,200,226,.20)"; c.lineWidth = .5; c.beginPath(); for (i = 0; i < 4; i++) { c.moveTo(-f * 10, by - 8); c.quadraticCurveTo(-f * 10 + sin(t * .8 + i) * 6, by - 110, -f * 10 + (i - 1.5) * 26 + sin(t * .5 + i * 2) * 8, by - 250); } c.stroke(); }
    p = new Path2D(); p.ellipse(-f * 11, by - 4, 13, 10.6, f * .28, 0, TAU); massa(c, p, L.ink);
    c.save(); c.translate(-f * 11.5, by - 5); c.scale(f, 1); c.fillStyle = L.lampo ? "#fff" : "#8f8a90"; c.beginPath(); c.ellipse(0, 0, 6.4, 7.6, -.2, 0, TAU); c.fill(); c.strokeStyle = "#0a080c"; c.lineWidth = 1; c.beginPath(); c.arc(-2.4, -1.6, 1.7, .2, PI - .2); c.moveTo(4, -1.2); c.arc(2.4, -1.6, 1.7, .2, PI - .2); c.moveTo(-1.8, 3.6); c.quadraticCurveTo(0, 2.6 + L.vic * 3, 1.8, 3.6); c.stroke(); c.strokeStyle = "rgba(10,8,12,.6)"; c.lineWidth = .6; c.beginPath(); c.moveTo(.2, -1); c.lineTo(.6, 1.6); c.stroke(); c.restore();
    p = new Path2D(); p.ellipse(f * 3, by, 7.4, 6, 0, 0, TAU); massa(c, p, L.ink); c.fillStyle = L.occhio; c.beginPath(); for (i = 0; i < 6; i++) { var ex = f * (5.6 + (i % 3) * 1.7), ey = by - 1.8 + (i > 2 ? 2.7 : 0) - (i % 3) * .3; c.moveTo(ex + 1, ey); c.arc(ex, ey, i % 3 === 1 ? 1.15 : .8, 0, TAU); } c.fill();
    c.strokeStyle = G.orlo; c.lineWidth = 1.3; c.beginPath(); c.moveTo(f * 8.5, by + 3); c.quadraticCurveTo(f * 12, by + 6, f * 10, by + 9 + L.vic * 2); c.moveTo(f * 6.5, by + 4); c.quadraticCurveTo(f * 8.4, by + 7, f * 7, by + 10 + L.vic * 2); c.stroke();
    davanti.forEach(function (q) { ramo(c, q, 2.5, L.ink); });
  }
  /* la lumaca: dentro al guscio abita qualcuno */
  var GUSCIO = null;
  function guscio() {
    if (GUSCIO) return GUSCIO; var q = foglio(200, 200), c = q.getContext("2d"), i, a, r; GUSCIO = q; c.translate(100, 100);
    var g = c.createRadialGradient(26, -44, 6, 0, 0, 94); g.addColorStop(0, "#5b4d6c"); g.addColorStop(.35, "#2b2338"); g.addColorStop(.8, "#100d18"); g.addColorStop(1, "#08070c"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 90, 0, TAU); c.fill();
    c.lineCap = "round"; for (i = 0; i < 420; i++) { a = i / 420 * TAU * 2.9; r = 88 * Math.pow(1 - i / 440, 1.05); var x = cos(a + .6) * r, y = sin(a + .6) * r; c.fillStyle = "rgba(4,3,7," + (.10 + .16 * (1 - i / 420)).toFixed(3) + ")"; c.beginPath(); c.arc(x, y, 7 * (1 - i / 470), 0, TAU); c.fill(); }
    c.beginPath(); for (i = 0; i < 420; i++) { a = i / 420 * TAU * 2.9; r = 84 * Math.pow(1 - i / 440, 1.05); c[i ? "lineTo" : "moveTo"](cos(a + .6) * r + 2.4, sin(a + .6) * r - 3.2); } c.strokeStyle = "rgba(170,160,205,.42)"; c.lineWidth = 2.2; c.stroke();
    for (i = 0; i < 54; i++) { a = i / 54 * TAU; c.strokeStyle = "rgba(180,170,214," + (.04 + .08 * max(0, cos(a + .9))).toFixed(3) + ")"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(cos(a) * 88, sin(a) * 88); c.quadraticCurveTo(cos(a + .16) * 72, sin(a + .16) * 72, cos(a + .1) * 56, sin(a + .1) * 56); c.stroke(); }
    c.strokeStyle = "rgba(178,194,240,.9)"; c.lineWidth = 3.4; c.beginPath(); c.arc(0, 0, 88, -2.5, -.35); c.stroke(); return GUSCIO;
  }
  function finestra(c, x, y, w, h, t, k) { var chi = sin(t * .5 + k * 2.1); c.fillStyle = "#ffc77c"; c.fillRect(x - w / 2, y - h / 2, w, h); c.fillStyle = "#1a0e08"; if (chi > .1) { c.beginPath(); c.arc(x + (chi - .5) * w * .5, y - h * .02, w * .19, 0, TAU); c.fill(); c.fillRect(x + (chi - .5) * w * .5 - w * .26, y + h * .16, w * .52, h * .34); } c.fillRect(x - .35, y - h / 2, .7, h); c.fillRect(x - w / 2, y - .35, w, .7); c.strokeStyle = "#0a0609"; c.lineWidth = 1; c.strokeRect(x - w / 2, y - h / 2, w, h); }
  function lumaca(c, e, t, L) {
    var f = L.f, i, p, u = sin(t * 2.4 + e.seed), st = u * 2.2; c.save(); c.scale(f, 1); LX *= f;
    p = new Path2D(); p.moveTo(-36 - st, -1); p.quadraticCurveTo(-22, -11, -8, -12); p.lineTo(16, -13); p.bezierCurveTo(22, -14, 22, -27, 29, -29 + u); p.bezierCurveTo(38, -30 + u, 40, -17, 37, -9); p.quadraticCurveTo(38, -1, 32 + st, 0); for (i = 0; i <= 10; i++) p.lineTo(32 - i * 6.6, sin(t * 6 + i * 1.2) * .7); p.closePath(); massa(c, p, L.ink);
    c.strokeStyle = "rgba(182,232,190,.34)"; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-28, -3.6); c.quadraticCurveTo(0, -8, 26, -5.4); c.quadraticCurveTo(32, -10, 31, -20); c.stroke();
    for (i = 0; i < 2; i++) { var sx = 27 + i * 6, sy = -28 + u, tx = 24 + i * 13 + sin(t * 1.6 + i * 2) * 2.4, ty = -47 + i * 3 + cos(t * 1.9 + i) * 2, g = L.guarda; ramo(c, [sx, sy, mix(sx, tx, .5) - 1, mix(sy, ty, .5), tx, ty], 2.4, L.ink); c.fillStyle = L.lampo ? "#fff" : "#c9d8c4"; c.beginPath(); c.arc(tx, ty - 1, 3.7, 0, TAU); c.fill(); c.fillStyle = L.amore ? "#c01f55" : "#0a0c0a"; c.beginPath(); c.arc(tx + g[0] * f * 1.5, ty - 1 + g[1] * 1.5, 1.7, 0, TAU); c.fill(); }
    if (L.vic > .02) denti(c, 35.5, -12, 4, 1.3, 2.4 * L.vic);
    c.save(); c.translate(-5, -31 + u * .5); c.rotate(-.06 + u * .02); c.fillStyle = "rgba(0,0,0,.5)"; c.beginPath(); c.ellipse(2, 19, 20, 5, 0, 0, TAU); c.fill(); c.drawImage(guscio(), -24.5, -24.5, 49, 49); if (L.lampo) { c.globalAlpha *= .7; c.fillStyle = "#fff"; c.beginPath(); c.arc(0, 0, 22, 0, TAU); c.fill(); }
    else { finestra(c, 3, 5, 7.6, 9.4, t, e.seed); if (L.boss) { finestra(c, -11, -2, 5, 6.4, t, e.seed + 1); finestra(c, 9, -10, 4.6, 6, t, e.seed + 2); finestra(c, -3, -14, 4.2, 5.2, t, e.seed + 3); p = new Path2D(); p.rect(5, -34, 6, 13); p.rect(3.8, -35.6, 8.4, 2.4); massa(c, p, L.ink); c.fillStyle = "rgba(150,160,190,.16)"; for (i = 0; i < 4; i++) { var k = (t * .3 + i / 4) % 1; c.beginPath(); c.arc(8 + sin(t + i * 2) * 3 * k - k * 12, -37 - k * 26, 2 + k * 6, 0, TAU); c.fill(); } } }
    c.restore(); c.restore(); LX *= f;
  }
  /* l'occhio: una medusa che guarda */
  var BULBO = null;
  function bulbo() {
    if (BULBO) return BULBO; var q = foglio(160, 160), c = q.getContext("2d"), i, j, a, r, x, y; BULBO = q; c.translate(80, 80);
    var g = c.createRadialGradient(16, -34, 4, 0, 0, 76); g.addColorStop(0, "#f4ece2"); g.addColorStop(.45, "#c6b4ae"); g.addColorStop(.82, "#6a4a50"); g.addColorStop(1, "#241318"); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 76, 0, TAU); c.fill(); c.save(); c.clip(); c.lineCap = "round";
    for (i = 0; i < 26; i++) { a = i / 26 * TAU + rnd(i) * .2; r = 76; x = cos(a) * r; y = sin(a) * r; for (j = 0; j < 9; j++) { var nx = x - cos(a) * (5 + rnd(i * 9 + j) * 3), ny = y - sin(a) * (5 + rnd(i * 7 + j) * 3); a += (rnd(i * 13 + j * 3) - .5) * .5; c.strokeStyle = "rgba(150,14,20," + (.62 - j * .06).toFixed(3) + ")"; c.lineWidth = 2.2 - j * .2; c.beginPath(); c.moveTo(x, y); c.lineTo(nx, ny); c.stroke(); if (j === 3) { c.lineWidth = .9; c.beginPath(); c.moveTo(nx, ny); c.lineTo(nx - cos(a + .9) * 11, ny - sin(a + .9) * 11); c.stroke(); } x = nx; y = ny; } }
    c.restore(); return BULBO;
  }
  function occhio(c, e, t, L) {
    var y = -46 - (e.fly || 24), r = 20, i, j, f = L.f, g = L.guarda, pre = L.pre; c.save(); c.translate(0, y); c.rotate(sin(t * 1.9 + e.seed) * .10 + (e.dashing > 0 ? f * .25 : 0));
    for (i = 0; i < 7; i++) { var bx = (i - 3) * 4.6, L2 = 30 + rnd(i + e.seed) * 18, q = [bx, 14 - abs(i - 3) * 1.4]; for (j = 1; j < 6; j++) q.push(bx * (1 + j * .06) + sin(t * 3 + i * 1.3 - j * .8) * j * 1.5 - f * (e.dashing > 0 ? j * 6 : j * .8), 14 + L2 * j / 5 * (e.dashing > 0 ? .5 : 1)); ramo(c, q, i % 2 ? 1.7 : 2.7, L.lampo ? "#fff" : "#2a0a10", "#7a3a44"); }
    var p = new Path2D(); p.arc(0, 0, r + 1.6, 0, TAU); massa(c, p, L.ink); c.drawImage(bulbo(), -r, -r, r * 2, r * 2); if (L.lampo) { c.fillStyle = "#fff"; c.fill(p); }
    c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
    var ix = g[0] * 7 + (pre ? sin(t * 60) * .8 : 0), iy = g[1] * 6, R = 9.4, col = L.amore ? ["#ff9ac0", "#c2185b", "#4a0522"] : ["#ff8a5a", "#b3170f", "#3a0406"], G2 = c.createRadialGradient(ix, iy, 1.5, ix, iy, R); G2.addColorStop(0, col[0]); G2.addColorStop(.55, col[1]); G2.addColorStop(1, col[2]); c.fillStyle = G2; c.beginPath(); c.arc(ix, iy, R, 0, TAU); c.fill(); c.strokeStyle = "rgba(255,190,150,.35)"; c.lineWidth = .6; c.beginPath(); for (i = 0; i < 16; i++) { var a = i / 16 * TAU; c.moveTo(ix + cos(a) * 4.4, iy + sin(a) * 4.4); c.lineTo(ix + cos(a) * 8.6, iy + sin(a) * 8.6); } c.stroke();
    c.fillStyle = "#030104"; c.beginPath(); if (L.amore) cuore(c, ix, iy + .4, 2.6); else c.ellipse(ix, iy, pre ? 1.2 : 3.6 + sin(t * 1.4 + e.seed) * .5, pre ? 5.8 : 4.6, 0, 0, TAU); c.fill(); c.fillStyle = "#fff"; c.beginPath(); c.arc(ix + 3, iy - 3.6, 1.5, 0, TAU); c.fill();
    /* le palpebre */
    var ch = pre ? .34 : (1 - L.batte) * .5 + .12; c.fillStyle = L.lampo ? "#fff" : "#0c070b"; c.beginPath(); c.moveTo(-r - 2, -r - 2); c.lineTo(r + 2, -r - 2); c.lineTo(r + 2, -r + ch * r * 1.1); c.quadraticCurveTo(0, -r + ch * r * 2.3, -r - 2, -r + ch * r * 1.1); c.closePath(); c.fill(); c.beginPath(); c.moveTo(-r - 2, r + 2); c.lineTo(r + 2, r + 2); c.lineTo(r + 2, r - ch * r * .8); c.quadraticCurveTo(0, r - ch * r * 1.7, -r - 2, r - ch * r * .8); c.closePath(); c.fill(); c.restore();
    c.strokeStyle = G.orlo; c.lineWidth = 1; c.beginPath(); for (i = 0; i < 9; i++) { var an = -PI / 2 + (i - 4) * .24; c.moveTo(cos(an) * 21, sin(an) * 21); c.lineTo(cos(an + .05) * (27 + (i % 2) * 2), sin(an + .05) * (27 + (i % 2) * 2)); } c.stroke();
    if (L.boss) for (i = 0; i < 8; i++) { var o = i / 8 * TAU + t * .5, ox = cos(o) * 33, oy = sin(o) * 12 - 2; c.fillStyle = "#cdbcb4"; c.beginPath(); c.arc(ox, oy, 3.4, 0, TAU); c.fill(); c.fillStyle = "#8a120e"; c.beginPath(); c.arc(ox + g[0] * 1.2, oy + g[1], 1.7, 0, TAU); c.fill(); c.fillStyle = "#050204"; c.beginPath(); c.arc(ox + g[0] * 1.3, oy + g[1], .8, 0, TAU); c.fill(); }
    c.restore();
  }
  function cuore(c, x, y, s) { c.moveTo(x, y + s * .95); c.bezierCurveTo(x - s * 2, y - s * .5, x - s * .8, y - s * 2, x, y - s * .7); c.bezierCurveTo(x + s * .8, y - s * 2, x + s * 2, y - s * .5, x, y + s * .95); }
  G.cuore = function (c, x, y, s) { c.beginPath(); cuore(c, x, y, s); c.closePath(); };

  var DISEGNI = { ombra: alta, ragno: ragno, lumaca: lumaca, occhio: occhio };
  G.creatura = function (c, e, t, st) {
    var k = e.k, S = (k.boss && k.s) || 1.2, a = 1 - e.spawnT / (k.boss ? 1.1 : .7), p = st.p, dt; if (a <= 0) return;
    dt = e._t == null ? 0 : cl(t - e._t, 0, .05); e._t = t; if (e.tt == null) e.tt = (e.seed || 0) * 9; if (!e.frozen) e.tt += dt;
    var mx = e.x - (e._x == null ? e.x : e._x), my = e.y - (e._y == null ? e.y : e._y), d = Math.sqrt(mx * mx + my * my); if (e.ph == null) e.ph = e.seed || 0; if (d < 40 && !e.frozen) e.ph += d * .125 / S; e._x = e.x; e._y = e.y;
    var dx = p.x - e.x, dy = p.y - e.y, D = Math.sqrt(dx * dx + dy * dy) || 1, f = dx >= 0 ? 1 : -1; if (e.frozen) f = e._f || f; e._f = f;
    var amo = st.amore && !e.sciolto, vic = amo ? 0 : cl(1.25 - (D - 30 * S) / 105, 0, 1); e._v = mix(e._v || 0, vic, min(1, dt * 7 + .02));
    LX = e.x < G.lunaX ? 1 : -1; K = k.boss ? .62 : .9;
    var lampo = e.hitT > .08, L = { ink: lampo ? "#f4f0ff" : (e.enraged ? "#1c0608" : INK), lampo: lampo, occhio: amo ? "#ff9cc2" : e.frozen ? "#bfe6ff" : k.eye, batte: ((e.tt * .31 + e.seed) % 1) < .03 && !st.gelo ? .1 : 1, boss: !!k.boss, s: S, f: f, vic: e._v, dt: e.frozen ? 0 : dt, guarda: [dx / D, dy / D * .8], amore: amo, pre: e.prep > 0 || e.mira > 0 };
    c.save(); if (k.fam !== "occhio") ombra(c, e.x, e.y, k.w * .5 * S, k.top * 1.35 * S * a, a); else ombra(c, e.x, e.y, 17 * S, 60 * S, .62 * a);
    if (k.boss) { c.globalCompositeOperation = "lighter"; var ca = e.enraged ? "255,58,34" : "255,190,120"; c.save(); c.translate(e.x, e.y); c.scale(1, .36); alone(c, 0, 0, 120 + sin(t * 2) * 8, ca, .10 + .16 * min(1, e.roar || 0)); c.restore(); c.globalCompositeOperation = "source-over"; }
    c.translate(e.x, e.y); c.scale(S, S);
    /* l'affondo: prima si schiaccia e si tira indietro, poi si allunga in avanti */
    var pg = e.frozen ? 0 : e.affondo > 0 ? 1 : e.mira > 0 ? -1 : 0; e._p = mix(e._p || 0, pg, min(1, dt * (pg > 0 ? 30 : 12))); if (Math.abs(e._p) > .02) c.transform(1 - e._p * .06, 0, -cl((e.dashA == null ? dx / D : cos(e.dashA)), -1, 1) * e._p * (e._p > 0 ? .42 : .26), 1 + min(0, e._p) * .12, 0, 0);
    if (a < 1) { /* viene su dalla sabbia */
      var giu = (1 - morb(a)) * (k.top + 14); c.fillStyle = "rgba(30,26,24," + (.9 * sin(a * PI)).toFixed(3) + ")"; c.beginPath(); c.ellipse(0, 0, k.w * .62, k.w * .2, 0, 0, TAU); c.fill(); c.beginPath(); c.rect(-300, -500, 600, 502); c.clip(); c.translate(0, giu);
    }
    (k.fam === "ombra" ? (e.kind === "wide" ? larga : e.kind === "small" ? piccola : alta) : DISEGNI[k.fam])(c, e, e.tt, L);
    if (e.frozen) { /* il ghiaccio: schegge ai piedi e una pelle azzurra */
      c.globalCompositeOperation = "lighter"; var w = k.w * .6, h = k.top; for (var i = 0; i < 6; i++) { var sx = (rnd(i + e.seed) - .5) * w * 2, sh = h * (.22 + .5 * rnd(i * 3 + e.seed)), sw = 2.5 + rnd(i * 5 + e.seed) * 3; c.fillStyle = "rgba(120,190,255,.15)"; c.beginPath(); c.moveTo(sx - sw, 1); c.lineTo(sx + sw * .4, -sh); c.lineTo(sx + sw, 1); c.closePath(); c.fill(); c.strokeStyle = "rgba(190,230,255,.42)"; c.lineWidth = .8; c.beginPath(); c.moveTo(sx + sw * .4, -sh); c.lineTo(sx + sw * .1, 1); c.stroke(); }
    }
    c.restore(); K = 1;
  };

  /* ============================================================
     LA DONNA DAGLI OCCHI ROSSI
     L'orlo del vestito è già mare. I capelli stanno sott'acqua.
     ============================================================ */
  G.donna = function (c, t, o, verso, stato) {
    var x = o.x, y = o.y, i, j, p, g, re = sin(t * .75) * 1.6, H = -196 + re, ap = stato === "chiusi" ? 0 : 1, vx = cl((verso.x - x) / 300, -1, 1) * 2.4; LX = x < G.lunaX ? 1 : -1; K = 1.25;
    ombra(c, x, y + 6, 66, 190, .9); c.save(); c.translate(x, y);
    if (o.luce) { c.save(); c.globalCompositeOperation = "lighter"; alone(c, 0, -120, 170, "255,70,50", .34 + .07 * sin(t * 3.4)); c.restore(); }
    /* la pozza */
    p = new Path2D(); for (i = 0; i <= 40; i++) { var a = i / 40 * TAU, r = 1 + .10 * sin(a * 3 + t * .5) + .07 * sin(a * 7 - t * .8) + (sin(a) > 0 ? .16 * sin(a) : 0); p[i ? "lineTo" : "moveTo"](cos(a) * 92 * r, 5 + sin(a) * 23 * r); } p.closePath(); c.fillStyle = "#040407"; c.fill(p); c.strokeStyle = "rgba(196,54,44,.34)"; c.lineWidth = 1.2; c.stroke(p);
    c.save(); c.clip(p); c.globalCompositeOperation = "lighter"; for (i = 0; i < 6; i++) { c.strokeStyle = "rgba(210,46,36," + (.20 - i * .025).toFixed(3) + ")"; c.lineWidth = 1.1; var rr = ((t * .12 + i / 6) % 1); c.beginPath(); c.ellipse(0, 5, 34 + rr * 70, 8 + rr * 18, 0, 0, TAU); c.stroke(); } c.restore();
    /* i capelli, dietro */
    function ciocca(k, w, ink, or) { var q = [], a0 = -PI / 2 + (k - .5) * 3.5, L = 62 + 30 * rnd(k * 97 + 3), n = 9; for (j = 0; j <= n; j++) { var u = j / n; q.push(cos(a0 + sin(t * .33 + k * 9) * .16 * u) * (9 + L * u) + sin(t * .7 + u * 4.2 + k * 11) * 11 * u, H - 6 + sin(a0) * (9 + L * u * .85) + cos(t * .55 + u * 3.4 + k * 7) * 8 * u - u * u * 6); } ramo(c, q, w, ink, or); }
    K = .8; for (i = 0; i < 19; i++) ciocca(i / 18, 5.4 - (i % 3) * 1.3, "#050509", "#39405c"); K = 1.25;
    /* l'aureola: un orologio che non segna */
    c.save(); c.translate(vx * .4, H - 2); c.strokeStyle = "rgba(226,62,46,.62)"; c.lineWidth = 1.1; c.beginPath(); c.arc(0, 0, 37, 0, TAU); c.stroke(); c.rotate(t * .06); c.beginPath(); for (i = 0; i < 36; i++) { a = i / 36 * TAU; r = i % 3 ? 40.5 : 45; c.moveTo(cos(a) * 38.5, sin(a) * 38.5); c.lineTo(cos(a) * r, sin(a) * r); } c.stroke(); c.restore();
    /* il vestito */
    p = new Path2D(); p.moveTo(-13, -124); p.bezierCurveTo(-20, -92, -34, -48, -62, 0); for (i = 0; i <= 12; i++) p.lineTo(-62 + i * 10.33, 3 + sin(i / 12 * PI) * 9 + sin(t * .9 + i * 1.4) * 1.8); p.bezierCurveTo(34, -48, 20, -92, 13, -124); p.closePath(); massa(c, p, "#060609");
    c.save(); c.clip(p); for (i = 0; i < 11; i++) { var u = i / 10 * 2 - 1; c.strokeStyle = i % 2 ? "rgba(112,126,170,.17)" : "rgba(0,0,0,.55)"; c.lineWidth = i % 2 ? 1.6 : 4; c.beginPath(); c.moveTo(u * 10, -124); c.bezierCurveTo(u * 15, -84, u * 30 + sin(t * .7 + i) * 2, -46, u * 58 + sin(t * .9 + i) * 3, 10); c.stroke(); }
    g = c.createLinearGradient(0, 8, 0, -64); g.addColorStop(0, "rgba(190,34,26,.36)"); g.addColorStop(1, "rgba(190,34,26,0)"); c.fillStyle = g; c.fillRect(-80, -70, 160, 90); c.restore();
    p = new Path2D(); p.moveTo(-13, -122); p.bezierCurveTo(-11, -140, -20, -150, -22, -164 + re); p.quadraticCurveTo(-16, -174 + re, -5, -177 + re); p.lineTo(5, -177 + re); p.quadraticCurveTo(16, -174 + re, 22, -164 + re); p.bezierCurveTo(20, -150, 11, -140, 13, -122); p.closePath(); massa(c, p, "#07070b");
    c.strokeStyle = "rgba(112,126,170,.22)"; c.lineWidth = .9; c.beginPath(); for (i = 0; i < 9; i++) { c.moveTo(-3.4, -128 - i * 4.6); c.lineTo(3.4, -130.3 - i * 4.6); c.moveTo(3.4, -128 - i * 4.6); c.lineTo(-3.4, -130.3 - i * 4.6); } c.stroke();
    /* le braccia e le mani lunghe, giunte */
    for (i = -1; i < 2; i += 2) { ramo(c, [i * 20, -162 + re, i * 29, -136, i * 21, -112, i * 5, -106], 8, "#07070b"); }
    c.lineCap = "round"; for (i = -1; i < 2; i += 2) for (j = 0; j < 4; j++) { c.strokeStyle = "#7f7985"; c.lineWidth = 1.9; c.beginPath(); c.moveTo(i * 6, -107 + j * 1.1); c.quadraticCurveTo(-i * (1 + j), -102 + j * 2, -i * (4.6 - j * .6), -92 + j * 3.4 + sin(t * .8 + j) * .6); c.stroke(); }
    /* il collo e la faccia: niente naso, niente bocca */
    g = c.createLinearGradient(-6, 0, 6, 0); g.addColorStop(0, "#1c1a22"); g.addColorStop(.7, "#5c5763"); g.addColorStop(1, "#8b8694"); c.fillStyle = g; c.beginPath(); c.moveTo(-4, -174 + re); c.lineTo(-3.4, H + 12); c.lineTo(3.4, H + 12); c.lineTo(4.4, -174 + re); c.closePath(); c.fill();
    c.save(); c.translate(vx, H); g = c.createRadialGradient(5 * LX, -7, 2, 0, 0, 21); g.addColorStop(0, "#aca6b2"); g.addColorStop(.5, "#5d5864"); g.addColorStop(1, "#15131a"); c.fillStyle = g; c.beginPath(); c.moveTo(-11.5, -4); c.bezierCurveTo(-12, -20, 12, -20, 11.5, -4); c.bezierCurveTo(11, 8, 5, 17.5, 0, 18); c.bezierCurveTo(-5, 17.5, -11, 8, -11.5, -4); c.closePath(); c.fill();
    c.strokeStyle = "rgba(6,5,9,.9)"; c.lineWidth = 1.3; for (i = -1; i < 2; i += 2) { c.beginPath(); c.moveTo(i * 4.7 + vx * .3, 1); c.quadraticCurveTo(i * 5.6 + vx * .3, 8, i * 4.4, 15 + 2 * sin(t * .4 + i)); c.stroke(); }
    for (i = -1; i < 2; i += 2) { var pu = .8 + .2 * sin(t * 1.7 + i), ex = i * 4.7 + vx * .55; c.fillStyle = "#0a0507"; c.beginPath(); c.ellipse(ex, -1.2, 3.9, 2.9, i * .12, 0, TAU); c.fill(); if (ap) { c.fillStyle = "rgba(255," + (60 + 50 * pu | 0) + ",44,1)"; c.beginPath(); c.ellipse(ex, -1.2, 2.9, 2 * pu, i * .12, 0, TAU); c.fill(); c.fillStyle = "#fff0e6"; c.beginPath(); c.arc(ex + vx * .2, -1.3, .85, 0, TAU); c.fill(); } else { c.strokeStyle = "rgba(255,84,60,.9)"; c.lineWidth = 1.2; c.beginPath(); c.arc(ex, -2.6, 3.3, .35, PI - .35); c.stroke(); } }
    c.save(); c.globalCompositeOperation = "lighter"; for (i = -1; i < 2; i += 2) alone(c, i * 4.7, -1, 26, "255,48,32", ap ? .30 : .12); c.restore(); c.restore();
    K = .8; for (i = 0; i < 5; i++) { p = -1 + i * .5; var q = []; for (j = 0; j < 6; j++) q.push(p * 10 + p * j * 1.6 + sin(t * .8 + j * .8 + i) * j * .5 + vx * .6, H - 15 + abs(p) * 6 + j * (abs(p) > .6 ? 7 : 1.1)); if (abs(p) > .6) ramo(c, q, 4.4, "#050509", "#39405c"); } K = 1;
    p = new Path2D(); p.moveTo(-12.4 + vx, H - 3); p.bezierCurveTo(-13 + vx, H - 22, 13 + vx, H - 22, 12.4 + vx, H - 3); p.bezierCurveTo(8 + vx, H - 13, 1 + vx, H - 12, vx, H - 14); p.bezierCurveTo(-1 + vx, H - 12, -8 + vx, H - 13, -12.4 + vx, H - 3); p.closePath(); massa(c, p, "#050509", "#5a6690"); c.restore();
  };

  /* ============================================================
     GLI OSPITI — sotto il lenzuolo, uno diverso per tavolo
     ============================================================ */
  G.ospite = function (c, gh, t, tipo) {
    var s = gh.seed || 0, x = gh.x, y = gh.y + 6 + sin(t * 1.05 + s) * 4, i, j, p, g, col = gh.color || "#cfe0e8", r = .86 + .14 * sin(t * .8 + s); if (tipo === "infinito") return; LX = 1; K = 1;
    c.save(); c.translate(x, y); var hy = tipo === "warp" ? -92 + sin(t * 1.3) * 4 : -80, W = tipo === "love" ? 40 : 33;
    function velo(sp, a) { var q = new Path2D(); q.moveTo(-9 - sp, hy + 26); q.bezierCurveTo(-W - sp, hy + 34, -W - 5 - sp, -18, -W + 3, 8); for (j = 0; j <= 8; j++) q.lineTo(-W + 3 + j * (W * 2 - 6) / 8, 8 + (j % 2 ? 4 : -2) + sin(t * 1.6 + j + s) * 2); q.bezierCurveTo(W + 5 + sp, -18, W + sp, hy + 34, 9 + sp, hy + 26); q.closePath(); g = c.createLinearGradient(0, hy + 14, 0, 12); g.addColorStop(0, "rgba(208,220,238," + (a * r).toFixed(3) + ")"); g.addColorStop(.6, "rgba(160,178,208," + (a * .6 * r).toFixed(3) + ")"); g.addColorStop(1, "rgba(140,160,196,0)"); c.fillStyle = g; c.fill(q); return q; }
    velo(3, .22); var q = velo(0, .52); c.save(); c.clip(q); for (i = 0; i < 8; i++) { c.strokeStyle = i % 2 ? "rgba(236,242,255,.18)" : "rgba(18,24,40,.26)"; c.lineWidth = 2.4; c.beginPath(); var u = i / 7 * 2 - 1; c.moveTo(u * 8, hy + 24); c.bezierCurveTo(u * 20, hy + 46, u * 24 + sin(t + i) * 2, -22, u * (W - 2), 12); c.stroke(); } c.restore();
    function testa(hx, hy2, rx, ry, rot) { c.save(); c.translate(hx, hy2); c.rotate(rot); p = new Path2D(); p.ellipse(0, 0, rx, ry, 0, 0, TAU); g = c.createRadialGradient(5, -8, 2, 0, 0, ry * 1.15); g.addColorStop(0, "rgba(238,244,255," + (.86 * r).toFixed(3) + ")"); g.addColorStop(.55, "rgba(166,182,212," + (.66 * r).toFixed(3) + ")"); g.addColorStop(1, "rgba(60,72,104," + (.5 * r).toFixed(3) + ")"); c.fillStyle = g; c.fill(p); }
    if (tipo === "time") { testa(0, hy + 6, 21, 21, sin(t * .5) * .05); c.fillStyle = "rgba(232,228,214," + (.9 * r).toFixed(3) + ")"; c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.fill(); c.strokeStyle = "#20222e"; c.lineWidth = 1.4; c.beginPath(); for (i = 0; i < 12; i++) { var a = i / 12 * TAU; c.moveTo(cos(a) * 15, sin(a) * 15); c.lineTo(cos(a) * (i % 3 ? 12.6 : 10.4), sin(a) * (i % 3 ? 12.6 : 10.4)); } c.stroke(); c.fillStyle = "#20222e"; c.beginPath(); c.arc(0, 0, 1.4, 0, TAU); c.fill(); c.strokeStyle = "rgba(32,34,46,.35)"; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 17, 0, TAU); c.stroke(); c.restore(); }
    else if (tipo === "warp") { c.fillStyle = "rgba(6,6,12,.8)"; c.beginPath(); c.ellipse(0, -66, 9, 3.6, 0, 0, TAU); c.fill(); for (i = 2; i >= 0; i--) { c.globalAlpha = i ? .22 : 1; testa(i * 13 * cos(t * .6), hy - i * 3, 14, 19, sin(t * .7) * .12); if (!i) viso(); c.restore(); } c.globalAlpha = 1; }
    else if (tipo === "love") { testa(-11, hy + 5, 14, 19, .22); c.restore(); testa(11, hy + 3, 14, 19, -.22); c.restore(); c.strokeStyle = "rgba(30,34,54,.34)"; c.lineWidth = 1.3; c.beginPath(); for (i = 0; i < 6; i++) { c.moveTo(-20 + i * 3, hy - 8 + i * 5); c.quadraticCurveTo(0, hy + i * 5, 20 - i * 3, hy - 10 + i * 5); } c.stroke(); c.fillStyle = "rgba(150,26,60," + (.4 + .2 * sin(t * 2.2)).toFixed(3) + ")"; c.beginPath(); cuore(c, 0, hy + 34, 5 + .5 * sin(t * 4.4)); c.fill(); }
    else { p = new Path2D(); p.arc(0, hy + 6, 22, 0, TAU); c.fillStyle = "#8d7a4c"; c.fill(p); g = c.createRadialGradient(8, hy - 6, 2, 0, hy + 6, 24); g.addColorStop(0, "rgba(255,240,190,.75)"); g.addColorStop(.5, "rgba(110,92,54,.55)"); g.addColorStop(1, "rgba(18,16,14,.9)"); c.fillStyle = g; c.fill(p); c.fillStyle = "#5e5236"; c.fillRect(-19, hy + 22, 38, 6); c.fillStyle = "#0a1014"; c.beginPath(); c.arc(0, hy + 5, 11.5, 0, TAU); c.fill(); c.strokeStyle = "#b8a670"; c.lineWidth = 2.4; c.stroke(); c.lineWidth = 1; c.beginPath(); for (i = -1; i < 2; i++) { c.moveTo(i * 5, hy - 5); c.lineTo(i * 5, hy + 15); } c.moveTo(-11, hy + 5); c.lineTo(11, hy + 5); c.stroke(); c.fillStyle = "rgba(150,255,206," + (.5 + .4 * sin(t * 1.3)).toFixed(3) + ")"; c.beginPath(); c.arc(-3.6, hy + 4, 1.5, 0, TAU); c.arc(3.8, hy + 4, 1.5, 0, TAU); c.fill(); c.fillStyle = "#b8a670"; for (i = 0; i < 6; i++) { c.beginPath(); c.arc(cos(i / 6 * TAU) * 16.6, hy + 5 + sin(i / 6 * TAU) * 16.6, 1.2, 0, TAU); c.fill(); } }
    function viso() { var ch = ((t * .21 + s * .37) % 1) < .035; c.fillStyle = "rgba(12,14,26,.82)"; c.beginPath(); c.ellipse(-5, -2, 3, ch ? .5 : 4.2, 0, 0, TAU); c.ellipse(5.4, -2, 3, ch ? .5 : 4.2, 0, 0, TAU); c.fill(); c.beginPath(); c.ellipse(.4, 9, 2.1, 3.2 + sin(t * .9) * .8, 0, 0, TAU); c.fill(); }
    c.restore();
  };

  /* ============================================================
     I TAVOLI — la tovaglia, la lanterna, la sedia vuota
     ============================================================ */
  function rgb(h) { var n = parseInt(h.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; }
  G.rgb = rgb;
  G.tavolo = function (c, tb, t, vicino) {
    var x = tb.x, y = tb.y, T = -60, i, p, g, q = rgb(tb.color || "#ffd166"), C = q.join(","), ac = tb.open ? 1 : .14, pu = .88 + .12 * sin(t * 9 + tb.seed) * sin(t * 5.3), st = rgb(tb.panno || "#4a2430"); LX = x < G.lunaX ? 1 : -1; K = 1.1;
    ombra(c, x, y + 2, 66, 96, .95); c.save(); c.translate(x, y);
    /* la sedia: è la tua. Quando sei vicino si accende */
    var orl = G.orlo; if (vicino) { c.save(); c.globalCompositeOperation = "lighter"; alone(c, -86, -26, 74, C, .34 + .08 * sin(t * 3.4)); alone(c, 0, T, 120, C, .20); c.restore(); G.orlo = tb.color; }
    c.save(); c.translate(-88, 6); if (vicino) { c.shadowColor = tb.color; c.shadowBlur = 16; } ramo(c, [-9, 0, -8, -26, -12, -62], 3.4); ramo(c, [10, 3, 9, -24], 3.4); ramo(c, [-15, -4, -13, -26], 2.8); p = new Path2D(); p.moveTo(-16, -29); p.lineTo(10, -26); p.lineTo(15, -20); p.lineTo(-10, -22.5); p.closePath(); massa(c, p); ramo(c, [-12, -60, 1, -57, 3, -27], 3); ramo(c, [-10, -48, 1, -46], 2.2); ramo(c, [-9.5, -38, 2, -36], 2.2); c.restore(); if (vicino) G.orlo = tb.color;
    for (i = -1; i < 2; i += 2) ramo(c, [i * 40, T + 10, i * 44, -5], 5);
    /* la tovaglia */
    p = new Path2D(); p.moveTo(-68, T); p.bezierCurveTo(-68, T - 29, 68, T - 29, 68, T); var o = []; for (i = 0; i <= 16; i++) { var a = i / 16 * PI, px = cos(a) * (70 + 3 * (i % 2)), py = T + sin(a) * 23 + 26 + (i % 2 ? 5.5 : 0) + sin(t * 1.3 + i + tb.seed) * 1.1; o.push(px, py); p.lineTo(px, py); } p.closePath(); g = c.createLinearGradient(-70, 0, 70, 0); g.addColorStop(0, "rgb(" + st.map(function (v) { return v * .22 | 0; }) + ")"); g.addColorStop(.5, "rgb(" + st.map(function (v) { return v * .62 | 0; }) + ")"); g.addColorStop(1, "rgb(" + st.map(function (v) { return v * .3 | 0; }) + ")"); c.fillStyle = G.orlo; c.fill(p); c.translate(0, 1.4); c.fillStyle = g; c.fill(p); c.translate(0, -1.4);
    c.save(); c.clip(p); for (i = 0; i <= 16; i++) { a = i / 16 * PI; c.strokeStyle = i % 2 ? "rgba(0,0,0,.42)" : "rgba(255,240,230,.055)"; c.lineWidth = i % 2 ? 5 : 4; c.beginPath(); c.moveTo(cos(a) * 66, T + sin(a) * 21); c.lineTo(o[i * 2], o[i * 2 + 1] + 4); c.stroke(); } c.strokeStyle = "rgba(214,196,170,.34)"; c.lineWidth = 1.6; c.beginPath(); for (i = 0; i < o.length; i += 2) c[i ? "lineTo" : "moveTo"](o[i], o[i + 1] - 4.6); c.stroke(); c.restore();
    g = c.createRadialGradient(0, T - 2, 4, 0, T, 70); g.addColorStop(0, "rgb(" + st.map(function (v, k) { return min(255, v * (.9 + ac * .75) + q[k] * .26 * ac) | 0; }) + ")"); g.addColorStop(1, "rgb(" + st.map(function (v) { return v * .5 | 0; }) + ")"); c.fillStyle = g; c.beginPath(); c.ellipse(0, T, 67.5, 21.8, 0, 0, TAU); c.fill(); c.strokeStyle = "rgba(255,236,214," + (.10 + .12 * ac) + ")"; c.lineWidth = 1; c.beginPath(); c.ellipse(0, T, 58, 18, 0, 0, TAU); c.stroke();
    /* le mani dell'ospite, appoggiate dietro */
    if (!tb.donna) for (i = -1; i < 2; i += 2) { c.strokeStyle = "rgba(206,218,238,.62)"; c.lineCap = "round"; c.lineWidth = 2.5; c.beginPath(); for (var f = 0; f < 4; f++) { c.moveTo(i * 30, T - 15); c.quadraticCurveTo(i * (28 - f * 3), T - 10, i * (25 - f * 4), T - 5 + (f === 1 ? sin(t * 5 + i) * max(0, sin(t * .7)) * 1.6 : 0)); } c.stroke(); }
    c.fillStyle = "rgba(0,0,0,.35)"; c.beginPath(); c.ellipse(2, T + 2.6, 10, 3.4, 0, 0, TAU); c.fill(); cose(c, tb, T, t);
    /* la lanterna */
    c.fillStyle = "#14100c"; c.fillRect(-8, T - 2, 16, 3.4); c.fillRect(-7, T - 27, 14, 3); c.beginPath(); c.moveTo(-6, T - 27); c.lineTo(0, T - 34); c.lineTo(6, T - 27); c.closePath(); c.fill(); c.strokeStyle = "#5e5038"; c.lineWidth = 1.1; c.beginPath(); c.arc(0, T - 35, 4.2, PI * .8, PI * 2.2); c.stroke();
    if (tb.open) { c.fillStyle = "rgba(" + C + "," + (.55 * pu).toFixed(3) + ")"; c.fillRect(-6, T - 24, 12, 22); c.fillStyle = "#fffaf0"; c.beginPath(); c.moveTo(0, T - 21 - 2 * pu); c.quadraticCurveTo(4, T - 11, 0, T - 5); c.quadraticCurveTo(-4, T - 11, 0, T - 21 - 2 * pu); c.fill(); c.save(); c.globalCompositeOperation = "lighter"; alone(c, 0, T - 14, 62, C, .34 * pu); c.restore(); } else { c.fillStyle = "rgba(90,96,116,.16)"; c.fillRect(-6, T - 24, 12, 22); }
    c.strokeStyle = "#1a140e"; c.lineWidth = 1.4; c.strokeRect(-6.4, T - 24, 12.8, 22); c.beginPath(); c.moveTo(0, T - 24); c.lineTo(0, T - 2); c.stroke();
    /* il sigillo: una catena vera, e il lucchetto */
    if (!tb.open) { for (i = 0; i < 26; i++) { a = i / 26 * PI; var cx = cos(a) * 71, cy = T + 9 + sin(a) * 22; c.strokeStyle = "#0c0c10"; c.lineWidth = 3.2; c.beginPath(); c.ellipse(cx, cy, 4.4, 2.3, i % 2 ? .3 : -.9, 0, TAU); c.stroke(); c.strokeStyle = "#747b90"; c.lineWidth = 1.3; c.beginPath(); c.ellipse(cx, cy - .4, 4.4, 2.3, i % 2 ? .3 : -.9, 0, TAU); c.stroke(); } c.strokeStyle = "#8a90a4"; c.lineWidth = 2.4; c.beginPath(); c.arc(0, T + 36, 5, PI, 0); c.stroke(); c.fillStyle = "#4e5160"; c.fillRect(-8, T + 36, 16, 13); c.fillStyle = "#9aa0b4"; c.fillRect(-8, T + 36, 16, 1.4); c.fillStyle = "#08080c"; c.beginPath(); c.arc(0, T + 41, 1.9, 0, TAU); c.fill(); c.fillRect(-.8, T + 41, 1.6, 5); }
    if (vicino) { c.strokeStyle = tb.color; c.globalAlpha = .5 + .3 * sin(t * 3.4); c.lineWidth = 1.8; c.setLineDash([7, 9]); c.lineDashOffset = -t * 22; c.beginPath(); c.ellipse(0, 3, 92, 30, 0, 0, TAU); c.stroke(); c.setLineDash([]); }
    c.restore(); K = 1; G.orlo = orl;
  };
  function cose(c, tb, T, t) {
    var i, a; c.lineCap = "round";
    if (tb.power === "time") { c.fillStyle = "#cfc7b4"; c.beginPath(); c.ellipse(32, T + 5, 9, 4.6, 0, 0, TAU); c.fill(); c.strokeStyle = "#8a7440"; c.lineWidth = 1.6; c.stroke(); c.strokeStyle = "#1c1814"; c.lineWidth = .8; c.beginPath(); for (i = 0; i < 12; i++) { a = i / 12 * TAU; c.moveTo(32 + cos(a) * 7.4, T + 5 + sin(a) * 3.7); c.lineTo(32 + cos(a) * 6, T + 5 + sin(a) * 3); } c.stroke(); c.strokeStyle = "#8a7440"; c.lineWidth = 1; c.beginPath(); c.moveTo(41, T + 4); c.bezierCurveTo(52, T - 4, 46, T + 12, 58, T + 5); c.stroke(); c.strokeStyle = "#a9b4cc"; c.beginPath(); c.moveTo(-40, T + 8); c.lineTo(-30, T + 8); c.lineTo(-38, T - 6); c.lineTo(-32, T - 6); c.closePath(); c.stroke(); }
    else if (tb.power === "warp") { c.strokeStyle = "#8d7cc0"; c.lineWidth = 2; c.strokeRect(28, T - 14, 13, 19); c.fillStyle = "#b48cff"; c.fillRect(29.4, T - 12.6, 10.2 * (.35 + .25 * sin(t)), 16.2); c.fillStyle = "#d7cdea"; c.beginPath(); c.arc(-36, T + 5, 4, 0, TAU); c.arc(-28 + 3 * sin(t * .7), T + 9, 2.6, 0, TAU); c.fill(); }
    else if (tb.power === "love") { c.fillStyle = "#a3183e"; c.beginPath(); cuore(c, 34, T + 3, 5 + .5 * sin(t * 4.6)); c.fill(); c.strokeStyle = "#c94a6c"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(35, T - 3); c.lineTo(37, T - 9); c.moveTo(32, T - 3); c.lineTo(30, T - 8); c.stroke(); for (i = 0; i < 2; i++) { c.fillStyle = "#d8cdbd"; c.fillRect(-41 + i * 8, T - 8 - i * 4, 3.6, 14 + i * 2); c.fillStyle = tb.open ? "#ffe3b0" : "#2a2624"; c.beginPath(); c.ellipse(-39.2 + i * 8, T - 11.5 - i * 4, 1.3, tb.open ? 3 + sin(t * 9 + i) * .5 : 1.4, 0, 0, TAU); c.fill(); } }
    else if (tb.power === "shield") { c.fillStyle = "#6f7c78"; c.beginPath(); c.moveTo(26, T - 12); c.quadraticCurveTo(35, T - 8, 44, T - 12); c.quadraticCurveTo(45, T + 4, 35, T + 11); c.quadraticCurveTo(25, T + 4, 26, T - 12); c.fill(); c.strokeStyle = "#b9cfc6"; c.lineWidth = 1.2; c.stroke(); c.beginPath(); c.moveTo(35, T - 9); c.lineTo(35, T + 9); c.moveTo(27, T - 3); c.lineTo(43, T - 3); c.stroke(); c.fillStyle = "#a9b3b0"; for (i = 0; i < 3; i++) { c.beginPath(); c.ellipse(-38 + i * 7, T + 4 + (i % 2) * 4, 3.2, 1.6, 0, 0, TAU); c.fill(); } }
    else if (tb.donna) { c.strokeStyle = "#ffd9c0"; c.lineWidth = 2.4; c.beginPath(); for (i = 0; i <= 40; i++) { a = i / 40 * TAU; c[i ? "lineTo" : "moveTo"](cos(a) * 40 / (1 + sin(a) * sin(a)), T + 9 + sin(a) * cos(a) * 14 / (1 + sin(a) * sin(a))); } c.stroke(); }
  }

  /* ============================================================
     LE COSE PIANTATE NELLA SABBIA — un foglio per ognuna
     ============================================================ */
  var FATTI = {};
  /* quello che le cose si ricordano: il lampione acceso, e fino a quando la
     testa è sveglia, la porta aperta, la cabina occupata, il mare fermo */
  G.stato = { lampione: true, testa: 0, porta: 0, cabine: 0, fermo: 0 };
  G.misure = function (nome) { return LUOGHI[nome] || [100, 200]; };
  /* la targhetta sopra alla cosa accesa, e il segno dove hai toccato */
  G.targhetta = function (c, x, y, testo, col, k, t) {
    c.save(); c.translate(x, y + sin(t * 3) * 2.5); c.scale(k || 1, k || 1); c.font = "700 19px Inconsolata, Consolas, ui-monospace, monospace"; c.textAlign = "center"; c.textBaseline = "middle"; var w = c.measureText(testo).width + 30;
    c.fillStyle = "rgba(6,7,12,.86)"; c.strokeStyle = col; c.lineWidth = 1.8; c.beginPath(); if (c.roundRect) c.roundRect(-w / 2, -17, w, 33, 16); else c.rect(-w / 2, -17, w, 33); c.fill(); c.stroke(); c.beginPath(); c.moveTo(-6, 16); c.lineTo(0, 24); c.lineTo(6, 16); c.closePath(); c.fillStyle = col; c.fill(); c.fillText(testo, 0, 0); c.restore();
  };
  G.segno = function (c, x, y, k) { c.strokeStyle = "rgba(255,226,184," + (.8 * (1 - k)).toFixed(3) + ")"; c.lineWidth = 2; c.beginPath(); c.ellipse(x, y, 7 + k * 24, 3 + k * 9, 0, 0, TAU); c.stroke(); };
  var LUOGHI = {
    lampione: [120, 250, function (c) { ramo(c, [60, 246, 60, 52, 66, 38, 80, 34, 88, 42], 5); ramo(c, [52, 246, 68, 246], 7); ramo(c, [54, 208, 66, 208], 3); var p = new Path2D(); p.moveTo(78, 46); p.lineTo(98, 46); p.lineTo(94, 72); p.lineTo(82, 72); p.closePath(); massa(c, p, "#1b150c"); c.fillStyle = "#ffdca0"; c.beginPath(); c.moveTo(80.5, 49); c.lineTo(95.5, 49); c.lineTo(92.4, 69); c.lineTo(83.6, 69); c.closePath(); c.fill(); p = new Path2D(); p.moveTo(74, 47); p.lineTo(88, 34); p.lineTo(102, 47); p.closePath(); massa(c, p); }],
    testa: [330, 210, function (c) { /* una testa di pietra che dorme, sepolta fino alla bocca */
      var p = new Path2D(), g, i; p.moveTo(26, 206); p.bezierCurveTo(8, 120, 60, 34, 160, 26); p.bezierCurveTo(236, 22, 282, 70, 290, 118); p.bezierCurveTo(294, 130, 314, 152, 316, 164); p.bezierCurveTo(314, 172, 300, 172, 298, 178); p.bezierCurveTo(302, 184, 304, 192, 298, 206); p.closePath(); g = c.createLinearGradient(80, 20, 150, 210); g.addColorStop(0, "#4b5068"); g.addColorStop(.35, "#22242f"); g.addColorStop(1, "#0b0b10"); c.fillStyle = "#8ea2d4"; c.fill(p); c.translate(-1.4, 2.4); c.fillStyle = g; c.fill(p); c.save(); c.clip(p);
      c.strokeStyle = "rgba(4,4,8,.85)"; c.lineWidth = 4; c.lineCap = "round"; c.beginPath(); c.moveTo(214, 124); c.quadraticCurveTo(240, 146, 272, 130); c.stroke(); c.strokeStyle = "rgba(150,170,220,.42)"; c.lineWidth = 2; c.beginPath(); c.moveTo(212, 118); c.quadraticCurveTo(240, 100, 276, 120); c.stroke(); c.strokeStyle = "rgba(4,4,8,.6)"; c.lineWidth = 2; for (i = 0; i < 7; i++) { c.beginPath(); c.moveTo(222 + i * 7, 137 + sin(i / 6 * PI) * 4); c.lineTo(221 + i * 8, 144 + sin(i / 6 * PI) * 5); c.stroke(); }
      c.strokeStyle = "rgba(150,170,220,.20)"; c.lineWidth = 3; for (i = 0; i < 9; i++) { c.beginPath(); c.moveTo(196 - i * 14, 34 + i * 2); c.bezierCurveTo(150 - i * 13, 70, 150 - i * 15, 130, 112 - i * 12, 206); c.stroke(); } c.strokeStyle = "rgba(4,4,8,.8)"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(188, 28); c.lineTo(196, 62); c.lineTo(184, 88); c.lineTo(198, 118); c.lineTo(190, 160); c.moveTo(196, 62); c.lineTo(214, 76); c.stroke();
      g = c.createLinearGradient(0, 150, 0, 208); g.addColorStop(0, "rgba(20,17,15,0)"); g.addColorStop(1, "rgba(28,24,21,.95)"); c.fillStyle = g; c.fillRect(0, 140, 330, 70); c.restore(); c.fillStyle = "#1a1613"; c.beginPath(); c.moveTo(0, 210); c.bezierCurveTo(40, 188, 90, 204, 140, 196); c.bezierCurveTo(200, 188, 260, 204, 330, 208); c.lineTo(330, 210); c.closePath(); c.fill(); }],
    porta: [130, 210, function (c) { /* una porta, senza la casa */
      var p = new Path2D(); c.fillStyle = "#ffd9a0"; c.beginPath(); c.moveTo(34, 206); c.lineTo(34, 32); c.lineTo(44, 38); c.lineTo(44, 206); c.closePath(); c.fill(); p.rect(22, 18, 9, 190); p.rect(97, 18, 9, 190); p.rect(22, 14, 84, 10); massa(c, p, "#0d0b0c"); p = new Path2D(); p.moveTo(43, 34); p.lineTo(97, 24); p.lineTo(97, 207); p.lineTo(43, 201); p.closePath(); massa(c, p, "#15151e"); c.strokeStyle = "rgba(134,156,208,.4)"; c.lineWidth = 1.4; c.beginPath(); c.moveTo(51, 46); c.lineTo(89, 40); c.lineTo(89, 104); c.lineTo(51, 106); c.closePath(); c.moveTo(51, 118); c.lineTo(89, 117); c.lineTo(89, 190); c.lineTo(51, 186); c.closePath(); c.stroke(); c.fillStyle = "#c9a862"; c.beginPath(); c.arc(50, 114, 2.8, 0, TAU); c.fill(); }],
    cabine: [360, 190, function (c) { /* le cabine: a strisce, e in una c'è qualcuno */
      for (var k = 0; k < 4; k++) { var x = 12 + k * 86, h = k % 2 ? 6 : 0, p = new Path2D(), i; p.moveTo(x, 186); p.lineTo(x, 62 + h); p.lineTo(x + 38, 28 + h); p.lineTo(x + 76, 62 + h); p.lineTo(x + 76, 186); p.closePath(); massa(c, p, "#0e0e14"); c.save(); c.clip(p); c.fillStyle = k === 1 ? "rgba(150,58,56,.50)" : "rgba(150,160,190,.26)"; for (i = 0; i < 5; i++) c.fillRect(x + 1 + i * 16, 20, 8, 170); var g = c.createLinearGradient(0, 40, 0, 190); g.addColorStop(0, "rgba(5,5,9,.05)"); g.addColorStop(1, "rgba(5,5,9,.78)"); c.fillStyle = g; c.fillRect(x, 20, 80, 170); c.restore(); p = new Path2D(); p.moveTo(x - 6, 66 + h); p.lineTo(x + 38, 22 + h); p.lineTo(x + 82, 66 + h); p.lineTo(x + 78, 69 + h); p.lineTo(x + 38, 31 + h); p.lineTo(x - 2, 69 + h); p.closePath(); massa(c, p); c.fillStyle = "#040408"; c.fillRect(x + 21, 84 + h, 34, 102 - h); c.strokeStyle = "rgba(134,156,208,.4)"; c.lineWidth = 1.2; c.strokeRect(x + 21, 84 + h, 34, 102 - h); if (k !== 2) { c.fillStyle = "#12121a"; c.fillRect(x + 22, 85 + h, 32, 100 - h); c.fillStyle = "rgba(134,156,208,.22)"; for (i = 0; i < 6; i++) c.fillRect(x + 27, 94 + h + i * 5, 22, 1.4); } } }],
    ombrellone: [220, 200, function (c) { /* l'ombrellone, la sdraio, e nessuno */
      ramo(c, [104, 196, 118, 40], 4); var p = new Path2D(), i, n = 7; p.moveTo(10, 74); p.bezierCurveTo(30, 14, 190, -2, 214, 92); for (i = n; i >= 0; i--) { var u = i / n; p.quadraticCurveTo(mix(10, 214, u) + 15, mix(74, 92, u) + (i === n ? 0 : 1), mix(10, 214, max(0, u - .001)), mix(74, 92, u) + 6); } p.closePath(); massa(c, p, "#121019"); c.save(); c.clip(p); for (i = 0; i < 7; i += 2) { c.fillStyle = "rgba(176,60,52,.42)"; c.beginPath(); c.moveTo(118, 20); c.lineTo(mix(10, 214, i / 7), 104); c.lineTo(mix(10, 214, (i + 1) / 7), 104); c.closePath(); c.fill(); } c.restore();
      ramo(c, [40, 194, 96, 142], 3); ramo(c, [28, 142, 92, 194], 3); p = new Path2D(); p.moveTo(22, 128); p.quadraticCurveTo(48, 182, 98, 146); p.lineTo(102, 150); p.quadraticCurveTo(50, 192, 17, 132); p.closePath(); massa(c, p, "#2a2430"); }],
    mano: [170, 210, function (c) { /* una mano che esce dalla sabbia, e chiede */
      var i, p = new Path2D(), D = [[44, 112, 26, 66, 22, 40], [68, 100, 58, 40, 60, 8], [92, 98, 94, 34, 98, 2], [114, 104, 124, 50, 134, 22]]; for (i = 0; i < 4; i++) ramo(c, D[i], 19, "#14141c", "#8ea2d4"); ramo(c, [118, 160, 148, 124, 158, 98], 19, "#14141c", "#8ea2d4"); p.moveTo(34, 108); p.bezierCurveTo(50, 92, 110, 92, 124, 106); p.bezierCurveTo(136, 140, 122, 170, 112, 208); p.lineTo(48, 208); p.bezierCurveTo(44, 170, 30, 140, 34, 108); p.closePath(); c.fillStyle = "#14141c"; c.fill(p); c.strokeStyle = "rgba(142,162,212,.34)"; c.lineWidth = 1.6; c.beginPath(); c.moveTo(44, 126); c.quadraticCurveTo(74, 140, 116, 122); c.moveTo(52, 148); c.quadraticCurveTo(80, 150, 104, 134); c.moveTo(72, 108); c.quadraticCurveTo(66, 150, 78, 178); c.stroke(); for (i = 0; i < 4; i++) { var q = D[i]; c.fillStyle = "rgba(170,186,226,.40)"; c.beginPath(); c.ellipse(q[4], q[5] + 4, 5, 8, (i - 1.5) * .16, 0, TAU); c.fill(); } c.fillStyle = "#1a1613"; c.beginPath(); c.moveTo(14, 210); c.quadraticCurveTo(80, 186, 150, 210); c.closePath(); c.fill(); }]
  };
  G.luogo = function (c, nome, x, y, s, t, acceso) {
    var d = LUOGHI[nome], q = FATTI[nome], k = s || 1; LX = x < G.lunaX ? 1 : -1; K = 1.2;
    if (!q) { q = FATTI[nome] = foglio(d[0] * 2, d[1] * 2); var x2 = q.getContext("2d"); x2.scale(2, 2); d[2](x2); /* e la sua ombra */ var o = foglio(d[0], d[1]), z = o.getContext("2d"); z.drawImage(q, 0, 0, d[0], d[1]); z.globalCompositeOperation = "source-in"; var g = z.createLinearGradient(0, 0, 0, d[1]); g.addColorStop(0, "rgba(0,0,0,0)"); g.addColorStop(1, "rgba(0,0,0,.66)"); z.fillStyle = g; z.fillRect(0, 0, d[0], d[1]); q.ombra = o; }
    K = 1; c.save(); c.translate(x, y - 4 * k); c.transform(1, 0, cl((x - G.lunaX) / 1000, -.7, .7), 1, 0, 0); c.scale(k, -k * .92); c.drawImage(q.ombra, -d[0] / 2, -d[1], d[0], d[1]); c.restore();
    if (acceso) { c.save(); c.shadowColor = "#ffcf90"; c.shadowBlur = 26 + 6 * sin(t * 3.4); c.drawImage(q, x - d[0] / 2 * k, y - d[1] * k, d[0] * k, d[1] * k); c.restore(); }
    c.drawImage(q, x - d[0] / 2 * k, y - d[1] * k, d[0] * k, d[1] * k);
    if (acceso) { c.save(); c.globalCompositeOperation = "lighter"; c.globalAlpha = .55 + .2 * sin(t * 3.4); c.drawImage(q, x - d[0] / 2 * k, y - d[1] * k, d[0] * k, d[1] * k); c.restore(); }
    if (nome === "testa" && G.stato.testa > t) { var ap = max(.02, min(1, (G.stato.testa - t) * 2) * min(1, (6 - G.stato.testa + t) * 2)), ox = x + (244 - 165) * k, oy = y - (210 - 126) * k; c.fillStyle = "#e9e0cf"; c.beginPath(); c.ellipse(ox, oy, 28 * k, 13 * k * ap, .06, 0, TAU); c.fill(); c.fillStyle = "#a3231a"; c.beginPath(); c.ellipse(ox + 6 * k, oy, 10 * k, min(10, 13 * ap) * k, 0, 0, TAU); c.fill(); c.fillStyle = "#050204"; c.beginPath(); c.ellipse(ox + 7 * k, oy, 4.6 * k, min(4.6, 13 * ap) * k, 0, 0, TAU); c.fill(); }
    if (nome === "porta" && G.stato.porta > t) { c.save(); c.globalCompositeOperation = "lighter"; alone(c, x - 22 * k, y - 100 * k, 150 * k, "255,214,150", .5); c.restore(); }
    if (nome === "lampione" && !G.stato.lampione) { c.fillStyle = "rgba(10,10,16,.9)"; c.beginPath(); c.moveTo(x + 20 * k, y - 202 * k); c.lineTo(x + 36 * k, y - 202 * k); c.lineTo(x + 33 * k, y - 180 * k); c.lineTo(x + 23 * k, y - 180 * k); c.closePath(); c.fill(); }
    else if (nome === "lampione") { c.save(); c.globalCompositeOperation = "lighter"; alone(c, x + 28 * k, y - 190 * k, 74 * k, "255,196,120", .30 + .02 * sin(t * 13)); c.restore(); }
    else if (nome === "cabine") { var a = G.stato.cabine > t || (sin(t * .37) + sin(t * .9) * .4) > .1 ? 1 : 0; if (a && (t * .3) % 1 > .05) { c.fillStyle = "#e9e2cc"; c.beginPath(); c.arc(x + (12 + 172 + 32 - 180) * k, y - 74 * k, 1.7 * k, 0, TAU); c.arc(x + (12 + 172 + 40 - 180) * k, y - 74 * k, 1.7 * k, 0, TAU); c.fill(); } }
  };

  /* ============================================================
     ALL'ORIZZONTE — la lumaca insegue il carrarmato, da sempre.
     Sul guscio c'è un faro.
     ============================================================ */
  G.lontani = function (c, t, cam) {
    var giro = 2300, f = (((t * 11 - cam * .07) % giro) + giro) % giro - 330, y = 251, lum = f - 520 - 50 * sin(t * .13); if (lum < -420) lum += giro; var i, p, col = "#0a0e1a", or = "#4d5d86";
    LX = 1; K = .9;
    function carro(rif) { c.save(); c.translate(f, y); c.scale(.62, rif ? -.34 : .62); if (rif) c.globalAlpha *= .4; p = new Path2D(); p.moveTo(-96, 0); p.quadraticCurveTo(-112, -26, -84, -30); p.lineTo(84, -30); p.quadraticCurveTo(110, -24, 92, 0); p.closePath(); massa(c, p, col, or); p = new Path2D(); p.moveTo(-88, -30); p.lineTo(-66, -56); p.lineTo(58, -58); p.lineTo(90, -34); p.closePath(); massa(c, p, col, or); p = new Path2D(); p.moveTo(-34, -56); p.lineTo(-26, -84); p.lineTo(28, -86); p.lineTo(40, -58); p.closePath(); massa(c, p, col, or); ramo(c, [32, -74, 124, -84], 6, col, or); c.fillStyle = "rgba(255,80,56," + (.4 + .5 * abs(sin(t * 1.6))).toFixed(3) + ")"; c.beginPath(); c.arc(6, -91, 3, 0, TAU); c.fill(); c.strokeStyle = "rgba(77,93,134,.5)"; c.lineWidth = 2; for (i = 0; i < 6; i++) { c.beginPath(); c.arc(-70 + i * 28, -13, 8, 0, TAU); c.stroke(); } c.restore(); }
    function lumacona(rif) {
      c.save(); c.translate(lum, y + (rif ? 0 : sin(t * .7) * .8)); c.scale(1.02, rif ? -.5 : 1.02); if (rif) c.globalAlpha *= .4; p = new Path2D(); p.moveTo(-118, 0); p.quadraticCurveTo(-60, -22, 20, -24); p.lineTo(60, -26); p.bezierCurveTo(74, -30, 72, -62, 94, -66); p.bezierCurveTo(114, -66, 112, -34, 104, 0); p.closePath(); massa(c, p, col, or); ramo(c, [96, -62, 104, -92 + sin(t * .9) * 3], 4, col, or); ramo(c, [88, -62, 86, -88 + cos(t * .8) * 3], 4, col, or); c.fillStyle = "#c9d4ee"; c.beginPath(); c.arc(104, -94 + sin(t * .9) * 3, 3, 0, TAU); c.arc(86, -90 + cos(t * .8) * 3, 3, 0, TAU); c.fill();
      p = new Path2D(); p.arc(-12, -62, 56, 0, TAU); massa(c, p, col, or); c.strokeStyle = "rgba(77,93,134,.62)"; c.lineWidth = 2; c.beginPath(); for (i = 0; i < 110; i++) { var a = i / 110 * TAU * 2.6 + 1.2, r = 50 * (1 - i / 116); c[i ? "lineTo" : "moveTo"](-12 + cos(a) * r, -62 + sin(a) * r); } c.stroke();
      c.fillStyle = "rgba(255,200,126,.85)"; [[-40, -48], [-28, -48], [10, -40], [-6, -92], [22, -78], [-46, -76]].forEach(function (q, j) { if (sin(t * .11 + j * 2.7) > -.5) c.fillRect(q[0], q[1], 4, 6); });
      p = new Path2D(); p.moveTo(-20, -112); p.lineTo(-17, -142); p.lineTo(-5, -142); p.lineTo(-2, -112); p.closePath(); massa(c, p, col, or); c.fillStyle = "#fff0c8"; c.fillRect(-16, -151, 10, 8); p = new Path2D(); p.moveTo(-20, -151); p.lineTo(-11, -160); p.lineTo(-2, -151); p.closePath(); massa(c, p, col, or); c.restore();
    }
    carro(true); lumacona(true); carro(false); lumacona(false);
    /* il fascio del faro: gira, e quando passa di qua ti vede */
    var g, an = t * .42, d = cos(an), lx = lum - 11.5, ly = y - 150, fr = max(0, sin(an)); c.save(); c.globalCompositeOperation = "lighter"; var L = 760 * d; g = c.createLinearGradient(lx, 0, lx + L, 0); g.addColorStop(0, "rgba(255,238,196,.26)"); g.addColorStop(1, "rgba(255,238,196,0)"); c.fillStyle = g; c.beginPath(); c.moveTo(lx, ly - 2); c.lineTo(lx + L, ly - 34 - 26 * abs(d)); c.lineTo(lx + L, ly + 26 + 34 * abs(d)); c.lineTo(lx, ly + 2); c.closePath(); c.fill(); alone(c, lx, ly, 26 + 90 * Math.pow(fr, 14), "255,240,204", .5 + .45 * Math.pow(fr, 14)); c.restore(); K = 1;
    G.faro = { x: lx, y: ly, d: d, f: Math.pow(fr, 14) };
  };

  /* ============================================================
     I RELITTI — un foglio 2600×600 che lo shader illumina da solo
     ============================================================ */
  G.relitti = function () {
    var q = foglio(2600, 600), c = q.getContext("2d"), i, j, x, y, k, a; LX = 1;
    function posto(n, m) { x = rnd(n * 3.7 + m) * 2600; y = 86 + Math.pow(rnd(n * 5.3 + m * 1.7), .8) * 500; k = .55 + .85 * (y - 30) / 570; }
    function sotto(w, h) { c.fillStyle = "rgba(0,0,0,.42)"; c.beginPath(); c.ellipse(1, h * .5 + 1.6, w, h * .62, 0, 0, TAU); c.fill(); }
    function dentro(f) { c.save(); c.translate(x, y); c.scale(k, k); f(); c.restore(); }
    for (i = 0; i < 90; i++) { posto(i, 11); dentro(function () { var w = 2.4 + rnd(i + 5) * 7.5, h = w * (.5 + rnd(i + 7) * .16), v = 62 + rnd(i + 9) * 60 | 0; sotto(w * 1.08, h); var g = c.createLinearGradient(0, -h, 0, h); g.addColorStop(0, "rgb(" + (v + 74) + "," + (v + 74) + "," + (v + 80) + ")"); g.addColorStop(.35, "rgb(" + v + "," + v + "," + (v + 3) + ")"); g.addColorStop(1, "rgb(" + (v * .42 | 0) + "," + (v * .4 | 0) + "," + (v * .4 | 0) + ")"); c.fillStyle = g; c.beginPath(); c.ellipse(0, 0, w, h, rnd(i) * .5 - .25, 0, TAU); c.fill(); }); }
    for (i = 0; i < 74; i++) { posto(i, 53); a = rnd(i + 3) * TAU; dentro(function () { sotto(6, 4); c.rotate(a); if (i % 3) { /* ventaglio */ c.fillStyle = "#cdbba8"; c.beginPath(); c.moveTo(0, 5); for (j = 0; j <= 10; j++) { var u = -1.05 + j * .21; c.lineTo(sin(u) * 7.2, 5 - cos(u) * (10.6 + (j % 2) * .8)); } c.closePath(); c.fill(); c.strokeStyle = "rgba(70,46,40,.75)"; c.lineWidth = .8; c.beginPath(); for (j = 1; j < 10; j++) { u = -1.05 + j * .21; c.moveTo(0, 4.4); c.lineTo(sin(u) * 6.8, 5 - cos(u) * 10); } c.stroke(); } else { /* spirale */ c.fillStyle = "#c2a996"; c.beginPath(); c.moveTo(-7, 1); c.quadraticCurveTo(0, -7, 5, -3); c.arc(3, 1, 4.6, -.9, 2.4); c.closePath(); c.fill(); c.strokeStyle = "rgba(60,38,34,.8)"; c.lineWidth = .9; c.beginPath(); for (j = 0; j < 26; j++) { var b = j * .42, r = 4.2 * (1 - j / 27); c[j ? "lineTo" : "moveTo"](3 + cos(b) * r, 1 + sin(b) * r); } c.stroke(); } }); }
    /* qualche orecchio, in mezzo alle conchiglie */
    for (i = 0; i < 7; i++) { posto(i, 97); a = -1 + rnd(i + 31) * 2; dentro(function () { sotto(7, 5); c.rotate(a); c.fillStyle = "#c79f92"; c.beginPath(); c.moveTo(-3.6, 7.4); c.bezierCurveTo(-7, 1, -7, -9, 1, -9.4); c.bezierCurveTo(8, -9, 7, -1, 3, 2.4); c.bezierCurveTo(1.6, 5, 1, 9, -3.6, 7.4); c.fill(); c.strokeStyle = "rgba(96,48,44,.9)"; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-3.6, 1.6); c.bezierCurveTo(-5, -5, -1.6, -7.4, 1.4, -6.8); c.bezierCurveTo(5, -6, 4.4, -1.4, 1.4, .4); c.bezierCurveTo(-.6, 1.6, .8, 3.6, -1.4, 4.6); c.stroke(); }); }
    for (i = 0; i < 9; i++) { posto(i, 131); a = rnd(i + 2) * TAU; dentro(function () { sotto(9, 6); c.rotate(a); c.fillStyle = "#b06a4e"; c.beginPath(); for (j = 0; j <= 10; j++) { var u = j / 10 * TAU, r = j % 2 ? 4 : 11.4; c[j ? "lineTo" : "moveTo"](cos(u) * r, sin(u) * r * .72); } c.closePath(); c.fill(); c.fillStyle = "rgba(255,214,180,.5)"; for (j = 0; j < 16; j++) { u = (j % 5) / 5 * TAU; r = 2 + (j / 5 | 0) * 2.6; c.fillRect(cos(u) * r - .5, sin(u) * r * .72 - .5, 1.1, 1.1); } }); }
    /* i legni */
    for (i = 0; i < 9; i++) { posto(i, 171); x = 60 + i * 288 + rnd(i) * 120; dentro(function () { var w = 46 + rnd(i + 1) * 60; c.rotate((rnd(i + 8) - .5) * .5); c.fillStyle = "rgba(0,0,0,.45)"; c.beginPath(); c.ellipse(2, 7, w * .98, 6.6, 0, 0, TAU); c.fill(); var g = c.createLinearGradient(0, -8, 0, 8); g.addColorStop(0, "#b7ab9a"); g.addColorStop(.4, "#6d6257"); g.addColorStop(1, "#211c19"); c.fillStyle = g; c.beginPath(); c.moveTo(-w, 1); c.bezierCurveTo(-w * .5, -9, -w * .1, -5, w * .2, -7); c.bezierCurveTo(w * .6, -9, w * .8, -3, w, -5); c.lineTo(w * .97, 2); c.bezierCurveTo(w * .4, 8, -w * .4, 7, -w, 1); c.closePath(); c.fill(); c.strokeStyle = "rgba(24,18,16,.7)"; c.lineWidth = 1; for (j = 0; j < 5; j++) { c.beginPath(); c.moveTo(-w * .8 + j * 6, -1 + j * 1.2); c.bezierCurveTo(-w * .2, -5 + j * 2.2, w * .3, -4 + j * 2, w * .86 - j * 7, -3 + j * 1.1); c.stroke(); } c.lineCap = "round"; c.strokeStyle = "#5b5148"; c.lineWidth = 4; c.beginPath(); c.moveTo(w * .3, -5); c.lineTo(w * .46, -20); c.lineTo(w * .54, -23); c.moveTo(-w * .4, -4); c.lineTo(-w * .52, -14); c.stroke(); }); }
    /* le alghe, e i capelli */
    for (i = 0; i < 22; i++) { posto(i, 211); dentro(function () { c.lineCap = "round"; for (j = 0; j < 7; j++) { c.strokeStyle = i % 4 ? "rgba(44,60,48,.85)" : "rgba(14,12,16,.9)"; c.lineWidth = i % 4 ? 2.4 - j * .2 : 1; c.beginPath(); c.moveTo(-20 + j * 2, j * 1.4); c.bezierCurveTo(-8, -7 + rnd(i * 7 + j) * 14, 8, -7 + rnd(i * 9 + j) * 14, 18 + rnd(i + j) * 12, -5 + rnd(i * 3 + j) * 10); c.stroke(); } }); }
    /* le ossa di qualcosa di lungo, mezze sepolte */
    [[1560, 214], [352, 508]].forEach(function (o) { x = o[0]; y = o[1]; k = .6 + (y / 600) * .6; dentro(function () { c.lineCap = "round"; for (j = 0; j < 11; j++) { var h = 34 * sin((j + 1.5) / 13 * PI); c.strokeStyle = "rgba(0,0,0,.4)"; c.lineWidth = 6; c.beginPath(); c.moveTo(j * 15 - 78, 6); c.quadraticCurveTo(j * 15 - 66, 10 + h * .3, j * 15 - 60, 16 + h * .5); c.stroke(); c.strokeStyle = "#c9bfae"; c.lineWidth = 4.4; c.beginPath(); c.moveTo(j * 15 - 80, 3); c.bezierCurveTo(j * 15 - 88, -h * .7, j * 15 - 70, -h, j * 15 - 58, -h * .74); c.stroke(); c.strokeStyle = "rgba(70,56,48,.7)"; c.lineWidth = 1; c.beginPath(); c.moveTo(j * 15 - 78, 1); c.bezierCurveTo(j * 15 - 85, -h * .7, j * 15 - 69, -h + 3, j * 15 - 59, -h * .72); c.stroke(); } }); });
    /* tre bottiglie: una ha dentro il mare */
    for (i = 0; i < 4; i++) { posto(i, 263); dentro(function () { sotto(13, 6); c.rotate(-.3 + rnd(i) * .7); c.fillStyle = i ? "rgba(70,104,92,.92)" : "rgba(66,98,150,.95)"; c.beginPath(); c.roundRect ? c.roundRect(-13, -4.4, 19, 9, 3) : c.rect(-13, -4.4, 19, 9); c.rect(6, -1.8, 9, 3.8); c.fill(); c.fillStyle = "rgba(230,244,255,.8)"; c.fillRect(-11, -3, 14, 1.2); c.fillStyle = "#8a6a48"; c.fillRect(14.4, -1.6, 3, 3.4); }); }
    /* l'erba delle dune, in basso */
    for (i = 0; i < 26; i++) { posto(i, 307); y = 470 + rnd(i * 2.3) * 130; k = 1 + (y - 470) / 130 * .7; dentro(function () { c.lineCap = "round"; for (j = 0; j < 11; j++) { var h = 20 + rnd(i * 11 + j) * 26, s = (j - 5) * 2.2 + (rnd(i * 5 + j) - .3) * 13; c.strokeStyle = j % 3 ? "#4f5148" : "#8c8f86"; c.lineWidth = 1.5; c.beginPath(); c.moveTo((j - 5) * 1.5, 2); c.quadraticCurveTo((j - 5) * 1.8, -h * .6, s, -h); c.stroke(); } }); }
    return q;
  };
})(window);
