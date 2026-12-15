/* ============================================================
   GLI EFFETTI DEI VISUAL DAL VIVO — sopra il fotogramma gia' montato.
     feedback    l'immagine rientra in se stessa, un poco piu' grande e
                 girata: le scie, il tunnel infinito
     datamosh    i pixel del fotogramma di prima non se ne vanno: colano
                 a blocchi dentro il nuovo, come un video rotto
     slitscan    ogni riga dello schermo mostra un istante diverso: le
                 righe in basso sono indietro nel tempo, l'immagine si piega
     profondita  la camera entra: copie sempre piu' grandi verso il centro,
                 la spinta in avanti (sul build, sul drop)
   La regia (montatore.js) decide quando e quanto (forza 0..1); qui solo come.
   ============================================================ */
(function () {
  'use strict';
  function caso(n) { var v = Math.sin(n * 12.9898 + 78.233) * 43758.5453; return v - Math.floor(v); }
  function tela(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function crea(W, H) {
    var eco = tela(W, H), ex = eco.getContext('2d');           // l'ultimo fotogramma uscito (per feedback e datamosh)
    var tmp = tela(W, H), tx = tmp.getContext('2d');
    var N = 32, w2 = Math.round(W / 2), h2 = Math.round(H / 2), anello = [], testa = 0, pieni = 0;   // gli ultimi 32 fotogrammi, a meta' grandezza
    for (var i = 0; i < N; i++) anello.push(tela(w2, h2));
    var E = { W: W, H: H };
    // da chiamare a fine fotogramma (prima delle scritte): tiene la memoria
    E.ricorda = function (out) {
      ex.globalAlpha = 1; ex.globalCompositeOperation = 'copy'; ex.drawImage(out, 0, 0); ex.globalCompositeOperation = 'source-over';
      testa = (testa + 1) % N; anello[testa].getContext('2d').drawImage(out, 0, 0, w2, h2); pieni = Math.min(N, pieni + 1);
    };
    E.dimentica = function () { pieni = 0; ex.clearRect(0, 0, W, H); };
    E.feedback = function (o, f, Fx, t) {
      if (f < 0.02) return;
      var s = 1 + 0.025 + 0.05 * f + 0.03 * (Fx.bassi || 0), a = (0.006 + 0.012 * f) * Math.sin(t * 0.7);
      o.save(); o.globalCompositeOperation = 'screen'; o.globalAlpha = 0.45 + 0.4 * f;
      o.translate(W / 2, H / 2); o.rotate(a); o.scale(s, s); o.translate(-W / 2, -H / 2); o.drawImage(eco, 0, 0); o.restore();
    };
    E.datamosh = function (o, f, Fx, t, seme) {
      if (f < 0.02) return;
      // i blocchi presi dal fotogramma di prima, spostati di poco nella direzione del loro "flusso": colano
      var cols = 32, rows = 18, bw = W / cols, bh = H / rows, k = Math.floor(seme * 7) + 1;
      for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
        var i = r * cols + c, q = caso(i * 1.7 + k * 0.13);
        if (q > f * 0.95) continue;
        var an = caso(Math.floor(c / 4) * 3.1 + Math.floor(r / 3) * 7.7 + k) * 6.283, v = (2 + 10 * f) * (0.5 + caso(i * 2.3));
        var dx = Math.cos(an) * v, dy = Math.sin(an) * v + 3 * f;
        o.drawImage(eco, c * bw - dx, r * bh - dy, bw, bh, c * bw, r * bh, bw + 1, bh + 1);
      }
      // a volte un blocco grosso resta piantato e si ripete
      if (caso(seme * 3.3) < 0.4 * f) { var bx = caso(seme) * W * 0.7, by = caso(seme * 2) * H * 0.7, ww = W * (0.1 + caso(seme * 5) * 0.25), hh = H * (0.08 + caso(seme * 6) * 0.2); for (var j = 1; j < 4; j++) o.drawImage(eco, bx, by, ww, hh, bx + j * 9 * f, by + j * 14 * f, ww, hh); }
    };
    E.slitscan = function (o, f, Fx, t, seme) {
      if (f < 0.02 || pieni < 4) return;
      var bande = 60, bh = H / bande, sh = h2 / bande, modo = Math.floor(caso(seme) * 3);
      for (var b = 0; b < bande; b++) {
        var q = b / (bande - 1);
        var d = modo === 0 ? q : modo === 1 ? 1 - q : 0.5 + 0.5 * Math.sin(q * 6.283 + t * 2);   // dall'alto, dal basso, a onda
        var rit = Math.min(pieni - 1, Math.round(d * (N - 1) * f)), src = anello[(testa - rit + N * 2) % N];
        o.drawImage(src, 0, b * sh, w2, sh + 0.5, 0, b * bh, W, bh + 1);
      }
    };
    E.profondita = function (o, out, f, Fx, t) {
      if (f < 0.02) return;
      tx.globalCompositeOperation = 'copy'; tx.drawImage(out, 0, 0); tx.globalCompositeOperation = 'source-over';
      var fx = W / 2 + Math.sin(t * 0.37) * W * 0.06, fy = H / 2 + Math.cos(t * 0.29) * H * 0.05;
      o.save(); o.globalCompositeOperation = 'lighter';
      for (var k = 1; k <= 5; k++) {
        var s = 1 + k * (0.035 + 0.06 * f); o.globalAlpha = (0.22 * f) / k;
        o.setTransform(s, 0, 0, s, fx * (1 - s), fy * (1 - s)); o.drawImage(tmp, 0, 0);
      }
      o.restore();
      // il buio che stringe ai bordi: si entra
      var g = o.createRadialGradient(fx, fy, H * (0.55 - 0.25 * f), fx, fy, H * 1.05);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,' + (0.7 * f).toFixed(2) + ')'); o.fillStyle = g; o.fillRect(0, 0, W, H);
    };
    return E;
  }
  window.Effetti = { crea: crea, MODI: ['feedback', 'datamosh', 'slitscan', 'profondita'] };
})();
