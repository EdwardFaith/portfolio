/* ============================================================
   LE VISUAL IN SIMBOLI: video diventati caratteri (! ? ' , . : @ # ...).
   Le fa tools/visual-ascii/converti.py, che le mette in audio/visual/
   (un .json.gz per scena, e indice.js con la lista).
   Il montatore le monta come i disegni di liminal.exe: entrano nel
   sacchetto con il loro umore, e si tagliano a tempo di musica.

     VisualAscii.lista            le voci (n: 'a:nome', nome, umore, durata)
     VisualAscii.e(n)             e' una visual in simboli?
     VisualAscii.prepara(n)       la scarica (una volta sola)
     VisualAscii.scarica(cb)      le scarica TUTTE nel browser (una volta sola): dopo si aprono da li',
                                  senza riscaricarle; cb(fatte, totale, kb) mentre scarica
     VisualAscii.svuota()         toglie dal browser quelle scaricate
     VisualAscii.salvate()        Promise: quante sono gia' nel browser (e quante sono nuove o cambiate)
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
  /* ---- il magazzino nel browser (Cache Storage): una visual scaricata resta li', anche chiudendo il sito.
     L'indirizzo porta la firma del file: se la visual cambia, la firma cambia e si riscarica solo quella ---- */
  var MAG = 'montatore-visual-simboli';
  var haMag = typeof caches !== 'undefined' && location.protocol !== 'file:';
  function url(v) { return BASE + 'visual/' + v.file + (v.firma ? '?v=' + v.firma : ''); }
  function prendi(v) {
    var u = url(v);
    var dalMag = haMag ? caches.open(MAG).then(function (c) { return c.match(u); })['catch'](function () { return null; }) : Promise.resolve(null);
    return dalMag.then(function (r) {
      if (r) return r.arrayBuffer();
      return fetch(u).then(function (r2) { if (!r2.ok) throw new Error(r2.status); return r2.arrayBuffer(); });
    });
  }
  function salvate() {
    if (!haMag) return Promise.resolve({ si: 0, tot: lista.length, kb: 0, kbTot: totKb(), possibile: false });
    return caches.open(MAG).then(function (c) { return c.keys(); }).then(function (ks) {
      var ci = {}; ks.forEach(function (k) { ci[k.url] = 1; });
      var si = 0, kb = 0;
      lista.forEach(function (v) { if (ci[new URL(url(v), location.href).href]) { si++; kb += v.kb || 0; } });
      return { si: si, tot: lista.length, kb: kb, kbTot: totKb(), possibile: true };
    })['catch'](function () { return { si: 0, tot: lista.length, kb: 0, kbTot: totKb(), possibile: false }; });
  }
  function totKb() { return lista.reduce(function (a, v) { return a + (v.kb || 0); }, 0); }
  function scarica(cb) {
    if (!haMag) return Promise.reject(new Error('qui il browser non puo\' salvarle (apri il sito da internet o da localhost)'));
    try { navigator.storage && navigator.storage.persist && navigator.storage.persist(); } catch (e) { }
    return caches.open(MAG).then(function (c) {
      return c.keys().then(function (ks) {
        var buone = {}; lista.forEach(function (v) { buone[new URL(url(v), location.href).href] = v; });
        var gia = {}, via = [];
        ks.forEach(function (k) { if (buone[k.url]) gia[k.url] = 1; else via.push(c['delete'](k)); });   // le vecchie versioni si buttano
        var manca = lista.filter(function (v) { return !gia[new URL(url(v), location.href).href]; });
        var fatte = lista.length - manca.length, i = 0, preso = {}, kbDaFare = manca.reduce(function (a, v) { return a + (v.kb || 0); }, 0);
        function avanza(v, kbV) {
          if (v) preso[v.n] = kbV;
          var kb = 0; for (var k in preso) kb += preso[k];
          cb && cb({ fatte: fatte, tot: lista.length, kb: kb, kbTot: kbDaFare, pct: kbDaFare ? Math.min(100, 100 * kb / kbDaFare) : 100, v: v, kbV: kbV });
        }
        avanza(null, 0);
        function prossima() {   // due alla volta: veloce, ma senza intasare la rete
          if (i >= manca.length) return Promise.resolve();
          var v = manca[i++], u = url(v);
          return fetch(u).then(function (r) {
            if (!r.ok) throw new Error(v.nome + ': ' + r.status);
            if (!r.body || !r.body.getReader) return r.arrayBuffer();
            var rd = r.body.getReader(), pezzi = [], n = 0;   // si legge a pezzi, per sapere quanto e' arrivato
            function leggi() { return rd.read().then(function (x) { if (x.done) return; pezzi.push(x.value); n += x.value.length; avanza(v, n / 1024); return leggi(); }); }
            return leggi().then(function () { return new Blob(pezzi).arrayBuffer(); });
          }).then(function (buf) {
            return c.put(u, new Response(buf, { headers: { 'Content-Type': 'application/gzip' } }));
          }).then(function () { fatte++; segnaArrivo(v.n); avanza(v, v.kb || 0); }).then(prossima);
        }
        return Promise.all(via).then(function () { return Promise.all([prossima(), prossima()]); })
          .then(function () { return { fatte: fatte, tot: lista.length }; });
      });
    });
  }
  function svuota() { arrivi = {}; salvaArrivi(); return haMag ? caches['delete'](MAG) : Promise.resolve(false); }
  // quando e' arrivata ogni visual nel browser
  var arrivi = {}; try { arrivi = JSON.parse(localStorage.getItem('montatore-visual-arrivo') || '{}'); } catch (e) { arrivi = {}; }
  function salvaArrivi() { try { localStorage.setItem('montatore-visual-arrivo', JSON.stringify(arrivi)); } catch (e) { } }
  function segnaArrivo(n) { arrivi[n] = Date.now(); salvaArrivi(); }
  // lo stato di ognuna: 'browser' (scaricata), 'aperta' (gia' pronta per il montaggio), 'no'
  function stati() {
    var base = haMag ? caches.open(MAG).then(function (c) { return c.keys(); })['catch'](function () { return []; }) : Promise.resolve([]);
    return base.then(function (ks) {
      var ci = {}; ks.forEach(function (k) { ci[k.url] = 1; });
      return lista.map(function (v) {
        var dentro = !!ci[new URL(url(v), location.href).href];
        return { n: v.n, nome: v.nome, kb: v.kb || 0, durata: v.durata, umore: v.umore, browser: dentro, aperta: !!dati[v.n], arrivo: dentro ? arrivi[v.n] || null : null };
      });
    });
  }

  function prepara(n) {
    var v = per[n]; if (!v) return Promise.resolve(null);
    if (dati[n]) return Promise.resolve(dati[n]);
    if (attesa[n]) return attesa[n];
    attesa[n] = prendi(v)
      .then(apri).then(function (t) {
        var d = JSON.parse(t);
        d.righe = d.frames.map(function (f) { return f.split('\n'); });
        d.frames = null;
        dati[n] = d; return d;
      })['catch'](function (e) { attesa[n] = null; console.warn('visual in simboli: non si apre', n, e); return null; });
    return attesa[n];
  }

  /* I COLORI: ogni inquadratura ha la sua tavolozza (rosso, bianco, grigio, bianco e nero, rosso con le luci bianche).
     Si sceglie dal nome della visual e dal momento del taglio: la stessa visual torna ogni volta in un colore diverso */
  var TAVOLOZZE = [
    { nome: 'rosso', peso: 3, fondo: '#000', toni: ['#e8231c'] },
    { nome: 'bianco', peso: 2, fondo: '#000', toni: ['#efe9e2'] },
    { nome: 'grigio', peso: 1.5, fondo: '#000', toni: ['#8f8a86'] },
    { nome: 'bianco e nero', peso: 2, fondo: '#000', toni: ['#4a4745', '#a29d98', '#ffffff'] },
    { nome: 'rosso e bianco', peso: 1.5, fondo: '#000', toni: ['#e8231c', '#f4eee8'] }
  ];
  var PESO_TOT = TAVOLOZZE.reduce(function (a, p) { return a + p.peso; }, 0);
  function hash(t) { var h = 2166136261; for (var k = 0; k < t.length; k++) { h ^= t.charCodeAt(k); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }
  var FORZATA = null;   // VisualAscii.colore('rosso') la fissa per tutte; null = variano
  function tavolozza(n, seme) {
    if (FORZATA) for (var f = 0; f < TAVOLOZZE.length; f++) if (TAVOLOZZE[f].nome === FORZATA) return TAVOLOZZE[f];
    var u = hash(n + '|' + Math.round((seme || 0) * 1e6)) * PESO_TOT;
    for (var k = 0; k < TAVOLOZZE.length; k++) { u -= TAVOLOZZE[k].peso; if (u <= 0) return TAVOLOZZE[k]; }
    return TAVOLOZZE[0];
  }
  // i caratteri per peso: leggeri, medi, pieni (gli altri diventano spazi, cosi' ogni tono si scrive in una passata)
  var LEGGERI = " .'`,:;!i?I1l7)(/\\|", PIENI = "*#MW&8%B@$0OQZmwqpdbkhao";
  function classe(ch) { return LEGGERI.indexOf(ch) >= 0 ? 0 : PIENI.indexOf(ch) >= 0 ? 2 : 1; }
  function toni(d, i) {
    d.toni = d.toni || {}; if (d.toni[i]) return d.toni[i];
    var R = d.righe[i], T = [[], [], [], []];
    for (var r = 0; r < R.length; r++) {
      var a = '', b = '', c = '', e = '', riga = R[r];
      for (var k = 0; k < riga.length; k++) {
        var ch = riga[k], q = ch === ' ' ? -1 : classe(ch);
        a += q === 0 ? ch : ' '; b += q === 1 ? ch : ' '; c += q === 2 ? ch : ' '; e += q === 0 || q === 1 ? ch : ' ';
      }
      T[0].push(a); T[1].push(b); T[2].push(c); T[3].push(e);   // 3 = leggeri + medi insieme (per le tavolozze a due toni)
    }
    return (d.toni[i] = T);
  }

  var tele = {};
  function tela(n, t, W, H, seme) {
    var d = dati[n]; if (!d) { prepara(n); return null; }
    var c = tele[W + 'x' + H]; if (!c) { c = tele[W + 'x' + H] = document.createElement('canvas'); c.width = W; c.height = H; c._k = ''; }
    var N = d.righe.length;
    // un'inquadratura corta prende un pezzo della scena (da un punto diverso ogni volta), una lunga la ripete
    var da = Math.floor((seme || 0) * Math.max(0, N - 4)), i = (da + Math.floor(Math.max(0, t) * d.fps)) % N;
    var k = n + '|' + i + '|' + (seme || 0); if (c._k === k) return c; c._k = k;
    var x = c.getContext('2d');
    x.fillStyle = '#000'; x.fillRect(0, 0, W, H);
    // grande quanto lo schermo: riempie l'altezza, e un poco di piu' se il formato e' piu' largo
    var cw = 0.6, dentro = Math.min(W / (d.cols * cw), H / d.rows), fuori = Math.max(W / (d.cols * cw), H / d.rows);
    var fs = Math.min(fuori, dentro * 1.25);
    var lw = d.cols * cw * fs, lh = d.rows * fs, ox = (W - lw) / 2, oy = (H - lh) / 2;
    x.font = '700 ' + fs.toFixed(2) + 'px "DejaVu Sans Mono", Consolas, Menlo, monospace';
    x.textBaseline = 'top';
    // ogni font ha i caratteri un poco piu' larghi o stretti: si misura e si stringe, cosi' l'immagine non si deforma
    var adv = x.measureText('MMMMMMMMMM').width / 10, sx = adv > 0 ? (cw * fs) / adv : 1;
    var P = tavolozza(n, seme);
    if (P.fondo !== '#000') { x.fillStyle = P.fondo; x.fillRect(0, 0, W, H); }
    x.save(); x.translate(ox, oy); x.scale(sx, 1);
    var R = d.righe[i];
    if (P.toni.length === 1) {
      x.fillStyle = P.toni[0];
      for (var r = 0; r < R.length; r++) if (R[r]) x.fillText(R[r], 0, r * fs);
    } else {
      // piu' toni: i caratteri leggeri, medi e pieni hanno ognuno il suo colore (una passata per tono)
      var T = toni(d, i);
      for (var q = 0; q < P.toni.length; q++) {
        if (!P.toni[q]) continue;
        x.fillStyle = P.toni[q]; var Rq = T[P.toni.length === 2 ? (q ? 2 : 3) : q];
        for (var r2 = 0; r2 < Rq.length; r2++) if (Rq[r2]) x.fillText(Rq[r2], 0, r2 * fs);
      }
    }
    x.restore();
    return c;
  }

  window.VisualAscii = {
    lista: lista,
    e: function (n) { return typeof n === 'string' && n.indexOf('a:') === 0; },
    prepara: prepara,
    scarica: scarica, svuota: svuota, salvate: salvate, stati: stati, kbTotali: totKb,
    pronta: function (n) { return !!dati[n]; },
    tela: tela,
    colori: TAVOLOZZE.map(function (p) { return p.nome; }),
    colore: function (v) { if (v !== undefined) { FORZATA = v || null; for (var q in tele) tele[q]._k = ''; } return FORZATA; }
  };
})();
