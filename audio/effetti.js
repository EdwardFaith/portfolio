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
     quattro     4 schermi: lo stesso disegno in quattro, specchiato o in ritardo
                 (ogni schermo e' un istante dopo: il muro di monitor)
     nove        9 schermi, la griglia stretta del drop
     rotazione   l'inquadratura gira: sul battere a scatti, nel build sempre di piu'
     caleido     il caleidoscopio a sei spicchi che ruota
     specchio    la meta' si specchia: il volto simmetrico, la creatura doppia
     tunnel      il disegno dentro se stesso, sempre piu' piccolo, che gira
     onda        lo schermo ondeggia a fette, come acqua
     negativo    il colpo in negativo sul rullante
     strobo      il lampeggio a sedicesimi alla fine del build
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
    E.ricorda = function (out) {   // il fotogramma finito: per il feedback e il datamosh
      ex.globalAlpha = 1; ex.globalCompositeOperation = 'copy'; ex.drawImage(out, 0, 0); ex.globalCompositeOperation = 'source-over';
    };
    E.pulito = function (out) {   // il fotogramma prima degli effetti di spazio: per gli schermi in ritardo e lo slitscan
      testa = (testa + 1) % N; anello[testa].getContext('2d').drawImage(out, 0, 0, w2, h2); pieni = Math.min(N, pieni + 1);
    };
    function copia(out) { tx.globalAlpha = 1; tx.globalCompositeOperation = 'copy'; tx.drawImage(out, 0, 0); tx.globalCompositeOperation = 'source-over'; }
    function indietro(n) { n = Math.min(pieni - 1, Math.max(0, n)); return n <= 0 ? null : anello[(testa - n + N * 2) % N]; }
    function cornice(o, x, y, w, h, a) { o.globalAlpha = a; o.strokeStyle = '#c4211c'; o.lineWidth = Math.max(1, W / 960); o.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); o.globalAlpha = 1; }
    // la griglia di schermi: n x n; modo 0 = uguali, 1 = specchiati, 2 = in ritardo (il muro di monitor)
    function griglia(o, out, n, f, Fx, t, seme) {
      if (f < 0.02) return;
      copia(out);
      var modo = Math.floor(caso(seme * 1.37 + n) * 3), a = Math.min(1, f * 1.6), cw = W / n, chh = H / n;
      var pompa = 1 + 0.04 * (Fx.cassa || 0);
      o.save(); o.fillStyle = 'rgba(0,0,0,' + a.toFixed(2) + ')'; o.fillRect(0, 0, W, H);
      for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
        var k = r * n + c, x = c * cw, y = r * chh, src = tmp, sw = W, sh = H;
        if (modo === 2) { var s2 = indietro(k * (n === 2 ? 5 : 3)); if (s2) { src = s2; sw = w2; sh = h2; } }
        o.save(); o.beginPath(); o.rect(x, y, cw, chh); o.clip();
        o.globalAlpha = a;
        var fl = modo === 1, fx2 = fl && c % 2 ? -1 : 1, fy2 = fl && r % 2 ? -1 : 1;
        o.translate(x + cw / 2, y + chh / 2); o.scale(fx2 * pompa, fy2 * pompa);
        // nel muro, ogni tanto uno schermo si spegne o sfarfalla
        if (modo === 2 && caso(k * 3.3 + Math.floor(t * 6)) < 0.06) o.globalAlpha = a * 0.25;
        o.drawImage(src, 0, 0, sw, sh, -cw / 2, -chh / 2, cw, chh);
        o.restore();
        cornice(o, x, y, cw, chh, 0.55 * a);
      }
      o.restore();
    }
    E.quattro = function (o, out, f, Fx, t, seme) { griglia(o, out, 2, f, Fx, t, seme); };
    E.nove = function (o, out, f, Fx, t, seme) { griglia(o, out, 3, f, Fx, t, seme); };
    E.rotazione = function (o, out, f, Fx, t, seme, fase) {
      if (f < 0.02) return;
      copia(out);
      // fase: dove siamo nella battuta (0..4); a scatti sul battere + una deriva continua
      var b = Math.floor(fase || 0), q = (fase || 0) - b, scatto = (caso(seme * 7 + b) - 0.5) * 0.5;
      var ang = f * (Math.sin(t * 0.9 + seme) * 0.35 + scatto * (1 - Math.pow(1 - Math.min(1, q * 4), 3)) + (f > 0.8 ? (t * 1.6) % 6.283 : 0));
      var cop = Math.abs(Math.cos(ang)) + Math.abs(Math.sin(ang)) * Math.max(W / H, H / W), s = cop * (1 + 0.05 * (Fx.cassa || 0));
      o.save(); o.fillStyle = '#000'; o.fillRect(0, 0, W, H);
      o.translate(W / 2, H / 2); o.rotate(ang); o.scale(s, s); o.drawImage(tmp, -W / 2, -H / 2); o.restore();
    };
    E.caleido = function (o, out, f, Fx, t, seme) {
      if (f < 0.02) return;
      copia(out);
      var n = 6 + 2 * Math.floor(caso(seme) * 2), sp = Math.PI * 2 / n, R = Math.hypot(W, H) / 2, rot = t * 0.25 * (caso(seme * 3) > 0.5 ? 1 : -1);
      o.save(); o.globalAlpha = Math.min(1, f * 1.4);
      o.fillStyle = '#000'; o.fillRect(0, 0, W, H);
      for (var k = 0; k < n; k++) {
        o.save(); o.translate(W / 2, H / 2); o.rotate(k * sp + rot);
        o.beginPath(); o.moveTo(0, 0); o.arc(0, 0, R, -sp / 2 - 0.01, sp / 2 + 0.01); o.closePath(); o.clip();
        if (k % 2) o.scale(1, -1);
        var z = 1.1 + 0.08 * (Fx.bassi || 0);
        o.scale(z, z); o.drawImage(tmp, -W * 0.3, -H / 2);
        o.restore();
      }
      o.restore();
    };
    E.specchio = function (o, out, f, Fx, t, seme) {
      if (f < 0.02) return;
      copia(out);
      var modo = Math.floor(caso(seme * 2.1) * 3);   // 0 destra = sinistra, 1 sotto = sopra, 2 tutti e quattro
      o.save(); o.globalAlpha = Math.min(1, f * 1.5);
      if (modo !== 1) { o.save(); o.translate(W, 0); o.scale(-1, 1); o.drawImage(tmp, 0, 0, W / 2, H, 0, 0, W / 2, H); o.restore(); }
      if (modo !== 0) { o.save(); o.translate(0, H); o.scale(1, -1); o.drawImage(modo === 2 ? out : tmp, 0, 0, W, H / 2, 0, 0, W, H / 2); o.restore(); }
      o.restore();
    };
    E.tunnel = function (o, out, f, Fx, t, seme) {
      if (f < 0.02) return;
      copia(out);
      var n = 4 + Math.round(f * 5), giro = (caso(seme) > 0.5 ? 1 : -1) * (0.12 + 0.2 * f);
      o.save();
      for (var k = 1; k <= n; k++) {
        var s = Math.pow(0.78 - 0.08 * (Fx.bassi || 0), k), a = (k * giro) + Math.sin(t * 0.8) * 0.1 * k;
        o.setTransform(1, 0, 0, 1, 0, 0); o.translate(W / 2, H / 2); o.rotate(a); o.scale(s, s);
        o.globalAlpha = Math.min(1, f * 1.3) * (1 - k / (n + 2));
        o.drawImage(tmp, -W / 2, -H / 2);
        cornice(o, -W / 2, -H / 2, W, H, 0.5 * f);
      }
      o.restore();
    };
    E.onda = function (o, out, f, Fx, t, seme) {
      if (f < 0.02) return;
      copia(out);
      var fette = 90, fh = H / fette, amp = W * 0.035 * f * (1 + (Fx.basso || Fx.bassi || 0)), fr = 2 + caso(seme) * 4;
      o.fillStyle = '#000'; o.fillRect(0, 0, W, H);
      for (var i = 0; i < fette; i++) {
        var dx = Math.sin(i / fette * fr * 6.283 + t * 3.1) * amp;
        o.drawImage(tmp, 0, i * fh, W, fh + 1, dx, i * fh, W, fh + 1);
      }
    };
    E.negativo = function (o, f) {
      if (f < 0.02) return;
      o.save(); o.globalCompositeOperation = 'difference'; o.globalAlpha = Math.min(1, f); o.fillStyle = '#fff'; o.fillRect(0, 0, W, H); o.restore();
    };
    E.strobo = function (o, f, fase) {
      if (f < 0.02) return;
      var su = Math.floor((fase || 0) * 4) % 2 === 0;
      o.save(); o.globalAlpha = Math.min(1, f) * (su ? 0.55 : 0.8); o.fillStyle = su ? '#fff' : '#000'; o.fillRect(0, 0, W, H); o.restore();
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
  window.Effetti = { crea: crea, MODI: ['feedback', 'datamosh', 'slitscan', 'profondita', 'quattro', 'nove', 'rotazione', 'caleido', 'specchio', 'tunnel', 'onda', 'negativo', 'strobo'] };
})();
