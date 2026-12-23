/* ============================================================
   L'EFFETTO CODICE: un'immagine viva (Charles, la sala con l'orchestra) diventa caratteri,
   come le visual in simboli (visual-ascii.js): stessi caratteri, stesso font, stesse tavolozze,
   piu' «a colori» (ogni carattere col colore di quel punto: restano il rosso e gli occhi gialli).
   Si sceglie nelle impostazioni (EFFETTO CODICE: su chi; COLORI DEL CODICE).

     EffettoCodice.su('charles' | 'orchestra' | 'video')   e' acceso per quello?
     EffettoCodice.applica(src, W, H)            una tela W x H con src fatta di caratteri
     EffettoCodice.scelta([nuova])               { dove: 'nessuno'|'charles'|'orchestra'|'tutti', colori, fitto }
   ============================================================ */
(function () {
  var CHIAVE = 'effetto-codice';
  // la stessa rampa di tools/visual-ascii/converti.py, ordinata per quanto inchiostro ha ogni carattere (si misura qui)
  var RAMPA = " .'`,:;!i?I1l7)(/\\|tfjrxnuvczXYUJCLQ0OZmwqpdbkhao*#MW&8%B@$", ORD = null;
  var FONT = '"DejaVu Sans Mono", Consolas, Menlo, monospace';
  var TAV = {
    rosso: ['#e8231c'], bianco: ['#efe9e2'], grigio: ['#8f8a86'],
    'bianco e nero': ['#4a4745', '#a29d98', '#ffffff'], 'rosso e bianco': ['#e8231c', '#f4eee8']
  };
  // su chi: Charles, l'orchestra (la sala), i video e gli spot; ognuno acceso o spento (prima c'era una tendina «dove»)
  var BASE = { charles: true, orchestra: true, video: true, colori: 'veri', fitto: 2 };
  function leggi() {
    var s; try { s = JSON.parse(localStorage.getItem(CHIAVE) || '{}') || {}; } catch (e) { s = {}; }
    if (s.dove && s.charles === undefined) { s.charles = s.dove === 'tutti' || s.dove === 'charles'; s.orchestra = s.dove === 'tutti' || s.dove === 'orchestra'; s.video = s.dove !== 'nessuno'; }
    delete s.dove;
    return Object.assign({}, BASE, s);
  }
  var S = leggi();
  function scelta(n) { if (n) { S = Object.assign(S, n); try { localStorage.setItem(CHIAVE, JSON.stringify(S)); } catch (e) { } } return S; }
  function su(chi) { return !!S[chi]; }

  function ordina() {
    var c = document.createElement('canvas'); c.width = 24; c.height = 32; var x = c.getContext('2d', { willReadFrequently: true });
    x.font = '700 28px ' + FONT; x.textBaseline = 'top';
    var uniche = Array.from(new Set(RAMPA.split(''))), d = {};
    uniche.forEach(function (ch) { x.clearRect(0, 0, 24, 32); x.fillStyle = '#fff'; x.fillText(ch, 2, 1); var p = x.getImageData(0, 0, 24, 32).data, s = 0; for (var i = 3; i < p.length; i += 4) s += p[i]; d[ch] = s; });
    uniche.sort(function (a, b) { return d[a] - d[b]; });
    return uniche.join('');
  }

  var piccola = document.createElement('canvas'), px = piccola.getContext('2d', { willReadFrequently: true }), tele = {};
  var griglia = document.createElement('canvas'), gx = griglia.getContext('2d'), gdati = null;
  function rgb(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }
  function applica(src, W, H, chi) {
    if (!ORD) ORD = ordina();
    W = Math.round(W); H = Math.round(H);
    var kc = (chi || '') + W + 'x' + H;   // una tela per chi la chiede (Charles, la sala, il video): nello stesso fotogramma non si pestano
    var c = tele[kc]; if (!c) { c = tele[kc] = document.createElement('canvas'); c.width = W; c.height = H; }
    var x = c.getContext('2d');
    // le celle: circa 150 colonne su 1280 px (FITTO le cambia), un carattere e' alto 1/0.6 della sua larghezza
    var cols = Math.max(40, Math.round(W / 8.5 * (S.fitto || 1))), cw = W / cols, fs = cw / 0.6, rows = Math.max(10, Math.floor(H / fs));
    var oy = (H - rows * fs) / 2;
    if (piccola.width !== cols || piccola.height !== rows) { piccola.width = cols; piccola.height = rows; }
    px.imageSmoothingEnabled = true; px.imageSmoothingQuality = 'medium';
    px.clearRect(0, 0, cols, rows); px.drawImage(src, 0, 0, cols, rows);
    var D = px.getImageData(0, 0, cols, rows).data, n = cols * rows, L = new Float32Array(n), i;
    // la luce di ogni cella, poi stirata fra il 3% piu' scuro e il 2% piu' chiaro (la faccia si legge anche se l'immagine e' cupa)
    var ist = new Uint32Array(64);
    for (i = 0; i < n; i++) { var l = (D[i * 4] * 0.3 + D[i * 4 + 1] * 0.59 + D[i * 4 + 2] * 0.11) / 255; L[i] = l; ist[Math.min(63, (l * 64) | 0)]++; }
    var acc = 0, lo = 0, hi = 1, k;
    for (k = 0; k < 64; k++) { acc += ist[k]; if (acc > n * 0.03) { lo = k / 64; break; } }
    acc = 0; for (k = 63; k >= 0; k--) { acc += ist[k]; if (acc > n * 0.02) { hi = (k + 1) / 64; break; } }
    var span = Math.max(0.12, hi - lo);
    x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    // veloce: una scritta bianca per riga (tutti i caratteri), poi si colora tutto in un colpo con una griglia di colori
    // (una cella per carattere, ingrandita senza sfumare), e sotto il nero
    x.clearRect(0, 0, W, H);
    x.font = '700 ' + fs.toFixed(2) + 'px ' + FONT; x.textBaseline = 'top';
    var adv = x.measureText('MMMMMMMMMM').width / 10, sx = adv > 0 ? cw / adv : 1;
    var M = ORD.length - 1, veri = S.colori === 'veri' || !TAV[S.colori], toni = TAV[S.colori] ? TAV[S.colori].map(rgb) : null;
    if (griglia.width !== cols || griglia.height !== rows) { griglia.width = cols; griglia.height = rows; gdati = null; }
    if (!gdati) gdati = gx.createImageData(cols, rows);
    var G = gdati.data, riga = new Array(cols);
    x.fillStyle = '#fff';
    x.save(); x.translate(0, oy); x.scale(sx, 1);
    for (var r = 0; r < rows; r++) {
      var piena = false;
      for (var q = 0; q < cols; q++) {
        i = r * cols + q;
        var v = Math.max(0, Math.min(1, (L[i] - lo) / span)); v = Math.max(0, (v - 0.16) / 0.84); v = Math.pow(v, 0.9);   // lo scuro resta vuoto
        var ci = Math.round(v * M);
        riga[q] = ci > 0 ? ORD[ci] : ' '; if (ci > 0) piena = true;
        var R1, G1, B1;
        if (veri) {   // il colore del punto, schiarito a tono pieno (restano il rosso e il giallo degli occhi)
          var R0 = D[i * 4], G0 = D[i * 4 + 1], B0 = D[i * 4 + 2], mx = Math.max(R0, G0, B0, 1), f = (0.45 + 0.55 * v) * 255 / mx;
          R1 = R0 * f; G1 = G0 * f; B1 = B0 * f;
        } else { var tq = toni.length === 1 ? toni[0] : toni[Math.min(toni.length - 1, Math.floor(v * toni.length * 0.999))]; R1 = tq[0]; G1 = tq[1]; B1 = tq[2]; }
        G[i * 4] = R1; G[i * 4 + 1] = G1; G[i * 4 + 2] = B1; G[i * 4 + 3] = 255;
      }
      if (piena) x.fillText(riga.join(''), 0, r * fs);
    }
    x.restore();
    gx.putImageData(gdati, 0, 0);
    x.globalCompositeOperation = 'source-in'; x.imageSmoothingEnabled = false;
    x.drawImage(griglia, 0, oy, cols * cw, rows * fs);
    x.globalCompositeOperation = 'destination-over'; x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    x.globalCompositeOperation = 'source-over'; x.imageSmoothingEnabled = true;
    return c;
  }

  window.EffettoCodice = { su: su, applica: applica, scelta: scelta, tavolozze: ['veri'].concat(Object.keys(TAV)) };
})();
