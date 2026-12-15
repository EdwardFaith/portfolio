/* ============================================================
   GLI STRUMENTI — il montatore separa il pezzo in quattro parti, da solo:
     batteria  quello che colpisce e finisce subito (cassa, rullante, piatti)
     basso     quello che tiene, sotto i 250 Hz
     voce      quello che tiene, fra 250 e 3500 Hz (la voce, la melodia)
     synth     quello che tiene, sopra (tappeti, archi, rumori lunghi)
   Come: lo spettro (gia' calcolato dall'ascolto) visto come un'immagine
   (tempo in orizzontale, frequenze in verticale). Una nota che tiene e' una
   riga orizzontale, un colpo di batteria e' una riga verticale: si separano
   con due filtri a mediana, uno lungo il tempo e uno lungo le frequenze
   (la separazione armonico/percussiva). Poi si trovano le FRASI della voce:
   dove canta e dove tace (servono per mettere il testo a tempo).
   ============================================================ */
(function () {
  'use strict';
  function cl(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }
  function perc(a, q) { var s = Array.prototype.slice.call(a).sort(function (x, y) { return x - y; }); return s.length ? s[Math.min(s.length - 1, Math.max(0, Math.floor(q * s.length)))] : 0; }
  function liscia(a, n) { var o = new Float32Array(a.length), s = 0, k; for (k = 0; k < a.length; k++) { s += a[k]; if (k >= n) s -= a[k - n]; o[k] = s / Math.min(k + 1, n); } return o; }
  // la mediana di 'n' valori presi con passo 'st' da 'src' a partire da 'i0' (valori fuori dai bordi: si ripete l'ultimo)
  var buf = new Float32Array(32);
  function mediana(src, i0, n, st, lo, hi) {
    for (var k = 0; k < n; k++) { var j = i0 + (k - (n >> 1)) * st; if (j < lo) j = lo; if (j > hi) j = hi; var v = src[j], m = k - 1; while (m >= 0 && buf[m] > v) { buf[m + 1] = buf[m]; m--; } buf[m + 1] = v; }
    return buf[n >> 1];
  }
  /* S: lo spettro (F fotogrammi x NB frequenze, la frequenza piu' veloce), hz: Hz per frequenza */
  function separa(S, F, NB, hz, FPS) {
    var LT = 17, LF = 17, f, b;
    var Hm = new Float32Array(F * NB), Pm = new Float32Array(F * NB);
    for (f = 0; f < F; f++) for (b = 0; b < NB; b++) {
      var i = f * NB + b;
      Hm[i] = mediana(S, i, LT, NB, b, (F - 1) * NB + b);           // lungo il tempo: quello che tiene
      Pm[i] = mediana(S, i, LF, 1, f * NB, f * NB + NB - 1);         // lungo le frequenze: quello che colpisce
    }
    var b250 = Math.round(250 / hz), b3500 = Math.min(NB, Math.round(3500 / hz));
    var bat = new Float32Array(F), bas = new Float32Array(F), voc = new Float32Array(F), syn = new Float32Array(F), batFl = new Float32Array(F);
    for (f = 0; f < F; f++) {
      var sb = 0, sv = 0, ss = 0, sp = 0;
      for (b = 1; b < NB; b++) {
        var k2 = f * NB + b, h2 = Hm[k2] * Hm[k2], p2 = Pm[k2] * Pm[k2], m = S[k2] * S[k2], tot = h2 + p2 + 1e-12;
        var eh = m * h2 / tot, ep = m * p2 / tot;   // la maschera morbida: ogni pezzo di spettro va un po' di qua e un po' di la'
        sp += ep;
        if (b < b250) sb += eh; else if (b < b3500) sv += eh; else ss += eh;
      }
      bat[f] = Math.sqrt(sp); bas[f] = Math.sqrt(sb); voc[f] = Math.sqrt(sv); syn[f] = Math.sqrt(ss);
    }
    for (f = 1; f < F; f++) batFl[f] = Math.max(0, Math.log(bat[f] + 1e-4) - Math.log(bat[f - 1] + 1e-4));
    function norm(a, q, n) { var s = liscia(a, n || 3), p = perc(s, q) || 1, o = new Float32Array(F); for (var k = 0; k < F; k++) o[k] = cl(s[k] / p); return o; }
    var R = { batteria: norm(bat, 0.97, 2), basso: norm(bas, 0.97, 4), voce: norm(voc, 0.95, 6), synth: norm(syn, 0.95, 8) };
    // i colpi di batteria: i picchi dell'attacco percussivo
    var colpi = new Float32Array(F), th = perc(batFl, 0.9), ult = -99;
    for (f = 1; f < F - 1; f++) if (batFl[f] > th && batFl[f] >= batFl[f - 1] && batFl[f] >= batFl[f + 1] && f - ult > FPS * 0.08) { ult = f; for (var j = 0; j < FPS * 0.4 && f + j < F; j++) colpi[f + j] = Math.max(colpi[f + j], Math.exp(-j / (FPS * 0.08))); }
    R.colpi = colpi;
    // le frasi della voce: dove la parte "voce" sta sopra il suo solito, per almeno mezzo secondo
    var vs = liscia(voc, Math.round(FPS * 0.25)), lento = liscia(voc, Math.round(FPS * 6)), on = new Uint8Array(F);
    var med = perc(vs, 0.5);
    for (f = 0; f < F; f++) on[f] = vs[f] > Math.max(med * 0.9, lento[f] * 1.05) ? 1 : 0;
    var frasi = [], a0 = -1, buco = Math.round(FPS * 0.35);
    for (f = 0; f <= F; f++) {
      if (f < F && on[f]) { if (a0 < 0) a0 = f; continue; }
      if (a0 >= 0) {
        var fine = f; var g = f; while (g < F && g - f < buco && !on[g]) g++;   // un buco corto non spezza la frase
        if (g < F && g - f < buco) { f = g - 1; continue; }
        if ((fine - a0) / FPS > 0.5) frasi.push([a0 / FPS, fine / FPS]);
        a0 = -1;
      }
    }
    R.frasi = frasi;
    return R;
  }
  window.Strumenti = { separa: separa };
})();
