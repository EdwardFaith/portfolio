/* ============================================================
   IL TELEFONO: il montatore in mano. Telefono e computer sono la
   stessa cosa: quello che tocchi di la' succede qui, quello che
   cambia qui si vede di la'.

   UN TASTO SOLO: «telefono», in alto. Si accende e mostra il QR.
   La prima volta lo inquadri; dalla seconda i due si ritrovano da
   soli (il codice resta sul computer e sul telefono).

   IL COLLEGAMENTO (PeerJS: il server pubblico fa solo da centralino,
   poi i due parlano direttamente):
     · se cade si riprende da solo, senza smettere mai di provare;
     · il gettone e' sempre lo stesso: dopo una chiusura brusca il
       centralino ridà subito il codice a questo computer;
     · con due finestre del montatore ne comanda una sola (Web Locks):
       quando si chiude, passa all'altra.

   L'ELENCO DEI COMANDI NON E' SCRITTO QUI: si legge dalla pagina
   (nomi, valori, minimi e massimi sono quelli dei comandi veri).
   Un comando nuovo nel montatore arriva sul telefono da solo.
   MONTATORE.telefono.confronto() dice se ne manca qualcuno.
   ============================================================ */
(function () {
  'use strict';
  var M = window.MONTATORE; if (!M) return;
  var $ = function (i) { return document.getElementById(i); };
  function leggi(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function salva(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } }
  function aCaso(n) { var a = 'abcdefghijkmnpqrstuvwxyz23456789', b = new Uint8Array(n), s = ''; crypto.getRandomValues(b); for (var i = 0; i < n; i++) s += a[b[i] % a.length]; return s; }

  // il codice di questo computer: resta lo stesso, cosi' il telefono lo ritrova senza rifare il QR
  var cod = leggi('montatore-telefono') || '';
  if (!/^[a-z0-9]{8}$/.test(cod)) { cod = aCaso(8); salva('montatore-telefono', cod); }
  var gettone = leggi('montatore-telefono-gettone') || '';
  if (!gettone) { gettone = aCaso(16); salva('montatore-telefono-gettone', gettone); }
  var ID = 'montatorex-' + cod;
  // la pagina del telefono: dal sito vero (il telefono non vede il localhost del computer)
  var locale = !/^https?:$/.test(location.protocol) || /^(localhost|127\.|192\.168\.|10\.|0\.0\.0\.0)/.test(location.hostname);
  var BASE = locale ? 'https://www.ebmaker.it/audio/' : location.href.replace(/[#?].*$/, '').replace(/[^\/]*$/, '');
  var URL_TEL = BASE + 'telecomando.html#' + cod;

  /* =====================================================================
     1 · L'ELENCO DEI COMANDI, letto dalla pagina
     Ogni voce: k chiave · y tipo · t nome · s spiegazione · on acceso · no spento
       (niente y) tasto     c interruttore   r cursore (v mi ma st)   s menu (v op)
       x testo da scrivere  f file           l riga con i suoi tasti  p pad di un effetto
       v una visual         n una scritta    h un titoletto           m il livello del microfono
     ===================================================================== */
  // quello che resta solo sul computer, e perche'
  var FUORI = [
    ['#imp-x', 'chiude il riquadro sul computer'], ['#imp-apri', 'apre il riquadro sul computer: sul telefono c\'e\' la sezione IMPOSTAZIONI'],
    ['#tel-apri, #tel-fondo *, #tel-clic, #tel-clic *', 'il collegamento stesso'], ['#stile', 'doppione nascosto di LO STILE DEL MONTAGGIO'], ['#d-griglia *', 'doppione nascosto delle visual'], ['.vd-radio .vd-in', 'nascosto anche sul computer: Radio KaOsS sta sempre nella regia'],
    ['.fx-gen button, .host-vol button, .pad-fx .pm button', 'i tasti − e +: sul telefono stanno accanto a ogni cursore']
  ];
  var SCRITTE = '.st, .vs-stato, #sc-stato, #l-stato, .sub-stato, #ev-st, #e-stato, #vd-ora-stato, .vd-ora b';
  var MUTI = '.vs-lista, .vd-aiuto, canvas, svg, #vd-ora-img';
  // i tasti che sul computer sono solo un simbolo
  var NOMI = { '#pieno': '⛶ schermo intero', '#b-inizio': '⏮ dall\'inizio', '#tl-meno': '− allontana', '#tl-piu': '+ avvicina', '#tl-tutta': 'tutta la canzone', '#tl-rigenera': 'rigenera (tiene i bloccati)', '#tl-tutto': 'rigenera tutto', '#l-ingresso': 'quale microfono', '#coda-sel': 'la canzone' };
  var REG = {}, coperti = [];   // chiave -> il comando vero

  function testo(n) {
    var s = '';
    for (var c = n.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) s += c.data;
      else if (c.nodeType === 1 && !/^(SMALL|I|EM|INPUT|SELECT|TEXTAREA|BUTTON|CANVAS|SVG)$/i.test(c.tagName) && !/(^| )(num|liv|pm)( |$)/.test(c.className)) s += ' ' + testo(c);
    }
    return s.replace(/\s+/g, ' ').trim();
  }
  function piccolo(el) { var s = el.querySelector('small'); return s ? s.textContent.replace(/\s+/g, ' ').trim().slice(0, 90) : ''; }
  var tutto = false;   // il confronto guarda anche quello che adesso e' nascosto
  function via(n) { return n.id === 'stile' || n.id === 'd-griglia' || (!tutto && (n.hidden || n.style.display === 'none' || (n.id === 'onda-ora' && !n.classList.contains('on')))); }
  function nudo(t) { return t.replace(/^[●…■▶↗︎\s]*(\d+[°.]\s*)?(YT\s·\s)?/, ''); }   // il nome senza i segni che cambiano
  function registra(el, riga, nome) {
    var k = el.id ? '#' + el.id : '';
    if (!k) {
      var d = '', q = el.dataset, su = el.parentElement && el.parentElement.closest('[id]');
      for (var n in q) d += n + '=' + q[n] + ';';
      if (!d) d = (el.className || '').split(' ').filter(function (c) { return c && !/^(bt|sc|on|ora|forte|auto|attivo|spento)$/.test(c); })[0] || nome;
      k = (su ? su.id : '') + '|' + (riga || '') + '|' + d;
    }
    if (REG[k] && REG[k] !== el) { var i = 2; while (REG[k + '~' + i]) i++; k += '~' + i; }
    REG[k] = el; return k;
  }
  function tasto(el, riga) {
    var t = testo(el), k = registra(el, riga, t), o = { k: k, t: NOMI[k] || t };
    if (!NOMI[k] && t.length < 3 && el.title && !riga) o.t = t + ' ' + el.title;
    if (riga && el.title) o.d = el.title;
    var s = piccolo(el); if (s) o.s = s;
    if (el.classList.contains('on')) o.on = 1;
    if (k === '#pieno' && document.body.classList.contains('pieno')) { o.on = 1; o.t = '⛶ esci dallo schermo intero'; }
    if (el.disabled) o.no = 1;
    if (el.classList.contains('auto') || (el.classList.contains('forte') && t.length > 14)) o.lg = 1;
    if (el.dataset.x) o.ro = 1;
    return o;
  }
  // il nome di un cursore, un interruttore, un menu, un campo
  function etichetta(el) {
    var l = el.closest('label') || (el.id && document.querySelector('label[for="' + el.id + '"]')), s = l ? testo(l) : '', p;
    if (s) return s;
    p = el.closest('.r'); if (p && p.firstElementChild && p.firstElementChild !== el) { s = testo(p.firstElementChild); if (s) return s; }
    if ((p = el.closest('.fxr')) && (p = p.querySelector('label'))) { s = testo(p); if (s) return s; }
    for (p = el.previousSibling; p; p = p.previousSibling) if (p.nodeType === 3 && p.data.trim()) return p.data.trim();
    if (el.closest('.fx-gen, .host-vol')) return testo(el.parentElement.firstElementChild);
    return el.getAttribute('aria-label') || el.placeholder || el.title || 'scegli';
  }
  function campo(el, riga, nome) {
    var t = nome || NOMI['#' + el.id] || etichetta(el), o = { k: registra(el, riga, t), t: t.slice(0, 60) };
    if (el.disabled) o.no = 1;
    if (el.tagName === 'SELECT') { o.y = 's'; o.v = el.value; o.op = Array.prototype.map.call(el.options, function (x) { return [x.value, x.textContent.trim().slice(0, 60)]; }); }
    else if (el.type === 'checkbox' || el.type === 'radio') { o.y = 'c'; if (el.checked) o.on = 1; }
    else if (el.type === 'range') { o.y = 'r'; o.v = +el.value; o.mi = +(el.min || 0); o.ma = +(el.max || 100); o.st = +el.step || 1; }
    else { o.y = 'x'; o.v = el.value || ''; }
    return o;
  }
  function nota(t, su) { return t ? { y: 'n', k: 'n:' + su, t: t.slice(0, 200) } : null; }

  // scende nella pagina e raccoglie i comandi, nell'ordine in cui si vedono. «titolo»: cosa fare di un titoletto
  function raccogli(P, out, titolo) {
    for (var n = P.firstElementChild; n; n = n.nextElementSibling) {
      if (via(n) || n.matches(MUTI)) continue;
      var T = n.tagName, C = n.classList, o = null, x;
      if (T === 'H3') { titolo(testo(n), 1); continue; }
      if (T === 'H4' || T === 'SUMMARY') { if (!C.contains('ttl') && T !== 'SUMMARY') titolo(testo(n)); continue; }
      if (C.contains('vs-titolo')) { titolo(testo(n)); continue; }
      if (C.contains('pad-fx') && window.FxVivo) {
        x = FxVivo.leggi(n.dataset.fx); o = { y: 'p', k: registra(n), t: testo(n.querySelector('b')), v: x.liv, mi: 5, ma: 150, st: 1 };
        if (x.on) o.on = 1; if (x.ten) o.ten = 1;
      } else if (C.contains('voce-o') || C.contains('fv-r') || C.contains('pr-carta')) o = riga(n);
      else if (C.contains('vd-c')) {
        x = n.querySelector('.vd-in');
        o = { y: 'v', k: registra(n), t: testo(n.querySelector('.vd-nome')), s: n.querySelector('.vd-tipo').textContent };
        if (C.contains('ora')) o.on = 1; if (C.contains('tenuta')) o.ten = 1;
        if (n.dataset.n !== 'radio') { o.ki = o.k + '|regia'; REG[o.ki] = x; if (!C.contains('fuori')) o.in = 1; }
      } else if (C.contains('dati')) o = nota(Array.prototype.map.call(n.children, function (d) { return d.querySelector('small').textContent + ' ' + d.querySelector('b').textContent; }).join(' · '), 'dati');
      else if (n.matches(SCRITTE)) o = nota(n.textContent.replace(/\s+/g, ' ').trim(), n.id || (n.closest('[id]') || {}).id + '.' + n.className);
      else if (T === 'LABEL' && n.htmlFor && $(n.htmlFor) && $(n.htmlFor).type === 'file') { x = $(n.htmlFor); o = { y: 'f', k: registra(x), t: testo(n), ac: x.accept || '' }; if (x.multiple) o.mu = 1; }
      else if (T === 'A') { if (C.contains('bt')) o = { y: 'a', k: registra(n, '', 'a'), t: testo(n), h: n.getAttribute('href') }; }
      else if (T === 'BUTTON') { if (n.matches('.fx-gen button, .host-vol button')) coperti.push(n); else if (n.id !== 'imp-x') o = tasto(n); }
      else if (T === 'INPUT' || T === 'SELECT' || T === 'TEXTAREA') { if (n.type !== 'file' && n.type !== 'hidden') o = campo(n, '', n.type === 'range' && n.closest('.fxr') && n.closest('.fxr').querySelector('[type=checkbox]') ? etichetta(n) + ' · quanto' : ''); }
      else {
        if (C.contains('metri') && n.querySelector('#l-livello')) o = { y: 'm', k: 'v:livello', t: 'quanto sente' };
        // nelle IMPOSTAZIONI ogni riga ha il suo nome a sinistra: sui tasti diventa un titoletto
        else if (C.contains('r') && n.firstElementChild && n.querySelector('button, [type=checkbox], a') && testo(n.firstElementChild)) titolo(testo(n.firstElementChild));
        if (!o) { raccogli(n, out, titolo); if (C.contains('host-riga') && M.host) out.push({ y: 'r', k: 'v:host', t: 'a che punto è', v: Math.round(M.host.stato().fatto * 100) || 0, mi: 0, ma: 100, st: 1 }); continue; }
      }
      if (o) out.push(o);
    }
  }
  // una riga di un elenco (una canzone, uno spot, un suono, un video): il nome e i suoi tasti
  function riga(n) {
    var b = n.querySelector('b'), t = testo(b), chi = nudo(t), sm = n.querySelector('small, i'), cu = n.querySelector('[type=range]');
    var o = { y: 'l', k: 'l:' + ((n.parentElement.closest('[id]') || {}).id || '') + '|' + chi, t: t, b: Array.prototype.map.call(n.querySelectorAll('button'), function (x) { return tasto(x, chi); }) };
    if (sm && sm.textContent.trim()) o.s = sm.textContent.trim();
    if (n.matches('.attivo, .su, .onda')) o.on = 1;
    if (typeof b.onclick === 'function') { o.km = o.k + '|suona'; REG[o.km] = b; }
    if (cu) o.r = campo(cu, chi, 'volume');
    return o;
  }
  // un gruppo di comandi con il suo titolo, raccolto da uno o piu' pezzi della pagina
  function gruppo(t, pezzi, extra) {
    var b = [], g = { t: t, b: b };
    pezzi.forEach(function (p) {
      var el = $(p[0]); if (!el || via(el)) return;
      if (p[1]) b.push({ y: 'h', k: 'h:' + p[1], t: p[1] });
      if (/^(BUTTON|SELECT|INPUT)$/.test(el.tagName)) b.push(el.tagName === 'BUTTON' ? tasto(el) : campo(el, '', p[2]));
      else raccogli(el, b, function (x) { if (x.toUpperCase() !== t && x.toUpperCase() !== (window.tr ? tr(t) : t).toUpperCase()) b.push({ y: 'h', k: 'h:' + t + x, t: x }); });
    });
    (extra || []).forEach(function (o) { b.push(o); });
    return b.length ? g : null;
  }
  /* tutto l'elenco: B la barra sempre in vista · C i comandi della sezione aperta · I le impostazioni, sempre tutte */
  function menu() {
    REG = {}; coperti = [];
    var pan = document.body.dataset.pannello || 'musica', C = [], I = [], P = $('p-' + pan), g;
    var B = { modi: Array.prototype.map.call(document.querySelectorAll('#modi button'), function (b) { return tasto(b); }) };
    ['play', 'b-inizio', 'rec', 'b-off'].forEach(function (id) { B[id] = tasto($(id)); });
    if (tutto || $('f-esporta').classList.contains('on')) C.push(gruppo('ESPORTA IL VIDEO', [['f-esporta']]));
    if (tutto || $('tlpop').style.display === 'block') C.push(gruppo('IL PEZZO SCELTO', [['tlpop']]));
    if (P && P._carte) (window.Plancia ? Plancia.carte(P) : P._carte).forEach(function (c) {   // le schede, nell'ordine della plancia
      if (via(c)) return;
      var h = c.querySelector('h4, summary'), t = h ? testo(h).toUpperCase() : c.querySelector('#onda-ora') ? 'IL VIDEO IN ONDA' : 'COMANDI', b = [];
      raccogli(c, b, function (x) { b.push({ y: 'h', k: 'h:' + t + x, t: x }); });
      if (b.length) C.push({ t: t, b: b });
    });
    else if (P) { g = { t: 'IN ONDA ADESSO', b: [] }; C.push(g); raccogli(P, { push: function (o) { g.b.push(o); } }, function (x) { g = { t: x.toUpperCase(), b: [] }; C.push(g); }); C = C.filter(function (x) { return x && x.b.length; }); }
    if (pan === 'musica') C.push(gruppo('LA TIMELINE', [['tl-rigenera'], ['tl-tutto'], ['tl-meno'], ['tl-piu'], ['tl-tutta']], [{ k: 'v:pezzo', t: 'cambia il pezzo che suona adesso', lg: 1 }]));
    I.push(gruppo('LO SCHERMO', [['formato', '', 'formato del video'], ['pieno'], ['fd', 'SULLO SCHERMO'], ['sala-sw', 'LA SALA']]));
    I.push(gruppo('IL SECONDO SCHERMO', pan === 'video' ? [['b-uscita']] : [['b-uscita'], ['o-chiudi']]));
    if ($('imp')) raccogliImpostazioni(I);
    I = I.filter(Boolean); C = C.filter(Boolean);
    return { pan: pan, B: B, C: C, I: I };
  }
  function raccogliImpostazioni(I) {   // il riquadro ⚙: un gruppo per ogni suo titolo
    var g = null, b = { push: function (o) { if (g) g.b.push(o); } };
    raccogli($('imp'), b, function (t, capo) { if (capo) { g = { t: t, b: [] }; I.push(g); } else if (g) g.b.push({ y: 'h', k: 'h:' + g.t + t, t: t }); });
  }
  // il controllo: ogni comando della pagina, e se il telefono ce l'ha (apre le quattro sezioni una alla volta solo in lettura)
  function confronto() {
    var tutti = Array.prototype.slice.call(document.querySelectorAll('button, input, select, textarea, a.bt, .pad-fx, .vd-c, .vd-in')).filter(function (e) { return e.type !== 'hidden'; });
    var vero = document.body.dataset.pannello, su = new Set(), fuori = [], manca = [];
    tutto = true;
    ['musica', 'voce', 'video', 'visual'].forEach(function (p) { document.body.dataset.pannello = p; menu(); for (var k in REG) su.add(REG[k]); coperti.forEach(function (e) { su.add(e); }); });
    document.body.dataset.pannello = vero; tutto = false; menu();
    tutti.forEach(function (e) {
      if (su.has(e)) return;
      var f = FUORI.filter(function (x) { return e.matches(x[0]); })[0], nome = e.id || testo(e) || e.className;
      if (f) fuori.push([nome, f[1]]); else manca.push([nome, (e.closest('[id]') || {}).id]);
    });
    return { comandi: tutti.length, sulTelefono: tutti.filter(function (e) { return su.has(e); }).length, soloComputer: fuori, mancano: manca };
  }

  /* =====================================================================
     2 · I COMANDI CHE ARRIVANO DAL TELEFONO
     ===================================================================== */
  /* finche' un comando del telefono gira, le domande (conferma, scrivi un nome) vanno sul telefono: qui bloccherebbero
     tutto finche' qualcuno non viene al computer. Le finestre che il browser apre solo con un clic vero: si chiede un clic. */
  var turno = null, ultimoTocco = 0;
  var vConf = window.confirm, vProm = window.prompt, vOpen = window.open;
  window.confirm = function (t) { if (!turno) return vConf.call(window, t); if (turno.r !== undefined) return turno.r === true; turno.chiede = { t: t }; return false; };
  window.prompt = function (t, d) { if (!turno) return vProm.call(window, t, d); if (turno.r !== undefined) return typeof turno.r === 'string' ? turno.r : null; turno.chiede = { t: t, v: d || '' }; return null; };
  window.open = function () { var w = vOpen.apply(window, arguments); if (!w && turno) turno.clic = 1; return w; };
  function daTelefono(tel, k, r, fa) {
    var T = turno = { r: r }; ultimoTocco = Date.now();
    try { fa(); } finally { turno = null; }
    if (T.chiede) { T.chiede.k = k; manda(tel, { chiedi: T.chiede }); }
    if (T.clic) chiediClic(tel, k);
    else if (navigator.userActivation && !navigator.userActivation.hasBeenActive) setTimeout(function () {   // la pagina mai toccata: il browser non fa partire il suono
      if (window.audioCtx && audioCtx.state === 'suspended') chiediClic(tel, k === '#play' && M.audio.paused ? k : null);
    }, 500);
  }
  // le domande che arrivano dopo (la traduzione in rete): al telefono se e' lui che sta comandando, senza fermare la pagina
  var domande = {}, nDom = 0;
  window.chiediConferma = function (t) {
    var tel = TEL.filter(function (x) { return x.v > 1; })[0];
    if (!tel || Date.now() - ultimoTocco > 30000) return Promise.resolve(vConf.call(window, t));
    return new Promise(function (ok) { var k = 'd:' + (++nDom); domande[k] = ok; manda(tel, { chiedi: { k: k, t: t } }); setTimeout(function () { if (domande[k]) { delete domande[k]; ok(false); } }, 60000); });
  };
  var tClic = 0;
  function chiediClic(tel, k) {   // un cartello sul computer: il clic vero fa quello che il telefono ha chiesto
    var c = $('tel-clic'), el = k && REG[k];
    c.querySelector('b').textContent = el ? (NOMI[k] || testo(el)) : 'fai partire il suono';
    c.classList.add('su'); clearTimeout(tClic); tClic = setTimeout(function () { c.classList.remove('su'); }, 45000);
    c.onclick = function () { c.classList.remove('su'); if (window.audioCtx && audioCtx.state === 'suspended') audioCtx.resume(); if (el) el.click(); };
    manda(tel, { detto: 'Il browser del computer vuole un clic: clicca una volta il cartello rosso sullo schermo.' });
  }

  function premi(tel, k, r) {
    if (k === 'v:pezzo') { if (window.Timeline && !Timeline.apriOra()) manda(tel, { detto: 'Fai partire una canzone: si apre il pezzo che sta suonando.' }); return; }
    if (domande[k]) { var ok = domande[k]; delete domande[k]; ok(r === true); return; }
    var el = REG[k]; if (!el || !el.isConnected || el.disabled) return;
    daTelefono(tel, k, r, function () { el.click(); });
  }
  function metti(tel, k, v, fine) {
    if (k === 'v:host') { if (M.host) M.host.vai(Math.max(0, Math.min(1, v / 100))); return; }
    var el = REG[k]; if (!el || !el.isConnected || el.disabled) return;
    daTelefono(tel, k, undefined, function () {
      if (el.classList.contains('pad-fx')) { FxVivo.livello(el.dataset.fx, +v); return; }
      if (el.type === 'checkbox' || el.type === 'radio') { if (!!v !== el.checked) el.click(); return; }
      el.value = v;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      if (fine || el.tagName === 'SELECT') el.dispatchEvent(new Event('change', { bubbles: true }));
    });
  }
  // un file scelto sul telefono: arriva a pezzi e finisce nello stesso campo del computer
  function file(tel, d) {
    var F = tel.file;
    if (d.nome) F = tel.file = { id: d.fi, k: d.k, nome: d.nome, tipo: d.tipo, pezzi: [] };
    if (!F || F.id !== d.fi) return;
    if (d.dati) F.pezzi.push(d.dati);
    manda(tel, { fi: d.fi, ok: d.i });
    if (!d.fine) return;
    tel.file = null;
    var el = REG[F.k]; if (!el || el.type !== 'file') { manda(tel, { detto: 'Quel comando adesso non c\'è: riprova.' }); return; }
    var dt = new DataTransfer(); dt.items.add(new File(F.pezzi, F.nome, { type: F.tipo })); el.files = dt.files;
    daTelefono(tel, F.k, undefined, function () { el.dispatchEvent(new Event('change', { bubbles: true })); });
  }
  function ricevi(tel, d) {
    if (typeof d === 'string') { try { d = JSON.parse(d); } catch (e) { return; } }
    if (!d || typeof d !== 'object') return;
    tel.ultimo = Date.now();
    if (d.batti) { manda(tel, { batti: d.batti }); return; }
    if (d.addio) { try { tel.c.close(); } catch (e) { } togli(tel); return; }
    if (d.ciao) { tel.v = d.v || 1; tel.pronto = true; if (window.Impostazioni && Impostazioni.aggiorna) Impostazioni.aggiorna(); conta(); aggiorna(tel); testata(tel); return; }
    if (d.fi) file(tel, d);
    else if (d.tap) premi(tel, d.tap, d.r);
    else if (d.set) metti(tel, d.set, d.v, d.fine || tel.v < 2);
    else if (d.fx) { var el = REG[d.fx]; if (!el || !window.FxVivo) return; var m = el.dataset.fx; if (d.tieni === undefined) FxVivo.alterna(m); else { FxVivo.tieni(m, d.tieni); tel.tenuti[m] = d.tieni; } }
    else if (d.vai != null) { if (!M.inLive()) { M.vai(+d.vai || 0); testata(); } }
    else if (d.vista && window.Impostazioni && Impostazioni.aggiorna) Impostazioni.aggiorna();
    aggiorna();
  }

  /* =====================================================================
     3 · QUELLO CHE CAMBIA QUI, SUBITO SUL TELEFONO
     Si guarda la pagina (MutationObserver) e chi la tocca: parte solo quello che e' cambiato.
     ===================================================================== */
  var TEL = [];   // i telefoni collegati: { c, v versione, pronto, ultimo, struttura, voci, tenuti }
  function manda(tel, d) { try { if (tel.c.open) tel.c.send(JSON.stringify(d)); } catch (e) { } }
  function giro(m, f) { m.B.modi.forEach(f); ['play', 'b-inizio', 'rec', 'b-off'].forEach(function (i) { f(m.B[i]); }); [m.C, m.I].forEach(function (L) { L.forEach(function (g) { g.b.forEach(f); }); }); }
  var ultima = 0, inArrivo = 0;
  function aggiorna(solo) {
    clearTimeout(inArrivo); inArrivo = 0; ultima = performance.now();
    testata();
    var chi = solo ? [solo] : TEL.filter(function (t) { return t.pronto; }); if (!chi.length) return;
    var m = menu(), voci = {}, strutt = m.pan;
    m.B.play.t = M.inLive() ? '● live' : M.audio.paused ? '▶ play' : '❚❚ pausa';   // la scritta del tasto si aggiorna coi fotogrammi: qui vale lo stato vero
    [m.C, m.I].forEach(function (L) { L.forEach(function (g) { strutt += '\n' + g.t; g.b.forEach(function (o) { strutt += '|' + o.k + (o.y || ''); }); }); });
    giro(m, function (o) { voci[o.k] = JSON.stringify(o); });
    chi.forEach(function (tel) {
      if (tel.v < 2) { var s = JSON.stringify(vecchio(m)); if (s !== tel.vecchio) { tel.vecchio = s; try { tel.c.send(s); } catch (e) { } } return; }
      if (strutt !== tel.struttura || solo) manda(tel, { menu: m });
      else {
        var c = []; for (var k in voci) if (voci[k] !== tel.voci[k]) c.push(JSON.parse(voci[k]));
        if (c.length) manda(tel, { cambia: c });
      }
      tel.struttura = strutt; tel.voci = voci;
    });
  }
  function cambiato() { if (inArrivo || !TEL.length) return; inArrivo = setTimeout(aggiorna, Math.max(0, 40 - (performance.now() - ultima))); }
  // quello che si muove da solo a ogni fotogramma (il tempo, i livelli, le barre) non conta
  var RUMORE = '#tc, #ora-sez, #ora-dis, #ora-fx, #tracce, .vs-lista, .metri, .host-barra, .host-meter, .vs-barra, .bar, .pr-barra, #barra-esp, #vd-ora-img, .vd-img, #tel-apri';
  new MutationObserver(function (R) {
    if (!TEL.length) return;
    for (var i = 0; i < R.length; i++) {
      var t = R[i].target; if (t.nodeType !== 1) t = t.parentElement; if (!t) continue;
      if (R[i].attributeName === 'style' && !t.matches('.carta, details, #tlpop')) continue;
      if (t.closest(RUMORE)) continue;
      cambiato(); return;
    }
  }).observe($('app'), { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class', 'disabled', 'hidden', 'style'] });
  if ($('imp-fondo')) new MutationObserver(cambiato).observe($('imp-fondo'), { subtree: true, childList: true, attributes: true, attributeFilter: ['disabled', 'class'] });
  new MutationObserver(cambiato).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-pannello'] });
  ['input', 'change', 'click', 'pointerup', 'keyup'].forEach(function (e) { document.addEventListener(e, cambiato, true); });
  setInterval(cambiato, 1000);   // quello che cambia senza farsi vedere (un valore messo dal programma)

  // la testata: cosa va in onda e a che punto. Il tempo in mezzo lo conta il telefono
  var ultimaT = '', ultimoT = 0;
  function testata(solo) {
    if (!TEL.length) return;
    var tr = M.traccia(), live = M.inLive(), su = !M.audio.paused || live, ora = Date.now();
    var h = { su: su ? 1 : 0, d: tr && tr.an && !live ? Math.round(tr.an.dur * 10) / 10 : 0, live: live ? 1 : 0, off: M.fuoriOnda() ? 1 : 0, modo: M.modo(), tr: tr ? tr.nome : '', sez: tr && tr.an ? $('ora-sez').textContent : '', dis: tr && tr.an ? $('ora-dis').textContent : '', st: $('stato').textContent };
    var s = JSON.stringify(h); if (!solo && s === ultimaT && ora - ultimoT < (su ? 1000 : 4000)) return;
    ultimaT = s; ultimoT = ora; h.p = Math.round((M.tempoOra() || 0) * 100) / 100;
    (solo ? [solo] : TEL).forEach(function (t) { if (t.pronto && t.v > 1) manda(t, { testa: h }); });
  }
  ['play', 'pause', 'seeked', 'loadedmetadata', 'ended'].forEach(function (e) { M.audio.addEventListener(e, function () { testata(); cambiato(); }); });
  setInterval(testata, 200);
  var ultimoLiv = 0;
  setInterval(function () {   // il livello del microfono, solo nella VOCE
    if (!TEL.length || document.body.dataset.pannello !== 'voce') return;
    var l = Math.round(M.livello() * 100); if (l === ultimoLiv) return; ultimoLiv = l;
    TEL.forEach(function (t) { if (t.pronto && t.v > 1) manda(t, { liv: l }); });
  }, 100);
  // una pagina del telefono di prima (rimasta in memoria): le cose nella forma che conosce
  function vecchio(m) {
    var piatto = function (b) {
      var o = []; b.forEach(function (x) {
        if (x.y === 'l') x.b.forEach(function (q) { o.push({ k: q.k, t: nudo(x.t).slice(0, 30) + ' · ' + q.t, on: !!q.on, no: q.no }); });
        else if (x.y === 'x') o.push({ y: 't', k: x.k, t: x.t, v: x.v });
        else if (!x.y || x.y === 'v') o.push({ k: x.k, t: x.t, on: !!x.on, no: x.no, largo: x.lg });
        else if (/^[crs]$/.test(x.y)) o.push(Object.assign({}, x, { on: !!x.on }));
      }); return o;
    };
    var B = m.B, G = [{ t: 'IN ONDA', ap: 1, b: piatto(B.modi.concat([B['b-off'], B.play, B['b-inizio'], B.rec])) }], tr = M.traccia();
    m.C.concat(m.I).forEach(function (g, i) { var b = piatto(g.b); if (b.length) G.push({ t: g.t, ap: i < 2 ? 1 : 0, b: b }); });
    return { menu: { G: G }, testa: { off: M.fuoriOnda(), pan: m.pan, tr: tr ? tr.nome : '', tc: '', modo: M.modo() } };
  }

  /* =====================================================================
     4 · IL COLLEGAMENTO
     ===================================================================== */
  var peer = null, prove = 0, tRi = 0, acceso = false, mia = false, lascia = null, fila = null;
  function togli(tel) {
    var i = TEL.indexOf(tel); if (i < 0) return; TEL.splice(i, 1);
    for (var m in tel.tenuti) if (tel.tenuti[m] && window.FxVivo) FxVivo.tieni(m, false);   // un effetto tenuto col dito non resta acceso
    conta();
  }
  function conta() {
    var n = TEL.filter(function (t) { return t.pronto; }).length;
    if (n) stato(n > 1 ? 'collegati ' + n + ' telefoni' : 'telefono collegato', 'ok');
    else if (!acceso) stato('spento', '');
    else if (!mia) stato('il telefono comanda un\'altra finestra del montatore', 'no');
    else if (peer && peer.open) stato('pronto: inquadra il QR', 'va');
    else stato(navigator.onLine === false ? 'manca internet: riprovo da solo' : 'mi collego…', '');
  }
  function entra(c) {
    var tel = { c: c, v: 1, pronto: false, ultimo: Date.now(), voci: {}, tenuti: {} };
    c.on('open', function () { TEL.push(tel); });
    c.on('data', function (d) { ricevi(tel, d); });
    c.on('close', function () { togli(tel); });
    c.on('error', function () { togli(tel); });
  }
  function accendi() {
    clearTimeout(tRi); if (!acceso || !mia) return;
    if (!window.Peer) { stato('il telecomando non si carica: controlla internet e ricarica la pagina', 'no'); return; }
    var prima = peer; peer = null; try { if (prima) prima.destroy(); } catch (e) { }
    var mio = peer = new Peer(ID, { debug: 0, token: gettone });
    var riprova = function () {   // sempre, sempre piu' piano: non si arrende mai
      if (mio !== peer) return; conta(); clearTimeout(tRi);
      tRi = setTimeout(function () {
        if (mio !== peer || mio.open) return;
        if (mio.destroyed || !mio.disconnected) accendi(); else { try { mio.reconnect(); } catch (e) { accendi(); } }
      }, Math.min(10000, 500 * Math.pow(1.6, prove++)));
    };
    mio.on('open', function () { if (mio !== peer) return; prove = 0; clearTimeout(tRi); conta(); });
    mio.on('connection', entra);
    mio.on('disconnected', riprova);   // solo il centralino: i telefoni gia' collegati restano collegati
    mio.on('error', function (e) { if (!/peer-unavailable|webrtc/.test(e && e.type || '')) riprova(); });
  }
  function chiudi(motivo) {
    clearTimeout(tRi); TEL.slice().forEach(function (t) { manda(t, { addio: motivo || 1 }); });
    var p = peer, fine = function () { try { if (p) p.destroy(); } catch (e) { } }; peer = null;
    if (motivo === 'pagina') fine(); else setTimeout(fine, 150);   // la pagina che si chiude non ha tempo: subito, cosi' il telefono lo sa
    TEL.slice().forEach(togli);
  }
  // una finestra sola comanda: le altre aspettano il loro turno e subentrano da sole
  function posto(forza) {
    if (!navigator.locks) { mia = true; accendi(); return; }
    if (fila) fila.abort();
    var ac = fila = new AbortController();
    navigator.locks.request('montatore-telefono', forza ? { steal: true } : { signal: ac.signal }, function () {
      if (fila !== ac || !acceso) return;
      mia = true; accendi();
      return new Promise(function (ok) { lascia = ok; });
    }).catch(function () {
      if (fila !== ac || !acceso) return;   // un'altra finestra l'ha preso: si torna in fila
      mia = false; chiudi('altra'); conta(); posto();
    });
    setTimeout(conta, 400);
  }
  function parti(forza) { if (acceso && (mia || !forza)) { if (!peer) accendi(); conta(); return; } acceso = true; salva('montatore-telefono-spento', null); conta(); posto(forza); }
  function spegni() { acceso = false; mia = false; salva('montatore-telefono-spento', '1'); chiudi('spento'); if (fila) { fila.abort(); fila = null; } if (lascia) { lascia(); lascia = null; } conta(); }
  setInterval(function () { var ora = Date.now(); TEL.slice().forEach(function (t) { if (t.v > 1 && ora - t.ultimo > 9000) { try { t.c.close(); } catch (e) { } togli(t); } }); }, 2000);
  addEventListener('online', function () { prove = 0; if (acceso && mia && !(peer && peer.open)) accendi(); });
  addEventListener('offline', function () { conta(); });
  addEventListener('pagehide', function () { chiudi('pagina'); });
  addEventListener('pageshow', function (e) { if (e.persisted && acceso && mia) accendi(); });

  /* =====================================================================
     5 · IL TASTO IN ALTO E IL QR
     ===================================================================== */
  var css = document.createElement('style');
  css.textContent = '#tel-apri i{font-style:normal;margin-right:5px}#tel-apri.va i{color:#e8c23a}#tel-apri.ok{border-color:#39d353;color:#fff}#tel-apri.ok i{color:#39d353}#tel-apri.no i{color:#ff6a63}' +
    '#tel-fondo{position:fixed;inset:0;background:rgba(0,0,0,.8);z-index:9999;display:none;align-items:center;justify-content:center}#tel-fondo.su{display:flex}' +
    '#tel{background:#0d0b0b;border:1px solid #5a1010;color:#ddd;font:14px/1.5 monospace;width:min(420px,94vw);max-height:94vh;overflow:auto;padding:18px 20px;text-align:center}' +
    '#tel [hidden]{display:none}#tel canvas{display:block;margin:14px auto;background:#fff;width:min(300px,70vw);image-rendering:pixelated}#tel p{margin:8px 0}#tel .cod{font-size:22px;letter-spacing:.24em;color:#fff}' +
    '#tel .stato{font-size:15px;color:#e8c23a}#tel .stato.ok{color:#39d353}#tel .stato.no{color:#ff6a63}#tel .tasti{display:flex;gap:6px;flex-wrap:wrap;justify-content:center;margin-top:12px}#tel small{color:#999;font-size:12px}' +
    '#tel-clic{position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:9998;display:none;background:#c4211c;color:#fff;border:0;padding:26px 34px;font:16px/1.5 monospace;cursor:pointer;box-shadow:0 20px 80px #000}#tel-clic.su{display:block}#tel-clic b{display:block;font-size:20px;font-weight:400;margin-top:6px}';
  document.head.appendChild(css);
  var fondo = document.createElement('div'); fondo.id = 'tel-fondo';
  fondo.innerHTML = '<div id="tel"><b>IL TELECOMANDO</b><p class="stato"></p><canvas></canvas>' +
    '<p>Inquadra il QR con la fotocamera del telefono.<br>Si fa una volta sola: poi si ritrovano da soli.</p><p class="cod">' + cod.toUpperCase() + '</p>' +
    '<div class="tasti"><button class="bt forte" id="tel-qui" hidden>comanda questa finestra</button><button class="bt" id="tel-copia">copia il link</button><button class="bt" id="tel-nuovo" title="un QR nuovo: chi aveva il vecchio non comanda più">cambia codice</button><button class="bt" id="tel-spegni">spegni</button><button class="bt" id="tel-x">chiudi ✕</button></div>' +
    (locale ? '<p><small>Il montatore qui gira in locale: il telefono apre la pagina pubblicata su ebmaker.it.</small></p>' : '') + '</div>';
  document.body.appendChild(fondo);
  var clic = document.createElement('button'); clic.id = 'tel-clic'; clic.innerHTML = 'DAL TELEFONO · clicca qui una volta<b></b>'; document.body.appendChild(clic);
  // sul telefono il montatore non si usa: il tasto porta al telecomando
  var telefono = matchMedia('(hover: none) and (pointer: coarse)').matches && Math.min(screen.width, screen.height) < 600;
  var bt = document.createElement('button'); bt.id = 'tel-apri'; bt.className = 'bt' + (telefono ? ' forte' : ''); bt.type = 'button';
  bt.title = telefono ? 'comanda dal telefono il montatore aperto sul computer' : 'comanda il montatore dal telefono: un tasto e si collega';
  bt.innerHTML = telefono ? '<span>usa il telefono come telecomando</span>' : '<i>●</i><span>telefono</span>';
  var vicino = $('imp-apri') || $('b-uscita'); vicino.parentNode.insertBefore(bt, vicino);
  bt.onclick = function () {
    if (telefono) { var w = window; try { if (window.top.location.origin === location.origin) w = window.top; } catch (e) { } w.location.href = new URL('telecomando.html', location.href).href; return; }
    if (window.Consenso && !Consenso.si('telecomando')) Consenso.accetta('telecomando');   // premere il tasto e' accettare (vale anche per le prossime volte)
    disegnaQR(); fondo.classList.add('su'); parti();
  };
  function chiudiQR() { fondo.classList.remove('su'); }
  $('tel-x').onclick = chiudiQR;
  fondo.addEventListener('click', function (e) { if (e.target === fondo) chiudiQR(); });
  addEventListener('keydown', function (e) { if (e.key === 'Escape') chiudiQR(); });
  $('tel-qui').onclick = function () { parti(true); };
  $('tel-spegni').onclick = function () { spegni(); chiudiQR(); };
  $('tel-copia').onclick = function () { var b = this; (navigator.clipboard ? navigator.clipboard.writeText(URL_TEL) : Promise.reject()).then(function () { b.textContent = 'copiato'; setTimeout(function () { b.textContent = 'copia il link'; }, 1500); }).catch(function () { vProm.call(window, 'il link', URL_TEL); }); };
  $('tel-nuovo').onclick = function () { if (!confirm('Cambio il codice? Il telefono collegato si scollega e serve il QR nuovo.')) return; salva('montatore-telefono', null); salva('montatore-telefono-gettone', null); location.reload(); };
  function disegnaQR() {
    if (!window.qrcode) return;
    var cv = fondo.querySelector('canvas'), q = qrcode(0, 'M'); q.addData(URL_TEL); q.make();
    var n = q.getModuleCount(), m = 3, px = 8, lato = px * (n + m * 2);
    cv.width = cv.height = lato;
    var x = cv.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, lato, lato); x.fillStyle = '#000';
    for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) if (q.isDark(r, c)) x.fillRect((c + m) * px, (r + m) * px, px, px);
  }
  var eraOk = false;
  function stato(t, come) {
    var p = fondo.querySelector('.stato'); if (p.textContent !== t) p.textContent = t; p.className = 'stato ' + come;
    $('tel-qui').hidden = !(acceso && !mia);
    if (telefono) return;
    bt.classList.remove('ok', 'va', 'no'); if (come) bt.classList.add(come);
    bt.lastChild.textContent = come === 'ok' ? 'telefono collegato' : 'telefono';
    if (come === 'ok' && !eraOk) setTimeout(chiudiQR, 900);   // collegato: il QR ha finito
    eraOk = come === 'ok';
  }
  conta();

  // dalla seconda volta parte da solo (se il telecomando e' stato accettato e non l'hai spento tu)
  function seSi() { if (!telefono && !acceso && window.Consenso && Consenso.si('telecomando') && !leggi('montatore-telefono-spento')) parti(); }
  setTimeout(seSi, 500);
  addEventListener('consenso', seSi);

  M.telefono = { url: URL_TEL, codice: cod, menu: menu, confronto: confronto, telefoni: function () { return TEL.length; } };
})();
