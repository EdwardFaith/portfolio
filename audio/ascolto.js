/* ============================================================
   L'ASCOLTO DEL MONTATORE — il pezzo ascoltato tutto, prima di partire.
   Lo spettro (FFT a 1024 punti, ~86 volte al secondo) diviso in bande:
     sub (20-90 Hz) e bassi (90-250): la cassa, il basso che tiene
     medio-bassi (250-1000) e medi (1000-4000): la voce, le note
     alti (4000-11000): i piatti, gli hi-hat, l'aria
   e da li':
     cassa, rullante, alti, nota   gli attacchi (si accendono e si spengono)
     altezza                       dove sta la nota (0 grave .. 1 acuta)
     bassi, energia                quanto pieno e' il pezzo adesso
     sporco                        la distorsione: lo spettro pieno di rumore
                                   (piatto, ruvido) e forte -> la scomposizione
     bpm, battere                  il tempo e dove cade il primo colpo
   Poi LA DRAMMATURGIA, battuta per battuta: intro, strofa, break (il vuoto),
   build (la salita), drop (il basso che torna, la caduta), ritornello, fine.
   ============================================================ */
(function () {
  'use strict';
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function perc(a, q) { var s = Array.prototype.slice.call(a).sort(function (x, y) { return x - y; }); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.floor(q * s.length)))] : 0; }
  function liscia(a, n) { var o = new Float32Array(a.length), s = 0, k; for (k = 0; k < a.length; k++) { s += a[k]; if (k >= n) s -= a[k - n]; o[k] = s / Math.min(k + 1, n); } return o; }
  // gli attacchi: i picchi sopra il solito del momento, poi una busta che si spegne (tau in fotogrammi)
  function attacchi(fl, fps, tau, gap, soglia) {
    var F = fl.length, m = liscia(fl, Math.round(fps * 0.4)), d = new Float32Array(F), k;
    for (k = 0; k < F; k++) d[k] = Math.max(0, fl[k] - m[k] * 1.1);
    var th = perc(d, soglia), env = new Float32Array(F), picchi = [], ult = -1e9, mx = perc(d, 0.995) || 1;
    for (k = 1; k < F - 1; k++) {
      if (d[k] > th && d[k] >= d[k - 1] && d[k] >= d[k + 1] && k - ult > gap) {
        ult = k; var f = cl(0.35 + 0.65 * d[k] / mx); picchi.push([k, f]);
        for (var j = 0; j < tau * 5 && k + j < F; j++) env[k + j] = Math.max(env[k + j], f * Math.exp(-j / tau));
      }
    }
    return { env: env, picchi: picchi, forza: d };
  }
  function fftTab(N) {
    var rev = new Uint32Array(N), lg = Math.log2(N), i, j;
    for (i = 0; i < N; i++) { var r = 0; for (j = 0; j < lg; j++) r |= ((i >> j) & 1) << (lg - 1 - j); rev[i] = r; }
    var co = new Float32Array(N / 2), si = new Float32Array(N / 2);
    for (i = 0; i < N / 2; i++) { co[i] = Math.cos(-2 * Math.PI * i / N); si[i] = Math.sin(-2 * Math.PI * i / N); }
    return { rev: rev, co: co, si: si, N: N };
  }
  function fft(T, re, im) {
    var N = T.N, i, j, k, l;
    for (i = 0; i < N; i++) { j = T.rev[i]; if (j > i) { var a = re[i]; re[i] = re[j]; re[j] = a; a = im[i]; im[i] = im[j]; im[j] = a; } }
    for (l = 2; l <= N; l <<= 1) {
      var h = l >> 1, st = N / l;
      for (i = 0; i < N; i += l) for (k = 0; k < h; k++) {
        var wr = T.co[k * st], wi = T.si[k * st], xr = re[i + k + h] * wr - im[i + k + h] * wi, xi = re[i + k + h] * wi + im[i + k + h] * wr;
        re[i + k + h] = re[i + k] - xr; im[i + k + h] = im[i + k] - xi; re[i + k] += xr; im[i + k] += xi;
      }
    }
  }

  function ascolta(buf) {
    var sr0 = buf.sampleRate, d0 = buf.getChannelData(0), d1 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : d0;
    var dec = sr0 >= 40000 ? 2 : 1, sr = sr0 / dec, n = Math.floor(buf.length / dec), x = new Float32Array(n), i, k, b;
    for (i = 0; i < n; i++) { var s = 0; for (k = 0; k < dec; k++) s += d0[i * dec + k] + d1[i * dec + k]; x[i] = s / (2 * dec); }
    var N = 1024, hop = 256, FPS = sr / hop, F = Math.max(1, Math.floor((n - N) / hop)), T = fftTab(N), hz = sr / N;
    var win = new Float32Array(N); for (i = 0; i < N; i++) win[i] = 0.5 - 0.5 * Math.cos(2 * Math.PI * i / N);
    function bin(f) { return Math.max(1, Math.min(N / 2 - 1, Math.round(f / hz))); }
    var B = [[20, 90], [90, 250], [250, 1000], [1000, 4000], [4000, 11000]].map(function (q) { return [bin(q[0]), bin(q[1])]; });
    var E = B.map(function () { return new Float32Array(F); }), FL = B.map(function () { return new Float32Array(F); });
    var piatto = new Float32Array(F), centro = new Float32Array(F), tot = new Float32Array(F);
    var re = new Float32Array(N), im = new Float32Array(N), lm = new Float32Array(N / 2), pr = new Float32Array(N / 2);
    var NB = 256, SP = window.Strumenti ? new Float32Array(F * NB) : null;   // lo spettro tenuto da parte, per separare gli strumenti
    var p0 = bin(300), p1 = bin(8000), c0 = bin(100), c1 = bin(4000);
    for (var f = 0; f < F; f++) {
      var o = f * hop;
      for (i = 0; i < N; i++) { re[i] = x[o + i] * win[i]; im[i] = 0; }
      fft(T, re, im);
      var sl = 0, sa = 0, cn = 0, cd = 0, tt = 0;
      for (i = 1; i < N / 2; i++) {
        var m = Math.sqrt(re[i] * re[i] + im[i] * im[i]);
        lm[i] = Math.log(1 + m * 50);
        if (SP && i < NB) SP[f * NB + i] = m;
        var dl = lm[i] - pr[i]; if (dl < 0) dl = 0;
        for (b = 0; b < 5; b++) if (i >= B[b][0] && i < B[b][1]) { E[b][f] += m * m; FL[b][f] += dl; }
        if (i >= p0 && i < p1) { sl += Math.log(m + 1e-6); sa += m + 1e-6; }
        if (i >= c0 && i < c1) { cn += dl * Math.log(i * hz); cd += dl; }
        tt += m * m;
      }
      var nb = p1 - p0; piatto[f] = Math.exp(sl / nb) / (sa / nb);   // 1: rumore pieno (distorsione), 0: note pulite
      centro[f] = cd > 0 ? cn / cd : 0; tot[f] = Math.sqrt(tt);
      var tmp = pr; pr = lm; lm = tmp;
    }
    for (b = 0; b < 5; b++) for (f = 0; f < F; f++) E[b][f] = Math.sqrt(E[b][f]);
    // gli attacchi
    var cassaFl = new Float32Array(F), rullFl = new Float32Array(F), notaFl = new Float32Array(F);
    for (f = 0; f < F; f++) { cassaFl[f] = FL[0][f] + FL[1][f]; rullFl[f] = FL[3][f] * (0.4 + piatto[f]); notaFl[f] = FL[2][f] + FL[3][f] * 0.7; }
    var cassa = attacchi(cassaFl, FPS, FPS * 0.12, FPS * 0.1, 0.85), rullante = attacchi(rullFl, FPS, FPS * 0.09, FPS * 0.1, 0.9);
    var alti = attacchi(FL[4], FPS, FPS * 0.05, FPS * 0.06, 0.82), nota = attacchi(notaFl, FPS, FPS * 0.1, FPS * 0.08, 0.84);
    var lo = Math.log(150), hi = Math.log(3500), altezza = new Float32Array(F);
    for (f = 0; f < F; f++) altezza[f] = centro[f] ? cl((centro[f] - lo) / (hi - lo)) : 0.5;
    // le buste che tengono
    var bassiR = new Float32Array(F); for (f = 0; f < F; f++) bassiR[f] = E[0][f] + E[1][f];
    var bS = liscia(bassiR, Math.round(FPS * 0.08)), eS = liscia(tot, Math.round(FPS * 0.15)), pB = perc(bS, 0.97) || 1, pE = perc(eS, 0.97) || 1;
    var bassi = new Float32Array(F), energia = new Float32Array(F);
    for (f = 0; f < F; f++) { bassi[f] = cl(bS[f] / pB); energia[f] = cl(eS[f] / pE); }
    // lo sporco: lo spettro piatto (rumore, distorsione) quando i medi e gli alti sono forti
    var mh = new Float32Array(F); for (f = 0; f < F; f++) mh[f] = E[2][f] + E[3][f] + E[4][f];
    var pS = liscia(piatto, Math.round(FPS * 0.12)), mhS = liscia(mh, Math.round(FPS * 0.12)), q30 = perc(pS, 0.3), q95 = perc(pS, 0.96), pM = perc(mhS, 0.6) || 1;
    var sporco = new Float32Array(F);
    for (f = 0; f < F; f++) sporco[f] = cl((pS[f] - q30) / Math.max(1e-4, q95 - q30)) * cl(mhS[f] / pM) * (0.4 + 0.6 * energia[f]);
    sporco = liscia(sporco, Math.round(FPS * 0.05));
    // il tempo: l'autocorrelazione dell'inviluppo degli attacchi (tutte le bande), col pettine (anche 2 e 3 colpi dopo)
    // e una preferenza dolce per i tempi intorno ai 120
    var od = new Float32Array(F); for (f = 0; f < F; f++) od[f] = cassa.forza[f] + 0.5 * rullante.forza[f] + 0.3 * nota.forza[f];
    var ru = new Float32Array(F); for (f = 0; f < F; f++) ru[f] = 1.5 * cassaFl[f] + FL[2][f] + FL[3][f] + 0.6 * FL[4][f];
    var rm = liscia(ru, Math.round(FPS * 0.3)); for (f = 0; f < F; f++) ru[f] = Math.max(0, ru[f] - rm[f]);
    var lmin = Math.floor(FPS * 60 / 200), lmax = Math.ceil(FPS * 60 / 60) * 3, AC = new Float32Array(lmax + 1), ac0 = 0;
    for (f = 0; f < F; f++) ac0 += ru[f] * ru[f];
    for (var lag = 1; lag <= lmax; lag++) { var sa2 = 0; for (f = lag; f < F; f++) sa2 += ru[f] * ru[f - lag]; AC[lag] = sa2 / (F - lag); }
    var best = -1, lagB = Math.round(FPS * 0.5);
    for (lag = lmin; lag <= Math.ceil(FPS * 60 / 60); lag++) {
      var sc2 = AC[lag] + (2 * lag <= lmax ? 0.5 * AC[2 * lag] : 0) + (3 * lag <= lmax ? 0.33 * AC[3 * lag] : 0) + 0.25 * (AC[Math.round(lag / 2)] || 0);
      var bb = 60 * FPS / lag, pr = Math.exp(-0.5 * Math.pow(Math.log2(bb / 120) / 0.9, 2));
      if (sc2 * pr > best) { best = sc2 * pr; lagB = lag; }
    }
    // affina il periodo fra i due vicini (parabola)
    var y0 = AC[lagB - 1] || 0, y1 = AC[lagB], y2 = AC[lagB + 1] || 0, den = y0 - 2 * y1 + y2, fine2 = den < 0 ? 0.5 * (y0 - y2) / den : 0;
    // il periodo preciso: il pettine lungo (fino a 16 colpi dopo), cercato a passi di un ventesimo di fotogramma,
    // perche' un errore piccolo sul periodo a fine pezzo diventa un colpo intero
    var Lp = lagB + Math.max(-0.5, Math.min(0.5, fine2)), bestP = -1, Lbest = Lp, MM = Math.min(16, Math.floor((F * 0.8) / Lp));
    function acAt(x) { var i0 = Math.floor(x), fr2 = x - i0, s0 = 0, s1 = 0; for (var ff = i0 + 1; ff < F; ff++) { s0 += od[ff] * od[ff - i0]; s1 += od[ff] * od[ff - i0 - 1]; } return (s0 * (1 - fr2) + s1 * fr2) / (F - i0); }
    for (var dL = -0.6; dL <= 0.6; dL += 0.05) { var sP = 0; for (var mm = 4; mm <= MM; mm += 4) sP += acAt((Lp + dL) * mm); if (sP > bestP) { bestP = sP; Lbest = Lp + dL; } }
    var bpm = 60 * FPS / Lbest; while (bpm < 70) bpm *= 2; while (bpm > 190) bpm /= 2;
    var battito = ac0 > 0 ? AC[lagB] * F / ac0 : 0;   // quanto forte batte (0 niente ritmo .. ~0.5 batteria piena)
    var bf = 60 * FPS / bpm, ph = 0, bp = -1;
    for (var q = 0; q < bf; q += 0.5) { var sp = 0; for (var g = q; g < F; g += bf) sp += cassa.forza[Math.round(g)] || 0; if (sp > bp) { bp = sp; ph = q; } }
    // il primo battere della battuta: fra i quattro colpi, quello dove la cassa pesa di piu' ogni quattro
    var beat = 60 / bpm, t0 = ph / FPS, bestD = 0, bD = -1;
    for (var dd = 0; dd < 4; dd++) { var sd = 0; for (var tb = t0 + dd * beat; tb < n / sr; tb += beat * 4) sd += cassa.forza[Math.round(tb * FPS)] || 0; if (sd > bD) { bD = sd; bestD = dd; } }
    t0 += bestD * beat; while (t0 - beat * 4 >= 0) t0 -= beat * 4;
    var A = { fps: FPS, F: F, dur: n / sr, bpm: bpm, beat: beat, t0: t0, battito: battito,
      cassa: cassa.env, rullante: rullante.env, alti: alti.env, nota: nota.env, altezza: altezza, bassi: bassi, energia: energia, sporco: sporco,
      picchiNota: nota.picchi.map(function (p) { return [p[0] / FPS, p[1], altezza[p[0]]]; }) };
    A.sezioni = drammaturgia(A);
    if (SP) A.strumenti = window.Strumenti.separa(SP, F, NB, hz, FPS);
    A.carattere = carattere(A, { cassa: cassa, rullante: rullante, alti: alti, nota: nota, od: od, lagB: lagB, mh: mh, bassiR: bassiR, tot: tot, piatto: piatto, E: E });
    A.tensione = tensione(A);
    return A;
  }

  /* ---------------- il carattere del pezzo: che musica e' ----------------
     Misure sul pezzo intero:
       bpm          il tempo
       densita      quanti attacchi al secondo (cassa + rullante + note + alti)
       regolare     quanto la cassa batte dritta (quattro quarti a griglia)
       sporco       quanta distorsione
       peso         quanto pesano i bassi sul totale
       voce         quanto pesano i medi (voce, melodia) e le note
       dinamica     quanto cambia fra piano e forte; i drop
     e da li' lo STILE, che decide come montare:
       quieto    lento, piano, pulito (ambient, colonna sonora, ballata)
       melodico  la voce e le note davanti, poco sporco (pop, cantautore, acustico)
       groove    tempo medio, rullante e voce (hip hop, funk, trap)
       dritto    cassa in quattro, regolare (techno, house, elettronica)
       veloce    tanti attacchi, tempo alto (drum and bass, punk, hardcore)
       pesante   distorto, bassi enormi, drop (dubstep, metal, industrial) */
  function carattere(A, X) {
    var F = A.F, f, dur = Math.max(1, A.dur);
    function media(a) { var s = 0; for (var i = 0; i < a.length; i++) s += a[i]; return s / Math.max(1, a.length); }
    var nAtt = X.cassa.picchi.length + X.rullante.picchi.length + X.nota.picchi.length + 0.5 * X.alti.picchi.length;
    var densita = nAtt / dur;
    // la regolarita': quanto torna la cassa a distanza di un colpo, rispetto al suo rumore
    var ac0 = 0, ac1 = 0, c = X.cassa.forza, L = Math.round(60 * A.fps / A.bpm);
    for (f = L; f < F; f++) { ac0 += c[f] * c[f]; ac1 += c[f] * c[f - L]; }
    var regolare = ac0 > 0 ? Math.max(0, ac1 / ac0) : 0;
    var sporco = media(A.sporco), sorted = Array.prototype.slice.call(A.sporco).sort(function (a, b) { return a - b; }), sporcoAlto = sorted[Math.floor(sorted.length * 0.9)] || 0;
    // misure assolute (uguali per ogni pezzo): la piattezza vera dello spettro, le bande sul totale
    var eb = [0, 0, 0, 0, 0], k2; for (k2 = 0; k2 < 5; k2++) for (f = 0; f < F; f++) eb[k2] += X.E[k2][f];
    var et = eb[0] + eb[1] + eb[2] + eb[3] + eb[4] + 1e-9;
    var peso = (eb[0] + eb[1]) / et, voce = (eb[2] + eb[3]) / et, aria = eb[4] / et;
    var pz = Array.prototype.slice.call(X.piatto).filter(function (v, i) { return A.energia[i] > 0.25; }).sort(function (a, b) { return a - b; });
    var piatto = pz.length ? pz[Math.floor(pz.length * 0.5)] : 0, piattoAlto = pz.length ? pz[Math.floor(pz.length * 0.9)] : 0;
    // la dinamica vera: quanto varia l'energia (non normalizzata) da una battuta all'altra
    var bar = A.beat * 4, nb = Math.floor(dur / bar), eB = [];
    for (var b2 = 0; b2 < nb; b2++) { var a0 = Math.floor(b2 * bar * A.fps), a1 = Math.min(F, Math.floor((b2 + 1) * bar * A.fps)), sE = 0; for (f = a0; f < a1; f++) sE += X.tot[f]; eB.push(sE / Math.max(1, a1 - a0)); }
    var mB = eB.reduce(function (x, y) { return x + y; }, 0) / Math.max(1, eB.length), vB = 0; eB.forEach(function (v) { vB += (v - mB) * (v - mB); }); var cv = mB > 0 ? Math.sqrt(vB / Math.max(1, eB.length)) / mB : 0;
    var en = A.energia, me = media(en), va = 0; for (f = 0; f < F; f++) va += (en[f] - me) * (en[f] - me); va = Math.sqrt(va / F);
    var drops = A.sezioni.filter(function (s) { return s.tipo === 'drop'; }).length, breaks = A.sezioni.filter(function (s) { return s.tipo === 'break'; }).length;
    var K = { bpm: A.bpm, densita: densita, regolare: regolare, piatto: piatto, piattoAlto: piattoAlto, peso: peso, voce: voce, aria: aria, cv: cv, drops: drops, breaks: breaks };
    // i punti per ogni stile
    var bt = A.battito, bpm = A.bpm;
    K.battito = bt;
    var p = {
      quieto: (bt < 0.12 ? 2 : bt < 0.2 ? 0.8 : 0) + (bpm < 90 ? 0.4 : 0) + (drops === 0 ? 0.4 : -0.6) + (piattoAlto < 0.6 ? 0.3 : 0),
      melodico: (voce > 0.4 ? 1.2 : voce > 0.3 ? 0.5 : 0) + (piatto < 0.2 ? 0.8 : 0) + (drops <= 1 ? 0.5 : -0.5) + (bt >= 0.1 && bt < 0.35 ? 0.4 : 0),
      groove: (bpm >= 80 && bpm < 112 ? 1 : 0) + (bt > 0.2 ? 0.5 : 0) + (regolare < 0.4 ? 0.4 : 0) + (voce > 0.25 ? 0.3 : 0) + (drops <= 2 ? 0.2 : 0),
      dritto: (regolare > 0.4 ? 1.5 : regolare > 0.3 ? 0.6 : 0) + (bpm >= 118 && bpm <= 140 ? 0.8 : 0) + (bt > 0.25 ? 0.4 : 0) + (drops < 3 ? 0.3 : 0),
      veloce: (bpm >= 150 ? 1.5 : 0) + (aria > 0.12 ? 0.6 : 0) + (bt > 0.2 ? 0.3 : 0) + (cv < 0.25 ? 0.2 : 0),
      pesante: (drops >= 3 ? 1.3 : drops >= 2 ? 0.6 : 0) + (piatto > 0.28 ? 0.8 : 0) + (peso > 0.55 ? 0.5 : 0) + (cv > 0.3 ? 0.5 : 0)
    };
    var stile = 'melodico', bp = -1e9;
    Object.keys(p).forEach(function (k) { if (p[k] > bp) { bp = p[k]; stile = k; } });
    K.punti = p; K.stile = stile;
    return K;
  }

  /* ---------------- la drammaturgia, battuta per battuta ---------------- */
  function drammaturgia(A) {
    var bar = A.beat * 4, nb = Math.max(1, Math.ceil((A.dur - A.t0) / bar)), k;
    var Eb = new Float32Array(nb), Bb = new Float32Array(nb), Sb = new Float32Array(nb);
    for (k = 0; k < nb; k++) {
      var a = Math.floor((A.t0 + k * bar) * A.fps), b = Math.min(A.F, Math.floor((A.t0 + (k + 1) * bar) * A.fps)), e = 0, bs = 0, s = 0;
      for (var f = a; f < b; f++) { e += A.energia[f]; bs += A.bassi[f]; s += A.sporco[f]; }
      var m = Math.max(1, b - a); Eb[k] = e / m; Bb[k] = bs / m; Sb[k] = s / m;
    }
    function rango(arr) { var s = Array.prototype.slice.call(arr).sort(function (x, y) { return x - y; }); return function (v) { var lo = 0, hi = s.length; while (lo < hi) { var mi = (lo + hi) >> 1; if (s[mi] < v) lo = mi + 1; else hi = mi; } return lo / Math.max(1, s.length - 1); }; }
    var rE = rango(Eb), rB = rango(Bb);
    function med(arr, a, b) { a = Math.max(0, a); b = Math.min(nb, b); var s = 0; for (var i = a; i < b; i++) s += arr[i]; return b > a ? s / (b - a) : 0; }
    // i drop: il basso che torna di colpo (dopo che era sparito), su un inizio di frase
    var drop = [], sc = [];
    for (k = 2; k < nb - 1; k++) {
      var dopo = med(Bb, k, k + 2), prima = med(Bb, k - 2, k), eD = med(Eb, k, k + 2), eP = med(Eb, k - 2, k);
      var v = (dopo - prima) / (dopo + 1e-4) * rB(dopo) + 0.6 * Math.max(0, eD - eP) / (eD + 1e-4);
      if (k % 4 === 0) v *= 1.15;
      sc.push([k, v]);
    }
    sc.sort(function (x, y) { return y[1] - x[1]; });
    sc.forEach(function (c) { if (c[1] > 0.38 && rB(med(Bb, c[0], c[0] + 2)) > 0.55 && med(Bb, c[0] - 2, c[0]) < 0.7 * med(Bb, c[0], c[0] + 2) && drop.every(function (d) { return Math.abs(d - c[0]) >= 8; })) drop.push(c[0]); });
    drop.sort(function (x, y) { return x - y; });
    var tipo = new Array(nb);
    for (k = 0; k < nb; k++) { var re2 = rE(Eb[k]); tipo[k] = re2 < 0.33 ? 'break' : re2 > 0.7 ? 'rit' : 'strofa'; }
    drop.forEach(function (d) {
      // la caduta: finche' il basso tiene (al massimo 16 battute)
      for (var j = d; j < Math.min(nb, d + 16); j++) { if (j > d + 3 && rE(Eb[j]) < 0.45) break; tipo[j] = 'drop'; }
      // la salita prima: le battute dove il basso manca e l'energia sale (al massimo 8)
      var kb = 0;
      for (var i = d - 1; i >= Math.max(0, d - 8); i--) { if (tipo[i] === 'drop' || Bb[i] > Bb[d] * 0.75) break; kb++; }
      if (kb >= 2) for (i = d - kb; i < d; i++) tipo[i] = 'build';
    });
    // l'intro: le prime battute piano; la fine: le ultime
    for (k = 0; k < Math.min(8, nb) && (tipo[k] === 'break' || k < 2); k++) tipo[k] = 'intro';
    var fine = Math.max(1, Math.min(4, Math.floor(nb / 10)));
    for (k = nb - fine; k < nb; k++) if (tipo[k] !== 'drop') tipo[k] = 'fine';
    // le sezioni: battute uguali di fila
    var sez = [];
    for (k = 0; k < nb; k++) {
      var t0 = k === 0 ? 0 : A.t0 + k * bar, t1 = k === nb - 1 ? A.dur + 5 : A.t0 + (k + 1) * bar, u = sez[sez.length - 1];
      if (u && u.tipo === tipo[k] && !(tipo[k] === 'drop' && drop.indexOf(k) >= 0)) { u.t1 = t1; u.battute++; }
      else sez.push({ tipo: tipo[k], t0: t0, t1: t1, battute: 1, b0: k, sporco: 0 });
    }
    sez.forEach(function (s) { s.sporco = med(Sb, s.b0, s.b0 + s.battute); s.energia = med(Eb, s.b0, s.b0 + s.battute); });
    return sez;
  }
  // la tensione: sale lungo il build (0 -> 1), scoppia sul drop e si scarica
  function tensione(A) {
    var T = new Float32Array(A.F);
    A.sezioni.forEach(function (s) {
      var a = Math.floor(s.t0 * A.fps), b = Math.min(A.F, Math.floor(s.t1 * A.fps));
      for (var f = a; f < b; f++) {
        var q = (f - a) / Math.max(1, b - a);
        T[f] = s.tipo === 'build' ? Math.pow(q, 1.6) : s.tipo === 'drop' ? Math.max(0, 1 - (f - a) / (A.fps * 2.5)) : 0;
      }
    });
    return T;
  }
  window.Ascolto = { ascolta: ascolta };
})();
