/* ============================================================
   I PANNELLI NUOVI — dentro MUSICA, VOCE e VIDEO E SPOT:
     · GLI EFFETTI DAL VIVO (musica): i pad. Un clic lo accende e lo
       spegne, tenuto premuto vale finche' tieni (anche coi tasti
       Q W E R T Y U I O P A S D), la barra dentro il pad e i tasti
       − e + dicono quanto forte. Il generale li alza e abbassa tutti.
     · I SOTTOTITOLI (in tutti e tre): acceso/spento, la lingua di chi
       parla o canta, la traduzione in tempo reale.
     · LA MUSICA DELLA HOST (voce): il sottofondo gia' caricato, il
       volume, si abbassa quando parli, si dissolve quando vai alla musica.
     · IL VIDEO DA PRESENTARE (voce): lo carichi prima, si prepara, e
       quando e' il momento lo mandi in onda con un clic.
   ============================================================ */
(function () {
  'use strict';
  var M = window.MONTATORE; if (!M) return;
  var $ = function (id) { return document.getElementById(id); };
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function salva(k, v) { try { localStorage.setItem(k, v); } catch (e) { } }
  function leggi(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function tc(t) { t = Math.max(0, t || 0); var s = Math.floor(t); return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  /* ===================== GLI EFFETTI DAL VIVO ===================== */
  var COLFX = { feedback: '#c9a227', datamosh: '#9c27b0', slitscan: '#26a6c9', profondita: '#e6e0d6', quattro: '#ff5a3c', nove: '#ff8a3c', rotazione: '#3cc98a', caleido: '#e04ad0', specchio: '#7a8cff', tunnel: '#3c9cff', onda: '#2ad4c9', negativo: '#ffffff', strobo: '#ffe14a' };
  var NOMI = { feedback: 'SCIE', datamosh: 'DATAMOSH', slitscan: 'SLITSCAN', profondita: 'SPINTA', quattro: '4 SCHERMI', nove: '9 SCHERMI', rotazione: 'ROTAZIONE', caleido: 'CALEIDO', specchio: 'SPECCHIO', tunnel: 'TUNNEL', onda: 'ONDA', negativo: 'NEGATIVO', strobo: 'STROBO' };
  var TASTI = 'QWERTYUIOPASD';
  var LIV = {}; try { LIV = JSON.parse(leggi('montatore-fxlive') || '{}'); } catch (e) { LIV = {}; }
  var ACC = {};   // gli accesi a scatto (latch) della sezione in cui sei
  /* ogni sezione ha i suoi effetti: quelli accesi in MUSICA restano in MUSICA, quelli in VOCE restano in VOCE.
     Passando dall'una all'altra si spengono quelli di prima e tornano quelli che avevi lasciato qui */
  var ACCS = { musica: ACC, voce: {} }, AUTOS = { musica: !M.fxAutoSpento(), voce: true }, SEZ = 'musica';
  function sezioneFx() { return M.modo() === 'voce' ? 'voce' : 'musica'; }
  M.ascolta(function () {
    var nuova = sezioneFx(); if (nuova === SEZ) return;
    AUTOS[SEZ] = !M.fxAutoSpento();
    SEZ = nuova; ACC = ACCS[SEZ]; TENUTI = {};
    M.fxLiveSpegni(); for (var m in ACC) if (ACC[m]) M.fxLive(m, livello(m));
    M.fxAutoSpento(!AUTOS[SEZ]);
    Object.keys(PAD).forEach(disegnaPad);
    var au = $('fxl-auto'); if (au) au.checked = AUTOS[SEZ];
  });
  var TENUTI = {};   // quelli tenuti premuti adesso
  function livello(m) { return LIV[m] == null ? 0.9 : LIV[m]; }
  function applica(m) { M.fxLive(m, ACC[m] || TENUTI[m] ? livello(m) : 0); disegnaPad(m); }
  var PAD = {};
  function disegnaPad(m) {
    var p = PAD[m]; if (!p) return;
    var on = !!(ACC[m] || TENUTI[m]);
    p.box.classList.toggle('on', on); p.box.classList.toggle('tenuto', !!TENUTI[m] && !ACC[m]);
    p.barra.style.width = Math.round(livello(m) / 1.5 * 100) + '%';
    p.num.textContent = Math.round(livello(m) * 100) + '%';
  }
  function cambiaLivello(m, v) { LIV[m] = Math.max(0.05, Math.min(1.5, v)); salva('montatore-fxlive', JSON.stringify(LIV)); applica(m); }
  function costruisciEffetti() {
    var dove = $('p-musica'); if (!dove) return;
    var sez = el('section', 'fxlive');
    sez.innerHTML = '<h4>GLI EFFETTI DAL VIVO</h4>' +
      '<p class="nota">Clic: acceso / spento. Tieni premuto: vale finche\' tieni. La barra (trascinala) e − + dicono quanto. Tastiera: la lettera sul pad.</p>' +
      '<div class="fx-gen"><span>GENERALE</span><button class="bt" data-g="-">−</button><input type="range" id="fxl-tutti" min="0" max="150"><button class="bt" data-g="+">+</button><b id="fxl-tutti-n"></b></div>' +
      '<div class="fx-gen2"><button class="bt" id="fxl-spegni">■ spegni i miei</button><label class="bt" title="se lo spegni, il montaggio non mette piu\' effetti da solo: restano solo quelli che accendi tu"><input type="checkbox" id="fxl-auto"> automatici</label></div>' +
      '<div class="fx-pad" id="fxl-pad"></div>';
    var regia = $('regia2');
    dove.insertBefore(sez, regia ? regia.nextSibling : dove.firstChild);
    var tutti = $('fxl-tutti'), tn = $('fxl-tutti-n'), vecchio = $('fx-tutti');
    function gen(v) { v = Math.max(0, Math.min(1.5, v)); M.intensita('tutti', v); tutti.value = Math.round(v * 100); tn.textContent = Math.round(v * 100) + '%'; if (vecchio) vecchio.value = tutti.value; }
    gen(M.intensita('tutti'));
    tutti.oninput = function () { gen(tutti.value / 100); };
    sez.querySelector('[data-g="-"]').onclick = function () { gen(M.intensita('tutti') - 0.1); };
    sez.querySelector('[data-g="+"]').onclick = function () { gen(M.intensita('tutti') + 0.1); };
    if (vecchio) vecchio.addEventListener('input', function () { tutti.value = vecchio.value; tn.textContent = vecchio.value + '%'; });
    $('fxl-spegni').onclick = function () { for (var k in ACC) delete ACC[k]; TENUTI = {}; M.fxLiveSpegni(); Object.keys(PAD).forEach(disegnaPad); };
    var au = $('fxl-auto'); au.checked = !M.fxAutoSpento(); au.onchange = function () { M.fxAutoSpento(!au.checked); };
    var box = $('fxl-pad');
    M.NOMI_FX.forEach(function (m, i) {
      var p = el('div', 'pad-fx'), col = COLFX[m] || '#888', tasto = TASTI[i] || ''; p.dataset.fx = m;
      p.style.setProperty('--c', col);
      p.innerHTML = '<div class="testa"><i>' + tasto + '</i><b>' + (NOMI[m] || m.toUpperCase()) + '</b><span class="num"></span></div>' +
        '<div class="liv"><em></em></div><div class="pm"><button data-d="-1">−</button><button data-d="1">+</button></div>';
      p.title = (M.DESCR_FX && M.DESCR_FX[m]) || m;
      box.appendChild(p);
      PAD[m] = { box: p, barra: p.querySelector('.liv em'), num: p.querySelector('.num'), tasto: tasto };
      // il pad: clic = scatto, tenuto = momentaneo
      var giu = 0, timer = null;
      p.querySelector('.testa').addEventListener('pointerdown', function (e) {
        e.preventDefault(); giu = performance.now();
        timer = setTimeout(function () { if (!ACC[m]) { TENUTI[m] = true; applica(m); } }, 220);
        try { p.setPointerCapture(e.pointerId); } catch (er) { }
      });
      var su = function () {
        if (!giu) return; clearTimeout(timer);
        if (performance.now() - giu < 220) { ACC[m] = !ACC[m]; delete TENUTI[m]; }
        else delete TENUTI[m];
        giu = 0; applica(m);
      };
      p.addEventListener('pointerup', su);   // sul pad intero: col pointer capture il rilascio arriva al pad, non alla testa
      p.addEventListener('pointercancel', su);
      // la barra: trascinala per il livello
      var liv = p.querySelector('.liv');
      var mossa = function (e) { var r = liv.getBoundingClientRect(); cambiaLivello(m, Math.max(0, Math.min(1, (e.clientX - r.left) / r.width)) * 1.5); };
      liv.addEventListener('pointerdown', function (e) { e.preventDefault(); liv.setPointerCapture(e.pointerId); mossa(e); liv.onpointermove = mossa; });
      liv.addEventListener('pointerup', function () { liv.onpointermove = null; });
      liv.addEventListener('wheel', function (e) { e.preventDefault(); cambiaLivello(m, livello(m) - Math.sign(e.deltaY) * 0.05); }, { passive: false });
      p.querySelectorAll('.pm button').forEach(function (b) { b.onclick = function () { cambiaLivello(m, livello(m) + (+b.dataset.d) * 0.1); }; });
      disegnaPad(m);
    });
    // la tastiera: tenere premuto = momentaneo, tocco breve = scatto
    var tGiu = {};
    function fxDaTasto(e) { if (e.ctrlKey || e.metaKey || e.altKey) return null; var i = TASTI.indexOf((e.key || '').toUpperCase()); return i >= 0 ? M.NOMI_FX[i] : null; }
    function scrivendo(e) { return e.target && /TEXTAREA|INPUT|SELECT/.test(e.target.tagName) && e.target.type !== 'range' && e.target.type !== 'checkbox'; }
    addEventListener('keydown', function (e) {
      var m = fxDaTasto(e); if (!m || scrivendo(e) || e.repeat) return;
      tGiu[m] = performance.now(); TENUTI[m] = true; applica(m);
    });
    addEventListener('keyup', function (e) {
      var m = fxDaTasto(e); if (!m || tGiu[m] == null) return;
      if (performance.now() - tGiu[m] < 220) ACC[m] = !ACC[m];
      delete TENUTI[m]; delete tGiu[m]; applica(m);
    });
    addEventListener('blur', function () { TENUTI = {}; tGiu = {}; Object.keys(PAD).forEach(applica); });
    // il vecchio elenco diventa "quali effetti usa il montaggio automatico"
    var det = $('fx-lista') && $('fx-lista').parentNode; if (det && det.querySelector('summary')) det.querySelector('summary').textContent = 'GLI EFFETTI AUTOMATICI (QUALI E QUANTO)';
  }

  // gli stessi pad dal telefono (telefono.js): il telefono decide se e' un tocco o un dito tenuto giu'
  window.FxVivo = {
    leggi: function (m) { return { on: !!(ACC[m] || TENUTI[m]), ten: !!TENUTI[m] && !ACC[m], liv: Math.round(livello(m) * 100) }; },
    alterna: function (m) { ACC[m] = !ACC[m]; delete TENUTI[m]; applica(m); },
    tieni: function (m, si) { if (si) TENUTI[m] = true; else delete TENUTI[m]; applica(m); },
    livello: function (m, v) { cambiaLivello(m, v / 100); }
  };

  /* ===================== I SOTTOTITOLI ===================== */
  function opzioniLingua(sel, conNessuna, voce) {
    sel.innerHTML = conNessuna ? '<option value="">— nessuna —</option>' : '';
    (window.Traduci ? Traduci.LINGUE : [['it', 'it-IT', 'italiano'], ['en', 'en-US', 'english']]).forEach(function (l) { var o = el('option'); o.value = voce ? l[1] : l[0]; o.textContent = l[2]; sel.appendChild(o); });
  }
  var BLOCCHI = [];
  function bloccoSub(ctx, dove, prima, titolo) {
    if (!dove) return;
    var b = el('section', 'sub-blocco');
    b.innerHTML = '<h4>' + titolo + '</h4>' +
      '<div class="sub-riga"><button class="bt sub-on"></button><label>chi parla<select class="sc sub-lingua"></select></label></div>' +
      '<div class="sub-riga"><label class="sub-tr">traduzione in tempo reale<select class="sc sub-trad"></select></label></div>' +
      '<div class="nota sub-stato"></div>';
    if (prima) dove.insertBefore(b, prima); else dove.appendChild(b);
    var on = b.querySelector('.sub-on'), lin = b.querySelector('.sub-lingua'), tr = b.querySelector('.sub-trad'), te = b.querySelector('.sub-testo'), st = b.querySelector('.sub-stato');
    opzioniLingua(lin, false, true); opzioniLingua(tr, true, false);
    function mostra() {
      var C = M.sub(ctx);
      on.textContent = C.on ? '● SOTTOTITOLI ACCESI' : '○ sottotitoli spenti'; on.classList.toggle('on', C.on);
      lin.value = C.lingua; tr.value = C.trad || ''; if (te) te.checked = C.testo !== false;
    }
    on.onclick = function () { M.sub(ctx, { on: !M.sub(ctx).on }); mostra(); };
    lin.onchange = function () { M.sub(ctx, { lingua: lin.value }); mostra(); };
    tr.onchange = function () { M.sub(ctx, { trad: tr.value, on: tr.value ? true : M.sub(ctx).on }); mostra(); };
    if (te) te.onchange = function () { M.sub(ctx, { testo: te.checked }); };
    mostra();
    BLOCCHI.push({ ctx: ctx, st: st });
  }
  function statoSub() {
    var S = M.subStato();
    BLOCCHI.forEach(function (B) {
      var C = M.sub(B.ctx), t = '';
      if (!C.on) t = B.ctx === 'voce' ? 'spenti (la voce ascolta lo stesso le parole chiave e «Radio KaOsS»)' : '';
      else if (S.ctx !== B.ctx) t = 'pronti: partono quando ' + (B.ctx === 'video' ? 'va in onda un video' : B.ctx === 'voce' ? 'sei nella VOCE' : 'suona la musica');
      else if (S.stato) t = S.stato;
      else if (S.fonte === 'testo') t = 'scrivo il testo della canzone' + (C.trad ? ' e lo traduco in ' + Traduci.nome(C.trad) : '');
      else if (S.ascolta) t = 'ascolto ' + (S.fonte || '…') + (C.trad ? ' · traduco in ' + Traduci.nome(C.trad) + (Traduci.delBrowser() ? ' (traduttore del browser)' : ' (in rete)') : '');
      else t = B.ctx === 'musica' ? 'in attesa: premi play' : 'in attesa…';
      if (B.st._t !== t) { B.st._t = t; B.st.textContent = t; }
    });
  }

  /* ===================== LA MUSICA DELLA HOST ===================== */
  function costruisciHost() {
    var dove = $('p-voce'); if (!dove || !M.host) return;
    var b = el('section', 'host');
    b.innerHTML = '<h4>LA MUSICA DELLA HOST</h4>' +
      '<div class="host-riga"><button class="bt forte" id="h-play">▶</button><div class="host-nome"><b id="h-nome"></b><div class="host-barra" id="h-barra"><i></i></div></div></div>' +
      '<div class="host-vol"><span>VOLUME</span><button class="bt" data-v="-">−</button><input type="range" id="h-vol" min="0" max="150"><button class="bt" data-v="+">+</button><b id="h-vol-n"></b></div>' +
      '<div class="host-meter"><i id="h-meter"></i></div>' +
      '<p class="nota" style="margin:2px 0">Parte solo col tuo ▶. Se cambi sezione mentre suona, resta ancora un poco e poi si dissolve.</p>' +
      '<div class="riga-c"><label><input type="checkbox" id="h-giu"> si abbassa quando parlo</label></div>' +
      '<div class="riga-c"><label class="bt" for="h-file">♪ cambia la musica</label><input id="h-file" type="file" accept="audio/*" class="nascosto"></div>' +
      '<p class="nota">Quando passi alla MUSICA si dissolve da sola mentre entra la canzone; quando va in onda un video scende quasi a zero.</p>';
    dove.insertBefore(b, dove.firstChild);
    var vol = $('h-vol'), vn = $('h-vol-n');
    function v(x) { M.host.volume(x); vol.value = Math.round(M.host.volume() * 100); vn.textContent = vol.value + '%'; }
    v(M.host.volume());
    vol.oninput = function () { v(vol.value / 100); };
    b.querySelector('[data-v="-"]').onclick = function () { v(M.host.volume() - 0.1); };
    b.querySelector('[data-v="+"]').onclick = function () { v(M.host.volume() + 0.1); };
    $('h-play').onclick = function () { M.host.alterna(); };
    var hg = $('h-giu'); hg.checked = M.host.abbassa();
    hg.onchange = function () { M.host.abbassa(hg.checked); };
    $('h-file').onchange = function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      M.host.carica(f.name, f);
      if (window.Cartella) Cartella.tutte().then(function (tt) { (tt || []).forEach(function (x) { if (x.tipo === 'host') Cartella.togli(x.chiave); }); Cartella.metti('host', f.name, f); });
      e.target.value = '';
    };
    if (window.Cartella) Cartella.tutte().then(function (tt) { var h = (tt || []).filter(function (x) { return x.tipo === 'host'; }).pop(); if (h) M.host.carica(h.nome, h.dato); });
    $('h-barra').addEventListener('click', function (e) { var r = this.getBoundingClientRect(); M.host.vai((e.clientX - r.left) / r.width); });
  }
  function statoHost() {
    if (!M.host || !$('h-play')) return;
    var S = M.host.stato();
    var p = $('h-play'), t = S.suona ? '❚❚' : '▶'; if (p._t !== t) { p._t = t; p.textContent = t; p.title = S.suona ? 'ferma (si dissolve)' : 'fai partire'; }
    var n = $('h-nome'), tn = S.nome + (S.pronta ? '' : ' · carico…'); if (n._t !== tn) { n._t = tn; n.textContent = tn; }
    $('h-barra').firstChild.style.width = (S.fatto * 100).toFixed(1) + '%';
    $('h-meter').style.width = Math.round(Math.min(1, S.livello) * 100) + '%';
  }

  /* ===================== IL VIDEO DA PRESENTARE ===================== */
  var PRES = [];   // { id (M.spot), nome, chiave, el (per l'anteprima), pronto, dur, fatto }
  function costruisciVideo() {
    var dove = $('p-voce'); if (!dove) return;
    var b = el('section', 'pres');
    b.innerHTML = '<h4>IL VIDEO DA PRESENTARE</h4>' +
      '<p class="nota">Caricalo prima: si prepara (si legge tutto, si fa l\'anteprima) mentre parli. Quando lo annunci, un clic e va in onda; alla fine si torna a te.</p>' +
      '<div class="riga-c"><label class="bt forte" for="pr-file">+ carica il video</label><input id="pr-file" class="nascosto" type="file" accept="video/*" multiple></div>' +
      '<div id="pr-lista" class="pr-lista"></div>';
    var host = dove.querySelector('.host');
    dove.insertBefore(b, host ? host.nextSibling : dove.firstChild);
    $('pr-file').onchange = function (e) {
      Array.prototype.forEach.call(e.target.files, function (f) {
        var it = aggiungiPres(f.name, f, null);
        if (window.Cartella) Cartella.metti('presenta', f.name, f).then(function (k) { it.chiave = k; }).catch(function () { });
      });
      e.target.value = '';
    };
    if (window.Cartella) Cartella.tutte().then(function (tt) { (tt || []).forEach(function (x) { if (x.tipo === 'presenta') aggiungiPres(x.nome, x.dato, x.chiave); }); });
  }
  function aggiungiPres(nome, blob, chiave) {
    var it = { id: M.spot.aggiungi(nome, blob), nome: nome.replace(/\.[^.]+$/, ''), chiave: chiave, pronto: false, dur: 0, fatto: 0 };
    // l'anteprima e la preparazione: un video a parte, muto, che legge il file e fa la foto
    var v = document.createElement('video'); v.muted = true; v.preload = 'auto'; v.playsInline = true; v.src = URL.createObjectURL(blob);
    it.el = v; it.foto = document.createElement('canvas'); it.foto.width = 160; it.foto.height = 90;
    v.addEventListener('loadedmetadata', function () { it.dur = v.duration; try { v.currentTime = Math.min(1.5, v.duration * 0.1); } catch (e) { } listaPres(); });
    v.addEventListener('seeked', function () { var x = it.foto.getContext('2d'), r = Math.min(160 / v.videoWidth, 90 / v.videoHeight), w = v.videoWidth * r, h = v.videoHeight * r; x.fillStyle = '#000'; x.fillRect(0, 0, 160, 90); x.drawImage(v, (160 - w) / 2, (90 - h) / 2, w, h); });
    v.addEventListener('progress', function () { if (v.duration && v.buffered.length) it.fatto = v.buffered.end(v.buffered.length - 1) / v.duration; });
    v.addEventListener('canplaythrough', function () { it.pronto = true; it.fatto = 1; listaPres(); });
    v.addEventListener('error', function () { it.errore = true; listaPres(); });
    PRES.push(it); listaPres();
    return it;
  }
  function listaPres() {
    var box = $('pr-lista'); if (!box) return; box.innerHTML = '';
    var O = M.spot.ora();
    PRES.forEach(function (it, n) {
      var su = O && O.id === it.id;
      var c = el('div', 'pr-carta' + (su ? ' onda' : ''));
      c.appendChild(it.foto);
      var d = el('div', 'pr-dati'); d.innerHTML = '<b></b><small></small><div class="pr-barra"><i></i></div>';
      d.querySelector('b').textContent = it.nome;
      d.querySelector('small').textContent = it.errore ? 'questo video non si apre' : su ? '● IN ONDA' : it.pronto ? '✓ pronto · ' + tc(it.dur) : 'in elaborazione… ' + Math.round(it.fatto * 100) + '%';
      c.appendChild(d);
      var t = el('div', 'pr-tasti');
      [['▶ schermo', function () { M.spot.onda(it.id, 'schermo'); listaPres(); }, 'in onda sullo schermo della sala'],
       ['▶ pieno', function () { M.spot.onda(it.id, 'pieno'); listaPres(); }, 'in onda a tutto schermo'],
       ['■', function () { M.spot.ferma(); listaPres(); }, 'ferma'],
       ['✕', function () { if (su) M.spot.ferma(); M.spot.togli(it.id); PRES.splice(n, 1); if (it.chiave != null && window.Cartella) Cartella.togli(it.chiave); listaPres(); }, 'togli']].forEach(function (x) {
        var bt = el('button', x[0].charAt(0) === '▶' ? 'forte' : ''); bt.textContent = x[0]; bt.title = x[2]; bt.onclick = x[1]; t.appendChild(bt);
      });
      c.appendChild(t);
      box.appendChild(c);
      it.barra = d.querySelector('.pr-barra i'); it.scritta = d.querySelector('small');
    });
    if (!PRES.length) box.innerHTML = '<div class="nota">nessun video pronto</div>';
  }
  var firmaPres = '';
  function statoPres() {
    var O = M.spot.ora(), sig = (O ? O.id : '') + PRES.map(function (x) { return x.pronto + '' + x.errore; }).join();
    if (sig !== firmaPres) { firmaPres = sig; listaPres(); }
    PRES.forEach(function (it) {
      if (!it.barra) return;
      var su = O && O.id === it.id;
      it.barra.style.width = ((su ? O.fatto : it.fatto) * 100).toFixed(1) + '%';
      if (!it.pronto && !it.errore && it.scritta) it.scritta.textContent = 'in elaborazione… ' + Math.round(it.fatto * 100) + '%';
    });
  }

  /* ===================== tutto insieme ===================== */
  // il vecchio blocco dei sottotitoli della voce lascia il posto al nuovo
  var vecchio = $('v-sub'); if (vecchio) { var h = vecchio.closest('.pannello'); var tit = Array.prototype.filter.call(h.querySelectorAll('h4'), function (x) { return /SOTTOTITOLI/.test(window.Profilo ? Profilo.originale(x) : x.textContent); })[0]; [tit, vecchio.closest('.riga-c'), $('v-stato')].forEach(function (x) { if (x) x.remove(); }); }
  costruisciEffetti();
  costruisciHost();
  costruisciVideo();
  bloccoSub('musica', $('p-musica'), $('dt-inq'), 'I SOTTOTITOLI DELLA MUSICA');
  bloccoSub('voce', $('p-voce'), null, 'I SOTTOTITOLI DELLA VOCE');
  bloccoSub('video', $('p-video'), $('p-video').querySelector('h4'), 'I SOTTOTITOLI DEI VIDEO');
  (function giro() { requestAnimationFrame(giro); statoHost(); statoPres(); })();
  setInterval(statoSub, 400); statoSub();
})();

/* ---------------- LE VISUAL IN SIMBOLI: scaricarle una volta, e accenderle ----------------
   Il tasto le mette nel browser (Cache Storage): dopo il montatore le apre da li', senza riscaricarle.
   Se il sito ne ha di nuove (o cambiate), lo stato lo dice e il tasto diventa «aggiorna». */
(function () {
  var VA = window.VisualAscii, M = window.MONTATORE, $ = function (id) { return document.getElementById(id); };
  var st = $('vs-stato'), barra = $('vs-barra'), bS = $('vs-scarica'), bV = $('vs-svuota');
  if (!st) return;
  if (!VA || !VA.lista.length) { st.textContent = 'nessuna visual in simboli nel sito'; ['vs-scarica', 'vs-svuota'].forEach(function (k) { $(k).disabled = true; }); return; }
  // l'elenco: ogni visual, quanto pesa, se e' arrivata (e quando) o quanto manca
  var lis = document.createElement('div'); lis.className = 'vs-lista';
  barra.parentNode.parentNode.insertBefore(lis, barra.parentNode.nextSibling);
  var inCorso = {};
  function quando(ts) {
    var d = new Date(ts), oggi = new Date(), h = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
    return d.toDateString() === oggi.toDateString() ? 'oggi ' + h : ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + ' ' + h;
  }
  function elenco() {
    VA.stati().then(function (L) {
      lis.innerHTML = '';
      L.forEach(function (v) {
        var r = document.createElement('div'), c = inCorso[v.n], pct = c != null && v.kb ? Math.min(100, 100 * c / v.kb) : 0;
        var dove = v.browser ? '<span class="ok">✓ arrivata' + (v.arrivo ? ' ' + quando(v.arrivo) : '') + '</span>'
          : c != null ? '<span class="va">' + Math.floor(pct) + '%</span>'
          : v.aperta ? '<span class="me">in memoria (non salvata)</span>' : '<span class="no">da scaricare</span>';
        r.className = 'vs-v' + (v.browser ? ' su' : '');
        r.innerHTML = '<span class="n">◆ ' + v.nome + '</span><span class="k">' + mb(v.kb) + ' · ' + (v.durata || 0).toFixed(1).replace('.', ',') + 's</span>' + dove +
          '<i style="width:' + (v.browser ? 100 : pct).toFixed(1) + '%"></i>';
        lis.appendChild(r);
      });
    });
  }
  function mb(kb) { return kb >= 1024 ? (kb / 1024).toFixed(1).replace('.', ',') + ' MB' : Math.round(kb) + ' KB'; }
  var occupato = false;
  function aggiorna() {
    VA.salvate().then(function (x) {
      if (occupato) return;
      barra.style.width = (x.tot ? 100 * x.si / x.tot : 0) + '%';
      if (!x.possibile) { st.innerHTML = '<b>' + x.tot + '</b> visual · ' + mb(x.kbTot) + ' · si scaricano mentre monti'; bS.disabled = true; bV.disabled = true; return; }
      var nuove = x.tot - x.si;
      st.innerHTML = '<b>' + x.tot + '</b> visual · ' + mb(x.kbTot) + ' · ' + (nuove === 0 ? '✓ tutte nel browser' : x.si ? x.si + ' nel browser, <b>' + nuove + ' nuove</b>' : 'nessuna scaricata');
      bS.textContent = nuove === 0 ? '✓ scaricate' : x.si ? '⬇ aggiorna (' + nuove + ')' : '⬇ scarica tutte';
      bS.disabled = nuove === 0; bV.disabled = x.si === 0;
      elenco();
    });
  }
  bS.onclick = function () {
    occupato = true; bS.disabled = true; bV.disabled = true;
    var ultimo = 0;
    VA.scarica(function (x) {
      barra.style.width = x.pct.toFixed(1) + '%';
      st.innerHTML = 'scarico… <b>' + Math.floor(x.pct) + '%</b> · ' + mb(x.kb) + ' di ' + mb(x.kbTot) + ' · ' + x.fatte + ' / ' + x.tot + ' arrivate';
      if (x.v) inCorso[x.v.n] = x.kbV;
      var ora = performance.now(); if (ora - ultimo > 250) { ultimo = ora; elenco(); }
    })
      .then(function () { occupato = false; inCorso = {}; aggiorna(); })
      ['catch'](function (e) { occupato = false; inCorso = {}; st.textContent = 'non si scaricano: ' + (e && e.message || e); bS.disabled = false; elenco(); });
  };
  bV.onclick = function () { if (!confirm('Togliere dal browser le visual in simboli scaricate?')) return; VA.svuota().then(aggiorna); };
  function tutti() { return M.disegni().map(function (d) { return d.n; }); }
  function simboli() { return M.disegni().filter(function (d) { return d.ascii; }).map(function (d) { return d.n; }); }
  function rifai() { if (window.__ridisegnaDisegni) window.__ridisegnaDisegni(); }
  // COSA ENTRA: solo disegni, tutti e due, solo simboli. La scelta resta accesa (rossa): si legge dallo stato vero
  function disegniVeri() { return tutti().filter(function (n) { return simboli().indexOf(n) < 0; }); }
  var MIX = $('vs-mix');
  MIX.querySelectorAll('button').forEach(function (b) {
    b.onclick = function () {
      var m = b.dataset.m;
      if (m === 'disegni') { M.accendiTanti(disegniVeri().concat(['radio']), true); M.accendiTanti(simboli(), false); }
      else if (m === 'simboli') { M.accendiTanti(disegniVeri(), false); M.accendiTanti(simboli(), true); }
      else { M.accendiTanti(disegniVeri().concat(['radio']).concat(simboli()), true); }
      rifai(); segnaMix();
    };
  });
  function segnaMix() {
    var aS = simboli().some(function (n) { return M.acceso(n); }), aD = disegniVeri().some(function (n) { return M.acceso(n); });
    var m = aS && aD ? 'tutti' : aS ? 'simboli' : 'disegni';
    MIX.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.m === m); });
  }
  segnaMix(); setInterval(segnaMix, 700);
  // I COLORI: variano da un'inquadratura all'altra, oppure uno solo per tutte
  var COL = $('vs-col'), CAMP = { 'variano': 'linear-gradient(90deg,#e8231c 0 33%,#efe9e2 33% 66%,#8f8a86 66%)', 'rosso': '#e8231c', 'bianco': '#efe9e2', 'grigio': '#8f8a86', 'bianco e nero': 'linear-gradient(90deg,#4a4745 0 33%,#a29d98 33% 66%,#fff 66%)', 'rosso e bianco': 'linear-gradient(90deg,#e8231c 0 50%,#f4eee8 50%)' };
  var scelto = null; try { scelto = localStorage.getItem('montatore-colore-simboli') || null; } catch (e) { }
  if (VA.colore) VA.colore(scelto);
  ['variano'].concat(VA.colori || []).forEach(function (nome) {
    var b = document.createElement('button'); b.innerHTML = '<b><i style="background:' + CAMP[nome] + '"></i>' + nome.toUpperCase() + '</b>';
    b.onclick = function () { scelto = nome === 'variano' ? null : nome; VA.colore(scelto); try { if (scelto) localStorage.setItem('montatore-colore-simboli', scelto); else localStorage.removeItem('montatore-colore-simboli'); } catch (e) { } segnaCol(); };
    b.dataset.c = nome; COL.appendChild(b);
  });
  function segnaCol() { COL.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', (scelto || 'variano') === b.dataset.c); }); }
  segnaCol();
  aggiorna();
  setInterval(function () { if (!occupato && document.getElementById('dt-scarica').open) elenco(); }, 4000);   // anche quelle che si aprono mentre monti
})();

