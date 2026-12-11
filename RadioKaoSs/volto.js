/* ============================================================
   Radio KaOsS live — LA BOCCA. La bocca di codice di liminal.exe
   (la pittura di liminal/bocca.js), grande, in sovrimpressione,
   a tempo di musica. Un giro che si ripete:
   1 · CANTA. La bocca grande al centro: le labbra si aprono sulle
       sillabe e sugli attacchi della voce, il ghigno si allarga coi
       bassi. Dura un po' (15-25 s, o meno se la musica esplode).
   2 · SI SPALANCA. Il sorriso si allarga, la bocca si apre tutta e
       dalla gola sale l'occhio, che si apre.
   3 · L'OCCHIO. La camera entra e inquadra l'occhio: la pupilla si
       allarga coi bassi, sbatte sui colpi, guarda a scatti; sui colpi
       forti l'inquadratura da' un piccolo strappo.
   4 · TORNA. La camera esce, l'occhio si chiude e riscende in gola,
       la bocca si richiude: di nuovo la bocca che canta.
   Sta in dissolvenza con quello che c'e' sotto (mix-blend-mode:
   screen, il nero non copre niente): affiora quando la musica sale
   e si scioglie quando cala. Usa l'analyser di app.js (si carica
   dopo di lui). Si spegne dal menu («VOLTO»), e la scelta resta.
   ============================================================ */
