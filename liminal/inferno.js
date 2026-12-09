/* ============================================================
   liminal.exe — l'inferno dietro lo schermo.
   La scelta («Come vuoi entrare?») e' solo un monitor acceso su un
   banco arrugginito. Dopo un momento la camera si allontana e si
   vede dov'e': una cattedrale di server bruciati, cavi neri che
   pendono come liane, la lava sotto le grate, la nebbia. In mezzo
   un Cerbero di ferro e cavi che al posto delle teste ha tre
   televisori accesi (neve, e un volto). Sagome nere sulle
   passerelle, lumache di metallo che strisciano fra i tubi.
   Tutto disegnato qui, in un canvas, a strati (parallasse): niente
   immagini da scaricare, a parte il volto (liminal/artista.jpg).
   Un clic, un tocco o un tasto: si rientra nello schermo e si sceglie.
   Il suono e' fatto a mano col WebAudio: il ronzio, la corrente,
   il fuoco, la neve delle tv e, ogni tanto, le tre gole del Cerbero.
   Lo usa avvio.js:  LiminalInferno.avvia({ L, sezione, base })
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalInferno) return;

  var CSS = '' +
    '#liminal canvas.inferno{position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;display:none}' +
    '#liminal .inf-hint{position:fixed;left:0;right:0;bottom:22px;z-index:45;text-align:center;font:10px Consolas,monospace;letter-spacing:.32em;text-transform:uppercase;color:#cfcac2;opacity:0;transition:opacity .6s;pointer-events:none;text-shadow:0 0 8px #000}' +
    '#liminal .inf-hint b{color:#c4211c;font-weight:400}' +
    '#liminal .inf-suono{position:fixed;left:12px;bottom:12px;z-index:46;font:10px Consolas,monospace;letter-spacing:.18em;text-transform:uppercase;color:#7d8590;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.12);padding:5px 9px;cursor:pointer}' +
    '@media (max-width:600px){#liminal .inf-hint{bottom:48px}}' +
    '#liminal .inf-suono:hover,#liminal .inf-suono:focus-visible{color:#fff;border-color:#c4211c;outline:none}';

  function rng(s) { return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function tela(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeIO(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function easeO(p) { return 1 - Math.pow(1 - p, 3); }

  /* ---------------- dove sta ogni cosa, a inquadratura larga ---------------- */
  function geometria() {
    var W = innerWidth, H = innerHeight, asp = W / H, G = { W: W, H: H };
    if (asp >= 1.25) { G.f = asp > 1.9 ? 0.27 : 0.3; G.cx1 = W * 0.37; G.cy1 = H * 0.6; }
    else if (asp < 0.85) { G.f = 0.44; G.cx1 = W * 0.5; G.cy1 = H * 0.6; }
    else { G.f = 0.4; G.cx1 = W * 0.45; G.cy1 = H * 0.6; }
    G.sw = W * G.f; G.sh = H * G.f;
    var giu = G.cy1 + G.sh / 2 + G.sw * 0.32; if (giu > H * 0.97) G.cy1 -= giu - H * 0.97;   // il banco deve starci
    G.x0 = G.cx1 - G.sw / 2; G.y0 = G.cy1 - G.sh / 2;
    G.alto = asp < 0.85;
    G.hs = Math.min(H * 0.075, W * 0.06);   // l'altezza di una sagoma
    if (G.alto) { G.ax = W * 0.66; G.ay = G.y0 + G.sh * 0.1; G.q = W * 0.42; G.yF = G.ay - G.q * 0.04; G.pass = [[0, W * 0.42, H * 0.17], [W * 0.72, W, H * 0.25]]; }
    else { G.ax = W * 0.74; G.ay = H * 0.8; G.q = Math.min(H * 0.42, W * 0.28); G.yF = H * 0.74; G.pass = [[0, W * 0.3, H * 0.36], [W * 0.85, W, H * 0.44]]; }
    // le sagome: sulle passerelle e per terra, lontano dal monitor
    var r = rng(77), S = [];
    G.pass.forEach(function (p, j) { var n = j ? 2 : 3; for (var k = 0; k < n; k++) S.push({ x: p[0] + (p[1] - p[0]) * (0.15 + 0.7 * (k + r() * 0.6) / n), y: p[2], h: G.hs * (0.9 + r() * 0.15), ph: r() * 6, occhi: r() < 0.6 ? (r() < 0.5 ? '#ff3a24' : '#e9e2d6') : null }); });
    for (var k = 0; k < 5; k++) { var x = r() * W, y = G.yF + (H - G.yF) * (0.05 + r() * 0.25); if (x > G.x0 - G.sw * 0.5 && x < G.x0 + G.sw * 1.5 && y > G.y0) continue; S.push({ x: x, y: y, h: G.hs * (1.1 + (y - G.yF) / H * 2), ph: r() * 6, occhi: r() < 0.5 ? '#ff3a24' : null }); }
    G.sagome = S;
    var s = G.hs * 0.6;
    G.lumache = [{ x: W * 0.08, y: G.yF + (H - G.yF) * 0.35, s: s * 1.2, v: 0.006, dir: 1 }, { x: W * 0.6, y: G.yF + (H - G.yF) * 0.18, s: s, v: 0.004, dir: -1 }, { x: W * 0.9, y: G.yF + (H - G.yF) * 0.55, s: s * 1.5, v: 0.005, dir: -1 }];
    return G;
  }

  /* ---------------- gli strati fermi (si disegnano una volta) ---------------- */
  function fondo(c, G) {
    var W = G.W, H = G.H, r = rng(13), i, k;
    var g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#010101'); g.addColorStop(0.45, '#060303'); g.addColorStop(0.78, '#1c0604'); g.addColorStop(1, '#0d0302');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // la volta della cattedrale: i costoloni
    c.strokeStyle = 'rgba(22,15,15,.95)';
    for (i = 0; i < 7; i++) { c.lineWidth = 5 + r() * 16; var x = r() * W; c.beginPath(); c.moveTo(x - W * 0.7, H * 0.6); c.quadraticCurveTo(x, -H * 0.3 + r() * H * 0.2, x + W * 0.7, H * 0.6); c.stroke(); }
    // le torri dei server, lontane, coi led
    for (i = 0; i < 26; i++) {
      var w = W * (0.025 + r() * 0.06), h = H * (0.3 + r() * 0.55), xx = r() * W, yb = G.alto ? H * 0.5 : H * 0.8;
      c.fillStyle = 'rgb(' + (6 + r() * 7 | 0) + ',' + (4 + r() * 4 | 0) + ',' + (5 + r() * 4 | 0) + ')'; c.fillRect(xx, yb - h, w, h);
      c.fillStyle = 'rgba(0,0,0,.5)'; for (k = 0; k < h; k += 14) c.fillRect(xx, yb - h + k, w, 1);
      for (k = 0; k < h / 6; k++) { if (r() < 0.6) continue; c.fillStyle = r() < 0.6 ? 'rgba(255,42,26,' + (0.12 + r() * 0.5) + ')' : r() < 0.5 ? 'rgba(90,255,120,' + (0.06 + r() * 0.2) + ')' : 'rgba(233,226,214,' + (0.08 + r() * 0.25) + ')'; c.fillRect(xx + 2 + r() * Math.max(1, w - 6), yb - h + 3 + k * 6, 2, 1.5); }
    }
    // condotti del fumo
    for (i = 0; i < 4; i++) { var cx = r() * W, cw = W * (0.015 + r() * 0.02); c.fillStyle = '#0d0909'; c.fillRect(cx, 0, cw, H * (0.35 + r() * 0.3)); }
    // la luce della lava, da sotto
    var gl = c.createRadialGradient(W * 0.6, H * 1.05, 10, W * 0.6, H * 1.05, Math.max(W, H) * 0.62); gl.addColorStop(0, 'rgba(255,60,20,.3)'); gl.addColorStop(1, 'rgba(255,30,10,0)');
    c.fillStyle = gl; c.fillRect(0, 0, W, H);
    // i cavi che pendono dalla volta
    c.strokeStyle = 'rgba(3,2,2,.95)';
    for (i = 0; i < 38; i++) { c.lineWidth = 1 + r() * 4; var a = r() * W, b = a + (r() - 0.5) * W * 0.5, y = H * (0.12 + r() * 0.5); c.beginPath(); c.moveTo(a, -10); c.bezierCurveTo(a, y, b, y, b, -10); c.stroke(); }
    // le insegne rosse, mezze spente
    var fs = Math.round(Math.max(9, Math.min(W, H) * 0.022));
    ['NON USCIRE', 'SERVER 13', 'EXIT', 'ERRORE'].forEach(function (t, j) {
      var x = W * (0.04 + j * 0.25 + r() * 0.06), y = H * (G.alto ? 0.08 + r() * 0.12 : 0.18 + r() * 0.22);
      c.save(); c.font = 'bold ' + fs + 'px Consolas,monospace'; c.shadowColor = '#ff2a3a'; c.shadowBlur = 14;
      var w2 = c.measureText(t).width + 12; c.strokeStyle = 'rgba(255,60,80,.75)'; c.lineWidth = 1.5; c.strokeRect(x - 6, y - fs, w2, fs * 1.45);
      c.fillStyle = 'rgba(255,90,100,' + (0.5 + r() * 0.4) + ')'; c.fillText(t, x, y); c.restore();
    });
  }

  function passerella(c, G, x0, x1, y, r) {
    var h = G.hs * 0.45;
    c.fillStyle = '#100a09'; c.fillRect(x0, y, x1 - x0, h * 0.22);
    c.strokeStyle = '#1e1513'; c.lineWidth = Math.max(1.5, h * 0.06);
    c.beginPath(); c.moveTo(x0, y - h); c.lineTo(x1, y - h); c.moveTo(x0, y - h * 0.5); c.lineTo(x1, y - h * 0.5); c.stroke();
    for (var x = x0; x < x1; x += h * 0.9) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke(); }
    c.lineWidth = Math.max(2, h * 0.12);
    for (x = x0 + h; x < x1; x += h * (3 + r() * 2)) { c.beginPath(); c.moveTo(x, y + h * 0.2); c.lineTo(x + (r() - 0.5) * h, G.yF + h); c.stroke(); c.beginPath(); c.moveTo(x, y + h * 0.2); c.lineTo(x + h * 1.5, y + h * 3); c.stroke(); }
    c.strokeStyle = 'rgba(255,70,35,.3)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x0, y + h * 0.22); c.lineTo(x1, y + h * 0.22); c.stroke();
  }

  function cerbero(c, ax, ay, q) {
    // un cane di ferro, di profilo, che guarda a sinistra: il petto alto, la vita stretta, le zampe dietro piegate
    var r = rng(31), i, k;
    c.save(); c.translate(ax, ay); c.lineCap = 'round'; c.lineJoin = 'round';
    var ferro = '#0c0808', bordo = 'rgba(255,70,35,.42)';
    // il controluce: fumo e fuoco dietro la bestia, cosi' la sagoma si stacca
    var gh = c.createRadialGradient(-q * 0.2, -q * 0.85, q * 0.1, -q * 0.2, -q * 0.85, q * 1.5); gh.addColorStop(0, 'rgba(255,90,40,.26)'); gh.addColorStop(0.5, 'rgba(160,40,20,.12)'); gh.addColorStop(1, 'rgba(120,20,10,0)');
    c.fillStyle = gh; c.fillRect(-q * 1.8, -q * 2.4, q * 3.6, q * 2.6);
    function P(x, y) { return [x * q, y * q]; }
    function zampa(pts, w) {
      c.strokeStyle = ferro; c.lineWidth = w * q; c.beginPath(); c.moveTo(pts[0][0] * q, pts[0][1] * q); for (var j = 1; j < pts.length; j++) c.lineTo(pts[j][0] * q, pts[j][1] * q); c.stroke();
      c.strokeStyle = '#2e2320'; c.lineWidth = q * 0.016; c.beginPath(); c.moveTo(pts[0][0] * q + q * 0.03, pts[0][1] * q + q * 0.04); c.lineTo(pts[1][0] * q + q * 0.03, pts[1][1] * q); c.stroke();   // il pistone
      for (j = 1; j < pts.length - 1; j++) { c.fillStyle = '#0a0707'; c.beginPath(); c.arc(pts[j][0] * q, pts[j][1] * q, w * q * 0.62, 0, 7); c.fill(); }
      var e = pts[pts.length - 1]; c.strokeStyle = '#0d0909'; c.lineWidth = q * 0.02; for (var a = 0; a < 3; a++) { c.beginPath(); c.moveTo(e[0] * q, e[1] * q - q * 0.01); c.lineTo(e[0] * q - q * 0.09 + a * q * 0.03, e[1] * q + q * 0.012); c.stroke(); }
      c.strokeStyle = bordo; c.lineWidth = q * 0.01; c.beginPath(); c.moveTo(pts[pts.length - 2][0] * q + w * q * 0.4, pts[pts.length - 2][1] * q); c.lineTo(e[0] * q + w * q * 0.3, e[1] * q); c.stroke();
    }
    // le zampe dall'altra parte, piu' scure
    c.globalAlpha = 0.75;
    zampa([[-0.3, -0.6], [-0.33, -0.3], [-0.3, -0.02]], 0.07);
    zampa([[0.36, -0.58], [0.3, -0.34], [0.5, -0.17], [0.46, -0.02]], 0.07);
    c.globalAlpha = 1;
    // la coda: un fascio di cavi che si alza e si arriccia
    for (i = 0; i < 4; i++) { c.strokeStyle = i % 2 ? '#0e0a09' : '#1a1311'; c.lineWidth = q * (0.032 - i * 0.006); c.beginPath(); c.moveTo(q * 0.6, -q * 0.72); c.bezierCurveTo(q * 0.95, -q * 0.85 + i * 3, q * 1.05, -q * 1.1, q * 0.86 + i * 3, -q * 1.2); c.stroke(); }
    // il corpo: il petto alto davanti, la schiena che scende, la vita stretta
    var sil = [P(-0.74, -0.86), P(-0.55, -1.0), P(-0.2, -0.93), P(0.2, -0.86), P(0.52, -0.82), P(0.66, -0.68), P(0.58, -0.52), P(0.32, -0.5), P(0.08, -0.55), P(-0.2, -0.47), P(-0.52, -0.46), P(-0.72, -0.6)];
    c.fillStyle = ferro; c.beginPath(); c.moveTo(sil[0][0], sil[0][1]);
    for (i = 1; i <= sil.length; i++) { var a2 = sil[i % sil.length], b2 = sil[(i + 1) % sil.length]; c.quadraticCurveTo(a2[0], a2[1], (a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2); }
    c.fill();
    c.strokeStyle = 'rgba(255,140,100,.22)'; c.lineWidth = q * 0.01; c.stroke();   // il contorno, preso dal controluce
    // le costole, le piastre, i cavi scoperti sul fianco
    c.strokeStyle = '#2d2320'; c.lineWidth = q * 0.014;
    for (i = 0; i < 8; i++) { var x = -q * 0.48 + i * q * 0.075; c.beginPath(); c.moveTo(x, -q * 0.9 + i * q * 0.008); c.quadraticCurveTo(x + q * 0.05, -q * 0.7, x + q * 0.01, -q * 0.5 + i * q * 0.004); c.stroke(); }
    c.fillStyle = '#1f1714'; c.beginPath(); c.ellipse(q * 0.38, -q * 0.68, q * 0.17, q * 0.12, -0.2, 0, 7); c.fill();   // la piastra dell'anca
    c.strokeStyle = '#080505'; c.lineWidth = q * 0.01;
    for (i = 0; i < 12; i++) { var x1 = -q * 0.5 + r() * q * 0.95, y1 = -q * (0.55 + r() * 0.25); c.beginPath(); c.moveTo(x1, y1); c.bezierCurveTo(x1 + q * 0.1, y1 + q * 0.1, x1 + q * 0.22, y1 + q * 0.04, x1 + q * 0.28, y1 - q * 0.05); c.stroke(); }
    for (i = 0; i < 13; i++) { var t2 = i / 12, sx2 = -0.55 + t2 * 1.1, sy2 = -1.0 + t2 * 0.16; c.fillStyle = '#241a16'; c.fillRect(q * sx2 - q * 0.025, q * sy2 - q * 0.035, q * 0.05, q * 0.04); }   // la spina dorsale
    // il cuore: un nucleo rosso nel petto
    var gc = c.createRadialGradient(-q * 0.5, -q * 0.72, 1, -q * 0.5, -q * 0.72, q * 0.15); gc.addColorStop(0, 'rgba(255,110,40,.95)'); gc.addColorStop(1, 'rgba(255,40,10,0)');
    c.fillStyle = gc; c.beginPath(); c.arc(-q * 0.5, -q * 0.72, q * 0.15, 0, 7); c.fill();
    // il bordo di sotto, rosso della lava
    c.strokeStyle = bordo; c.lineWidth = q * 0.013; c.beginPath(); c.moveTo(sil[11][0], sil[11][1]); c.quadraticCurveTo(sil[10][0], sil[10][1], sil[9][0], sil[9][1]); c.quadraticCurveTo(sil[8][0], sil[8][1], sil[7][0], sil[7][1]); c.quadraticCurveTo(sil[6][0], sil[6][1], sil[5][0], sil[5][1]); c.stroke();
    // le zampe da questa parte: davanti dritte, dietro col garretto
    zampa([[-0.46, -0.62], [-0.5, -0.3], [-0.46, 0]], 0.085);
    zampa([[0.44, -0.62], [0.36, -0.36], [0.6, -0.18], [0.56, 0]], 0.085);
    // i colli: tre fasci di cavi che salgono dal petto alle tre teste
    var teste = [[-1.0, -1.18, -0.28], [-0.58, -1.48, -0.04], [-0.14, -1.3, 0.24]];
    teste.forEach(function (t) {
      for (k = 0; k < 6; k++) { c.strokeStyle = k % 2 ? '#0d0908' : '#1e1613'; c.lineWidth = q * (0.04 - k * 0.004); c.beginPath(); c.moveTo(-q * 0.62 + k * q * 0.03, -q * 0.9); c.bezierCurveTo(-q * 0.66, -q * 1.12, q * t[0] * 0.8, q * t[1] * 0.85, q * t[0] + k * q * 0.012 - q * 0.03, q * t[1] + q * 0.13); c.stroke(); }
      c.strokeStyle = bordo; c.lineWidth = q * 0.008; c.beginPath(); c.moveTo(-q * 0.6, -q * 0.9); c.bezierCurveTo(-q * 0.64, -q * 1.12, q * t[0] * 0.8, q * t[1] * 0.85, q * t[0], q * t[1] + q * 0.13); c.stroke();
    });
    c.restore();
    return teste.map(function (t) { return { x: ax + q * t[0], y: ay + q * t[1], rot: t[2], s: q * 0.34 }; });
  }

  function lontani(c, G) {   // le passerelle e il Cerbero (le teste si muovono: si disegnano a ogni fotogramma)
    var r = rng(55);
    G.pass.forEach(function (p) { passerella(c, G, p[0], p[1], p[2], r); });
    // il mucchio di rottami sotto il Cerbero
    c.fillStyle = '#0d0908';
    for (var i = 0; i < 16; i++) { var x = G.ax + (r() - 0.5) * G.q * 1.8, y = G.ay + r() * G.q * 0.05, w = G.q * (0.08 + r() * 0.2); c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w * 0.3, y - w * (0.3 + r() * 0.4)); c.lineTo(x + w * 0.5, y - w * 0.2 * r()); c.lineTo(x + w, y); c.fill(); }
    G.teste = cerbero(c, G.ax, G.ay, G.q);
  }

  function pavimento(c, lava, G) {
    var W = G.W, H = G.H, yF = G.yF, r = rng(91), i;
    var g = c.createLinearGradient(0, yF, 0, H); g.addColorStop(0, '#0d0807'); g.addColorStop(1, '#170d0a');
    c.fillStyle = g; c.fillRect(0, yF, W, H - yF);
    // le grate: righe che si allargano verso di te, e le linee che scappano al fondo
    c.strokeStyle = 'rgba(40,28,24,.8)'; c.lineWidth = 1;
    for (var y = yF, d = 3; y < H; y += d, d *= 1.25) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    var vx = W * 0.55, vy = yF - (H - yF) * 1.6;
    for (i = -24; i <= 24; i++) { c.beginPath(); c.moveTo(vx + (W * 0.05) * i * ((yF - vy) / (H - vy)), yF); c.lineTo(vx + W * 0.05 * i, H); c.stroke(); }
    // la lava nelle crepe: su un foglio a parte, cosi' pulsa
    var lc = lava.getContext('2d'), sc = lava.width / W; lc.setTransform(sc, 0, 0, sc, 0, 0); lc.clearRect(0, 0, W, H);
    lc.lineCap = 'round'; lc.shadowColor = '#ff3010'; lc.shadowBlur = 10;
    for (i = 0; i < 22; i++) {
      var x = r() * W, y2 = yF + r() * (H - yF), n = 4 + (r() * 6 | 0);
      lc.strokeStyle = r() < 0.5 ? '#ff5a1a' : '#ff8a2a'; lc.lineWidth = 1 + r() * 3 * (y2 - yF) / (H - yF) + 0.5;
      lc.beginPath(); lc.moveTo(x, y2); for (var k = 0; k < n; k++) { x += (r() - 0.3) * W * 0.06; y2 += (r() - 0.5) * (H - yF) * 0.06; lc.lineTo(x, y2); } lc.stroke();
    }
    for (i = 0; i < 6; i++) { var px = r() * W, py = yF + (0.2 + r() * 0.8) * (H - yF), pw = W * (0.03 + r() * 0.06); var gp = lc.createRadialGradient(px, py, 1, px, py, pw); gp.addColorStop(0, 'rgba(255,150,60,.9)'); gp.addColorStop(0.4, 'rgba(255,60,20,.55)'); gp.addColorStop(1, 'rgba(255,30,10,0)'); lc.fillStyle = gp; lc.beginPath(); lc.ellipse(px, py, pw, pw * 0.25, 0, 0, 7); lc.fill(); }
    c.drawImage(lava, 0, 0, W, H);
    // i tubi per terra
    for (i = 0; i < 4; i++) { var ty = yF + (H - yF) * (0.1 + r() * 0.5), tw = Math.max(4, (ty - yF) * 0.12 + 4); c.strokeStyle = '#140d0b'; c.lineWidth = tw; c.beginPath(); c.moveTo(-10, ty); c.bezierCurveTo(W * 0.3, ty - tw, W * 0.6, ty + tw * 2, W * (0.5 + r() * 0.6), ty + tw); c.stroke(); c.strokeStyle = 'rgba(255,80,40,.18)'; c.lineWidth = tw * 0.2; c.stroke(); }
  }

  function banco(c, G) {
    var x0 = G.x0, y0 = G.y0, sw = G.sw, sh = G.sh, r = rng(7), i, H = G.H;
    var p = sw * 0.05, bx = x0 - p, by = y0 - p, bw = sw + p * 2, bh = sh + p * 2.3;
    var top = by + bh + sw * 0.1, front = top + sw * 0.14;
    // la luce dello schermo, dietro e sul banco
    var gl = c.createRadialGradient(G.cx1, G.cy1, sw * 0.2, G.cx1, G.cy1 + sh * 0.4, sw * 1.3); gl.addColorStop(0, 'rgba(200,190,180,.16)'); gl.addColorStop(1, 'rgba(200,190,180,0)');
    c.fillStyle = gl; c.fillRect(G.cx1 - sw * 1.5, G.cy1 - sw, sw * 3, sw * 2.5);
    // il banco: il piano arrugginito, lo spessore, le gambe
    var L0 = x0 - sw * 0.38, R0 = x0 + sw * 1.38, L1 = x0 - sw * 0.52, R1 = x0 + sw * 1.52;
    c.fillStyle = '#0a0706'; c.fillRect(L1 + sw * 0.04, front, sw * 0.12, H - front + 5); c.fillRect(R1 - sw * 0.16, front, sw * 0.12, H - front + 5);
    c.fillStyle = '#100b09'; c.fillRect(R1 - sw * 0.62, front, sw * 0.42, H - front + 5);   // la cassettiera
    c.strokeStyle = '#1e1512'; c.lineWidth = 2; for (i = 1; i < 4; i++) { var dy = front + (H - front) * i / 4; c.beginPath(); c.moveTo(R1 - sw * 0.6, dy); c.lineTo(R1 - sw * 0.22, dy); c.stroke(); }
    var gt = c.createLinearGradient(0, top, 0, front); gt.addColorStop(0, '#2b1d16'); gt.addColorStop(1, '#3a261b');
    c.fillStyle = gt; c.beginPath(); c.moveTo(L0, top); c.lineTo(R0, top); c.lineTo(R1, front); c.lineTo(L1, front); c.closePath(); c.fill();
    c.fillStyle = '#140d0a'; c.fillRect(L1, front, R1 - L1, sw * 0.05);
    c.save(); c.clip();
    for (i = 0; i < 500; i++) { c.fillStyle = r() < 0.5 ? 'rgba(140,60,20,' + r() * 0.35 + ')' : 'rgba(0,0,0,' + r() * 0.4 + ')'; c.fillRect(L1 + r() * (R1 - L1), top + r() * (front - top), 1 + r() * 4, 1 + r() * 2); }
    c.restore();
    c.strokeStyle = 'rgba(255,90,50,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(L1, front); c.lineTo(R1, front); c.stroke();
    // la tastiera, il mouse
    var kx = x0 + sw * 0.14, ky = top + (front - top) * 0.32, kw = sw * 0.66, kh = (front - top) * 0.42;
    c.fillStyle = '#121112'; c.beginPath(); c.moveTo(kx + kw * 0.04, ky); c.lineTo(kx + kw * 0.96, ky); c.lineTo(kx + kw, ky + kh); c.lineTo(kx, ky + kh); c.closePath(); c.fill();
    c.strokeStyle = '#2a2827'; c.lineWidth = 0.8; for (i = 1; i < 5; i++) { c.beginPath(); c.moveTo(kx + kw * 0.03, ky + kh * i / 5); c.lineTo(kx + kw * 0.97, ky + kh * i / 5); c.stroke(); } for (i = 1; i < 16; i++) { c.beginPath(); c.moveTo(kx + kw * i / 16, ky); c.lineTo(kx + kw * i / 16, ky + kh); c.stroke(); }
    c.fillStyle = '#151314'; c.beginPath(); c.ellipse(x0 + sw * 0.95, ky + kh * 0.5, sw * 0.035, kh * 0.35, 0, 0, 7); c.fill();
    // due scatole coi pomelli e i led
    [[x0 - sw * 0.34, 0.26], [x0 + sw * 1.07, 0.22]].forEach(function (b, j) {
      var w = sw * b[1], h = w * 0.5, yb = top + (front - top) * 0.15 - h;
      c.fillStyle = '#1d1714'; c.fillRect(b[0], yb, w, h); c.fillStyle = '#2a201b'; c.fillRect(b[0], yb, w, h * 0.12);
      for (var k = 0; k < 4; k++) { c.fillStyle = '#0b0908'; c.beginPath(); c.arc(b[0] + w * (0.15 + k * 0.2), yb + h * 0.6, h * 0.12, 0, 7); c.fill(); }
      c.fillStyle = j ? '#3aff6a' : '#ff2a1a'; c.fillRect(b[0] + w * 0.85, yb + h * 0.25, 2, 2);
    });
    // il monitor: la cornice, il mento, il collo e la base
    c.fillStyle = '#0d0c0c'; c.fillRect(G.cx1 - sw * 0.05, by + bh - 2, sw * 0.1, top - (by + bh) + (front - top) * 0.25);
    c.beginPath(); c.ellipse(G.cx1, top + (front - top) * 0.25, sw * 0.17, (front - top) * 0.13, 0, 0, 7); c.fill();
    var gb = c.createLinearGradient(0, by, 0, by + bh); gb.addColorStop(0, '#2a2725'); gb.addColorStop(1, '#141312');
    c.fillStyle = gb; rr(c, bx, by, bw, bh, sw * 0.02); c.fill();
    c.strokeStyle = 'rgba(220,210,200,.12)'; c.lineWidth = 1; c.stroke();
    c.fillStyle = '#020202'; c.fillRect(x0 - 1, y0 - 1, sw + 2, sh + 2);
    c.fillStyle = '#ff2a1a'; c.fillRect(bx + bw - p * 1.2, by + bh - p * 0.75, 3, 3);
    c.fillStyle = 'rgba(200,195,185,.35)'; c.font = Math.max(7, Math.round(p * 0.45)) + 'px Consolas,monospace'; c.fillText('liminal', bx + p, by + bh - p * 0.45);
    c.strokeStyle = 'rgba(255,70,35,.35)'; c.beginPath(); c.moveTo(bx + 3, by + bh); c.lineTo(bx + bw - 3, by + bh); c.stroke();
    // i cavi aggrovigliati, giu' dal banco
    for (i = 0; i < 16; i++) {
      var sx = r() < 0.5 ? x0 + sw * (0.1 + r() * 0.8) : (r() < 0.5 ? x0 - sw * 0.25 : x0 + sw * 1.15), sy = top + (front - top) * r() * 0.3, ex = L1 + r() * (R1 - L1) * 1.1 - sw * 0.05;
      c.strokeStyle = r() < 0.7 ? '#060505' : '#1a0e0c'; c.lineWidth = 1.2 + r() * 2.5;
      c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(sx + (r() - 0.5) * sw * 0.6, front + sw * 0.05, ex + (r() - 0.5) * sw * 0.3, front - sw * 0.02, ex, H + 10); c.stroke();
    }
  }

  function davanti(c, G) {
    var W = G.W, H = G.H, r = rng(5), t = Math.min(W, H);
    function tubo(punti, w) {
      c.lineCap = 'butt'; c.lineJoin = 'round';
      [[w, '#170f0d'], [w * 0.6, '#24170f'], [w * 0.18, 'rgba(255,120,70,.22)']].forEach(function (s, k) { c.strokeStyle = s[1]; c.lineWidth = s[0]; c.beginPath(); c.moveTo(punti[0][0], punti[0][1] - (k === 2 ? w * 0.22 : 0)); for (var i = 1; i < punti.length; i++) c.lineTo(punti[i][0], punti[i][1] - (k === 2 ? w * 0.22 : 0)); c.stroke(); });
    }
    var w = t * 0.09;
    tubo([[-w, H * 0.8], [W * 0.07, H * 0.8], [W * 0.07, H + w]], w);
    c.fillStyle = '#0f0907'; c.fillRect(W * 0.07 - w * 0.65, H * 0.9, w * 1.3, w * 0.25); c.fillRect(-2, H * 0.8 - w * 0.65, w * 0.25, w * 1.3);
    tubo([[W + w, H * 0.72], [W * 0.9, H * 0.72], [W * 0.9, H + w]], w * 0.8);
    c.fillRect(W * 0.9 - w * 0.55, H * 0.83, w * 1.1, w * 0.22);
    c.strokeStyle = '#030202';
    for (var i = 0; i < 6; i++) { c.lineWidth = 3 + r() * 6; var a = r() * W * 0.35, y = H * (0.1 + r() * 0.25); c.beginPath(); c.moveTo(a - W * 0.1, -20); c.bezierCurveTo(a, y, a + W * 0.1, y, a + W * 0.18, -20); c.stroke(); }
  }

  /* ---------------- le cose che si muovono ---------------- */
  function sagoma(c, o, t) {
    var x = o.x + Math.sin(t * 0.7 + o.ph) * o.h * 0.02, y = o.y, h = o.h;
    c.fillStyle = '#030202'; c.strokeStyle = '#030202'; c.lineCap = 'round';
    c.beginPath(); c.arc(x, y - h * 0.9, h * 0.075, 0, 7); c.fill();
    c.beginPath(); c.moveTo(x - h * 0.11, y - h * 0.8); c.lineTo(x + h * 0.11, y - h * 0.8); c.lineTo(x + h * 0.07, y - h * 0.44); c.lineTo(x - h * 0.07, y - h * 0.44); c.fill();
    c.lineWidth = h * 0.06; c.beginPath(); c.moveTo(x - h * 0.04, y - h * 0.46); c.lineTo(x - h * 0.06, y); c.moveTo(x + h * 0.04, y - h * 0.46); c.lineTo(x + h * 0.05, y);
    c.moveTo(x - h * 0.1, y - h * 0.78); c.lineTo(x - h * 0.13, y - h * 0.45); c.moveTo(x + h * 0.1, y - h * 0.78); c.lineTo(x + h * 0.14, y - h * 0.47); c.stroke();
    if (o.occhi && Math.sin(t * 0.9 + o.ph * 3) > -0.93) { c.fillStyle = o.occhi; c.fillRect(x - h * 0.035, y - h * 0.915, h * 0.018, h * 0.012); c.fillRect(x + h * 0.012, y - h * 0.915, h * 0.018, h * 0.012); }
  }

  function lumaca(c, x, y, s, dir, t) {
    c.save(); c.translate(x, y); c.scale(dir, 1);
    var g = c.createLinearGradient(-s * 4, 0, 0, 0); g.addColorStop(0, 'rgba(140,200,200,0)'); g.addColorStop(1, 'rgba(170,150,230,.22)');
    c.fillStyle = g; c.fillRect(-s * 4, -s * 0.04, s * 4, s * 0.09);
    c.fillStyle = '#0b0908'; c.beginPath(); c.moveTo(-s * 0.95, 0); c.quadraticCurveTo(0, -s * 0.06, s * 0.95, -s * 0.12); c.quadraticCurveTo(s * 1.18, -s * 0.36, s * 0.9, -s * 0.44); c.lineTo(s * 0.45, -s * 0.2); c.closePath(); c.fill();
    c.strokeStyle = '#0b0908'; c.lineWidth = s * 0.05; var on = Math.sin(t * 2.1) * s * 0.05;
    c.beginPath(); c.moveTo(s * 0.98, -s * 0.38); c.lineTo(s * 1.2, -s * 0.82 + on); c.moveTo(s * 0.88, -s * 0.4); c.lineTo(s * 0.98, -s * 0.8 - on); c.stroke();
    c.fillStyle = '#ff3a24'; c.fillRect(s * 1.18, -s * 0.86 + on, s * 0.05, s * 0.05);
    var cx = -s * 0.15, cy = -s * 0.5, gs = c.createRadialGradient(cx - s * 0.15, cy - s * 0.2, 1, cx, cy, s * 0.5); gs.addColorStop(0, '#4a403b'); gs.addColorStop(1, '#0d0b0a');
    c.fillStyle = gs; c.beginPath(); c.arc(cx, cy, s * 0.48, 0, 7); c.fill();
    c.strokeStyle = 'rgba(160,130,120,.55)'; c.lineWidth = Math.max(1, s * 0.03); c.beginPath();
    for (var a = 0; a < 15; a += 0.25) { var rr2 = s * 0.44 * (1 - a / 15.5), px = cx + Math.cos(a) * rr2, py = cy + Math.sin(a) * rr2; if (a) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
    c.strokeStyle = 'rgba(255,70,35,.45)'; c.beginPath(); c.arc(cx, cy, s * 0.48, 0.3, Math.PI - 0.3); c.stroke();
    c.restore();
  }

  function tv(c, h, t, i, sch, rabbia) {
    var s = h.s, a = h.rot + Math.sin(t * 0.7 + i * 2) * 0.05 + (rabbia ? Math.sin(t * 40 + i) * 0.04 * rabbia : 0);
    c.save(); c.translate(h.x + Math.sin(t * 0.5 + i) * s * 0.04, h.y + Math.cos(t * 0.6 + i * 1.3) * s * 0.03); c.rotate(a);
    c.fillStyle = '#121010'; c.beginPath(); c.moveTo(-s * 0.4, -s * 0.36); c.lineTo(s * 0.4, -s * 0.36); c.lineTo(s * 0.3, s * 0.5); c.lineTo(-s * 0.3, s * 0.5); c.closePath(); c.fill();   // il tubo dietro
    c.fillStyle = '#2a2623'; rr(c, -s * 0.62, -s * 0.46, s * 1.24, s * 0.92, s * 0.08); c.fill();
    c.strokeStyle = 'rgba(255,70,35,.35)'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = '#0d0c0c'; c.fillRect(s * 0.38, s * 0.3, s * 0.12, s * 0.06);
    var w = s * 0.94, hh = s * 0.68;
    c.save(); rr(c, -w / 2, -hh / 2 - s * 0.04, w, hh, s * 0.1); c.clip(); c.drawImage(sch, -w / 2, -hh / 2 - s * 0.04, w, hh); c.restore();
    c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 1.2); g.addColorStop(0, 'rgba(170,230,210,' + (0.16 + rabbia * 0.2) + ')'); g.addColorStop(1, 'rgba(170,230,210,0)');
    c.fillStyle = g; c.fillRect(-s * 1.3, -s * 1.3, s * 2.6, s * 2.6);
    c.restore();
  }

  /* ---------------- il suono ---------------- */
  function creaSuono() {
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
    var ac; try { ac = new AC(); } catch (e) { return null; }
    var out = ac.createGain(); out.gain.value = 0; out.connect(ac.destination);
    var comp = ac.createDynamicsCompressor(); comp.connect(out);
    var buf = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    function rumore(filtro, f, q, g) { var s = ac.createBufferSource(); s.buffer = buf; s.loop = true; var b = ac.createBiquadFilter(); b.type = filtro; b.frequency.value = f; b.Q.value = q; var gg = ac.createGain(); gg.gain.value = g; s.connect(b); b.connect(gg); gg.connect(comp); s.start(); return gg; }
    // il ronzio basso: tre seghe stonate sotto un passa-basso che respira
    var lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 120; lp.Q.value = 6; var gD = ac.createGain(); gD.gain.value = 0.2; lp.connect(gD); gD.connect(comp);
    [36.7, 37.3, 55.1].forEach(function (fq) { var o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; o.connect(lp); o.start(); });
    var lfo = ac.createOscillator(); lfo.frequency.value = 0.06; var lg = ac.createGain(); lg.gain.value = 45; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
    // la corrente: i 50 Hz e le armoniche
    var h = ac.createOscillator(); h.type = 'square'; h.frequency.value = 50; var hf = ac.createBiquadFilter(); hf.type = 'bandpass'; hf.frequency.value = 150; hf.Q.value = 3; var hg = ac.createGain(); hg.gain.value = 0.025; h.connect(hf); hf.connect(hg); hg.connect(comp); h.start();
    var fuoco = rumore('bandpass', 1400, 0.8, 0), lava = rumore('lowpass', 90, 0.7, 0.35), neve = rumore('highpass', 3500, 0.7, 0.012);
    var vivo = true;
    var tm = setInterval(function () {   // il fuoco crepita: piccoli scoppi sparsi
      if (!vivo) return; var t0 = ac.currentTime;
      for (var k = 0; k < 3; k++) if (Math.random() < 0.55) { var tt = t0 + Math.random() * 0.12; fuoco.gain.setValueAtTime(0.04 + Math.random() * 0.16, tt); fuoco.gain.exponentialRampToValueAtTime(0.0008, tt + 0.02 + Math.random() * 0.05); }
    }, 120);
    function ringhio() {   // le tre gole, una dopo l'altra: seghe che scendono, distorte; le tv gracchiano
      if (!vivo) return; var t = ac.currentTime + 0.05;
      var ws = ac.createWaveShaper(), cu = new Float32Array(256); for (var j = 0; j < 256; j++) cu[j] = Math.tanh((j / 128 - 1) * 4); ws.curve = cu;
      var f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 520; var g = ac.createGain(); g.gain.value = 0; ws.connect(f); f.connect(g); g.connect(comp);
      [0, 0.35, 0.8].forEach(function (dt, k) {
        var o = ac.createOscillator(), b = 58 + k * 9; o.type = 'sawtooth'; o.frequency.setValueAtTime(b * 1.4, t + dt); o.frequency.exponentialRampToValueAtTime(b * 0.8, t + dt + 1.8);
        var am = ac.createOscillator(), amg = ac.createGain(); am.frequency.value = 23 + k * 4; amg.gain.value = b * 0.15; am.connect(amg); amg.connect(o.frequency);
        o.connect(ws); o.start(t + dt); am.start(t + dt); o.stop(t + dt + 2.2); am.stop(t + dt + 2.2);
      });
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.3, t + 0.3); g.gain.setValueAtTime(0.3, t + 2.2); g.gain.exponentialRampToValueAtTime(0.001, t + 3.2);
      neve.gain.setValueAtTime(0.06, t + 0.1); neve.gain.exponentialRampToValueAtTime(0.012, t + 1.5);
      setTimeout(function () { try { ws.disconnect(); g.disconnect(); } catch (e) { } }, 4000);
    }
    var ultimo = -1;
    return {
      volume: function (v) { if (Math.abs(v - ultimo) < 0.01) return; ultimo = v; try { out.gain.setTargetAtTime(v, ac.currentTime, 0.3); } catch (e) { } },
      sveglia: function () { if (ac.state !== 'running' && ac.state !== 'closed') ac.resume().catch(function () { }); },
      ringhio: ringhio,
      ferma: function () { vivo = false; clearInterval(tm); try { out.gain.setTargetAtTime(0, ac.currentTime, 0.06); } catch (e) { } setTimeout(function () { try { ac.close(); } catch (e) { } }, 500); }
    };
  }

  /* ---------------- tutto insieme ---------------- */
  function avvia(o) {
    var L = o.L, sez = o.sezione, BASE = o.base || '';
    if (!L || !sez) return null;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var cv = document.createElement('canvas'); cv.className = 'inferno'; cv.setAttribute('aria-hidden', 'true');
    L.insertBefore(cv, L.firstChild);
    var X = cv.getContext('2d');
    var touch = matchMedia('(pointer:coarse)').matches;
    var hint = document.createElement('div'); hint.className = 'inf-hint'; hint.setAttribute('aria-hidden', 'true');
    hint.innerHTML = touch ? 'tocca lo schermo <b>·</b> entra' : 'clicca lo schermo <b>·</b> o premi un tasto';
    L.appendChild(hint);
    var CHIAVE = 'liminal/suono', suonoSi = true;
    try { suonoSi = localStorage.getItem(CHIAVE) !== '0'; } catch (e) { }
    var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'inf-suono';
    function scriviBt() { bt.textContent = 'suono: ' + (suonoSi ? 'sì' : 'no'); bt.setAttribute('aria-pressed', suonoSi ? 'true' : 'false'); }
    scriviBt(); L.appendChild(bt);
    var memoria = L.querySelector('.memoria');

    var G, strati = {}, DPR = 1;
    var faccia = new Image(); faccia.src = BASE + 'liminal/artista.jpg';
    var schermi = [0, 1, 2].map(function () { var c = tela(80, 60); return { c: c, x: c.getContext('2d'), im: null }; });
    var braci = [], nebbie = [];
    function prepara() {
      G = geometria();
      DPR = Math.min(window.devicePixelRatio || 1, touch ? 1.25 : 1.5);
      cv.width = Math.round(G.W * DPR); cv.height = Math.round(G.H * DPR);
      // gli strati fermi: a piu' di due milioni di pixel l'uno non servono (sono bui e sgranati)
      var sc = Math.min(1, Math.sqrt(2100000 / (G.W * G.H)));
      ['fondo', 'lontani', 'pavimento', 'banco', 'davanti'].forEach(function (k) {
        var c = strati[k] || tela(1, 1); c.width = Math.round(G.W * sc); c.height = Math.round(G.H * sc);
        var x = c.getContext('2d'); x.setTransform(sc, 0, 0, sc, 0, 0); x.clearRect(0, 0, G.W, G.H); strati[k] = c;
      });
      strati.lava = strati.lava || tela(1, 1); strati.lava.width = Math.round(G.W * sc * 0.5); strati.lava.height = Math.round(G.H * sc * 0.5);
      fondo(strati.fondo.getContext('2d'), G);
      lontani(strati.lontani.getContext('2d'), G);
      pavimento(strati.pavimento.getContext('2d'), strati.lava, G);
      banco(strati.banco.getContext('2d'), G);
      davanti(strati.davanti.getContext('2d'), G);
      var r = rng(3); braci = []; for (var i = 0; i < (touch ? 45 : 80); i++) braci.push({ x: r() * G.W, y: G.yF + r() * (G.H - G.yF), v: 8 + r() * 30, w: r() * 6, f: r() * 6 });
      nebbie = []; for (i = 0; i < 7; i++) nebbie.push({ x: r() * G.W, y: G.H * (0.3 + r() * 0.6), r: Math.max(G.W, G.H) * (0.15 + r() * 0.2), v: (r() - 0.5) * 12 });
    }
    prepara();

    /* lo schermo delle tv: la neve, e a volte il volto che si sfalda */
    var rabbia = 0;
    function neve(t) {
      schermi.forEach(function (s, i) {
        var c = s.x; if (!s.im) s.im = c.createImageData(80, 60);
        var d = s.im.data;
        for (var k = 0; k < d.length; k += 4) { var v = Math.random() * 200 | 0; d[k] = v * 0.8; d[k + 1] = v; d[k + 2] = v * 0.9; d[k + 3] = 255; }
        c.putImageData(s.im, 0, 0);
        var vede = (Math.sin(t * 0.9 + i * 2.1) > -0.2) || rabbia > 0.2;
        if (faccia.complete && faccia.naturalWidth && vede) {
          c.globalAlpha = 0.55 + Math.random() * 0.3 + rabbia * 0.2;
          try { c.filter = 'grayscale(1) contrast(1.7) brightness(1.25)'; } catch (e) { }
          var fw = faccia.naturalWidth, fh = faccia.naturalHeight, fet = 6;
          for (var j = 0; j < fet; j++) { var sh = fh / fet, off = (Math.random() < 0.3 ? (Math.random() - 0.5) * (14 + rabbia * 30) : 0); c.drawImage(faccia, 0, j * sh, fw, sh, off + (i - 1) * 3, j * 60 / fet, 80, 60 / fet + 0.5); }
          try { c.filter = 'none'; } catch (e) { }
          c.globalAlpha = 1;
        }
        c.fillStyle = 'rgba(0,0,0,.35)'; for (var y = 0; y < 60; y += 2) c.fillRect(0, y, 80, 1);
      });
    }

    var z = 0, zDa = 0, zA = 0, zT0 = 0, zDur = 1, anim = false;
    var S = 1, cx = 0, cy = 0;
    function camera() {
      S = Math.pow(G.f, z);
      var u = G.f < 1 ? (1 - S) / (1 - G.f) : 0;
      cx = G.W / 2 + (G.cx1 - G.W / 2) * u; cy = G.H / 2 + (G.cy1 - G.H / 2) * u;
    }
    function strato(k) {
      var Lk = Math.pow(S / G.f, k);
      X.setTransform(Lk * DPR, 0, 0, Lk * DPR, (cx - G.cx1 * Lk) * DPR, (cy - G.cy1 * Lk) * DPR);
    }
    function applica() {
      camera();
      if (z <= 0.0005) {
        sez.style.transform = ''; sez.style.transformOrigin = ''; sez.style.clipPath = ''; sez.style.backgroundColor = ''; sez.style.willChange = '';
        cv.style.display = 'none'; hint.style.opacity = '0'; if (memoria) memoria.style.opacity = '';
      } else {
        var alto = sez.offsetHeight, extra = Math.max(0, alto - G.H);
        sez.style.transformOrigin = '0 0';
        sez.style.transform = 'translate(' + (cx - S * G.W / 2).toFixed(2) + 'px,' + (cy - S * G.H / 2).toFixed(2) + 'px) scale(' + S.toFixed(5) + ')';
        sez.style.clipPath = extra ? 'inset(0 0 ' + extra + 'px 0)' : '';
        sez.style.backgroundColor = '#060505'; sez.style.willChange = anim ? 'transform' : '';
        cv.style.display = 'block'; hint.style.opacity = z > 0.97 ? '1' : '0'; if (memoria) memoria.style.opacity = String(1 - z);
      }
      if (suono) suono.volume(suonoSi ? 0.55 * (0.3 + 0.7 * z) * (1 - 0.75 * Cora) : 0);
    }
    function vaiA(t, ms) { if (calmo) return; zDa = z; zA = t; zT0 = performance.now(); zDur = ms; anim = true; giro(); }

    var tAvvio = performance.now(), ultimoDisegno = 0, ultimaNeve = 0, prossimoRingh = 9 + Math.random() * 8, inGiro = false;
    function giro() { if (!inGiro) { inGiro = true; requestAnimationFrame(passo); } }
    function passo(ora) {
      inGiro = false;
      if (!document.body.contains(L)) { chiudi(); return; }
      if (anim) { var p = lim((ora - zT0) / zDur); z = zDa + (zA - zDa) * (zA > zDa ? easeIO(p) : easeO(p)); if (p >= 1) { z = zA; anim = false; } applica(); }
      if (z > 0) {
        // fermo sull'inquadratura larga basta mezza velocita'
        if (anim || ora - ultimoDisegno > 31) { ultimoDisegno = ora; disegna((ora - tAvvio) / 1000, ora); }
        giro();
      } else if (anim) giro();
    }
    function disegna(t, ora) {
      if (ora - ultimaNeve > 80) { ultimaNeve = ora; neve(t); }
      if (t > prossimoRingh) { prossimoRingh = t + 15 + Math.random() * 15; rabbia = 1; if (suono && suonoSi) suono.ringhio(); }
      rabbia = Math.max(0, rabbia - 0.012);
      var W = G.W, H = G.H, i;
      X.setTransform(1, 0, 0, 1, 0, 0); X.fillStyle = '#030202'; X.fillRect(0, 0, cv.width, cv.height);
      strato(0.3); X.drawImage(strati.fondo, 0, 0, W, H);
      strato(0.55); X.drawImage(strati.lontani, 0, 0, W, H);
      for (i = 0; i < G.sagome.length; i++) if (G.sagome[i].y < G.yF) sagoma(X, G.sagome[i], t);
      for (i = 0; i < 3; i++) tv(X, G.teste[i], t, i, schermi[i].c, rabbia);
      strato(0.75); X.drawImage(strati.pavimento, 0, 0, W, H);
      X.globalCompositeOperation = 'lighter'; X.globalAlpha = 0.3 + 0.25 * Math.sin(t * 1.3) + 0.15 * Math.sin(t * 3.7 + 1) + rabbia * 0.2; X.drawImage(strati.lava, 0, 0, W, H); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
      for (i = 0; i < G.sagome.length; i++) if (G.sagome[i].y >= G.yF) sagoma(X, G.sagome[i], t);
      G.lumache.forEach(function (l, k) { var x = ((l.x / W + l.dir * l.v * t) % 1.2 + 1.2) % 1.2 * W - W * 0.1; lumaca(X, x, l.y, l.s, l.dir, t + k); });
      strato(0.65);
      nebbie.forEach(function (n) { var x = ((n.x + n.v * t) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2; var g = X.createRadialGradient(x, n.y, 1, x, n.y, n.r); g.addColorStop(0, 'rgba(48,36,33,.12)'); g.addColorStop(1, 'rgba(48,36,33,0)'); X.fillStyle = g; X.fillRect(x - n.r, n.y - n.r, n.r * 2, n.r * 2); });
      strato(0.8);
      X.fillStyle = '#ff8a3a';
      braci.forEach(function (b) { var y = b.y - ((b.v * t) % (G.H)); if (y < 0) y += G.H; var x = b.x + Math.sin(t * 1.5 + b.f) * b.w * 4; X.globalAlpha = 0.35 + 0.5 * Math.abs(Math.sin(t * 6 + b.f)); X.fillRect(x, y, 2, 2); });
      X.globalAlpha = 1;
      strato(1); X.drawImage(strati.banco, 0, 0, W, H);
      strato(1.3); X.drawImage(strati.davanti, 0, 0, W, H);
      lumaca(X, W * 0.86, H * 0.97, G.hs * 0.8, -1, t + 9);
    }

    /* ---------------- chi guarda, chi tocca ---------------- */
    var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
    var Cora = 0, ultimaAzione = 0, ultimoMoto = performance.now();
    var suono = calmo ? null : creaSuono();
    function sveglia() { if (suono) suono.sveglia(); }
    function rientra() { if (z > 0 || anim) vaiA(0, z > 0.5 ? 950 : 600); }
    function azione() { ultimaAzione = ultimoMoto = performance.now(); sveglia(); }
    var su = [];
    function ascolta(el, tipo, fn, opz) { el.addEventListener(tipo, fn, opz); su.push([el, tipo, fn, opz]); }
    // un clic quando sei lontano: si rientra nello schermo (e non si sceglie per sbaglio una porta piccolissima)
    ascolta(L, 'click', function (e) {
      if (e.target === bt) return;
      if (z > 0.3 || (anim && zA === 1 && z > 0.05)) { e.preventDefault(); e.stopPropagation(); rientra(); }
    }, true);
    ascolta(L, 'pointerdown', function (e) { if (e.target === bt) return; azione(); if (anim && zA === 1 && z < 0.3) rientra(); }, true);
    ascolta(window, 'keydown', function (e) {
      azione();
      if (z > 0.05 || (anim && zA === 1)) { if (/^(Enter| |Tab|Escape|Arrow)/.test(e.key)) e.preventDefault(); rientra(); }
    }, true);
    ascolta(L, 'wheel', function (e) { azione(); if (z > 0.05) { e.preventDefault(); rientra(); } }, { passive: false });
    ascolta(L, 'pointermove', function () { ultimoMoto = performance.now(); });
    ascolta(bt, 'click', function (e) {
      e.stopPropagation(); suonoSi = !suonoSi; scriviBt();
      try { localStorage.setItem(CHIAVE, suonoSi ? '1' : '0'); } catch (er) { }
      sveglia(); applica();
    });
    var tR = 0;
    ascolta(window, 'resize', function () { clearTimeout(tR); tR = setTimeout(function () { prepara(); applica(); if (z > 0) { ultimoDisegno = 0; giro(); } }, 150); });

    // dopo un momento la camera si allontana; e se resti fermo a lungo davanti alla scelta, si riallontana
    var tPrimo = setTimeout(function () { if (!ultimaAzione && L.scrollTop < 4) vaiA(1, 5600); }, 1700);
    var tOzio = setInterval(function () {
      if (anim || z > 0 || document.hidden || L.scrollTop > 4) return;
      if (performance.now() - Math.max(ultimaAzione, ultimoMoto) > 40000) vaiA(1, 6500);
    }, 1000);
    applica();

    function chiudi() {
      clearTimeout(tPrimo); clearInterval(tOzio); clearTimeout(tR);
      su.forEach(function (a) { a[0].removeEventListener(a[1], a[2], a[3]); }); su = [];
      if (suono) { suono.ferma(); suono = null; }
    }
    return {
      // lo scorrimento della pagina (avvio.js): scendendo si rientra subito nello schermo, e il suono cala col guasto
      scorri: function (top, C) {
        Cora = C || 0;
        if (top > 4) { ultimaAzione = performance.now(); if (z > 0 || anim) { anim = false; z = 0; } }
        applica();
      },
      ferma: chiudi
    };
  }

  window.LiminalInferno = { avvia: avvia };
})();