/* ---------------- LA RIPRESA in VOCE e in VIDEO: regia, voce (la bocca), schermo, orchestra ----------------
   Ognuno ricorda la sua: la VOCE quando parli, il VIDEO quando un video e' in onda sullo schermo della sala.
   La MUSICA tiene la sua (LE INQUADRATURE). */
(function () {
  var M = window.MONTATORE; if (!M || !M.ripresa) return;
  // le stesse quattro riprese, con nomi che dicono cosa si vede: «da vicino» e' lo schermo in primo piano
  // (in VOCE sullo schermo c'e' la bocca di Radio KaOsS), «schermo» e' lo schermo con la sala intorno
  var SCELTE = {
    voce: [['auto', 'REGIA', 'taglia da sola'], ['solo', 'SOLO LA BOCCA', 'a tutto quadro, senza orchestra'], ['schermo', 'SCHERMO', 'la bocca con la sala intorno'], ['campo', 'TUTTA LA SALA', 'l\'orchestra intera']],
    video: [['auto', 'REGIA', 'taglia da sola'], ['solo', 'SOLO IL VIDEO', 'a tutto quadro, senza orchestra'], ['schermo', 'SCHERMO', 'il video con la sala intorno'], ['campo', 'TUTTA LA SALA', 'l\'orchestra intera']]
  };
  var NOTE = {
    voce: 'Cosa riprende la camera mentre parli. REGIA: il primo piano della bocca quando parli, quando taci stacca sullo schermo e sulla sala. Le visual sullo schermo le scegli in VISUAL.',
    video: 'Cosa riprende la camera mentre un video è sullo schermo della sala. REGIA: tiene lo schermo e ogni tanto stacca sulla sala.'
  };
  var blocchi = [];
  function blocco(ctx, pannello, prima) {
    var P = document.getElementById(pannello); if (!P) return;
    var box = document.createElement('div'); box.className = 'ripresa';
    box.innerHTML = '<h4>LA RIPRESA</h4><div class="rip-tasti"></div><p class="nota">' + NOTE[ctx] + '</p>';
    var tt = box.querySelector('.rip-tasti'), bt = {};
    SCELTE[ctx].forEach(function (c, i) {
      var b = document.createElement('button'); b.type = 'button'; b.innerHTML = '<b>' + c[1] + '</b><small>' + c[2] + '</small>';
      b.onclick = function () {
        if (ctx === 'video') {
          // per vedere la sala il video va sullo schermo della sala (non a tutto schermo)
          var sp = M.spot && M.spot.ora && M.spot.ora(); if (sp && sp.dove === 'pieno') M.spot.dove('schermo');
          if (M.yt && M.yt.dove() === 'pieno') M.yt.dove('schermo');
          // con la regia "solo visual" la sala non c'e': la ripresa accende l'orchestra
          if (M.modo() === 'video') { var bo = document.querySelector('#regia2 [data-r="musica"]'); if (bo) bo.click(); }
        }
        M.inquadra(c[0], ctx); segna();
      };
      tt.appendChild(b); bt[c[0]] = b;
    });
    P.insertBefore(box, prima ? P.querySelector(prima) : P.firstChild);
    blocchi.push({ ctx: ctx, bt: bt });
  }
  function segna() { blocchi.forEach(function (B) { var k = M.ripresa(B.ctx) || 'auto'; if (!B.bt[k]) k = 'auto'; for (var q in B.bt) B.bt[q].classList.toggle('on', q === k); }); }
  blocco('voce', 'p-voce');
  blocco('video', 'p-video');
  segna(); setInterval(segna, 800);
})();

