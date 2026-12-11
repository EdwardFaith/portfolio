/* ============================================================
   liminal.exe — l'inferno dietro lo schermo.
   La scelta («Come vuoi entrare?») e' solo un monitor acceso su un
   banco. Dopo un momento la camera si allontana e si vede dov'e':
   un teatro di sagome nere in controluce davanti a una fornace
   magenta e rossa, come nei disegni di EB. La cattedrale dei server,
   i cavi che pendono, la lava nelle crepe. Il Cerbero di ferro con
   tre televisori al posto delle teste, nutrito da flebo di latte
   materno; sui televisori e sui monitor appesi girano i disegni
   (liminal/opere). Omini neri che camminano sulle passerelle e per
   terra, lampadine appese che oscillano, biberon lasciati in giro,
   lumache, e lontano, sulla cresta delle macerie, le margherite
   che ballano. Tutto disegnato qui, in un canvas, a strati
   (parallasse). Un clic, un tocco o un tasto: si rientra nello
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
    '#liminal .inf-suono{position:fixed;left:12px;bottom:12px;z-index:46;font:10px Consolas,monospace;letter-spacing:.18em;text-transform:uppercase;color:#7d8590;background:rgba(0,0,0,.55);border:1px solid rgba(255,255,255,.12);padding:5px 9px;cursor:pointer}' +
    '@media (max-width:600px){#liminal .inf-hint{bottom:48px}}' +
    '#liminal .inf-suono:hover,#liminal .inf-suono:focus-visible{color:#fff;border-color:#c4211c;outline:none}' +
    '#liminal .inf-mon2{position:fixed;left:0;top:0;z-index:3;transform-origin:0 0;display:none;overflow:hidden;background:#000;cursor:pointer;-webkit-tap-highlight-color:transparent;outline:none}' +
    '#liminal .inf-mon2 .inf-bocca{position:absolute;inset:0}' +
    '#liminal .inf-mon2 video{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;background:#000;opacity:0;pointer-events:none}' +
    '#liminal .inf-mon2 video.si{opacity:1}' +
    '#liminal .inf-mon2 .inf-spot{position:absolute;right:6%;bottom:7%;font:9px Consolas,monospace;letter-spacing:.24em;text-transform:uppercase;color:#ff3b2b;text-shadow:0 0 6px rgba(255,30,15,.8);animation:lmCursore 1.4s steps(1) infinite;pointer-events:none}' +
    '#liminal .inf-mon2.va .inf-spot{display:none}' +
    '#liminal .inf-mon2:focus-visible{box-shadow:0 0 0 2px #c4211c}';

  function rng(s) { return function () { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; return s / 4294967296; }; }
  function tela(w, h) { var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; }
  function rr(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); }
  function lim(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function easeIO(p) { return p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2; }
  function easeO(p) { return 1 - Math.pow(1 - p, 3); }

  /* ---------------- dove sta ogni cosa, a inquadratura larga ---------------- */
  var NERO = '#050103', VINO = '#170309', ORLO = 'rgba(255,70,140,.6)', ORLO2 = 'rgba(255,60,90,.42)';
  /* LA STANZA E' PIU' LARGA DELLO SCHERMO: il mondo e' disegnato su un foglio grande
     (W x H, quasi il doppio dello schermo W0 x H0, ancora di piu' sul telefono in piedi);
     guardandoti intorno (il mouse, o il telefono che giri) lo sguardo scorre e i piani
     vicini scorrono piu' di quelli lontani: la profondita'. Il monitor della scelta e'
     al centro del banco; a destra, sullo stesso banco, il monitor con la bocca. */
  function geometria() {
    var W0 = innerWidth, H0 = innerHeight, asp = W0 / H0;
    var EX = asp < 0.85 ? 2.9 : (asp < 1.25 ? 2.2 : 1.8), EY = 1.34;
    var W = Math.round(W0 * EX), H = Math.round(H0 * EY), ox = (W - W0) / 2, oy = (H - H0) / 2;
    var G = { W: W, H: H, W0: W0, H0: H0, ox: ox, oy: oy }, r = rng(77), k;
    if (asp >= 1.25) { G.f = asp > 1.9 ? 0.27 : 0.3; G.cy1 = oy + H0 * 0.58; }
    else if (asp < 0.85) { G.f = 0.36; G.cy1 = oy + H0 * 0.6; }
    else { G.f = 0.34; G.cy1 = oy + H0 * 0.58; }
    // il monitor della scelta: al centro; sul telefono in piedi un po' a sinistra, cosi' si vede anche quello della bocca
    G.cx1 = ox + W0 * (asp < 0.85 ? 0.35 : (asp < 1.25 ? 0.42 : 0.47));
    G.sw = W0 * G.f; G.sh = H0 * G.f;
    var giu = G.cy1 + G.sh / 2 + G.sw * 0.32; if (giu > oy + H0 * 0.97) G.cy1 -= giu - (oy + H0 * 0.97);   // il banco deve starci
    G.x0 = G.cx1 - G.sw / 2; G.y0 = G.cy1 - G.sh / 2;
    // il secondo monitor, a destra sul banco: la bocca, e dentro lo spot
    G.m2 = { w: G.sw * 0.66, h: G.sh * 0.66 }; G.m2.x = G.x0 + G.sw + G.sw * 0.42; G.m2.y = G.y0 + G.sh - G.m2.h + G.sh * 0.02;
    G.alto = asp < 0.85;
    G.hs = Math.min(H * 0.075, W * 0.06);   // l'altezza di una sagoma, sulle passerelle
    if (G.alto) {
      G.gx = W * 0.56; G.gy = H * 0.3; G.yF = G.y0 + G.sh * 0.12; G.yR = H * 0.33;
      G.ax = W * 0.7; G.ay = G.yF + W * 0.02; G.q = W * 0.4;
      G.pass = [[0, W * 0.42, H * 0.17], [W * 0.7, W, H * 0.24]];
      G.pareti = [[W * 0.05, H * 0.05, W * 0.24], [W * 0.72, H * 0.07, W * 0.2]];
      G.ridge = [0, W * 0.55];
    } else {
      G.gx = W * 0.62; G.gy = H * 0.5; G.yF = H * 0.73; G.yR = H * 0.62;
      G.ax = W * 0.75; G.ay = H * 0.8; G.q = Math.min(H * 0.42, W * 0.27);
      G.pass = [[0, W * 0.3, H * 0.37], [W * 0.86, W, H * 0.44]];
      G.pareti = [[W * 0.07, H * 0.12, W * 0.1], [W * 0.5, H * 0.08, W * 0.085], [W * 0.92, H * 0.16, W * 0.065]];
      G.ridge = [0, W * 0.6];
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
    // le flebo di latte materno che nutrono il Cerbero
    G.flebo = [-0.05, 0.18, 0.4].map(function (dx, j) { return { x: G.ax + G.q * dx, y: G.ay - G.q * (1.62 + j * 0.06), s: G.q * 0.19, tx: G.ax + G.q * (0.0 + dx * 0.7), ty: G.ay - G.q * 0.93 }; });
    G.lumache = [{ x: W * 0.08, y: G.yF + (H - G.yF) * 0.38, s: G.hs * 0.75, v: 0.006, dir: 1 }, { x: W * 0.58, y: G.yF + (H - G.yF) * 0.16, s: G.hs * 0.55, v: 0.004, dir: -1 }];
    return G;
  }

  /* la sagoma presa dal controluce: un filo di colore in alto e a sinistra, poi il nero sopra */
  function controluce(c, d, rim, disegno) { c.save(); c.translate(-d * 0.45, -d); disegno(rim); c.restore(); disegno(NERO); }

  /* ---------------- gli strati fermi (si disegnano una volta) ---------------- */
  function fondo(c, G) {
    var W = G.W, H = G.H, r = rng(13), i, k;
    c.fillStyle = '#040102'; c.fillRect(0, 0, W, H);
    // la fornace: il grande bagliore magenta e rosso dietro a tutto
    var g = c.createRadialGradient(G.gx, G.gy, 2, G.gx, G.gy, G.gr);
    g.addColorStop(0, '#ff6a92'); g.addColorStop(0.1, '#f02a68'); g.addColorStop(0.3, '#a50d40'); g.addColorStop(0.55, '#3c0517'); g.addColorStop(0.8, '#110106'); g.addColorStop(1, '#040102');
    c.fillStyle = g; c.fillRect(0, 0, W, H);
    var g2 = c.createRadialGradient(G.ax, G.yF, 2, G.ax, G.yF, W * 0.5); g2.addColorStop(0, 'rgba(255,60,40,.45)'); g2.addColorStop(1, 'rgba(255,40,30,0)');
    c.fillStyle = g2; c.fillRect(0, 0, W, H);
    // la cattedrale dei server: torri con le guglie, archi, finestrelle accese
    function cattedrale(col) {
      c.fillStyle = col; c.strokeStyle = col;
      var rr = rng(21);
      for (var j = 0; j < 17; j++) {
        var w = W * (0.035 + rr() * 0.05), h = H * (0.32 + rr() * 0.42), x = (j + rr() * 0.6) / 17 * W * 1.05 - W * 0.03, yb = G.yR + H * 0.02;
        c.fillRect(x, yb - h, w, h);
        c.beginPath(); c.moveTo(x - w * 0.05, yb - h); c.lineTo(x + w / 2, yb - h - w * (1.2 + rr() * 1.6)); c.lineTo(x + w * 1.05, yb - h); c.fill();   // la guglia
        if (rr() < 0.5) { c.fillRect(x + w * 0.4, yb - h - w * 2.6, 1.5, w * 0.8); }   // l'antenna
      }
      c.lineWidth = Math.max(4, H * 0.012);
      for (j = 0; j < 5; j++) { var xa = rr() * W; c.beginPath(); c.moveTo(xa - W * 0.6, H * 0.55); c.quadraticCurveTo(xa, -H * 0.35, xa + W * 0.6, H * 0.55); c.stroke(); }   // i costoloni della volta
    }
    controluce(c, 2, 'rgba(255,90,150,.35)', function (col) { cattedrale(col === NERO ? 'rgba(26,2,11,.93)' : col); });
    // le finestrelle e i led delle torri
    for (i = 0; i < 260; i++) { var lx = r() * W, ly = G.yR - r() * H * 0.6; c.fillStyle = r() < 0.75 ? 'rgba(255,80,140,' + (0.15 + r() * 0.5) + ')' : 'rgba(255,235,240,' + (0.15 + r() * 0.5) + ')'; c.fillRect(lx, ly, 1.5 + r() * 1.5, 1.2); }
    // la foschia rosa fra la cattedrale e il resto
    var gb = c.createLinearGradient(0, G.yR - H * 0.3, 0, G.yR + H * 0.05); gb.addColorStop(0, 'rgba(255,80,130,0)'); gb.addColorStop(0.7, 'rgba(255,70,120,.22)'); gb.addColorStop(1, 'rgba(120,10,40,.0)');
    c.fillStyle = gb; c.fillRect(0, G.yR - H * 0.3, W, H * 0.35);
    // i cavi lontani, appesi alla volta
    c.strokeStyle = 'rgba(30,2,12,.9)';
    for (i = 0; i < 30; i++) { c.lineWidth = 1 + r() * 2.5; var a = r() * W, b = a + (r() - 0.5) * W * 0.4, y = H * (0.1 + r() * 0.35); c.beginPath(); c.moveTo(a, -5); c.bezierCurveTo(a, y, b, y, b, -5); c.stroke(); }
    // l'insegna: rosa, mezza spenta
    var fs = Math.round(Math.max(9, Math.min(W, H) * 0.02)), nx = G.alto ? W * 0.08 : W * 0.3, ny = G.alto ? H * 0.28 : H * 0.24;
    c.save(); c.font = 'bold ' + fs + 'px Consolas,monospace'; c.shadowColor = '#ff2a6a'; c.shadowBlur = 16; c.fillStyle = 'rgba(255,120,170,.9)'; c.fillText('NON USCIRE', nx, ny); c.fillStyle = 'rgba(255,120,170,.25)'; c.fillText('NON USCIRE', nx + 1, ny + 1); c.restore();
  }

  function cresta(c, G) {   // la cresta delle macerie, lontano: ci ballano sopra le margherite
    var W = G.W, r = rng(66), y0 = G.yR;
    function forma(col) {
      c.fillStyle = col; c.beginPath(); c.moveTo(-10, G.H); c.lineTo(-10, y0 + 4);
      for (var x = 0; x <= W + 10; x += W / 60) c.lineTo(x, y0 + (r() - 0.5) * G.hs * 0.25 + (x > G.ridge[1] ? (x - G.ridge[1]) * 0.12 : 0));
      c.lineTo(W + 10, G.H); c.closePath(); c.fill();
    }
    var r0 = r; r = rng(66); controluce(c, 1.6, 'rgba(255,110,160,.55)', function (col) { r = rng(66); forma(col === NERO ? '#12020a' : col); }); r = r0;
  }

  function schermoParete(c, p) {   // un monitor appeso: la cornice e i cavi (dentro, i disegni: si muovono)
    var x = p[0], y = p[1], w = p[2], h = w * 0.75;
    c.strokeStyle = NERO; c.lineWidth = Math.max(1, w * 0.012);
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
    controluce(c, 1.5, ORLO2, function (col) {   // il mucchio di rottami sotto il Cerbero
      c.fillStyle = col; var rr2 = rng(9);
      for (var i = 0; i < 16; i++) { var x = G.ax + (rr2() - 0.5) * G.q * 1.9, y = G.ay + rr2() * G.q * 0.04, w = G.q * (0.08 + rr2() * 0.22); c.beginPath(); c.moveTo(x - w, y); c.lineTo(x - w * 0.3, y - w * (0.3 + rr2() * 0.45)); c.lineTo(x + w * 0.5, y - w * 0.22 * rr2()); c.lineTo(x + w, y); c.fill(); }
    });
    cerbero(c, G);
    flebo(c, G);
    c.strokeStyle = NERO;
    for (var i = 0; i < 12; i++) { c.lineWidth = 1.5 + r() * 3.5; var a = r() * G.W, b = a + (r() - 0.5) * G.W * 0.3, y = G.H * (0.08 + r() * 0.3); c.beginPath(); c.moveTo(a, -5); c.bezierCurveTo(a, y, b, y, b, -5); c.stroke(); }
  }

  function pavimento(c, lava, G) {
    var W = G.W, H = G.H, yF = G.yF, r = rng(91), i;
    var g = c.createLinearGradient(0, yF, 0, H); g.addColorStop(0, '#0b0206'); g.addColorStop(1, '#050103'); c.fillStyle = g; c.fillRect(0, yF, W, H - yF);
    // il pavimento bagnato riflette la fornace
    c.save(); c.translate(G.gx, yF + (H - yF) * 0.12); c.scale(1, 0.18); var gr = c.createRadialGradient(0, 0, 1, 0, 0, W * 0.6); gr.addColorStop(0, 'rgba(255,70,130,.35)'); gr.addColorStop(1, 'rgba(255,40,90,0)'); c.fillStyle = gr; c.fillRect(-W, -W, W * 2, W * 2); c.restore();
    c.strokeStyle = 'rgba(80,10,35,.35)'; c.lineWidth = 1;
    for (var y = yF, d = 3; y < H; y += d, d *= 1.28) { c.beginPath(); c.moveTo(0, y); c.lineTo(W, y); c.stroke(); }
    var vx = W * 0.55, vy = yF - (H - yF) * 1.6;
    for (i = -22; i <= 22; i++) { c.beginPath(); c.moveTo(vx + (W * 0.05) * i * ((yF - vy) / (H - vy)), yF); c.lineTo(vx + W * 0.05 * i, H); c.stroke(); }
    // le crepe: la lava, magenta e rossa, su un foglio a parte (cosi' pulsa)
    var lc = lava.getContext('2d'), sc = lava.width / W; lc.setTransform(sc, 0, 0, sc, 0, 0); lc.clearRect(0, 0, W, H);
    lc.lineCap = 'round'; lc.shadowColor = '#ff1f5a'; lc.shadowBlur = 12;
    for (i = 0; i < 22; i++) {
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
    var L0 = x0 - sw * 0.38, R0 = x0 + sw * 2.25, L1 = x0 - sw * 0.52, R1 = x0 + sw * 2.45;
    // la luce dello schermo, sul banco e intorno
    var gl = c.createRadialGradient(G.cx1, G.cy1, sw * 0.2, G.cx1, G.cy1 + sh * 0.4, sw * 1.3); gl.addColorStop(0, 'rgba(255,225,235,.13)'); gl.addColorStop(1, 'rgba(255,225,235,0)');
    c.fillStyle = gl; c.fillRect(G.cx1 - sw * 1.5, G.cy1 - sw, sw * 3, sw * 2.5);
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
    var bbx = x0 - sw * 0.2;
    var gb = c.createRadialGradient(bbx, top - sw * 0.05, 1, bbx, top - sw * 0.05, sw * 0.18); gb.addColorStop(0, 'rgba(255,245,240,.2)'); gb.addColorStop(1, 'rgba(255,245,240,0)'); c.fillStyle = gb; c.fillRect(bbx - sw * 0.18, top - sw * 0.25, sw * 0.36, sw * 0.4);
    biberon(c, bbx, top + (front - top) * 0.45, sw * 0.2, 0.62, false);
    // il secondo monitor: collo, base, cornice (dentro, la bocca: e' un pezzo di pagina vero)
    var m = G.m2, mp = m.w * 0.05, mcx = m.x + m.w / 2;
    var gl2 = c.createRadialGradient(mcx, m.y + m.h / 2, m.w * 0.1, mcx, m.y + m.h * 0.7, m.w * 1.1); gl2.addColorStop(0, 'rgba(255,90,80,.12)'); gl2.addColorStop(1, 'rgba(255,90,80,0)');
    c.fillStyle = gl2; c.fillRect(mcx - m.w * 1.2, m.y - m.w * 0.6, m.w * 2.4, m.w * 1.8);
    c.fillStyle = NERO; c.fillRect(mcx - m.w * 0.05, m.y + m.h + mp, m.w * 0.1, top - (m.y + m.h + mp) + (front - top) * 0.25);
    c.beginPath(); c.ellipse(mcx, top + (front - top) * 0.25, m.w * 0.18, (front - top) * 0.12, 0, 0, 7); c.fill();
    controluce(c, 2, 'rgba(255,90,150,.7)', function (col) { c.fillStyle = col; rr(c, m.x - mp, m.y - mp, m.w + mp * 2, m.h + mp * 2.4, m.w * 0.02); c.fill(); });
    c.fillStyle = '#020102'; c.fillRect(m.x - 1, m.y - 1, m.w + 2, m.h + 2);
    c.fillStyle = '#ff2a5a'; c.fillRect(m.x + m.w - mp * 0.4, m.y + m.h + mp * 0.6, 3, 3);
    c.fillStyle = 'rgba(255,200,220,.3)'; c.font = Math.max(7, Math.round(mp * 0.6)) + 'px Consolas,monospace'; c.fillText('spot', m.x, m.y + m.h + mp * 1.6);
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

  function lumaca(c, x, y, s, dir, t) {
    c.save(); c.translate(x, y); c.scale(dir, 1);
    var g = c.createLinearGradient(-s * 4, 0, 0, 0); g.addColorStop(0, 'rgba(255,150,200,0)'); g.addColorStop(1, 'rgba(200,170,255,.3)');
    c.fillStyle = g; c.fillRect(-s * 4, -s * 0.04, s * 4, s * 0.09);
    var on = Math.sin(t * 2.1) * s * 0.05;
    function forma(col) {
      c.fillStyle = col; c.strokeStyle = col;
      c.beginPath(); c.moveTo(-s * 0.95, 0); c.quadraticCurveTo(0, -s * 0.06, s * 0.95, -s * 0.12); c.quadraticCurveTo(s * 1.18, -s * 0.36, s * 0.9, -s * 0.44); c.lineTo(s * 0.45, -s * 0.2); c.closePath(); c.fill();
      c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(s * 0.98, -s * 0.38); c.lineTo(s * 1.2, -s * 0.82 + on); c.moveTo(s * 0.88, -s * 0.4); c.lineTo(s * 0.98, -s * 0.8 - on); c.stroke();
      c.beginPath(); c.arc(-s * 0.15, -s * 0.5, s * 0.48, 0, 7); c.fill();
    }
    controluce(c, Math.max(1, s * 0.05), ORLO, forma);
    c.strokeStyle = 'rgba(255,90,150,.55)'; c.lineWidth = Math.max(1, s * 0.035); c.beginPath();
    for (var a = 0; a < 15; a += 0.25) { var rr2 = s * 0.42 * (1 - a / 15.5), px = -s * 0.15 + Math.cos(a) * rr2, py = -s * 0.5 + Math.sin(a) * rr2; if (a) c.lineTo(px, py); else c.moveTo(px, py); } c.stroke();
    c.fillStyle = '#ff3a6a'; c.fillRect(s * 1.18, -s * 0.86 + on, s * 0.05, s * 0.05);
    c.restore();
  }

  function tv(c, h, t, i, sch, rabbia) {
    var s = h.s, a = h.rot + Math.sin(t * 0.7 + i * 2) * 0.05 + (rabbia ? Math.sin(t * 40 + i) * 0.04 * rabbia : 0);
    c.save(); c.translate(h.x + Math.sin(t * 0.5 + i) * s * 0.04, h.y + Math.cos(t * 0.6 + i * 1.3) * s * 0.03); c.rotate(a);
    controluce(c, Math.max(1.5, s * 0.03), ORLO, function (col) { c.fillStyle = col; c.beginPath(); c.moveTo(-s * 0.4, -s * 0.36); c.lineTo(s * 0.4, -s * 0.36); c.lineTo(s * 0.3, s * 0.5); c.lineTo(-s * 0.3, s * 0.5); c.closePath(); c.fill(); rr(c, -s * 0.62, -s * 0.46, s * 1.24, s * 0.92, s * 0.08); c.fill(); });
    var w = s * 0.94, hh = s * 0.68;
    c.save(); rr(c, -w / 2, -hh / 2 - s * 0.04, w, hh, s * 0.1); c.clip(); c.drawImage(sch, -w / 2, -hh / 2 - s * 0.04, w, hh); c.restore();
    c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(0, 0, s * 0.2, 0, 0, s * 1.3); g.addColorStop(0, 'rgba(255,200,220,' + (0.14 + rabbia * 0.2) + ')'); g.addColorStop(1, 'rgba(255,200,220,0)');
    c.fillStyle = g; c.fillRect(-s * 1.4, -s * 1.4, s * 2.8, s * 2.8);
    c.restore();
  }

  function schermoDentro(c, p, sch) {   // i disegni nei monitor appesi
    var x = p[0], y = p[1], w = p[2], h = w * 0.75;
    c.drawImage(sch, x, y, w, h);
    c.globalCompositeOperation = 'lighter';
    var g = c.createRadialGradient(x + w / 2, y + h / 2, w * 0.1, x + w / 2, y + h / 2, w * 1.1); g.addColorStop(0, 'rgba(255,190,215,.12)'); g.addColorStop(1, 'rgba(255,190,215,0)');
    c.fillStyle = g; c.fillRect(x - w * 0.6, y - w * 0.6, w * 2.2, h + w * 1.2);
    c.globalCompositeOperation = 'source-over';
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
    hint.innerHTML = touch ? 'muovi il telefono <b>·</b> guardati intorno <b>·</b> tocca lo schermo' : 'muovi il mouse <b>·</b> guardati intorno <b>·</b> clicca lo schermo';
    L.appendChild(hint);

    /* IL SECONDO MONITOR: l'occhio di codice (liminal/bocca.js, in piccolo). Premuto, la pupilla
       si allarga, ci si entra, e dentro c'e' lo spot (liminal/presentazione.mp4) e va li' dentro.
       Premuto di nuovo mentre va, si ferma e torna la bocca. */
    var mon2 = document.createElement('div'); mon2.className = 'inf-mon2'; mon2.setAttribute('role', 'button'); mon2.setAttribute('aria-label', 'guarda lo spot'); mon2.tabIndex = 0;
    mon2.innerHTML = '<div class="inf-bocca"></div><video playsinline webkit-playsinline preload="metadata"></video><span class="inf-spot">\u25B6 spot</span>';   // la bocca piccola qui mostra solo l'occhio
    L.appendChild(mon2);
    var sp2 = mon2.querySelector('video'), bocca2 = mon2.querySelector('.inf-bocca'), spot = null, inSpot = false;
    sp2.src = BASE + 'liminal/presentazione.mp4?v=1';
    function montaBocca() {
      if (!window.LiminalBocca || !LiminalBocca.mini) return;
      bocca2.innerHTML = '';
      spot = LiminalBocca.mini(bocca2);
      if (z <= 0.0005) spot.pausa(true);
    }
    montaBocca();
    function fineSpot() {
      inSpot = false; mon2.classList.remove('va');
      try { sp2.pause(); } catch (e) { }
      sp2.style.clipPath = ''; sp2.style.webkitClipPath = ''; sp2.classList.remove('si');
      montaBocca();
    }
    function premiSpot() {
      if (inSpot) { fineSpot(); return; }
      if (!spot) return;
      inSpot = true; mon2.classList.add('va');
      // il permesso di suonare si prende adesso, nel tocco: play e subito pausa
      try { sp2.currentTime = 0; sp2.muted = false; var pr = sp2.play(); if (pr && pr.then) pr.then(function () { if (!sp2.__vero) sp2.pause(); }, function () { }); } catch (e) { }
      sp2.__vero = false;
      spot.apri({
        iride: function () { sp2.__vero = true; sp2.classList.add('si'); try { sp2.currentTime = 0; var p2 = sp2.play(); if (p2 && p2.catch) p2.catch(function () { sp2.muted = true; sp2.play().catch(function () { }); }); } catch (e) { } return sp2; },
        fine: function () { spot = null; }
      });
    }
    sp2.addEventListener('ended', fineSpot);
    mon2.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); azione(); premiSpot(); });
    mon2.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); premiSpot(); } });
    var CHIAVE = 'liminal/suono', suonoSi = true;
    try { suonoSi = localStorage.getItem(CHIAVE) !== '0'; } catch (e) { }
    var bt = document.createElement('button'); bt.type = 'button'; bt.className = 'inf-suono';
    function scriviBt() { bt.textContent = 'suono: ' + (suonoSi ? 'sì' : 'no'); bt.setAttribute('aria-pressed', suonoSi ? 'true' : 'false'); }
    scriviBt(); L.appendChild(bt);
    var memoria = L.querySelector('.memoria');

    var G, strati = {}, DPR = 1;
    // i disegni (liminal/opere: copie piccole delle illustrazioni) girano sui televisori e sui monitor appesi
    var opere = [];
    for (var n = 1; n <= 9; n++) { var im = new Image(); im.src = BASE + 'liminal/opere/' + n + '.jpg'; opere.push(im); }
    var schermi = [0, 1, 2, 3, 4, 5].map(function (i) { var c = tela(160, 120); return { c: c, x: c.getContext('2d'), im: null, quale: i * 2 % 9, cambio: -10 }; });
    var braci = [], nebbie = [];
    function prepara() {
      G = geometria();
      DPR = Math.min(window.devicePixelRatio || 1, touch ? 1.25 : 1.5);
      cv.width = Math.round(G.W0 * DPR); cv.height = Math.round(G.H0 * DPR);
      // gli strati fermi: a piu' di due milioni di pixel l'uno non servono (sono bui e sgranati)
      var sc = Math.min(1, Math.sqrt((touch ? 1500000 : 2400000) / (G.W * G.H)));
      ['fondo', 'cresta', 'medi', 'pavimento', 'banco', 'davanti'].forEach(function (k) {
        var c = strati[k] || tela(1, 1); c.width = Math.round(G.W * sc); c.height = Math.round(G.H * sc);
        var x = c.getContext('2d'); x.setTransform(sc, 0, 0, sc, 0, 0); x.clearRect(0, 0, G.W, G.H); strati[k] = c;
      });
      strati.lava = strati.lava || tela(1, 1); strati.lava.width = Math.round(G.W * sc * 0.5); strati.lava.height = Math.round(G.H * sc * 0.5);
      fondo(strati.fondo.getContext('2d'), G);
      cresta(strati.cresta.getContext('2d'), G);
      G.pareti.forEach(function (p) { schermoParete(strati.cresta.getContext('2d'), p); });
      medi(strati.medi.getContext('2d'), G);
      pavimento(strati.pavimento.getContext('2d'), strati.lava, G);
      banco(strati.banco.getContext('2d'), G);
      davanti(strati.davanti.getContext('2d'), G);
      var r = rng(3); braci = []; for (var i = 0; i < (touch ? 45 : 80); i++) braci.push({ x: r() * G.W, y: G.yF + r() * (G.H - G.yF), v: 8 + r() * 30, w: r() * 6, f: r() * 6 });
      nebbie = []; for (i = 0; i < 7; i++) nebbie.push({ x: r() * G.W, y: G.H * (0.35 + r() * 0.55), r: Math.max(G.W, G.H) * (0.15 + r() * 0.2), v: (r() - 0.5) * 12 });
    }
    prepara();

    /* gli schermi: un disegno, che ogni tanto si rompe e diventa un altro */
    var rabbia = 0;
    function neve(t) {
      schermi.forEach(function (s, i) {
        var c = s.x, W2 = 160, H2 = 120;
        if (t - s.cambio > 5 + i * 0.7) { s.cambio = t; s.quale = (s.quale + 5) % opere.length; }
        var guasto = t - s.cambio < 0.45 || rabbia > 0.5 && Math.random() < 0.5, img = opere[s.quale];
        if (guasto || !img.complete || !img.naturalWidth) {
          if (!s.im) s.im = c.createImageData(W2, H2);
          var d = s.im.data; for (var k = 0; k < d.length; k += 4) { var v = Math.random() * 230 | 0; d[k] = v; d[k + 1] = v * 0.86; d[k + 2] = v * 0.92; d[k + 3] = 255; }
          c.putImageData(s.im, 0, 0);
        } else {
          c.drawImage(img, 0, 0, W2, H2);
          // le righe che scappano di lato, il colore che trema
          for (var j = 0; j < 3; j++) if (Math.random() < 0.35) { var y = Math.random() * H2 | 0, hh = 2 + Math.random() * 8 | 0; c.drawImage(s.c, 0, y, W2, hh, (Math.random() - 0.5) * 16, y, W2, hh); }
          c.fillStyle = 'rgba(255,40,110,' + (0.06 + Math.random() * 0.06) + ')'; c.fillRect(0, 0, W2, H2);
        }
        c.fillStyle = 'rgba(0,0,0,.3)'; for (var yy = 0; yy < H2; yy += 3) c.fillRect(0, yy, W2, 1);
      });
    }

    var z = 0, zDa = 0, zA = 0, zT0 = 0, zDur = 1, anim = false;
    var S = 1, cx = 0, cy = 0;
    function camera() {
      S = Math.pow(G.f, z);
      var u = G.f < 1 ? (1 - S) / (1 - G.f) : 0;
      cx = G.W0 / 2 + (G.cx1 - G.ox - G.W0 / 2) * u; cy = G.H0 / 2 + (G.cy1 - G.oy - G.H0 / 2) * u;
    }
    /* lo sguardo: guardaX/guardaY da -1 a 1; i piani lontani (k piccolo) scorrono meno */
    var guardaX = 0, guardaY = 0, voglioX = 0, voglioY = 0;
    function scorre(k) { var q = 0.25 + 0.75 * Math.min(1.2, k); return [-guardaX * G.ox * 0.92 * q * z, -guardaY * G.oy * 0.85 * q * z]; }
    function strato(k) {
      var Lk = Math.pow(S / G.f, k), sp = scorre(k);
      X.setTransform(Lk * DPR, 0, 0, Lk * DPR, (cx - G.cx1 * Lk + sp[0]) * DPR, (cy - G.cy1 * Lk + sp[1]) * DPR);
    }
    function applica() {
      camera();
      if (z <= 0.0005) {
        sez.style.transform = ''; sez.style.transformOrigin = ''; sez.style.clipPath = ''; sez.style.backgroundColor = ''; sez.style.willChange = '';
        cv.style.display = 'none'; hint.style.opacity = '0'; if (memoria) memoria.style.opacity = '';
        mon2.style.display = 'none'; if (spot) spot.pausa(true);
        L.classList.remove('lm-fuori');
      } else {
        var alto = sez.offsetHeight, extra = Math.max(0, alto - G.H0), sp = scorre(1);
        var gira = (guardaX * -9 * z).toFixed(2), alza = (guardaY * 6 * z).toFixed(2);   // girando la testa, lo schermo si mette un po' di sbieco
        sez.style.transformOrigin = '0 0';
        sez.style.transform = 'translate(' + (cx - S * G.W0 / 2 + sp[0]).toFixed(2) + 'px,' + (cy - S * G.H0 / 2 + sp[1]).toFixed(2) + 'px) scale(' + S.toFixed(5) + ') translate(' + (G.W0 / 2) + 'px,' + (G.H0 / 2) + 'px) perspective(' + Math.round(G.W0 * 2.2) + 'px) rotateY(' + gira + 'deg) rotateX(' + alza + 'deg) translate(' + (-G.W0 / 2) + 'px,' + (-G.H0 / 2) + 'px)';
        sez.style.clipPath = extra ? 'inset(0 0 ' + extra + 'px 0)' : '';
        sez.style.backgroundColor = '#060505'; sez.style.willChange = anim ? 'transform' : '';
        cv.style.display = 'block'; hint.style.opacity = z > 0.97 ? '1' : '0'; if (memoria) memoria.style.opacity = String(1 - z);
        // il secondo monitor segue il piano del banco
        var L1k = S / G.f, sp1 = scorre(1);
        mon2.style.display = 'block'; if (spot) spot.pausa(false);
        mon2.style.width = G.m2.w + 'px'; mon2.style.height = G.m2.h + 'px';
        mon2.style.transform = 'translate(' + (cx - G.cx1 * L1k + sp1[0] + G.m2.x * L1k).toFixed(2) + 'px,' + (cy - G.cy1 * L1k + sp1[1] + G.m2.y * L1k).toFixed(2) + 'px) scale(' + L1k.toFixed(5) + ')';
        mon2.style.opacity = String(lim((z - 0.15) / 0.35));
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
        // lo sguardo raggiunge piano dove vuoi guardare (dentro lo schermo torna dritto)
        var vx = z > 0.5 && !anim ? voglioX : 0, vy = z > 0.5 && !anim ? voglioY : 0;
        guardaX += (vx - guardaX) * 0.07; guardaY += (vy - guardaY) * 0.07;
        if (Math.abs(vx - guardaX) > 0.001 || Math.abs(vy - guardaY) > 0.001) applica();
        // fermo sull'inquadratura larga basta mezza velocita'
        if (anim || ora - ultimoDisegno > 31) { ultimoDisegno = ora; disegna((ora - tAvvio) / 1000, ora); }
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
    function disegna(t, ora) {
      if (ora - ultimaNeve > 85) { ultimaNeve = ora; neve(t); }
      if (t > prossimoRingh) { prossimoRingh = t + 15 + Math.random() * 15; rabbia = 1; if (suono && suonoSi) suono.ringhio(); }
      rabbia = Math.max(0, rabbia - 0.012);
      var W = G.W, H = G.H, i;
      X.setTransform(1, 0, 0, 1, 0, 0); X.fillStyle = '#040102'; X.fillRect(0, 0, cv.width, cv.height);
      strato(0.25); X.drawImage(strati.fondo, 0, 0, W, H);
      // la fornace respira
      X.globalCompositeOperation = 'lighter'; X.globalAlpha = 0.08 + 0.06 * Math.sin(t * 0.9) + rabbia * 0.12;
      var gf = X.createRadialGradient(G.gx, G.gy, 1, G.gx, G.gy, G.gr * 0.5); gf.addColorStop(0, '#ff4a86'); gf.addColorStop(1, 'rgba(255,40,100,0)'); X.fillStyle = gf; X.fillRect(0, 0, W, H);
      X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
      strato(0.42); X.drawImage(strati.cresta, 0, 0, W, H);
      for (i = 0; i < G.margherite.length; i++) margherita(X, G.margherite[i].x, G.yR + 1, G.margherite[i].h, t, G.margherite[i]);
      for (i = 0; i < G.pareti.length; i++) schermoDentro(X, G.pareti[i], schermi[3 + i].c);
      for (i = 0; i < G.lampade.length; i++) if (G.lampade[i].piano === 'lontano') lampada(X, G.lampade[i], t, -5);
      // la nebbia fra il fondo e la bestia: vela le cose lontane, non quelle vicine
      strato(0.5);
      nebbie.forEach(function (n) { var x = ((n.x + n.v * t) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2; var g = X.createRadialGradient(x, n.y, 1, x, n.y, n.r); g.addColorStop(0, 'rgba(150,22,65,.14)'); g.addColorStop(1, 'rgba(150,22,65,0)'); X.fillStyle = g; X.fillRect(x - n.r, n.y - n.r, n.r * 2, n.r * 2); });
      strato(0.6); X.drawImage(strati.medi, 0, 0, W, H);
      for (i = 0; i < G.omini.length; i++) if (G.omini[i].piano === 'medio') cammina(G.omini[i], t);
      for (i = 0; i < 3; i++) tv(X, G.teste[i], t, i, schermi[i].c, rabbia);
      // il latte che scende nei tubi, goccia a goccia
      X.fillStyle = 'rgba(255,250,240,.95)';
      G.flebo.forEach(function (f, j) { if (!f.tubo) return; for (var k = 0; k < 3; k++) { var q = bz(f.tubo, ((t * 0.22 + j * 0.31 + k / 3) % 1)); X.beginPath(); X.arc(q[0], q[1], Math.max(1.2, f.s * 0.04), 0, 7); X.fill(); } });
      for (i = 0; i < G.lampade.length; i++) if (G.lampade[i].piano === 'medio') lampada(X, G.lampade[i], t, -5);
      strato(0.8); X.drawImage(strati.pavimento, 0, 0, W, H);
      X.globalCompositeOperation = 'lighter'; X.globalAlpha = 0.3 + 0.25 * Math.sin(t * 1.3) + 0.15 * Math.sin(t * 3.7 + 1) + rabbia * 0.2; X.drawImage(strati.lava, 0, 0, W, H); X.globalAlpha = 1; X.globalCompositeOperation = 'source-over';
      for (i = 0; i < G.omini.length; i++) if (G.omini[i].piano === 'terra') cammina(G.omini[i], t);
      G.lumache.forEach(function (l, k) { var x = ((l.x / W + l.dir * l.v * t) % 1.2 + 1.2) % 1.2 * W - W * 0.1; lumaca(X, x, l.y, l.s, l.dir, t + k); });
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
      if (e.target === bt || mon2.contains(e.target)) return;
      if (trascinato) { trascinato = false; e.preventDefault(); e.stopPropagation(); return; }
      if (z > 0.3 || (anim && zA === 1 && z > 0.05)) { e.preventDefault(); e.stopPropagation(); rientra(); }
    }, true);
    ascolta(L, 'pointerdown', function (e) { if (e.target === bt || mon2.contains(e.target)) return; azione(); if (anim && zA === 1 && z < 0.3) rientra(); }, true);
    /* GUARDARSI INTORNO. Col mouse: dove lo porti, guardi. Col telefono: lo giri (il sensore);
       senza sensore, trascini col dito. Rientrando nello schermo lo sguardo torna dritto. */
    var giroOk = false, base0 = null, trascinato = false, trascina = null;
    ascolta(window, 'mousemove', function (e) {
      if (touch) return;
      voglioX = Math.max(-1, Math.min(1, (e.clientX / innerWidth - 0.5) * 2.3));
      voglioY = Math.max(-1, Math.min(1, (e.clientY / innerHeight - 0.5) * 2));
    }, { passive: true });
    ascolta(window, 'deviceorientation', function (e) {
      if (e.beta == null || e.gamma == null) return;
      var ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      var gx = e.gamma, gy = e.beta;
      if (ang === 90) { gx = e.beta; gy = -e.gamma; } else if (ang === -90 || ang === 270) { gx = -e.beta; gy = e.gamma; }
      if (!base0 || z < 0.05) base0 = { x: gx, y: gy };   // dentro lo schermo si ricalibra: fuori, quella e' la posizione dritta
      giroOk = true;
      voglioX = Math.max(-1, Math.min(1, (gx - base0.x) / 28));
      voglioY = Math.max(-1, Math.min(1, (gy - base0.y) / 22));
    }, { passive: true });
    // col dito (senza sensore): eventi touch, che arrivano anche quando il browser vorrebbe scorrere
    ascolta(L, 'touchstart', function (e) { if (e.touches.length !== 1 || mon2.contains(e.target)) { trascina = null; return; } var t0 = e.touches[0]; trascina = { x: t0.clientX, y: t0.clientY, vx: voglioX, vy: voglioY, mosso: false }; }, { passive: true });
    ascolta(L, 'touchmove', function (e) {
      if (!trascina || giroOk || z < 0.5 || e.touches.length !== 1) return;
      var t1 = e.touches[0], dx = t1.clientX - trascina.x, dy = t1.clientY - trascina.y;
      if (Math.hypot(dx, dy) > 10) trascina.mosso = true;
      if (trascina.mosso) { voglioX = Math.max(-1, Math.min(1, trascina.vx - dx / innerWidth * 2.4)); voglioY = Math.max(-1, Math.min(1, trascina.vy - dy / innerHeight * 2)); }
    }, { passive: true });
    ascolta(L, 'touchend', function () { if (trascina && trascina.mosso) { trascinato = true; setTimeout(function () { trascinato = false; }, 350); } trascina = null; }, { passive: true });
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
    var tPrimo = setTimeout(function () { if (!ultimaAzione && L.scrollTop < 4) vaiA(1, 5600); }, 1700);
    var tOzio = setInterval(function () {
      if (anim || z > 0 || document.hidden || L.scrollTop > 4) return;
      if (performance.now() - Math.max(ultimaAzione, ultimoMoto) > 40000) vaiA(1, 6500);
    }, 1000);
    applica();

    function chiudi() {
      clearTimeout(tPrimo); clearInterval(tOzio); clearInterval(tZoom); if (tR) cancelAnimationFrame(tR);
      su.forEach(function (a) { a[0].removeEventListener(a[1], a[2], a[3]); }); su = [];
      if (suono) { suono.ferma(); suono = null; }
      try { sp2.pause(); } catch (e) { } if (spot) spot.smonta();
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
