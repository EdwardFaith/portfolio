/* ============================================================
   LA STANZA DEL DIAVOLO (stanza "lucidus", quella con l'EXIT)
   Era un ambulatorio dentistico. Adesso la stanza E' una bocca, e tu
   ci sei dentro:
     · il soffitto e' l'arcata di sopra: denti lunghi, marci, che ogni
       tanto si muovono; davanti ai piedi hai quella di sotto;
     · il fondo e' il palato, e respira. In mezzo c'e' la gola;
     · il diavolo e' appeso nella gola, dove dovrebbe esserci l'ugola:
       una sagoma nera, le braccia troppo lunghe, le corna, il cuore che
       si vede fra le costole. Se ti avvicini apre la bocca;
     · ai lati pendono i pazienti, coi piedi in su;
     · sotto l'EXIT la porta e' socchiusa, e c'e' qualcuno.
   SI SPEGNE LA LUCE: ogni pochi secondi, per un attimo. Quando torna, lui
   non e' piu' come prima: ti guarda, ha la testa al contrario, e' sceso.
   O non c'e': e allora e' da questa parte del vetro.
   Il fermo si dipinge una volta sola; il resto e' disegno di pochi segni.
   world.js: lucidusRoom chiama fondo(), la sedia chiama lui() e davanti().
   ============================================================ */
