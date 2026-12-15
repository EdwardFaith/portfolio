/* ============================================================
   LE VISUAL IN SIMBOLI: video diventati caratteri (! ? ' , . : @ # ...).
   Le fa tools/visual-ascii/converti.py, che le mette in audio/visual/
   (un .json.gz per scena, e indice.js con la lista).
   Il montatore le monta come i disegni di liminal.exe: entrano nel
   sacchetto con il loro umore, e si tagliano a tempo di musica.

     VisualAscii.lista            le voci (n: 'a:nome', nome, umore, durata)
     VisualAscii.e(n)             e' una visual in simboli?
     VisualAscii.prepara(n)       la scarica (una volta sola)
     VisualAscii.tela(n, t, W, H, seme)
                                  il fotogramma al tempo t (secondi dall'inizio
                                  dell'inquadratura) su una tela W x H; null se non e' pronta
   ============================================================ */
(function () {
  var BASE = (function () { var s = document.currentScript && document.currentScript.src; return s ? s.replace(/[^/]*$/, '') : ''; })();
  var lista = (window.VISUAL_ASCII || []).slice();
  var per = {}; lista.forEach(function (v) { per[v.n] = v; });
  var dati = {}, attesa = {};
  var ROSSO = '#e8231c';

  function apri(buf) {
    var b = new Uint8Array(buf);
    // gzip vero (1f 8b): si apre qui; se il server l'ha gia' aperto, e' gia' testo
    if (b[0] === 0x1f && b[1] === 0x8b && window.DecompressionStream) {
      return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).text();
    }
    return Promise.resolve(new TextDecoder().decode(b));
  }
  function prepara(n) {
    var v = per[n]; if (!v) return Promise.resolve(null);
    if (dati[n]) return Promise.resolve(dati[n]);
    if (attesa[n]) return attesa[n];
    attesa[n] = fetch(BASE + 'visual/' + v.file).then(function (r) { if (!r.ok) throw new Error(r.status); return r.arrayBuffer(); })
      .then(apri).then(function (t) {
        var d = JSON.parse(t);
        d.righe = d.frames.map(function (f) { return f.split('\n'); });
        d.frames = null;
        dati[n] = d; return d;
      })['catch'](function (e) { attesa[n] = null; console.warn('visual in simboli: non si apre', n, e); return null; });
    return attesa[n];
  }

  var tele = {};
  function tela(n, t, W, H, seme) {
    var d = dati[n]; if (!d) { prepara(n); return null; }
    var c = tele[W + 'x' + H]; if (!c) { c = tele[W + 'x' + H] = document.createElement('canvas'); c.width = W; c.height = H; c._k = ''; }
    var N = d.righe.length;
    // un'inquadratura corta prende un pezzo della scena (da un punto diverso ogni volta), una lunga la ripete
    var da = Math.floor((seme || 0) * Math.max(0, N - 4)), i = (da + Math.floor(Math.max(0, t) * d.fps)) % N;
    var k = n + '|' + i; if (c._k === k) return c; c._k = k;
    var x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    // grande quanto lo schermo: riempie l'altezza, e un poco di piu' se il formato e' piu' largo
    var cw = 0.6, dentro = Math.min(W / (d.cols * cw), H / d.rows), fuori = Math.max(W / (d.cols * cw), H / d.rows);
    var fs = Math.min(fuori, dentro * 1.25);
    var lw = d.cols * cw * fs, lh = d.rows * fs, ox = (W - lw) / 2, oy = (H - lh) / 2;
    x.font = '700 ' + fs.toFixed(2) + 'px "DejaVu Sans Mono", Consolas, Menlo, monospace';
    x.textBaseline = 'top'; x.fillStyle = ROSSO;
    // ogni font ha i caratteri un poco piu' larghi o stretti: si misura e si stringe, cosi' l'immagine non si deforma
    var adv = x.measureText('MMMMMMMMMM').width / 10, sx = adv > 0 ? (cw * fs) / adv : 1;
    x.save(); x.translate(ox, oy); x.scale(sx, 1);
    var R = d.righe[i];
    for (var r = 0; r < R.length; r++) if (R[r]) x.fillText(R[r], 0, r * fs);
    x.restore();
    return c;
  }

  window.VisualAscii = {
    lista: lista,
    e: function (n) { return typeof n === 'string' && n.indexOf('a:') === 0; },
    prepara: prepara,
    pronta: function (n) { return !!dati[n]; },
    tela: tela
  };
})();
