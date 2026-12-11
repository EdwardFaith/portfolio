/* ============================================================
   Radio KaOsS live — IL VOLTO. L'occhio e la bocca di liminal.exe
   (la pittura di codice di liminal/bocca.js) in sovrimpressione,
   a tempo di musica:
   · la bocca canta: si apre con la voce (le frequenze medie), si
     chiude nelle pause, il ghigno si allarga coi bassi;
   · l'occhio ascolta: la pupilla si allarga coi bassi, sbatte sui
     colpi forti, guarda di qua e di la' a scatti;
   · tutti e due stanno in dissolvenza con quello che c'e' sotto
     (mix-blend-mode: screen, il nero non copre niente): affiorano
     quando la musica sale e si sciolgono quando cala; quando c'e' la
     voce viene avanti la bocca, quando c'e' solo musica l'occhio.
   Usa l'analyser di app.js (si carica dopo di lui). Si spegne dal
   menu («VOLTO»), e la scelta resta.
   ============================================================ */
(function () {
  'use strict';
  var PT = window.LiminalBocca && window.LiminalBocca.pittura;
  if (!PT) return;

  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var debole = document.body.classList.contains('rk-low-end');
  var acceso = localStorage.getItem('rk-volto') !== 'no';

  var box = document.getElementById('vhs-container');
  var cv = document.createElement('canvas');
  cv.id = 'rk-volto';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:8;pointer-events:none;mix-blend-mode:screen;opacity:0;transition:opacity .6s linear';
  box.appendChild(cv);
  var c = cv.getContext('2d');

  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function liscio(a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }

  /* ---- la griglia ---- */
  var W, H, dpr, cs, gs, gh, cols, rows, N, atl, atlP, col, cctx, img, dat, sot, sctx, simg, sdat, gl, gctx, alone, actx, alfa, fin4, h1, h2, h3;
  var occ = { x: 0, y: 0, A: 0 }, boc = { x: 0, y: 0, A: 0 };
  var NG = PT.GLIFI.length;
  function misura() {
    W = box.clientWidth || innerWidth; H = box.clientHeight || innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, debole ? 1 : 1.5);
    cs = Math.max(7, Math.min(debole ? 16 : 13, Math.round(Math.min(W, H) / (debole ? 48 : 64))));
    gs = Math.max(10, Math.round(cs * dpr / 2) * 2); gh = gs / 2;
    cols = Math.ceil(W / cs) + 1; rows = Math.ceil(H / cs) + 1; N = cols * rows;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    atl = PT.atlante(gs); atlP = PT.atlante(gh);
    col = document.createElement('canvas'); col.width = cols * 2; col.height = rows * 2; cctx = col.getContext('2d');
    img = cctx.createImageData(cols * 2, rows * 2); dat = img.data;
    sot = document.createElement('canvas'); sot.width = cols * 2; sot.height = rows * 2; sctx = sot.getContext('2d');
    simg = sctx.createImageData(cols * 2, rows * 2); sdat = simg.data;
    gl = document.createElement('canvas'); gl.width = cols * gs; gl.height = rows * gs; gctx = gl.getContext('2d');
    alone = document.createElement('canvas'); alone.width = Math.ceil(gl.width / 6); alone.height = Math.ceil(gl.height / 6); actx = alone.getContext('2d');
    alfa = new Float32Array(N * 4); fin4 = new Uint8Array(N);
    h1 = new Uint8Array(N * 4); h2 = new Float32Array(N); h3 = new Float32Array(N);
    for (var i = 0; i < N; i++) { h2[i] = 0.3 + Math.random() * 2.2; h3[i] = Math.random(); }
    for (var k = 0; k < N * 4; k++) h1[k] = (Math.random() * NG) | 0;
    // in verticale (telefono) l'occhio sopra e la bocca sotto, piu' grandi; in orizzontale un po' piu' vicini
    var vert = H > W;
    occ.A = vert ? Math.min(W * 0.42, H * 0.17) : Math.min(W * 0.2, H * 0.25);
    boc.A = vert ? Math.min(W * 0.4, H * 0.16) : Math.min(W * 0.22, H * 0.21);
    occ.x = W / 2; occ.y = H * (vert ? 0.3 : 0.28);
    boc.x = W / 2; boc.y = H * (vert ? 0.68 : 0.69);
  }
  misura();
  var tRid = 0;
  addEventListener('resize', function () { clearTimeout(tRid); tRid = setTimeout(misura, 150); });

  /* ---- l'ascolto ---- */
  var M = { bassi: 0, voce: 0, sillaba: 0, alti: 0, vf: 0, vs: 0.1, bf: 0, bs: 0.1, prima: 0, colpo: 0, prec: null };
  var S = { o: 0.15, k: 1.1, g: 0, e: 1, pr: 1, ey: 0 };
  var sguardo = { x: 0, y: 0, tx: 0, ty: 0, prossimo: 0 };
  var battito = { fino: 0, prossimo: 2 };
  var presenza = { occhio: 0.5, bocca: 0.5, tutto: 0 };
  function ascolta(t, dt) {
    var an = typeof analyser !== 'undefined' ? analyser : null;
    var da = typeof dataArray !== 'undefined' ? dataArray : null;
    var b = 0, v = 0, a = 0, flusso = 0;
    if (an && da) {
      an.getByteFrequencyData(da);
      if (!M.prec || M.prec.length !== da.length) M.prec = new Uint8Array(da.length);
      for (var i = 1; i < 5; i++) b += da[i]; b /= 4 * 255;
      // la voce (300 Hz - 3,5 kHz): il livello, e quanto e' appena salita (le sillabe, gli attacchi)
      for (var j = 4; j < 40; j++) { v += da[j]; var d = da[j] - M.prec[j]; if (d > 0) flusso += d; }
      v /= 36 * 255; flusso /= 36 * 255;
      for (var k = 60; k < 120; k++) a += da[k]; a /= 60 * 255;
      M.prec.set(da);
    }
    // non conta quanto e' forte il pezzo, ma come si muove: la busta veloce contro la media lenta
    var kL = 1 - Math.pow(0.97, dt);
    M.vf += (v - M.vf) * (v > M.vf ? 0.6 : 0.3);
    M.vs += (v - M.vs) * kL;
    M.bf += (b - M.bf) * (b > M.bf ? 0.7 : 0.25);
    M.bs += (b - M.bs) * kL;
    var sopra = cl((M.vf - M.vs * 0.88) / Math.max(0.035, M.vs * 0.45));
    var sill = cl(sopra * 0.75 + cl(flusso * 14) * 0.55);
    M.sillaba += (sill - M.sillaba) * (sill > M.sillaba ? 0.65 : 0.22);
    M.voce += (cl(M.vs / 0.22) - M.voce) * 0.05;          // c'e' voce (o comunque medie piene)?
    var spinta = cl((M.bf - M.bs * 0.92) / (M.bs * 0.35 + 0.03));
    M.colpo = spinta > 0.8 && spinta - M.prima > 0.25 ? 1 : M.colpo * 0.85;
    M.prima = spinta;
    M.bassi += (spinta - M.bassi) * (spinta > M.bassi ? 0.7 : 0.15);
    M.alti += (a - M.alti) * 0.2;
    return { b: b, v: v };
  }

  /* ---- muovere la faccia ---- */
  function anima(t, dt, grezzo) {
    var suona = typeof guiElements !== 'undefined' && guiElements.audioElement && !guiElements.audioElement.paused;
    // la bocca: canta con la voce; a scatti, come se le sillabe la aprissero
    var apri = suona ? M.sillaba : 0;
    var tO = 0.06 + 0.94 * apri * apri * (3 - 2 * apri);
    S.o += (tO - S.o) * (tO > S.o ? 0.6 : 0.3);
    S.k = 1.0 + 0.45 * M.bassi + 0.1 * Math.sin(t * 0.37);
    // l'occhio: la pupilla coi bassi, il battito ogni tanto e sui colpi
    var tPr = 0.8 + 0.45 * M.bassi + (M.colpo > 0.9 ? 0.15 : 0);
    S.pr += (tPr - S.pr) * 0.3;
    if (t > battito.prossimo || (M.colpo > 0.95 && Math.random() < 0.25 && t > battito.fino + 0.6)) {
      battito.fino = t + 0.16; battito.prossimo = t + 2.5 + Math.random() * 5;
    }
    var chiuso = t < battito.fino ? Math.abs((battito.fino - t) / 0.16 - 0.5) * 2 : 1;
    S.e = (0.85 + 0.2 * M.alti) * chiuso;
    // lo sguardo: si sposta a scatti (saccadi), piu' spesso quando la musica pesta
    if (t > sguardo.prossimo || (M.colpo > 0.95 && Math.random() < 0.3)) {
      sguardo.tx = (Math.random() - 0.5) * 0.34; sguardo.ty = (Math.random() - 0.5) * 0.14;
      sguardo.prossimo = t + 0.7 + Math.random() * (2.6 - 1.6 * M.bassi);
    }
    sguardo.x += (sguardo.tx - sguardo.x) * 0.35; sguardo.y += (sguardo.ty - sguardo.y) * 0.35;
    // la dissolvenza: quando c'e' la voce viene avanti la bocca, quando c'e' solo musica l'occhio
    var energia = cl(grezzo.b * 1.4 + grezzo.v * 1.6);
    var pB = suona ? 0.4 + 0.35 * M.voce + 0.25 * M.sillaba : 0.2, pO = suona ? 0.55 + 0.45 * cl(M.bassi * 0.8 + 0.5 - M.sillaba * 0.4) : 0.3;
    presenza.bocca += (pB - presenza.bocca) * 0.05;
    presenza.occhio += (pO - presenza.occhio) * 0.05;
    // tutto il volto respira lento (onde di ~20 s) e sale con la musica: affiora e si scioglie
    var onda = 0.5 + 0.5 * Math.sin(t * 0.31) * Math.sin(t * 0.13 + 1);
    var fondo = typeof currentIsFixedBackground !== 'undefined' && currentIsFixedBackground ? 0.85 : 1;
    var tT = suona ? (0.28 + 0.42 * onda + 0.45 * energia) * fondo : 0.18;
    presenza.tutto += (Math.min(0.95, tT) - presenza.tutto) * 0.04;
  }

  /* ---- la pittura nella griglia ---- */
  var bande = [];
  // sotto i simboli, il lucido: lo stesso colore sfocato (labbra bagnate, l'iride), mai sulla pelle
  function scrivi(j, R, G, B, sotto) {
    dat[j] = R > 1 ? 255 : R * 255; dat[j + 1] = G > 1 ? 255 : G * 255; dat[j + 2] = B > 1 ? 255 : B * 255; dat[j + 3] = 255;
    sdat[j] = dat[j]; sdat[j + 1] = dat[j + 1]; sdat[j + 2] = dat[j + 2]; sdat[j + 3] = sotto;
  }
  // un punto dello schermo -> [r,g,b,forza] dell'occhio o della bocca (quello che si vede di piu')
  function campiona(sx, sy, hh, out) {
    var f = 0;
    var xo = (sx - occ.x) / occ.A, yo = (sy - occ.y) / occ.A;
    if (xo > -1.4 && xo < 1.4 && yo > -0.9 && yo < 0.9) {
      var p = PT.occhio(xo, yo, S.e, S.pr, hh, sguardo.x, sguardo.y);
      if (p.P[3] > 0.02) { var k = presenza.occhio * 1.2; out[0] = p.P[0] * 1.15; out[1] = p.P[1] * 1.15; out[2] = p.P[2] * 1.15; out[3] = p.P[3] * k; out[4] = 1; out[5] = 0; return; }
    }
    var xb = (sx - boc.x) / boc.A, yb = (sy - boc.y) / boc.A;
    if (xb > -1.8 && xb < 1.8 && yb > -1.0 && yb < 1.75) {
      var q = PT.bocca(xb, yb, S, hh);
      // la pelle intorno (le colonne rosse e verdi) resta un velo: la bocca e' le labbra e i denti
      var kb = presenza.bocca * (q.pelle ? 0.22 * cl(1.4 - Math.abs(yb + 0.1)) : 1.15);
      out[0] = q.P[0]; out[1] = q.P[1]; out[2] = q.P[2]; out[3] = q.P[3] * kb; out[4] = q.fine ? 1 : 0; out[5] = q.pelle ? 1 : 0; return;
    }
    out[3] = f; out[4] = 0;
  }

  var OUT = new Float32Array(6);
  var vivo = true, t0 = performance.now(), ultimo = 0, tPrima = 0;
  function disegna(now) {
    requestAnimationFrame(disegna);
    var visibile = acceso && box.style.display !== 'none' && !document.hidden;
    if (!visibile) { if (cv.style.opacity !== '0') cv.style.opacity = '0'; return; }
    if (now - ultimo < (debole || calmo ? 50 : 33)) return;
    ultimo = now;
    var tMis = performance.now();
    var t = (now - t0) / 1000, dt = Math.min(3, (now - (tPrima || now)) / 16.7 || 1); tPrima = now;
    var grezzo = ascolta(t, dt);
    anima(t, dt, grezzo);
    cv.style.opacity = presenza.tutto.toFixed(3);

    // le bande del glitch, piu' fitte sui colpi
    if (!calmo && Math.random() < 0.04 + 0.25 * M.colpo) {
      var y0 = (Math.random() * rows) | 0;
      bande.push({ y0: y0, y1: y0 + 1 + ((Math.random() * (2 + 6 * M.colpo)) | 0), dx: ((Math.random() - 0.5) * (6 + 20 * M.colpo)) | 0, fino: t + 0.05 + Math.random() * 0.12, c: Math.random() < 0.5 });
    }
    for (var b = bande.length - 1; b >= 0; b--) if (bande[b].fino < t) bande.splice(b, 1);

    // 1 · solo le caselle dentro i riquadri dell'occhio e della bocca
    var W2 = cols * 2, q4 = cs / 4;
    var r0 = Math.max(0, Math.floor((occ.y - occ.A * 0.95) / cs)), r1 = Math.min(rows, Math.ceil((boc.y + boc.A * 1.8) / cs));
    var c0 = Math.max(0, Math.floor((Math.min(occ.x - occ.A * 1.45, boc.x - boc.A * 1.85)) / cs)), c1 = Math.min(cols, Math.ceil((Math.max(occ.x + occ.A * 1.45, boc.x + boc.A * 1.85)) / cs));
    alfa.fill(0); fin4.fill(0); sdat.fill(0);
    for (var r = r0; r < r1; r++) {
      var cb = -1;
      for (var bi = 0; bi < bande.length; bi++) { var B = bande[bi]; if (r >= B.y0 && r < B.y1) cb = B.c ? 1 : 0; }
      var sy = r * cs + cs / 2;
      for (var q = c0; q < c1; q++) {
        var i = r * cols + q, sx = q * cs + cs / 2, hh = h3[i];
        var j0 = ((r * 2) * W2 + q * 2) * 4;
        campiona(sx, sy, hh, OUT);
        if (OUT[3] <= 0.02) continue;
        if (OUT[4] && !debole) {
          fin4[i] = 1;
          for (var sub = 0; sub < 4; sub++) {
            campiona(sx + ((sub & 1) ? q4 : -q4), sy + ((sub & 2) ? q4 : -q4), (hh + sub * 0.37) % 1, OUT);
            var R = OUT[0], G = OUT[1], Bb = OUT[2];
            if (cb >= 0) { if (cb) { R *= 0.3; G = G * 0.6 + 0.3; Bb = 0.95; } else { R = 1; G *= 0.4; Bb *= 0.3; } }
            scrivi(j0 + ((sub & 2) ? W2 * 4 : 0) + ((sub & 1) ? 4 : 0), R, G, Bb, OUT[5] ? 0 : 110 * cl(OUT[3]));
            alfa[i * 4 + sub] = OUT[3];
          }
          continue;
        }
        var Rr = OUT[0], Gg = OUT[1], Bc = OUT[2];
        if (cb >= 0) { if (cb) { Rr *= 0.3; Gg = Gg * 0.6 + 0.3; Bc = 0.95; } else { Rr = 1; Gg *= 0.4; Bc *= 0.3; } }
        var so = OUT[5] ? 0 : 80 * cl(OUT[3]);
        scrivi(j0, Rr, Gg, Bc, so); scrivi(j0 + 4, Rr, Gg, Bc, so); scrivi(j0 + W2 * 4, Rr, Gg, Bc, so); scrivi(j0 + W2 * 4 + 4, Rr, Gg, Bc, so);
        alfa[i * 4] = OUT[3];
      }
    }
    cctx.putImageData(img, 0, 0); sctx.putImageData(simg, 0, 0);

    // 2 · i simboli, bianchi, poi colorati col colore della loro casella
    gctx.globalCompositeOperation = 'source-over'; gctx.globalAlpha = 1;
    gctx.clearRect(0, 0, gl.width, gl.height);
    var vel = 1 + 2.5 * M.alti;   // i simboli cambiano piu' in fretta quando la musica e' piena
    for (var r2 = r0; r2 < r1; r2++) {
      var dxr = 0;
      for (var bj = 0; bj < bande.length; bj++) { var B2 = bande[bj]; if (r2 >= B2.y0 && r2 < B2.y1) dxr = B2.dx; }
      for (var q2 = c0; q2 < c1; q2++) {
        var ii = r2 * cols + q2, px0 = (q2 + dxr) * gs, py0 = r2 * gs, cam = (t * vel * h2[ii] + h3[ii] * 7) | 0;
        if (fin4[ii]) {
          for (var s2 = 0; s2 < 4; s2++) {
            var a4 = alfa[ii * 4 + s2]; if (a4 <= 0.03) continue;
            gctx.globalAlpha = a4 > 1 ? 1 : a4;
            gctx.drawImage(atlP, ((h1[ii * 4 + s2] + cam) % NG) * gh, 0, gh, gh, px0 + ((s2 & 1) ? gh : 0), py0 + ((s2 & 2) ? gh : 0), gh, gh);
          }
          continue;
        }
        var a = alfa[ii * 4]; if (a <= 0.03) continue;
        a *= 1.1; gctx.globalAlpha = a > 1 ? 1 : a;
        gctx.drawImage(atl, ((h1[ii * 4] + cam) % NG) * gs, 0, gs, gs, px0, py0, gs, gs);
      }
    }
    gctx.globalAlpha = 1; gctx.globalCompositeOperation = 'source-in'; gctx.imageSmoothingEnabled = false;
    gctx.drawImage(col, 0, 0, gl.width, gl.height);
    gctx.globalCompositeOperation = 'source-over';

    // 3 · i simboli, e un alone che li fa brillare (piu' forte sui colpi)
    c.clearRect(0, 0, cv.width, cv.height);
    var sc = cv.width / W, ww = cols * cs * sc, hh2 = rows * cs * sc;
    c.imageSmoothingEnabled = true;
    c.drawImage(sot, 0, 0, ww, hh2);
    c.drawImage(gl, 0, 0, ww, hh2);
    if (!debole) {
      actx.clearRect(0, 0, alone.width, alone.height);
      actx.drawImage(gl, 0, 0, alone.width, alone.height);
      c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35 + 0.4 * M.bassi;
      c.drawImage(alone, 0, 0, ww, hh2);
      c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
    }
    SPESA.ms = SPESA.ms * 0.9 + (performance.now() - tMis) * 0.1;
  }
  var SPESA = { ms: 0 };
  requestAnimationFrame(disegna);
  window.__volto = { S: S, M: M, presenza: presenza, spesa: SPESA };   // per le prove

  /* ---- nel menu: VOLTO si / no ---- */
  function voceMenu() {
    var menu = document.getElementById('rk-menu');
    if (!menu) return setTimeout(voceMenu, 600);
    if (document.getElementById('rk-volto-btn')) return;
    var b = document.createElement('button');
    b.id = 'rk-volto-btn'; b.className = 'rk-item';
    b.style.cssText = 'text-align:center;font-family:Syncopate,sans-serif;font-size:10px;letter-spacing:3px;padding:12px;border-bottom:1px solid #222';
    function scrivi() { b.textContent = acceso ? 'VOLTO: SI' : 'VOLTO: NO'; }
    scrivi();
    b.addEventListener('click', function (e) {
      e.stopPropagation(); acceso = !acceso; scrivi();
      try { localStorage.setItem('rk-volto', acceso ? 'si' : 'no'); } catch (er) { }
    });
    var back = document.getElementById('rk-back-home');
    if (back && back.nextSibling) menu.insertBefore(b, back.nextSibling); else menu.appendChild(b);
  }
  voceMenu();
})();