(function (root) {
  "use strict";
  var M = root.MUSEO || (root.MUSEO = {}), D = M.DIAVOLO = {}, TAU = Math.PI * 2;
  var CX = 970, GY = 452, F = 890, L = 1940;   /* la gola, il pavimento, quanto e' larga la stanza */
  var FILO = "rgba(236,222,214,", ROSSO = "rgba(255,52,34,";
  function h(n) { var v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
  function fra(v, a, b) { return v < a ? a : v > b ? b : v; }
  function li(a, b, v) { v = fra((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); }
  function macchia(g, x, y, r, c, sy) { g.save(); g.translate(x, y); g.scale(1, sy || 1); var a = g.createRadialGradient(0, 0, 0, 0, 0, r); a.addColorStop(0, c); a.addColorStop(1, c.replace(/[\d.]+\)$/, "0)")); g.fillStyle = a; g.fillRect(-r, -r, r * 2, r * 2); g.restore(); }
  function via(g, P, chiudi) {   /* una curva morbida per i punti */
    var n = P.length, i; g.beginPath(); g.moveTo(P[0][0], P[0][1]);
    for (i = 0; i < (chiudi ? n : n - 1); i++) { var a = P[chiudi ? (i - 1 + n) % n : Math.max(0, i - 1)], b = P[i], c = P[(i + 1) % n], d = P[chiudi ? (i + 2) % n : Math.min(n - 1, i + 2)]; g.bezierCurveTo(b[0] + (c[0] - a[0]) / 6, b[1] + (c[1] - a[1]) / 6, c[0] - (d[0] - b[0]) / 6, c[1] - (d[1] - b[1]) / 6, c[0], c[1]); }
    if (chiudi) g.closePath();
  }
  /* un arto che si assottiglia: i punti e la mezza larghezza a ognuno */
  function sagomaArto(P, W) {
    var A = [], B = [], i, n = P.length; for (i = 0; i < n; i++) { var a = P[Math.max(0, i - 1)], b = P[Math.min(n - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.sqrt(dx * dx + dy * dy) || 1; A.push([P[i][0] - dy / l * W[i], P[i][1] + dx / l * W[i]]); B.unshift([P[i][0] + dy / l * W[i], P[i][1] - dx / l * W[i]]); } return A.concat(B);
  }
  /* nero pieno, con un filo di luce chiaro da una parte e il rosso del pozzo da sotto */
  function nera(g, P, filo, rosso) {
    if (rosso) { g.save(); g.translate(1.5, 5); via(g, P, true); g.fillStyle = ROSSO + rosso + ")"; g.fill(); g.restore(); }
    if (filo) { g.save(); g.translate(-3.2, -1.4); via(g, P, true); g.fillStyle = FILO + filo + ")"; g.fill(); g.restore(); }
    via(g, P, true); g.fillStyle = "#040203"; g.fill();
  }

  /* ---- i pezzi fermi: si dipingono una volta ---- */
  var tele = {};
  function tela(nome, w, a, s, pitt) { var c = tele[nome]; if (!c) { c = tele[nome] = document.createElement("canvas"); c.width = Math.ceil(w * s); c.height = Math.ceil(a * s); var g = c.getContext("2d"); g.scale(s, s); pitt(g, w, a); } return c; }

  /* un dente umano, lungo, malato. y: la gengiva; giu: 1 pende, -1 sale */
  function dente(g, x, y, w, l, giu, s, buio) {
    g.save(); g.translate(x, y); g.scale(1, giu); g.rotate((h(s) - .5) * .13);
    var k = w / 2, mol = h(s * 3.1) > .55, P = mol ? [[-k * .82, -14], [-k, l * .35], [-k * .92, l * .80], [-k * .55, l], [-k * .12, l * .93], [k * .35, l * 1.02], [k * .90, l * .84], [k, l * .35], [k * .80, -14]] : [[-k * .72, -14], [-k * .96, l * .40], [-k * .86, l * .86], [-k * .30, l * 1.0], [k * .45, l * .97], [k * .88, l * .82], [k * .94, l * .38], [k * .70, -14]];
    via(g, P, true); var c = g.createLinearGradient(0, -10, 0, l), marcio = h(s * 7.7); c.addColorStop(0, "#2a120c"); c.addColorStop(.16, "#5c3a22"); c.addColorStop(.45, marcio > .7 ? "#6e5636" : "#9a8560"); c.addColorStop(.85, marcio > .5 ? "#7c6848" : "#b3a07a"); c.addColorStop(1, "#4a3a28"); g.fillStyle = c; g.fill();
    g.save(); g.clip(); var i; c = g.createLinearGradient(-k, 0, k, 0); c.addColorStop(0, "rgba(255,240,206,.20)"); c.addColorStop(.35, "rgba(0,0,0,0)"); c.addColorStop(1, "rgba(8,2,2,.72)"); g.fillStyle = c; g.fillRect(-k * 1.2, -20, w * 1.2, l * 1.2);
    for (i = 0; i < 3; i++) { g.strokeStyle = "rgba(26,10,6,.55)"; g.lineWidth = 1 + h(s + i) * 1.4; g.beginPath(); var x0 = (h(s * 2 + i) - .5) * w * .7; g.moveTo(x0, l * (.1 + .3 * h(s + i * 3))); g.lineTo(x0 + (h(s + i * 5) - .5) * 12, l * (.5 + .2 * h(i + s))); g.lineTo(x0 + (h(s + i * 9) - .5) * 18, l * (.75 + .25 * h(i * 4 + s))); g.stroke(); }
    if (marcio > .62) macchia(g, (h(s + 4) - .5) * w * .5, l * (.45 + h(s + 8) * .35), w * (.20 + .16 * h(s + 2)), "rgba(8,3,2,.96)", 1.3);   /* la carie */
    for (i = 0; i < 2; i++) { var gx = (h(s * 5 + i) - .5) * w * .8, gl = l * (.3 + .6 * h(s * 6 + i)); c = g.createLinearGradient(0, -6, 0, gl); c.addColorStop(0, "rgba(120,8,8,.90)"); c.addColorStop(1, "rgba(90,4,4,0)"); g.fillStyle = c; g.fillRect(gx, -8, 2.5 + h(s + i) * 4, gl); } g.restore();
    if (buio) { via(g, P, true); g.fillStyle = "rgba(3,1,1," + buio + ")"; g.fill(); } g.restore();
  }
  /* l'arcata: dove sta la gengiva di sopra a questa x */
  function arcata(x) { var u = (x - CX) / 1100; return 118 + 150 * u * u; }

  function palato(g, w, a) {   /* origine: x = -200 */
    g.translate(200, 0); g.fillStyle = "#050203"; g.fillRect(-200, 0, w, a); var i, j, k, x, y, c;
    c = g.createRadialGradient(CX, GY, 60, CX, GY, 1050); c.addColorStop(0, "#1c0305"); c.addColorStop(.16, "#3a0a0c"); c.addColorStop(.42, "#230809"); c.addColorStop(1, "#070203"); g.fillStyle = c; g.fillRect(-200, 0, w, a);
    /* le pieghe del palato: anelli di carne, sempre piu' larghi */
    for (i = 11; i >= 0; i--) {
      var rx = 215 + i * 96 + i * i * 2.4, ry = 330 + i * 46, P = [], n = 46; for (j = 0; j < n; j++) { var an = j / n * TAU, wv = 1 + .035 * Math.sin(an * 5 + i * 1.7) + .022 * Math.sin(an * 11 + i * 3.1); P.push([CX + Math.cos(an) * rx * wv, GY + Math.sin(an) * ry * wv]); }
      g.save(); via(g, P, true); g.lineWidth = 46; g.strokeStyle = "rgba(2,0,1,.42)"; g.stroke(); g.translate(0, -9); via(g, P, true); g.lineWidth = 15; g.strokeStyle = "rgba(" + (92 - i * 5) + "," + (20 - i) + ",18," + (.46 - i * .022) + ")"; g.stroke(); g.translate(0, -5); g.lineWidth = 2.6; g.setLineDash([26 + i * 5, 44, 9, 70]); g.lineDashOffset = i * 37; g.strokeStyle = "rgba(255,150,120," + (.26 - i * .014) + ")"; g.stroke(); g.setLineDash([]); g.restore();
    }
    /* le vene */
    function vena(x, y, an, l, sp, s) { if (sp < .7 || l < 8) return; var X = x, Y = y, q; g.strokeStyle = "rgba(" + (h(s) > .5 ? "76,8,14" : "28,6,20") + ",.62)"; for (q = 0; q < 9; q++) { an += (h(s + q * 3) - .5) * .7; var nx = X + Math.cos(an) * l / 5, ny = Y + Math.sin(an) * l / 5; g.lineWidth = sp * (1 - q / 11); g.beginPath(); g.moveTo(X, Y); g.lineTo(nx, ny); g.stroke(); X = nx; Y = ny; if (q % 3 === 2) vena(X, Y, an + (h(s + q) > .5 ? .8 : -.8), l * .55, sp * .6, s * 1.7 + q); } }
    g.lineCap = "round"; for (i = 0; i < 26; i++) { var a0 = i / 26 * TAU; vena(CX + Math.cos(a0) * 260, GY + Math.sin(a0) * 340, a0 + (h(i) - .5), 190 + h(i + 3) * 230, 5.5, i * 13.7 + 2); }
    /* quello che resta dell'ambulatorio: le piastrelle bianche, staccate, e la carne che ci cresce sopra */
    [[-120, 520, 700], [1230, 540, 760]].forEach(function (q, z) { for (y = 0; y < 9; y++) for (x = 0; x < 16; x++) { var s = x * 7.3 + y * 31.7 + z * 97, px = q[0] + x * 47, py = q[1] + y * 41; if (h(s) < .26 + Math.abs(x - 8) * .020 + (8 - y) * .05) continue; var v = 58 + h(s + 1) * 34 - y * 2; g.save(); g.translate(px + (h(s + 5) - .5) * 5, py + (h(s + 6) - .5) * 4); g.rotate((h(s + 7) - .5) * .06); g.fillStyle = "rgb(" + (v | 0) + "," + (v * .90 | 0) + "," + (v * .80 | 0) + ")"; g.fillRect(0, 0, 44, 38); g.fillStyle = "rgba(255,240,220,.10)"; g.fillRect(0, 0, 44, 2); g.fillStyle = "rgba(0,0,0,.45)"; g.fillRect(0, 35, 44, 3); if (h(s + 2) > .6) { g.strokeStyle = "rgba(8,2,2,.8)"; g.lineWidth = 1.3; g.beginPath(); g.moveTo(h(s + 3) * 44, 0); g.lineTo(h(s + 8) * 44, 20); g.lineTo(h(s + 9) * 44, 38); g.stroke(); } if (h(s + 4) > .72) macchia(g, 22, 19, 26, "rgba(96,6,6,.72)"); g.restore(); } });
    /* le mani di chi e' scivolato giu' */
    function manata(x, y, s, r, seme) { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, s); g.fillStyle = "rgba(118,6,6,.66)"; g.beginPath(); g.ellipse(0, 0, 15, 18, 0, 0, TAU); g.fill(); for (var f = -2; f <= 2; f++) { g.save(); g.rotate(f * .30); g.beginPath(); g.ellipse(0, -30 + Math.abs(f) * 2, 4.2, 15, 0, 0, TAU); g.fill(); g.restore(); } for (f = -2; f <= 2; f++) { var l = 60 + h(seme + f) * 170; c = g.createLinearGradient(0, 6, 0, l); c.addColorStop(0, "rgba(112,6,6,.60)"); c.addColorStop(1, "rgba(80,2,2,0)"); g.fillStyle = c; g.fillRect(f * 6 - 2.5, 6, 5, l); } g.restore(); }
    for (i = 0; i < 9; i++) manata(i < 4 ? 40 + i * 150 : 1240 + (i - 4) * 150, 560 + h(i * 3) * 150, .8 + h(i) * .5, (h(i + 9) - .5) * .7, i * 11);
    /* il pavimento: piastrelle bagnate, nere, che scendono verso il pozzo */
    c = g.createLinearGradient(0, F, 0, a); c.addColorStop(0, "#1a0709"); c.addColorStop(1, "#030101"); g.fillStyle = c; g.fillRect(-200, F, w, a - F); g.strokeStyle = "rgba(0,0,0,.75)"; g.lineWidth = 2; for (i = -30; i < 60; i++) { x = CX + (i - 15) * 74; g.beginPath(); g.moveTo(x, F); g.lineTo(CX + (x - CX) * 1.6, a); g.stroke(); } for (k = 0; k < 6; k++) { y = F + 4 + k * k * 6; g.beginPath(); g.moveTo(-200, y); g.lineTo(w - 200, y); g.stroke(); } g.fillStyle = "rgba(255,120,96,.16)"; g.fillRect(-200, F, w, 2);
    /* la gengiva di sopra, gonfia e bagnata */
    g.beginPath(); g.moveTo(-200, -10); for (x = -200; x <= w - 200; x += 20) g.lineTo(x, arcata(x) + 13 * Math.sin(x * .061) + 6 * Math.sin(x * .17)); g.lineTo(w - 200, -10); g.closePath(); c = g.createLinearGradient(0, 40, 0, 300); c.addColorStop(0, "#080203"); c.addColorStop(.35, "#2c0709"); c.addColorStop(1, "#4a0c0e"); g.fillStyle = c; g.fill(); for (i = 0; i < 150; i++) { x = -200 + h(i * 3.3) * w; y = arcata(x) - 6 - h(i * 5.1) * 60; g.fillStyle = "rgba(255,160,136," + (.05 + h(i) * .16) + ")"; g.beginPath(); g.ellipse(x, y, 5 + h(i + 2) * 22, 1.4 + h(i + 5) * 2, 0, 0, TAU); g.fill(); }
    /* il buio negli angoli */
    c = g.createRadialGradient(CX, GY + 60, 420, CX, GY + 60, 1280); c.addColorStop(0, "rgba(2,0,1,0)"); c.addColorStop(.55, "rgba(2,0,1,.42)"); c.addColorStop(1, "rgba(2,0,1,.94)"); g.fillStyle = c; g.fillRect(-200, 0, w, a);
  }
  function denti(g, w) { g.translate(200, 0); var x = -190, i = 0; while (x < w - 210) { var wi = 62 + h(i * 4.7) * 44, l = 96 + h(i * 2.9) * 92 + (Math.abs(x - CX) < 230 ? -34 : 0); if (h(i * 9.1) > .12) dente(g, x + wi / 2, arcata(x + wi / 2) + 6, wi, l, 1, i * 3.7 + 1, .10 + .34 * Math.min(1, Math.abs(x - CX) / 1000)); x += wi + 3 + h(i) * 8; i++; } }
  function dentiSotto(g, w, a) {   /* quelli davanti a te: neri, controluce */
    var x = -20, i = 0, c; while (x < w) { var wi = 96 + h(i * 5.3 + 7) * 60, l = 62 + h(i * 3.1 + 2) * 46; dente(g, x + wi / 2, a + 6, wi, l, -1, i * 5.9 + 40, .66); x += wi + 6; i++; }
    g.beginPath(); g.moveTo(0, a + 10); for (x = 0; x <= w; x += 20) g.lineTo(x, a - 24 + 9 * Math.sin(x * .043) + 4 * Math.sin(x * .13)); g.lineTo(w, a + 10); g.closePath(); c = g.createLinearGradient(0, a - 40, 0, a); c.addColorStop(0, "#3a090b"); c.addColorStop(1, "#090203"); g.fillStyle = c; g.fill();
  }
  /* un paziente: appeso per i piedi, avvolto. y = 0 il gancio */
  function paziente(k) { return function (g, w) {
    var c = w / 2, i, y; g.strokeStyle = "rgba(20,10,10,.95)"; g.lineWidth = 4; g.beginPath(); g.moveTo(c, 0); g.lineTo(c, 60); g.stroke();
    var P = [[c - 9, 56], [c - 20, 84], [c - 24, 150], [c - 40, 214], [c - 47, 280], [c - 41, 330], [c - 22, 354], [c + 20, 356], [c + 40, 332], [c + 46, 282], [c + 38, 214], [c + 24, 150], [c + 19, 84], [c + 9, 56]]; nera(g, P, .34, .20);
    g.save(); via(g, P, true); g.clip(); for (i = 0; i < 17; i++) { y = 70 + i * 17; g.strokeStyle = "rgba(196,160,140," + (.07 + h(i + k * 9) * .13) + ")"; g.lineWidth = 2; g.beginPath(); g.moveTo(c - 60, y + (h(i) - .5) * 26); g.quadraticCurveTo(c, y + 16, c + 60, y - 8 + h(i + 4) * 22); g.stroke(); } macchia(g, c + 8, 320, 60, "rgba(120,6,6,.6)"); g.restore();
    /* la testa al contrario, il sacco stretto: si vede dove preme la bocca */
    var T = [[c - 14, 350], [c - 32, 372], [c - 35, 404], [c - 20, 432], [c + 6, 438], [c + 29, 420], [c + 35, 390], [c + 24, 362], [c + 12, 350]]; nera(g, T, .34, .26); g.fillStyle = "rgba(90,30,26,.55)"; g.beginPath(); g.ellipse(c - 11, 398, 6, 5, 0, 0, TAU); g.ellipse(c + 12, 396, 6, 5, 0, 0, TAU); g.ellipse(c + 1, 376, 9, 6, 0, 0, TAU); g.fill();
    if (k === 1) { var B = sagomaArto([[c + 40, 318], [c + 58, 372], [c + 50, 432], [c + 56, 470]], [9, 7, 5, 4]); nera(g, B, .3, .2); for (i = -1; i <= 1; i++) { g.strokeStyle = "#040203"; g.lineWidth = 3.4; g.lineCap = "round"; g.beginPath(); g.moveTo(c + 56, 468); g.lineTo(c + 56 + i * 7, 496); g.stroke(); } }
  }; }
  /* la poltrona del dentista, con le cinghie, e la lampada */
  function poltrona(g) { var N = "#050304"; g.lineCap = "round"; g.lineJoin = "round";
    nera(g, [[118, 300], [100, 316], [96, 348], [206, 348], [202, 316], [182, 300]], .16, .30); nera(g, sagomaArto([[150, 306], [150, 250]], [15, 18]), .2, .3); nera(g, [[52, 214], [60, 254], [250, 256], [262, 226], [240, 216], [160, 222]], .34, .34); nera(g, [[50, 226], [18, 120], [14, 74], [38, 62], [62, 86], [94, 214]], .42, .22); nera(g, [[14, 78], [2, 44], [20, 30], [46, 44], [44, 72]], .42, .2); nera(g, [[246, 222], [288, 262], [312, 312], [296, 322], [262, 280], [226, 248]], .3, .34);
    g.strokeStyle = "rgba(150,108,86,.50)"; g.lineWidth = 7; g.beginPath(); g.moveTo(34, 146); g.quadraticCurveTo(66, 150, 84, 132); g.moveTo(120, 214); g.quadraticCurveTo(140, 196, 160, 222); g.moveTo(210, 218); g.quadraticCurveTo(226, 204, 240, 226); g.stroke(); g.fillStyle = "rgba(120,8,8,.75)"; g.beginPath(); g.ellipse(120, 222, 48, 6, .03, 0, TAU); g.fill();
    g.strokeStyle = N; g.lineWidth = 9; g.beginPath(); g.moveTo(196, 250); g.lineTo(236, 120); g.lineTo(150, 22); g.stroke(); g.strokeStyle = "rgba(236,222,214,.26)"; g.lineWidth = 1.6; g.beginPath(); g.moveTo(191, 248); g.lineTo(231, 119); g.lineTo(147, 25); g.stroke(); nera(g, [[116, 40], [128, 14], [162, 4], [182, 22], [160, 40], [136, 52]], .5, .1);
  }

  /* ---- il tempo: una posa dopo l'altra, e fra l'una e l'altra il buio ---- */
  var POSE = ["chino", "guarda", "rovescio", "via", "scende"], DUR = { chino: 8, guarda: 7, rovescio: 5.5, via: 4.2, scende: 6 }, st = null;
  function stato(t) {
    if (!st || t < st.t0 - 1 || t - st.t0 > 40) st = { n: 0, t0: t, posa: "chino", t: t, cuore: 0, suono: 0, apre: 0 };
    if (t - st.t0 > DUR[st.posa]) { st.n++; st.t0 = t; var prima = st.posa, r = h(st.n * 3.77 + 1.3); st.posa = prima === "chino" ? "guarda" : prima === "via" ? "scende" : r < .30 ? "rovescio" : r < .56 ? "via" : r < .78 ? "scende" : r < .90 ? "chino" : "guarda"; if (st.posa === prima) st.posa = "chino"; suona(62, 30, .9, .5, "sine"); suona(1900, 240, .16, .035, "sawtooth"); }
    var dt = fra(t - st.t, 0, .1); st.t = t; st.cuore += dt * (st.posa === "scende" ? 1.7 : st.posa === "guarda" ? 1.25 : .95); if (st.cuore >= 1) { st.cuore -= 1; suona(56, 38, .15, .34, "sine"); if (root.setTimeout) root.setTimeout(function () { suona(48, 34, .15, .24, "sine"); }, 170); }
    /* quanto e' vicino il coniglio */
    var R = M.RABBIT && M.RABBIT.get ? M.RABBIT.get() : null; st.rx = R ? R.x : CX - 400; var vuole = st.posa === "chino" ? 0 : 1 - li(150, 430, Math.abs(st.rx - CX)); st.apre += (vuole - st.apre) * Math.min(1, dt * 2.4); return st;
  }
  function suona(a, b, d, v, tipo) { if (M.SOUND && M.SOUND.nota) M.SOUND.nota(a, b, d, v, tipo); }
  function luce(t) {   /* 1 accesa, 0 spenta */
    var e = t - st.t0, r = DUR[st.posa] - e; if (e < .34) return 0; if (e < .60) return h(Math.floor(t * 23)) > .5 ? .8 : .1; if (r < .55) return h(Math.floor(t * 19)) > .42 ? .85 : .16; return .90 + .10 * Math.sin(t * 2.1) * (h(Math.floor(t * 9)) > .93 ? -3 : 1);
  }
  D.luce = function () { return st ? st.lu : 1; };
  function battito() { var c = st.cuore; return Math.exp(-c * 9) + .7 * Math.exp(-Math.abs(c - .20) * 14); }

  /* ---- IL FONDO ---------------------------------------------------- */
  D.fondo = function (ctx, room, t, cam) {
    stato(t); st.lu = luce(t); F = room.floorY; st.sx = cam.x; st.dx = cam.x + cam.w; var re = Math.sin(t * .62), bt = battito(), i, w = L + 400;
    ctx.save(); ctx.translate(CX, GY); ctx.scale(1 + .010 * re, 1 + .014 * re); ctx.translate(-CX, -GY); ctx.drawImage(tela("palato", w, 1040, .62, palato), -200, 0, w, 1040); ctx.restore();
    /* la gola: un buco che si stringe e si allarga, e in fondo il rosso */
    ctx.save(); ctx.translate(CX, GY + 40); ctx.scale(1 + .035 * re, 1 + .05 * re); var g = ctx.createRadialGradient(0, 40, 20, 0, 0, 330); g.addColorStop(0, "rgba(" + (96 + 70 * bt | 0) + ",8,8,.95)"); g.addColorStop(.38, "rgba(44,3,5,.96)"); g.addColorStop(.72, "rgba(10,1,2,.92)"); g.addColorStop(1, "rgba(10,1,2,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 238, 360, 0, 0, TAU); ctx.fill(); ctx.restore();
    /* i pazienti appesi, quelli lontani */
    [[612, .62, 0, .5], [1322, .70, 2, 1.9], [452, .80, 1, 3.1], [1478, .54, 0, 4.4]].forEach(function (q, k) { var y0 = arcata(q[0]) - 40, a = Math.sin(t * .5 + q[3]) * .030 + (k === 2 && Math.sin(t * .23) > .9 ? Math.sin(t * 21) * .022 : 0); ctx.save(); ctx.translate(q[0], y0); ctx.rotate(a); ctx.scale(q[1], q[1]); ctx.drawImage(tela("paz" + q[2], 160, 510, 1, paziente(q[2])), -80, 0, 160, 510); ctx.restore(); });
    /* i denti di sopra: ogni tanto l'arcata scende di un dito */
    var morso = li(.86, 1, Math.sin(t * .41)) * 16; ctx.drawImage(tela("denti", w, 420, .8, denti), -200, morso + 1.5 * re, w, 420);
    for (i = 0; i < 7; i++) { var bx = 160 + h(i * 7.1) * 1620, ph = (t * (.10 + h(i) * .10) + h(i * 3)) % 1, by = arcata(bx) + 120 + ph * ph * 640; if (by < F) { ctx.strokeStyle = "rgba(200,170,160,.22)"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(bx, arcata(bx) + 110); ctx.lineTo(bx, Math.min(by, arcata(bx) + 110 + (1 - ph) * 260 * ph * 3)); ctx.stroke(); ctx.fillStyle = "rgba(150,20,18,.8)"; ctx.beginPath(); ctx.ellipse(bx, by, 2.6, 6, 0, 0, TAU); ctx.fill(); } }
    /* la poltrona */
    ctx.drawImage(tela("poltrona", 330, 356, 1, poltrona), 486, F - 350, 330, 356); g = ctx.createRadialGradient(640, F - 336, 4, 640, F - 250, 190); g.addColorStop(0, "rgba(255,226,190," + (.34 * st.lu * (h(Math.floor(t * 11)) > .12 ? 1 : .2)).toFixed(3) + ")"); g.addColorStop(1, "rgba(255,200,150,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(622, F - 330); ctx.lineTo(500, F - 90); ctx.lineTo(720, F - 90); ctx.lineTo(660, F - 322); ctx.closePath(); ctx.fill();
    porta(ctx, room, t);
    /* il pozzo sotto di lui */
    g = ctx.createRadialGradient(CX, F + 34, 8, CX, F + 34, 210); g.addColorStop(0, "rgba(255,70,30," + (.60 + .3 * bt).toFixed(3) + ")"); g.addColorStop(.5, "rgba(140,10,8,.5)"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(CX, F + 34, 300, 62, 0, 0, TAU); ctx.fill(); ctx.fillStyle = "#020001"; ctx.beginPath(); ctx.ellipse(CX, F + 38, 168, 30, 0, 0, TAU); ctx.fill(); g = ctx.createRadialGradient(CX, F + 50, 4, CX, F + 44, 150); g.addColorStop(0, "rgba(255,120,50,.85)"); g.addColorStop(.5, "rgba(170,16,8,.55)"); g.addColorStop(1, "rgba(40,0,0,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(CX, F + 42, 150, 22, 0, 0, TAU); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = "lighter"; g = ctx.createRadialGradient(CX, F + 10, 10, CX, F - 180, 560); g.addColorStop(0, "rgba(255,46,24," + (.26 + .12 * bt).toFixed(3) + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(CX - 600, F - 760, 1200, 800); ctx.restore();
  };

  /* ---- L'USCITA: il cartello, la porta socchiusa, e chi c'e' ---- */
  function porta(ctx, room, t) {
    var e = room.exitSign; if (!e) return; var cx = e.x + e.w / 2, x0 = cx - 78, top = e.y + 116, lu = st.lu, g, vic = 1 - li(120, 620, Math.abs(st.rx - cx)), n = st.n % 4;
    ctx.fillStyle = "#020101"; ctx.fillRect(x0 - 26, top - 24, 208, F - top + 24); g = ctx.createLinearGradient(0, top, 0, F); g.addColorStop(0, "#a8b2b0"); g.addColorStop(.5, "#6d7674"); g.addColorStop(1, "#2a2e2e"); ctx.fillStyle = g; ctx.globalAlpha = .30 + .62 * lu; ctx.fillRect(x0 + 46, top, 110, F - top); ctx.globalAlpha = 1;
    /* chi c'e': a ogni buio e' piu' vicino. Quando ci sei davanti, e' andato via */
    if (vic < .82) { var s = [.62, .78, .98, 1.22][n], by = F + (s > 1 ? 26 : 0), al = 1 - li(.5, .82, vic); ctx.save(); ctx.beginPath(); ctx.rect(x0 + 46, top, 110, F - top); ctx.clip(); ctx.globalAlpha = al; ctx.translate(x0 + 104 + Math.sin(t * .4) * 3, by); ctx.scale(s, s); ctx.fillStyle = s < .8 ? "#1b1f1f" : "#060505"; via(ctx, [[-14, 0], [-16, -120], [-24, -210], [-34, -262], [-14, -286], [-10, -300], [-22, -328], [-18, -362], [2, -376], [22, -360], [24, -326], [11, -300], [15, -286], [35, -260], [25, -210], [17, -120], [15, 0]], true); ctx.fill(); ctx.beginPath(); ctx.lineWidth = 9; ctx.strokeStyle = ctx.fillStyle; ctx.moveTo(-30, -256); ctx.quadraticCurveTo(-46, -160, -36, -62); ctx.moveTo(31, -256); ctx.quadraticCurveTo(48, -160, 38, -58); ctx.stroke(); var bat = Math.sin(t * 1.3) > .985 ? .1 : 1; ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(-7 + (st.rx < cx ? -2 : 2), -338, 3.2, 3.6 * bat, 0, 0, TAU); ctx.ellipse(9 + (st.rx < cx ? -2 : 2), -338, 3.2, 3.6 * bat, 0, 0, TAU); ctx.fill(); ctx.restore(); }
    /* il battente, scrostato, con l'oblo' */
    g = ctx.createLinearGradient(x0 - 20, 0, x0 + 58, 0); g.addColorStop(0, "#0c0808"); g.addColorStop(.8, "#2b2422"); g.addColorStop(1, "#574a44"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0 - 16, top - 4); ctx.lineTo(x0 + 58, top + 18); ctx.lineTo(x0 + 58, F + 10); ctx.lineTo(x0 - 16, F); ctx.closePath(); ctx.fill(); ctx.fillStyle = "rgba(120,8,8,.7)"; for (var i = 0; i < 4; i++) ctx.fillRect(x0 + 6 + i * 10, top + 190 + h(i) * 22, 5, 50 + h(i + 3) * 60); ctx.strokeStyle = "rgba(230,220,210,.25)"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0 + 58, top + 18); ctx.lineTo(x0 + 58, F + 8); ctx.stroke();
    /* quattro dita sullo spigolo, dall'altra parte */
    for (i = 0; i < 4; i++) { ctx.strokeStyle = "#040203"; ctx.lineWidth = 8; ctx.lineCap = "round"; ctx.beginPath(); ctx.moveTo(x0 + 62, top + 150 + i * 13); ctx.quadraticCurveTo(x0 + 50, top + 146 + i * 13, x0 + 40 - (i === 1 ? 3 * Math.max(0, Math.sin(t * 2.2)) : 0), top + 154 + i * 14); ctx.stroke(); }
    g = ctx.createLinearGradient(0, F, 0, F + 90); g.addColorStop(0, "rgba(190,206,204," + (.22 * lu).toFixed(3) + ")"); g.addColorStop(1, "rgba(190,206,204,0)"); ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x0 + 50, F); ctx.lineTo(x0 + 156, F); ctx.lineTo(x0 + 110, F + 90); ctx.lineTo(x0 - 90, F + 90); ctx.closePath(); ctx.fill();
    /* EXIT: appeso a due catene, ne regge una. Il neon salta, e una lettera non torna */
    var on = lu > .3 || h(Math.floor(t * 27)) > .6, bt = .82 + .18 * Math.sin(t * 13) * Math.sin(t * 3.1), tre = Math.sin(t * .7) * .02 + .055; ctx.save(); ctx.translate(e.x + 14, e.y - 8); ctx.rotate(tre); ctx.strokeStyle = "#0b0505"; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-6, -150); ctx.stroke(); ctx.beginPath(); ctx.moveTo(e.w - 28, 0); ctx.lineTo(e.w - 20, -32); ctx.stroke();
    if (on) { ctx.save(); ctx.globalCompositeOperation = "lighter"; g = ctx.createRadialGradient(e.w / 2 - 14, 34, 8, e.w / 2 - 14, 34, 260); g.addColorStop(0, "rgba(255,30,20," + (.50 * bt).toFixed(3) + ")"); g.addColorStop(1, "rgba(0,0,0,0)"); ctx.fillStyle = g; ctx.fillRect(-260, -240, 640, 560); ctx.restore(); }
    ctx.fillStyle = "#0a0303"; ctx.fillRect(-20, 2, e.w + 12, e.h + 12); ctx.fillStyle = on ? "#5a0508" : "#160304"; ctx.fillRect(-14, 8, e.w, e.h); ctx.font = "700 44px Consolas, 'Lucida Console', monospace"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; "EXIT".split("").forEach(function (l, k) { var x = e.w * (k + .5) / 4 - 14, a = on ? (k === 2 && h(Math.floor(t * 7)) > .35 ? .22 : 1) : .12; ctx.save(); ctx.translate(x, 8 + e.h / 2 + 3); if (k === 1) ctx.rotate(.05); ctx.globalAlpha = a; ctx.fillStyle = "#ffd6cc"; if (on && a > .5) { ctx.shadowColor = "#ff2a1c"; ctx.shadowBlur = 18; } ctx.fillText(l, 0, 0); ctx.restore(); }); ctx.fillStyle = "rgba(120,6,6,.85)"; ctx.fillRect(6, e.h + 14, 3, 20 + 16 * Math.sin(t * .3)); ctx.fillRect(e.w * .6, e.h + 14, 2.4, 40); ctx.textBaseline = "alphabetic"; ctx.textAlign = "left"; ctx.restore();
  }

  /* ---- LUI ----------------------------------------------------------- */
  D.lui = function (ctx, x, y, t) {
    if (!st) stato(t); var p = st.posa, bt = battito(), lu = st.lu === undefined ? 1 : st.lu, assente = p === "via", giu = p === "scende" ? 118 : 0, re = Math.sin(t * .62) * 3, dx = fra((st.rx - x) / 500, -1, 1), i, k, g, tr = p === "guarda" || p === "rovescio" ? (h(Math.floor(t * 24)) > .90 ? 5 : 0) : 0;
    var osc = Math.sin(t * .37) * .014 + (assente ? Math.sin(t * 1.9) * .035 : 0); ctx.save(); ctx.translate(x, y); ctx.lineCap = "round"; ctx.lineJoin = "round";
    /* i ganci e i tiranti: vanno su, fra i denti */
    var mani = [[-292, -716], [292, -716]]; ctx.save(); ctx.translate(0, -800); ctx.rotate(osc); ctx.translate(0, 800 + giu);
    mani.forEach(function (m, d) { d = d ? 1 : -1; ctx.strokeStyle = "#0a0607"; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(m[0], m[1] - 6); ctx.lineTo(d * 330, -900 - giu); ctx.stroke(); ctx.strokeStyle = "rgba(236,222,214,.20)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(m[0] - 3, m[1] - 6); ctx.lineTo(d * 330 - 3, -900 - giu); ctx.stroke(); ctx.strokeStyle = "#1a1011"; ctx.lineWidth = 7; ctx.beginPath(); ctx.arc(m[0], m[1] + 6, 15, -Math.PI * .5, Math.PI * .7); ctx.stroke(); });
    if (assente) { ctx.fillStyle = "rgba(120,6,6,.8)"; mani.forEach(function (m) { ctx.beginPath(); ctx.ellipse(m[0] + 4, m[1] + 34 + (t * 60 + m[0]) % 90, 3, 7, 0, 0, TAU); ctx.fill(); }); ctx.restore(); ctx.restore(); return; }
    /* i nervi: escono dalla schiena e vanno nelle pareti, negli schermi. Il battito ci corre dentro */
    for (k = 0; k < 12; k++) { var d = k % 2 ? 1 : -1, y0 = -590 + (k >> 1) * 26, x1 = d * (360 + h(k) * 260), y1 = -560 + h(k + 4) * 420, qx = d * (150 + h(k + 7) * 90), qy = y0 + 130 + h(k + 2) * 90; ctx.strokeStyle = "rgba(60,8,10,.85)"; ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(d * 20, y0); ctx.quadraticCurveTo(qx, qy, x1, y1); ctx.stroke(); var u = (t * .55 + h(k)) % 1, v = 1 - u, px = v * v * d * 20 + 2 * v * u * qx + u * u * x1, py = v * v * y0 + 2 * v * u * qy + u * u * y1; macchia(ctx, px, py, 16, "rgba(255,60,40,.75)"); }
    ctx.translate(tr, re * .4);
    /* le zampe: lunghe, le ginocchia al contrario, gli zoccoli sul pozzo */
    [1, -1].forEach(function (d) { nera(ctx, sagomaArto([[d * 21, -366], [d * 40, -284], [d * 34, -226], [d * 10, -158], [d * 24, -96]], [16, 13, 12, 7, 6.5]), .30, .55); nera(ctx, [[d * 22 - 9, -102], [d * 22 + 9, -102], [d * 22 + 15, -66], [d * 22 + 2, -58], [d * 22 - 13, -66]], .24, .7); });
    /* le braccia: spalla, gomito, un altro gomito, il polso. Le dita pendono */
    mani.forEach(function (m, a) { var d = a ? 1 : -1; nera(ctx, sagomaArto([[d * 40, -566], [d * 104, -584], [d * 168, -528], [d * 232, -604], [d * 286, -700]], [20, 15, 13, 10, 8]), .50, .42); for (i = 0; i < 5; i++) { var a0 = (i - 2) * .16 * d, l = [70, 104, 118, 108, 80][i], w = Math.sin(t * 1.1 + i * 1.3 + d) * .05, x2 = m[0] + Math.sin(a0 + w) * l * .5, y2 = m[1] + 8 + l * .5, x3 = m[0] + Math.sin(a0 + w * 2.4) * l + d * 4, y3 = m[1] + 8 + l; nera(ctx, sagomaArto([[m[0] + (i - 2) * 4, m[1] + 4], [x2, y2], [x3, y3]], [6, 5, 1]), .34, .2); } });
    /* il busto: il petto largo, la vita di chi non mangia da sempre */
    var B = [[-16, -612], [-62, -588], [-80, -546], [-70, -486], [-40, -428], [-27, -396], [-36, -366], [-30, -338], [0, -346], [30, -338], [36, -366], [27, -396], [40, -428], [70, -486], [80, -546], [62, -588], [16, -612]]; nera(ctx, B, .55, .5);
    ctx.save(); via(ctx, B, true); ctx.clip(); g = ctx.createRadialGradient(-10, -514, 3, -10, -514, 120 + 40 * bt); g.addColorStop(0, "rgba(255,120,80," + (.80 + .2 * bt).toFixed(2) + ")"); g.addColorStop(.18, "rgba(230,30,18," + (.55 + .4 * bt).toFixed(2) + ")"); g.addColorStop(1, "rgba(120,4,4,0)"); ctx.fillStyle = g; ctx.fillRect(-120, -660, 240, 340);
    for (i = 0; i < 7; i++) { var ry = -574 + i * 22; ctx.strokeStyle = "#040203"; ctx.lineWidth = 10.5; ctx.beginPath(); ctx.moveTo(-84, ry - 16); ctx.quadraticCurveTo(-40, ry + 18, -3, ry - 2); ctx.moveTo(84, ry - 16); ctx.quadraticCurveTo(40, ry + 18, 3, ry - 2); ctx.stroke(); ctx.strokeStyle = "rgba(255,96,70,.24)"; ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(-84, ry - 20); ctx.quadraticCurveTo(-40, ry + 13, -3, ry - 7); ctx.moveTo(84, ry - 20); ctx.quadraticCurveTo(40, ry + 13, 3, ry - 7); ctx.stroke(); } ctx.strokeStyle = "#040203"; ctx.lineWidth = 8; ctx.beginPath(); ctx.moveTo(0, -610); ctx.lineTo(0, -436); ctx.stroke(); ctx.restore();
    testa(ctx, t, p, dx, lu, bt); ctx.restore();
    /* quello che gli cade di dosso */
    for (k = 0; k < 3; k++) { var c = (t * .55 + k / 3) % 1; ctx.fillStyle = "rgba(140,8,8," + (.95 - c * .4).toFixed(2) + ")"; ctx.beginPath(); ctx.ellipse(Math.sin(k * 7) * 26, -62 + giu + c * c * (92 - giu), 2.6, 6, 0, 0, TAU); ctx.fill(); }
    ctx.restore();
  };
  function testa(g, t, p, dx, lu, bt) {
    var ap = st.apre * (.85 + .15 * Math.sin(t * 7)), chino = p === "chino", rov = p === "rovescio", i, d, bocca = 26 + 132 * ap;
    g.save(); g.translate(0, -606); nera(g, sagomaArto([[0, 8], [chino ? 8 : 2, -28], [chino ? 16 : 3, -58]], [19, 15, 14]), .4, .3); g.translate(chino ? 18 : 4 + dx * 8, chino ? -56 : -74); g.rotate(chino ? .34 + .02 * Math.sin(t * .6) : rov ? Math.PI + .06 * Math.sin(t * 1.1) : dx * .12 + (Math.sin(t * .47) > .94 ? .30 : 0)); if (rov) g.translate(0, 10);
    /* le corna: su, in fuori, e poi tornano dentro */
    for (d = -1; d <= 1; d += 2) { nera(g, sagomaArto([[d * 22, -44], [d * 62, -84], [d * 126, -106], [d * 176, -72], [d * 184, -16], [d * 158, 14]], [15, 14, 12, 9.5, 6, 1]), .60, .2); g.strokeStyle = "rgba(236,222,214,.12)"; g.lineWidth = 2; for (i = 0; i < 7; i++) { var u = i / 7, cx = d * (46 + u * 126), cy = -72 - Math.sin(u * 2.6) * 40 + u * u * 44; g.beginPath(); g.moveTo(cx - d * 4, cy - 12); g.lineTo(cx + d * 3, cy + 11); g.stroke(); } }
    /* il cranio, lungo. La mandibola scende finche' non e' piu' una mandibola */
    nera(g, [[0, -62], [32, -54], [46, -24], [42, 10], [31, 38], [25, 58 + bocca * .55], [15, 78 + bocca], [0, 86 + bocca], [-15, 78 + bocca], [-25, 58 + bocca * .55], [-31, 38], [-42, 10], [-46, -24], [-32, -54]], .62, .35);
    if (ap > .04) { var by = 36, bl = 34 + bocca, bw = 15 + 7 * ap; via(g, [[0, by - 4], [bw, by + 12], [bw * .92, by + bl * .6], [bw * .5, by + bl], [0, by + bl + 4], [-bw * .5, by + bl], [-bw * .92, by + bl * .6], [-bw, by + 12]], true); var c = g.createLinearGradient(0, by, 0, by + bl); c.addColorStop(0, "#5a0608"); c.addColorStop(.5, "#1a0102"); c.addColorStop(1, "#6e0a0a"); g.fillStyle = c; g.fill(); g.save(); g.clip(); g.fillStyle = "#cbb994"; g.strokeStyle = "#2a120c"; g.lineWidth = 1; for (d = -1; d <= 1; d += 2) for (i = 0; i < 11; i++) { var ty = by + 6 + i * bl / 11, l = (7 + h(i + d) * 5) * (.6 + .4 * ap); g.beginPath(); g.moveTo(d * (bw + 3), ty - bl / 25); g.lineTo(d * (bw - l), ty); g.lineTo(d * (bw + 3), ty + bl / 25); g.closePath(); g.fill(); g.stroke(); } g.restore(); g.fillStyle = "rgba(180,150,140,.35)"; for (i = 0; i < 3; i++) g.fillRect((i - 1) * 7, by + bl * .3, 1, bl * (.4 + .2 * h(i))); }
    else { g.strokeStyle = "rgba(150,16,12,.65)"; g.lineWidth = 2; g.beginPath(); g.moveTo(-17, 46); g.quadraticCurveTo(0, 54, 17, 45); g.stroke(); }
    /* gli occhi: due punti bianchi. Al buio restano solo loro */
    if (!chino) { var bat = Math.sin(t * .9) > .985 ? .08 : 1, r = 5.2 + 2.2 * ap; for (d = -1; d <= 1; d += 2) { g.fillStyle = "rgba(90,8,8,.55)"; g.beginPath(); g.ellipse(d * 18, -4, 14, 11, d * .25, 0, TAU); g.fill(); macchia(g, d * 18 + dx * 3, -3, 24, "rgba(255,240,230,.26)"); g.fillStyle = "#fff"; g.beginPath(); g.ellipse(d * 18 + dx * 3, -3, r, r * bat, 0, 0, TAU); g.fill(); } }
    /* i capelli, bagnati, davanti */
    for (i = 0; i < 11; i++) { var hx = -36 + i * 7.2, hl = (chino ? 150 : 74) + h(i * 3) * 80; if (!chino && Math.abs(hx) < 24) continue; g.strokeStyle = "#040203"; g.lineWidth = 4.6; g.beginPath(); g.moveTo(hx, -46); g.quadraticCurveTo(hx * 1.3 + Math.sin(t * .8 + i) * 4, hl * .3, hx * 1.1 + Math.sin(t * .6 + i * 2) * 8, hl); g.stroke(); }
    g.restore();
  }

  /* ---- DAVANTI: i denti di sotto, il buio, e dove va quando non e' al suo posto ---- */
  D.davanti = function (ctx, room, t) {
    if (!st) return; var lu = st.lu === undefined ? 1 : st.lu, i, g, s, e = t - st.t0;
    /* le ceneri che salgono dal pozzo */
    ctx.save(); ctx.globalCompositeOperation = "lighter"; for (i = 0; i < 22; i++) { var ph = (t * (.16 + (i % 5) * .04) + i * .137) % 1; ctx.fillStyle = "rgba(255," + (70 + (i % 4) * 30) + ",40," + ((1 - ph) * .75).toFixed(2) + ")"; ctx.fillRect(CX + Math.sin(i * 12.9) * 130 + Math.sin(t * 1.4 + i) * 16, F + 30 - ph * 460, 2.6, 2.6); } ctx.restore();
    if (st.posa === "via" && e > .34) {   /* e' davanti al vetro: la mano entra di lato, e gli occhi stanno li' vicino */
      s = st.n % 2 ? 1 : -1; var en = li(.35, 2.0, e), bx = s > 0 ? st.dx - 250 : st.sx + 250; ctx.save(); ctx.translate(bx + s * (620 - 560 * en), F - 330 + Math.sin(t * 1.3) * 6); ctx.scale(-s, 1);
      nera(ctx, sagomaArto([[-340, 190], [-170, 60], [-40, 6]], [70, 46, 40]), .25, .2); for (i = 0; i < 5; i++) { var a = -.9 + i * .42, l = [170, 236, 260, 240, 190][i], w = Math.sin(t * 2.2 + i * 1.1) * .06; nera(ctx, sagomaArto([[-30 + Math.cos(a) * 20, 6 + Math.sin(a) * 26], [Math.cos(a - .25) * l * .55, Math.sin(a - .25 + w) * l * .55], [Math.cos(a + .10) * l, Math.sin(a + .16 + w) * l]], [20, 15, 3]), .30, .15); } ctx.fillStyle = "#040203"; ctx.beginPath(); ctx.arc(-30, 6, 62, 0, TAU); ctx.fill();
      ctx.restore(); ctx.save(); ctx.translate(bx + s * (170 - 70 * en), 330); ctx.globalAlpha = en; macchia(ctx, 0, 0, 260, "rgba(2,0,1,.96)", 1.3); for (i = -1; i <= 1; i += 2) { macchia(ctx, i * 38, 0, 60, "rgba(255,240,230,.40)"); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.ellipse(i * 38, 0, 11, Math.sin(t * 1.7) > .97 ? 1.2 : 12, 0, 0, TAU); ctx.fill(); } ctx.restore();
    }
    ctx.drawImage(tela("sotto", L + 400, 130, .7, dentiSotto), -200, F + 26 - 5 * Math.sin(t * .62), L + 400, 130);
    /* si spegne la luce. Restano gli occhi */
    if (lu < .75) { ctx.fillStyle = "rgba(1,0,0," + (.95 * (1 - lu / .75)).toFixed(3) + ")"; ctx.fillRect(-300, -120, L + 600, 1300); if (e < .34) { var q = st.posa === "chino" || st.posa === "via" ? null : st.posa; if (q) for (i = -1; i <= 1; i += 2) { macchia(ctx, CX + 4 + i * 18, F - 686 + (q === "scende" ? 118 : 0), 40, "rgba(255,240,230,.5)"); ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(CX + 4 + i * 18, F - 686 + (q === "scende" ? 118 : 0), 5.4, 0, TAU); ctx.fill(); } } }
  };
  /* per le prove dalla console: MUSEO.DIAVOLO.posa("via") */
  D.posa = function (p) { if (st && DUR[p]) { st.posa = p; st.t0 = st.t - .7; } return POSE; };
  D.stato = function () { return st; };
})(typeof window !== "undefined" ? window : globalThis);
