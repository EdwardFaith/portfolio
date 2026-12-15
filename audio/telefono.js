/* ============================================================
   IL TELEFONO: i comandi del montatore anche dal telefono.
   In fondo a ogni pannello c'e' un QR: lo inquadri col telefono,
   si apre telecomando.html e si collega a questo computer
   (PeerJS: il server pubblico fa solo da centralino, poi
   telefono e computer parlano tra loro direttamente).
   Il telefono riceve l'elenco dei comandi che ci sono adesso
   (sezione, in onda, ripresa, effetti, gif, host, suoni, video)
   e quando tocchi un tasto qui si preme lo stesso tasto.
   ============================================================ */
(function () {
  'use strict';
  var M = window.MONTATORE; if (!M) return;
  var $ = function (i) { return document.getElementById(i); };

  // il codice di questo computer: resta lo stesso, cosi' il QR non cambia
  var cod = '';
  try { cod = localStorage.getItem('montatore-telefono') || ''; } catch (e) { }
  if (!/^[a-z0-9]{8}$/.test(cod)) {
    cod = ''; var a = 'abcdefghijkmnpqrstuvwxyz23456789';
    for (var i = 0; i < 8; i++) cod += a[Math.floor(Math.random() * a.length)];
    try { localStorage.setItem('montatore-telefono', cod); } catch (e) { }
  }
  var ID = 'montatorex-' + cod;
  // la pagina del telefono: dal sito vero (il telefono non vede il localhost del computer)
  var locale = !/^https?:$/.test(location.protocol) || /^(localhost|127\.|192\.168\.|10\.|0\.0\.0\.0)/.test(location.hostname);
  var BASE = locale ? 'https://www.ebmaker.it/audio/' : location.href.replace(/[#?].*$/, '').replace(/[^\/]*$/, '');
  var URL_TEL = BASE + 'telecomando.html#' + cod;

  /* ---------- la scheda col QR, in fondo a ogni pannello ---------- */
  var schede = [];
  function disegnaQR(cv) {
    if (!window.qrcode) return;
    var q = qrcode(0, 'M'); q.addData(URL_TEL); q.make();
    var n = q.getModuleCount(), m = 2, px = Math.floor(176 / (n + m * 2)), lato = px * (n + m * 2);
    cv.width = cv.height = lato;
    var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, lato, lato); x.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect((c + m) * px, (r + m) * px, px, px);
  }
  document.querySelectorAll('.pannello').forEach(function (P) {
    var s = document.createElement('section'); s.className = 'telefono';
    s.innerHTML = '<h4>DAL TELEFONO</h4>' +
      '<div class="tel-riga"><canvas class="tel-qr" width="176" height="176"></canvas>' +
      '<div class="tel-testo"><p>Inquadra il QR con la fotocamera del telefono: si aprono i comandi (sezioni, fuori onda, play, ripresa, effetti, gif, host, video). Il telefono deve avere internet, anche su un\'altra rete.</p>' +
      '<p class="tel-stato">●&nbsp;mi preparo…</p>' +
      '<p class="tel-cod">codice <b>' + cod.toUpperCase() + '</b></p>' +
      '<div class="tel-tasti"><button class="bt tel-copia">copia il link</button><button class="bt tel-nuovo" title="un QR nuovo: chi aveva il vecchio non comanda piu\'">cambia codice</button></div></div></div>';
    P.appendChild(s);
    disegnaQR(s.querySelector('.tel-qr'));
    s.querySelector('.tel-copia').onclick = function () { try { navigator.clipboard.writeText(URL_TEL); this.textContent = 'copiato'; } catch (e) { prompt('il link', URL_TEL); } };
    s.querySelector('.tel-nuovo').onclick = function () { if (!confirm('Cambio il codice? Il telefono collegato si scollega e serve il QR nuovo.')) return; try { localStorage.removeItem('montatore-telefono'); } catch (e) { } location.reload(); };
    schede.push(s);
  });
  function stato(t, ok) { schede.forEach(function (s) { var p = s.querySelector('.tel-stato'); p.innerHTML = '●&nbsp;' + t; p.className = 'tel-stato' + (ok === 1 ? ' ok' : ok === 0 ? ' no' : ''); }); }

  /* ---------- i comandi che si vedono dal telefono ---------- */
  var REG = {}, nReg = 0;
  function chiave(el) { if (!el.dataset.tel) el.dataset.tel = 't' + (++nReg); REG[el.dataset.tel] = el; return el.dataset.tel; }
  function nome(el) {
    var c = el.cloneNode(true);
    c.querySelectorAll('small, i, .num, .liv, .pm, input, select').forEach(function (x) { x.remove(); });
    return (c.textContent || '').replace(/\s+/g, ' ').trim().slice(0, 40);
  }
  function acceso(el) { return el.classList.contains('on') || el.classList.contains('attivo'); }
  function visibile(el) { return !!el && el.isConnected && !el.disabled; }
  function tasto(el, testo, extra) { var o = { k: chiave(el), t: testo || nome(el), on: acceso(el) }; if (el.disabled) o.no = 1; if (extra) for (var q in extra) o[q] = extra[q]; return o; }
  function tutti(sel) { return Array.prototype.slice.call(document.querySelectorAll(sel)); }

  function menu() {
    REG = {};
    var G = [], pan = (document.body.dataset.pannello || 'musica'), off = M.fuoriOnda && M.fuoriOnda();
    var onda = [];
    tutti('#modi button').forEach(function (b) { onda.push(tasto(b, nome(b).replace(/^[^A-Z]+/, ''), { gr: 1 })); });
    var bo = $('b-off'); if (bo) onda.push(tasto(bo, off ? '● TORNA IN ONDA' : '⏻ FUORI ONDA', { on: off, rosso: 1, largo: 1 }));
    var pl = $('play'); if (pl) onda.push(tasto(pl, nome(pl) || 'play', { largo: 1 }));
    var bi = $('b-inizio'); if (bi && pan === 'musica') onda.push(tasto(bi, '⏮ dall\'inizio'));
    G.push({ t: 'IN ONDA', b: onda });
    // il secondo schermo (il proiettore): aprirlo e chiuderlo, togliere il link che ci sta sopra
    var sec = [], bu = $('b-uscita');
    if (bu) { var ap = bu.classList.contains('on'); sec.push(tasto(bu, ap ? '⧉ chiudi il secondo schermo' : '⧉ apri il secondo schermo', { on: ap, largo: 1 })); }
    var oc = $('o-chiudi'); if (oc) sec.push(tasto(oc, 'togli il link dal secondo schermo'));
    if (sec.length) G.push({ t: 'IL SECONDO SCHERMO', b: sec });

    var P = $('p-' + pan); if (!P) return { G: G };
    var rip = tutti('#p-' + pan + ' .ripresa button'); if (rip.length) G.push({ t: 'LA RIPRESA', b: rip.map(function (b) { return tasto(b); }) });
    if (pan === 'musica') {
      var rg = tutti('#regia2 button'); if (rg.length) G.push({ t: 'LA REGIA', b: rg.map(function (b) { return tasto(b, (b.querySelector('b') || b).textContent); }) });
      var fx = tutti('#fxl-pad .pad-fx').map(function (p) { return tasto(p, (p.querySelector('.testa b') || p).textContent, { pad: 1 }); });
      var sp = $('fxl-spegni'); if (sp) fx.push(tasto(sp, '■ spegni tutti'));
      if (fx.length) G.push({ t: 'GLI EFFETTI', b: fx });
      var mx = tutti('#vs-mix button'); if (mx.length) G.push({ t: 'DISEGNI E SIMBOLI', b: mx.map(function (b) { return tasto(b); }) });
    }
    if (pan === 'voce') {
      var hp = $('h-play'); if (hp && hp.isConnected) {
        var S = M.host && M.host.stato ? M.host.stato() : {};
        var hb = [tasto(hp, S.suona ? '❚❚ host' : '▶ host', { on: !!S.suona })];
        tutti('.host [data-v]').forEach(function (b) { hb.push(tasto(b, b.dataset.v === '-' ? 'volume −' : 'volume +')); });
        G.push({ t: 'LA MUSICA DELLA HOST', b: hb });
      }
      var gif = tutti('#gif3 button'); if (gif.length) G.push({ t: 'LE GIF', b: gif.map(function (b) { return tasto(b); }) });
      var su = tutti('#pad button'); var st = $('s-stop'); if (st) su.push(st);
      if (su.length) G.push({ t: 'I SUONI', b: su.map(function (b) { return tasto(b); }) });
    }
    // i video: da ogni sezione (si mandano sopra a quello che c'e')
    var vid = [];
    var oo = $('onda-ora');
    if (oo && oo.classList.contains('on')) tutti('#onda-ora button').forEach(function (b) { vid.push(tasto(b, nome(b), { rosso: !!b.dataset.x })); });
    tutti('#scaletta .voce-o').forEach(function (r) {
      var n = (r.querySelector('b') || r).textContent.replace(/^\S+\s·\s|^\S+\s/, '');
      tutti_in(r, '.tasti button').forEach(function (b) {
        if (!/^(schermo|pieno|apri)$/.test(b.textContent)) return;
        vid.push(tasto(b, n.slice(0, 28) + ' · ' + b.textContent, { largo: 1 }));
      });
    });
    if (vid.length) G.push({ t: 'I VIDEO', b: vid });
    return { G: G };
  }
  function tutti_in(r, sel) { return Array.prototype.slice.call(r.querySelectorAll(sel)); }

  // premere un tasto come se fosse qui (i pad degli effetti vogliono il dito giu' e su)
  function premi(k) {
    var el = REG[k] || document.querySelector('[data-tel="' + k + '"]'); if (!visibile(el)) return;
    if (el.classList.contains('pad-fx')) {
      var t = el.querySelector('.testa'), o = { bubbles: true, pointerId: 77, isPrimary: true };
      try { t.dispatchEvent(new PointerEvent('pointerdown', o)); el.dispatchEvent(new PointerEvent('pointerup', o)); } catch (e) { }
      return;
    }
    el.click();
  }

  /* ---------- il collegamento ---------- */
  var conn = [], peer = null, prova = 0, ultimo = '';
  function testa() {
    var tr = M.traccia && M.traccia(), m = M.modo && M.modo();
    return { off: !!(M.fuoriOnda && M.fuoriOnda()), pan: document.body.dataset.pannello || '', tr: tr && tr.nome || '', tc: ($('tc') || {}).firstChild ? $('tc').firstChild.textContent.trim() : '' , modo: m };
  }
  function manda(forza) {
    if (!conn.length) return;
    var d = { menu: menu(), testa: testa() }, s = JSON.stringify(d);
    if (s === ultimo && !forza) return; ultimo = s;
    conn.forEach(function (c) { try { if (c.open) c.send(s); } catch (e) { } });
  }
  function conta() { conn = conn.filter(function (c) { return c.open; }); stato(conn.length ? 'collegato: ' + conn.length + (conn.length > 1 ? ' telefoni' : ' telefono') : 'pronto, aspetto il telefono', 1); }
  function accendi() {
    if (!window.Peer) { stato('il telecomando non si carica (manca internet?)', 0); return; }
    try { if (peer) peer.destroy(); } catch (e) { }
    stato('mi collego…');
    peer = new Peer(ID, { debug: 0 });
    peer.on('open', function () { prova = 0; conta(); });
    peer.on('connection', function (c) {
      c.on('open', function () { conn.push(c); conta(); ultimo = ''; manda(true); });
      c.on('data', function (d) {
        try { d = typeof d === 'string' ? JSON.parse(d) : d; } catch (e) { return; }
        if (d && d.tap) { premi(d.tap); setTimeout(function () { manda(); }, 80); setTimeout(function () { manda(); }, 400); }
        if (d && d.ciao) manda(true);
      });
      c.on('close', function () { conn = conn.filter(function (x) { return x !== c; }); conta(); });
      c.on('error', function () { conn = conn.filter(function (x) { return x !== c; }); conta(); });
    });
    var mio = peer;
    peer.on('disconnected', function () {
      if (mio !== peer || mio.destroyed) return;
      stato('riconnetto…');
      setTimeout(function () { if (mio === peer && !mio.destroyed && mio.disconnected) { try { mio.reconnect(); } catch (e) { } } }, Math.min(30000, 3000 * (++prova)));
    });
    peer.on('error', function (e) {
      var t = e && e.type;
      if (t === 'unavailable-id') stato('questo codice e\' gia\' aperto in un\'altra finestra', 0);
      else { stato('non collegato (' + (t || 'errore') + '), riprovo…', 0); }
      // la rete o il centralino: si ricomincia da capo, sempre piu' piano (e smette dopo un po': c'e' il tasto per riprovare)
      if (/network|server-error|socket-error|socket-closed/.test(t || '') && mio === peer) {
        try { mio.destroy(); } catch (er) { }
        if (prova++ < 12) setTimeout(function () { if (mio === peer) accendi(); }, Math.min(60000, 3000 * prova));
        else stato('non collegato: controlla internet e ricarica la pagina', 0);
      }
    });
  }
  setInterval(function () { manda(); }, 500);
  // parte quando la pagina e' pronta (non blocca niente se il centralino non risponde)
  setTimeout(accendi, 800);
  addEventListener('beforeunload', function () { try { peer && peer.destroy(); } catch (e) { } });
  M.telefono = { url: URL_TEL, codice: cod, menu: menu, premi: premi };
})();
