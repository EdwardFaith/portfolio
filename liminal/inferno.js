/* ============================================================
   liminal.exe — l'inferno dietro lo schermo.
   La scelta («Come vuoi entrare?») e' solo un monitor acceso su un
   banco. Dopo un momento la camera si allontana e si vede dov'e':
   un teatro di sagome nere in controluce davanti a una fornace
   magenta e rossa, come nei disegni di EB. La stanza e' costruita in
   Blender (liminal/stanza3d): la cattedrale dei server, il rosone, il
   canale del latte, il banco, i televisori. Qui arrivano le immagini,
   a strati. Il Cerbero di ferro con tre televisori al posto delle
   teste, nutrito da flebo di latte materno; nei televisori e nei
   monitor appesi girano i disegni animati (museo/disegni.webp): chi
   corre, la lumaca, il ragno, il carro armato, la fuga.
   Tutta la scena poi si riscrive in lettere (liminal/codice.js): qui
   si disegna, quello che si vede e' codice. Omini neri che camminano sulle passerelle e per
   terra, lampadine appese che oscillano, biberon lasciati in giro,
   lumache, e lontano, sulla cresta delle macerie, le margherite
   che ballano: quello che si muove e' disegnato qui, in un canvas.
   Se le immagini della stanza non arrivano, si disegna anche quella. Un clic, un tocco o un tasto: si rientra nello
   schermo e si sceglie. Il suono e' fatto a mano col WebAudio.
   Lo usa avvio.js:  LiminalInferno.avvia({ L, sezione, base })
   ============================================================ */