/* ---------------- LA SALA 3D: il teatro e l'orchestra fatti in Blender, da scaricare una volta ----------------
   Finche' non e' nel browser resta la sala disegnata. Scaricata, si sceglie qui: DISEGNATA o IN 3D. */
(function () {
  var S3 = window.Sala3D, M = window.MONTATORE, $ = function (id) { return document.getElementById(id); };
  var st = $('s3-stato'), barra = $('s3-barra'), bS = $('s3-scarica'), bV = $('s3-svuota'), sc = $('sala-sw'), sc3 = $('sala-sw-3d'), vuole3d = false;
  if (!st) return;
  if (!S3) { st.textContent = 'la sala 3D non c\'e\''; bS.disabled = bV.disabled = true; return; }
  function mb(kb) { return (kb / 1024).toFixed(1).replace('.', ',') + ' MB'; }
  var occupato = false, pronti = false;
  // l'interruttore SALA 2D / 3D, in alto accanto alle sezioni: vale per la musica, la voce e i video sullo schermo
  function scelta() {
    var tre = S3.attiva();
    sc.querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', (b.dataset.s === '3d') === tre); });
    if (!occupato) sc3.textContent = pronti ? 'teatro' : 'da scaricare';
  }
  function aggiorna() {
    S3.stato().then(function (x) {
      if (occupato) return;
      pronti = x.si === x.tot || !x.possibile;
      barra.style.width = (x.possibile ? 100 * x.si / x.tot : 0) + '%';
      if (!x.possibile) { st.innerHTML = 'il teatro · ' + mb(x.kbTot) + ' · arriva quando la scegli'; bS.disabled = bV.disabled = true; }
      else {
        st.innerHTML = 'il teatro · ' + mb(x.kbTot) + ' · ' + (pronti ? '✓ nel browser' : x.si ? 'a meta\', <b>da finire</b>' : 'non scaricata');
        bS.textContent = pronti ? '✓ scaricata' : x.si ? '⬇ finisci' : '⬇ scarica';
        bS.disabled = pronti; bV.disabled = x.si === 0;
      }
      if (!pronti && S3.attiva()) { S3.attiva(false); if (M && M.cambiaSala) M.cambiaSala(); }
      scelta();
    });
  }
  bS.onclick = function () {
    occupato = true; bS.disabled = bV.disabled = true;
    S3.scarica(function (x) {
      barra.style.width = x.pct.toFixed(1) + '%'; sc3.textContent = Math.floor(x.pct) + '%';
      st.innerHTML = 'scarico… <b>' + Math.floor(x.pct) + '%</b> · ' + mb(x.kb) + ' di ' + mb(x.kbTot);
    })
      .then(function () {
        occupato = false;
        if (vuole3d) { vuole3d = false; pronti = true; S3.attiva(true); if (M && M.cambiaSala) M.cambiaSala(); }
        aggiorna();
      })
      ['catch'](function (e) { occupato = false; vuole3d = false; st.textContent = 'non si scarica: ' + (e && e.message || e); sc3.textContent = 'non si scarica'; bS.disabled = false; });
  };
  bV.onclick = function () {
    if (!confirm('Togliere dal browser la sala 3D?')) return;
    S3.attiva(false); if (M && M.cambiaSala) M.cambiaSala();
    S3.svuota().then(aggiorna);
  };
  sc.onclick = function (e) {
    var b = e.target.closest('button'); if (!b) return;
    var tre = b.dataset.s === '3d';
    // 3D non ancora scaricata: si scarica adesso e, appena arriva, si accende da sola
    if (tre && !pronti) { vuole3d = true; if (!occupato) bS.onclick(); return; }
    if (!tre) vuole3d = false;
    if (tre === S3.attiva()) return;
    S3.attiva(tre); scelta();
    if (M && M.cambiaSala) M.cambiaSala();
    if (tre) { st.innerHTML = 'accendo il teatro…'; sc3.textContent = 'accendo…'; }
  };
  S3.pronta = function () { if (!occupato) aggiorna(); };
  S3.guasto = function (e) { st.textContent = 'il 3D non parte qui (' + (e && e.message || e) + '): resta la sala disegnata'; sc3.textContent = 'non parte'; };
  aggiorna();
})();

/* ---------------- DA SCARICARE: un tasto solo per tutto (la sala 3D e le visual in simboli) ---------------- */
(function () {
  var b = document.getElementById('sc-tutto'), st = document.getElementById('sc-stato');
  if (!b) return;
  var tasti = ['s3-scarica', 'vs-scarica'];
  function quanti() { return tasti.filter(function (id) { var t = document.getElementById(id); return t && !t.disabled; }).length; }
  function segna() {
    var n = quanti();
    b.disabled = n === 0;
    b.textContent = n === 0 ? '✓ tutto scaricato' : '⬇ scarica tutto';
  }
  b.onclick = function () {
    tasti.forEach(function (id) { var t = document.getElementById(id); if (t && !t.disabled) t.click(); });
    st.textContent = 'scarico la sala 3D e le visual in simboli… (si vede sotto)'; segna();
  };
  segna(); setInterval(segna, 1000);
})();
