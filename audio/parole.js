/* ============================================================
   LE PAROLE — il testo della canzone dentro il montaggio.
   1 · Da dove: dai dati del file (i brani di Suno e molti mp3 hanno il
       testo dentro: il tag USLT o "lyrics"), oppure incollato a mano.
   2 · A tempo: le righe si mettono sulle frasi della voce trovate dagli
       strumenti (dove canta e dove tace). Se le frasi sono piu' delle
       righe, si uniscono quelle piu' vicine; se sono meno, si spezzano
       le piu' lunghe. Ogni riga si puo' poi spostare a mano nella timeline.
   3 · Le parole chiave scelgono il disegno: "spider" chiama il ragno,
       "rabbit" il coniglio, "bones" le ossa, "sun" Icaro, ecc.
   4 · A schermo: il terminale di liminal.exe, le righe che si scrivono
       a macchina, le parole chiave in rosso, le ultime quattro restano.
   ============================================================ */
(function () {
  'use strict';
  /* ---------- 1 · il testo dentro il file (ID3) ---------- */
  function dec(b, enc) {
    try {
      if (enc === 0) return new TextDecoder('latin1').decode(b);
      if (enc === 1) return new TextDecoder(b[0] === 0xFE ? 'utf-16be' : 'utf-16le').decode(b.subarray(2));
      if (enc === 2) return new TextDecoder('utf-16be').decode(b);
      return new TextDecoder('utf-8').decode(b);
    } catch (e) { return ''; }
  }
  function fineStringa(b, i, enc) { if (enc === 1 || enc === 2) { while (i + 1 < b.length && (b[i] || b[i + 1])) i += 2; return i + 2; } while (i < b.length && b[i]) i++; return i + 1; }
  function leggiID3(ab) {
    var b = new Uint8Array(ab), out = { testo: '', titolo: '' };
    if (b.length < 10 || b[0] !== 0x49 || b[1] !== 0x44 || b[2] !== 0x33) return out;
    var ver = b[3], size = (b[6] << 21) | (b[7] << 14) | (b[8] << 7) | b[9], i = 10, end = Math.min(b.length, 10 + size);
    if (b[5] & 0x40) { var ex = ver === 4 ? ((b[10] << 21) | (b[11] << 14) | (b[12] << 7) | b[13]) : ((b[10] << 24) | (b[11] << 16) | (b[12] << 8) | b[13]) + 4; i += ex; }
    while (i + 10 <= end) {
      var id = String.fromCharCode(b[i], b[i + 1], b[i + 2], b[i + 3]);
      if (!/^[A-Z0-9]{4}$/.test(id)) break;
      var fs = ver === 4 ? ((b[i + 4] << 21) | (b[i + 5] << 14) | (b[i + 6] << 7) | b[i + 7]) : ((b[i + 4] << 24) | (b[i + 5] << 16) | (b[i + 6] << 8) | b[i + 7]);
      var d = b.subarray(i + 10, i + 10 + fs), enc = d[0];
      if (id === 'USLT' && d.length > 4) { var j = fineStringa(d, 4, enc); var t = dec(d.subarray(j), enc); if (t.length > out.testo.length) out.testo = t; }
      else if (id === 'TXXX') { var k = fineStringa(d, 1, enc), desc = dec(d.subarray(1, k - (enc === 1 || enc === 2 ? 2 : 1)), enc).toLowerCase(); if (/lyric|testo|unsynced/.test(desc)) { var t2 = dec(d.subarray(k), enc); if (t2.length > out.testo.length) out.testo = t2; } }
      else if (id === 'TIT2') out.titolo = dec(d.subarray(1), enc).replace(/\0/g, '');
      i += 10 + fs;
    }
    out.testo = out.testo.replace(/\0/g, '').replace(/\r/g, '');
    return out;
  }
  // le righe vere: senza i titoli delle parti ([Verse], [Chorus]...), senza le righe vuote
  function righe(testo) { return (testo || '').split('\n').map(function (r) { return r.trim(); }).filter(function (r) { return r && !/^\[.*\]$/.test(r) && !/^\(.*\)$/.test(r); }); }

  /* ---------- 2 · a tempo ---------- */
  function allinea(lista, frasi, dur) {
    if (!lista.length) return [];
    var F = (frasi && frasi.length ? frasi : [[0, dur]]).map(function (f) { return [f[0], f[1]]; });
    while (F.length > lista.length) {   // troppe frasi: si unisce la coppia piu' vicina
      var bi = 0, bg = 1e9; for (var i = 0; i < F.length - 1; i++) { var g = F[i + 1][0] - F[i][1]; if (g < bg) { bg = g; bi = i; } }
      F[bi][1] = F[bi + 1][1]; F.splice(bi + 1, 1);
    }
    while (F.length < lista.length) {   // troppo poche: si spezza la piu' lunga
      var li = 0, ll = -1; for (var j = 0; j < F.length; j++) { var l = F[j][1] - F[j][0]; if (l > ll) { ll = l; li = j; } }
      var mez = (F[li][0] + F[li][1]) / 2; F.splice(li + 1, 0, [mez, F[li][1]]); F[li][1] = mez;
    }
    return lista.map(function (r, i) { return { t: F[i][0], t1: F[i][1], r: r }; });
  }

  /* ---------- 3 · le parole che chiamano i disegni ---------- */
  var CHIAVI = [
    [/spider|ragn|web|tela/i, ['27', '05', '08', '24'], 'ragno'],
    [/rabbit|bunny|conigli|hare/i, ['07', '06', '37', '26', '32'], 'coniglio'],
    [/bone|skull|ossa|osso|teschi|dead|death|morte|morto|grave|tomb/i, ['29', '12'], 'teschio'],
    [/\beye|occhi|look|watch|see\b|guard/i, ['occhio', 'tela', '34'], 'occhio'],
    [/mouth|bocca|eat|mangi|teeth|denti|swallow/i, ['bocca', '33', '13'], null],
    [/sun\b|sole|wing|\bali\b|fly|flying|vola|icar|fall|cade|sky|cielo|heaven/i, ['10', '07', '05'], null],
    [/fire|burn|fuoco|brucia|flame|hell|inferno/i, ['22', '10', '21'], null],
    [/sea\b|ocean|mare|water|acqua|wave|onda|island|isola|shore/i, ['24', '23', '10'], 'lumaca'],
    [/castle|castell|tower|torre|king|re\b|kingdom|regno/i, ['30', '32', '23'], null],
    [/face|faccia|volto|smile|sorrid|laugh|ride|scream|urla|cry|piang/i, ['31', '13', '12'], null],
    [/pain|hurt|dolore|male|blood|sangue|bleed|wound|ferit/i, ['31', '12', '13'], 'cuore'],
    [/pig|maial|bandit|mask|masch|clown/i, ['36', '13', '12'], null],
    [/home|casa|house|door|porta/i, ['porta', '30', '16'], null],
    [/mountain|montagn|hill|collin|high|alto|sacrific|altar|altare|pray|preg|god\b|\bdio\b|church|chiesa|cathedral/i, ['29', '17', '18'], null],
    [/woman|donna|girl|ragazza|she\b|her\b|lei\b|mother|madre|bride/i, ['35', '14', '21', '34'], null],
    [/child|bambin|kid|boy|son\b|figli|baby/i, ['10', '13', '32', '26'], null],
    [/road|strada|trail|sentier|path|walk|cammin|boots|street|via\b/i, ['15', '20', '35', '30'], null],
    [/city|citt|town|ruin|rovin|war\b|guerra/i, ['22', '21', '20'], null],
    [/forest|bosco|tree|alber|wood/i, ['14', '15', '16'], null],
    [/witch|streg|moon|luna|night|notte|dark|buio/i, ['11', '32', '14'], 'falena'],
    [/light|luce|lamp|lampion|candle|torch/i, ['17', '18', '16', '19'], null],
    [/wire|fili|cable|machine|macchin|code|codice|signal|segnale|radio|tv\b|screen|schermo/i, ['34', '16'], null],
    [/snail|lumaca|slow|lento|legs|gambe|lie\b|bugia/i, ['24', '33'], 'lumaca'],
    [/turtle|tartarug|dance|balla|danc/i, ['35'], null],
    [/run\b|runs|corri|escape|scapp|chase/i, ['27', '05', '06'], 'ragno']
  ];
  function chiavi(riga) {
    var sc = [], fig = null, parole = [];
    CHIAVI.forEach(function (c) { if (c[0].test(riga)) { sc = sc.concat(c[1]); if (!fig && c[2]) fig = c[2]; } });
    riga.split(/(\s+|[,.;:!?"'()])/).forEach(function (w) { if (w && CHIAVI.some(function (c) { return c[0].test(w); })) parole.push(w.toLowerCase()); });
    return { scene: sc, figura: fig, parole: parole };
  }

  /* ---------- 4 · a schermo: il terminale ---------- */
  var FONT = 'Consolas,"Lucida Console","DejaVu Sans Mono",monospace';
  function disegna(o, W, H, t, testo) {
    if (!testo || !testo.length) return;
    var vis = []; for (var i = 0; i < testo.length; i++) if (testo[i].t <= t) vis.push(testo[i]);
    vis = vis.slice(-4).filter(function (L) { return t - L.t < 14; }); if (!vis.length) return;
    var k = Math.min(W, H) / 1080, x0 = 84 * k, yb = H - 96 * k, lh = 46 * k;
    o.save(); o.textBaseline = 'alphabetic';
    o.font = '400 ' + (27 * k) + 'px ' + FONT;
    var larga = 0; vis.forEach(function (L) { larga = Math.max(larga, o.measureText(L.r.slice(0, Math.floor((t - L.t) * 34) + 1)).width * (L.titolo ? 1.3 : 1)); });
    var bw = Math.min(W - x0, larga + 80 * k), by = yb - vis.length * lh - 14 * k, bh = vis.length * lh + 44 * k;
    o.fillStyle = 'rgba(5,5,6,0.38)'; o.fillRect(x0 - 24 * k, by, bw, bh);
    o.fillStyle = 'rgba(196,33,28,.6)'; o.fillRect(x0 - 24 * k, by, bw, 1);
    for (var j = 0; j < vis.length; j++) {
      var L = vis[j], eta = t - L.t, ultima = j === vis.length - 1, testa = L.titolo;
      var n = Math.min(L.r.length, Math.floor(eta * (testa ? 22 : 34)) + 1), y = yb - (vis.length - 1 - j) * lh, size = (testa ? 34 : 27) * k;
      o.globalAlpha = ultima ? 1 : Math.max(0.25, 0.75 - (vis.length - 1 - j) * 0.18);
      o.font = (testa ? 700 : 400) + ' ' + size + 'px ' + FONT;
      var x = x0 + (ultima && eta < 0.16 ? (Math.sin(eta * 97) * 11 * k) : 0), scritto = L.r.slice(0, n), pezzi = scritto.split(/(\s+)/);
      if (testa && ultima) { var sh = (3 + 6 * Math.max(0, 1 - eta * 2.5)) * k; o.globalAlpha = 0.55; o.fillStyle = 'rgb(255,0,40)'; o.fillText(scritto, x + sh, y); o.fillStyle = 'rgb(0,220,255)'; o.fillText(scritto, x - sh, y); o.globalAlpha = 1; }
      for (var q = 0; q < pezzi.length; q++) {
        var w = pezzi[q]; if (!w) continue;
        var chiave = CHIAVI.some(function (c) { return c[0].test(w); });
        if (chiave) { o.shadowColor = 'rgba(196,33,28,.8)'; o.shadowBlur = 14 * k; o.fillStyle = '#c4211c'; }
        else o.fillStyle = ultima ? '#e6e0d6' : '#7d8590';
        o.fillText(w, x, y); o.shadowBlur = 0; x += o.measureText(w).width;
      }
      if (ultima && Math.floor(t * 2) % 2 === 0) { o.fillStyle = '#c4211c'; o.fillRect(x + 4 * k, y - size * 0.8, size * 0.55, size * 0.95); }
    }
    o.restore();
  }
  window.Parole = { leggiID3: leggiID3, righe: righe, allinea: allinea, chiavi: chiavi, disegna: disegna };
})();