(function () {
  'use strict';
  var PT = window.LiminalBocca && window.LiminalBocca.pittura;
  if (!PT) return;

  var calmo = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  var debole = document.body.classList.contains('rk-low-end');
  var acceso = true;
  try { acceso = localStorage.getItem('rk-volto') !== 'no'; } catch (e) { }

  var box = document.getElementById('vhs-container');
  var cv = document.createElement('canvas');
  cv.id = 'rk-volto';
  cv.setAttribute('aria-hidden', 'true');
  cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;z-index:8;pointer-events:none;mix-blend-mode:screen;opacity:0;transition:opacity .6s linear';
  box.appendChild(cv);
  var c = cv.getContext('2d');

  function cl(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function liscio(a, b, x) { x = cl((x - a) / (b - a)); return x * x * (3 - 2 * x); }
  function lerp(a, b, k) { return a + (b - a) * k; }

  /* ---- la griglia ---- */
  var W, H, dpr, cs, gs, gh, cols, rows, N, atl, atlP, col, cctx, img, dat, sot, sctx, simg, sdat, gl, gctx, alone, actx, alfa, fin4, h1, h2, h3;
  var cx, cy, A;
  var NG = PT.GLIFI.length;
  function misura() {
    W = box.clientWidth || innerWidth; H = box.clientHeight || innerHeight;
    dpr = Math.min(window.devicePixelRatio || 1, debole ? 1 : 1.5);
    cs = Math.max(8, Math.min(debole ? 16 : 14, Math.round(Math.min(W, H) / (debole ? 46 : 60))));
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
    // la bocca grande, al centro (come il login di liminal.exe, ma piu' grande)
    A = H > W ? Math.min(W * 0.47, H * 0.3) : Math.min(W * 0.4, H * 0.44);
    cx = W / 2; cy = H * 0.5;
  }
  misura();
  var tRid = 0;
  addEventListener('resize', function () { clearTimeout(tRid); tRid = setTimeout(misura, 150); });

  /* ---- l'ascolto ---- */
  var M = { bassi: 0, voce: 0, sillaba: 0, alti: 0, vf: 0, vs: 0.1, bf: 0, bs: 0.1, prima: 0, colpo: 0, prec: null, piena: 0 };
  function ascolta(dt) {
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
    M.voce += (cl(M.vs / 0.22) - M.voce) * 0.05;
    var spinta = cl((M.bf - M.bs * 0.92) / (M.bs * 0.35 + 0.03));
    M.colpo = spinta > 0.8 && spinta - M.prima > 0.25 ? 1 : M.colpo * 0.85;
    M.prima = spinta;
    M.bassi += (spinta - M.bassi) * (spinta > M.bassi ? 0.7 : 0.15);
    M.alti += (a - M.alti) * 0.2;
    M.piena += (cl((b + v) * 1.5) - M.piena) * 0.01;   // quanto e' piena la musica, lento: decide quando la bocca si spalanca
    return cl(b * 1.4 + v * 1.6);
  }

  /* ---- il giro: canta -> si spalanca -> l'occhio -> torna ---- */
  // S come in liminal/bocca.js: o apertura, k sorriso, g l'occhio in gola, e quanto e' aperto, pr la pupilla, ey dove sta
  var S = { o: 0.15, k: 1.2, g: 0, e: 0, pr: 1, ey: 0 };
  var cam = { Z: 1, zx: 0, zy: 0, strappo: 0 };
  var sguardo = { x: 0, y: 0, tx: 0, ty: 0, prossimo: 0 };
  var battito = { fino: 0, prossimo: 0 };
  var fase = { nome: 'canta', t0: 0, dura: 10 + Math.random() * 6 };
  var T = { apre: 2.2, entra: 1.5, esce: 1.4, chiude: 1.6 };
  function vai(nome, t, dura) { fase.nome = nome; fase.t0 = t; fase.dura = dura; }
  var presenza = 0;

  function eyCentro(o) { return 0.02 + (-(0.13 + 0.44 * o) + (0.12 + 0.52 * o)) / 2 + 0.05 * o; }   // il centro della gola, dove sale l'occhio

  function anima(t, dt, energia) {
    var suona = typeof guiElements !== 'undefined' && guiElements.audioElement && !guiElements.audioElement.paused;
    var ft = t - fase.t0;
    // la bocca che canta (quando non e' spalancata)
    var canto = suona ? M.sillaba : 0;
    var oCanto = 0.1 + 0.62 * canto * canto * (3 - 2 * canto);
    var kCanto = 1.15 + 0.35 * M.bassi + 0.08 * Math.sin(t * 0.37);
    // l'occhio, quando c'e': pupilla coi bassi, battito, sguardo a scatti
    var tPr = 0.85 + 0.5 * M.bassi + (M.colpo > 0.9 ? 0.15 : 0);
    S.pr += (tPr - S.pr) * 0.3;
    if (t > battito.prossimo || (M.colpo > 0.95 && Math.random() < 0.2 && t > battito.fino + 0.8)) {
      battito.fino = t + 0.18; battito.prossimo = t + 2.2 + Math.random() * 4.5;
    }
    var chiuso = t < battito.fino ? Math.abs((battito.fino - t) / 0.18 - 0.5) * 2 : 1;
    if (t > sguardo.prossimo || (M.colpo > 0.95 && Math.random() < 0.3)) {
      sguardo.tx = (Math.random() - 0.5) * 0.3; sguardo.ty = (Math.random() - 0.5) * 0.12;
      sguardo.prossimo = t + 0.6 + Math.random() * (2.4 - 1.4 * M.bassi);
    }
    sguardo.x += (sguardo.tx - sguardo.x) * 0.35; sguardo.y += (sguardo.ty - sguardo.y) * 0.35;

    // l'inquadratura dell'occhio: grande, che riempie lo schermo senza uscirne
    var Ew = 0.62, eyS = eyCentro(1);
    var zOcchio = Math.min(0.48 * W / (Ew * A), 0.42 * H / (0.56 * Ew * A));
    var exS = cx + 0.04 * Ew * A, eyPx = cy + eyS * A;

    if (fase.nome === 'canta') {
      S.o += (oCanto - S.o) * (oCanto > S.o ? 0.6 : 0.3); S.k += (kCanto - S.k) * 0.2;
      S.g += (0 - S.g) * 0.2; S.e = 0; cam.Z += (1 - cam.Z) * 0.2;
      // si spalanca dopo un po'; prima, se la musica esplode
      if (suona && (ft > fase.dura || (ft > 9 && M.colpo > 0.95 && M.piena > 0.35))) vai('apre', t, T.apre);
    } else if (fase.nome === 'apre') {
      var k = ft / T.apre;
      S.k = lerp(S.k, 1.4, 0.15);
      S.o = lerp(S.o, 1, liscio(0, 0.45, k) * 0.35 + 0.02) + (k < 0.5 && Math.random() < 0.25 ? (Math.random() - 0.5) * 0.06 : 0);
      if (S.o > 1) S.o = 1;
      S.g = liscio(0.35, 0.8, k);
      S.e = liscio(0.65, 1, k) * chiuso;
      if (ft >= T.apre) vai('entra', t, T.entra);
    } else if (fase.nome === 'entra') {
      S.o += (1 - S.o) * 0.3; S.g = 1; S.e = chiuso;
      var z = liscio(0, 1, ft / T.entra);
      cam.Z = Math.exp(Math.log(zOcchio) * z);
      if (ft >= T.entra) vai('occhio', t, 8 + Math.random() * 6);
    } else if (fase.nome === 'occhio') {
      S.o = 1; S.g = 1; S.e = (0.92 + 0.12 * M.alti) * chiuso;
      // sui colpi l'inquadratura da' uno strappo in avanti, poi torna
      cam.strappo += ((M.colpo > 0.9 ? 0.07 : 0) - cam.strappo) * (M.colpo > 0.9 ? 0.6 : 0.12);
      cam.Z = zOcchio * (1 + cam.strappo + 0.02 * Math.sin(t * 0.7));
      if (ft >= fase.dura || !suona) vai('esce', t, T.esce);
    } else if (fase.nome === 'esce') {
      S.e = chiuso;
      var z2 = 1 - liscio(0, 1, ft / T.esce);
      cam.Z = Math.exp(Math.log(zOcchio) * z2);
      if (ft >= T.esce) vai('chiude', t, T.chiude);
    } else if (fase.nome === 'chiude') {
      var k2 = ft / T.chiude;
      S.e = 1 - liscio(0, 0.4, k2);
      S.g = 1 - liscio(0.25, 0.75, k2);
      S.o = lerp(1, oCanto, liscio(0.45, 1, k2)); S.k = lerp(1.4, kCanto, liscio(0.45, 1, k2));
      cam.Z = 1;
      if (ft >= T.chiude) vai('canta', t, 14 + Math.random() * 11);
    }
    S.ey = eyCentro(Math.min(1, S.o));
    cam.zx = exS; cam.zy = cy + S.ey * A;
    if (cam.Z < 1) cam.Z = 1;

    // la dissolvenza: respira lento (onde di ~20 s) e sale con la musica; quando inquadra l'occhio viene piu' avanti
    var onda = 0.5 + 0.5 * Math.sin(t * 0.31) * Math.sin(t * 0.13 + 1);
    var dentro = cl((cam.Z - 1) / 2);
    var tP = suona ? 0.32 + 0.3 * onda + 0.35 * energia + 0.2 * dentro : 0.16;
    presenza += (Math.min(0.95, tP) - presenza) * 0.04;
  }

  /* ---- la pittura nella griglia ---- */
  var bande = [];
  // sotto i simboli, il lucido: lo stesso colore sfocato (labbra bagnate, l'iride), mai sulla pelle
  function scrivi(j, R, G, B, sotto) {
    dat[j] = R > 1 ? 255 : R * 255; dat[j + 1] = G > 1 ? 255 : G * 255; dat[j + 2] = B > 1 ? 255 : B * 255; dat[j + 3] = 255;
    sdat[j] = dat[j]; sdat[j + 1] = dat[j + 1]; sdat[j + 2] = dat[j + 2]; sdat[j + 3] = sotto;
  }
  var OUT = new Float32Array(6);
  // un punto dello schermo -> [r,g,b,forza, fine, pelle], con lo zoom della camera
  function campiona(sx, sy, hh) {
    var Z = cam.Z;
    var xx = (cam.zx + (sx - cam.zx) / Z - cx) / A, yy = (cam.zy + (sy - cam.zy) / Z - cy) / A;
    var q = PT.bocca(xx, yy, S, hh, sguardo.x, sguardo.y);
    var k = q.pelle ? 0.3 : 1.12;
    OUT[0] = q.P[0]; OUT[1] = q.P[1]; OUT[2] = q.P[2]; OUT[3] = q.P[3] * k; OUT[4] = q.fine ? 1 : 0; OUT[5] = q.pelle ? 1 : 0;
  }

  var t0 = performance.now(), ultimo = 0, tPrima = 0, SPESA = { ms: 0 };
  function disegna(now) {
    requestAnimationFrame(disegna);
    var visibile = acceso && box.style.display !== 'none' && !document.hidden;
    if (!visibile) { if (cv.style.opacity !== '0') cv.style.opacity = '0'; return; }
    if (now - ultimo < (debole || calmo ? 50 : 33)) return;
    ultimo = now;
    var tMis = performance.now();
    var t = (now - t0) / 1000, dt = Math.min(3, (now - (tPrima || now)) / 16.7 || 1); tPrima = now;
    anima(t, dt, ascolta(dt));
    cv.style.opacity = presenza.toFixed(3);

    // le bande del glitch, piu' fitte sui colpi e mentre la camera si muove
    var muove = fase.nome === 'entra' || fase.nome === 'esce' || fase.nome === 'apre';
    if (!calmo && Math.random() < 0.04 + 0.25 * M.colpo + (muove ? 0.12 : 0)) {
      var y0 = (Math.random() * rows) | 0;
      bande.push({ y0: y0, y1: y0 + 1 + ((Math.random() * (2 + 6 * M.colpo)) | 0), dx: ((Math.random() - 0.5) * (6 + 20 * M.colpo)) | 0, fino: t + 0.05 + Math.random() * 0.12, c: Math.random() < 0.5 });
    }
    for (var b = bande.length - 1; b >= 0; b--) if (bande[b].fino < t) bande.splice(b, 1);

    // 1 · ogni casella chiede il colore; se e' un dettaglio (labbra, denti, occhio), lo chiede quattro volte
    var W2 = cols * 2, q4 = cs / 4;
    sdat.fill(0);
    for (var r = 0; r < rows; r++) {
      var cb = -1;
      for (var bi = 0; bi < bande.length; bi++) { var B = bande[bi]; if (r >= B.y0 && r < B.y1) cb = B.c ? 1 : 0; }
      var sy = r * cs + cs / 2;
      for (var q = 0; q < cols; q++) {
        var i = r * cols + q, sx = q * cs + cs / 2, hh = h3[i];
        var j0 = ((r * 2) * W2 + q * 2) * 4;
        campiona(sx, sy, hh);
        fin4[i] = 0; alfa[i * 4] = 0;
        if (OUT[3] <= 0.02) continue;
        if (OUT[4] && !debole) {
          fin4[i] = 1;
          for (var sub = 0; sub < 4; sub++) {
            campiona(sx + ((sub & 1) ? q4 : -q4), sy + ((sub & 2) ? q4 : -q4), (hh + sub * 0.37) % 1);
            var R = OUT[0], G = OUT[1], Bb = OUT[2];
            if (cb >= 0) { if (cb) { R *= 0.3; G = G * 0.6 + 0.3; Bb = 0.95; } else { R = 1; G *= 0.4; Bb *= 0.3; } }
            scrivi(j0 + ((sub & 2) ? W2 * 4 : 0) + ((sub & 1) ? 4 : 0), R, G, Bb, OUT[5] ? 0 : 100 * cl(OUT[3]));
            alfa[i * 4 + sub] = OUT[3];
          }
          continue;
        }
        var Rr = OUT[0], Gg = OUT[1], Bc = OUT[2];
        if (cb >= 0) { if (cb) { Rr *= 0.3; Gg = Gg * 0.6 + 0.3; Bc = 0.95; } else { Rr = 1; Gg *= 0.4; Bc *= 0.3; } }
        var so = OUT[5] ? 0 : 70 * cl(OUT[3]);
        scrivi(j0, Rr, Gg, Bc, so); scrivi(j0 + 4, Rr, Gg, Bc, so); scrivi(j0 + W2 * 4, Rr, Gg, Bc, so); scrivi(j0 + W2 * 4 + 4, Rr, Gg, Bc, so);
        alfa[i * 4] = OUT[3];
      }
    }
    cctx.putImageData(img, 0, 0); sctx.putImageData(simg, 0, 0);

    // 2 · i simboli, bianchi, poi colorati col colore della loro casella
    gctx.globalCompositeOperation = 'source-over'; gctx.globalAlpha = 1;
    gctx.clearRect(0, 0, gl.width, gl.height);
    var vel = 1 + 2.5 * M.alti;   // i simboli cambiano piu' in fretta quando la musica e' piena
    for (var r2 = 0; r2 < rows; r2++) {
      var dxr = 0;
      for (var bj = 0; bj < bande.length; bj++) { var B2 = bande[bj]; if (r2 >= B2.y0 && r2 < B2.y1) dxr = B2.dx; }
      for (var q2 = 0; q2 < cols; q2++) {
        var ii = r2 * cols + q2, px0 = (q2 + dxr) * gs, py0 = r2 * gs, cg = (t * vel * h2[ii] + h3[ii] * 7) | 0;
        if (fin4[ii]) {
          for (var s2 = 0; s2 < 4; s2++) {
            var a4 = alfa[ii * 4 + s2]; if (a4 <= 0.03) continue;
            gctx.globalAlpha = a4 > 1 ? 1 : a4;
            gctx.drawImage(atlP, ((h1[ii * 4 + s2] + cg) % NG) * gh, 0, gh, gh, px0 + ((s2 & 1) ? gh : 0), py0 + ((s2 & 2) ? gh : 0), gh, gh);
          }
          continue;
        }
        var a = alfa[ii * 4]; if (a <= 0.03) continue;
        a *= 1.1; gctx.globalAlpha = a > 1 ? 1 : a;
        gctx.drawImage(atl, ((h1[ii * 4] + cg) % NG) * gs, 0, gs, gs, px0, py0, gs, gs);
      }
    }
    gctx.globalAlpha = 1; gctx.globalCompositeOperation = 'source-in'; gctx.imageSmoothingEnabled = false;
    gctx.drawImage(col, 0, 0, gl.width, gl.height);
    gctx.globalCompositeOperation = 'source-over';

    // 3 · il lucido, i simboli, e un alone che li fa brillare (piu' forte sui colpi)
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
  requestAnimationFrame(disegna);
  // per le prove: lo stato, e salta(fase) per vedere subito il pezzo dell'occhio
  window.__volto = { S: S, M: M, cam: cam, fase: fase, spesa: SPESA, salta: function (n) { vai(n || 'apre', (performance.now() - t0) / 1000, T[n] || 12); } };

  /* ---- nel menu: VOLTO si / no ---- */
  function voceMenu() {
    var menu = document.getElementById('rk-menu');
    if (!menu) return setTimeout(voceMenu, 600);
    if (document.getElementById('rk-volto-btn')) return;
    var b = document.createElement('button');
    b.id = 'rk-volto-btn'; b.className = 'rk-item';
    b.style.cssText = 'text-align:center;font-family:Syncopate,sans-serif;font-size:10px;letter-spacing:3px;padding:12px;border-bottom:1px solid #222';
    function scriviB() { b.textContent = acceso ? 'VOLTO: SI' : 'VOLTO: NO'; }
    scriviB();
    b.addEventListener('click', function (e) {
      e.stopPropagation(); acceso = !acceso; scriviB();
      try { localStorage.setItem('rk-volto', acceso ? 'si' : 'no'); } catch (er) { }
    });
    var back = document.getElementById('rk-back-home');
    if (back && back.nextSibling) menu.insertBefore(b, back.nextSibling); else menu.appendChild(b);
  }
  voceMenu();
})();
