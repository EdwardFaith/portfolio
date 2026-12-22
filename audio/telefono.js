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
      '<div class="tel-testo"><p>Inquadra il QR con la fotocamera del telefono: si aprono tutti i comandi del pannello che hai aperto (e del secondo schermo). Il telefono deve avere internet, anche su un\'altra rete.</p>' +
      '<p class="tel-stato">●&nbsp;disattivato</p>' +
      '<p class="tel-cod">codice <b>' + cod.toUpperCase() + '</b></p>' +
      '<div class="tel-tasti"><button class="bt tel-avvia">attiva telecomando</button><button class="bt tel-copia">copia il link</button><button class="bt tel-nuovo" title="un QR nuovo: chi aveva il vecchio non comanda piu\'">cambia codice</button></div></div></div>';
    P.appendChild(s);
    disegnaQR(s.querySelector('.tel-qr'));
    s.querySelector('.tel-avvia').onclick = function () {
      if (window.Consenso) window.Consenso.accetta('telecomando');   // vale anche per le prossime volte (parte dall'evento)
      parti();
    };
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
    var G = [], pan = (document.body.dataset.pannello || 'musica'), off = M.fuoriOnda && M.fuoriOnda(), usati = new Set();
    var T = function (el, t, x) { usati.add(el); return tasto(el, t, x); };
    var onda = [];
    tutti('#modi button').forEach(function (b) { onda.push(T(b, nome(b).replace(/^[^A-Z]+/, ''), { gr: 1 })); });
    var bo = $('b-off'); if (bo) onda.push(T(bo, off ? '● TORNA IN ONDA' : '⏻ FUORI ONDA', { on: off, rosso: 1, largo: 1 }));
    var pl = $('play'); if (pl) onda.push(T(pl, nome(pl) || 'play', { largo: 1 }));
    var bi = $('b-inizio'); if (bi && pan === 'musica') onda.push(T(bi, '⏮ dall\'inizio'));
    var rc = $('rec'); if (rc) onda.push(T(rc, rc.classList.contains('on') ? '■ ferma la registrazione' : '● registra'));
    var pn = $('pieno'); if (pn) onda.push(T(pn, document.body.classList.contains('pieno') ? '⛶ esci dallo schermo intero' : '⛶ schermo intero', { on: document.body.classList.contains('pieno') }));
    var fo = $('formato'); if (fo) onda.push(controllo(fo, 'formato', usati));
    G.push({ t: 'IN ONDA', b: onda, ap: 1 });
    // i video che stanno andando adesso (la pausa, il via)
    var oo = $('onda-ora'), vid = [];
    if (oo && oo.classList.contains('on')) tutti('#onda-ora button').forEach(function (b) { vid.push(T(b, nome(b), { rosso: !!b.dataset.x })); });
    if (vid.length) G.push({ t: 'IL VIDEO IN ONDA', b: vid, ap: 1 });
    // il secondo schermo (il proiettore): aprirlo e chiuderlo, togliere il link che ci sta sopra
    var sec = [], bu = $('b-uscita');
    if (bu) { var ap = bu.classList.contains('on'); sec.push(T(bu, ap ? '⧉ chiudi il secondo schermo' : '⧉ apri il secondo schermo', { on: ap, largo: 1 })); }
    var oc = $('o-chiudi'); if (oc && pan !== 'video') sec.push(T(oc, 'togli il link dal secondo schermo'));
    if (sec.length) G.push({ t: 'IL SECONDO SCHERMO', b: sec, ap: 1 });
    // tutto il pannello di adesso, con i suoi titoli: ogni tasto, interruttore, cursore e menu
    var P = $('p-' + pan); if (P) pannello(P, G, usati);
    return { G: G };
  }
  // il titolo di un comando: il primo titolo che lo precede (senza uscire dalla sua tendina)
  function pannello(P, G, usati) {
    var gr = null, titoli = [], per = {};
    var w = document.createTreeWalker(P, NodeFilter.SHOW_ELEMENT, { acceptNode: function (n) { return n.closest('.telefono') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT; } });
    var n;
    while ((n = w.nextNode())) {
      if (/^(H3|H4|SUMMARY)$/.test(n.tagName)) { titoli.push({ t: titolo(n), d: n.closest('details') }); continue; }
      var el = null, o = null;
      if (n.classList.contains('pad-fx')) { el = n; o = tasto(n, (n.querySelector('.testa b') || n).textContent, { pad: 1 }); }
      else if (/^(BUTTON|INPUT|SELECT)$/.test(n.tagName) && !n.closest('.pad-fx .testa')) { el = n; if (usati.has(n) || n.type === 'file' || n.type === 'hidden') continue; o = n.tagName === 'BUTTON' ? tasto(n, conContesto(n)) : controllo(n, null, usati); }
      if (!o) continue;
      usati.add(el);
      var t = 'COMANDI';
      for (var i = titoli.length - 1; i >= 0; i--) if (!titoli[i].d || titoli[i].d.contains(n)) { t = titoli[i].t; break; }
      if (!per[t]) { per[t] = { t: t, b: [] }; G.push(per[t]); }
      per[t].b.push(o);
    }
    // le prime sezioni del pannello aperte, le altre chiuse (sul telefono si aprono toccando il titolo)
    var k = 0; G.forEach(function (g) { if (g.ap === undefined && per[g.t] === g) g.ap = k++ < 2 ? 1 : 0; });
  }
  function titolo(h) { var c = h.cloneNode(true); c.querySelectorAll('small, button, input, select, i').forEach(function (x) { x.remove(); }); return (c.textContent || '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 40) || 'COMANDI'; }
  // i tasti corti (+, −, ✕, ▶ ora…) prendono il nome della riga dove stanno
  function conContesto(b) {
    var t = nome(b) || b.title || '·';
    if (t.length > 8) return t;
    var p = b.parentElement;
    for (var i = 0; i < 4 && p; i++, p = p.parentElement) {
      var c = p.cloneNode(true); c.querySelectorAll('button, input, select, small, .num, .liv').forEach(function (x) { x.remove(); });
      var s = (c.textContent || '').replace(/\s+/g, ' ').trim();
      if (s && s.length < 60) return s.replace(/^[▶︎\s]*YT\s·\s/, '').slice(0, 30) + ' · ' + t;
      if (s) break;
    }
    return b.title ? b.title.slice(0, 30) + ' · ' + t : t;
  }
  // l'etichetta di un cursore, un interruttore, un menu, un campo di testo
  function etichetta(el) {
    var l = el.closest('label');
    if (l) { var c = l.cloneNode(true); c.querySelectorAll('input, select, button, .num').forEach(function (x) { x.remove(); }); var s = c.textContent.replace(/\s+/g, ' ').trim(); if (s) return s.slice(0, 36); }
    if (el.id) { var f = document.querySelector('label[for="' + el.id + '"]'); if (f && f.textContent.trim()) return f.textContent.trim().slice(0, 36); }
    if (el.title) return el.title.slice(0, 36);
    if (el.getAttribute('aria-label')) return el.getAttribute('aria-label').slice(0, 36);
    if (el.placeholder) return el.placeholder.slice(0, 36);
    var p = el.previousElementSibling; while (p && /^(BUTTON|INPUT|SELECT)$/.test(p.tagName)) p = p.previousElementSibling;
    if (p && p.textContent.trim().length > 1 && p.textContent.trim().length < 30) return p.textContent.trim();
    var q = el.parentElement && el.parentElement.closest('div, li, section');
    if (q) { var cc = q.cloneNode(true); cc.querySelectorAll('input, select, button, .num').forEach(function (x) { x.remove(); }); var ss = cc.textContent.replace(/\s+/g, ' ').trim(); if (ss && ss.length < 50) return ss.slice(0, 36); }
    return el.type === 'range' ? 'livello' : 'scegli';
  }
  function controllo(el, testo, usati) {
    usati.add(el);
    var o = { k: chiave(el), t: testo || etichetta(el) };
    if (el.disabled) o.no = 1;
    if (el.tagName === 'SELECT') { o.y = 's'; o.v = el.value; o.op = Array.prototype.map.call(el.options, function (x) { return [x.value, x.textContent.trim().slice(0, 40)]; }); }
    else if (el.type === 'checkbox' || el.type === 'radio') { o.y = 'c'; o.on = !!el.checked; }
    else if (el.type === 'range') { o.y = 'r'; o.v = +el.value; o.mi = +(el.min || 0); o.ma = +(el.max || 100); o.st = el.step === 'any' ? 'any' : +(el.step || 1); o.largo = 1; }
    else { o.y = 't'; o.v = el.value || ''; o.ph = el.placeholder || o.t; o.largo = 1; }
    return o;
  }
  // dal telefono: un valore nuovo per un cursore, un menu, un campo
  function metti(k, v) {
    var el = REG[k] || document.querySelector('[data-tel="' + k + '"]'); if (!visibile(el)) return;
    if (el.type === 'checkbox' || el.type === 'radio') { if (!!v !== el.checked) el.click(); return; }
    el.value = v;
    el.dispatchEvent(new Event('input', { bubbles: true }));
    el.dispatchEvent(new Event('change', { bubbles: true }));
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
        if (d && d.set) { metti(d.set, d.v); setTimeout(function () { manda(); }, 120); }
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
  // solo se il telecomando e' stato accettato nel consenso (preferenze.js), o col tasto «attiva telecomando»
  var partito = false;
  function parti() {
    if (partito) return; partito = true;
    schede.forEach(function (el) { el.querySelector('.tel-avvia').hidden = true; });
    accendi();
  }
  function seSi() { if (window.Consenso && window.Consenso.si('telecomando')) parti(); }
  setTimeout(seSi, 800);
  addEventListener('consenso', seSi);
  addEventListener('beforeunload', function () { try { peer && peer.destroy(); } catch (e) { } });
  M.telefono = { url: URL_TEL, codice: cod, menu: menu, premi: premi, metti: metti };
})();