(function () {
  'use strict';
  if (window.LiminalInferno) return;

  var CSS = '' +
    '#liminal canvas.inferno{position:fixed;inset:0;width:100%;height:100%;z-index:1;pointer-events:none;display:none}' +
    '#liminal .inf-hint{position:fixed;left:0;right:0;bottom:22px;z-index:45;text-align:center;font:10px Consolas,monospace;letter-spacing:.32em;text-transform:uppercase;color:#cfcac2;opacity:0;transition:opacity .6s;pointer-events:none;text-shadow:0 0 8px #000}' +
    '#liminal .inf-hint b{color:#c4211c;font-weight:400}' +
    '#liminal .inf-suono{position:fixed;left:12px;bottom:12px;z-index:46;width:26px;height:26px;padding:0;display:flex;align-items:center;justify-content:center;color:#f1ece4;background:#000;border:1px solid rgba(255,255,255,.55);border-radius:50%;cursor:pointer;transition:border-color .2s,opacity .2s}' +
    '#liminal .inf-suono svg{width:14px;height:14px;display:block}' +
    '#liminal .inf-suono[aria-pressed="false"]{opacity:.7}' +
    '@media (max-width:600px){#liminal .inf-hint{bottom:48px}}' +
    '#liminal .inf-suono:hover,#liminal .inf-suono:focus-visible{border-color:#fff;opacity:1;outline:none}';

  function rng(s) { return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function tela(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeIO(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function easeO(p) { return 1 - Math.pow(1 - p, 3); }

  /* ---------------- la stanza di Blender ----------------
     Due formati (largo e alto), quattro strati l'uno: lontano, medio, vicino (trasparenti gli ultimi due) e la lava, che
     si somma e pulsa. FORMATI dice quanto si vede intorno al centro del rosone, in raggi del rosone: sinistra, destra,
     sopra, sotto. Sono gli stessi numeri di stanza3d/stanza.py. I pezzi staccati valgono per tutti e due */
  var FORMATI = { largo: [9.2, 6.0, 2.9, 4.0], alto: [2.8, 2.2, 3.2, 8.7] };
  var STRATI3 = ['lontano', 'medio', 'vicino', 'lava'], PEZZI = ['banco', 'cornice', 'tv', 'gomito', 'seduto', 'passerella'], foto = {};
  function nomi(fmt) { return STRATI3.map(function (s) { return fmt + '-' + s; }).concat(PEZZI); }
  function carica(base, fmt, fatto) {
    nomi(fmt).forEach(function (n) { if (foto[n]) return; var im = foto[n] = new Image(); im.onload = fatto; im.src = base + 'liminal/stanza3d/' + n + '.webp?v=1'; });
  }
  function pronta(fmt) { return nomi(fmt).every(function (n) { return foto[n] && foto[n].complete && foto[n].naturalWidth; }); }
  function stendi(c, G, nome) { var f = FORMATI[G.fmt], k = G.rosa; c.drawImage(foto[G.fmt + '-' + nome], G.gx - f[0] * k, G.gy - f[2] * k, (f[0] + f[1]) * k, (f[2] + f[3]) * k); }

  /* ---------------- dove sta ogni cosa, a inquadratura larga ---------------- */
  var NERO = '#050103', VINO = '#170309', ORLO = 'rgba(255,70,140,.6)', ORLO2 = 'rgba(255,60,90,.42)';
  function geometria() {
    var W = innerWidth, H = innerHeight, asp = W / H, G = { W: W, H: H }, r = rng(77), k;
    if (asp >= 1.25) { G.f = asp > 1.9 ? 0.27 : 0.3; G.cx1 = W * 0.37; G.cy1 = H * 0.6; }
    else if (asp < 0.85) { G.f = 0.44; G.cx1 = W * 0.5; G.cy1 = H * 0.6; }
    else { G.f = 0.4; G.cx1 = W * 0.45; G.cy1 = H * 0.6; }
    G.sw = W * G.f; G.sh = H * G.f;
    var giu = G.cy1 + G.sh / 2 + G.sw * 0.32; if (giu > H * 0.97) G.cy1 -= giu - H * 0.97;   // il banco deve starci
    G.x0 = G.cx1 - G.sw / 2; G.y0 = G.cy1 - G.sh / 2;
    G.alto = asp < 0.85; G.fmt = G.alto ? 'alto' : 'largo';
    G.hs = Math.min(H * 0.075, W * 0.06);   // l'altezza di una sagoma, sulle passerelle
    if (G.alto) {
      G.gx = W * 0.56; G.gy = H * 0.27; G.rosa = Math.max(W * 0.2, H * 0.0845); G.yR = G.gy + G.rosa * 1.45; G.yF = Math.max(G.yR + H * 0.02, G.y0 + G.sh * 0.12); G.navata = W * 0.75;
      G.ax = W * 0.7; G.ay = G.yF + W * 0.02; G.q = W * 0.4;
      G.pass = [[0, W * 0.42, H * 0.17], [W * 0.7, W, H * 0.24]];
      G.pareti = [[W * 0.05, H * 0.045, W * 0.30], [W * 0.70, H * 0.06, W * 0.24]];
      G.ridge = [W * 0.3, W * 0.82];
    } else {
      G.gx = W * 0.62; G.gy = H * 0.4; G.rosa = Math.max(Math.min(H * 0.165, W * 0.11), H * 0.151, W * 0.0675); G.yR = G.gy + G.rosa * 1.45; G.yF = H * 0.73; G.navata = W * 0.5;
      G.ax = W * 0.75; G.ay = H * 0.8; G.q = Math.min(H * 0.42, W * 0.27);
      G.pass = [[0, W * 0.3, H * 0.37], [W * 0.86, W, H * 0.44]];
      G.pareti = [[W * 0.045, H * 0.10, W * 0.145], [W * 0.415, H * 0.06, W * 0.105], [W * 0.865, H * 0.13, W * 0.095]];
      G.ridge = [W * 0.5, W * 0.76];
    }
    G.gr = Math.max(W, H) * 0.78;
    // gli omini che camminano: sulle passerelle e per terra, avanti e indietro
    G.omini = [];
    G.pass.forEach(function (p, j) { for (k = 0; k < (j ? 1 : 2); k++) G.omini.push({ a: p[0] + G.hs * 0.5, b: p[1] - G.hs * 0.5, y: p[2], h: G.hs * (0.92 + r() * 0.12), v: G.hs * (0.35 + r() * 0.25), u: r(), occhi: r() < 0.5 ? '#ff3a6a' : null, col: NERO, piano: 'medio' }); });
    for (k = 0; k < (G.alto ? 3 : 5); k++) {
      var y = G.yF + (H - G.yF) * (0.03 + r() * 0.22), hh = G.hs * (1.05 + (y - G.yF) / H * 2.4);
      G.omini.push({ a: W * 0.02, b: W * 0.98, y: y, h: hh, v: hh * (0.3 + r() * 0.25), u: r(), occhi: r() < 0.4 ? '#ffd6e2' : null, col: NERO, piano: 'terra' });
    }
    // le margherite che ballano, lontano, sulla cresta delle macerie
    G.margherite = [];
    var nm = G.alto ? 5 : 8;
    for (k = 0; k < nm; k++) G.margherite.push({ x: G.ridge[0] + (G.ridge[1] - G.ridge[0]) * (0.06 + 0.88 * (k + r() * 0.5) / nm), h: G.hs * (0.55 + r() * 0.2), ph: r() * 6, v: 2.4 + r() * 1.4 });
    // le lampadine appese: a varie profondita'
    G.lampade = [];
    var nl = G.alto ? 7 : 12;
    for (k = 0; k < nl; k++) G.lampade.push({ x: W * (0.04 + 0.92 * (k + r() * 0.7) / nl), L: H * (0.08 + r() * (G.alto ? 0.16 : 0.3)), r: Math.max(3, G.hs * (0.07 + r() * 0.05)), ph: r() * 6, sf: r() < 0.3, piano: r() < 0.5 ? 'lontano' : 'medio' });
    G.lampadaBanco = { x: G.x0 + G.sw * 0.82, L: G.y0 - G.sw * 0.22, r: Math.max(4, G.sw * 0.028), ph: 1.3, sf: false };
    G.lumache = [{ x: W * 0.08, y: G.yF + (H - G.yF) * 0.38, s: G.hs * 0.75, v: 0.006, dir: 1 }, { x: W * 0.58, y: G.yF + (H - G.yF) * 0.16, s: G.hs * 0.55, v: 0.004, dir: -1 }];
    return G;
  }

  /* la sagoma presa dal controluce: un filo di colore in alto e a sinistra, poi il nero sopra */
  function controluce(c, d, rim, disegno) { c.save(); c.translate(-d * 0.45, -d); disegno(rim); c.restore(); disegno(NERO); }

  /* ---------------- gli strati fermi (si disegnano una volta) ---------------- */
  /* LA CATTEDRALE DEI SERVER, in prospettiva: una navata gotica che va verso il fondo, dove c'e' il rosone
     di fuoco (un occhio, come quello dello schermo). I pilastri sono armadi di server coi led, le pareti sono
     file di armadi, gli archi a sesto acuto si ripetono e si perdono nella foschia; il pavimento a scacchi e'
     bagnato e riflette il rosone, e in mezzo corre il canale del latte. Tutto in profondita': piu' lontano,
     piu' velato dalla luce della fornace. s e' la scala della profondita' (1 = vicino, 0.2 = il fondo). */
  var PROF = [0.2, 0.245, 0.3, 0.37, 0.46, 0.58, 0.74, 0.96];
  function navata(G, s) {
    var vx = G.gx, vy = G.yR, A = G.navata * s, top = vy - G.H * 0.42 * s * (G.alto ? 0.75 : 1);
    return { s: s, xl: vx - A, xr: vx + A, top: top, base: vy + (G.H - vy) * 1.05 * s, apice: top - A * 0.95, pw: G.navata * 0.15 * s };
  }
  function tinta(s, rgb, luce) {   // la foschia: lontano le cose prendono il colore della fornace
    var k = Math.pow(1 - Math.min(1, s), 1.4) * 0.72, f = [118, 18, 48], l = luce || 0;
    return 'rgb(' + Math.round(rgb[0] + (f[0] - rgb[0]) * k + l * 120) + ',' + Math.round(rgb[1] + (f[1] - rgb[1]) * k + l * 30) + ',' + Math.round(rgb[2] + (f[2] - rgb[2]) * k + l * 50) + ')';
  }
  function rosone(c, x, y, R) {
    // il vetro acceso: bianco al centro, poi oro, arancio, magenta, vino
    var gl = c.createRadialGradient(x, y, 0, x, y, R); gl.addColorStop(0, '#fff6e2'); gl.addColorStop(0.16, '#ffd89a'); gl.addColorStop(0.38, '#ff8a4c'); gl.addColorStop(0.66, '#f2346c'); gl.addColorStop(1, '#7a0a30');
    c.fillStyle = gl; c.beginPath(); c.arc(x, y, R, 0, 7); c.fill();
    // la pupilla: un buco nero col bordo d'oro, e l'iride a raggi
    c.save(); c.globalCompositeOperation = 'multiply';
    for (var k = 0; k < 48; k++) { var a = k / 48 * Math.PI * 2; c.strokeStyle = k % 2 ? 'rgba(170,60,40,.5)' : 'rgba(120,30,30,.35)'; c.lineWidth = Math.max(0.6, R * 0.012); c.beginPath(); c.moveTo(x + Math.cos(a) * R * 0.17, y + Math.sin(a) * R * 0.17); c.lineTo(x + Math.cos(a) * R * 0.3, y + Math.sin(a) * R * 0.3); c.stroke(); }
    c.restore();
    var gp = c.createRadialGradient(x, y, 0, x, y, R * 0.16); gp.addColorStop(0, '#050002'); gp.addColorStop(0.8, '#1a0306'); gp.addColorStop(1, 'rgba(60,10,10,0)');
    c.fillStyle = gp; c.beginPath(); c.arc(x, y, R * 0.16, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,250,240,.9)'; c.beginPath(); c.arc(x - R * 0.05, y - R * 0.06, R * 0.025, 0, 7); c.fill();
    // la tracciatura di pietra: anelli, dodici colonnine, i trilobi
    function trama(col, d) {
      c.save(); c.translate(d, d * 0.6); c.strokeStyle = col; c.lineCap = 'round';
      c.lineWidth = R * 0.075; c.beginPath(); c.arc(x, y, R * 1.0, 0, 7); c.stroke();
      c.lineWidth = R * 0.03; c.beginPath(); c.arc(x, y, R * 1.12, 0, 7); c.stroke();
      c.lineWidth = R * 0.035; c.beginPath(); c.arc(x, y, R * 0.34, 0, 7); c.stroke();
      for (var k = 0; k < 12; k++) {
        var a = k / 12 * Math.PI * 2, a2 = a + Math.PI / 12;
        c.lineWidth = R * 0.03; c.beginPath(); c.moveTo(x + Math.cos(a) * R * 0.34, y + Math.sin(a) * R * 0.34); c.lineTo(x + Math.cos(a) * R, y + Math.sin(a) * R); c.stroke();
        c.lineWidth = R * 0.02; c.beginPath(); c.arc(x + Math.cos(a2) * R * 0.72, y + Math.sin(a2) * R * 0.72, R * 0.15, 0, 7); c.stroke();
        c.beginPath(); c.arc(x + Math.cos(a2) * R * 0.45, y + Math.sin(a2) * R * 0.45, R * 0.07, 0, 7); c.stroke();
        c.beginPath(); c.arc(x + Math.cos(a2) * R * 0.92, y + Math.sin(a2) * R * 0.92, R * 0.06, 0, 7); c.stroke();
      }
      c.restore();
    }
    trama('rgba(255,170,150,.35)', -Math.max(1, R * 0.012)); trama('#12030a', 0);
  }
  function pavimentoNavata(c, G, y0, chi) {   // le piastrelle a scacchi, bagnate, e il canale del latte (y0: da dove comincia)
    var W = G.W, H = G.H, vx = G.gx, vy = G.yR, i, j, r = rng(31 + chi);
    c.save(); c.beginPath(); c.rect(0, y0, W, H - y0 + 2); c.clip();
    var g = c.createLinearGradient(0, vy, 0, H); g.addColorStop(0, '#8a1c3c'); g.addColorStop(0.18, '#4a0c22'); g.addColorStop(0.55, '#1c040c'); g.addColorStop(1, '#070103');
    c.fillStyle = g; c.fillRect(0, y0, W, H - y0 + 2);
    // gli scacchi: file che si stringono verso il fondo
    var T = G.navata * 0.24, Fy = (H - vy) * 1.05;
    for (j = 0; j < 40; j++) {
      var s0 = 1.15 / (1 + j * 0.22), s1 = 1.15 / (1 + (j + 1) * 0.22), ya = vy + Fy * s0, yb = vy + Fy * s1;
      if (ya < y0) break;
      for (i = -14; i < 14; i++) {
        if ((i + j) & 1) continue;
        c.fillStyle = 'rgba(0,0,0,' + (0.5 + 0.1 * Math.min(1, s0)) + ')';
        c.beginPath(); c.moveTo(vx + i * T * s0, ya); c.lineTo(vx + (i + 1) * T * s0, ya); c.lineTo(vx + (i + 1) * T * s1, yb); c.lineTo(vx + i * T * s1, yb); c.closePath(); c.fill();
      }
    }
    // il rosone si specchia: una colonna di luce che trema, rotta dalle piastrelle
    c.save(); c.globalCompositeOperation = 'lighter';
    for (j = 0; j < 60; j++) {
      var f = j / 60, y = vy + (H - vy) * Math.pow(f, 1.6), hw = G.rosa * (0.35 + f * 1.6) * (0.7 + r() * 0.6), al = (1 - f) * 0.3;
      var gr = c.createLinearGradient(vx - hw, 0, vx + hw, 0); gr.addColorStop(0, 'rgba(255,120,90,0)'); gr.addColorStop(0.5, 'rgba(255,' + (150 + (1 - f) * 80 | 0) + ',120,' + al.toFixed(3) + ')'); gr.addColorStop(1, 'rgba(255,120,90,0)');
      c.fillStyle = gr; c.fillRect(vx - hw + (r() - 0.5) * hw * 0.3, y, hw * 2, Math.max(1, (H - vy) * 0.012 * (0.5 + f * 2)));
    }
    c.restore();
    // i pilastri si specchiano: strisce scure sotto ogni base
    PROF.forEach(function (s) { var n = navata(G, s); [n.xl, n.xr].forEach(function (x) { var gr2 = c.createLinearGradient(0, n.base, 0, n.base + (n.base - vy) * 0.5); gr2.addColorStop(0, 'rgba(0,0,0,.55)'); gr2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = gr2; c.fillRect(x - n.pw * 0.5, n.base, n.pw, (n.base - vy) * 0.5); }); });
    // il canale del latte: corre in mezzo alla navata, fino a noi
    var cw = G.navata * 0.11, sN = 1.25, yN = vy + Fy * sN;
    var gl = c.createLinearGradient(0, vy, 0, yN); gl.addColorStop(0, 'rgba(255,236,220,.9)'); gl.addColorStop(0.35, 'rgba(226,200,190,.7)'); gl.addColorStop(1, 'rgba(150,120,120,.6)');
    c.fillStyle = '#0a0205'; c.beginPath(); c.moveTo(vx - cw * 0.012 * 100 * 0.01, vy); c.lineTo(vx + cw * 0.01, vy); c.lineTo(vx + cw * 1.25 * sN, yN); c.lineTo(vx - cw * 1.25 * sN, yN); c.closePath(); c.fill();   // il bordo di pietra
    c.fillStyle = gl; c.beginPath(); c.moveTo(vx, vy); c.lineTo(vx + cw * sN, yN); c.lineTo(vx - cw * sN, yN); c.closePath(); c.fill();
    c.save(); c.clip();
    c.globalCompositeOperation = 'lighter';
    for (j = 0; j < 70; j++) { var u = Math.pow(r(), 1.4), yy = vy + (yN - vy) * u, ww = cw * sN * u * (0.2 + r() * 0.6); c.fillStyle = 'rgba(255,200,170,' + (0.1 + r() * 0.25).toFixed(2) + ')'; c.fillRect(vx + (r() - 0.5) * cw * sN * u * 1.4 - ww / 2, yy, ww, Math.max(1, u * (H - vy) * 0.006)); }   // le increspature accese dal rosone
    c.globalCompositeOperation = 'multiply'; var gm = c.createLinearGradient(vx - cw * sN, 0, vx + cw * sN, 0); gm.addColorStop(0, 'rgba(150,80,90,.9)'); gm.addColorStop(0.5, 'rgba(255,255,255,1)'); gm.addColorStop(1, 'rgba(150,80,90,.9)'); c.fillStyle = gm; c.fillRect(vx - cw * sN * 1.3, vy, cw * sN * 2.6, yN - vy);
    c.restore();
    c.restore();
  }
  function fondo(c, G) {
    var W = G.W, H = G.H, r = rng(13), i, k, vx = G.gx, vy = G.yR;
    var g0 = c.createLinearGradient(0, 0, 0, H); g0.addColorStop(0, '#030001'); g0.addColorStop(0.5, '#14030b'); g0.addColorStop(1, '#060103'); c.fillStyle = g0; c.fillRect(0, 0, W, H);
    // il muro di fondo, la luce della fornace che lo riempie
    var g = c.createRadialGradient(G.gx, G.gy, G.rosa * 0.6, G.gx, G.gy, G.gr * 0.75);
    g.addColorStop(0, 'rgba(255,110,90,.75)'); g.addColorStop(0.12, 'rgba(225,40,90,.6)'); g.addColorStop(0.35, 'rgba(110,10,42,.5)'); g.addColorStop(0.7, 'rgba(30,2,12,.3)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    // il muro di fondo: conci di pietra appena visibili
    var n0 = navata(G, PROF[0]);
    c.strokeStyle = 'rgba(40,4,16,.5)'; c.lineWidth = 1;
    for (k = 0; k < 26; k++) { var yk = n0.apice - G.rosa * 0.8 + k * G.rosa * 0.12; c.beginPath(); c.moveTo(n0.xl - n0.pw, yk); c.lineTo(n0.xr + n0.pw, yk); c.stroke(); for (i = 0; i < 9; i++) { var xk = n0.xl + (i + (k & 1) * 0.5) * (n0.xr - n0.xl) / 8; c.beginPath(); c.moveTo(xk, yk); c.lineTo(xk, yk + G.rosa * 0.12); c.stroke(); } }
    rosone(c, G.gx, G.gy, G.rosa);
    // il pavimento lontano (quello vicino sta nel suo strato)
    pavimentoNavata(c, G, vy, 0);
    // la navata: dal fondo verso di noi, pareti di armadi, pilastri, archi
    for (k = 1; k < PROF.length; k++) {
      var a = navata(G, PROF[k - 1]), b = navata(G, PROF[k]), sm = (a.s + b.s) / 2;
      [[a.xl, b.xl, -1], [a.xr, b.xr, 1]].forEach(function (p) {
        // la parete fra due pilastri: una fila di armadi, coi led
        c.fillStyle = tinta(sm, [12, 2, 7]); c.beginPath(); c.moveTo(p[0], a.top); c.lineTo(p[1], b.top); c.lineTo(p[1], b.base); c.lineTo(p[0], a.base); c.closePath(); c.fill();
        var gw = c.createLinearGradient(p[0], 0, p[1], 0); gw.addColorStop(0, 'rgba(255,80,120,.12)'); gw.addColorStop(1, 'rgba(0,0,0,.35)'); c.fillStyle = gw; c.fill();
        c.strokeStyle = 'rgba(0,0,0,.45)'; c.lineWidth = Math.max(0.5, b.pw * 0.04);
        for (var m = 1; m < 6; m++) { var u = m / 6; c.beginPath(); c.moveTo(p[0] + (p[1] - p[0]) * u, a.top + (b.top - a.top) * u); c.lineTo(p[0] + (p[1] - p[0]) * u, a.base + (b.base - a.base) * u); c.stroke(); }   // le ante degli armadi
        for (var row = 0; row < 26; row++) {
          var f = 0.06 + row / 26 * 0.86;
          for (m = 0; m < 7; m++) {
            if (r() < 0.45) continue;
            var u2 = r(), x = p[0] + (p[1] - p[0]) * u2, yt = a.top + (b.top - a.top) * u2, yb = a.base + (b.base - a.base) * u2, sz = Math.max(1, (a.pw + (b.pw - a.pw) * u2) * 0.05);
            var tipo = r(); c.fillStyle = tipo < 0.55 ? 'rgba(255,70,130,' : tipo < 0.8 ? 'rgba(120,255,220,' : 'rgba(255,190,110,'; c.fillStyle += (0.25 + r() * 0.6).toFixed(2) + ')';
            c.fillRect(x, yt + (yb - yt) * f, sz * 1.6, sz);
          }
        }
      });
      // i costoloni della volta: dalle spalle di un arco all'apice del prossimo
      c.strokeStyle = tinta(b.s, [8, 1, 4]); c.lineWidth = Math.max(1, b.pw * 0.18);
      c.beginPath(); c.moveTo(a.xl, a.top); c.quadraticCurveTo(G.gx - (a.xl - G.gx) * 0.1, b.apice - (a.top - a.apice) * 0.2, b.xr, b.top); c.moveTo(a.xr, a.top); c.quadraticCurveTo(G.gx + (G.gx - a.xr) * 0.1, b.apice - (a.top - a.apice) * 0.2, b.xl, b.top); c.stroke();
      pilastroArco(c, G, b, r);
    }
    // i raggi: la luce del rosone che scende nella polvere
    c.save(); c.globalCompositeOperation = 'lighter';
    for (i = 0; i < 11; i++) {
      var an = Math.PI / 2 + (i - 5) * 0.16 + (r() - 0.5) * 0.08, lu = G.gr * (0.8 + r() * 0.4), la = 0.02 + r() * 0.04;
      var gl = c.createLinearGradient(G.gx, G.gy, G.gx + Math.cos(an) * lu, G.gy + Math.sin(an) * lu); gl.addColorStop(0, 'rgba(255,170,140,' + (0.08 + r() * 0.08).toFixed(3) + ')'); gl.addColorStop(1, 'rgba(255,60,120,0)');
      c.fillStyle = gl; c.beginPath(); c.moveTo(G.gx, G.gy); c.lineTo(G.gx + Math.cos(an - la) * lu, G.gy + Math.sin(an - la) * lu); c.lineTo(G.gx + Math.cos(an + la) * lu, G.gy + Math.sin(an + la) * lu); c.closePath(); c.fill();
    }
    for (i = 0; i < 220; i++) { var da = (r() - 0.5) * 1.6, dl = r() * G.gr * 0.7; c.fillStyle = 'rgba(255,210,190,' + (0.1 + r() * 0.35).toFixed(2) + ')'; var ps = 0.6 + r() * 1.4; c.fillRect(G.gx + Math.sin(da) * dl, G.gy + Math.cos(da) * dl, ps, ps); }   // la polvere nei raggi
    c.restore();
    // i cavi lontani, appesi alla volta
    c.strokeStyle = 'rgba(22,2,9,.85)';
    for (i = 0; i < 22; i++) { c.lineWidth = 0.8 + r() * 2; var xa = r() * W, xb = xa + (r() - 0.5) * W * 0.3, yc = H * (0.12 + r() * 0.3); c.beginPath(); c.moveTo(xa, -5); c.bezierCurveTo(xa, yc, xb, yc, xb, -5); c.stroke(); }
    // l'insegna al neon, appesa a un pilastro: rosa, mezza spenta
    var fs = Math.round(Math.max(9, Math.min(W, H) * 0.022)), nx = G.alto ? W * 0.06 : W * 0.255, ny = G.alto ? H * 0.2 : H * 0.27;
    c.save(); c.font = 'bold ' + fs + 'px Consolas,monospace'; c.strokeStyle = '#12030a'; c.lineWidth = 1; c.beginPath(); c.moveTo(nx + fs, ny - fs * 3); c.lineTo(nx + fs, ny - fs); c.moveTo(nx + fs * 5, ny - fs * 3); c.lineTo(nx + fs * 5, ny - fs); c.stroke();
    c.fillStyle = 'rgba(10,2,5,.85)'; rr(c, nx - fs * 0.5, ny - fs * 1.25, fs * 7.2, fs * 1.75, fs * 0.2); c.fill();
    c.shadowColor = '#ff2a6a'; c.shadowBlur = fs * 1.2; c.fillStyle = 'rgba(255,140,180,.95)'; c.fillText('NON USCIRE', nx, ny); c.shadowBlur = 0; c.fillStyle = 'rgba(80,20,40,.9)'; c.fillText('U', nx + c.measureText('NON ').width, ny); c.restore();
  }
  function pilastroArco(c, G, n, r) {
    var s = n.s, pw = n.pw, vx = G.gx;
    [[n.xl, 1], [n.xr, -1]].forEach(function (p) {
      var x = p[0], d = p[1];
      // il fianco che guarda la navata: preso in pieno dalla fornace
      var x2 = x + d * pw * 0.5, x3 = x2 + (vx - x2) * 0.045, t3 = n.top + (G.yR - n.top) * 0.045, b3 = n.base + (G.yR - n.base) * 0.045;
      var gf = c.createLinearGradient(0, n.top, 0, n.base); gf.addColorStop(0, tinta(s, [60, 8, 24], 0.1)); gf.addColorStop(0.6, tinta(s, [120, 20, 46], 0.25)); gf.addColorStop(1, tinta(s, [30, 4, 12]));
      c.fillStyle = gf; c.beginPath(); c.moveTo(x2, n.top); c.lineTo(x3, t3); c.lineTo(x3, b3); c.lineTo(x2, n.base); c.closePath(); c.fill();
      // la faccia davanti: l'armadio, nero, con le feritoie e i led
      c.fillStyle = tinta(s, [9, 1, 5]); c.fillRect(x - pw / 2, n.top, pw, n.base - n.top);
      c.strokeStyle = 'rgba(255,90,140,' + (0.08 + s * 0.2).toFixed(2) + ')'; c.lineWidth = Math.max(0.5, pw * 0.03); c.strokeRect(x - pw * 0.42, n.top + pw * 0.3, pw * 0.84, n.base - n.top - pw * 0.6);
      var nr = Math.max(6, Math.round((n.base - n.top) / Math.max(3, pw * 0.16)));
      for (var k = 0; k < nr; k++) {
        var y = n.top + pw * 0.4 + k * (n.base - n.top - pw * 0.8) / nr;
        c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(x - pw * 0.36, y, pw * 0.72, Math.max(0.5, pw * 0.05));
        if (r() < 0.55) { var tp = r(); c.fillStyle = tp < 0.5 ? 'rgba(255,60,120,.85)' : tp < 0.8 ? 'rgba(110,255,215,.8)' : 'rgba(255,200,120,.85)'; c.fillRect(x - pw * 0.3 + r() * pw * 0.5, y - Math.max(1, pw * 0.03), Math.max(1, pw * 0.05), Math.max(1, pw * 0.035)); }
      }
      c.fillStyle = 'rgba(255,110,160,' + (0.2 + s * 0.35).toFixed(2) + ')'; c.fillRect(x2 - d * Math.max(1, pw * 0.04), n.top, Math.max(1, pw * 0.04) * d, n.base - n.top);   // il filo di luce sullo spigolo
      // il capitello
      c.fillStyle = tinta(s, [14, 2, 7]); c.fillRect(x - pw * 0.7, n.top - pw * 0.25, pw * 1.4, pw * 0.28);
    });
    // l'arco a sesto acuto, una nervatura spessa con la luce sul bordo di sotto
    function arco(o) {
      c.beginPath();
      c.moveTo(n.xl, n.top); c.bezierCurveTo(n.xl, n.top - (n.top - n.apice) * 0.62, vx - (vx - n.xl) * 0.38, n.apice + (n.top - n.apice) * 0.08, vx, n.apice + o);
      c.bezierCurveTo(vx + (n.xr - vx) * 0.38, n.apice + (n.top - n.apice) * 0.08, n.xr, n.top - (n.top - n.apice) * 0.62, n.xr, n.top);
    }
    c.lineCap = 'butt';
    c.strokeStyle = tinta(s, [10, 1, 5]); c.lineWidth = pw * 0.75; arco(0); c.stroke();
    c.strokeStyle = 'rgba(255,120,160,' + (0.25 + s * 0.35).toFixed(2) + ')'; c.lineWidth = Math.max(0.8, pw * 0.06); c.save(); c.translate(0, pw * 0.36); arco(0); c.stroke(); c.restore();
  }

  function cresta(c, G) {   // le macerie in fondo alla navata, davanti al rosone: ci ballano sopra le margherite
    var r = rng(66), y0 = G.yR, a = G.ridge[0], b = G.ridge[1];
    function forma(col) {
      r = rng(66); c.fillStyle = col; c.beginPath(); c.moveTo(a - G.hs, y0 + G.hs * 0.3);
      for (var x = a; x <= b; x += (b - a) / 40) { var u = (x - a) / (b - a), m = Math.sin(u * Math.PI); c.lineTo(x, y0 - m * G.hs * 0.25 + (r() - 0.5) * G.hs * 0.12 * m); }
      c.lineTo(b + G.hs, y0 + G.hs * 0.3); c.closePath(); c.fill();
      for (var k = 0; k < 9; k++) { var xx = a + r() * (b - a), hh = G.hs * (0.1 + r() * 0.25); c.save(); c.translate(xx, y0 - Math.sin((xx - a) / (b - a) * Math.PI) * G.hs * 0.2); c.rotate((r() - 0.5) * 1.2); c.fillRect(-hh * 0.15, -hh, hh * 0.3, hh); c.restore(); }   // tondini e travi storte
    }
    controluce(c, 1.6, 'rgba(255,150,150,.6)', function (col) { forma(col === NERO ? '#0e0207' : col); });
  }

  function schermoParete(c, p) {   // un monitor appeso: la cornice e i cavi (dentro, i disegni: si muovono)
    var x = p[0], y = p[1], w = p[2], h = w * 0.75;
    c.strokeStyle = NERO; c.lineWidth = Math.max(1, w * 0.012);
    if (foto.tv && foto.tv.naturalWidth) {   // le catene fino alla volta, e il cavo molle
      var cy = y - w * 0.13; c.strokeStyle = '#0a0206'; c.lineWidth = Math.max(2, w * 0.022); c.beginPath(); c.moveTo(x + w * 0.06, -5); c.lineTo(x + w * 0.1, cy); c.moveTo(x + w * 0.94, -5); c.lineTo(x + w * 0.9, cy); c.stroke();
      c.strokeStyle = 'rgba(255,110,150,.5)'; c.lineWidth = Math.max(0.7, w * 0.007); c.setLineDash([w * 0.03, w * 0.022]); c.beginPath(); c.moveTo(x + w * 0.055, -5); c.lineTo(x + w * 0.095, cy); c.moveTo(x + w * 0.935, -5); c.lineTo(x + w * 0.895, cy); c.stroke(); c.setLineDash([]);
      c.strokeStyle = '#0a0206'; c.lineWidth = Math.max(1.5, w * 0.018); c.beginPath(); c.moveTo(x + w * 0.62, -5); c.bezierCurveTo(x + w * 1.25, y * 0.4, x + w * 0.2, y * 0.6, x + w * 0.5, cy); c.stroke(); return;
    }
    c.beginPath(); c.moveTo(x + w * 0.15, 0); c.lineTo(x + w * 0.2, y); c.moveTo(x + w * 0.85, 0); c.lineTo(x + w * 0.8, y); c.stroke();
    controluce(c, 2, ORLO, function (col) { c.fillStyle = col; rr(c, x - w * 0.06, y - w * 0.06, w * 1.12, h + w * 0.16, w * 0.03); c.fill(); });
  }

  function cerberoSagoma(c, ax, ay, q, col) {
    // un cane di ferro, di profilo, che guarda a sinistra: il petto alto, la vita stretta, le zampe dietro col garretto
    c.save(); c.translate(ax, ay); c.lineCap = 'round'; c.lineJoin = 'round'; c.fillStyle = col; c.strokeStyle = col;
    function P(x, y) { return [x * q, y * q]; }
    function zampa(pts, w) { c.lineWidth = w * q; c.beginPath(); c.moveTo(pts[0][0] * q, pts[0][1] * q); for (var j = 1; j < pts.length; j++) c.lineTo(pts[j][0] * q, pts[j][1] * q); c.stroke(); var e = pts[pts.length - 1]; c.lineWidth = q * 0.022; for (var a = 0; a < 3; a++) { c.beginPath(); c.moveTo(e[0] * q, e[1] * q - q * 0.01); c.lineTo(e[0] * q - q * 0.09 + a * q * 0.03, e[1] * q + q * 0.015); c.stroke(); } }
    zampa([[-0.3, -0.6], [-0.33, -0.3], [-0.3, -0.02]], 0.07);
    zampa([[0.36, -0.58], [0.3, -0.34], [0.5, -0.17], [0.46, -0.02]], 0.07);
    for (var i = 0; i < 3; i++) { c.lineWidth = q * (0.03 - i * 0.007); c.beginPath(); c.moveTo(q * 0.6, -q * 0.72); c.bezierCurveTo(q * 0.95, -q * 0.85 + i * 3, q * 1.05, -q * 1.1, q * 0.86 + i * 3, -q * 1.2); c.stroke(); }   // la coda di cavi
    var sil = [P(-0.74, -0.86), P(-0.55, -1.0), P(-0.2, -0.93), P(0.2, -0.86), P(0.52, -0.82), P(0.66, -0.68), P(0.58, -0.52), P(0.32, -0.5), P(0.08, -0.55), P(-0.2, -0.47), P(-0.52, -0.46), P(-0.72, -0.6)];
    c.beginPath(); c.moveTo(sil[0][0], sil[0][1]);
    for (i = 1; i <= sil.length; i++) { var a2 = sil[i % sil.length], b2 = sil[(i + 1) % sil.length]; c.quadraticCurveTo(a2[0], a2[1], (a2[0] + b2[0]) / 2, (a2[1] + b2[1]) / 2); }
    c.fill();
    for (i = 0; i < 13; i++) { var t2 = i / 12; c.fillRect(q * (-0.55 + t2 * 1.1) - q * 0.025, q * (-1.0 + t2 * 0.16) - q * 0.05, q * 0.05, q * 0.05); }   // le vertebre, contro il cielo
    zampa([[-0.46, -0.62], [-0.5, -0.3], [-0.46, 0]], 0.085);
    zampa([[0.44, -0.62], [0.36, -0.36], [0.6, -0.18], [0.56, 0]], 0.085);
    var teste = [[-1.0, -1.18], [-0.58, -1.48], [-0.14, -1.3]];
    teste.forEach(function (t) { for (var k = 0; k < 4; k++) { c.lineWidth = q * (0.042 - k * 0.006); c.beginPath(); c.moveTo(-q * 0.62 + k * q * 0.035, -q * 0.9); c.bezierCurveTo(-q * 0.66, -q * 1.12, q * t[0] * 0.8, q * t[1] * 0.85, q * t[0] + k * q * 0.014 - q * 0.03, q * t[1] + q * 0.13); c.stroke(); } });
    c.restore();
  }

  function cerbero(c, G) {
    var ax = G.ax, ay = G.ay, q = G.q;
    controluce(c, Math.max(1.5, q * 0.012), ORLO, function (col) { cerberoSagoma(c, ax, ay, q, col); });
    // dentro il nero: costole e pistoni appena visibili, il cuore rosso
    c.save(); c.translate(ax, ay); c.lineCap = 'round';
    c.strokeStyle = 'rgba(90,10,40,.55)'; c.lineWidth = q * 0.01;
    for (var i = 0; i < 8; i++) { var x = -q * 0.48 + i * q * 0.075; c.beginPath(); c.moveTo(x, -q * 0.88); c.quadraticCurveTo(x + q * 0.05, -q * 0.7, x + q * 0.01, -q * 0.52); c.stroke(); }
    var gc = c.createRadialGradient(-q * 0.5, -q * 0.72, 1, -q * 0.5, -q * 0.72, q * 0.16); gc.addColorStop(0, 'rgba(255,150,170,.95)'); gc.addColorStop(0.35, 'rgba(255,40,90,.7)'); gc.addColorStop(1, 'rgba(255,20,60,0)');
    c.fillStyle = gc; c.beginPath(); c.arc(-q * 0.5, -q * 0.72, q * 0.16, 0, 7); c.fill();
    c.restore();
    G.teste = [[-1.0, -1.18, -0.28], [-0.58, -1.48, -0.04], [-0.14, -1.3, 0.24]].map(function (t) { return { x: ax + q * t[0], y: ay + q * t[1], rot: t[2], s: q * 0.34 }; });
  }

  function biberon(c, x, y, s, livello, rovescio) {
    // il biberon: il vetro, il latte dentro, le tacche, la ghiera rosa, la tettarella
    c.save(); c.translate(x, y); if (rovescio) c.rotate(Math.PI);
    var w = s * 0.4, h = s * 0.74;
    rr(c, -w / 2, -h, w, h, w * 0.22); c.fillStyle = 'rgba(40,10,20,.55)'; c.fill();
    c.save(); rr(c, -w / 2, -h, w, h, w * 0.22); c.clip();
    var gl = c.createLinearGradient(-w / 2, 0, w / 2, 0); gl.addColorStop(0, '#fbf4ea'); gl.addColorStop(0.55, '#efe4d6'); gl.addColorStop(1, '#cdbdb0');
    c.fillStyle = gl; var lv = rovescio ? h : h * livello; c.fillRect(-w / 2, -lv, w, lv);
    if (!rovescio) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(-w / 2, -lv, w, Math.max(1, s * 0.012)); }
    c.restore();
    c.strokeStyle = 'rgba(120,70,90,.55)'; c.lineWidth = Math.max(0.6, s * 0.008);
    for (var k = 1; k < 5; k++) { c.beginPath(); c.moveTo(w * 0.18, -h * k / 5); c.lineTo(w * 0.42, -h * k / 5); c.stroke(); }
    c.strokeStyle = 'rgba(255,220,235,.45)'; c.lineWidth = Math.max(1, s * 0.014); rr(c, -w / 2, -h, w, h, w * 0.22); c.stroke();
    c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(-w * 0.34, -h * 0.9, Math.max(1, w * 0.07), h * 0.7);
    c.fillStyle = '#e48aa8'; rr(c, -w * 0.54, -h - s * 0.1, w * 1.08, s * 0.11, s * 0.02); c.fill();
    c.fillStyle = '#e8cdb2'; c.beginPath(); c.moveTo(-w * 0.36, -h - s * 0.1); c.quadraticCurveTo(-w * 0.4, -h - s * 0.22, -w * 0.1, -h - s * 0.24); c.lineTo(-w * 0.08, -h - s * 0.3); c.quadraticCurveTo(0, -h - s * 0.34, w * 0.08, -h - s * 0.3); c.lineTo(w * 0.1, -h - s * 0.24); c.quadraticCurveTo(w * 0.4, -h - s * 0.22, w * 0.36, -h - s * 0.1); c.closePath(); c.fill();
    c.restore();
  }

  function flebo(c, G) {   // i biberon rovesciati appesi, e i tubi che portano il latte dentro la bestia
    G.flebo.forEach(function (f, j) {
      c.strokeStyle = NERO; c.lineWidth = Math.max(1, f.s * 0.03); c.beginPath(); c.moveTo(f.x + (j - 1) * f.s * 0.4, -5); c.lineTo(f.x, f.y - f.s * 0.05); c.stroke();
      c.strokeStyle = 'rgba(245,235,225,.55)'; c.lineWidth = Math.max(1.2, f.s * 0.035);
      var bx = f.x, by = f.y + f.s * 1.08;
      c.beginPath(); c.moveTo(bx, by); c.bezierCurveTo(bx - f.s * 0.6, by + f.s * 1.2, f.tx + f.s * 0.5, f.ty - f.s * 1.4, f.tx, f.ty); c.stroke();
      biberon(c, f.x, f.y, f.s, 1, true);
      f.tubo = [bx, by, bx - f.s * 0.6, by + f.s * 1.2, f.tx + f.s * 0.5, f.ty - f.s * 1.4, f.tx, f.ty];
    });
  }

  function passerella(c, G, x0, x1, y) {
    var h = G.hs * 0.45, r = rng(55 + (x0 | 0));
    if (pronta(G.fmt)) {
      controluce(c, 1.2, ORLO2, function (col) { r = rng(55 + (x0 | 0)); c.strokeStyle = col === NERO ? '#10030a' : col; c.lineWidth = Math.max(2, h * 0.12); for (var x = x0 + h; x < x1; x += h * (3 + r() * 2)) { c.beginPath(); c.moveTo(x, y + h * 0.4); c.lineTo(x + (r() - 0.5) * h, G.yF + h); c.stroke(); } });
      c.save(); c.beginPath(); c.rect(x0, y - h * 2, x1 - x0, h * 4); c.clip(); for (var xx = x0; xx < x1; xx += h * 3.2) c.drawImage(foto.passerella, xx, y - h * 1.1, h * 3.2 + 0.5, h * 1.85); c.restore(); return;
    }
    controluce(c, 1.5, ORLO, function (col) {
      c.fillStyle = col; c.strokeStyle = col; c.fillRect(x0, y, x1 - x0, h * 0.22);
      c.lineWidth = Math.max(1.5, h * 0.06);
      c.beginPath(); c.moveTo(x0, y - h); c.lineTo(x1, y - h); c.moveTo(x0, y - h * 0.5); c.lineTo(x1, y - h * 0.5); c.stroke();
      for (var x = x0; x < x1; x += h * 0.9) { c.beginPath(); c.moveTo(x, y); c.lineTo(x, y - h); c.stroke(); }
      c.lineWidth = Math.max(2, h * 0.12); r = rng(55 + (x0 | 0));
      for (x = x0 + h; x < x1; x += h * (3 + r() * 2)) { c.beginPath(); c.moveTo(x, y + h * 0.2); c.lineTo(x + (r() - 0.5) * h, G.yF + h); c.stroke(); c.beginPath(); c.moveTo(x, y + h * 0.2); c.lineTo(x + h * 1.5, y + h * 3); c.stroke(); }
    });
  }

  function medi(c, G) {
    G.pass.forEach(function (p) { passerella(c, G, p[0], p[1], p[2]); });
    var r = rng(9);
    c.strokeStyle = NERO;
    for (var i = 0; i < 12; i++) { c.lineWidth = 1.5 + r() * 3.5; var a = r() * G.W, b = a + (r() - 0.5) * G.W * 0.3, y = G.H * (0.08 + r() * 0.3); c.beginPath(); c.moveTo(a, -5); c.bezierCurveTo(a, y, b, y, b, -5); c.stroke(); }
  }

  function pavimento(c, lava, G) {
    var W = G.W, H = G.H, yF = G.yF, r = rng(91), i;
    if (pronta(G.fmt)) {
      var lx = lava.getContext('2d'), ls = lava.width / W; lx.setTransform(ls, 0, 0, ls, 0, 0); lx.globalCompositeOperation = 'source-over'; lx.fillStyle = '#000'; lx.fillRect(0, 0, W, H); stendi(lx, G, 'lava');
      var sv = G.hs * 0.45; [[W * 0.18, yF + (H - yF) * 0.3, 0.7], [W * 0.93, yF + (H - yF) * 0.45, 0.9]].forEach(function (b) { biberon(c, b[0], b[1], sv * (1 + (b[1] - yF) / (H - yF) * 1.5), b[2], false); });
      return;
    }
    pavimentoNavata(c, G, yF, 1);
    // le crepe: la lava, magenta e rossa, su un foglio a parte (cosi' pulsa)
    var lc = lava.getContext('2d'), sc = lava.width / W; lc.setTransform(sc, 0, 0, sc, 0, 0); lc.clearRect(0, 0, W, H);
    lc.lineCap = 'round'; lc.shadowColor = '#ff1f5a'; lc.shadowBlur = 12;
    for (i = 0; i < 9; i++) {
      var x = r() * W, y2 = yF + r() * (H - yF), n = 4 + (r() * 6 | 0);
      lc.strokeStyle = r() < 0.55 ? '#ff2d6a' : '#ff5a3a'; lc.lineWidth = 0.8 + r() * 3 * (y2 - yF) / (H - yF) + 0.5;
      lc.beginPath(); lc.moveTo(x, y2); for (var k = 0; k < n; k++) { x += (r() - 0.3) * W * 0.06; y2 += (r() - 0.5) * (H - yF) * 0.06; lc.lineTo(x, y2); } lc.stroke();
    }
    for (i = 0; i < 6; i++) { var px = r() * W, py = yF + (0.2 + r() * 0.8) * (H - yF), pw = W * (0.03 + r() * 0.06); var gp = lc.createRadialGradient(px, py, 1, px, py, pw); gp.addColorStop(0, 'rgba(255,160,190,.9)'); gp.addColorStop(0.4, 'rgba(255,40,100,.55)'); gp.addColorStop(1, 'rgba(255,20,60,0)'); lc.fillStyle = gp; lc.beginPath(); lc.ellipse(px, py, pw, pw * 0.25, 0, 0, 7); lc.fill(); }
    c.drawImage(lava, 0, 0, W, H);
    // i tubi per terra
    for (i = 0; i < 3; i++) { var ty = yF + (H - yF) * (0.1 + r() * 0.5), tw = Math.max(4, (ty - yF) * 0.12 + 4); c.strokeStyle = NERO; c.lineWidth = tw; c.beginPath(); c.moveTo(-10, ty); c.bezierCurveTo(W * 0.3, ty - tw, W * 0.6, ty + tw * 2, W * (0.5 + r() * 0.6), ty + tw); c.stroke(); c.strokeStyle = 'rgba(255,70,140,.25)'; c.lineWidth = Math.max(1, tw * 0.12); c.stroke(); }
    // i biberon lasciati per terra
    var sb = G.hs * 0.45;
    [[W * 0.18, yF + (H - yF) * 0.3, 0.7], [W * 0.62, yF + (H - yF) * 0.12, 0.35], [W * 0.93, yF + (H - yF) * 0.45, 0.9]].forEach(function (b) {
      var s = sb * (1 + (b[1] - yF) / (H - yF) * 1.5), gb = c.createRadialGradient(b[0], b[1] - s * 0.4, 1, b[0], b[1] - s * 0.4, s * 1.4); gb.addColorStop(0, 'rgba(255,240,235,.18)'); gb.addColorStop(1, 'rgba(255,240,235,0)');
      c.fillStyle = gb; c.fillRect(b[0] - s * 1.5, b[1] - s * 2, s * 3, s * 3); biberon(c, b[0], b[1], s, b[2], false);
    });
  }

  function banco(c, G) {
    var x0 = G.x0, y0 = G.y0, sw = G.sw, sh = G.sh, r = rng(7), i, H = G.H;
    var p = sw * 0.05, bx = x0 - p, by = y0 - p, bw = sw + p * 2, bh = sh + p * 2.3;
    var top = by + bh + sw * 0.1, front = top + sw * 0.14;
    var L0 = x0 - sw * 0.38, R0 = x0 + sw * 1.38, L1 = x0 - sw * 0.52, R1 = x0 + sw * 1.52;
    // la luce dello schermo, sul banco e intorno
    var gl = c.createRadialGradient(G.cx1, G.cy1, sw * 0.2, G.cx1, G.cy1 + sh * 0.4, sw * 1.3); gl.addColorStop(0, 'rgba(255,225,235,.13)'); gl.addColorStop(1, 'rgba(255,225,235,0)');
    c.fillStyle = gl; c.fillRect(G.cx1 - sw * 1.5, G.cy1 - sw, sw * 3, sw * 2.5);
    if (pronta(G.fmt)) {
      c.drawImage(foto.banco, G.cx1 - sw * 1.12, front - sw * 0.6, sw * 2.24, sw * 1.55);
      c.fillStyle = '#020102'; c.fillRect(x0 - 1, y0 - 1, sw + 2, sh + 2);
      // la cornice si allunga solo in altezza: sopra e sotto restano com'erano
      var fc = foto.cornice, iw = fc.naturalWidth, ih = fc.naturalHeight, u = iw / 1.1, a1 = 0.09, a2 = 0.10;
      c.drawImage(fc, 0, a1 * u, iw, ih - (a1 + a2) * u, bx, by + a1 * sw - 0.5, bw, bh - (a1 + a2) * sw + 1);
      c.drawImage(fc, 0, 0, iw, a1 * u, bx, by, bw, a1 * sw); c.drawImage(fc, 0, ih - a2 * u, iw, a2 * u, bx, by + bh - a2 * sw, bw, a2 * sw);
      return;
    }
    controluce(c, 2, ORLO, function (col) {
      c.fillStyle = col;
      c.fillRect(L1 + sw * 0.04, front, sw * 0.12, H - front + 5); c.fillRect(R1 - sw * 0.16, front, sw * 0.12, H - front + 5); c.fillRect(R1 - sw * 0.62, front, sw * 0.42, H - front + 5);
      c.beginPath(); c.moveTo(L0, top); c.lineTo(R0, top); c.lineTo(R1, front); c.lineTo(L1, front); c.closePath(); c.fill();
      c.fillRect(L1, front, R1 - L1, sw * 0.05);
    });
    // il piano: ruggine appena, presa dalla luce dello schermo
    var gt = c.createLinearGradient(0, top, 0, front); gt.addColorStop(0, '#24121a'); gt.addColorStop(1, '#3a1c22');
    c.fillStyle = gt; c.beginPath(); c.moveTo(L0, top); c.lineTo(R0, top); c.lineTo(R1, front); c.lineTo(L1, front); c.closePath(); c.fill();
    c.save(); c.clip(); for (i = 0; i < 400; i++) { c.fillStyle = r() < 0.5 ? 'rgba(150,50,40,' + r() * 0.3 + ')' : 'rgba(0,0,0,' + r() * 0.45 + ')'; c.fillRect(L1 + r() * (R1 - L1), top + r() * (front - top), 1 + r() * 4, 1 + r() * 2); } c.restore();
    c.strokeStyle = 'rgba(255,200,220,.25)'; c.lineWidth = 1; c.beginPath(); c.moveTo(L1, front); c.lineTo(R1, front); c.stroke();
    c.strokeStyle = '#1a0a0f'; c.lineWidth = 2; for (i = 1; i < 4; i++) { var dy = front + (H - front) * i / 4; c.beginPath(); c.moveTo(R1 - sw * 0.6, dy); c.lineTo(R1 - sw * 0.22, dy); c.stroke(); }
    // la tastiera, il mouse: neri, toccati dalla luce
    var kx = x0 + sw * 0.14, ky = top + (front - top) * 0.32, kw = sw * 0.66, kh = (front - top) * 0.42;
    c.fillStyle = '#0a0507'; c.beginPath(); c.moveTo(kx + kw * 0.04, ky); c.lineTo(kx + kw * 0.96, ky); c.lineTo(kx + kw, ky + kh); c.lineTo(kx, ky + kh); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(255,215,230,.16)'; c.lineWidth = 0.8; for (i = 1; i < 5; i++) { c.beginPath(); c.moveTo(kx + kw * 0.03, ky + kh * i / 5); c.lineTo(kx + kw * 0.97, ky + kh * i / 5); c.stroke(); } for (i = 1; i < 16; i++) { c.beginPath(); c.moveTo(kx + kw * i / 16, ky); c.lineTo(kx + kw * i / 16, ky + kh); c.stroke(); }
    c.fillStyle = '#0a0507'; c.beginPath(); c.ellipse(x0 + sw * 0.95, ky + kh * 0.5, sw * 0.035, kh * 0.35, 0, 0, 7); c.fill();
    // il biberon di latte sul banco, accanto alla tastiera
    var gb = c.createRadialGradient(x0 + sw * 1.18, top - sw * 0.05, 1, x0 + sw * 1.18, top - sw * 0.05, sw * 0.18); gb.addColorStop(0, 'rgba(255,245,240,.2)'); gb.addColorStop(1, 'rgba(255,245,240,0)'); c.fillStyle = gb; c.fillRect(x0 + sw, top - sw * 0.25, sw * 0.36, sw * 0.4);
    biberon(c, x0 + sw * 1.18, top + (front - top) * 0.45, sw * 0.2, 0.62, false);
    // il monitor: collo, base, cornice nera presa dal controluce
    c.fillStyle = NERO; c.fillRect(G.cx1 - sw * 0.05, by + bh - 2, sw * 0.1, top - (by + bh) + (front - top) * 0.25);
    c.beginPath(); c.ellipse(G.cx1, top + (front - top) * 0.25, sw * 0.17, (front - top) * 0.13, 0, 0, 7); c.fill();
    controluce(c, 2, 'rgba(255,90,150,.7)', function (col) { c.fillStyle = col; rr(c, bx, by, bw, bh, sw * 0.02); c.fill(); });
    c.fillStyle = '#020102'; c.fillRect(x0 - 1, y0 - 1, sw + 2, sh + 2);
    c.fillStyle = '#ff2a5a'; c.fillRect(bx + bw - p * 1.2, by + bh - p * 0.75, 3, 3);
    c.fillStyle = 'rgba(255,200,220,.3)'; c.font = Math.max(7, Math.round(p * 0.45)) + 'px Consolas,monospace'; c.fillText('liminal', bx + p, by + bh - p * 0.45);
    // i cavi aggrovigliati, giu' dal banco
    for (i = 0; i < 16; i++) {
      var sx = r() < 0.5 ? x0 + sw * (0.1 + r() * 0.8) : (r() < 0.5 ? x0 - sw * 0.25 : x0 + sw * 1.15), sy = top + (front - top) * r() * 0.3, ex = L1 + r() * (R1 - L1) * 1.1 - sw * 0.05;
      c.strokeStyle = r() < 0.75 ? NERO : '#2a0812'; c.lineWidth = 1.2 + r() * 2.5;
      c.beginPath(); c.moveTo(sx, sy); c.bezierCurveTo(sx + (r() - 0.5) * sw * 0.6, front + sw * 0.05, ex + (r() - 0.5) * sw * 0.3, front - sw * 0.02, ex, H + 10); c.stroke();
    }
  }

  function davanti(c, G) {
    var W = G.W, H = G.H, r = rng(5), t = Math.min(W, H), w = t * 0.09;
    if (pronta(G.fmt)) {
      c.drawImage(foto.gomito, W * 0.07 - w * 3, H * 0.8 - w, w * 4, w * 8);
      c.save(); c.translate(W * 0.9, 0); c.scale(-1, 1); c.drawImage(foto.gomito, -w * 2.4, H * 0.72 - w * 0.8, w * 3.2, w * 6.4); c.restore();
      var ks = t * 0.34; c.drawImage(foto.seduto, W * (G.alto ? 0.16 : 0.13) - ks * 0.5, H - ks * 0.97, ks, ks);
      c.strokeStyle = NERO; for (var q = 0; q < 6; q++) { c.lineWidth = 3 + r() * 6; var aa = r() * W * 0.35, yy = H * (0.1 + r() * 0.25) * 0.55; c.beginPath(); c.moveTo(aa - W * 0.1, -20); c.bezierCurveTo(aa, yy, aa + W * 0.1, yy, aa + W * 0.18, -20); c.stroke(); }
      return;
    }
    controluce(c, 3, ORLO, function (col) {
      c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'butt'; c.lineJoin = 'round';
      c.lineWidth = w; c.beginPath(); c.moveTo(-w, H * 0.8); c.lineTo(W * 0.07, H * 0.8); c.lineTo(W * 0.07, H + w); c.stroke();
      c.lineWidth = w * 0.8; c.beginPath(); c.moveTo(W + w, H * 0.72); c.lineTo(W * 0.9, H * 0.72); c.lineTo(W * 0.9, H + w); c.stroke();
      c.fillRect(W * 0.07 - w * 0.65, H * 0.9, w * 1.3, w * 0.25); c.fillRect(W * 0.9 - w * 0.55, H * 0.83, w * 1.1, w * 0.22);
      // chi aspetta, seduto per terra, le ginocchia strette: il cappuccio, e dentro una luce rotta
      var sx = W * (G.alto ? 0.16 : 0.13), sy = H + 2, sh2 = t * 0.26;
      c.beginPath(); c.moveTo(sx - sh2 * 0.42, sy); c.quadraticCurveTo(sx - sh2 * 0.48, sy - sh2 * 0.55, sx - sh2 * 0.1, sy - sh2 * 0.72);
      c.quadraticCurveTo(sx - sh2 * 0.12, sy - sh2 * 1.02, sx + sh2 * 0.08, sy - sh2 * 1.02); c.quadraticCurveTo(sx + sh2 * 0.3, sy - sh2 * 1.0, sx + sh2 * 0.24, sy - sh2 * 0.74);
      c.quadraticCurveTo(sx + sh2 * 0.5, sy - sh2 * 0.62, sx + sh2 * 0.46, sy - sh2 * 0.3); c.quadraticCurveTo(sx + sh2 * 0.55, sy - sh2 * 0.08, sx + sh2 * 0.5, sy); c.closePath(); c.fill();
    });
    var sx = W * (G.alto ? 0.16 : 0.13), sh2 = t * 0.26, fy = H + 2 - sh2 * 0.86, fx = sx + sh2 * 0.07;
    var gf = c.createRadialGradient(fx, fy, 1, fx, fy, sh2 * 0.2); gf.addColorStop(0, 'rgba(120,255,230,.35)'); gf.addColorStop(1, 'rgba(120,255,230,0)'); c.fillStyle = gf; c.fillRect(fx - sh2 * 0.2, fy - sh2 * 0.2, sh2 * 0.4, sh2 * 0.4);
    for (var i = 0; i < 7; i++) { c.fillStyle = ['#7affe0', '#ff9a3a', '#ffffff', '#ff3a8a'][i % 4]; c.fillRect(fx - sh2 * 0.08 + r() * sh2 * 0.12, fy - sh2 * 0.05 + i * sh2 * 0.016, sh2 * (0.03 + r() * 0.08), Math.max(1, sh2 * 0.008)); }
    c.strokeStyle = NERO;
    for (i = 0; i < 6; i++) { c.lineWidth = 3 + r() * 6; var a = r() * W * 0.35, y = H * (0.1 + r() * 0.25); c.beginPath(); c.moveTo(a - W * 0.1, -20); c.bezierCurveTo(a, y, a + W * 0.1, y, a + W * 0.18, -20); c.stroke(); }
  }

  /* ---------------- le cose che si muovono ---------------- */
  function omino(c, x, y, h, fase, dir, col) {
    // un passo: le gambe a forbice, il ginocchio che si piega dietro, le braccia al contrario, la testa che va su e giu'
    var a = Math.sin(fase), bob = Math.abs(Math.cos(fase)) * h * 0.03;
    c.save(); c.translate(x, y - bob); c.scale(dir, 1); c.fillStyle = col; c.strokeStyle = col; c.lineCap = 'round'; c.lineJoin = 'round';
    function gamba(s) { var th = s * 0.45, kx = Math.sin(th) * h * 0.24, ky = -h * 0.47 + Math.cos(th) * h * 0.24, sa = th - Math.max(0, -th) * 1.3, fx = kx + Math.sin(sa) * h * 0.24, fy = ky + Math.cos(sa) * h * 0.24; c.lineWidth = h * 0.07; c.beginPath(); c.moveTo(0, -h * 0.47); c.lineTo(kx, ky); c.lineTo(fx, Math.min(0, fy)); c.lineTo(fx + h * 0.05, Math.min(0, fy)); c.stroke(); }
    function braccio(s) { var th = -s * 0.5, ex = Math.sin(th) * h * 0.16, ey = -h * 0.78 + Math.cos(th) * h * 0.16, hx = ex + Math.sin(th + 0.35) * h * 0.15, hy = ey + Math.cos(th + 0.35) * h * 0.15; c.lineWidth = h * 0.055; c.beginPath(); c.moveTo(0, -h * 0.79); c.lineTo(ex, ey); c.lineTo(hx, hy); c.stroke(); }
    c.globalAlpha = 0.85; gamba(-a); braccio(-a); c.globalAlpha = 1;
    c.beginPath(); c.moveTo(-h * 0.09, -h * 0.82); c.quadraticCurveTo(h * 0.02, -h * 0.86, h * 0.1, -h * 0.8); c.lineTo(h * 0.07, -h * 0.45); c.lineTo(-h * 0.07, -h * 0.45); c.closePath(); c.fill();
    c.beginPath(); c.arc(h * 0.03, -h * 0.92, h * 0.072, 0, 7); c.fill();
    gamba(a); braccio(a);
    c.restore();
  }

  function margherita(c, x, y, h, t, m) {
    // una margherita che balla: salta, le braccia in alto, i fianchi che vanno, la testa di petali che gira
    var f = t * m.v + m.ph, b = Math.abs(Math.sin(f)) * h * 0.08, sw = Math.sin(f * 0.5) * 0.18;
    c.save(); c.translate(x, y - b); c.rotate(sw * 0.4); c.strokeStyle = VINO; c.fillStyle = VINO; c.lineCap = 'round';
    c.lineWidth = h * 0.06;
    var g1 = Math.sin(f) * 0.35;
    c.beginPath(); c.moveTo(0, -h * 0.45); c.lineTo(-h * 0.08 + g1 * h * 0.1, -h * 0.22); c.lineTo(-h * 0.1, 0); c.moveTo(0, -h * 0.45); c.lineTo(h * 0.08 + g1 * h * 0.1, -h * 0.22); c.lineTo(h * 0.11, 0); c.stroke();
    c.lineWidth = h * 0.08; c.beginPath(); c.moveTo(0, -h * 0.45); c.quadraticCurveTo(sw * h * 0.2, -h * 0.62, 0, -h * 0.78); c.stroke();
    c.lineWidth = h * 0.045;
    [-1, 1].forEach(function (s) { var on = Math.sin(f * 1.3 + s) * 0.5; c.beginPath(); c.moveTo(s * h * 0.05, -h * 0.74); c.lineTo(s * h * (0.2 + on * 0.06), -h * (0.92 + on * 0.06)); c.lineTo(s * h * (0.14 + on * 0.1), -h * (1.15 + on * 0.04)); c.stroke(); });
    c.lineWidth = h * 0.03; c.beginPath(); c.moveTo(0, -h * 0.78); c.lineTo(sw * h * 0.15, -h * 0.94); c.stroke();
    c.translate(sw * h * 0.15, -h * 1.0);
    c.rotate(t * 0.9 + m.ph);
    c.fillStyle = 'rgba(255,222,232,.82)';
    for (var k = 0; k < 11; k++) { c.rotate(Math.PI * 2 / 11); c.beginPath(); c.ellipse(0, -h * 0.085, h * 0.026, h * 0.065, 0, 0, 7); c.fill(); }
    c.fillStyle = '#6a3d0c'; c.beginPath(); c.arc(0, 0, h * 0.04, 0, 7); c.fill();
    c.restore();
  }

  function lampada(c, l, t, y0) {
    var a = Math.sin(t * 0.55 + l.ph) * 0.07, bx = l.x + Math.sin(a) * l.L, by = y0 + Math.cos(a) * l.L, r = l.r;
    var acc = l.sf ? (Math.sin(t * 11 + l.ph * 7) > 0.55 && Math.random() < 0.6 ? 0.15 : 1) : 0.93 + 0.07 * Math.sin(t * 23 + l.ph);
    c.strokeStyle = NERO; c.lineWidth = Math.max(1, r * 0.14); c.beginPath(); c.moveTo(l.x, y0); c.lineTo(bx, by); c.stroke();
    c.save(); c.translate(bx, by); c.rotate(-a);
    c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(0, r * 1.4, 1, 0, r * 1.4, r * 9); g.addColorStop(0, 'rgba(255,205,150,' + 0.45 * acc + ')'); g.addColorStop(0.3, 'rgba(255,120,110,' + 0.12 * acc + ')'); g.addColorStop(1, 'rgba(255,80,80,0)');
    c.fillStyle = g; c.fillRect(-r * 9, -r * 8, r * 18, r * 19);
    c.globalCompositeOperation = 'source-over';
    c.fillStyle = NERO; c.fillRect(-r * 0.32, 0, r * 0.64, r * 0.62);
    c.fillStyle = 'rgba(255,240,210,' + (0.35 + 0.65 * acc) + ')'; c.beginPath(); c.ellipse(0, r * 1.38, r * 0.6, r * 0.74, 0, 0, 7); c.fill();
    c.strokeStyle = 'rgba(255,250,235,' + acc + ')'; c.lineWidth = Math.max(0.6, r * 0.08); c.beginPath(); c.moveTo(-r * 0.22, r * 1.25); c.lineTo(-r * 0.1, r * 1.45); c.lineTo(0, r * 1.25); c.lineTo(r * 0.1, r * 1.45); c.lineTo(r * 0.22, r * 1.25); c.stroke();
    c.restore();
  }

  /* il guscio di una chiocciola vera, di lato: una spirale logaritmica piatta. Ogni giro e' una fascia che va
     dalla sutura (dove tocca il giro di dentro) al bordo di fuori; la fascia e' tonda (scura alla sutura, accesa
     in mezzo, di nuovo piu' scura fuori), ha la banda scura che gira con lei e le linee di crescita di traverso.
     La luce viene da dietro, dal rosone (in alto). L'apertura e' in basso, dentro il corpo. */
  function guscioVero(c, cx, cy, R, scuro) {
    var ESP = 3.3, b = Math.log(ESP) / (Math.PI * 2), th1 = Math.PI * 0.62, giri = 3.4, th0 = th1 - giri * Math.PI * 2, n = 168, i, m;
    function P(th, f) { var ro = R * Math.exp(b * (th - th1)), ri = ro / ESP, rr2 = ri + (ro - ri) * f; return [cx + Math.cos(th) * rr2, cy + Math.sin(th) * rr2]; }
    var chiaro = scuro ? [120, 40, 64] : [242, 150, 150], buio = scuro ? [8, 1, 4] : [26, 5, 12], band = 0;
    c.lineJoin = 'round';
    for (i = 0; i < n; i++) {
      var ta = th0 + (th1 - th0) * i / n, tb = th0 + (th1 - th0) * (i + 1) / n, tm = (ta + tb) / 2;
      var luce = Math.pow(0.5 + 0.5 * Math.cos(tm + Math.PI * 0.55), 1.6);           // la luce da dietro e dall'alto
      var cresc = 1 - 0.22 * Math.pow(Math.abs(Math.sin(i * 2.7 + Math.sin(i * 0.9) * 2)), 14), vec = Math.max(0, (i / n - 0.1)) * 1.1;   // le linee di crescita; i giri vecchi (dentro) sono piu' consumati
      for (m = 0; m < 4; m++) {
        var f0 = m / 4, f1 = (m + 1) / 4, prof = Math.pow(Math.sin(Math.PI * (f0 + f1) / 2), 0.8);
        var sh = (0.08 + 0.92 * prof * (0.18 + 0.82 * luce)) * cresc * (m === 1 ? 0.55 : 1) * (0.55 + 0.45 * Math.min(1, vec));   // m === 1: la banda scura
        var col = 'rgb(' + Math.round(buio[0] + (chiaro[0] - buio[0]) * sh) + ',' + Math.round(buio[1] + (chiaro[1] - buio[1]) * sh) + ',' + Math.round(buio[2] + (chiaro[2] - buio[2]) * sh) + ')';
        var a0 = P(ta, f0), a1 = P(ta, f1), b1 = P(tb, f1), b0 = P(tb, f0);
        c.fillStyle = col; c.strokeStyle = col; c.lineWidth = R * 0.006;
        c.beginPath(); c.moveTo(a0[0], a0[1]); c.lineTo(a1[0], a1[1]); c.lineTo(b1[0], b1[1]); c.lineTo(b0[0], b0[1]); c.closePath(); c.fill(); c.stroke();
      }
    }
    // la sutura: la riga scura dove un giro tocca l'altro
    c.strokeStyle = scuro ? 'rgba(0,0,0,.7)' : 'rgba(10,0,4,.75)'; c.lineWidth = R * 0.018; c.beginPath();
    for (i = 0; i <= n; i++) { var p2 = P(th0 + (th1 - th0) * i / n, 0); if (i) c.lineTo(p2[0], p2[1]); else c.moveTo(p2[0], p2[1]); } c.stroke();
    // il labbro dell'apertura, piu' chiaro e ispessito
    var l0 = P(th1, 0), l1 = P(th1, 1), lm = [(l0[0] + l1[0]) / 2, (l0[1] + l1[1]) / 2], lr = Math.hypot(l1[0] - l0[0], l1[1] - l0[1]) / 2, la = Math.atan2(l1[1] - l0[1], l1[0] - l0[0]);
    c.save(); c.translate(lm[0], lm[1]); c.rotate(la);
    c.fillStyle = scuro ? '#050103' : '#1a050c'; c.beginPath(); c.ellipse(0, 0, lr, lr * 0.32, 0, 0, 7); c.fill();   // dentro l'apertura, il buio
    c.strokeStyle = scuro ? 'rgba(170,80,110,.85)' : 'rgba(255,225,220,.95)'; c.lineWidth = R * 0.035; c.beginPath(); c.ellipse(0, 0, lr, lr * 0.32, 0, 0, 7); c.stroke();   // il labbro
    c.restore();
    // un riflesso bagnato sul giro grande
    var h = P(th1 - Math.PI * 1.35, 0.62); c.fillStyle = scuro ? 'rgba(255,170,200,.25)' : 'rgba(255,240,240,.45)'; c.beginPath(); c.ellipse(h[0], h[1], R * 0.12, R * 0.04, -0.7, 0, 7); c.fill();
  }

  function lumaca(c, x, y, s, dir, t) {
    c.save(); c.translate(x, y); c.scale(dir, 1);
    var g = c.createLinearGradient(-s * 4, 0, 0, 0); g.addColorStop(0, 'rgba(255,150,200,0)'); g.addColorStop(1, 'rgba(200,170,255,.3)');
    c.fillStyle = g; c.fillRect(-s * 4, -s * 0.04, s * 4, s * 0.09);
    var on = Math.sin(t * 2.1) * s * 0.05;
    function forma(col) {
      c.fillStyle = col; c.strokeStyle = col;
      c.beginPath(); c.moveTo(-s * 0.95, 0); c.quadraticCurveTo(0, -s * 0.06, s * 0.95, -s * 0.12); c.quadraticCurveTo(s * 1.18, -s * 0.36, s * 0.9, -s * 0.44); c.lineTo(s * 0.45, -s * 0.2); c.closePath(); c.fill();
      c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(s * 0.98, -s * 0.38); c.lineTo(s * 1.2, -s * 0.82 + on); c.moveTo(s * 0.88, -s * 0.4); c.lineTo(s * 0.98, -s * 0.8 - on); c.stroke();
      c.beginPath(); c.arc(-s * 0.15, -s * 0.5, s * 0.47, 0, 7); c.fill();
    }
    controluce(c, Math.max(1, s * 0.05), ORLO, forma);
    guscioVero(c, -s * 0.15, -s * 0.5, s * 0.45, true);
    c.fillStyle = '#ff3a6a'; c.fillRect(s * 1.18, -s * 0.86 + on, s * 0.05, s * 0.05);
    c.restore();
  }

  /* ================================================================
     LE BESTIE CHE CAMMINANO (disegnate a ogni fotogramma, a strato 0.8,
     sul pavimento). Il Cerbero di ferro: tre televisori per teste, i colli
     di cavi, il cuore di latte nel petto, l'asta della flebo sulla schiena
     coi biberon rovesciati (il latte materno lo porta sempre con se').
     Il copione: sta fermo a casa, poi esce a sinistra passando dietro il
     banco; lo segue un carro armato che si tira dietro una lumaca, legata
     col tubo del latte e con la catena; poi il Cerbero torna, e si rigira.
     Coordinate locali in unita' di q (l'altezza della bestia): x avanti,
     y in su negativo, y = 0 per terra.
     ================================================================ */
  function frac(x) { return ((x % 1) + 1) % 1; }
  function copione(G, t) {
    // la processione, all'infinito: il Cerbero cammina piano verso sinistra, esce, e rientra da destra;
    // dietro di lui, sempre alla stessa distanza, il carro armato con la lumaca. Nessuno torna indietro.
    var q = G.q, W = G.W, M = q * 2.6, v = q * 0.17, L = W + M * 2 + q * 5.6;
    var u = t * v + (W + M - G.ax);   // all'inizio il Cerbero e' a casa sua
    function dove(dietro) { var d = u - dietro; return W + M - (((d % L) + L) % L); }
    return { x: dove(0), sx: -1, m: 1, dist: u, carro: { x: dove(q * 2.9), dist: u } };
  }
  // due ossa e un ginocchio: dove sta il ginocchio perche' il piede arrivi li'
  function ik(ax, ay, fx, fy, l1, l2, s) {
    var dx = fx - ax, dy = fy - ay, d = Math.min(Math.hypot(dx, dy), l1 + l2 - 1e-4), a = Math.acos(Math.max(-1, Math.min(1, (l1 * l1 + d * d - l2 * l2) / (2 * l1 * d)))), b = Math.atan2(dy, dx) + s * a;
    return [ax + Math.cos(b) * l1, ay + Math.sin(b) * l1];
  }
  // un tratto che si assottiglia, con le giunture tonde
  function osso(c, a, b, w1, w2) {
    var dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    c.beginPath(); c.moveTo(a[0] + nx * w1 / 2, a[1] + ny * w1 / 2); c.lineTo(b[0] + nx * w2 / 2, b[1] + ny * w2 / 2); c.lineTo(b[0] - nx * w2 / 2, b[1] - ny * w2 / 2); c.lineTo(a[0] - nx * w1 / 2, a[1] - ny * w1 / 2); c.closePath(); c.fill();
    c.beginPath(); c.arc(a[0], a[1], w1 / 2, 0, 7); c.fill(); c.beginPath(); c.arc(b[0], b[1], w2 / 2, 0, 7); c.fill();
  }
  function curva(c, p) { c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (var i = 1; i <= p.length; i++) { var a = p[i % p.length], b = p[(i + 1) % p.length]; c.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); } c.closePath(); }

  function cerberoVivo(c, G, t, P, sch, rabbia, Y) {
    var q = G.q, X = P.x, sx = P.sx, m = P.m, as = Math.abs(sx) < 0.04 ? 0.04 : sx;
    if (X < -q * 2.6 || X > G.W + q * 2.6) return null;
    var stride = 0.4, ph = P.dist / q / (stride / 0.6);
    var by = 0.045 - m * 0.03 * Math.abs(Math.sin(ph * Math.PI * 2)) + m * 0.025 * Math.max(0, Math.sin(ph * Math.PI * 2 + 2.4));   // affonda: e' stanco, e quando poggia la zampa malata cede
    var RX = -1.1 / (as * q), RY = -2.4 / q;   // la luce della fornace da dietro: un filo rosa in alto
    // l'ombra, e il riflesso del cuore sul pavimento bagnato
    c.save(); c.translate(X, Y);
    var go = c.createRadialGradient(0, 0, 1, 0, 0, q * 0.85); go.addColorStop(0, 'rgba(0,0,0,.62)'); go.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = go; c.save(); c.scale(1, 0.1); c.beginPath(); c.arc(0, 0, q * 0.85, 0, 7); c.fill(); c.restore();
    c.globalCompositeOperation = 'lighter'; var gr = c.createRadialGradient(as * q * 0.3, q * 0.05, 1, as * q * 0.3, q * 0.05, q * 0.3); gr.addColorStop(0, 'rgba(255,170,200,.2)'); gr.addColorStop(1, 'rgba(255,120,170,0)');
    c.fillStyle = gr; c.save(); c.scale(1, 0.3); c.fillRect(-q, -q, q * 2, q * 2); c.restore(); c.globalCompositeOperation = 'source-over';
    c.restore();

    c.save(); c.translate(X, Y); c.scale(as * q, q); c.lineCap = 'round'; c.lineJoin = 'round'; c.translate(-0.1, 0); c.rotate(Math.sin(ph * Math.PI * 2 + 1) * 0.025 * m); c.translate(0.1, 0);   // dondola
    var S = [0.34, -0.84 + by], A = [-0.47, -0.86 + by];   // spalla, anca
    var zoppa = false;
    function piede(o, base) {
      var p = frac(ph + o), fx, fy;
      if (p < 0.6) { fx = stride * (0.5 - p / 0.6); fy = 0; } else { var s = (p - 0.6) / 0.4; fx = stride * (-0.5 + s); fy = -0.1 * Math.sin(Math.PI * s); }
      if (zoppa) { fx *= 0.55; fy *= 0.35; }   // la zampa di dietro, di qua: la trascina
      return [base + fx * m, fy * m];
    }
    function zampaDavanti(o, scuro) {
      var f = piede(o, 0.38), sp = [S[0] + (scuro ? 0.05 : 0), S[1] + 0.06], w = [f[0], f[1] - 0.09], k = ik(sp[0], sp[1], w[0], w[1], 0.42, 0.36, 1);
      return function (col) { c.fillStyle = col; osso(c, sp, k, 0.15, 0.085); osso(c, k, w, 0.085, 0.06); osso(c, w, [f[0] + 0.03, f[1] - 0.025], 0.06, 0.05); artiglio(f); };
    }
    function zampaDietro(o, scuro) {
      var f = piede(o, -0.5), hp = [A[0] + (scuro ? 0.05 : 0), A[1] + 0.06], hk = [f[0] - 0.06, f[1] - 0.2], k = ik(hp[0], hp[1], hk[0], hk[1], 0.36, 0.34, -1);
      return function (col) { c.fillStyle = col; osso(c, hp, k, 0.19, 0.09); osso(c, k, hk, 0.09, 0.06); osso(c, hk, [f[0], f[1] - 0.03], 0.06, 0.05); artiglio(f); };
    }
    function artiglio(f) {   // la zampa: un cuscinetto e tre unghie avanti
      c.beginPath(); c.ellipse(f[0] + 0.02, f[1] - 0.025, 0.055, 0.03, 0, 0, 7); c.fill();
      for (var a = 0; a < 3; a++) { c.beginPath(); c.moveTo(f[0] + 0.04, f[1] - 0.035 + a * 0.012); c.quadraticCurveTo(f[0] + 0.1, f[1] - 0.03 + a * 0.012, f[0] + 0.11, f[1] + 0.002); c.lineTo(f[0] + 0.06, f[1] - 0.012 + a * 0.008); c.fill(); }
    }
    function rim(disegno, fill) { c.save(); c.translate(RX, RY); disegno('rgba(255,96,150,.75)'); c.restore(); disegno(fill); }
    // le zampe dall'altra parte: piu' scure, dietro al corpo
    var lontano = '#0b0208';
    zampaDietro(0, true)(lontano); zampaDavanti(0.25, true)(lontano);
    // la coda: un fascio di cavi che finisce in una spina
    var cw = Math.sin(t * 1.3) * 0.08 + Math.sin(ph * Math.PI * 2) * 0.04 * m;
    rim(function (col) {
      c.strokeStyle = col; for (var i = 0; i < 3; i++) { c.lineWidth = 0.034 - i * 0.008; c.beginPath(); c.moveTo(A[0] - 0.12, A[1] - 0.02 + i * 0.015); c.bezierCurveTo(A[0] - 0.42, A[1] - 0.05, A[0] - 0.5, A[1] - 0.35 + cw, A[0] - 0.36 + cw, A[1] - 0.52 + i * 0.01); c.stroke(); }
      c.fillStyle = col; c.save(); c.translate(A[0] - 0.36 + cw, A[1] - 0.53); c.rotate(-0.6 + cw); c.fillRect(-0.035, -0.06, 0.07, 0.07); c.fillRect(-0.025, -0.1, 0.012, 0.04); c.fillRect(0.013, -0.1, 0.012, 0.04); c.restore();
    }, NERO);
    // il corpo: petto alto, vita stretta, groppa
    var corpo = [[-0.66, -0.84], [-0.5, -0.97], [-0.15, -0.95], [0.2, -1.0], [0.46, -1.06], [0.64, -0.92], [0.6, -0.66], [0.4, -0.52], [0.1, -0.58], [-0.2, -0.66], [-0.5, -0.68], [-0.68, -0.74]].map(function (p) { return [p[0], p[1] + by]; });
    var gc = c.createLinearGradient(0, -1.06 + by, 0, -0.52 + by); gc.addColorStop(0, '#3a0d1e'); gc.addColorStop(0.35, '#1a050d'); gc.addColorStop(1, '#060104');
    rim(function (col) { c.fillStyle = col; curva(c, corpo); c.fill(); }, gc);
    // il ferro: le piastre delle costole, i rivetti, il pistone della spalla, l'ingranaggio dell'anca
    c.strokeStyle = 'rgba(255,110,160,.2)'; c.lineWidth = 0.012;
    for (var i = 0; i < 7; i++) { var x = -0.3 + i * 0.085; c.beginPath(); c.moveTo(x, -0.93 + by); c.quadraticCurveTo(x + 0.06, -0.78 + by, x + 0.015, -0.6 + by + (i > 4 ? 0.04 : 0)); c.stroke(); }
    c.fillStyle = 'rgba(255,150,190,.45)'; for (i = 0; i < 9; i++) { c.beginPath(); c.arc(-0.48 + i * 0.12, -0.9 + by + Math.sin(i) * 0.01, 0.009, 0, 7); c.fill(); }
    c.strokeStyle = '#2a0a16'; c.lineWidth = 0.035; c.beginPath(); c.moveTo(0.26, -0.98 + by); c.lineTo(0.4, -0.72 + by); c.stroke();
    c.strokeStyle = 'rgba(255,150,190,.4)'; c.lineWidth = 0.01; c.beginPath(); c.moveTo(0.27, -0.97 + by); c.lineTo(0.33, -0.86 + by); c.stroke();
    c.save(); c.translate(-0.46, -0.8 + by); c.rotate(ph * 1.5 + t * 0.2); c.fillStyle = '#14040b'; c.beginPath(); c.arc(0, 0, 0.085, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,90,150,.35)'; for (i = 0; i < 10; i++) { c.rotate(Math.PI / 5); c.fillRect(-0.012, -0.105, 0.024, 0.03); } c.fillStyle = '#060104'; c.beginPath(); c.arc(0, 0, 0.03, 0, 7); c.fill(); c.restore();
    // le vertebre: piastre sulla schiena, prese dalla luce
    for (i = 0; i < 11; i++) { var vx = -0.52 + i * 0.095, vy = -0.97 + by - Math.sin((i / 10) * Math.PI) * 0.04 - (i > 7 ? (i - 7) * 0.02 : 0); c.fillStyle = '#0a0206'; c.beginPath(); c.moveTo(vx - 0.03, vy + 0.02); c.lineTo(vx - 0.012, vy - 0.06); c.lineTo(vx + 0.02, vy - 0.065); c.lineTo(vx + 0.035, vy + 0.02); c.fill(); c.fillStyle = 'rgba(255,100,160,.55)'; c.fillRect(vx - 0.012, vy - 0.066, 0.03, 0.008); }
    // il cuore di latte, dietro l'oblo' del petto: batte, piu' forte quando cammina
    var batte = 0.75 + 0.25 * Math.pow(Math.abs(Math.sin(t * (2.2 + m * 1.6))), 6) + rabbia * 0.3, hx = 0.38, hy = -0.78 + by;
    c.fillStyle = '#050103'; c.beginPath(); c.arc(hx, hy, 0.12, 0, 7); c.fill();
    var gh = c.createRadialGradient(hx, hy, 0.005, hx, hy, 0.105); gh.addColorStop(0, 'rgba(255,250,245,' + batte + ')'); gh.addColorStop(0.35, 'rgba(255,190,215,' + 0.85 * batte + ')'); gh.addColorStop(0.75, 'rgba(230,40,100,' + 0.7 * batte + ')'); gh.addColorStop(1, 'rgba(120,10,40,.9)');
    c.fillStyle = gh; c.beginPath(); c.arc(hx, hy, 0.1, 0, 7); c.fill();
    c.strokeStyle = '#120309'; c.lineWidth = 0.014; for (i = -1; i <= 1; i++) { c.beginPath(); c.moveTo(hx + i * 0.04, hy - 0.1); c.lineTo(hx + i * 0.04, hy + 0.1); c.stroke(); }
    c.strokeStyle = 'rgba(255,160,200,.6)'; c.lineWidth = 0.012; c.beginPath(); c.arc(hx, hy, 0.112, 0, 7); c.stroke();
    c.globalCompositeOperation = 'lighter'; var gg = c.createRadialGradient(hx, hy, 0.02, hx, hy, 0.4); gg.addColorStop(0, 'rgba(255,140,180,' + 0.35 * batte + ')'); gg.addColorStop(1, 'rgba(255,60,120,0)'); c.fillStyle = gg; c.fillRect(hx - 0.4, hy - 0.4, 0.8, 0.8); c.globalCompositeOperation = 'source-over';
    // le zampe di qua, sopra al corpo
    var gl = c.createLinearGradient(0, -0.9, 0, 0); gl.addColorStop(0, '#22070f'); gl.addColorStop(1, '#050103');
    zoppa = true; var zd = zampaDietro(0.5, false); zoppa = false; rim(zd, gl); rim(zampaDavanti(0.75, false), gl);
    // le ginocchiere: un punto di luce sul ferro
    // i colli: tre fasci di cavi che salgono ai televisori
    var teste = [[1.0, -1.02, -0.5, 0.62, -0.98], [0.66, -1.3, -0.3, 0.5, -1.04], [0.26, -1.18, -0.12, 0.36, -1.06]].map(function (h, j) {   // le teste pesano: pendono in avanti
      var sw = Math.sin(t * 0.8 + j * 2.1) * 0.03 + Math.sin(ph * Math.PI * 4 + j) * 0.02 * m + (rabbia ? Math.sin(t * 30 + j) * 0.02 * rabbia : 0);
      var ciondola = Math.sin(ph * Math.PI * 2 - 0.9 - j * 0.5) * 0.035 * m;   // ogni testa ciondola un po' dopo il passo
      return { lx: h[0] + sw, ly: h[1] + by + Math.cos(t * 0.9 + j) * 0.02 + ciondola, rot: h[2] + ciondola * 2, bx: h[3], bly: h[4] + by };
    });
    teste.forEach(function (h, j) {
      rim(function (col) {
        c.strokeStyle = col;
        for (var k = 0; k < 4; k++) { c.lineWidth = 0.045 - k * 0.008; var o = (k - 1.5) * 0.016; c.beginPath(); c.moveTo(h.bx + o, h.bly); c.bezierCurveTo(h.bx + 0.1 + o, h.bly - 0.3, h.lx - 0.16 + o, h.ly + 0.42, h.lx + o * 0.6, h.ly + 0.13); c.stroke(); }
      }, NERO);
      c.strokeStyle = 'rgba(255,120,170,.28)'; c.lineWidth = 0.008; c.beginPath(); c.moveTo(h.bx - 0.01, h.bly); c.bezierCurveTo(h.bx + 0.09, h.bly - 0.3, h.lx - 0.17, h.ly + 0.42, h.lx - 0.01, h.ly + 0.13); c.stroke();
    });
    c.restore();
    // fuori dalla trasformazione (i disegni nei televisori non si specchiano): l'asta della flebo, i biberon, i tubi del latte, le teste
    function W2(lx, ly) { return [X + as * q * lx, Y + q * ly]; }
    var ast = Math.sin(t * 1.1) * 0.012 + Math.sin(ph * Math.PI * 2) * 0.01 * m, pb = W2(-0.08, -0.97 + by), pt = W2(-0.08 + ast, -1.86 + by);
    c.strokeStyle = NERO; c.lineCap = 'round'; c.lineWidth = Math.max(1.5, q * 0.018); c.beginPath(); c.moveTo(pb[0], pb[1]); c.lineTo(pt[0], pt[1]); c.stroke();
    var b0 = W2(-0.36 + ast, -1.84 + by), b1 = W2(0.2 + ast, -1.84 + by); c.lineWidth = Math.max(1.2, q * 0.012); c.beginPath(); c.moveTo(b0[0], b0[1]); c.lineTo(b1[0], b1[1]); c.stroke();
    c.strokeStyle = 'rgba(255,110,160,.55)'; c.lineWidth = Math.max(0.8, q * 0.004); c.beginPath(); c.moveTo(pb[0] - 1, pb[1]); c.lineTo(pt[0] - 1, pt[1]); c.stroke();
    var tubi = [];
    [-0.3, -0.08, 0.14].forEach(function (lx, j) {
      var bx = W2(lx + ast + Math.sin(t * 1.3 + j) * 0.01, -1.82 + by), s = q * 0.17, h = teste[2 - j], mid = W2((h.bx + h.lx) / 2 - 0.05, (h.bly + h.ly) / 2 + 0.1);
      var tb = [bx[0], bx[1] + s * 1.08, bx[0] + (mid[0] - bx[0]) * 0.2, bx[1] + s * 1.9, mid[0], mid[1] - q * 0.25, mid[0], mid[1]];
      c.strokeStyle = 'rgba(245,235,225,.6)'; c.lineWidth = Math.max(1.2, s * 0.035); c.beginPath(); c.moveTo(tb[0], tb[1]); c.bezierCurveTo(tb[2], tb[3], tb[4], tb[5], tb[6], tb[7]); c.stroke();
      biberon(c, bx[0], bx[1], s, 1, true); tubi.push(tb);
    });
    c.fillStyle = 'rgba(255,252,245,.95)';
    tubi.forEach(function (tb, j) { for (var k = 0; k < 3; k++) { var u = frac(t * 0.25 + j * 0.31 + k / 3), mm = 1 - u, x = mm * mm * mm * tb[0] + 3 * mm * mm * u * tb[2] + 3 * mm * u * u * tb[4] + u * u * u * tb[6], y = mm * mm * mm * tb[1] + 3 * mm * mm * u * tb[3] + 3 * mm * u * u * tb[5] + u * u * u * tb[7]; c.beginPath(); c.arc(x, y, Math.max(1.2, q * 0.007), 0, 7); c.fill(); } });
    // le teste: i televisori, con le antenne a orecchie di coniglio
    teste.slice().sort(function (a, b) { return a.ly - b.ly; }).forEach(function (h) {
      var j = teste.indexOf(h), w = W2(h.lx, h.ly);
      tv(c, { x: w[0], y: w[1], rot: h.rot * (sx < 0 ? -1 : 1), s: q * 0.34 * Math.max(0.15, Math.abs(sx)) }, t, j, sch[j], rabbia, true);
    });
    return true;
  }

  /* il carro armato: cingoli che girano, la torretta col cannone lungo, il faro, il fumo;
     dietro, sul ponte, la tanica del latte. Si tira dietro la lumaca */
  function carro(c, G, t, C, Y) {
    var q = G.q * 0.92, X = C.x, d = C.dist / q, RX = 1.1 / q, RY = -2.4 / q;   // va a sinistra: guarda a sinistra (scala -1)
    function rim(disegno, fill) { c.save(); c.translate(RX, RY); disegno('rgba(255,96,150,.7)'); c.restore(); disegno(fill); }
    var lungo = 0.62, sob = Math.sin(d * 9) * 0.006;
    // il fascio del faro, per terra davanti
    c.save(); c.globalCompositeOperation = 'lighter'; c.translate(X - q * 0.66, Y - q * 0.3);
    var gf = c.createLinearGradient(0, 0, -q * 1.6, 0); gf.addColorStop(0, 'rgba(255,215,200,.3)'); gf.addColorStop(1, 'rgba(255,150,170,0)');
    c.fillStyle = gf; c.beginPath(); c.moveTo(0, -q * 0.02); c.lineTo(-q * 1.6, q * 0.18); c.lineTo(-q * 1.6, q * 0.42); c.lineTo(0, q * 0.04); c.closePath(); c.fill(); c.restore();
    // l'ombra
    c.save(); c.translate(X, Y); c.scale(1, 0.09); var go = c.createRadialGradient(0, 0, 1, 0, 0, q * 0.9); go.addColorStop(0, 'rgba(0,0,0,.65)'); go.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = go; c.beginPath(); c.arc(0, 0, q * 0.9, 0, 7); c.fill(); c.restore();
    c.save(); c.translate(X, Y + sob * q); c.scale(-q, q); c.lineCap = 'round'; c.lineJoin = 'round';
    // i cingoli
    var gcg = c.createLinearGradient(0, -0.3, 0, 0); gcg.addColorStop(0, '#1c060f'); gcg.addColorStop(1, '#050103');
    rim(function (col) { c.fillStyle = col; rr(c, -lungo, -0.3, lungo * 2, 0.3, 0.15); c.fill(); }, gcg);
    // i denti del cingolo che corrono
    c.fillStyle = 'rgba(255,110,160,.32)'; var passo = 0.055, off = frac(d / passo) * passo;
    for (var x = -lungo + 0.12 + off; x < lungo - 0.12; x += passo) { c.fillRect(x, -0.3, 0.022, 0.018); c.fillRect(-x, -0.012, 0.022, 0.012); }
    // le ruote: girano con la strada
    [-0.46, -0.28, -0.1, 0.08, 0.26, 0.44].forEach(function (wx, j) {
      var rad = (j === 0 || j === 5) ? 0.085 : 0.07; c.save(); c.translate(wx, -0.12); c.rotate(-d / rad);
      c.fillStyle = '#0d0308'; c.beginPath(); c.arc(0, 0, rad, 0, 7); c.fill();
      c.strokeStyle = 'rgba(255,120,170,.35)'; c.lineWidth = 0.008; c.beginPath(); c.arc(0, 0, rad * 0.8, 0, 7); c.stroke();
      for (var k = 0; k < 5; k++) { c.rotate(Math.PI * 2 / 5); c.beginPath(); c.moveTo(0, 0); c.lineTo(rad * 0.75, 0); c.stroke(); }
      c.fillStyle = 'rgba(255,170,200,.5)'; c.beginPath(); c.arc(0, 0, 0.012, 0, 7); c.fill(); c.restore();
    });
    // lo scafo, la corazza inclinata
    var gs = c.createLinearGradient(0, -0.5, 0, -0.28); gs.addColorStop(0, '#3a0d1e'); gs.addColorStop(1, '#0a0206');
    rim(function (col) { c.fillStyle = col; c.beginPath(); c.moveTo(-0.66, -0.29); c.lineTo(-0.58, -0.45); c.lineTo(0.4, -0.47); c.lineTo(0.7, -0.33); c.lineTo(0.66, -0.29); c.closePath(); c.fill(); }, gs);
    c.strokeStyle = 'rgba(255,120,170,.3)'; c.lineWidth = 0.008; c.beginPath(); c.moveTo(-0.57, -0.44); c.lineTo(0.39, -0.46); c.stroke();
    c.fillStyle = 'rgba(255,160,190,.4)'; for (x = -0.5; x < 0.4; x += 0.09) { c.beginPath(); c.arc(x, -0.36, 0.008, 0, 7); c.fill(); }
    // la tanica del latte sul ponte di dietro: un grande biberon coricato
    c.save(); c.translate(-0.44, -0.555);
    var gt = c.createLinearGradient(0, -0.09, 0, 0.09); gt.addColorStop(0, '#fffaf2'); gt.addColorStop(0.5, '#efe3d4'); gt.addColorStop(1, '#a89488');
    c.fillStyle = gt; rr(c, -0.17, -0.085, 0.34, 0.17, 0.07); c.fill();
    c.fillStyle = '#e48aa8'; c.fillRect(0.15, -0.07, 0.045, 0.14); c.fillStyle = '#e8cdb2'; c.beginPath(); c.moveTo(0.195, -0.05); c.quadraticCurveTo(0.27, -0.045, 0.28, 0); c.quadraticCurveTo(0.27, 0.045, 0.195, 0.05); c.fill();
    c.strokeStyle = 'rgba(120,70,90,.5)'; c.lineWidth = 0.006; for (var k = 1; k < 5; k++) { c.beginPath(); c.moveTo(-0.15 + k * 0.06, -0.085); c.lineTo(-0.15 + k * 0.06, -0.04); c.stroke(); }
    c.fillStyle = 'rgba(255,255,255,.55)'; c.fillRect(-0.14, -0.065, 0.26, 0.014);
    c.fillStyle = 'rgba(0,0,0,.5)'; c.fillRect(-0.17, 0.085, 0.34, 0.02); c.restore();
    // la torretta e il cannone
    var gtu = c.createLinearGradient(0, -0.7, 0, -0.46); gtu.addColorStop(0, '#45102a'); gtu.addColorStop(1, '#0a0206');
    rim(function (col) {
      c.fillStyle = col; c.beginPath(); c.moveTo(-0.18, -0.47); c.lineTo(-0.14, -0.63); c.quadraticCurveTo(0.04, -0.7, 0.24, -0.62); c.lineTo(0.32, -0.5); c.lineTo(0.3, -0.47); c.closePath(); c.fill();
      c.fillRect(0.28, -0.585, 0.72, 0.04); c.fillRect(0.95, -0.6, 0.08, 0.07); c.fillRect(0.28, -0.6, 0.1, 0.07);
      c.fillRect(-0.06, -0.71, 0.12, 0.04);   // il portello
    }, gtu);
    // l'antenna con la luce rossa che lampeggia
    var aw = Math.sin(t * 2.3) * 0.04 + Math.sin(d * 9) * 0.03;
    c.strokeStyle = NERO; c.lineWidth = 0.01; c.beginPath(); c.moveTo(-0.1, -0.66); c.quadraticCurveTo(-0.14, -0.9, -0.2 + aw, -1.05); c.stroke();
    if (Math.sin(t * 5) > 0) { c.fillStyle = '#ff2a4a'; c.beginPath(); c.arc(-0.2 + aw, -1.05, 0.016, 0, 7); c.fill(); c.globalCompositeOperation = 'lighter'; var ga = c.createRadialGradient(-0.2 + aw, -1.05, 0.005, -0.2 + aw, -1.05, 0.12); ga.addColorStop(0, 'rgba(255,60,90,.6)'); ga.addColorStop(1, 'rgba(255,40,80,0)'); c.fillStyle = ga; c.fillRect(-0.35 + aw, -1.2, 0.3, 0.3); c.globalCompositeOperation = 'source-over'; }
    // il faro
    c.fillStyle = '#fff1e6'; c.beginPath(); c.arc(0.66, -0.36, 0.022, 0, 7); c.fill();
    c.restore();
    // il fumo dallo scarico, dietro
    for (var i = 0; i < 6; i++) { var a = frac(t * 0.55 + i / 6), px = X + q * (0.58 + a * 0.35), py = Y - q * (0.52 + a * 0.55), rad = q * (0.03 + a * 0.12); c.fillStyle = 'rgba(28,6,14,' + (0.55 * (1 - a)) + ')'; c.beginPath(); c.arc(px + Math.sin(t + i) * q * 0.03, py, rad, 0, 7); c.fill(); }
    return [X + q * 0.62, Y - q * 0.56, X + q * 0.66, Y - q * 0.08];   // dove si attaccano il tubo del latte (la tanica) e la catena (il gancio)
  }

  /* la lumaca grande, tirata dal carro armato: il guscio a spirale preso dalla luce, il corpo che si allunga e si accorcia, la bava */
  function lumacone(c, G, t, X, Y, aggancio) {
    var q = G.q * 0.8, ond = Math.sin(t * 2.6) * 0.04, RX = 1.1 / q, RY = -2.4 / q;
    function rim(disegno, fill) { c.save(); c.translate(RX, RY); disegno('rgba(255,96,150,.7)'); c.restore(); disegno(fill); }
    // la bava: una scia lucida dietro
    var gb = c.createLinearGradient(X, 0, X + q * 2.2, 0); gb.addColorStop(0, 'rgba(220,200,255,.35)'); gb.addColorStop(1, 'rgba(220,200,255,0)');
    c.fillStyle = gb; c.fillRect(X, Y - q * 0.012, q * 2.2, q * 0.03);
    c.save(); c.translate(X, Y); c.scale(1, 0.08); var go = c.createRadialGradient(0, 0, 1, 0, 0, q * 0.7); go.addColorStop(0, 'rgba(0,0,0,.6)'); go.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = go; c.beginPath(); c.arc(0, 0, q * 0.7, 0, 7); c.fill(); c.restore();
    c.save(); c.translate(X, Y); c.scale(-q, q); c.lineCap = 'round'; c.lineJoin = 'round';
    var gbd = c.createLinearGradient(0, -0.35, 0, 0); gbd.addColorStop(0, '#3e1024'); gbd.addColorStop(1, '#0a0206');
    rim(function (col) {   // il corpo: la coda lunga, la testa alzata, le due antenne
      c.fillStyle = col; c.strokeStyle = col;
      c.beginPath(); c.moveTo(-0.62 - ond, 0); c.quadraticCurveTo(-0.1, -0.05, 0.42 + ond, -0.06); c.quadraticCurveTo(0.62 + ond, -0.12, 0.6 + ond, -0.3); c.quadraticCurveTo(0.54 + ond, -0.42, 0.44 + ond, -0.36); c.quadraticCurveTo(0.3, -0.22, -0.1, -0.14); c.quadraticCurveTo(-0.45, -0.08, -0.62 - ond, 0); c.fill();
      c.lineWidth = 0.035; var e = Math.sin(t * 1.9) * 0.05; c.beginPath(); c.moveTo(0.56 + ond, -0.34); c.quadraticCurveTo(0.62 + ond, -0.52, 0.7 + ond + e, -0.66); c.moveTo(0.5 + ond, -0.36); c.quadraticCurveTo(0.5 + ond, -0.54, 0.54 + ond - e, -0.66); c.stroke();
    }, gbd);
    var e = Math.sin(t * 1.9) * 0.05;
    [[0.7 + ond + e, -0.66], [0.54 + ond - e, -0.66]].forEach(function (p) { c.fillStyle = '#0a0206'; c.beginPath(); c.arc(p[0], p[1], 0.03, 0, 7); c.fill(); c.fillStyle = '#ff5a8a'; c.beginPath(); c.arc(p[0] + 0.008, p[1] - 0.005, 0.011, 0, 7); c.fill(); });
    c.strokeStyle = 'rgba(255,170,210,.35)'; c.lineWidth = 0.01; c.beginPath(); c.moveTo(-0.55, -0.02); c.quadraticCurveTo(-0.1, -0.08, 0.4 + ond, -0.08); c.stroke();
    // il guscio: una chiocciola vera, col filo di controluce dietro
    var sx0 = -0.05, sy0 = -0.42, R = 0.34;
    rim(function (col) { c.fillStyle = col; c.beginPath(); c.arc(sx0, sy0, R * 1.01, 0, 7); c.fill(); }, '#0a0206');
    guscioVero(c, sx0, sy0, R, false);
    c.restore();
    // la catena (dal gancio del carro al corpo); il latte che cola dalla tanica lascia la scia bianca che la lumaca lecca
    c.fillStyle = 'rgba(255,250,240,.75)'; c.fillRect(X - q * 0.9, Y - q * 0.008, q * 0.5 + q * 0.4, Math.max(1, q * 0.014));
    for (var gk = 0; gk < 3; gk++) { var gu = frac(t * 0.9 + gk / 3); c.beginPath(); c.ellipse(aggancio[0], aggancio[1] + (Y - aggancio[1]) * gu * gu, Math.max(1, q * 0.008), Math.max(1.5, q * 0.014), 0, 0, 7); c.fill(); }   // le gocce dalla tanica
    var cx0 = aggancio[2], cy0 = aggancio[3], cx1 = X - q * 0.5, cy1 = Y - q * 0.08, n = 12;
    c.strokeStyle = NERO; c.lineWidth = Math.max(1.2, q * 0.012);
    for (var k = 0; k < n; k++) { var s = k / n, x = cx0 + (cx1 - cx0) * s, y = cy0 + (cy1 - cy0) * s + Math.sin(Math.PI * s) * q * 0.06; c.beginPath(); c.ellipse(x, y, q * 0.022, q * (k % 2 ? 0.008 : 0.014), 0, 0, 7); c.stroke(); }
  }

  /* dove e' finito questo schermo sulla tela, adesso: centro, mezze misure, angolo (lo legge codice.js) */
  var nTv = 0;   // l'ordine in cui si dipingono: l'ultimo sta davanti
  function dove(c, sch, x, y, w, h) { var m = c.getTransform(), k = Math.hypot(m.a, m.b); sch.__tv = { x: m.a * x + m.c * y + m.e, y: m.b * x + m.d * y + m.f, w: w * k, h: h * k, a: Math.atan2(m.b, m.a), n: ++nTv }; }

  /* la cassa del televisore, sopra lo schermo (centro x, y; schermo w per h): il buco della foto e' 1 x 0.75 */
  function cassa(c, x, y, w, h) { var ky = h / 0.75; c.drawImage(foto.tv, x - w * 0.68, y - ky * 0.54, w * 1.36, ky * 1.16); }

  /* lo schermo, per ultimo: cosi' il chiarore resta sulla cassa e i neri del disegno restano neri */
  function vetro(c, sch, x, y, w, h) { c.save(); rr(c, x - w * 0.493, y - h * 0.493, w * 0.986, h * 0.986, w * 0.11); c.clip(); c.drawImage(sch, x - w / 2, y - h / 2, w, h); c.restore(); dove(c, sch, x, y, w / 2, h / 2); }

  function tv(c, h, t, i, sch, rabbia, ant) {
    sch.__x = h.x; sch.__y = h.y;
    var s = h.s, a = h.rot + Math.sin(t * 0.7 + i * 2) * 0.05 + (rabbia ? Math.sin(t * 40 + i) * 0.04 * rabbia : 0);
    c.save(); c.translate(h.x + Math.sin(t * 0.5 + i) * s * 0.04, h.y + Math.cos(t * 0.6 + i * 1.3) * s * 0.03); c.rotate(a);
    var vera = foto.tv && foto.tv.naturalWidth;
    if (!vera) controluce(c, Math.max(1.5, s * 0.03), ORLO, function (col) { c.fillStyle = col; c.beginPath(); c.moveTo(-s * 0.4, -s * 0.36); c.lineTo(s * 0.4, -s * 0.36); c.lineTo(s * 0.3, s * 0.5); c.lineTo(-s * 0.3, s * 0.5); c.closePath(); c.fill(); rr(c, -s * 0.62, -s * 0.46, s * 1.24, s * 0.92, s * 0.08); c.fill(); });
    if (ant) controluce(c, Math.max(1, s * 0.02), ORLO, function (col) {   // le antenne a orecchie di coniglio
      c.strokeStyle = col; c.fillStyle = col; c.lineCap = 'round'; c.lineWidth = Math.max(1, s * 0.025);
      var e = Math.sin(t * 1.7 + i) * s * 0.04;
      c.beginPath(); c.moveTo(-s * 0.12, -s * 0.46); c.lineTo(-s * 0.42 + e, -s * 0.98); c.moveTo(s * 0.12, -s * 0.46); c.lineTo(s * 0.44 - e, -s * 0.94); c.stroke();
      c.beginPath(); c.arc(-s * 0.42 + e, -s * 0.98, s * 0.035, 0, 7); c.arc(s * 0.44 - e, -s * 0.94, s * 0.035, 0, 7); c.fill();
      c.beginPath(); c.ellipse(0, -s * 0.47, s * 0.14, s * 0.05, 0, Math.PI, 0); c.fill();
    });
    var w = s * 0.94, hh = s * 0.68;
    if (vera) cassa(c, 0, -s * 0.04, w, hh);
    c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 1.3); g.addColorStop(0, 'rgba(255,200,220,' + (0.14 + rabbia * 0.2) + ')'); g.addColorStop(1, 'rgba(255,200,220,0)');
    c.fillStyle = g; c.fillRect(-s * 1.4, -s * 1.4, s * 2.8, s * 2.8);
    c.globalCompositeOperation = 'source-over'; vetro(c, sch, 0, -s * 0.04, w, hh);
    c.restore();
  }

  function schermoDentro(c, p, sch) {   // i disegni nei monitor appesi
    var x = p[0], y = p[1], w = p[2], h = w * 0.75; sch.__x = x + w / 2; sch.__y = y + h / 2;
    if (foto.tv && foto.tv.naturalWidth) cassa(c, x + w / 2, y + h / 2, w, h);
    c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(x + w / 2, y + h / 2, w * 0.1, x + w / 2, y + h / 2, w * 1.1); g.addColorStop(0, 'rgba(255,190,215,.12)'); g.addColorStop(1, 'rgba(255,190,215,0)');
    c.fillStyle = g; c.fillRect(x - w * 0.6, y - w * 0.6, w * 2.2, h + w * 1.2);
    c.globalCompositeOperation = 'source-over'; vetro(c, sch, x + w / 2, y + h / 2, w, h);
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
    // il tasto del suono: solo l'altoparlante, bianco su nero. Con le onde se il suono c'e', barrato se e' spento
    var CASSA = '<path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor"/>';
    var ONDE = '<path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
    var MUTO = '<path d="M16 9l6 6M22 9l-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/>';
    function scriviBt() {
      bt.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + CASSA + (suonoSi ? ONDE : MUTO) + '</svg>';
      bt.setAttribute('aria-pressed', suonoSi ? 'true' : 'false');
      bt.setAttribute('aria-label', suonoSi ? 'suono acceso: clicca per spegnere' : 'suono spento: clicca per accendere'); bt.title = suonoSi ? 'suono acceso' : 'suono spento';
    }
    scriviBt(); L.appendChild(bt);
    var memoria = L.querySelector('.memoria');

    var G, strati = {}, DPR = 1;
    /* I DISEGNI ANIMATI sui televisori e sui monitor appesi (tools/disegni-animati.py): cinque cicli di 16 fotogrammi,
       tutti in un'immagine. Una riga per ciclo: 0 chi corre, 1 la lumaca, 2 il ragno, 3 il carro armato, 4 la fuga */
    var disegni = new Image(); disegni.src = BASE + 'museo/disegni.webp?v=1';
    var CICLI = 5, FOTO = 16, FW = 160, FH = 120;
    var schermi = [0, 2, 3, 3, 1, 4].map(function (q, i) { var c = tela(FW, FH); return { c: c, x: c.getContext('2d'), im: null, quale: q, cambio: -[0, 5, 2.5, 7, 1, 4][i] }; });
    var braci = [], nebbie = [];
    /* la scena riscritta in codice. Senza WebGL2 resta il disegno (con i disegni nei televisori lo stesso) */
    var COD = null;
    try { COD = window.LiminalCodice ? LiminalCodice.crea(cv, [cattedraleCodice(), String(cerberoVivo), String(carro), String(avvia)].join(' ')) : null; } catch (e) { COD = null; }
    if (COD) { COD.tela.className = 'inferno'; COD.tela.setAttribute('aria-hidden', 'true'); L.insertBefore(COD.tela, cv.nextSibling); cv.style.visibility = 'hidden'; }
    function cattedraleCodice() { return [navata, tinta, rosone, pilastroArco, cerbero, flebo, margherita, lumaca].map(String).join(' '); }
    // la grana della pellicola: un quadretto di rumore, ripetuto
    var grana = (function () { var g = tela(160, 160), gc = g.getContext('2d'), im = gc.createImageData(160, 160), d = im.data; for (var k = 0; k < d.length; k += 4) { var v = Math.random() * 255 | 0; d[k] = v; d[k + 1] = v * 0.9; d[k + 2] = v * 0.95; d[k + 3] = 255; } gc.putImageData(im, 0, 0); return X.createPattern(g, 'repeat'); })();
    var viva3 = false;   // la stanza di Blender e' arrivata tutta
    function arrivata() { if (viva3 || !G || !pronta(G.fmt)) return; prepara(); if (z > 0) ultimoDisegno = 0; }
    function prepara() {
      G = geometria(); viva3 = pronta(G.fmt);
      DPR = COD ? (touch ? Math.min(window.devicePixelRatio || 1, 1.25) : 1) : Math.min(window.devicePixelRatio || 1, touch ? 1.25 : 1.5);   // sotto alle lettere basta un disegno piu' piccolo: si legge a caselle
      if (COD) COD.misura();
      cv.width = Math.round(G.W * DPR); cv.height = Math.round(G.H * DPR);
      // gli strati fermi: a piu' di due milioni di pixel l'uno non servono (sono bui e sgranati)
      var sc = Math.min(1, Math.sqrt(2100000 / (G.W * G.H)));
      var tre = pronta(G.fmt); if (!tre) carica(BASE, G.fmt, arrivata);
      ['fondo', 'cresta', 'vicino', 'medi', 'pavimento', 'banco', 'davanti'].forEach(function (k) {
        var c = strati[k] || tela(1, 1); c.width = Math.round(G.W * sc); c.height = Math.round(G.H * sc);
        var x = c.getContext('2d'); x.setTransform(sc, 0, 0, sc, 0, 0); x.clearRect(0, 0, G.W, G.H); strati[k] = c;
      });
      strati.lava = strati.lava || tela(1, 1); strati.lava.width = Math.round(G.W * sc * 0.5); strati.lava.height = Math.round(G.H * sc * 0.5);
      if (tre) { stendi(strati.fondo.getContext('2d'), G, 'lontano'); stendi(strati.cresta.getContext('2d'), G, 'medio'); stendi(strati.vicino.getContext('2d'), G, 'vicino'); }
      else { fondo(strati.fondo.getContext('2d'), G); cresta(strati.cresta.getContext('2d'), G); }
      G.pareti.forEach(function (p) { schermoParete(strati.vicino.getContext('2d'), p); });
      medi(strati.medi.getContext('2d'), G);
      pavimento(strati.pavimento.getContext('2d'), strati.lava, G);
      banco(strati.banco.getContext('2d'), G);
      davanti(strati.davanti.getContext('2d'), G);
      // la vignetta: gli angoli che affondano nel nero
      strati.vigna = strati.vigna || tela(1, 1); strati.vigna.width = Math.round(G.W * sc * 0.5); strati.vigna.height = Math.round(G.H * sc * 0.5);
      var vx = strati.vigna.getContext('2d'), vs = strati.vigna.width / G.W; vx.setTransform(vs, 0, 0, vs, 0, 0); vx.clearRect(0, 0, G.W, G.H);
      var gv = vx.createRadialGradient(G.W * 0.5, G.H * 0.48, Math.min(G.W, G.H) * 0.3, G.W * 0.5, G.H * 0.5, Math.hypot(G.W, G.H) * 0.62); gv.addColorStop(0, 'rgba(0,0,0,0)'); gv.addColorStop(0.7, 'rgba(4,0,2,.35)'); gv.addColorStop(1, 'rgba(2,0,1,.85)');
      vx.fillStyle = gv; vx.fillRect(0, 0, G.W, G.H);
      var r = rng(3); braci = []; for (var i = 0; i < (touch ? 45 : 80); i++) braci.push({ x: r() * G.W, y: G.yF + r() * (G.H - G.yF), v: 8 + r() * 30, w: r() * 6, f: r() * 6 });
      nebbie = []; for (i = 0; i < 7; i++) nebbie.push({ x: r() * G.W, y: G.H * (0.35 + r() * 0.55), r: Math.max(G.W, G.H) * (0.15 + r() * 0.2), v: (r() - 0.5) * 12 });
    }
    prepara();

    /* gli schermi: un disegno che si muove; ogni tanto si rompe e diventa il prossimo */
    var rabbia = 0;
    function neve(t) {
      var ok = disegni.complete && disegni.naturalWidth;
      schermi.forEach(function (s, i) {
        var c = s.x;
        if (t - s.cambio > 9 + i * 1.7) { s.cambio = t; s.quale = (s.quale + 1 + i % 2) % CICLI; }
        var guasto = t - s.cambio < 0.3 || rabbia > 0.6 && Math.random() < 0.35;
        if (guasto || !ok) {
          if (!s.im) s.im = c.createImageData(FW, FH);
          var d = s.im.data; for (var k = 0; k < d.length; k += 4) { var v = Math.random() * 230 | 0; d[k] = v; d[k + 1] = v * 0.86; d[k + 2] = v * 0.92; d[k + 3] = 255; }
          c.putImageData(s.im, 0, 0);
        } else {
          c.drawImage(disegni, (Math.floor(t * 11 + i * 5) % FOTO) * FW, s.quale * FH, FW, FH, 0, 0, FW, FH);
          // le righe che scappano di lato
          for (var j = 0; j < 2; j++) if (Math.random() < 0.10 + rabbia * 0.6) { var y0 = Math.random() * FH | 0, hh = 2 + Math.random() * 8 | 0; c.drawImage(s.c, 0, y0, FW, hh, (Math.random() - 0.5) * 18, y0, FW, hh); }
          if (rabbia > 0.05) { c.fillStyle = 'rgba(255,40,110,' + (rabbia * 0.14) + ')'; c.fillRect(0, 0, FW, FH); }
        }
        if (!COD) { c.fillStyle = 'rgba(0,0,0,.3)'; for (var yy = 0; yy < FH; yy += 3) c.fillRect(0, yy, FW, 1); }
      });
    }

    var z = 0, zDa = 0, zA = 0, zT0 = 0, zDur = 1, anim = false;
    var S = 1, cx = 0, cy = 0;
    function camera() {
      S = Math.pow(G.f, z);
      var u = G.f < 1 ? (1 - S) / (1 - G.f) : 0;
      cx = G.W / 2 + (G.cx1 - G.W / 2) * u; cy = G.H / 2 + (G.cy1 - G.H / 2) * u;
    }
    function strato(k, c, d) {
      var Lk = Math.pow(S / G.f, k); d = d || DPR;
      (c || X).setTransform(Lk * d, 0, 0, Lk * d, (cx - G.cx1 * Lk) * d, (cy - G.cy1 * Lk) * d);
    }
    /* quello che passa davanti alle teste del Cerbero (pilastri, banco, tubi), in piccolo: li' le lettere tornano */
    var ombra = tela(1, 1), ox = ombra.getContext('2d');
    function copre() {
      var W = G.W, H = G.H, d;
      if (!schermi.some(function (s, i) { var q = s.c.__tv; return i < 3 && q && q.x > -q.w && q.x < cv.width + q.w; })) return null;
      if (ombra.width !== Math.ceil(cv.width / 3) || ombra.height !== Math.ceil(cv.height / 3)) { ombra.width = Math.ceil(cv.width / 3); ombra.height = Math.ceil(cv.height / 3); }
      ox.setTransform(1, 0, 0, 1, 0, 0); ox.clearRect(0, 0, ombra.width, ombra.height); d = DPR * ombra.width / cv.width;
      [['vicino', 0.7], ['banco', 1], ['davanti', 1.3]].forEach(function (s) { strato(s[1], ox, d); ox.drawImage(strati[s[0]], 0, 0, W, H); });
      return ombra;
    }
    function applica() {
      camera();
      if (z <= 0.0005) {
        sez.style.transform = ''; sez.style.transformOrigin = ''; sez.style.clipPath = ''; sez.style.backgroundColor = ''; sez.style.willChange = '';
        cv.style.display = 'none'; if (COD) COD.tela.style.display = 'none'; hint.style.opacity = '0'; if (memoria) memoria.style.opacity = '';
        L.classList.remove('lm-fuori');
      } else {
        var alto = sez.offsetHeight, extra = Math.max(0, alto - G.H);
        sez.style.transformOrigin = '0 0';
        sez.style.transform = 'translate(' + (cx - S * G.W / 2).toFixed(2) + 'px,' + (cy - S * G.H / 2).toFixed(2) + 'px) scale(' + S.toFixed(5) + ')';
        sez.style.clipPath = extra ? 'inset(0 0 ' + extra + 'px 0)' : '';
        sez.style.backgroundColor = '#060505'; sez.style.willChange = anim ? 'transform' : '';
        cv.style.display = 'block'; if (COD) { COD.tela.style.display = COD.vivo ? 'block' : 'none'; cv.style.visibility = COD.vivo ? 'hidden' : ''; } hint.style.opacity = z > 0.97 ? '1' : '0'; if (memoria) memoria.style.opacity = String(1 - z);
        L.classList.add('lm-fuori');   // quello che sta sopra lo schermo (errori, scie, rumore) non sta nell'inquadratura
      }
      if (suono) suono.volume(suonoSi ? 0.09 * (0.3 + 0.7 * z) * (1 - 0.75 * Cora) : 0);   // un fondo appena sentito: l'ambiente non deve coprire niente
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
        if (anim || ora - ultimoDisegno > 31) { ultimoDisegno = ora; disegna((ora - tAvvio) / 1000, ora); if (COD) COD.stampa((ora - tAvvio) / 1000, schermi.map(function (s, i) { var q = s.c.__tv; if (q) q.dietro = i < 3; return q; }).filter(Boolean).sort(function (a, b) { return a.n - b.n; }), copre()); }
        giro();
      } else if (anim) giro();
    }
    function bz(p, u) { var m = 1 - u; return [m * m * m * p[0] + 3 * m * m * u * p[2] + 3 * m * u * u * p[4] + u * u * u * p[6], m * m * m * p[1] + 3 * m * m * u * p[3] + 3 * m * u * u * p[5] + u * u * u * p[7]]; }
    function cammina(o, t) {   // avanti e indietro sul suo tratto; il passo va con la strada fatta
      var L2 = Math.max(1, o.b - o.a), s = o.u * 2 + t * o.v / L2, p = ((s % 2) + 2) % 2, x = o.a + L2 * (p < 1 ? p : 2 - p), dir = p < 1 ? 1 : -1;
      var fase = (t * o.v + o.u * 50) / (o.h * 0.3);
      controluce(X, Math.max(1, o.h * 0.025), ORLO, function (col) { omino(X, x, o.y, o.h, fase, dir, col); });
      if (o.occhi && Math.sin(t * 0.8 + o.u * 9) > -0.9) { X.fillStyle = o.occhi; X.fillRect(x + dir * o.h * 0.06, o.y - o.h * 0.935, Math.max(1, o.h * 0.022), Math.max(1, o.h * 0.014)); }
    }
    function lava(t, W, H) { if (viva3) strato(0.25); X.globalCompositeOperation = 'lighter'; X.globalAlpha = lim((viva3 ? 0.62 : 0.3) + 0.25 * Math.sin(t * 1.3) + 0.15 * Math.sin(t * 3.7 + 1) + rabbia * 0.2); X.drawImage(strati.lava, 0, 0, W, H); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over'; if (viva3) strato(0.42); }
    function disegna(t, ora) {
      if (ora - ultimaNeve > 85) { ultimaNeve = ora; neve(t); }
      if (t > prossimoRingh) { prossimoRingh = t + 15 + Math.random() * 15; rabbia = 1; if (suono && suonoSi) suono.ringhio(); }
      rabbia = Math.max(0, rabbia - 0.012);
      var W = G.W, H = G.H, i;
      schermi.forEach(function (s) { s.c.__tv = null; });
      X.setTransform(1, 0, 0, 1, 0, 0); X.fillStyle = '#040102'; X.fillRect(0, 0, cv.width, cv.height);
      strato(0.25); X.drawImage(strati.fondo, 0, 0, W, H);
      // la fornace respira
      X.globalCompositeOperation = 'lighter'; X.globalAlpha = 0.08 + 0.06 * Math.sin(t * 0.9) + rabbia * 0.12;
      var gf = X.createRadialGradient(G.gx, G.gy, 1, G.gx, G.gy, G.gr * 0.5); gf.addColorStop(0, '#ff4a86'); gf.addColorStop(1, 'rgba(255,40,100,0)'); X.fillStyle = gf; X.fillRect(0, 0, W, H);
      X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
      strato(0.42); X.drawImage(strati.cresta, 0, 0, W, H);
      for (i = 0; i < G.margherite.length; i++) margherita(X, G.margherite[i].x, G.yR + 1, G.margherite[i].h, t, G.margherite[i]);
      if (viva3) lava(t, W, H);   // le crepe stanno sul pavimento della stanza
      for (i = 0; i < G.lampade.length; i++) if (G.lampade[i].piano === 'lontano') lampada(X, G.lampade[i], t, -5);
      // la nebbia fra il fondo e la bestia: vela le cose lontane, non quelle vicine
      strato(0.5);
      nebbie.forEach(function (n) { var x = ((n.x + n.v * t) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2; var g = X.createRadialGradient(x, n.y, 1, x, n.y, n.r); g.addColorStop(0, 'rgba(150,22,65,.14)'); g.addColorStop(1, 'rgba(150,22,65,0)'); X.fillStyle = g; X.fillRect(x - n.r, n.y - n.r, n.r * 2, n.r * 2); });
      strato(0.6); X.drawImage(strati.medi, 0, 0, W, H);
      for (i = 0; i < G.omini.length; i++) if (G.omini[i].piano === 'medio') cammina(G.omini[i], t);
      for (i = 0; i < G.lampade.length; i++) if (G.lampade[i].piano === 'medio') lampada(X, G.lampade[i], t, -5);
      strato(0.8); X.drawImage(strati.pavimento, 0, 0, W, H);
      if (!viva3) lava(t, W, H);
      for (i = 0; i < G.omini.length; i++) if (G.omini[i].piano === 'terra') cammina(G.omini[i], t);
      G.lumache.forEach(function (l, k) { var x = ((l.x / W + l.dir * l.v * t) % 1.2 + 1.2) % 1.2 * W - W * 0.1; lumaca(X, x, l.y, l.s, l.dir, t + k); });
      // il Cerbero che cammina, e dietro di lui il carro armato con la lumaca (sul pavimento, prima del banco: ci passano dietro)
      strato(0.8);
      var cop = copione(G, t);
      cerberoVivo(X, G, t, cop, [schermi[0].c, schermi[1].c, schermi[2].c], rabbia, G.ay);
      if (cop.carro) { var yc = G.ay + G.q * 0.1, ag = carro(X, G, t, cop.carro, yc); lumacone(X, G, t, cop.carro.x + G.q * 0.92 * 0.66 + G.q * 0.42 + G.q * 0.8 * 0.62, yc, ag); }
      // i pilastri vicini: la processione ci passa dietro. Davanti pendono i monitor
      strato(0.7); X.drawImage(strati.vicino, 0, 0, W, H);
      for (i = 0; i < G.pareti.length; i++) schermoDentro(X, G.pareti[i], schermi[3 + i].c);
      // la bruma bassa, per terra: non sale sulle sagome
      strato(0.8);
      var gbr = X.createLinearGradient(0, G.yF - H * 0.04, 0, G.yF + H * 0.12); gbr.addColorStop(0, 'rgba(150,25,70,0)'); gbr.addColorStop(0.45, 'rgba(150,25,70,' + (0.16 + 0.05 * Math.sin(t * 0.7)) + ')'); gbr.addColorStop(1, 'rgba(150,25,70,0)');
      X.fillStyle = gbr; X.fillRect(-W, G.yF - H * 0.04, W * 3, H * 0.16);
      strato(0.8);
      X.fillStyle = '#ff7aa2';
      braci.forEach(function (b) { var y = b.y - ((b.v * t) % (G.H)); if (y < 0) y += G.H; var x = b.x + Math.sin(t * 1.5 + b.f) * b.w * 4; X.globalAlpha = 0.3 + 0.5 * Math.abs(Math.sin(t * 6 + b.f)); X.fillRect(x, y, 2, 2); });
      X.globalAlpha = 1;
      strato(1); X.drawImage(strati.banco, 0, 0, W, H);
      lampada(X, G.lampadaBanco, t, -5);
      strato(1.3); X.drawImage(strati.davanti, 0, 0, W, H);
      lumaca(X, W * 0.84, H * 0.985, G.hs * 0.9, -1, t + 9);
      // la pellicola: gli angoli scuri, la grana che trema
      X.setTransform(DPR, 0, 0, DPR, 0, 0);
      X.drawImage(strati.vigna, 0, 0, W, H);
      X.globalAlpha = 0.07; var gx = Math.random() * 160 | 0, gy = Math.random() * 160 | 0; X.fillStyle = grana; X.save(); X.translate(-gx, -gy); X.fillRect(gx, gy, W, H); X.restore(); X.globalAlpha = 1;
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
    /* IL GESTO DELLO ZOOM, preso direttamente: non si aspetta che il browser cambi le misure della pagina.
       Rimpicciolire (Ctrl -, Ctrl + rotella giu', la pizzicata che si stringe): si torna in cima alla pagina e la camera
       si allontana, si vede l'inferno. Ingrandire o rimettere a posto (Ctrl +, Ctrl 0, rotella su, dita che si aprono):
       si rientra nello schermo. */
    function indietro() {
      if (L.querySelector('.crollo')) return;   // durante il crollo niente inferno
      // chi era sceso nel guasto torna in cima: le finestre d'errore e le scie si puliscono, non restano fuori dallo schermo
      if (L.scrollTop > 4) { L.scrollTop = 0; if (o.daCapo) o.daCapo(); }
      if (!(anim && zA === 1) && z < 0.98) vaiA(1, 2200);
    }
    function avanti() { if (z > 0.5 || (anim && zA === 1)) rientra(); }
    ascolta(window, 'keydown', function (e) {
      if (e.ctrlKey || e.metaKey) {
        var k = e.key, cd = e.code;
        if (k === '-' || k === '_' || cd === 'Minus' || cd === 'NumpadSubtract') { indietro(); return; }
        if (k === '+' || k === '=' || k === '0' || cd === 'Equal' || cd === 'NumpadAdd' || cd === 'Digit0' || cd === 'Numpad0') { avanti(); return; }
      }
      // le altre scorciatoie del browser (Ctrl R...) e i tasti da soli non contano: l'inferno resta
      if (e.ctrlKey || e.metaKey || e.altKey || /^(Control|Meta|Alt|Shift|CapsLock|F\d+)$/.test(e.key)) return;
      azione();
      if (z > 0.05 || (anim && zA === 1)) { if (/^(Enter| |Tab|Escape|Arrow)/.test(e.key)) e.preventDefault(); rientra(); }
    }, true);
    ascolta(window, 'wheel', function (e) { if (!e.ctrlKey) return; if (e.deltaY > 0) indietro(); else if (e.deltaY < 0) avanti(); }, { capture: true, passive: true });   // Ctrl + rotella, e la pizzicata del trackpad (che arriva cosi')
    var pinza = null;
    function dita(t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); }
    ascolta(window, 'touchstart', function (e) { pinza = e.touches.length === 2 ? { d: dita(e.touches), fatto: false } : null; }, { capture: true, passive: true });
    ascolta(window, 'touchmove', function (e) {
      if (!pinza || pinza.fatto || e.touches.length !== 2) return;
      var r = dita(e.touches) / Math.max(1, pinza.d);
      if (r < 0.85) { pinza.fatto = true; indietro(); } else if (r > 1.18) { pinza.fatto = true; avanti(); }   // le dita si stringono: si rimpicciolisce
    }, { capture: true, passive: true });
    ascolta(window, 'touchend', function () { pinza = null; }, { capture: true, passive: true });
    ascolta(L, 'wheel', function (e) { if (e.ctrlKey) return; azione(); if (z > 0.05) { e.preventDefault(); rientra(); } }, { passive: false });   // Ctrl + rotella (o la pizzicata sul trackpad) e' lo zoom del browser
    ascolta(L, 'pointermove', function () { ultimoMoto = performance.now(); });
    ascolta(bt, 'click', function (e) {
      e.stopPropagation(); suonoSi = !suonoSi; scriviBt();
      if (window.Sottofondo) window.Sottofondo.muto(!suonoSi);   // anche la musica di sottofondo
      try { localStorage.setItem(CHIAVE, suonoSi ? '1' : '0'); } catch (er) { }
      sveglia(); applica();
    });
    // la finestra si allarga o si stringe (o il browser ingrandisce): si ridisegna subito alla misura nuova, e l'inferno resta
    var tR = 0, ridim = 0;
    /* LO ZOOM DEL BROWSER (Ctrl -, la pizzicata, Ctrl + rotella) e il ridimensionamento della finestra comandano la camera:
       rimpicciolisci la pagina e lo schermo si allontana, e si vede l'inferno intorno; la rimetti com'era e si rientra.
       Il rapporto dei pixel (devicePixelRatio) cambia solo con lo zoom, non con la finestra: cosi' i due si distinguono. */
    var baseD = window.devicePixelRatio || 1, lastD = baseD, ultW = innerWidth;
    function decidiZoom() {   // il rinforzo: se il gesto non e' passato di qui, lo si vede dalla misura che cambia
      var d = window.devicePixelRatio || 1, zoomCambiato = Math.abs(d - lastD) > 0.02, w = innerWidth;
      lastD = d;
      if (zoomCambiato && d < baseD * 0.93) indietro();                                  // rimpicciolito
      else if (zoomCambiato && d >= baseD * 0.97) avanti();                              // tornato com'era
      else if (!zoomCambiato && L.scrollTop <= 4 && Math.abs(w / ultW - 1) > 0.08) indietro();   // la finestra cambia misura
      ultW = w;
    }
    var tZoom = setInterval(decidiZoom, 300);   // anche senza l'evento di ridimensionamento
    function rifai() { tR = 0; decidiZoom(); prepara(); applica(); if (z > 0 || anim) { ultimoDisegno = 0; giro(); } }
    ascolta(window, 'resize', function () { ridim = performance.now(); if (!tR) tR = requestAnimationFrame(rifai); });

    // dopo un momento la camera si allontana; e se resti fermo a lungo davanti alla scelta, si riallontana
    var tPrimo = setTimeout(function via() {
      if (!viva3 && performance.now() - tAvvio < 7000) { tPrimo = setTimeout(via, 200); return; }   // prima arriva la stanza (al massimo sette secondi)
      if (!ultimaAzione && L.scrollTop < 4) vaiA(1, 5600);
    }, 1700);
    var tOzio = setInterval(function () {
      if (anim || z > 0 || document.hidden || L.scrollTop > 4) return;
      if (performance.now() - Math.max(ultimaAzione, ultimoMoto) > 40000) vaiA(1, 6500);
    }, 1000);
    applica();

    function chiudi() {
      clearTimeout(tPrimo); clearInterval(tOzio); clearInterval(tZoom); if (tR) cancelAnimationFrame(tR);
      su.forEach(function (a) { a[0].removeEventListener(a[1], a[2], a[3]); }); su = [];
      if (suono) { suono.ferma(); suono = null; }
    }
    return {
      // lo scorrimento della pagina (avvio.js): scendendo si rientra subito nello schermo, e il suono cala col guasto
      scorri: function (top, C) {
        Cora = C || 0;
        // ridimensionando, il browser sposta da solo lo scorrimento: non e' chi scorre, si torna in cima e l'inferno resta
        if (top > 4 && (z > 0 || anim) && performance.now() - ridim < 800) { L.scrollTop = 0; applica(); return; }
        if (top > 4) { ultimaAzione = performance.now(); if (z > 0 || anim) { anim = false; z = 0; } }
        applica();
      },
      ferma: chiudi
    };
  }

  window.LiminalInferno = { avvia: avvia };
})();
